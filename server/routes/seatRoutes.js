import crypto from 'crypto';
import express from 'express';
import { body } from 'express-validator';
import Show from '../models/Show.js';
import Screen from '../models/Screen.js';
import AudioProfile from '../models/AudioProfile.js';
import BookingSession from '../models/BookingSession.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { optionalAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { calculateSessionTotals } from '../utils/pricing.js';
import { getDbMode, getSupabaseClient } from '../config/db.js';
import {
  getSmartSeatRecommendations,
  invalidateRecommendationCache,
} from '../controllers/smartSeatRecommendationController.js';

const router = express.Router();

const HOLD_MINUTES = 10;

router.post(
  '/hold',
  optionalAuth,
  [
    body('showId').notEmpty().withMessage('showId is required'),
    body('seats').isArray({ min: 1, max: 10 }).withMessage('Select between 1 and 10 seats'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const { showId, seats, existingSessionId } = req.body;
    const uniqueSeats = [...new Set(seats.map((s) => String(s).trim().toUpperCase()))];
    const sessionId = existingSessionId || `cv_sess_${crypto.randomBytes(8).toString('hex')}`;

    const show = await Show.findById(showId);
    if (!show || show.status !== 'active') {
      return res.status(404).json({ message: 'Show not found or inactive' });
    }

    const screen = await Screen.findById(show.screenId);
    if (!screen) {
      return res.status(404).json({ message: 'Auditorium screen configuration not found' });
    }

    const screenSeatMap = new Map(screen.seats.map((s) => [s.seatId, s]));
    const seatDetails = [];
    for (const seatId of uniqueSeats) {
      const seatObj = screenSeatMap.get(seatId);
      if (!seatObj || seatObj.isBlocked) {
        return res.status(400).json({ message: `Seat ${seatId} is invalid or blocked` });
      }
      const price = show.ticketPricing?.[seatObj.category] ?? show.ticketPricing?.standard ?? 190;
      seatDetails.push({ seatId, category: seatObj.category, price });
    }

    const now = new Date();
    const expiresAt = new Date(now.getTime() + HOLD_MINUTES * 60 * 1000);

    let updatedShow = null;
    if (getDbMode() === 'supabase') {
      const { data: rpcRes, error: rpcErr } = await getSupabaseClient().rpc(
        'cineverse_hold_seats_atomic',
        {
          p_show_id: String(show._id),
          p_seats: uniqueSeats,
          p_session_id: sessionId,
          p_user_id: req.user?._id ? String(req.user._id) : '',
          p_expires_at: expiresAt.toISOString(),
        }
      );
      if (rpcErr) {
        throw new Error(`[Supabase RPC hold_seats] ${rpcErr.message}`);
      }
      if (rpcRes?.ok) {
        updatedShow = rpcRes.show;
      }
    } else {
      // Clear expired holds and any previous holds owned by this exact sessionId first
      await Show.updateOne(
        { _id: show._id },
        {
          $pull: {
            'inventory.heldSeats': {
              $or: [{ expiresAt: { $lte: now } }, { sessionId }],
            },
          },
        }
      );

      const newHolds = uniqueSeats.map((seatId) => ({
        seatId,
        sessionId,
        userId: req.user?._id || null,
        expiresAt,
      }));

      // Atomic check-and-hold preventing concurrent double-holds or double-booking
      updatedShow = await Show.findOneAndUpdate(
        {
          _id: show._id,
          'inventory.bookedSeats': { $nin: uniqueSeats },
          'inventory.unavailableSeats': { $nin: uniqueSeats },
          'inventory.heldSeats': {
            $not: {
              $elemMatch: {
                seatId: { $in: uniqueSeats },
                expiresAt: { $gt: now },
              },
            },
          },
        },
        {
          $push: { 'inventory.heldSeats': { $each: newHolds } },
        },
        { new: true }
      );
    }

    if (!updatedShow) {
      return res.status(409).json({
        message: 'One or more selected seats were just reserved by another guest. Please pick different seats.',
      });
    }

    const existingSession = await BookingSession.findOne({ sessionId });
    const foodItems = existingSession?.foodItems || [];
    const totals = calculateSessionTotals({ seatDetails, foodItems });

    const session = await BookingSession.findOneAndUpdate(
      { sessionId },
      {
        sessionId,
        userId: req.user?._id || existingSession?.userId || null,
        showId: show._id,
        seats: uniqueSeats,
        seatDetails,
        foodItems,
        ...totals,
        expiresAt,
        status: 'active',
      },
      { upsert: true, new: true }
    );

    res.status(201).json({
      bookingSessionId: session.sessionId,
      session,
      expiresAt,
    });
    invalidateRecommendationCache(show._id);
  })
);

router.post(
  '/release',
  [body('sessionId').notEmpty().withMessage('sessionId is required')],
  validateRequest,
  asyncHandler(async (req, res) => {
    const { sessionId } = req.body;
    const session = await BookingSession.findOne({ sessionId });
    if (session) {
      await Show.updateOne(
        { _id: session.showId },
        { $pull: { 'inventory.heldSeats': { sessionId } } }
      );
      if (session.status === 'active') {
        session.status = 'released';
        await session.save();
      }
      invalidateRecommendationCache(session.showId);
    }
    res.json({ message: 'Seat hold released' });
  })
);

router.get('/recommendations/:showId', asyncHandler(getSmartSeatRecommendations));

export default router;

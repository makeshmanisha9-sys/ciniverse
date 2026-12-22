import express from 'express';
import mongoose from 'mongoose';
import Booking from '../models/Booking.js';
import Show from '../models/Show.js';
import FoodOrder from '../models/FoodOrder.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { invalidateRecommendationCache } from '../controllers/smartSeatRecommendationController.js';

const router = express.Router();

router.post(
  '/',
  requireAuth,
  asyncHandler(async (req, res) => {
    res.status(400).json({
      message:
        'Bookings are confirmed strictly after server-side payment verification via POST /api/payments/create-order and POST /api/payments/verify.',
    });
  })
);

router.get(
  '/my',
  requireAuth,
  asyncHandler(async (req, res) => {
    const bookings = await Booking.find({ userId: req.user._id })
      .populate({
        path: 'showId',
        populate: [
          { path: 'movieId', select: 'title poster backdrop duration certification languages' },
          { path: 'cinemaId', select: 'name area address city' },
          { path: 'screenId', select: 'name formats' },
        ],
      })
      .sort({ createdAt: -1 });
    res.json({ bookings });
  })
);

router.get(
  '/:id',
  requireAuth,
  asyncHandler(async (req, res) => {
    const query = mongoose.Types.ObjectId.isValid(req.params.id)
      ? { _id: req.params.id }
      : { bookingReference: req.params.id };

    const booking = await Booking.findOne(query).populate({
      path: 'showId',
      populate: [
        { path: 'movieId', select: 'title poster backdrop duration certification languages genres' },
        { path: 'cinemaId', select: 'name area address city coordinates' },
        { path: 'screenId', select: 'name formats' },
      ],
    });

    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (
      req.user.role !== 'admin' &&
      booking.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Access denied for this booking' });
    }

    res.json({ booking });
  })
);

router.post(
  '/:id/cancel',
  requireAuth,
  asyncHandler(async (req, res) => {
    const booking = await Booking.findById(req.params.id);
    if (!booking) return res.status(404).json({ message: 'Booking not found' });

    if (
      req.user.role !== 'admin' &&
      booking.userId.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({ message: 'Not authorized to cancel this booking' });
    }

    if (booking.bookingStatus === 'cancelled') {
      return res.status(400).json({ message: 'Booking is already cancelled' });
    }

    booking.bookingStatus = 'cancelled';
    booking.paymentStatus = booking.paymentStatus === 'paid' ? 'refunded' : booking.paymentStatus;
    await booking.save();

    const seatIds = booking.seats.map((s) => s.seatId);
    await Show.updateOne(
      { _id: booking.showId },
      { $pull: { 'inventory.bookedSeats': { $in: seatIds } } }
    );

    await FoodOrder.updateOne(
      { bookingId: booking._id },
      { $set: { status: 'cancelled' } }
    );

    invalidateRecommendationCache(booking.showId);

    res.json({ booking, message: 'Booking cancelled and seats released' });
  })
);

export default router;

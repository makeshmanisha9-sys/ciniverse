import crypto from 'crypto';
import express from 'express';
import Razorpay from 'razorpay';
import { body } from 'express-validator';
import BookingSession from '../models/BookingSession.js';
import Booking from '../models/Booking.js';
import FoodOrder from '../models/FoodOrder.js';
import FoodProduct from '../models/FoodProduct.js';
import Show from '../models/Show.js';
import Screen from '../models/Screen.js';
import Coupon from '../models/Coupon.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { calculateSessionTotals } from '../utils/pricing.js';
import { invalidateRecommendationCache } from '../controllers/smartSeatRecommendationController.js';
import { getDbMode, getSupabaseClient } from '../config/db.js';

const router = express.Router();

function getRazorpayInstance() {
  const keyId = process.env.RAZORPAY_KEY_ID;
  const keySecret = process.env.RAZORPAY_KEY_SECRET;
  if (keyId && keySecret) {
    return { instance: new Razorpay({ key_id: keyId, key_secret: keySecret }), keyId, keySecret };
  }
  return null;
}

function signDemoOrder(orderId, amountPaise) {
  const secret = process.env.JWT_SECRET || 'cineverse_dev_secret';
  return crypto.createHmac('sha256', secret).update(`${orderId}|${amountPaise}`).digest('hex');
}

router.post(
  '/create-order',
  requireAuth,
  [body('bookingSessionId').notEmpty().withMessage('bookingSessionId is required')],
  validateRequest,
  asyncHandler(async (req, res) => {
    const { bookingSessionId } = req.body;
    const session = await BookingSession.findOne({ sessionId: bookingSessionId });
    if (!session) return res.status(404).json({ message: 'Booking session not found' });

    if (session.status === 'completed') {
      const existingBooking = await Booking.findOne({ bookingSessionId });
      if (existingBooking) {
        return res.status(409).json({
          message: 'This booking session has already been paid and confirmed.',
          bookingId: existingBooking._id,
        });
      }
    }

    if (session.status !== 'active' || new Date(session.expiresAt) <= new Date()) {
      return res.status(410).json({ message: 'Your seat hold has expired. Please select seats again.' });
    }

    const show = await Show.findById(session.showId);
    const screen = await Screen.findById(show?.screenId);
    if (!show || !screen) {
      return res.status(404).json({ message: 'Show or screen no longer available' });
    }

    // Revalidate seat prices & food prices server-side (never trust stale or client totals)
    const seatMap = new Map(screen.seats.map((s) => [s.seatId, s]));
    const verifiedSeatDetails = session.seats.map((sid) => {
      const sObj = seatMap.get(sid);
      const cat = sObj?.category || 'standard';
      const price = show.ticketPricing?.[cat] ?? show.ticketPricing?.standard ?? 190;
      return { seatId: sid, category: cat, price };
    });

    const foodProducts = await FoodProduct.find({
      _id: { $in: session.foodItems.map((f) => f.productId) },
    });
    const foodMap = new Map(foodProducts.map((p) => [p._id.toString(), p]));
    const verifiedFood = session.foodItems.map((item) => {
      const prod = foodMap.get(String(item.productId));
      const sizeObj = prod?.sizes?.find((s) => s.label === item.size) || { label: item.size, priceDelta: 0 };
      const unitPrice = prod ? prod.price + (sizeObj.priceDelta || 0) : item.unitPrice;
      return {
        productId: item.productId,
        name: prod?.name || item.name,
        size: sizeObj.label,
        quantity: item.quantity,
        unitPrice,
        image: prod?.image || item.image,
        category: prod?.category || item.category,
      };
    });

    let coupon = null;
    if (session.couponCode) {
      coupon = await Coupon.findOne({ code: session.couponCode, active: true });
    }

    const totals = calculateSessionTotals({
      seatDetails: verifiedSeatDetails,
      foodItems: verifiedFood,
      coupon,
    });

    session.seatDetails = verifiedSeatDetails;
    session.foodItems = verifiedFood;
    Object.assign(session, totals);
    await session.save();

    const amountPaise = Math.round(totals.totalAmount * 100);
    const rzp = getRazorpayInstance();

    if (rzp) {
      const order = await rzp.instance.orders.create({
        amount: amountPaise,
        currency: 'INR',
        receipt: session.sessionId,
        notes: { bookingSessionId: session.sessionId, userId: req.user._id.toString() },
      });
      return res.json({
        mode: 'razorpay_test',
        keyId: rzp.keyId,
        orderId: order.id,
        amount: amountPaise,
        currency: 'INR',
        totals,
      });
    }

    const demoOrderId = `order_demo_${crypto.randomBytes(6).toString('hex')}`;
    const demoToken = signDemoOrder(demoOrderId, amountPaise);
    res.json({
      mode: 'demo_test',
      orderId: demoOrderId,
      demoToken,
      amount: amountPaise,
      currency: 'INR',
      totals,
      note: 'Razorpay API keys are not configured; using verified server-signed CINEVERSE Test Payment mode.',
    });
  })
);

router.post(
  '/verify',
  requireAuth,
  [
    body('bookingSessionId').notEmpty().withMessage('bookingSessionId is required'),
    body('orderId').notEmpty().withMessage('orderId is required'),
    body('paymentId').notEmpty().withMessage('paymentId is required'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const {
      bookingSessionId,
      orderId,
      paymentId,
      signature,
      demoToken,
      mode = 'demo_test',
      contact,
    } = req.body;

    // Duplicate booking guard
    const existingBooking = await Booking.findOne({ bookingSessionId });
    if (existingBooking) {
      return res.json({ booking: existingBooking, alreadyConfirmed: true });
    }

    const session = await BookingSession.findOne({ sessionId: bookingSessionId });
    if (!session) return res.status(404).json({ message: 'Booking session not found' });

    if (session.status !== 'active') {
      return res.status(400).json({ message: `Cannot confirm booking with status: ${session.status}` });
    }

    const amountPaise = Math.round(session.totalAmount * 100);
    const rzp = getRazorpayInstance();

    if (mode === 'razorpay_test' && rzp) {
      const expectedSignature = crypto
        .createHmac('sha256', rzp.keySecret)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');
      if (signature !== expectedSignature) {
        return res.status(400).json({ message: 'Payment signature verification failed' });
      }
    } else {
      const expectedDemo = signDemoOrder(orderId, amountPaise);
      if (demoToken !== expectedDemo) {
        return res.status(400).json({ message: 'Invalid test payment verification token' });
      }
    }

    // Atomically lock seats as booked on the Show
    let updatedShow = null;
    if (getDbMode() === 'supabase') {
      const { data: rpcRes, error: rpcErr } = await getSupabaseClient().rpc(
        'cineverse_confirm_seats_atomic',
        {
          p_show_id: String(session.showId),
          p_seats: session.seats,
          p_session_id: session.sessionId,
        }
      );
      if (rpcErr) {
        throw new Error(`[Supabase RPC confirm_seats] ${rpcErr.message}`);
      }
      if (rpcRes?.ok) {
        updatedShow = rpcRes.show;
      }
    } else {
      updatedShow = await Show.findOneAndUpdate(
        {
          _id: session.showId,
          'inventory.bookedSeats': { $nin: session.seats },
        },
        {
          $addToSet: { 'inventory.bookedSeats': { $each: session.seats } },
          $pull: { 'inventory.heldSeats': { sessionId: session.sessionId } },
        },
        { new: true }
      );
    }

    if (!updatedShow) {
      return res.status(409).json({
        message: 'One or more seats were already booked. Payment was not finalized.',
      });
    }

    invalidateRecommendationCache(session.showId);

    const bookingReference = `CV-${new Date().getFullYear().toString().slice(-2)}${crypto
      .randomBytes(3)
      .toString('hex')
      .toUpperCase()}`;

    const pickupCode =
      session.foodItems.length > 0
        ? `SNK-${crypto.randomBytes(2).toString('hex').toUpperCase()}`
        : '';

    const booking = await Booking.create({
      userId: req.user._id,
      showId: session.showId,
      bookingSessionId: session.sessionId,
      seats: session.seatDetails,
      foodItems: session.foodItems,
      bookingReference,
      paymentId,
      paymentOrderId: orderId,
      paymentMode: mode === 'razorpay_test' && rzp ? 'razorpay_test' : 'demo_test',
      paymentStatus: 'paid',
      bookingStatus: 'confirmed',
      couponCode: session.couponCode,
      ticketSubtotal: session.ticketSubtotal,
      foodSubtotal: session.foodSubtotal,
      convenienceFee: session.convenienceFee,
      taxAmount: session.taxAmount,
      discountAmount: session.discountAmount,
      totalAmount: session.totalAmount,
      pickupCode,
      contactSnapshot: {
        name: contact?.name || req.user.name,
        email: contact?.email || req.user.email,
        phone: contact?.phone || req.user.phone || '',
      },
    });

    session.status = 'completed';
    session.userId = req.user._id;
    await session.save();

    if (session.couponCode) {
      await Coupon.updateOne({ code: session.couponCode }, { $inc: { usedCount: 1 } });
    }

    if (session.foodItems.length > 0) {
      await FoodOrder.findOneAndUpdate(
        { bookingSessionId: session.sessionId },
        {
          bookingId: booking._id,
          userId: req.user._id,
          pickupCode,
          status: 'confirmed',
        }
      );
      // Decrement food stock safely
      for (const item of session.foodItems) {
        await FoodProduct.updateOne(
          { _id: item.productId, stock: { $gte: item.quantity } },
          { $inc: { stock: -item.quantity } }
        );
      }
    }

    res.status(201).json({ booking, message: 'Booking confirmed' });
  })
);

router.post(
  '/fail',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { bookingSessionId, reason } = req.body;
    res.json({
      recorded: true,
      bookingSessionId,
      reason: reason || 'Payment cancelled or declined',
      message: 'Payment was not completed. Your seats remain temporarily held until the timer expires.',
    });
  })
);

export default router;

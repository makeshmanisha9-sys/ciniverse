import express from 'express';
import { body } from 'express-validator';
import BookingSession from '../models/BookingSession.js';
import FoodProduct from '../models/FoodProduct.js';
import FoodOrder from '../models/FoodOrder.js';
import Coupon from '../models/Coupon.js';
import Show from '../models/Show.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { optionalAuth } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { calculateSessionTotals } from '../utils/pricing.js';

const router = express.Router();

async function loadPopulatedSession(sessionId) {
  return BookingSession.findOne({ sessionId }).populate({
    path: 'showId',
    populate: [
      { path: 'movieId', select: 'title poster backdrop duration certification languages genres' },
      { path: 'cinemaId', select: 'name area address city coordinates' },
      { path: 'screenId', select: 'name formats' },
    ],
  });
}

router.get(
  '/:sessionId',
  asyncHandler(async (req, res) => {
    const session = await loadPopulatedSession(req.params.sessionId);
    if (!session) {
      return res.status(404).json({ message: 'Booking session not found' });
    }

    if (session.status === 'active' && new Date(session.expiresAt) <= new Date()) {
      session.status = 'expired';
      await session.save();
      await Show.updateOne(
        { _id: session.showId?._id || session.showId },
        { $pull: { 'inventory.heldSeats': { sessionId: session.sessionId } } }
      );
    }

    res.json({ session });
  })
);

router.put(
  '/:sessionId/food',
  optionalAuth,
  [
    body('items').isArray().withMessage('items must be an array'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const session = await BookingSession.findOne({ sessionId: req.params.sessionId });
    if (!session) return res.status(404).json({ message: 'Booking session not found' });
    if (session.status !== 'active' || new Date(session.expiresAt) <= new Date()) {
      return res.status(410).json({ message: 'Booking session expired. Please re-select your seats.' });
    }

    const requestedItems = req.body.items || [];
    const productIds = requestedItems.map((i) => i.productId).filter(Boolean);
    const dbProducts = await FoodProduct.find({ _id: { $in: productIds } });
    const productMap = new Map(dbProducts.map((p) => [p._id.toString(), p]));

    const verifiedFoodItems = [];
    for (const item of requestedItems) {
      const qty = Math.max(0, Math.min(20, parseInt(item.quantity, 10) || 0));
      if (qty === 0) continue;
      const product = productMap.get(String(item.productId));
      if (!product || !product.availability) {
        return res.status(400).json({ message: `Food item is unavailable` });
      }
      const sizeObj =
        (product.sizes || []).find((s) => s.label === item.size) ||
        (product.sizes && product.sizes[0]) || { label: 'Regular', priceDelta: 0 };

      const unitPrice = product.price + (sizeObj.priceDelta || 0);
      verifiedFoodItems.push({
        productId: product._id,
        name: product.name,
        size: sizeObj.label,
        quantity: qty,
        unitPrice,
        image: product.image,
        category: product.category,
      });
    }

    let coupon = null;
    if (session.couponCode) {
      coupon = await Coupon.findOne({ code: session.couponCode, active: true });
    }

    const totals = calculateSessionTotals({
      seatDetails: session.seatDetails,
      foodItems: verifiedFoodItems,
      coupon,
    });

    session.foodItems = verifiedFoodItems;
    if (req.user && !session.userId) session.userId = req.user._id;
    Object.assign(session, totals);
    // Refresh hold gently (+5 min up to max 15 min from now) while actively ordering snacks
    const refreshedExpiry = new Date(Math.max(new Date(session.expiresAt).getTime(), Date.now() + 8 * 60 * 1000));
    session.expiresAt = refreshedExpiry;
    await session.save();

    await Show.updateOne(
      { _id: session.showId, 'inventory.heldSeats.sessionId': session.sessionId },
      { $set: { 'inventory.heldSeats.$[elem].expiresAt': refreshedExpiry } },
      { arrayFilters: [{ 'elem.sessionId': session.sessionId }] }
    );

    if (verifiedFoodItems.length > 0) {
      await FoodOrder.findOneAndUpdate(
        { bookingSessionId: session.sessionId },
        {
          bookingSessionId: session.sessionId,
          userId: session.userId,
          products: verifiedFoodItems.map((f) => ({
            productId: f.productId,
            name: f.name,
            size: f.size,
            quantity: f.quantity,
            unitPrice: f.unitPrice,
          })),
          total: totals.foodSubtotal,
          status: 'in_session',
        },
        { upsert: true, new: true }
      );
    } else {
      await FoodOrder.deleteOne({ bookingSessionId: session.sessionId, status: 'in_session' });
    }

    const populated = await loadPopulatedSession(session.sessionId);
    res.json({ session: populated });
  })
);

router.post(
  '/:sessionId/coupon',
  [body('code').trim().notEmpty().withMessage('Coupon code is required')],
  validateRequest,
  asyncHandler(async (req, res) => {
    const session = await BookingSession.findOne({ sessionId: req.params.sessionId });
    if (!session) return res.status(404).json({ message: 'Booking session not found' });

    const code = String(req.body.code).trim().toUpperCase();
    if (code === 'REMOVE') {
      session.couponCode = '';
      const totals = calculateSessionTotals({
        seatDetails: session.seatDetails,
        foodItems: session.foodItems,
        coupon: null,
      });
      Object.assign(session, totals);
      await session.save();
      const populated = await loadPopulatedSession(session.sessionId);
      return res.json({ session: populated, message: 'Coupon removed' });
    }

    const coupon = await Coupon.findOne({ code, active: true });
    if (!coupon) {
      return res.status(404).json({ message: 'Invalid or inactive coupon code' });
    }
    if (coupon.expiryDate && new Date(coupon.expiryDate) <= new Date()) {
      return res.status(400).json({ message: 'This coupon has expired' });
    }
    if (coupon.usedCount >= coupon.usageLimit) {
      return res.status(400).json({ message: 'Coupon usage limit reached' });
    }

    const eligibleSubtotal = session.ticketSubtotal + session.foodSubtotal;
    if (eligibleSubtotal < (coupon.minAmount || 0)) {
      return res.status(400).json({
        message: `Minimum order value of ₹${coupon.minAmount} required for ${coupon.code}`,
      });
    }

    const totals = calculateSessionTotals({
      seatDetails: session.seatDetails,
      foodItems: session.foodItems,
      coupon,
    });

    Object.assign(session, totals);
    await session.save();
    const populated = await loadPopulatedSession(session.sessionId);
    res.json({ session: populated, message: `Coupon ${coupon.code} applied!` });
  })
);

export default router;

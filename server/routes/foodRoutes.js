import express from 'express';
import FoodProduct from '../models/FoodProduct.js';
import FoodOrder from '../models/FoodOrder.js';
import BookingSession from '../models/BookingSession.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { optionalAuth } from '../middleware/auth.js';

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { category, search, includeUnavailable } = req.query;
    const filter = {};
    if (includeUnavailable !== 'true') filter.availability = true;
    if (category && category !== 'All') filter.category = category;
    if (search && search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: rx }, { description: rx }, { category: rx }];
    }

    const products = await FoodProduct.find(filter).sort({ category: 1, price: 1 });
    res.json({ products, count: products.length });
  })
);

router.get(
  '/categories',
  asyncHandler(async (req, res) => {
    const categories = ['Popcorn', 'Combos', 'Pizza', 'Burgers', 'Snacks', 'Beverages', 'Desserts'];
    res.json({ categories });
  })
);

router.post(
  '/orders',
  optionalAuth,
  asyncHandler(async (req, res) => {
    const { bookingSessionId, items = [] } = req.body;
    if (!bookingSessionId) {
      return res.status(400).json({ message: 'bookingSessionId is required' });
    }
    const session = await BookingSession.findOne({ sessionId: bookingSessionId });
    if (!session) {
      return res.status(404).json({ message: 'Booking session not found' });
    }
    const dbProducts = await FoodProduct.find({
      _id: { $in: items.map((i) => i.productId) },
    });
    const map = new Map(dbProducts.map((p) => [p._id.toString(), p]));
    const products = [];
    let total = 0;

    for (const item of items) {
      const p = map.get(String(item.productId));
      if (!p) continue;
      const sizeObj = (p.sizes || []).find((s) => s.label === item.size) || p.sizes?.[0] || { label: 'Regular', priceDelta: 0 };
      const unitPrice = p.price + (sizeObj.priceDelta || 0);
      const quantity = Math.max(1, parseInt(item.quantity, 10) || 1);
      total += unitPrice * quantity;
      products.push({
        productId: p._id,
        name: p.name,
        size: sizeObj.label,
        quantity,
        unitPrice,
      });
    }

    const order = await FoodOrder.findOneAndUpdate(
      { bookingSessionId },
      {
        bookingSessionId,
        userId: req.user?._id || session.userId,
        products,
        total,
        status: 'in_session',
      },
      { upsert: true, new: true }
    );

    res.status(201).json({ order });
  })
);

export default router;

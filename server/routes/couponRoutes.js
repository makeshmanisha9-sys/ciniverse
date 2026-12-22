import express from 'express';
import Coupon from '../models/Coupon.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const coupons = await Coupon.find({
      active: true,
      expiryDate: { $gt: new Date() },
    }).sort({ createdAt: -1 });
    res.json({ coupons });
  })
);

export default router;

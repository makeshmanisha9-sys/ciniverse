import express from 'express';
import { body } from 'express-validator';
import Cinema from '../models/Cinema.js';
import Screen from '../models/Screen.js';
import Show from '../models/Show.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { city, search, area, format, facility } = req.query;
    const filter = {};
    if (city && city !== 'All') filter.city = new RegExp(`^${city}$`, 'i');
    if (area && area !== 'All') filter.area = new RegExp(area, 'i');
    if (format && format !== 'All') filter.formats = format;
    if (facility && facility !== 'All') filter.facilities = facility;
    if (search && search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [{ name: rx }, { area: rx }, { address: rx }];
    }

    const cinemas = await Cinema.find(filter).populate('screens', 'name formats rows seatsPerRow');
    res.json({ cinemas, count: cinemas.length });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const cinema = await Cinema.findById(req.params.id).populate('screens');
    if (!cinema) return res.status(404).json({ message: 'Cinema not found' });

    const shows = await Show.find({ cinemaId: cinema._id, status: 'active' })
      .populate('movieId', 'title poster fallbackPoster genres languages duration certification rating')
      .populate('screenId', 'name formats')
      .sort({ date: 1, startTime: 1 });

    res.json({ cinema, shows });
  })
);

router.post(
  '/',
  requireAuth,
  requireAdmin,
  [
    body('name').trim().notEmpty().withMessage('Cinema name is required'),
    body('address').trim().notEmpty().withMessage('Address is required'),
    body('area').trim().notEmpty().withMessage('Area is required'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const cinema = await Cinema.create(req.body);
    res.status(201).json({ cinema });
  })
);

router.put(
  '/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const cinema = await Cinema.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!cinema) return res.status(404).json({ message: 'Cinema not found' });
    res.json({ cinema });
  })
);

router.delete(
  '/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const cinema = await Cinema.findByIdAndDelete(req.params.id);
    if (!cinema) return res.status(404).json({ message: 'Cinema not found' });
    await Screen.deleteMany({ cinemaId: cinema._id });
    res.json({ message: 'Cinema removed' });
  })
);

export default router;

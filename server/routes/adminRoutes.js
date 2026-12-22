import express from 'express';
import Movie from '../models/Movie.js';
import Cinema from '../models/Cinema.js';
import Screen from '../models/Screen.js';
import Show from '../models/Show.js';
import Booking from '../models/Booking.js';
import User from '../models/User.js';
import FoodProduct from '../models/FoodProduct.js';
import FoodOrder from '../models/FoodOrder.js';
import AudioProfile from '../models/AudioProfile.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { invalidateAllRecommendationCache } from '../controllers/smartSeatRecommendationController.js';

const router = express.Router();

router.use(requireAuth, requireAdmin);

router.get(
  '/analytics',
  asyncHandler(async (req, res) => {
    const [
      totalBookings,
      confirmedBookings,
      totalUsers,
      activeMovies,
      cinemaCount,
      foodOrdersCount,
      recentBookings,
    ] = await Promise.all([
      Booking.countDocuments(),
      Booking.find({ bookingStatus: 'confirmed' }),
      User.countDocuments(),
      Movie.countDocuments({ status: 'now_showing' }),
      Cinema.countDocuments(),
      FoodOrder.countDocuments({ status: { $ne: 'in_session' } }),
      Booking.find()
        .populate({
          path: 'showId',
          populate: [
            { path: 'movieId', select: 'title' },
            { path: 'cinemaId', select: 'name' },
          ],
        })
        .populate('userId', 'name email')
        .sort({ createdAt: -1 })
        .limit(8),
    ]);

    const totalRevenue = confirmedBookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
    const foodRevenue = confirmedBookings.reduce((sum, b) => sum + (b.foodSubtotal || 0), 0);

    res.json({
      stats: {
        totalBookings,
        confirmedCount: confirmedBookings.length,
        totalRevenue,
        foodRevenue,
        totalUsers,
        activeMovies,
        cinemaCount,
        foodOrdersCount,
      },
      recentBookings,
    });
  })
);

// Screens CRUD
router.get(
  '/screens',
  asyncHandler(async (req, res) => {
    const screens = await Screen.find().populate('cinemaId', 'name area city');
    res.json({ screens });
  })
);

router.post(
  '/screens',
  asyncHandler(async (req, res) => {
    const { cinemaId, name, formats = ['2D'], rows = 8, seatsPerRow = 12 } = req.body;
    const rowLetters = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
    const seats = [];
    for (let r = 0; r < rows; r++) {
      const rowLabel = rowLetters[r] || `R${r + 1}`;
      const category = r >= rows - 1 ? 'recliner' : r >= Math.floor(rows * 0.45) ? 'premium' : 'standard';
      for (let c = 0; c < seatsPerRow; c++) {
        seats.push({
          seatId: `${rowLabel}${c + 1}`,
          row: rowLabel,
          rowIndex: r,
          colIndex: c,
          number: c + 1,
          category: r === 0 && (c === 0 || c === seatsPerRow - 1) ? 'accessible' : category,
          isAisleAfter: c === 2 || c === seatsPerRow - 4,
        });
      }
    }
    const screen = await Screen.create({ cinemaId, name, formats, rows, seatsPerRow, seats });
    await Cinema.updateOne({ _id: cinemaId }, { $addToSet: { screens: screen._id } });
    res.status(201).json({ screen });
  })
);

router.delete(
  '/screens/:id',
  asyncHandler(async (req, res) => {
    const screen = await Screen.findByIdAndDelete(req.params.id);
    if (!screen) return res.status(404).json({ message: 'Screen not found' });
    await Cinema.updateOne({ _id: screen.cinemaId }, { $pull: { screens: screen._id } });
    res.json({ message: 'Screen deleted' });
  })
);

// Shows CRUD
router.post(
  '/shows',
  asyncHandler(async (req, res) => {
    const screen = await Screen.findById(req.body.screenId);
    if (!screen) return res.status(404).json({ message: 'Screen not found' });
    const show = await Show.create({
      ...req.body,
      inventory: {
        totalSeats: screen.seats.length,
        bookedSeats: [],
        unavailableSeats: [],
        heldSeats: [],
      },
    });
    res.status(201).json({ show });
  })
);

router.put(
  '/shows/:id',
  asyncHandler(async (req, res) => {
    const show = await Show.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!show) return res.status(404).json({ message: 'Show not found' });
    res.json({ show });
  })
);

router.delete(
  '/shows/:id',
  asyncHandler(async (req, res) => {
    await Show.findByIdAndDelete(req.params.id);
    res.json({ message: 'Show deleted' });
  })
);

// Food CRUD
router.post(
  '/food',
  asyncHandler(async (req, res) => {
    const { name, category, description, price } = req.body;
    if (!name || !category || !description || Number(price) <= 0) {
      return res.status(400).json({ message: 'Valid name, category, description, and positive price are required' });
    }
    const product = await FoodProduct.create(req.body);
    res.status(201).json({ product });
  })
);

router.put(
  '/food/:id',
  asyncHandler(async (req, res) => {
    const product = await FoodProduct.findByIdAndUpdate(req.params.id, req.body, { new: true });
    if (!product) return res.status(404).json({ message: 'Food product not found' });
    res.json({ product });
  })
);

router.delete(
  '/food/:id',
  asyncHandler(async (req, res) => {
    await FoodProduct.findByIdAndDelete(req.params.id);
    res.json({ message: 'Food product deleted' });
  })
);

router.get(
  '/food-orders',
  asyncHandler(async (req, res) => {
    const orders = await FoodOrder.find({ status: { $ne: 'in_session' } })
      .populate('bookingId', 'bookingReference')
      .populate('userId', 'name email')
      .sort({ createdAt: -1 });
    res.json({ orders });
  })
);

// Bookings & Users admin management
router.get(
  '/bookings',
  asyncHandler(async (req, res) => {
    const { search } = req.query;
    const bookings = await Booking.find()
      .populate('userId', 'name email')
      .populate({
        path: 'showId',
        populate: [
          { path: 'movieId', select: 'title' },
          { path: 'cinemaId', select: 'name' },
        ],
      })
      .sort({ createdAt: -1 });

    const filtered = search
      ? bookings.filter(
          (b) =>
            b.bookingReference.toLowerCase().includes(search.toLowerCase()) ||
            b.userId?.email?.toLowerCase().includes(search.toLowerCase()) ||
            b.showId?.movieId?.title?.toLowerCase().includes(search.toLowerCase())
        )
      : bookings;

    res.json({ bookings: filtered });
  })
);

router.get(
  '/users',
  asyncHandler(async (req, res) => {
    const users = await User.find().select('-passwordHash').sort({ createdAt: -1 });
    res.json({ users });
  })
);

router.put(
  '/users/:id/role',
  asyncHandler(async (req, res) => {
    const { role } = req.body;
    if (!['user', 'admin'].includes(role)) {
      return res.status(400).json({ message: 'Invalid role' });
    }
    const user = await User.findByIdAndUpdate(req.params.id, { role }, { new: true }).select('-passwordHash');
    res.json({ user });
  })
);

// Movie Provenance Verification & Trailer Management
router.put(
  '/movies/:id/verify',
  asyncHandler(async (req, res) => {
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ message: 'Movie not found' });

    if (req.body.verified !== undefined) {
      movie.provenance = {
        ...(movie.provenance?.toObject?.() || movie.provenance || {}),
        verified: Boolean(req.body.verified),
        isDatedSnapshot: req.body.verified ? false : movie.provenance?.isDatedSnapshot,
      };
    }
    if (req.body.trailer !== undefined) {
      movie.trailer = String(req.body.trailer || '').trim();
    }
    if (req.body.trailerSource !== undefined) {
      movie.trailerSource = String(req.body.trailerSource || '').trim();
    }
    if (req.body.trailerVerified !== undefined) {
      movie.trailerVerified = Boolean(req.body.trailerVerified);
    }
    await movie.save();
    res.json({ movie });
  })
);

// Screen Recommendation Weights & Dimensions Configuration
router.put(
  '/screens/:id/config',
  asyncHandler(async (req, res) => {
    const screen = await Screen.findById(req.params.id);
    if (!screen) return res.status(404).json({ message: 'Screen not found' });
    if (req.body.dimensions) {
      screen.dimensions = { ...(screen.dimensions?.toObject?.() || {}), ...req.body.dimensions };
    }
    if (req.body.recommendationConfig) {
      screen.recommendationConfig = {
        ...(screen.recommendationConfig?.toObject?.() || {}),
        ...req.body.recommendationConfig,
      };
    }
    await screen.save();
    invalidateAllRecommendationCache();
    res.json({ screen });
  })
);

// Audio Profiles CRUD
router.get(
  '/audio-profiles',
  asyncHandler(async (req, res) => {
    const profiles = await AudioProfile.find()
      .populate('cinemaId', 'name area')
      .populate('screenId', 'name formats');
    res.json({ profiles });
  })
);

router.put(
  '/audio-profiles/:screenId',
  asyncHandler(async (req, res) => {
    const screen = await Screen.findById(req.params.screenId);
    if (!screen) return res.status(404).json({ message: 'Screen not found' });
    const profile = await AudioProfile.findOneAndUpdate(
      { screenId: screen._id },
      {
        cinemaId: screen.cinemaId,
        screenId: screen._id,
        ...req.body,
      },
      { upsert: true, new: true, runValidators: true }
    )
      .populate('cinemaId', 'name area')
      .populate('screenId', 'name formats');
    invalidateAllRecommendationCache();
    res.json({ profile });
  })
);

export default router;

import express from 'express';
import { body } from 'express-validator';
import Movie from '../models/Movie.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = express.Router();

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { search, language, genre, certification, status, sort = 'popularity', featured } = req.query;
    const filter = {};

    if (status && status !== 'all') filter.status = status;
    if (featured === 'true') filter.featured = true;
    if (language && language !== 'All') filter.languages = language;
    if (genre && genre !== 'All') filter.genres = genre;
    if (certification && certification !== 'All') filter.certification = certification;
    if (search && search.trim()) {
      const rx = new RegExp(search.trim(), 'i');
      filter.$or = [{ title: rx }, { director: rx }, { genres: rx }, { languages: rx }];
    }

    const sortMap = {
      popularity: { popularityScore: -1, rating: -1 },
      rating: { rating: -1, popularityScore: -1 },
      releaseDate: { releaseDate: -1 },
      title: { title: 1 },
    };

    const movies = await Movie.find(filter).sort(sortMap[sort] || sortMap.popularity);
    res.json({ movies, count: movies.length });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const movie = await Movie.findById(req.params.id);
    if (!movie) {
      return res.status(404).json({ message: 'Movie not found' });
    }
    const similar = await Movie.find({
      _id: { $ne: movie._id },
      genres: { $in: movie.genres },
    })
      .sort({ rating: -1 })
      .limit(4);

    res.json({ movie, similar });
  })
);

router.post(
  '/:id/reviews',
  requireAuth,
  [
    body('rating').isFloat({ min: 1, max: 10 }).withMessage('Rating must be between 1 and 10'),
    body('comment').trim().isLength({ min: 3, max: 600 }).withMessage('Review comment must be 3-600 characters'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const movie = await Movie.findById(req.params.id);
    if (!movie) return res.status(404).json({ message: 'Movie not found' });

    movie.reviews.unshift({
      userId: req.user._id,
      userName: req.user.name,
      rating: Number(req.body.rating),
      comment: req.body.comment,
    });
    await movie.save();
    res.status(201).json({ reviews: movie.reviews });
  })
);

router.post(
  '/',
  requireAuth,
  requireAdmin,
  [
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('description').trim().notEmpty().withMessage('Description is required'),
    body('director').trim().notEmpty().withMessage('Director is required'),
    body('duration').isInt({ min: 30, max: 400 }).withMessage('Valid duration in minutes is required'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const movie = await Movie.create(req.body);
    res.status(201).json({ movie });
  })
);

router.put(
  '/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const movie = await Movie.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
    if (!movie) return res.status(404).json({ message: 'Movie not found' });
    res.json({ movie });
  })
);

router.delete(
  '/:id',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const movie = await Movie.findByIdAndDelete(req.params.id);
    if (!movie) return res.status(404).json({ message: 'Movie not found' });
    res.json({ message: 'Movie deleted' });
  })
);

export default router;

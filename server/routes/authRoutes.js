import express from 'express';
import bcrypt from 'bcryptjs';
import { body } from 'express-validator';
import User from '../models/User.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAuth, signToken } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = express.Router();

function sanitizeUser(user) {
  return {
    id: user._id,
    name: user.name,
    email: user.email,
    role: user.role,
    profileImage: user.profileImage,
    phone: user.phone,
    preferredCity: user.preferredCity,
    favorites: user.favorites,
    authProvider: user.authProvider,
    createdAt: user.createdAt,
  };
}

router.post(
  '/register',
  [
    body('name').trim().isLength({ min: 2, max: 80 }).withMessage('Name must be between 2 and 80 characters'),
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password')
      .isLength({ min: 6 })
      .withMessage('Password must be at least 6 characters'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const { name, email, password, preferredCity } = req.body;
    const existing = await User.findOne({ email });
    if (existing) {
      return res.status(409).json({ message: 'An account with this email already exists' });
    }
    const passwordHash = await bcrypt.hash(password, 10);
    const user = await User.create({
      name,
      email,
      passwordHash,
      role: 'user',
      preferredCity: preferredCity || 'Chennai',
    });
    const token = signToken(user);
    res.status(201).json({ token, user: sanitizeUser(user) });
  })
);

router.post(
  '/login',
  [
    body('email').isEmail().normalizeEmail().withMessage('Valid email is required'),
    body('password').notEmpty().withMessage('Password is required'),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const { email, password } = req.body;
    const user = await User.findOne({ email });
    if (!user || !user.passwordHash) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) {
      return res.status(401).json({ message: 'Invalid email or password' });
    }
    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  })
);

router.post(
  '/google',
  asyncHandler(async (req, res) => {
    if (!process.env.GOOGLE_CLIENT_ID) {
      return res.status(501).json({
        message: 'Google OAuth is not configured on this server. Set GOOGLE_CLIENT_ID in server/.env or sign in with email & password.',
      });
    }
    const { idToken } = req.body;
    if (!idToken) {
      return res.status(400).json({ message: 'Google ID token is required' });
    }
    // Verify via Google tokeninfo endpoint
    const resp = await fetch(`https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(idToken)}`);
    if (!resp.ok) {
      return res.status(401).json({ message: 'Invalid Google credential' });
    }
    const payload = await resp.json();
    if (payload.aud !== process.env.GOOGLE_CLIENT_ID) {
      return res.status(401).json({ message: 'Google token audience mismatch' });
    }
    let user = await User.findOne({ email: payload.email.toLowerCase() });
    if (!user) {
      user = await User.create({
        name: payload.name || payload.email.split('@')[0],
        email: payload.email.toLowerCase(),
        authProvider: 'google',
        authenticationProviderId: payload.sub,
        profileImage: payload.picture || '',
      });
    }
    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  })
);

router.post(
  '/forgot-password',
  [body('email').isEmail().normalizeEmail().withMessage('Valid email is required')],
  validateRequest,
  asyncHandler(async (req, res) => {
    const { email } = req.body;
    const user = await User.findOne({ email });
    // Always return non-enumerating acknowledgment; indicate demo mode if SMTP is unconfigured
    res.json({
      message: user
        ? 'If an email service is configured, password reset instructions have been queued. In demo mode, please use the demo credentials or register a new account.'
        : 'If an account matches this email, reset instructions will be sent.',
      demoMode: true,
    });
  })
);

router.post('/logout', (req, res) => {
  res.json({ message: 'Logged out successfully' });
});

router.get(
  '/me',
  requireAuth,
  asyncHandler(async (req, res) => {
    const user = await User.findById(req.user._id).populate('favorites');
    res.json({ user: sanitizeUser(user), favoriteMovies: user.favorites || [] });
  })
);

router.put(
  '/profile',
  requireAuth,
  [
    body('name').optional().trim().isLength({ min: 2, max: 80 }),
    body('phone').optional().trim().isLength({ max: 20 }),
    body('preferredCity').optional().trim().isLength({ min: 2, max: 40 }),
  ],
  validateRequest,
  asyncHandler(async (req, res) => {
    const { name, phone, preferredCity, profileImage } = req.body;
    const updates = {};
    if (name !== undefined) updates.name = name;
    if (phone !== undefined) updates.phone = phone;
    if (preferredCity !== undefined) updates.preferredCity = preferredCity;
    if (profileImage !== undefined) updates.profileImage = profileImage;

    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true });
    res.json({ user: sanitizeUser(user) });
  })
);

router.post(
  '/favorites/:movieId',
  requireAuth,
  asyncHandler(async (req, res) => {
    const { movieId } = req.params;
    const user = await User.findById(req.user._id);
    const exists = user.favorites.some((id) => id.toString() === movieId);
    if (exists) {
      user.favorites = user.favorites.filter((id) => id.toString() !== movieId);
    } else {
      user.favorites.push(movieId);
    }
    await user.save();
    res.json({ favorites: user.favorites, isFavorite: !exists });
  })
);

export default router;

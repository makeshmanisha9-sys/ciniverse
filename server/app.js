import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import {
  connectDatabase,
  getDbMode,
  getSupabaseConfigError,
  getSupabaseConfigStatus,
  hasSupabaseConfig,
  isDbConnected,
} from './config/db.js';
import { seedDatabase } from './utils/seedData.js';
import { notFound, errorHandler } from './middleware/errorHandler.js';

import authRoutes from './routes/authRoutes.js';
import movieRoutes from './routes/movieRoutes.js';
import cinemaRoutes from './routes/cinemaRoutes.js';
import showRoutes from './routes/showRoutes.js';
import seatRoutes from './routes/seatRoutes.js';
import sessionRoutes from './routes/sessionRoutes.js';
import foodRoutes from './routes/foodRoutes.js';
import paymentRoutes from './routes/paymentRoutes.js';
import bookingRoutes from './routes/bookingRoutes.js';
import adminRoutes from './routes/adminRoutes.js';
import couponRoutes from './routes/couponRoutes.js';
import syncRoutes from './routes/syncRoutes.js';

const app = express();
app.set('trust proxy', 1);

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));

const allowedOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / server-to-server / configured CLIENT_URL / localhost / Vercel domains
      if (
        !origin ||
        origin.startsWith('http://localhost:') ||
        origin.endsWith('.vercel.app') ||
        allowedOrigins.includes(origin)
      ) {
        return callback(null, true);
      }
      return callback(null, false);
    },
    credentials: true,
  })
);
app.use(express.json({ limit: '2mb' }));

const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
});
app.use('/api', apiLimiter);

let initPromise = null;

export async function ensureDatabaseReady() {
  if (!initPromise) {
    initPromise = (async () => {
      await connectDatabase();
      const seedResult = await seedDatabase({ force: false });
      if (seedResult.seeded) {
        console.log('[SEED]', seedResult.message);
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

app.get('/api/health', async (req, res) => {
  const supaStatus = getSupabaseConfigStatus();
  const dbConfigured = hasSupabaseConfig() || !process.env.VERCEL;
  let dbConnected = isDbConnected();
  let dbError = null;

  if (!dbConnected && dbConfigured) {
    try {
      await ensureDatabaseReady();
      dbConnected = isDbConnected();
    } catch (err) {
      dbError =
        err.message ||
        'Supabase database connection failed. Verify SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.';
    }
  } else if (!dbConfigured) {
    dbError = getSupabaseConfigError();
  }

  res.status(200).json({
    status: 'ok',
    service: 'CINEVERSE API',
    runtime: process.env.VERCEL ? 'vercel-serverless' : 'node-server',
    vercelEnv: supaStatus.vercelEnv,
    dbProvider: 'supabase',
    dbMode: getDbMode(),
    dbConfigured,
    hasSupabaseUrl: supaStatus.hasUrl,
    hasSupabaseKey: supaStatus.hasKey,
    dbConnected,
    ...(dbError ? { dbError } : {}),
    demoMode: true,
    razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    googleMapsConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY),
    googleAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID),
  });
});

// Lazily ensure DB connection before API routes (supports both persistent Node & Vercel serverless)
app.use('/api', async (req, res, next) => {
  if (req.path === '/health') return next();
  try {
    await ensureDatabaseReady();
    return next();
  } catch (err) {
    return res.status(err.statusCode || 503).json({
      message: err.message || 'Database service unavailable',
    });
  }
});

app.use('/api/auth', authRoutes);
app.use('/api/movies', movieRoutes);
app.use('/api/cinemas', cinemaRoutes);
app.use('/api/shows', showRoutes);
app.use('/api/seats', seatRoutes);
app.use('/api/sessions', sessionRoutes);
app.use('/api/food', foodRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/sync', syncRoutes);

app.use(notFound);
app.use(errorHandler);

export default app;

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { connectDatabase, getDbMode } from './config/db.js';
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
import MovieSourceService from './services/MovieSourceService.js';

const app = express();
const PORT = process.env.PORT || 5000;

app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
app.use(
  cors({
    origin: process.env.CLIENT_URL || 'http://localhost:5173',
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

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    service: 'CINEVERSE API',
    dbMode: getDbMode(),
    demoMode: true,
    razorpayConfigured: Boolean(process.env.RAZORPAY_KEY_ID && process.env.RAZORPAY_KEY_SECRET),
    googleMapsConfigured: Boolean(process.env.GOOGLE_MAPS_API_KEY),
    googleAuthConfigured: Boolean(process.env.GOOGLE_CLIENT_ID),
  });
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

async function startServer() {
  await connectDatabase();
  const seedResult = await seedDatabase({ force: false });
  if (seedResult.seeded) {
    console.log('[SEED]', seedResult.message);
  }
  MovieSourceService.startScheduledSync();
  app.listen(PORT, () => {
    console.log(`[SERVER] CINEVERSE API listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('[FATAL] Failed to start CINEVERSE server:', err);
  process.exit(1);
});

import express from 'express';
import MovieSourceService from '../services/MovieSourceService.js';
import { asyncHandler } from '../middleware/errorHandler.js';
import { requireAuth, requireAdmin } from '../middleware/auth.js';

const router = express.Router();

// Public status summary (last sync timestamp, source, counts)
router.get(
  '/status',
  asyncHandler(async (req, res) => {
    const logs = await MovieSourceService.getSyncHistory(5);
    res.json({
      source: 'https://seats.movie/chennai',
      lastSync: logs[0] || null,
      recentLogs: logs,
      intervalMinutes: Math.max(15, Number(process.env.SYNC_INTERVAL_MINUTES || 360)),
    });
  })
);

router.post(
  '/trigger',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const mode = req.body?.mode === 'snapshot_seed' ? 'snapshot_seed' : 'live_sync';
    const result = await MovieSourceService.synchronizeMovies({ mode });
    res.json(result);
  })
);

router.post(
  '/import-csv',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { csv } = req.body;
    const result = await MovieSourceService.importFromCSV(csv);
    res.json(result);
  })
);

router.post(
  '/import-json',
  requireAuth,
  requireAdmin,
  asyncHandler(async (req, res) => {
    const { movies } = req.body;
    const result = await MovieSourceService.importFromJSON(movies);
    res.json(result);
  })
);

export default router;

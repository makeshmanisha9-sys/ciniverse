import app, { ensureDatabaseReady } from './app.js';
import MovieSourceService from './services/MovieSourceService.js';

const PORT = process.env.PORT || 5000;

async function startServer() {
  await ensureDatabaseReady();
  MovieSourceService.startScheduledSync();
  app.listen(PORT, () => {
    console.log(`[SERVER] CINEVERSE API listening on http://localhost:${PORT}`);
  });
}

// Only bind a persistent HTTP port outside serverless environments (local / VM / Docker)
if (!process.env.VERCEL) {
  startServer().catch((err) => {
    console.error('[FATAL] Failed to start CINEVERSE server:', err);
    process.exit(1);
  });
}

export default app;

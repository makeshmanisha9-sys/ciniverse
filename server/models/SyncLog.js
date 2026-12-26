import { createSupabaseModel } from '../db/SupabaseModel.js';

const SyncLog = createSupabaseModel({
  name: 'SyncLog',
  table: 'cineverse_sync_logs',
  extractRow: (doc) => ({
    mode: doc.mode || 'live_sync',
    status: doc.status || 'success',
  }),
  applyDefaults: (doc) => ({
    source: 'https://seats.movie/chennai',
    mode: 'live_sync',
    robotsAllowed: true,
    robotsNote: '',
    importedCount: 0,
    updatedCount: 0,
    unavailableCount: 0,
    failedCount: 0,
    missingMetadataCount: 0,
    details: [],
    errorMessage: '',
    startedAt: new Date().toISOString(),
    finishedAt: new Date().toISOString(),
    ...doc,
  }),
});

export default SyncLog;

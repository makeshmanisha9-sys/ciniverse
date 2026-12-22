import mongoose from 'mongoose';

const syncLogSchema = new mongoose.Schema(
  {
    source: { type: String, required: true, default: 'https://seats.movie/chennai' },
    mode: {
      type: String,
      enum: ['live_sync', 'scheduled_sync', 'manual_csv_import', 'manual_json_import', 'snapshot_seed'],
      default: 'live_sync',
    },
    status: {
      type: String,
      enum: ['success', 'partial', 'blocked', 'failed'],
      required: true,
    },
    robotsAllowed: { type: Boolean, default: true },
    robotsNote: { type: String, default: '' },
    importedCount: { type: Number, default: 0 },
    updatedCount: { type: Number, default: 0 },
    unavailableCount: { type: Number, default: 0 },
    failedCount: { type: Number, default: 0 },
    missingMetadataCount: { type: Number, default: 0 },
    details: { type: [String], default: [] },
    errorMessage: { type: String, default: '' },
    startedAt: { type: Date, default: Date.now },
    finishedAt: { type: Date, default: Date.now },
  },
  { timestamps: true }
);

export default mongoose.model('SyncLog', syncLogSchema);

import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    userName: { type: String, required: true },
    rating: { type: Number, required: true, min: 1, max: 10 },
    comment: { type: String, required: true, trim: true, maxlength: 600 },
    createdAt: { type: Date, default: Date.now },
  },
  { _id: true }
);

const castMemberSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    role: { type: String, default: 'Actor' },
    image: { type: String, default: '' },
  },
  { _id: false }
);

const provenanceSchema = new mongoose.Schema(
  {
    source: { type: String, default: 'CINEVERSE Demo' },
    sourceUrl: { type: String, default: '' },
    syncMode: {
      type: String,
      enum: ['live_sync', 'dated_snapshot', 'manual_import', 'admin_created'],
      default: 'dated_snapshot',
    },
    verified: { type: Boolean, default: false },
    isDatedSnapshot: { type: Boolean, default: true },
    importedAt: { type: Date, default: Date.now },
    lastSyncedAt: { type: Date, default: null },
    missingMetadata: { type: [String], default: [] },
  },
  { _id: false }
);

const movieSchema = new mongoose.Schema(
  {
    externalId: { type: String, sparse: true, index: true },
    title: { type: String, required: true, trim: true, index: true },
    tagline: { type: String, default: '' },
    description: { type: String, default: '' },
    poster: { type: String, required: true },
    fallbackPoster: { type: String, default: '/images/posters/vettaiyan.svg' },
    backdrop: { type: String, required: true },
    trailer: { type: String, default: '' },
    trailerSource: { type: String, default: '' },
    trailerVerified: { type: Boolean, default: false },
    sourceUrl: { type: String, default: '' },
    popularityLabel: { type: String, default: '' },
    cast: { type: [castMemberSchema], default: [] },
    director: { type: String, default: 'TBA' },
    genres: { type: [String], default: [], index: true },
    languages: { type: [String], default: ['Tamil'], index: true },
    formats: { type: [String], default: ['2D'] },
    duration: { type: Number, default: 135 }, // minutes
    certification: {
      type: String,
      enum: ['U', 'U/A', 'UA', 'UA13+', 'UA16+', 'A', 'S', 'NR'],
      default: 'U/A',
    },
    releaseDate: { type: Date, default: Date.now },
    status: {
      type: String,
      enum: ['now_showing', 'coming_soon', 'unavailable', 'archived'],
      default: 'now_showing',
      index: true,
    },
    rating: { type: Number, default: 8.0, min: 0, max: 10 },
    popularityScore: { type: Number, default: 50, index: true },
    featured: { type: Boolean, default: false },
    isDemo: { type: Boolean, default: true },
    provenance: { type: provenanceSchema, default: () => ({}) },
    reviews: { type: [reviewSchema], default: [] },
  },
  { timestamps: true }
);

movieSchema.index({ title: 'text', description: 'text', director: 'text' });

export default mongoose.model('Movie', movieSchema);

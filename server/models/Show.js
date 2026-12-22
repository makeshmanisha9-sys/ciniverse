import mongoose from 'mongoose';

const heldSeatSchema = new mongoose.Schema(
  {
    seatId: { type: String, required: true },
    sessionId: { type: String, required: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    expiresAt: { type: Date, required: true },
  },
  { _id: false }
);

const showSchema = new mongoose.Schema(
  {
    movieId: { type: mongoose.Schema.Types.ObjectId, ref: 'Movie', required: true, index: true },
    cinemaId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cinema', required: true, index: true },
    screenId: { type: mongoose.Schema.Types.ObjectId, ref: 'Screen', required: true, index: true },
    date: { type: String, required: true, index: true }, // YYYY-MM-DD
    startTime: { type: String, required: true }, // HH:mm 24h
    format: { type: String, enum: ['2D', '3D', 'IMAX', '4DX'], default: '2D' },
    language: { type: String, required: true },
    ticketPricing: {
      standard: { type: Number, required: true, default: 190 },
      premium: { type: Number, required: true, default: 260 },
      recliner: { type: Number, required: true, default: 420 },
      accessible: { type: Number, required: true, default: 190 },
    },
    inventory: {
      totalSeats: { type: Number, required: true },
      bookedSeats: { type: [String], default: [] },
      unavailableSeats: { type: [String], default: [] },
      heldSeats: { type: [heldSeatSchema], default: [] },
    },
    status: {
      type: String,
      enum: ['active', 'cancelled', 'completed'],
      default: 'active',
    },
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

showSchema.index({ movieId: 1, date: 1, cinemaId: 1 });

export default mongoose.model('Show', showSchema);

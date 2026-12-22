import mongoose from 'mongoose';

const seatSchema = new mongoose.Schema(
  {
    seatId: { type: String, required: true }, // e.g., A1, B4
    row: { type: String, required: true },
    rowIndex: { type: Number, required: true },
    colIndex: { type: Number, required: true },
    number: { type: Number, required: true },
    category: {
      type: String,
      enum: ['standard', 'premium', 'recliner', 'accessible'],
      default: 'standard',
    },
    isAisleAfter: { type: Boolean, default: false },
    isBlocked: { type: Boolean, default: false },
    // Optional explicit physical seat coordinates (meters relative to screen center X=0, Z=0)
    coordinates: {
      x: { type: Number, default: null },
      y: { type: Number, default: null },
      z: { type: Number, default: null },
    },
  },
  { _id: false }
);

const screenSchema = new mongoose.Schema(
  {
    cinemaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cinema',
      required: true,
      index: true,
    },
    name: { type: String, required: true },
    formats: { type: [String], default: ['2D'] },
    rows: { type: Number, required: true },
    seatsPerRow: { type: Number, required: true },
    seats: { type: [seatSchema], default: [] },
    seatCategories: {
      standard: { label: { type: String, default: 'Classic' }, multiplier: { type: Number, default: 1 } },
      premium: { label: { type: String, default: 'Prime' }, multiplier: { type: Number, default: 1.35 } },
      recliner: { label: { type: String, default: 'Luxe Recliner' }, multiplier: { type: Number, default: 1.9 } },
      accessible: { label: { type: String, default: 'Accessible' }, multiplier: { type: Number, default: 1 } },
    },
    // Configurable auditorium dimensions & screen orientation (meters)
    dimensions: {
      widthMeters: { type: Number, default: 18 },
      depthMeters: { type: Number, default: 22 },
      screenWidthMeters: { type: Number, default: 14 },
      screenHeightMeters: { type: Number, default: 6.2 },
      screenCenterHeightMeters: { type: Number, default: 3.4 },
      screenPosition: {
        x: { type: Number, default: 0 },
        y: { type: Number, default: 3.4 },
        z: { type: Number, default: 0 },
      },
      screenYawDegrees: { type: Number, default: 0 },
      screenTiltDegrees: { type: Number, default: 0 },
      firstRowDistanceMeters: { type: Number, default: 4.5 },
      rowSpacingMeters: { type: Number, default: 1.15 },
      seatSpacingMeters: { type: Number, default: 0.72 },
      elevationPerRowMeters: { type: Number, default: 0.35 },
      eyeHeightMeters: { type: Number, default: 1.15 },
      isEstimatedDemo: { type: Boolean, default: true },
    },
    recommendationConfig: {
      viewWeights: {
        screenFill: { type: Number, default: 0.42 },
        centring: { type: Number, default: 0.38 },
        neckAngle: { type: Number, default: 0.2 },
      },
      pairWeights: {
        view: { type: Number, default: 0.5 },
        adjacency: { type: Number, default: 0.3 },
        comfort: { type: Number, default: 0.2 },
      },
      combinedWeights: {
        view: { type: Number, default: 0.65 },
        audio: { type: Number, default: 0.35 },
      },
    },
  },
  { timestamps: true }
);

export default mongoose.model('Screen', screenSchema);

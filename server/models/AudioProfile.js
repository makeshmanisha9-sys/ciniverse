import mongoose from 'mongoose';

const speakerCoordinateSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    label: { type: String, default: '' },
    type: {
      type: String,
      enum: [
        'screen_left',
        'screen_center',
        'screen_right',
        'side_surround',
        'rear_surround',
        'overhead_atmos',
        'subwoofer',
      ],
      required: true,
    },
    x: { type: Number, required: true },
    y: { type: Number, default: 3.0 },
    z: { type: Number, required: true },
  },
  { _id: false }
);

const audioProfileSchema = new mongoose.Schema(
  {
    cinemaId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Cinema',
      required: true,
      index: true,
    },
    screenId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Screen',
      required: true,
      unique: true,
      index: true,
    },
    audioFormat: {
      type: String,
      enum: ['Dolby Atmos', 'DTS:X', 'Dolby 7.1', 'IMAX 12-Channel', 'Auro 11.1', 'Standard Digital'],
      default: 'Dolby Atmos',
    },
    speakerConfiguration: {
      type: String,
      default: 'L/C/R Screen Array + Overhead Atmos Ceiling Channels',
    },
    surroundConfiguration: {
      type: String,
      default: 'Side & Rear Surround Arrays',
    },
    subwooferConfiguration: {
      type: String,
      default: 'Dual Front-Wall Subwoofers',
    },
    // Explicit physical speaker coordinates (in meters) when verified calibration data exists
    speakers: {
      type: [speakerCoordinateSchema],
      default: [],
    },
    // Calibrated acoustic listening sweet-spot in auditorium meters (screen center X=0, Z=0)
    referencePosition: {
      x: { type: Number, default: null },
      y: { type: Number, default: null },
      z: { type: Number, default: null },
    },
    speakerPositions: {
      screenChannels: { type: [Number], default: [-4.5, 0, 4.5] },
      sideSurroundsZRatio: { type: [Number], default: [0.35, 0.58, 0.8] },
      rearSurroundsXRatio: { type: [Number], default: [-0.35, 0.35] },
      overheadAtmosRowsRatio: { type: [Number], default: [0.45, 0.7] },
    },
    acousticReferenceZone: {
      idealRowRatio: { type: Number, default: 0.64 },
      idealColRatio: { type: Number, default: 0.5 },
      surroundClearanceMeters: { type: Number, default: 1.6 },
    },
    calibrationData: {
      type: mongoose.Schema.Types.Mixed,
      default: null,
    },
    source: {
      type: String,
      default: 'Estimated Auditorium Acoustics Model',
    },
    verified: {
      type: Boolean,
      default: false,
    },
  },
  { timestamps: true }
);

export default mongoose.model('AudioProfile', audioProfileSchema);

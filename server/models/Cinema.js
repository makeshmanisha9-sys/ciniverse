import mongoose from 'mongoose';

const cinemaSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, index: true },
    address: { type: String, required: true },
    area: { type: String, required: true },
    city: { type: String, required: true, default: 'Chennai', index: true },
    description: { type: String, default: '' },
    image: { type: String, default: '' },
    coordinates: {
      lat: { type: Number, required: true },
      lng: { type: Number, required: true },
    },
    facilities: {
      type: [String],
      default: ['Parking', 'Food Court', 'Dolby Atmos', 'Wheelchair Access'],
    },
    parkingAvailable: { type: Boolean, default: true },
    foodAvailable: { type: Boolean, default: true },
    formats: { type: [String], default: ['2D', '3D'] },
    screens: [{ type: mongoose.Schema.Types.ObjectId, ref: 'Screen' }],
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Cinema', cinemaSchema);

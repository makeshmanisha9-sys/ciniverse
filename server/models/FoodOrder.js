import mongoose from 'mongoose';

const foodOrderSchema = new mongoose.Schema(
  {
    bookingId: { type: mongoose.Schema.Types.ObjectId, ref: 'Booking', default: null },
    bookingSessionId: { type: String, required: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    products: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodProduct' },
        name: String,
        size: String,
        quantity: Number,
        unitPrice: Number,
      },
    ],
    total: { type: Number, required: true },
    pickupCode: { type: String, default: '' },
    status: {
      type: String,
      enum: ['in_session', 'confirmed', 'preparing', 'ready', 'picked_up', 'cancelled'],
      default: 'in_session',
    },
  },
  { timestamps: true }
);

export default mongoose.model('FoodOrder', foodOrderSchema);

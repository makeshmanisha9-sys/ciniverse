import mongoose from 'mongoose';

const foodSessionItemSchema = new mongoose.Schema(
  {
    productId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodProduct', required: true },
    name: { type: String, required: true },
    size: { type: String, default: 'Regular' },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    image: { type: String, default: '' },
    category: { type: String, default: '' },
  },
  { _id: false }
);

const seatDetailSchema = new mongoose.Schema(
  {
    seatId: { type: String, required: true },
    category: { type: String, required: true },
    price: { type: Number, required: true },
  },
  { _id: false }
);

const bookingSessionSchema = new mongoose.Schema(
  {
    sessionId: { type: String, required: true, unique: true, index: true },
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    showId: { type: mongoose.Schema.Types.ObjectId, ref: 'Show', required: true, index: true },
    seats: { type: [String], required: true },
    seatDetails: { type: [seatDetailSchema], default: [] },
    foodItems: { type: [foodSessionItemSchema], default: [] },
    couponCode: { type: String, default: '' },
    ticketSubtotal: { type: Number, default: 0 },
    foodSubtotal: { type: Number, default: 0 },
    convenienceFee: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, default: 0 },
    expiresAt: { type: Date, required: true, index: true },
    status: {
      type: String,
      enum: ['active', 'completed', 'expired', 'released'],
      default: 'active',
    },
  },
  { timestamps: true }
);

export default mongoose.model('BookingSession', bookingSessionSchema);

import mongoose from 'mongoose';

const bookingSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    showId: { type: mongoose.Schema.Types.ObjectId, ref: 'Show', required: true, index: true },
    bookingSessionId: { type: String, required: true, unique: true },
    seats: {
      type: [
        {
          seatId: String,
          category: String,
          price: Number,
        },
      ],
      required: true,
    },
    foodItems: {
      type: [
        {
          productId: { type: mongoose.Schema.Types.ObjectId, ref: 'FoodProduct' },
          name: String,
          size: String,
          quantity: Number,
          unitPrice: Number,
        },
      ],
      default: [],
    },
    bookingReference: { type: String, required: true, unique: true, index: true },
    paymentId: { type: String, default: '' },
    paymentOrderId: { type: String, default: '' },
    paymentMode: { type: String, enum: ['razorpay_test', 'demo_test'], default: 'demo_test' },
    paymentStatus: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending',
    },
    bookingStatus: {
      type: String,
      enum: ['pending', 'confirmed', 'cancelled'],
      default: 'pending',
    },
    couponCode: { type: String, default: '' },
    ticketSubtotal: { type: Number, required: true },
    foodSubtotal: { type: Number, default: 0 },
    convenienceFee: { type: Number, default: 0 },
    taxAmount: { type: Number, default: 0 },
    discountAmount: { type: Number, default: 0 },
    totalAmount: { type: Number, required: true },
    pickupCode: { type: String, default: '' },
    contactSnapshot: {
      name: String,
      email: String,
      phone: String,
    },
  },
  { timestamps: true }
);

export default mongoose.model('Booking', bookingSchema);

import { createSupabaseModel } from '../db/SupabaseModel.js';

const Booking = createSupabaseModel({
  name: 'Booking',
  table: 'cineverse_bookings',
  refs: {
    userId: 'User',
    showId: 'Show',
    'foodItems.productId': 'FoodProduct',
  },
  extractRow: (doc) => ({
    user_id: doc.userId ? String(doc.userId) : null,
    show_id: doc.showId ? String(doc.showId) : null,
    booking_reference: doc.bookingReference || '',
    booking_session_id: doc.bookingSessionId || '',
  }),
  applyDefaults: (doc) => ({
    foodItems: [],
    paymentId: '',
    paymentOrderId: '',
    paymentMode: 'demo_test',
    paymentStatus: 'pending',
    bookingStatus: 'pending',
    couponCode: '',
    foodSubtotal: 0,
    convenienceFee: 0,
    taxAmount: 0,
    discountAmount: 0,
    pickupCode: '',
    contactSnapshot: {},
    ...doc,
  }),
});

export default Booking;

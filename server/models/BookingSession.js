import { createSupabaseModel } from '../db/SupabaseModel.js';

const BookingSession = createSupabaseModel({
  name: 'BookingSession',
  table: 'cineverse_booking_sessions',
  refs: {
    userId: 'User',
    showId: 'Show',
    'foodItems.productId': 'FoodProduct',
  },
  extractRow: (doc) => ({
    session_id: doc.sessionId || '',
    user_id: doc.userId ? String(doc.userId) : null,
    show_id: doc.showId ? String(doc.showId) : null,
    status: doc.status || 'active',
  }),
  applyDefaults: (doc) => ({
    userId: null,
    seats: [],
    seatDetails: [],
    foodItems: [],
    couponCode: '',
    ticketSubtotal: 0,
    foodSubtotal: 0,
    convenienceFee: 0,
    taxAmount: 0,
    discountAmount: 0,
    totalAmount: 0,
    status: 'active',
    ...doc,
  }),
});

export default BookingSession;

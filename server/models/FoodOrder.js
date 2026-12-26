import { createSupabaseModel } from '../db/SupabaseModel.js';

const FoodOrder = createSupabaseModel({
  name: 'FoodOrder',
  table: 'cineverse_food_orders',
  refs: {
    bookingId: 'Booking',
    userId: 'User',
    'products.productId': 'FoodProduct',
  },
  extractRow: (doc) => ({
    booking_session_id: doc.bookingSessionId || null,
    booking_id: doc.bookingId ? String(doc.bookingId) : null,
    user_id: doc.userId ? String(doc.userId) : null,
    status: doc.status || 'in_session',
  }),
  applyDefaults: (doc) => ({
    bookingId: null,
    userId: null,
    products: [],
    pickupCode: '',
    status: 'in_session',
    ...doc,
  }),
});

export default FoodOrder;

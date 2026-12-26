import { createSupabaseModel } from '../db/SupabaseModel.js';

const Coupon = createSupabaseModel({
  name: 'Coupon',
  table: 'cineverse_coupons',
  extractRow: (doc) => ({
    code: doc.code ? String(doc.code).toUpperCase().trim() : '',
    active: doc.active !== false,
  }),
  applyDefaults: (doc) => ({
    description: '',
    minAmount: 0,
    maxDiscount: 500,
    usageLimit: 1000,
    usedCount: 0,
    active: true,
    ...doc,
    code: doc.code ? String(doc.code).toUpperCase().trim() : doc.code,
  }),
});

export default Coupon;

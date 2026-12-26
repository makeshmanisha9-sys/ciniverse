import { createSupabaseModel } from '../db/SupabaseModel.js';

const FoodProduct = createSupabaseModel({
  name: 'FoodProduct',
  table: 'cineverse_food_products',
  extractRow: (doc) => ({
    name: doc.name || '',
    category: doc.category || 'Snacks',
    availability: doc.availability !== false,
  }),
  applyDefaults: (doc) => ({
    image: '',
    sizes: [
      { label: 'Regular', priceDelta: 0 },
      { label: 'Large', priceDelta: 60 },
    ],
    availability: true,
    stock: 100,
    animType: 'snack',
    isVeg: true,
    calories: 280,
    isDemo: true,
    ...doc,
  }),
});

export default FoodProduct;

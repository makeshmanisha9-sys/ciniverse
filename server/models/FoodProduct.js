import mongoose from 'mongoose';

const sizeOptionSchema = new mongoose.Schema(
  {
    label: { type: String, required: true },
    priceDelta: { type: Number, default: 0 },
  },
  { _id: false }
);

const foodProductSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: {
      type: String,
      enum: ['Popcorn', 'Combos', 'Pizza', 'Burgers', 'Snacks', 'Beverages', 'Desserts'],
      required: true,
      index: true,
    },
    description: { type: String, required: true },
    image: { type: String, default: '' },
    price: { type: Number, required: true, min: 0 },
    sizes: {
      type: [sizeOptionSchema],
      default: [
        { label: 'Regular', priceDelta: 0 },
        { label: 'Large', priceDelta: 60 },
      ],
    },
    availability: { type: Boolean, default: true },
    stock: { type: Number, default: 100, min: 0 },
    animType: {
      type: String,
      enum: ['popcorn', 'beverage', 'pizza', 'burger', 'snack', 'dessert'],
      default: 'snack',
    },
    isVeg: { type: Boolean, default: true },
    calories: { type: Number, default: 280 },
    isDemo: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('FoodProduct', foodProductSchema);

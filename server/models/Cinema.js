import { createSupabaseModel } from '../db/SupabaseModel.js';

const Cinema = createSupabaseModel({
  name: 'Cinema',
  table: 'cineverse_cinemas',
  refs: {
    screens: 'Screen',
  },
  extractRow: (doc) => ({
    name: doc.name || '',
    city: doc.city || 'Chennai',
  }),
  applyDefaults: (doc) => ({
    city: 'Chennai',
    description: '',
    image: '',
    facilities: ['Parking', 'Food Court', 'Dolby Atmos', 'Wheelchair Access'],
    parkingAvailable: true,
    foodAvailable: true,
    formats: ['2D', '3D'],
    screens: [],
    isDemo: true,
    ...doc,
  }),
});

export default Cinema;

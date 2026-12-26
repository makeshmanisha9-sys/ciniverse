import { createSupabaseModel } from '../db/SupabaseModel.js';

const Screen = createSupabaseModel({
  name: 'Screen',
  table: 'cineverse_screens',
  refs: {
    cinemaId: 'Cinema',
  },
  extractRow: (doc) => ({
    cinema_id: doc.cinemaId ? String(doc.cinemaId) : null,
    name: doc.name || '',
  }),
  applyDefaults: (doc) => ({
    format: '2D',
    rows: 10,
    cols: 16,
    seatCategories: {},
    seats: [],
    dimensions: {},
    audioSupported: false,
    ...doc,
  }),
});

export default Screen;

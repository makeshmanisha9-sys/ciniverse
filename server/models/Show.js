import { createSupabaseModel } from '../db/SupabaseModel.js';

const Show = createSupabaseModel({
  name: 'Show',
  table: 'cineverse_shows',
  refs: {
    movieId: 'Movie',
    cinemaId: 'Cinema',
    screenId: 'Screen',
  },
  extractRow: (doc) => ({
    movie_id: doc.movieId ? String(doc.movieId) : null,
    cinema_id: doc.cinemaId ? String(doc.cinemaId) : null,
    screen_id: doc.screenId ? String(doc.screenId) : null,
    date: doc.date || '',
    start_time: doc.startTime || '',
    status: doc.status || 'active',
  }),
  applyDefaults: (doc) => ({
    format: '2D',
    language: 'Tamil',
    ticketPricing: {},
    status: 'active',
    isDemo: true,
    ...doc,
    inventory: {
      bookedSeats: [],
      unavailableSeats: [],
      heldSeats: [],
      ...(doc.inventory || {}),
    },
  }),
});

export default Show;

import { createSupabaseModel } from '../db/SupabaseModel.js';

const Movie = createSupabaseModel({
  name: 'Movie',
  table: 'cineverse_movies',
  refs: {
    'reviews.userId': 'User',
  },
  extractRow: (doc) => ({
    external_id: doc.externalId ? String(doc.externalId) : null,
    title: doc.title || 'Untitled',
    status: doc.status || 'now_showing',
  }),
  applyDefaults: (doc) => ({
    tagline: '',
    description: '',
    fallbackPoster: '/images/posters/vettaiyan.svg',
    trailer: '',
    trailerSource: '',
    trailerVerified: false,
    sourceUrl: '',
    popularityLabel: '',
    cast: [],
    director: 'TBA',
    genres: [],
    languages: ['Tamil'],
    formats: ['2D'],
    duration: 135,
    certification: 'U/A',
    releaseDate: new Date().toISOString(),
    status: 'now_showing',
    rating: 8.0,
    popularityScore: 50,
    featured: false,
    isDemo: true,
    reviews: [],
    ...doc,
    provenance: {
      source: 'CINEVERSE Demo',
      sourceUrl: '',
      syncMode: 'dated_snapshot',
      verified: false,
      isDatedSnapshot: true,
      importedAt: new Date().toISOString(),
      lastSyncedAt: null,
      missingMetadata: [],
      ...(doc.provenance || {}),
    },
  }),
});

export default Movie;

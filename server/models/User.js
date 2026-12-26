import { createSupabaseModel } from '../db/SupabaseModel.js';

const User = createSupabaseModel({
  name: 'User',
  table: 'cineverse_users',
  refs: {
    favorites: 'Movie',
  },
  extractRow: (doc) => ({
    email: doc.email ? String(doc.email).toLowerCase().trim() : null,
  }),
  applyDefaults: (doc) => ({
    passwordHash: null,
    authenticationProviderId: null,
    authProvider: 'local',
    role: 'user',
    profileImage: '',
    phone: '',
    preferredCity: 'Chennai',
    favorites: [],
    ...doc,
    name: doc.name ? String(doc.name).trim() : doc.name,
    email: doc.email ? String(doc.email).toLowerCase().trim() : doc.email,
  }),
});

export default User;

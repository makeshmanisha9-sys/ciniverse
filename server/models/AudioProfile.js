import { createSupabaseModel } from '../db/SupabaseModel.js';

const AudioProfile = createSupabaseModel({
  name: 'AudioProfile',
  table: 'cineverse_audio_profiles',
  refs: {
    cinemaId: 'Cinema',
    screenId: 'Screen',
  },
  extractRow: (doc) => ({
    cinema_id: doc.cinemaId ? String(doc.cinemaId) : null,
    screen_id: doc.screenId ? String(doc.screenId) : null,
  }),
  applyDefaults: (doc) => ({
    audioFormat: 'Dolby 7.1 Surround',
    speakerConfiguration: {},
    surroundConfiguration: {},
    calibrationData: {},
    verified: false,
    source: 'Estimated auditorium geometry',
    ...doc,
  }),
});

export default AudioProfile;

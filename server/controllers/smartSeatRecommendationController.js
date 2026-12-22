import Show from '../models/Show.js';
import Screen from '../models/Screen.js';
import AudioProfile from '../models/AudioProfile.js';
import { computeAuditoriumSeatGeometry } from '../services/recommendations/seatGeometryService.js';
import { evaluateViewScores } from '../services/recommendations/viewRecommendationService.js';
import { evaluateAudioRecommendations } from '../services/recommendations/audioRecommendationService.js';
import { evaluatePerfectTwo } from '../services/recommendations/coupleSeatRecommendationService.js';
import { evaluateBestValue } from '../services/recommendations/valueRecommendationService.js';

/**
 * Bounded LRU recommendation cache to avoid recalculating every seat unnecessarily.
 * Invalidated on seat holds, releases, bookings, cancellations, screen geometry edits,
 * and audio profile updates, and keyed by active inventory & expired-hold state.
 */
const MAX_CACHE_ENTRIES = 120;
const recommendationCache = new Map();

export function invalidateRecommendationCache(showId) {
  if (!showId) return;
  const prefix = `${String(showId)}:`;
  for (const key of recommendationCache.keys()) {
    if (key.startsWith(prefix)) {
      recommendationCache.delete(key);
    }
  }
}

export function invalidateAllRecommendationCache() {
  recommendationCache.clear();
}

function buildCacheKey({ show, screen, audioProfile, groupSize, preference, maxBudget }) {
  const now = Date.now();
  const bookedSig = (show.inventory?.bookedSeats || []).join(',');
  const unavailSig = (show.inventory?.unavailableSeats || []).join(',');
  const activeHeldSig = (show.inventory?.heldSeats || [])
    .filter((h) => new Date(h.expiresAt).getTime() > now)
    .map((h) => h.seatId)
    .sort()
    .join(',');

  const screenSig = screen.updatedAt ? new Date(screen.updatedAt).getTime() : screen.seats?.length || 0;
  const audioSig = audioProfile?.updatedAt
    ? `${new Date(audioProfile.updatedAt).getTime()}_${audioProfile.verified ? 'v' : 'u'}`
    : 'none';
  const priceSig = JSON.stringify(show.ticketPricing || {});

  return [
    String(show._id || 'anon'),
    String(screen._id || 'scr'),
    screenSig,
    audioSig,
    priceSig,
    bookedSig,
    unavailSig,
    activeHeldSig,
    groupSize,
    preference,
    maxBudget || '',
  ].join(':');
}

/**
 * Core pure computation orchestrating:
 *  - seatGeometryService
 *  - viewRecommendationService
 *  - audioRecommendationService
 *  - coupleSeatRecommendationService ("FIND MY PERFECT TWO")
 *  - valueRecommendationService
 */
export function computeSeatRecommendations({
  screen,
  show,
  audioProfile = null,
  groupSize = 2,
  preference = 'any',
  maxBudget = null,
}) {
  // 1. Auditorium geometry & optical angles
  const seatsWithGeometry = computeAuditoriumSeatGeometry(screen, show);

  // 2. Optical ViewScore (42% Screen Fill + 38% Centering + 20% Neck Comfort)
  const { scored: viewScored, bestView, weights: viewWeights } = evaluateViewScores(
    seatsWithGeometry,
    screen
  );

  // 3. Audio suitability (calibrated ONLY when verified/speaker data exists)
  const audioResult = evaluateAudioRecommendations({
    seatsWithGeometry: viewScored,
    screen,
    audioProfile,
  });

  const recCfg = screen?.recommendationConfig || {};
  const wView = recCfg.combinedWeights?.view ?? 0.65;
  const wAudio = recCfg.combinedWeights?.audio ?? 0.35;

  // 4. Combined Smart Score: strictly ViewScore*0.65 + AudioScore*0.35 ONLY when verified/sufficient audio exists
  const fullScoredSeats = audioResult.scoredSeats.map((s) => {
    const combinedScore = audioResult.hasSufficientAudioData
      ? Math.round(s.viewScore * wView + s.audioScore * wAudio)
      : s.viewScore;
    return {
      ...s,
      combinedScore,
    };
  });

  const availableFull = fullScoredSeats.filter((s) => s.available);

  const bestViewAndAudio = audioResult.hasSufficientAudioData
    ? [...availableFull].sort((a, b) => b.combinedScore - a.combinedScore).slice(0, 4)
    : [...availableFull].sort((a, b) => b.viewScore - a.viewScore).slice(0, 4);

  // 5. Couple-friendly recommendations ("FIND MY PERFECT TWO", top 5 pairs)
  const perfectTwo = evaluatePerfectTwo({
    scoredSeats: fullScoredSeats,
    screen,
    preference,
    maxBudget,
  });

  // 6. Best Value (view quality vs ticket price)
  const bestValue = evaluateBestValue(fullScoredSeats);

  return {
    cacheHit: false,
    auditoriumContext: {
      movieId: show?.movieId || null,
      cinemaId: show?.cinemaId || screen?.cinemaId || null,
      screenId: screen?._id || null,
      screenName: screen?.name || 'Auditorium',
      totalSeats: fullScoredSeats.length,
      availableSeats: availableFull.length,
    },
    isEstimatedLayout: screen?.dimensions?.isEstimatedDemo !== false,
    methodologyNote:
      'ViewScore = (ScreenFill × 42%) + (Centering × 38%) + (NeckComfort × 20%) calculated dynamically from auditorium geometry & availability.',
    viewWeights,
    seatScores: Object.fromEntries(fullScoredSeats.map((s) => [s.seatId, s.viewScore])),
    seatDetailsMap: Object.fromEntries(
      fullScoredSeats.map((s) => [
        s.seatId,
        {
          viewScore: s.viewScore,
          viewTier: s.viewTier,
          audioScore: s.audioScore,
          estimatedAudioScore: s.estimatedAudioScore,
          audioSource: s.audioSource,
          audioSuitability: s.audioSuitability,
          audioPosition: s.audioPosition,
          audioReason: s.audioReason,
          combinedScore: s.combinedScore,
          reason: s.reason,
          coordinates: s.coordinates,
          metrics: s.metrics,
        },
      ])
    ),
    bestSeats: bestView,
    bestView: bestView.slice(0, 6),
    bestValue,
    bestForCouples: perfectTwo.topPairs,
    findThePerfectTwo: {
      topPairs: perfectTwo.topPairs,
      bestViewForTwo: perfectTwo.bestViewForTwo,
      coupleComfort: perfectTwo.coupleComfort,
      bestAudioForTwo: perfectTwo.bestAudioForTwo,
      fallbackNote: perfectTwo.fallbackNote,
      fallbackAlternatives: perfectTwo.fallbackAlternatives,
    },
    audio: {
      hasAudioData: audioResult.hasAudioData,
      hasVerifiedCalibration: audioResult.hasVerifiedCalibration,
      hasSufficientAudioData: audioResult.hasSufficientAudioData,
      audioFormat: audioResult.audioFormat,
      speakerConfiguration: audioResult.speakerConfiguration,
      surroundConfiguration: audioResult.surroundConfiguration,
      source: audioResult.source,
      disclaimer: audioResult.disclaimer,
      bestBalancedSound: audioResult.bestBalancedSound,
      immersiveSurround: audioResult.immersiveSurround,
      bestViewAndAudio,
    },
    combinedSmartFinder: {
      combinedScoreEnabled: audioResult.hasSufficientAudioData,
      formula: audioResult.hasSufficientAudioData
        ? 'CombinedScore = (ViewScore × 0.65) + (AudioScore × 0.35)'
        : 'Ranked by ViewScore (calibrated audio data unavailable)',
      weights: { view: wView, audio: wAudio },
      bestView: bestView[0] || null,
      bestForTwo: perfectTwo.topPairs[0] || null,
      bestAudioAndView: bestViewAndAudio[0] || null,
    },
    bestForGroups: perfectTwo.findContiguousGroups(Math.max(3, Math.min(6, Number(groupSize) || 4))),
  };
}

/**
 * Express controller handler for GET /api/seats/recommendations/:showId
 */
export async function getSmartSeatRecommendations(req, res) {
  const { showId } = req.params;
  const groupSize = Number(req.query.groupSize || 4);
  const preference = req.query.preference || 'any';
  const maxBudget = req.query.maxBudget ? Number(req.query.maxBudget) : null;

  const show = await Show.findById(showId);
  if (!show) return res.status(404).json({ message: 'Show not found' });

  const screen = await Screen.findById(show.screenId);
  if (!screen) return res.status(404).json({ message: 'Screen not found' });

  const audioProfile = await AudioProfile.findOne({ screenId: screen._id });

  const cacheKey = buildCacheKey({
    show,
    screen,
    audioProfile,
    groupSize,
    preference,
    maxBudget,
  });

  if (recommendationCache.has(cacheKey)) {
    const cached = recommendationCache.get(cacheKey);
    // Refresh LRU order
    recommendationCache.delete(cacheKey);
    recommendationCache.set(cacheKey, cached);
    return res.json({ ...cached, cacheHit: true });
  }

  const recommendations = computeSeatRecommendations({
    screen,
    show,
    audioProfile,
    groupSize,
    preference,
    maxBudget,
  });

  if (recommendationCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = recommendationCache.keys().next().value;
    recommendationCache.delete(oldestKey);
  }
  recommendationCache.set(cacheKey, recommendations);

  return res.json(recommendations);
}

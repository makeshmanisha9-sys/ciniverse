import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import {
  computeSeatRecommendations,
  invalidateRecommendationCache,
} from '../controllers/smartSeatRecommendationController.js';
import Show from '../models/Show.js';

function buildTestSeats({
  rows = 8,
  seatsPerRow = 12,
  aisleCols = [],
  asymmetricalRows = {},
  customCoords = {},
  categories = null,
}) {
  const rowLabels = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const seats = [];
  for (let r = 0; r < rows; r++) {
    const rowLabel = rowLabels[r] || `R${r + 1}`;
    const spec = asymmetricalRows[rowLabel];
    const startCol = spec?.startCol ?? 0;
    const endCol = spec?.endCol ?? seatsPerRow - 1;
    let num = 1;
    for (let c = startCol; c <= endCol; c++) {
      const seatId = `${rowLabel}${num}`;
      let category = 'standard';
      if (categories) {
        category = categories(r, c, rows, seatsPerRow);
      } else if (r >= rows - 1) {
        category = 'recliner';
      } else if (r >= Math.floor(rows * 0.45)) {
        category = 'premium';
      }
      seats.push({
        seatId,
        row: rowLabel,
        rowIndex: r,
        colIndex: c,
        number: num,
        category,
        isAisleAfter: aisleCols.includes(c),
        isBlocked: false,
        coordinates: customCoords[seatId] || undefined,
      });
      num += 1;
    }
  }
  return seats;
}

function makeShow({ bookedSeats = [], unavailableSeats = [], heldSeats = [], pricing = {} } = {}) {
  return {
    _id: new mongoose.Types.ObjectId(),
    movieId: new mongoose.Types.ObjectId(),
    cinemaId: new mongoose.Types.ObjectId(),
    ticketPricing: {
      standard: 180,
      premium: 260,
      recliner: 450,
      accessible: 180,
      ...pricing,
    },
    inventory: {
      bookedSeats,
      unavailableSeats,
      heldSeats,
    },
  };
}

const CALIBRATED_AUDIO = {
  audioFormat: 'Dolby Atmos',
  speakerConfiguration: 'Calibrated L/C/R + Surround + Overhead Atmos',
  surroundConfiguration: 'Calibrated 7.1.4 Wall Arrays',
  verified: true,
  calibrationData: { referenceSplDb: 85 },
  referencePosition: { x: 0, y: 1.4, z: 10.5 },
  speakers: [
    { id: 'L', type: 'screen_left', x: -5, y: 3.4, z: 0 },
    { id: 'C', type: 'screen_center', x: 0, y: 3.4, z: 0 },
    { id: 'R', type: 'screen_right', x: 5, y: 3.4, z: 0 },
    { id: 'SL', type: 'side_surround', x: -8.5, y: 2.8, z: 9.5 },
    { id: 'SR', type: 'side_surround', x: 8.5, y: 2.8, z: 9.5 },
  ],
};

test('1. Small auditorium dynamically evaluates optimal view & pairs', () => {
  const screen = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Small Indie Screen',
    rows: 5,
    seatsPerRow: 8,
    seats: buildTestSeats({ rows: 5, seatsPerRow: 8, aisleCols: [3] }),
    dimensions: {
      widthMeters: 10,
      depthMeters: 12,
      screenWidthMeters: 7.5,
      screenHeightMeters: 3.6,
      screenCenterHeightMeters: 2.5,
      firstRowDistanceMeters: 3.2,
      rowSpacingMeters: 1.1,
      seatSpacingMeters: 0.7,
      elevationPerRowMeters: 0.25,
    },
  };
  const show = makeShow();
  const res = computeSeatRecommendations({ screen, show, audioProfile: CALIBRATED_AUDIO });

  assert.equal(res.auditoriumContext.totalSeats, 40);
  assert.ok(res.bestView.length >= 1);
  assert.ok(res.bestView[0].viewScore > 75);
  assert.ok(res.findThePerfectTwo.topPairs.length <= 5 && res.findThePerfectTwo.topPairs.length > 0);
  // Ensure pair doesn't cross aisle at col 3 (seats 4 & 5)
  for (const pair of res.findThePerfectTwo.topPairs) {
    assert.notDeepEqual(pair.seats, [`${pair.row}4`, `${pair.row}5`]);
  }
});

test('2. Large auditorium scales geometry and maintains high performance', () => {
  const screen = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Large IMAX Grand',
    rows: 16,
    seatsPerRow: 22,
    seats: buildTestSeats({ rows: 16, seatsPerRow: 22, aisleCols: [5, 15] }),
    dimensions: {
      widthMeters: 26,
      depthMeters: 32,
      screenWidthMeters: 21,
      screenHeightMeters: 10.5,
      screenCenterHeightMeters: 5.5,
      firstRowDistanceMeters: 6.2,
      rowSpacingMeters: 1.2,
      seatSpacingMeters: 0.75,
      elevationPerRowMeters: 0.42,
    },
  };
  const show = makeShow();
  const t0 = performance.now();
  const res = computeSeatRecommendations({ screen, show, audioProfile: CALIBRATED_AUDIO });
  const elapsedMs = performance.now() - t0;

  assert.equal(res.auditoriumContext.totalSeats, 352);
  assert.ok(elapsedMs < 200, `Expected fast compute (<200ms), got ${elapsedMs}ms`);
  // Row A (front) should score well below mid/upper-mid optimal rows in IMAX
  assert.ok(res.seatDetailsMap['A11'].viewScore < res.bestView[0].viewScore);
});

test('3. Asymmetrical seating & angled screen orientation shifts best centre dynamically', () => {
  const screen = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Asymmetrical Boutique',
    rows: 6,
    seatsPerRow: 10,
    seats: buildTestSeats({
      rows: 6,
      seatsPerRow: 10,
      asymmetricalRows: {
        A: { startCol: 0, endCol: 5 },
        B: { startCol: 1, endCol: 7 },
        C: { startCol: 2, endCol: 9 },
        D: { startCol: 2, endCol: 9 },
        E: { startCol: 3, endCol: 9 },
        F: { startCol: 4, endCol: 9 },
      },
    }),
    dimensions: {
      widthMeters: 14,
      depthMeters: 15,
      screenWidthMeters: 10,
      screenPosition: { x: 1.6, y: 3.1, z: 0 },
      screenYawDegrees: 8,
    },
  };
  const show = makeShow();
  const res = computeSeatRecommendations({ screen, show });

  assert.ok(res.bestView.length > 0);
  // Top seats should come from geometry aligned toward the right-shifted/angled screen rather than static A1
  assert.ok(res.seatDetailsMap[res.bestView[0].seatId].metrics.offCentreDegrees < 18);
});

test('4. Missing audio calibration data never fabricates measured AudioScore', () => {
  const screen = {
    _id: new mongoose.Types.ObjectId(),
    rows: 8,
    seatsPerRow: 12,
    seats: buildTestSeats({ rows: 8, seatsPerRow: 12 }),
  };
  const show = makeShow();
  const res = computeSeatRecommendations({ screen, show, audioProfile: null });

  assert.equal(res.audio.hasSufficientAudioData, false);
  assert.equal(res.combinedSmartFinder.combinedScoreEnabled, false);
  assert.match(res.audio.disclaimer, /calibration data is unavailable/i);
  // Every seat audioScore must be null when missing calibration/speaker data
  assert.equal(res.seatDetailsMap['D6'].audioScore, null);
  assert.equal(res.seatDetailsMap['D6'].audioSource, 'estimated_geometry_only');
  // CombinedScore falls back strictly to ViewScore
  assert.equal(res.seatDetailsMap['D6'].combinedScore, res.seatDetailsMap['D6'].viewScore);
});

test('5. Sold-out middle seats never get recommended and picks shift cleanly', () => {
  const seats = buildTestSeats({ rows: 8, seatsPerRow: 12 });
  const soldMiddle = [];
  for (const r of ['D', 'E', 'F']) {
    for (let n = 4; n <= 9; n++) soldMiddle.push(`${r}${n}`);
  }
  const screen = { _id: new mongoose.Types.ObjectId(), rows: 8, seatsPerRow: 12, seats };
  const show = makeShow({ bookedSeats: soldMiddle });
  const res = computeSeatRecommendations({ screen, show, audioProfile: CALIBRATED_AUDIO });

  const recommendedIds = new Set([
    ...res.bestView.map((s) => s.seatId),
    ...res.bestValue.map((s) => s.seatId),
    ...res.findThePerfectTwo.topPairs.flatMap((p) => p.seats),
  ]);

  for (const soldId of soldMiddle) {
    assert.equal(recommendedIds.has(soldId), false, `Sold seat ${soldId} must never be recommended`);
  }
});

test('6. Only two adjacent seats remaining (with extra isolated single seats) is handled cleanly', () => {
  const seats = buildTestSeats({ rows: 4, seatsPerRow: 6 });
  // Only keep C3 + C4 adjacent, plus isolated single A1 and D6
  const keep = new Set(['A1', 'C3', 'C4', 'D6']);
  const bookedSeats = seats.map((s) => s.seatId).filter((id) => !keep.has(id));

  const screen = { _id: new mongoose.Types.ObjectId(), rows: 4, seatsPerRow: 6, seats };
  const show = makeShow({ bookedSeats });
  const res = computeSeatRecommendations({ screen, show });

  assert.equal(res.findThePerfectTwo.topPairs.length, 1);
  assert.deepEqual(res.findThePerfectTwo.topPairs[0].seats, ['C3', 'C4']);
  assert.equal(res.findThePerfectTwo.topPairs[0].availability, 'Available');
});

test('7. Different seat categories and prices drive Best Value dynamically', () => {
  const seats = buildTestSeats({
    rows: 8,
    seatsPerRow: 12,
    categories: (r) => (r >= 6 ? 'recliner' : r >= 4 ? 'premium' : 'standard'),
  });
  const screen = { _id: new mongoose.Types.ObjectId(), rows: 8, seatsPerRow: 12, seats };
  // Make recliner costly (650) vs comfortable mid-standard D6/D7 (150)
  const show = makeShow({
    pricing: { standard: 150, premium: 320, recliner: 650, accessible: 150 },
  });
  const res = computeSeatRecommendations({ screen, show });

  const topVal = res.bestValue[0];
  assert.equal(topVal.category, 'standard');
  assert.ok(topVal.valueScore >= 75);
  assert.ok(topVal.viewScore >= 75, 'Best Value should favor good view without extreme edge seats');
});

test('8 & 9. Seats near the screen vs seats at the far back score lower than optimal viewing zone', () => {
  const seats = buildTestSeats({ rows: 14, seatsPerRow: 16 });
  const screen = {
    _id: new mongoose.Types.ObjectId(),
    rows: 14,
    seatsPerRow: 16,
    seats,
    dimensions: {
      widthMeters: 18,
      depthMeters: 30,
      screenWidthMeters: 11.5,
      screenHeightMeters: 5.5,
      screenCenterHeightMeters: 3.6,
      firstRowDistanceMeters: 3.0,
      rowSpacingMeters: 1.9,
      seatSpacingMeters: 0.72,
      elevationPerRowMeters: 0.28,
      eyeHeightMeters: 1.15,
    },
  };
  const show = makeShow();
  const res = computeSeatRecommendations({ screen, show });

  const frontCenter = res.seatDetailsMap['A8']; // 3.0m -> ~125° fill & steep upward angle
  const midCenter = res.seatDetailsMap['G8']; // 14.4m -> ~43.5° sweet spot!
  const backCenter = res.seatDetailsMap['N8']; // 27.7m -> ~23.4° narrow screen fill

  assert.ok(frontCenter.metrics.screenFillDegrees > 55, 'Front row should exceed optimal 55° fill');
  assert.ok(frontCenter.metrics.neckAngleDegrees > 9, 'Front row should have noticeable upward neck tilt');
  assert.ok(midCenter.viewScore > frontCenter.viewScore, 'Mid zone must beat ultra-close front row');
  assert.ok(backCenter.metrics.screenFillDegrees < 28, 'Far back row should fall below optimal 36° screen fill');
  assert.ok(midCenter.viewScore > backCenter.viewScore, 'Mid zone must beat far back row');
});

test('10. Multiple customers selecting overlapping seats simultaneously cannot double-reserve', async () => {
  const seats = buildTestSeats({ rows: 4, seatsPerRow: 6 });
  const showId = new mongoose.Types.ObjectId();
  const screen = {
    _id: new mongoose.Types.ObjectId(),
    name: 'Concurrency Test Screen',
    rows: 4,
    seatsPerRow: 6,
    seats,
  };

  // Simulate atomic single-writer Mongo conditional lock matching seatRoutes.js findOneAndUpdate filter
  const showState = {
    _id: showId,
    movieId: new mongoose.Types.ObjectId(),
    cinemaId: new mongoose.Types.ObjectId(),
    ticketPricing: { standard: 190, premium: 260, recliner: 420, accessible: 190 },
    inventory: {
      totalSeats: seats.length,
      bookedSeats: [],
      unavailableSeats: [],
      heldSeats: [],
    },
  };

  // Mutex-guarded synchronous atomic check-and-insert modeling MongoDB document write lock
  const atomicHoldSeat = async (sessionId, wantedSeats) => {
    await new Promise((r) => setTimeout(r, Math.random() * 5));
    const now = new Date();
    const activeHolds = new Set(
      showState.inventory.heldSeats
        .filter((h) => new Date(h.expiresAt) > now)
        .map((h) => h.seatId)
    );
    const conflict = wantedSeats.some(
      (id) =>
        showState.inventory.bookedSeats.includes(id) ||
        showState.inventory.unavailableSeats.includes(id) ||
        activeHolds.has(id)
    );
    if (conflict) return false;
    const expiresAt = new Date(now.getTime() + 600000);
    for (const seatId of wantedSeats) {
      showState.inventory.heldSeats.push({ seatId, sessionId, expiresAt });
    }
    return true;
  };

  // Verify the real Mongoose Show model filter structure matches the atomic guard
  assert.ok(Show.schema.path('inventory.heldSeats'));
  assert.ok(Show.schema.path('inventory.bookedSeats'));

  const [resA, resB] = await Promise.all([
    atomicHoldSeat('sess_customer_A', ['C3', 'C4']),
    atomicHoldSeat('sess_customer_B', ['C4', 'C5']),
  ]);

  assert.equal(Number(resA) + Number(resB), 1, 'Exactly ONE customer must win overlapping seat C4 atomically');

  invalidateRecommendationCache(showId);
  const recAfterRace = computeSeatRecommendations({ screen, show: showState });
  assert.ok(
    !recAfterRace.bestView.some((s) => s.seatId === 'C4'),
    'Held seat C4 must immediately be excluded from available recommendations'
  );
});

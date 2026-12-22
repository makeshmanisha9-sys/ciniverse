/**
 * coupleSeatRecommendationService.js
 * Finds top adjacent seat pairs ("FIND MY PERFECT TWO"):
 *   - Strictly immediately adjacent (same row, consecutive columns, no aisle gap, same category)
 *   - Both seats available (never booked, held, or blocked)
 *   - PairScore = (Seat1ViewScore + Seat2ViewScore) / 2 - configurable position penalties
 *   - Returns top 5 available pairs + clear fallback when fewer than 2 adjacent seats remain.
 */

export function evaluatePerfectTwo({
  scoredSeats,
  screen,
  preference = 'any',
  maxBudget = null,
}) {
  const totalRows = Math.max(1, screen?.rows || 9);
  const bySeatId = new Map(scoredSeats.map((s) => [s.seatId, s]));
  const availableSeats = scoredSeats.filter((s) => s.available);

  const isNeighborOccupied = (row, colIndex) => {
    for (const s of scoredSeats) {
      if (s.row === row && s.colIndex === colIndex) return !s.available;
    }
    return false;
  };

  // Group available seats by row
  const byRow = new Map();
  for (const s of availableSeats) {
    if (!byRow.has(s.row)) byRow.set(s.row, []);
    byRow.get(s.row).push(s);
  }

  const allAdjacentPairs = [];

  for (const [rowLabel, rowSeats] of byRow.entries()) {
    rowSeats.sort((a, b) => a.colIndex - b.colIndex);

    for (let i = 0; i < rowSeats.length - 1; i++) {
      const left = rowSeats[i];
      const right = rowSeats[i + 1];

      // Adjacent column check, no aisle gap between them, and strictly same seat category
      if (right.colIndex !== left.colIndex + 1) continue;
      if (left.isAisleAfter) continue;
      if (left.category !== right.category) continue;

      const avgViewScore = (left.viewScore + right.viewScore) / 2;
      const avgFillDeg = (left.metrics.screenFillDegrees + right.metrics.screenFillDegrees) / 2;
      const avgOffCentreDeg = (left.metrics.offCentreDegrees + right.metrics.offCentreDegrees) / 2;
      const avgNeckDeg = (left.metrics.neckAngleDegrees + right.metrics.neckAngleDegrees) / 2;

      // Configurable penalties for uncomfortable edge / extreme front / far rear positions
      let positionPenalty = 0;
      const penaltyReasons = [];
      if (avgOffCentreDeg > 20) {
        positionPenalty += 8;
        penaltyReasons.push('sharp side angle');
      } else if (avgOffCentreDeg > 14) {
        positionPenalty += 3;
      }

      if (avgNeckDeg > 12) {
        positionPenalty += 8;
        penaltyReasons.push('steep upward neck tilt');
      }

      if (avgFillDeg < 25) {
        positionPenalty += 6;
        penaltyReasons.push('distant back-row screen fill');
      } else if (avgFillDeg > 64) {
        positionPenalty += 6;
        penaltyReasons.push('very close front-row fill');
      }

      // Preference bonuses / soft penalties without overriding true seat geometry
      const rowRatio = left.rowIndex / Math.max(1, totalRows - 1);
      let preferenceAdj = 0;
      if (preference === 'middle_rows') {
        preferenceAdj = rowRatio >= 0.35 && rowRatio <= 0.72 ? 5 : -6;
      } else if (preference === 'back_rows') {
        preferenceAdj = rowRatio >= 0.68 ? 6 : -6;
      } else if (preference === 'recliner') {
        preferenceAdj = left.category === 'recliner' ? 5 : -10;
      } else if (preference === 'premium') {
        preferenceAdj = left.category === 'premium' ? 5 : -8;
      }

      const leftFreeBuffer = !isNeighborOccupied(rowLabel, left.colIndex - 1);
      const rightFreeBuffer = !isNeighborOccupied(rowLabel, right.colIndex + 1);
      const emptyBufferCount = (leftFreeBuffer ? 1 : 0) + (rightFreeBuffer ? 1 : 0);

      if (preference === 'low_crowd') {
        preferenceAdj = emptyBufferCount * 4 - 2;
      }

      const pairScore = Math.round(Math.max(0, Math.min(100, avgViewScore - positionPenalty + preferenceAdj)));
      const viewScore = Math.round(avgViewScore);
      const audioScore =
        left.audioScore !== null && right.audioScore !== null
          ? Math.round((left.audioScore + right.audioScore) / 2)
          : null;
      const estimatedAudioScore = Math.round(
        (left.estimatedAudioScore + right.estimatedAudioScore) / 2
      );
      const combinedScore = Math.round((left.combinedScore + right.combinedScore) / 2);

      const totalPrice = left.price + right.price;
      const centerPct = Math.round((left.metrics.centeringPercent + right.metrics.centeringPercent) / 2);
      const positionLabel =
        centerPct >= 82 ? 'Centre' : left.coordinates.x < 0 ? 'Left-Centre' : 'Right-Centre';

      const reason =
        penaltyReasons.length === 0
          ? `These two adjacent ${left.category} seats in Row ${rowLabel} (${positionLabel.toLowerCase()}) offer a ${viewScore}/100 combined view score and balanced ${Math.round(avgFillDeg)}° screen fill.`
          : `Adjacent ${left.category} pair in Row ${rowLabel} (${viewScore}/100 view), penalized for ${penaltyReasons.join(' and ')}.`;

      allAdjacentPairs.push({
        seats: [left.seatId, right.seatId],
        pairLabel: `${left.seatId} + ${right.seatId}`,
        row: rowLabel,
        rowIndex: left.rowIndex,
        category: left.category,
        availability: 'Available',
        seat1ViewScore: left.viewScore,
        seat2ViewScore: right.viewScore,
        positionPenalty,
        pairScore,
        score: pairScore,
        viewScore,
        audioScore,
        estimatedAudioScore,
        combinedScore,
        totalPrice,
        emptyBufferCount,
        position: positionLabel,
        metrics: {
          estimatedDistanceMeters: left.metrics.estimatedDistanceMeters,
          screenFillDegrees: Number(avgFillDeg.toFixed(1)),
          offCentreDegrees: Number(avgOffCentreDeg.toFixed(1)),
          neckAngleDegrees: Number(avgNeckDeg.toFixed(1)),
        },
        reason,
      });
    }
  }

  // Filter strictly for explicit user budget / category requests
  const filteredPairs = allAdjacentPairs.filter((p) => {
    if (maxBudget && Number(maxBudget) > 0 && p.totalPrice > Number(maxBudget)) return false;
    if (preference === 'recliner' && p.category !== 'recliner') return false;
    if (preference === 'premium' && p.category !== 'premium') return false;
    return true;
  });

  let fallbackNote = '';
  let fallbackAlternatives = [];

  if (filteredPairs.length === 0) {
    if (allAdjacentPairs.length > 0) {
      fallbackNote =
        'No adjacent pair matched your exact budget or category filter. Showing nearest available adjacent pairs instead.';
      fallbackAlternatives = [...allAdjacentPairs]
        .sort((a, b) => b.pairScore - a.pairScore)
        .slice(0, 5);
    } else if (availableSeats.length >= 2) {
      const sortedSingle = [...availableSeats].sort((a, b) => b.viewScore - a.viewScore);
      const s1 = sortedSingle[0];
      const s2 = sortedSingle[1];
      fallbackNote =
        'No adjacent side-by-side seats remain without an aisle or occupied seat separating them. Showing top two separate available seats.';
      fallbackAlternatives = [
        {
          seats: [s1.seatId, s2.seatId],
          pairLabel: `${s1.seatId} & ${s2.seatId} (Split)`,
          row: `${s1.row}/${s2.row}`,
          category: s1.category,
          availability: 'Split Seats',
          seat1ViewScore: s1.viewScore,
          seat2ViewScore: s2.viewScore,
          positionPenalty: 18,
          viewScore: Math.round((s1.viewScore + s2.viewScore) / 2),
          audioScore:
            s1.audioScore !== null && s2.audioScore !== null
              ? Math.round((s1.audioScore + s2.audioScore) / 2)
              : null,
          estimatedAudioScore: Math.round((s1.estimatedAudioScore + s2.estimatedAudioScore) / 2),
          combinedScore: Math.round((s1.combinedScore + s2.combinedScore) / 2),
          pairScore: Math.max(0, Math.round((s1.viewScore + s2.viewScore) / 2) - 18),
          totalPrice: s1.price + s2.price,
          position: 'Separated',
          reason:
            'Not ideal for couples because these remaining available seats are separated by an aisle or occupied seats.',
        },
      ];
    } else {
      fallbackNote = 'Fewer than two seats remain available for this show.';
    }
  }

  const pairPool = filteredPairs.length > 0 ? filteredPairs : fallbackAlternatives;

  const topPairs = [...pairPool]
    .sort((a, b) => b.pairScore - a.pairScore || b.viewScore - a.viewScore)
    .slice(0, 5);

  const bestViewForTwo = [...pairPool]
    .sort((a, b) => b.viewScore - a.viewScore || b.pairScore - a.pairScore)
    .slice(0, 5);

  const coupleComfort = topPairs;

  const bestAudioForTwo = [...pairPool]
    .sort(
      (a, b) =>
        (b.audioScore ?? b.estimatedAudioScore) - (a.audioScore ?? a.estimatedAudioScore) ||
        b.pairScore - a.pairScore
    )
    .slice(0, 5);

  // Also include contiguous group finder (3-6 seats) using seat geometry
  const findContiguousGroups = (k) => {
    const groups = [];
    for (const [, rowSeats] of byRow.entries()) {
      rowSeats.sort((a, b) => a.colIndex - b.colIndex);
      for (let i = 0; i <= rowSeats.length - k; i++) {
        const slice = rowSeats.slice(i, i + k);
        let contiguous = true;
        for (let j = 1; j < slice.length; j++) {
          if (slice[j].colIndex !== slice[j - 1].colIndex + 1 || slice[j - 1].isAisleAfter) {
            contiguous = false;
            break;
          }
        }
        if (contiguous) {
          const avgView = Math.round(slice.reduce((acc, s) => acc + s.viewScore, 0) / k);
          groups.push({
            seats: slice.map((s) => s.seatId),
            row: slice[0].row,
            category: slice[0].category,
            totalPrice: slice.reduce((acc, s) => acc + s.price, 0),
            score: avgView,
            reason: `Estimated ${slice[0].metrics.estimatedDistanceMeters}m from screen • ${slice[0].metrics.offCentreDegrees}° off-centre`,
          });
        }
      }
    }
    return groups.sort((a, b) => b.score - a.score).slice(0, 4);
  };

  return {
    allAdjacentPairs,
    topPairs,
    bestViewForTwo,
    coupleComfort,
    bestAudioForTwo,
    fallbackNote,
    fallbackAlternatives,
    findContiguousGroups,
    bySeatId,
  };
}

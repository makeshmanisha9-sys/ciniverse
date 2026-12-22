/**
 * viewRecommendationService.js
 * Calculates dynamic 0-100 ViewScore for every seat using:
 *   ViewScore = (ScreenFillScore × 0.42) + (CenteringScore × 0.38) + (NeckComfortScore × 0.20)
 */

export function evaluateViewScores(seatsWithGeometry, screen) {
  const cfgWeights = screen?.recommendationConfig?.viewWeights || {};
  const rawFill = cfgWeights.screenFill ?? 0.42;
  const rawCenter = cfgWeights.centring ?? 0.38;
  const rawNeck = cfgWeights.neckAngle ?? 0.2;
  const weightSum = rawFill + rawCenter + rawNeck || 1;

  const wFill = rawFill / weightSum;
  const wCenter = rawCenter / weightSum;
  const wNeck = rawNeck / weightSum;

  const scored = seatsWithGeometry.map((s) => {
    const viewScore = Math.round(
      Math.max(
        0,
        Math.min(
          100,
          s.subScores.screenFillScore * wFill +
            s.subScores.centeringScore * wCenter +
            s.subScores.neckComfortScore * wNeck
        )
      )
    );

    const viewTier = viewScore >= 85 ? 'gold' : viewScore >= 70 ? 'green' : 'blue';
    const { screenFillDegrees, horizontalViewingAngleDegrees, neckTiltUpDegrees, distanceToScreenMeters } =
      s.geometry;

    const reasons = [];
    if (horizontalViewingAngleDegrees <= 13) reasons.push('close to the horizontal centre');
    else reasons.push(`${horizontalViewingAngleDegrees}° off-centre`);

    if (screenFillDegrees >= 36 && screenFillDegrees <= 55) {
      reasons.push(`balanced ${screenFillDegrees}° screen viewing angle`);
    } else if (screenFillDegrees > 55) {
      reasons.push(`wide ${screenFillDegrees}° screen immersion close to the screen`);
    } else {
      reasons.push(`distant ${screenFillDegrees}° view (${distanceToScreenMeters}m from screen)`);
    }

    if (neckTiltUpDegrees <= 6) {
      reasons.push('comfortable neck alignment');
    } else if (neckTiltUpDegrees > 12) {
      reasons.push(`noticeable ${neckTiltUpDegrees}° upward tilt`);
    }

    const reason =
      reasons.length > 0
        ? `Recommended because this seat offers ${reasons.join(' and ')}.`
        : `Estimated view score ${viewScore}/100.`;

    return {
      ...s,
      score: viewScore,
      viewScore,
      viewTier,
      reason,
      metrics: {
        estimatedDistanceMeters: s.geometry.distanceToScreenMeters,
        horizontalDistanceFromCenterMeters: s.geometry.horizontalDistanceFromCenterMeters,
        apparentWidthMeters: s.geometry.apparentWidthMeters,
        screenFillDegrees: s.geometry.screenFillDegrees,
        offCentreDegrees: s.geometry.horizontalViewingAngleDegrees,
        horizontalViewingAngleDegrees: s.geometry.horizontalViewingAngleDegrees,
        verticalViewingAngleDegrees: s.geometry.verticalViewingAngleDegrees,
        neckAngleDegrees: s.geometry.neckTiltUpDegrees,
        viewingAngleDegrees: s.geometry.horizontalViewingAngleDegrees,
        centeringPercent: s.subScores.centeringScore,
        screenFillScore: s.subScores.screenFillScore,
        centringScore: s.subScores.centeringScore,
        neckAngleScore: s.subScores.neckComfortScore,
        neckComfortScore: s.subScores.neckComfortScore,
      },
    };
  });

  const bestView = scored
    .filter((s) => s.available)
    .sort((a, b) => b.viewScore - a.viewScore || a.geometry.horizontalViewingAngleDegrees - b.geometry.horizontalViewingAngleDegrees)
    .slice(0, 6);

  return { scored, bestView, weights: { screenFill: wFill, centring: wCenter, neckAngle: wNeck } };
}

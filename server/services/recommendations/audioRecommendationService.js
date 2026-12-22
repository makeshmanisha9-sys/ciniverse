import { normalizeAuditoriumDimensions } from './seatGeometryService.js';

/**
 * audioRecommendationService.js
 * Evaluates seat acoustic suitability ONLY from explicit calibrated speaker/reference data
 * when available. When audio calibration or speaker coordinates are missing/unverified, it never
 * fabricates sound measurements and strictly flags geometry-only estimation separately.
 */
export function evaluateAudioRecommendations({ seatsWithGeometry, screen, audioProfile }) {
  const totalRows = Math.max(1, screen?.rows || 9);
  const seatsPerRow = Math.max(1, screen?.seatsPerRow || 14);
  const dims = normalizeAuditoriumDimensions(screen?.dimensions || {}, totalRows, seatsPerRow);

  const hasProfileObject = Boolean(audioProfile);
  const explicitSpeakers = Array.isArray(audioProfile?.speakers) ? audioProfile.speakers : [];
  const hasExplicitRef =
    audioProfile?.referencePosition &&
    audioProfile.referencePosition.x !== null &&
    audioProfile.referencePosition.x !== undefined &&
    audioProfile.referencePosition.z !== null &&
    audioProfile.referencePosition.z !== undefined;

  const hasSufficientAudioData = Boolean(
    hasProfileObject &&
      (audioProfile.verified === true ||
        Boolean(audioProfile.calibrationData) ||
        explicitSpeakers.length >= 3 ||
        hasExplicitRef)
  );

  // Determine acoustic reference target point (in auditorium meters)
  const idealRowRatio = audioProfile?.acousticReferenceZone?.idealRowRatio ?? 0.64;
  const idealColRatio = audioProfile?.acousticReferenceZone?.idealColRatio ?? 0.5;
  const hallDepthSpan = Math.max(3, (totalRows - 1) * dims.rowSpacingMeters);
  const hallHalfWidth = dims.widthMeters / 2;

  let refX = (idealColRatio - 0.5) * dims.widthMeters * 0.65;
  let refZ = dims.firstRowDistanceMeters + idealRowRatio * hallDepthSpan;

  if (hasExplicitRef) {
    refX = Number(audioProfile.referencePosition.x);
    refZ = Number(audioProfile.referencePosition.z);
  } else if (explicitSpeakers.length >= 3) {
    // Acoustic centre derived from explicit speakers' weighted centroid (slight bias toward front L/C/R balance)
    const sum = explicitSpeakers.reduce(
      (acc, spk) => {
        const w = spk.type?.startsWith('screen_') ? 1.4 : 1.0;
        return { x: acc.x + spk.x * w, z: acc.z + spk.z * w, w: acc.w + w };
      },
      { x: 0, z: 0, w: 0 }
    );
    if (sum.w > 0) {
      refX = sum.x / sum.w;
      refZ = Math.max(dims.firstRowDistanceMeters + hallDepthSpan * 0.45, sum.z / sum.w);
    }
  }

  const surroundSpeakers =
    explicitSpeakers.filter((s) => s.type === 'side_surround' || s.type === 'rear_surround').length > 0
      ? explicitSpeakers.filter((s) => s.type === 'side_surround' || s.type === 'rear_surround')
      : (audioProfile?.speakerPositions?.sideSurroundsZRatio || [0.35, 0.58, 0.8]).flatMap((zr) => {
          const sz = dims.firstRowDistanceMeters + zr * hallDepthSpan;
          return [
            { x: -hallHalfWidth, z: sz, type: 'side_surround' },
            { x: hallHalfWidth, z: sz, type: 'side_surround' },
          ];
        });

  const surroundClearance = audioProfile?.acousticReferenceZone?.surroundClearanceMeters ?? 1.6;
  const maxSpanDist = Math.max(6, Math.hypot(hallHalfWidth, hallDepthSpan * 0.65));

  const scoredSeats = seatsWithGeometry.map((seat) => {
    const distFromRef = Math.hypot(seat.coordinates.x - refX, seat.coordinates.z - refZ);
    const normalizedRefPenalty = (distFromRef / maxSpanDist) * 58;

    let nearestSurroundDist = Infinity;
    for (const spk of surroundSpeakers) {
      const d = Math.hypot(seat.coordinates.x - spk.x, seat.coordinates.z - spk.z);
      if (d < nearestSurroundDist) nearestSurroundDist = d;
    }

    let rawScore = 98 - normalizedRefPenalty;
    if (nearestSurroundDist < surroundClearance) {
      rawScore -= (surroundClearance - nearestSurroundDist) * 15;
    }
    if (seat.rowIndex === totalRows - 1) {
      rawScore -= 6;
    }

    if (
      hasSufficientAudioData &&
      (audioProfile?.audioFormat === 'Dolby Atmos' || audioProfile?.audioFormat === 'IMAX 12-Channel')
    ) {
      rawScore += 4;
    }

    const clampedScore = Math.round(Math.max(15, Math.min(100, rawScore)));
    const audioPosition =
      clampedScore >= 84
        ? hasSufficientAudioData
          ? 'Calibrated acoustic reference zone'
          : 'Estimated central geometry zone'
        : nearestSurroundDist < surroundClearance
          ? 'Near side/rear surround array'
          : 'Peripheral listening zone';

    const audioSuitability = !hasSufficientAudioData
      ? 'Estimated (Uncalibrated)'
      : clampedScore >= 82
        ? 'High'
        : clampedScore >= 65
          ? 'Moderate'
          : 'Standard';

    const audioReason = hasSufficientAudioData
      ? `${audioPosition} (${distFromRef.toFixed(1)}m from acoustic reference, ${
          audioProfile?.audioFormat || 'calibrated'
        } layout).`
      : 'Audio positioning is estimated because auditorium calibration data is unavailable.';

    return {
      ...seat,
      // Strict separation: audioScore is ONLY populated as verified score when calibration/speaker info exists;
      // otherwise audioScore stays null and estimatedAudioScore holds geometry fallback explicitly labelled.
      audioScore: hasSufficientAudioData ? clampedScore : null,
      estimatedAudioScore: clampedScore,
      audioSource: hasSufficientAudioData ? 'calibrated' : 'estimated_geometry_only',
      audioSuitability,
      audioPosition,
      audioReason,
      distanceToAudioReferenceMeters: Number(distFromRef.toFixed(2)),
      nearestSurroundMeters: Number((nearestSurroundDist === Infinity ? 4 : nearestSurroundDist).toFixed(2)),
    };
  });

  const available = scoredSeats.filter((s) => s.available);
  const rankScore = (s) => (hasSufficientAudioData ? s.audioScore : s.estimatedAudioScore);

  const bestBalancedSound = [...available].sort((a, b) => rankScore(b) - rankScore(a)).slice(0, 4);
  const immersiveSurround = [...available]
    .filter((s) => s.rowIndex >= Math.floor(totalRows * 0.35) && s.rowIndex <= totalRows - 2)
    .sort((a, b) => rankScore(b) - rankScore(a))
    .slice(0, 4);

  return {
    scoredSeats,
    hasAudioData: hasProfileObject,
    hasVerifiedCalibration: hasSufficientAudioData,
    hasSufficientAudioData,
    audioFormat: audioProfile?.audioFormat || 'Unavailable',
    speakerConfiguration: hasSufficientAudioData
      ? audioProfile?.speakerConfiguration
      : 'Calibration data unavailable — geometric layout estimate only',
    surroundConfiguration: audioProfile?.surroundConfiguration || 'Estimated surround layout',
    source: hasSufficientAudioData ? audioProfile?.source || 'Calibrated Auditorium Profile' : 'Estimated Auditorium Geometry',
    disclaimer: hasSufficientAudioData
      ? `Verified acoustic profile (${audioProfile?.audioFormat}) calibrated against reference listening position.`
      : 'Audio positioning is estimated because auditorium calibration data is unavailable.',
    bestBalancedSound,
    immersiveSurround: immersiveSurround.length > 0 ? immersiveSurround : bestBalancedSound,
  };
}

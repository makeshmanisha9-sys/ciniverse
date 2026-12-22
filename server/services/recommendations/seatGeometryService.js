/**
 * seatGeometryService.js
 * Resolves exact or estimated 3D auditorium seat coordinates, supports asymmetrical seating rows,
 * arbitrary screen positions/orientations, and calculates optical sightline geometry.
 */

const RAD_TO_DEG = 180 / Math.PI;
const DEG_TO_RAD = Math.PI / 180;

export function normalizeAuditoriumDimensions(rawDimensions = {}, totalRows = 9, seatsPerRow = 14) {
  const defaultWidth = Math.max(8, seatsPerRow * 0.85 + 4);
  const defaultDepth = Math.max(10, 4.5 + Math.max(1, totalRows - 1) * 1.15 + 3.5);

  const dims = {
    widthMeters: rawDimensions.widthMeters ?? Number(defaultWidth.toFixed(1)),
    depthMeters: rawDimensions.depthMeters ?? Number(defaultDepth.toFixed(1)),
    screenWidthMeters: rawDimensions.screenWidthMeters ?? Math.min(20, Number((defaultWidth * 0.76).toFixed(1))),
    screenHeightMeters: rawDimensions.screenHeightMeters ?? 6.2,
    screenCenterHeightMeters: rawDimensions.screenCenterHeightMeters ?? 3.4,
    screenPosition: {
      x: rawDimensions.screenPosition?.x ?? 0,
      y: rawDimensions.screenPosition?.y ?? (rawDimensions.screenCenterHeightMeters ?? 3.4),
      z: rawDimensions.screenPosition?.z ?? 0,
    },
    screenYawDegrees: rawDimensions.screenYawDegrees ?? 0,
    screenTiltDegrees: rawDimensions.screenTiltDegrees ?? 0,
    firstRowDistanceMeters: rawDimensions.firstRowDistanceMeters ?? 4.5,
    rowSpacingMeters: rawDimensions.rowSpacingMeters ?? 1.15,
    seatSpacingMeters: rawDimensions.seatSpacingMeters ?? 0.72,
    elevationPerRowMeters: rawDimensions.elevationPerRowMeters ?? 0.35,
    eyeHeightMeters: rawDimensions.eyeHeightMeters ?? 1.15,
    isEstimatedDemo: rawDimensions.isEstimatedDemo !== false,
  };

  return dims;
}

/**
 * Computes geometry metrics for all seats in a screen inventory.
 * Handles explicit seat coordinates, asymmetrical row column counts, and screen orientation.
 */
export function computeAuditoriumSeatGeometry(screen, show) {
  const seats = screen.seats || [];
  const totalRows = Math.max(
    1,
    screen.rows || seats.reduce((max, s) => Math.max(max, (s.rowIndex || 0) + 1), 1)
  );
  const seatsPerRow = Math.max(
    1,
    screen.seatsPerRow || seats.reduce((max, s) => Math.max(max, (s.colIndex || 0) + 1), 1)
  );

  const dims = normalizeAuditoriumDimensions(screen.dimensions || {}, totalRows, seatsPerRow);

  // Build per-row min/max colIndex to properly center even asymmetrical seat rows
  const rowBounds = new Map();
  for (const s of seats) {
    const r = s.rowIndex ?? 0;
    const c = s.colIndex ?? 0;
    if (!rowBounds.has(r)) rowBounds.set(r, { minCol: c, maxCol: c, count: 0 });
    const b = rowBounds.get(r);
    if (c < b.minCol) b.minCol = c;
    if (c > b.maxCol) b.maxCol = c;
    b.count += 1;
  }

  const now = new Date();
  const bookedSet = new Set(show?.inventory?.bookedSeats || []);
  const unavailableSet = new Set(show?.inventory?.unavailableSeats || []);
  const heldSet = new Set(
    (show?.inventory?.heldSeats || [])
      .filter((h) => new Date(h.expiresAt) > now)
      .map((h) => h.seatId)
  );

  // Screen orientation basis (rotated around Y axis by screenYawDegrees)
  const yawRad = dims.screenYawDegrees * DEG_TO_RAD;
  const cosYaw = Math.cos(yawRad);
  const sinYaw = Math.sin(yawRad);
  const screenPos = dims.screenPosition;
  const halfScreenW = dims.screenWidthMeters / 2;

  return seats.map((seat) => {
    const isOccupied = bookedSet.has(seat.seatId);
    const isHeld = heldSet.has(seat.seatId);
    const isUnavailable = Boolean(seat.isBlocked) || unavailableSet.has(seat.seatId);
    const available = !isOccupied && !isHeld && !isUnavailable;

    // Resolve seat world position (meters relative to front-center origin)
    const rowIdx = seat.rowIndex ?? 0;
    const colIdx = seat.colIndex ?? 0;
    const rb = rowBounds.get(rowIdx) || { minCol: 0, maxCol: seatsPerRow - 1 };
    const globalCenterCol = (seatsPerRow - 1) / 2;
    const rowCenterCol = (rb.minCol + rb.maxCol) / 2;
    // Use global center when standard rectangular hall, shift smoothly if strongly asymmetrical row
    const effectiveCenterCol = Math.abs(rowCenterCol - globalCenterCol) > 0.5 ? rowCenterCol : globalCenterCol;

    const hasExplicitCoords =
      seat.coordinates &&
      seat.coordinates.x !== null &&
      seat.coordinates.x !== undefined &&
      seat.coordinates.z !== null &&
      seat.coordinates.z !== undefined;

    const seatX = hasExplicitCoords
      ? Number(seat.coordinates.x)
      : (colIdx - effectiveCenterCol) * dims.seatSpacingMeters;
    const seatZ = hasExplicitCoords
      ? Number(seat.coordinates.z)
      : dims.firstRowDistanceMeters + rowIdx * dims.rowSpacingMeters;
    const seatEyeY =
      seat.coordinates?.y !== null && seat.coordinates?.y !== undefined
        ? Number(seat.coordinates.y)
        : dims.eyeHeightMeters + rowIdx * dims.elevationPerRowMeters;

    // Transform seat vector into screen's local frame (localZ = perpendicular depth from screen plane)
    const dx = seatX - screenPos.x;
    const dz = seatZ - screenPos.z;
    const localX = dx * cosYaw - dz * sinYaw;
    const localZ = Math.max(1.2, dx * sinYaw + dz * cosYaw);

    const horizontalDistanceFromCenterMeters = Math.abs(localX);
    const distanceToScreenMeters = Math.hypot(localX, localZ);

    // Subtended horizontal angle across left and right edges of screen
    const angleLeft = Math.atan2(halfScreenW + localX, localZ);
    const angleRight = Math.atan2(halfScreenW - localX, localZ);
    const screenFillDegrees = Math.max(4, (angleLeft + angleRight) * RAD_TO_DEG);

    // Apparent projected screen width fraction at seat viewing plane
    const apparentWidthMeters =
      2 * distanceToScreenMeters * Math.tan((screenFillDegrees * DEG_TO_RAD) / 2);

    // Horizontal off-centre viewing angle from screen normal
    const horizontalViewingAngleDegrees = Math.atan2(horizontalDistanceFromCenterMeters, localZ) * RAD_TO_DEG;

    // Vertical sightline angle from seated eye height to screen center (+ pitch up, - look down)
    const deltaY = screenPos.y - seatEyeY;
    const rawVerticalDeg = Math.atan2(deltaY, distanceToScreenMeters) * RAD_TO_DEG;
    const neckTiltUpDegrees = Math.max(0, rawVerticalDeg);
    const verticalViewingAngleDegrees = Math.abs(rawVerticalDeg);

    // Sub-scores normalized cleanly to [0, 100]
    // 1. Screen fill comfort band: THX / SMPTE cinematic target ~36° to 55° (peak ~44°)
    let screenFillScore = 100;
    if (screenFillDegrees < 36) {
      screenFillScore = Math.max(15, 100 - (36 - screenFillDegrees) * 3.8);
    } else if (screenFillDegrees > 55) {
      screenFillScore = Math.max(12, 100 - (screenFillDegrees - 55) * 3.5);
    } else {
      screenFillScore = 100 - Math.abs(screenFillDegrees - 44.5) * 0.45;
    }

    // 2. Horizontal screen centring: minimal distortion <= 13° off-centre
    let centeringScore = 100;
    if (horizontalViewingAngleDegrees <= 13) {
      centeringScore = 100 - (horizontalViewingAngleDegrees / 13) * 10;
    } else {
      centeringScore = Math.max(8, 90 - (horizontalViewingAngleDegrees - 13) * 3.7);
    }

    // 3. Neck comfort: upward crane above 6° increases fatigue; steep downward > 12° mild penalty
    let neckComfortScore = 100;
    if (rawVerticalDeg > 6) {
      neckComfortScore = Math.max(10, 100 - (rawVerticalDeg - 6) * 5.2);
    } else if (rawVerticalDeg < -8) {
      neckComfortScore = Math.max(60, 100 - (Math.abs(rawVerticalDeg) - 8) * 2.5);
    } else {
      neckComfortScore = 100 - Math.abs(rawVerticalDeg) * 1.1;
    }

    const price = show?.ticketPricing?.[seat.category] ?? show?.ticketPricing?.standard ?? 190;

    return {
      seatId: seat.seatId,
      row: seat.row,
      rowIndex: rowIdx,
      colIndex: colIdx,
      number: seat.number,
      category: seat.category,
      isAisleAfter: Boolean(seat.isAisleAfter),
      price,
      available,
      status: isOccupied
        ? 'occupied'
        : isHeld
          ? 'held'
          : isUnavailable
            ? 'unavailable'
            : 'available',
      coordinates: {
        x: Number(seatX.toFixed(2)),
        y: Number(seatEyeY.toFixed(2)),
        z: Number(seatZ.toFixed(2)),
      },
      geometry: {
        horizontalDistanceFromCenterMeters: Number(horizontalDistanceFromCenterMeters.toFixed(2)),
        distanceToScreenMeters: Number(distanceToScreenMeters.toFixed(2)),
        apparentWidthMeters: Number(apparentWidthMeters.toFixed(2)),
        screenFillDegrees: Number(screenFillDegrees.toFixed(1)),
        horizontalViewingAngleDegrees: Number(horizontalViewingAngleDegrees.toFixed(1)),
        verticalViewingAngleDegrees: Number(verticalViewingAngleDegrees.toFixed(1)),
        neckTiltUpDegrees: Number(neckTiltUpDegrees.toFixed(1)),
        rawVerticalAngleDegrees: Number(rawVerticalDeg.toFixed(1)),
      },
      subScores: {
        screenFillScore: Math.round(screenFillScore),
        centeringScore: Math.round(centeringScore),
        neckComfortScore: Math.round(neckComfortScore),
      },
    };
  });
}

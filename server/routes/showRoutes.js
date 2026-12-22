import express from 'express';
import Show from '../models/Show.js';
import Screen from '../models/Screen.js';
import AudioProfile from '../models/AudioProfile.js';
import { asyncHandler } from '../middleware/errorHandler.js';

const router = express.Router();

function matchesTimeOfDay(startTime, timeOfDay) {
  if (!timeOfDay || timeOfDay === 'all') return true;
  const hour = Number((startTime || '00:00').split(':')[0]);
  if (timeOfDay === 'morning') return hour < 12;
  if (timeOfDay === 'afternoon') return hour >= 12 && hour < 16;
  if (timeOfDay === 'evening') return hour >= 16 && hour < 20;
  if (timeOfDay === 'night') return hour >= 20;
  return true;
}

router.get(
  '/',
  asyncHandler(async (req, res) => {
    const { movieId, cinemaId, date, format, language, timeOfDay } = req.query;
    const filter = { status: 'active' };
    if (movieId) filter.movieId = movieId;
    if (cinemaId) filter.cinemaId = cinemaId;
    if (date) filter.date = date;
    if (format && format !== 'All') filter.format = format;
    if (language && language !== 'All') filter.language = language;

    const shows = await Show.find(filter)
      .populate('movieId', 'title poster fallbackPoster backdrop duration certification genres languages rating')
      .populate('cinemaId', 'name area address city facilities coordinates')
      .populate('screenId', 'name formats rows seatsPerRow')
      .sort({ date: 1, startTime: 1 });

    const now = new Date();
    const enriched = shows
      .filter((s) => matchesTimeOfDay(s.startTime, timeOfDay))
      .map((s) => {
        const activeHolds = (s.inventory?.heldSeats || []).filter((h) => new Date(h.expiresAt) > now).length;
        const occupied = (s.inventory?.bookedSeats?.length || 0) + activeHolds;
        const total = s.inventory?.totalSeats || 100;
        const remaining = Math.max(0, total - occupied);
        const occupancyRatio = occupied / Math.max(1, total);

        let availabilityStatus = 'available';
        if (remaining === 0) availabilityStatus = 'sold_out';
        else if (occupancyRatio >= 0.7) availabilityStatus = 'filling_fast';

        return {
          ...s.toObject(),
          availability: {
            totalSeats: total,
            availableSeats: remaining,
            occupancyPercent: Math.round(occupancyRatio * 100),
            status: availabilityStatus,
          },
        };
      });

    res.json({ shows: enriched, count: enriched.length });
  })
);

router.get(
  '/:id',
  asyncHandler(async (req, res) => {
    const show = await Show.findById(req.params.id)
      .populate('movieId')
      .populate('cinemaId')
      .populate('screenId');
    if (!show) return res.status(404).json({ message: 'Show not found' });
    res.json({ show });
  })
);

router.get(
  '/:id/seats',
  asyncHandler(async (req, res) => {
    const show = await Show.findById(req.params.id)
      .populate('movieId', 'title poster fallbackPoster backdrop trailer trailerSource trailerVerified duration certification languages genres sourceUrl popularityLabel provenance')
      .populate('cinemaId', 'name area address city')
      .populate('screenId');

    if (!show) return res.status(404).json({ message: 'Show not found' });

    const screen = show.screenId || (await Screen.findById(show.screenId));
    const audioProfile = await AudioProfile.findOne({ screenId: screen._id });
    const now = new Date();
    const activeHolds = (show.inventory?.heldSeats || []).filter((h) => new Date(h.expiresAt) > now);

    // Clean up expired holds in DB asynchronously if needed
    if (activeHolds.length !== (show.inventory?.heldSeats?.length || 0)) {
      await Show.updateOne(
        { _id: show._id },
        { $set: { 'inventory.heldSeats': activeHolds } }
      );
    }

    const sessionIdQuery = req.query.sessionId || '';
    const bookedSet = new Set(show.inventory?.bookedSeats || []);
    const unavailableSet = new Set(show.inventory?.unavailableSeats || []);
    const heldByOthersSet = new Set(
      activeHolds.filter((h) => h.sessionId !== sessionIdQuery).map((h) => h.seatId)
    );
    const heldBySessionSet = new Set(
      activeHolds.filter((h) => h.sessionId === sessionIdQuery).map((h) => h.seatId)
    );

    const seats = (screen?.seats || []).map((seat) => {
      let status = 'available';
      if (seat.isBlocked || unavailableSet.has(seat.seatId)) status = 'unavailable';
      else if (bookedSet.has(seat.seatId)) status = 'occupied';
      else if (heldByOthersSet.has(seat.seatId)) status = 'held';
      else if (heldBySessionSet.has(seat.seatId)) status = 'selected_hold';

      return {
        ...seat.toObject(),
        status,
        price: show.ticketPricing?.[seat.category] ?? show.ticketPricing?.standard ?? 190,
      };
    });

    res.json({
      show: {
        _id: show._id,
        date: show.date,
        startTime: show.startTime,
        format: show.format,
        language: show.language,
        ticketPricing: show.ticketPricing,
        isDemo: show.isDemo,
        movie: show.movieId,
        cinema: show.cinemaId,
        screen: {
          _id: screen._id,
          name: screen.name,
          rows: screen.rows,
          seatsPerRow: screen.seatsPerRow,
          seatCategories: screen.seatCategories,
          dimensions: screen.dimensions,
          recommendationConfig: screen.recommendationConfig,
        },
        audioProfile,
      },
      seats,
    });
  })
);

export default router;

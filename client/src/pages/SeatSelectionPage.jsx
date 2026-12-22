import { useEffect, useState, useMemo, lazy, Suspense, useRef } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  Sparkles,
  Users,
  Heart,
  Armchair,
  ArrowRight,
  Info,
  Box,
  Accessibility,
  Volume2,
  Eye,
  SlidersHorizontal,
  ChevronDown,
  ChevronUp,
  Columns2,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  BadgeIndianRupee,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { showsAPI, seatsAPI } from '../services/api';
import { useApp } from '../context/AppContext';
import LiveTrailerPlayer from '../components/movies/LiveTrailerPlayer';
import LoadingScreen from '../components/common/LoadingScreen';
import ErrorState from '../components/common/ErrorState';

const AuditoriumPreview3D = lazy(() => import('../three/scenes/AuditoriumPreview3D'));

const COUPLE_PREFS = [
  { id: 'any', label: 'Any Zone' },
  { id: 'middle_rows', label: 'Middle Rows' },
  { id: 'back_rows', label: 'Back Rows' },
  { id: 'recliner', label: 'Recliner' },
  { id: 'premium', label: 'Premium' },
  { id: 'low_crowd', label: 'Lower Crowd' },
];

export default function SeatSelectionPage() {
  const { showId } = useParams();
  const navigate = useNavigate();
  const { addToast } = useApp();
  const auditorium3DRef = useRef(null);
  const mapScrollRef = useRef(null);

  const [showData, setShowData] = useState(null);
  const [seats, setSeats] = useState([]);
  const [recs, setRecs] = useState(null);
  const [selectedIds, setSelectedIds] = useState([]);
  const [groupSize, setGroupSize] = useState(2);

  // Smart Recommendation Tabs
  const [finderMode, setFinderMode] = useState('perfect_two'); // 'perfect_two' | 'best_view' | 'best_audio' | 'best_value' | 'all'
  const [coupleSubMode, setCoupleSubMode] = useState('coupleComfort');
  const [couplePref, setCouplePref] = useState('any');
  const [maxBudget, setMaxBudget] = useState('');
  const [comparePairsOpen, setComparePairsOpen] = useState(false);
  const [audioSubMode, setAudioSubMode] = useState('bestBalancedSound');

  // Zoom & Pan controls for large seating layouts
  const [mapZoom, setMapZoom] = useState(1);
  const [isDraggingMap, setIsDraggingMap] = useState(false);
  const dragStartRef = useRef({ x: 0, y: 0, scrollLeft: 0, scrollTop: 0 });

  // UI controls
  const [show3D, setShow3D] = useState(true);
  const [seatMapCollapsedMobile, setSeatMapCollapsedMobile] = useState(false);
  const [floatingTrailerMobile, setFloatingTrailerMobile] = useState(false);
  const [activeRecReason, setActiveRecReason] = useState('');
  const [highlightedRecSeats, setHighlightedRecSeats] = useState([]);
  const [loading, setLoading] = useState(true);
  const [holding, setHolding] = useState(false);
  const [error, setError] = useState('');

  const existingSessionId = useMemo(() => {
    const saved = localStorage.getItem('cineverse_active_session');
    if (!saved) return '';
    try {
      const parsed = JSON.parse(saved);
      return parsed.showId === showId ? parsed.bookingSessionId : '';
    } catch {
      return '';
    }
  }, [showId]);

  const loadSeatMap = async () => {
    setLoading(true);
    setError('');
    try {
      const [seatRes, recRes] = await Promise.all([
        showsAPI.getSeats(showId, existingSessionId),
        seatsAPI.recommendations(showId, {
          groupSize,
          preference: couplePref,
          maxBudget: maxBudget || undefined,
        }),
      ]);
      setShowData(seatRes.show);
      const seatList = seatRes.seats || [];
      setSeats(seatList);
      setRecs(recRes);

      const sessionHeld = seatList.filter((s) => s.status === 'selected_hold').map((s) => s.seatId);
      if (sessionHeld.length > 0) setSelectedIds(sessionHeld);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadSeatMap();
  }, [showId]);

  useEffect(() => {
    seatsAPI
      .recommendations(showId, {
        groupSize,
        preference: couplePref,
        maxBudget: maxBudget || undefined,
      })
      .then(setRecs)
      .catch(() => {});
  }, [showId, groupSize, couplePref, maxBudget]);

  const seatsByRow = useMemo(() => {
    const map = new Map();
    for (const s of seats) {
      if (!map.has(s.row)) map.set(s.row, []);
      map.get(s.row).push(s);
    }
    return [...map.entries()].map(([row, list]) => ({
      row,
      category: list[0]?.category || 'standard',
      seats: list.sort((a, b) => a.number - b.number),
    }));
  }, [seats]);

  const seatMap = useMemo(() => new Map(seats.map((s) => [s.seatId, s])), [seats]);

  const toggleSeat = (seat) => {
    if (['occupied', 'held', 'unavailable'].includes(seat.status)) return;
    setSelectedIds((prev) => {
      if (prev.includes(seat.seatId)) {
        return prev.filter((id) => id !== seat.seatId);
      }
      if (prev.length >= 10) {
        addToast('You can select up to 10 seats per booking.', 'info');
        return prev;
      }
      return [...prev, seat.seatId];
    });
    const det = recs?.seatDetailsMap?.[seat.seatId];
    if (det?.reason) setActiveRecReason(`${seat.seatId}: ${det.reason}`);
  };

  const applyRecommendation = (seatIds, reason = '', scrollTo3D = false) => {
    const valid = seatIds.filter((id) => {
      const s = seatMap.get(id);
      return s && !['occupied', 'held', 'unavailable'].includes(s.status);
    });
    if (valid.length === 0) {
      addToast('Those recommended seats are no longer available.', 'error');
      return;
    }
    setSelectedIds(valid);
    setHighlightedRecSeats(valid);
    if (reason) setActiveRecReason(reason);
    addToast(`Highlighted & selected seats: ${valid.join(', ')}`, 'success');
    if (scrollTo3D) {
      setShow3D(true);
      setTimeout(() => {
        auditorium3DRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }, 150);
    }
  };

  const selectedSeatObjects = useMemo(
    () => selectedIds.map((id) => seatMap.get(id)).filter(Boolean),
    [selectedIds, seatMap]
  );

  const ticketTotal = useMemo(
    () => selectedSeatObjects.reduce((sum, s) => sum + (s.price || 0), 0),
    [selectedSeatObjects]
  );

  const selectedPairStats = useMemo(() => {
    if (selectedIds.length !== 2 || !recs?.seatDetailsMap) return null;
    const d1 = recs.seatDetailsMap[selectedIds[0]];
    const d2 = recs.seatDetailsMap[selectedIds[1]];
    if (!d1 || !d2) return null;
    const hasCalibratedAudio = d1.audioScore !== null && d2.audioScore !== null;
    return {
      viewScore: Math.round((d1.viewScore + d2.viewScore) / 2),
      audioScore: hasCalibratedAudio ? Math.round((d1.audioScore + d2.audioScore) / 2) : null,
      estimatedAudioScore: Math.round((d1.estimatedAudioScore + d2.estimatedAudioScore) / 2),
      combinedScore: Math.round((d1.combinedScore + d2.combinedScore) / 2),
    };
  }, [selectedIds, recs]);

  // Drag-to-pan handlers for zoomed seat map
  const handleMapMouseDown = (e) => {
    if (e.target.closest('button')) return;
    if (!mapScrollRef.current) return;
    setIsDraggingMap(true);
    dragStartRef.current = {
      x: e.pageX - mapScrollRef.current.offsetLeft,
      y: e.pageY - mapScrollRef.current.offsetTop,
      scrollLeft: mapScrollRef.current.scrollLeft,
      scrollTop: mapScrollRef.current.scrollTop,
    };
  };

  const handleMapMouseMove = (e) => {
    if (!isDraggingMap || !mapScrollRef.current) return;
    e.preventDefault();
    const x = e.pageX - mapScrollRef.current.offsetLeft;
    const y = e.pageY - mapScrollRef.current.offsetTop;
    mapScrollRef.current.scrollLeft = dragStartRef.current.scrollLeft - (x - dragStartRef.current.x);
    mapScrollRef.current.scrollTop = dragStartRef.current.scrollTop - (y - dragStartRef.current.y);
  };

  const stopMapDrag = () => setIsDraggingMap(false);

  const handleConfirmSeats = async () => {
    if (selectedIds.length === 0) {
      addToast('Please select at least 1 seat to proceed.', 'error');
      return;
    }
    setHolding(true);
    try {
      const res = await seatsAPI.hold({
        showId,
        seats: selectedIds,
        existingSessionId: existingSessionId || undefined,
      });
      localStorage.setItem(
        'cineverse_active_session',
        JSON.stringify({
          bookingSessionId: res.bookingSessionId,
          showId,
          expiresAt: res.expiresAt,
        })
      );
      addToast(`Seats ${selectedIds.join(', ')} held for 10 minutes!`, 'success');
      navigate(`/food-counter/${res.bookingSessionId}`);
    } catch (err) {
      addToast(err.message, 'error');
      loadSeatMap();
    } finally {
      setHolding(false);
    }
  };

  if (loading) return <LoadingScreen label="Preparing theatre sightlines & live trailer..." />;
  if (error || !showData) return <ErrorState message={error || 'Show not found'} onRetry={loadSeatMap} />;

  const movie = showData.movie;
  const perfectTwo = recs?.findThePerfectTwo || {};
  const activeCouplePairs = perfectTwo[coupleSubMode] || [];
  const audioData = recs?.audio || {};
  const activeAudioSeats = audioData[audioSubMode] || [];
  const smartFinder = recs?.combinedSmartFinder || {};

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-10 py-6 pb-32 lg:pb-14 space-y-6">
      {/* ================================================================
          TOP MOVIE & SHOWTIME HEADER BAR
         ================================================================ */}
      <header className="flex flex-col md:flex-row md:items-center justify-between gap-4 pb-5 border-b border-white/[0.08]">
        <div className="flex items-center gap-4 min-w-0">
          <img
            src={movie?.poster}
            onError={(e) => {
              if (movie?.fallbackPoster) e.currentTarget.src = movie.fallbackPoster;
            }}
            alt={movie?.title}
            className="w-14 h-20 rounded-xl object-cover shadow-cine-card shrink-0 bg-[#0E1016]"
          />
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2 text-[11px]">
              <span className="px-2 py-0.5 rounded bg-[#E50914] text-white font-bold">
                {showData.format}
              </span>
              <span className="text-[#E8B84B] font-medium">{showData.language}</span>
              <span className="text-white/30">•</span>
              <span className="text-[#9CA3AF]">{movie?.certification}</span>
              <span className="text-white/30">•</span>
              <span className="text-[#9CA3AF]">Simulated Demo Inventory</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-white truncate">
              {movie?.title}
            </h1>
            <p className="text-xs text-[#9CA3AF] truncate">
              {showData.cinema?.name} — {showData.screen?.name} •{' '}
              <strong className="text-white">
                {new Date(`${showData.date}T00:00:00`).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })}{' '}
                at {showData.startTime}
              </strong>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            to={`/shows/${movie?._id}`}
            className="px-4 py-2 rounded-full bg-white/[0.05] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-white transition"
          >
            ← Change Showtime
          </Link>
          <button
            type="button"
            onClick={() => setShow3D((v) => !v)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0E1016] border border-[#E8B84B]/40 text-xs font-semibold text-[#E8B84B] hover:bg-[#E8B84B]/10 transition"
          >
            <Box className="w-3.5 h-3.5" />
            {show3D ? 'Hide 3D Preview' : 'Show 3D Preview'}
          </button>
        </div>
      </header>

      {/* ================================================================
          DESKTOP SPLIT-SCREEN WORKSPACE
         ================================================================ */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* LEFT COLUMN: OFFICIAL TRAILER + FLOATING BOOKING SUMMARY */}
        <aside className="lg:col-span-5 lg:sticky lg:top-24 space-y-5">
          <LiveTrailerPlayer
            movie={movie}
            compactFloating={floatingTrailerMobile}
            onToggleFloating={() => setFloatingTrailerMobile((v) => !v)}
          />

          {/* Clean Floating Booking Summary Panel */}
          <div className="rounded-2xl glass-panel p-5 space-y-4 shadow-cine-card">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Armchair className="w-4 h-4 text-[#E50914]" />
                Booking Summary
              </h2>
              <span className="text-xl font-bold text-[#E8B84B]">₹{ticketTotal}</span>
            </div>

            {/* Category Pricing Pills */}
            <div className="flex flex-wrap gap-2 text-[11px] text-[#9CA3AF]">
              <span>Classic ₹{showData.ticketPricing?.standard}</span>
              <span>•</span>
              <span>Prime ₹{showData.ticketPricing?.premium}</span>
              <span>•</span>
              <span>Recliner ₹{showData.ticketPricing?.recliner}</span>
            </div>

            {selectedSeatObjects.length === 0 ? (
              <p className="text-xs text-[#9CA3AF]">
                Select seats on the map or tap a smart recommendation to preview perspective & reserve.
              </p>
            ) : (
              <div className="space-y-2.5">
                <div className="flex flex-wrap gap-1.5">
                  {selectedSeatObjects.map((s) => {
                    const det = recs?.seatDetailsMap?.[s.seatId];
                    return (
                      <span
                        key={s.seatId}
                        className="px-2.5 py-1 rounded-full bg-[#E50914]/20 border border-[#E50914]/45 text-xs font-semibold text-white"
                      >
                        {s.seatId} • ₹{s.price}
                        {det ? ` • ${det.viewScore}/100` : ''}
                      </span>
                    );
                  })}
                </div>
                {selectedPairStats && (
                  <p className="text-[11px] text-[#29C77A]">
                    Pair View: {selectedPairStats.viewScore}/100 •{' '}
                    {selectedPairStats.audioScore !== null
                      ? `Audio ${selectedPairStats.audioScore}/100 (Calibrated)`
                      : `Audio Est. ${selectedPairStats.estimatedAudioScore}/100 (Uncalibrated)`}
                  </p>
                )}
              </div>
            )}

            <button
              type="button"
              disabled={selectedIds.length === 0 || holding}
              onClick={handleConfirmSeats}
              className="w-full py-3.5 rounded-full bg-[#E50914] hover:bg-[#C70812] disabled:opacity-40 text-white text-sm font-semibold shadow-cine-glow inline-flex items-center justify-center gap-2 transition"
            >
              {holding ? 'Reserving Seats...' : 'Continue to 3D Food Counter'}
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>

          {/* Quick Combined Smart Seat Finder */}
          {recs && (
            <div className="rounded-2xl bg-[#0E1016]/85 backdrop-blur-md border border-white/[0.08] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.2em] text-[#E8B84B]">
                  <Sparkles className="w-3.5 h-3.5" /> AI Seat Finder
                </span>
                {smartFinder.bestForTwo && (
                  <button
                    type="button"
                    onClick={() => {
                      setFinderMode('perfect_two');
                      applyRecommendation(smartFinder.bestForTwo.seats, smartFinder.bestForTwo.reason);
                    }}
                    className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-gradient-to-r from-[#E50914] to-[#B80710] hover:brightness-110 text-white text-[10px] font-bold tracking-wider uppercase shadow-cine-glow transition active:scale-95"
                  >
                    <Heart className="w-3 h-3 fill-white" /> FIND MY PERFECT TWO
                  </button>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2">
                {smartFinder.bestView && (
                  <button
                    type="button"
                    onClick={() =>
                      applyRecommendation([smartFinder.bestView.seatId], smartFinder.bestView.reason)
                    }
                    className="p-2.5 rounded-xl bg-[#07070A] hover:bg-white/[0.05] border border-[#E8B84B]/30 text-left transition"
                  >
                    <span className="text-[10px] font-bold text-[#E8B84B] block">BEST VIEW</span>
                    <span className="text-xs font-bold text-white">{smartFinder.bestView.seatId}</span>
                    <span className="text-[10px] text-[#29C77A] block">{smartFinder.bestView.viewScore}/100</span>
                  </button>
                )}

                {smartFinder.bestForTwo && (
                  <button
                    type="button"
                    onClick={() =>
                      applyRecommendation(smartFinder.bestForTwo.seats, smartFinder.bestForTwo.reason)
                    }
                    className="p-2.5 rounded-xl bg-[#07070A] hover:bg-white/[0.05] border border-[#E50914]/40 text-left transition"
                  >
                    <span className="text-[10px] font-bold text-[#E50914] block">PERFECT TWO</span>
                    <span className="text-xs font-bold text-white">{smartFinder.bestForTwo.pairLabel}</span>
                    <span className="text-[10px] text-[#E8B84B] block">{smartFinder.bestForTwo.pairScore}/100</span>
                  </button>
                )}

                {smartFinder.bestAudioAndView && (
                  <button
                    type="button"
                    onClick={() =>
                      applyRecommendation(
                        [smartFinder.bestAudioAndView.seatId],
                        smartFinder.combinedScoreEnabled
                          ? `Combined Score ${smartFinder.bestAudioAndView.combinedScore}/100 (View ${smartFinder.bestAudioAndView.viewScore} × 65% + Calibrated Audio ${smartFinder.bestAudioAndView.audioScore} × 35%).`
                          : `Top View Rank ${smartFinder.bestAudioAndView.viewScore}/100. Audio positioning is estimated because auditorium calibration data is unavailable.`
                      )
                    }
                    className="p-2.5 rounded-xl bg-[#07070A] hover:bg-white/[0.05] border border-sky-400/30 text-left transition"
                  >
                    <span className="text-[10px] font-bold text-sky-400 block">
                      {smartFinder.combinedScoreEnabled ? 'BEST AUDIO+VIEW' : 'TOP VIEW PICK'}
                    </span>
                    <span className="text-xs font-bold text-white">{smartFinder.bestAudioAndView.seatId}</span>
                    <span className="text-[10px] text-sky-300 block">
                      {smartFinder.bestAudioAndView.combinedScore}/100
                    </span>
                  </button>
                )}
              </div>
              <p className="text-[10px] text-[#9CA3AF]">
                {smartFinder.formula}
              </p>
            </div>
          )}
        </aside>

        {/* RIGHT COLUMN: RECOMMENDATIONS + ZOOMABLE SEAT MAP + 3D AUDITORIUM */}
        <div className="lg:col-span-7 space-y-6">
          {/* Distinct Smart Recommendation Mode Selector */}
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'best_view', label: 'Best View', icon: Eye },
              { id: 'best_audio', label: 'Best Audio Position', icon: Volume2 },
              { id: 'perfect_two', label: 'Perfect Two', icon: Heart },
              { id: 'best_value', label: 'Best Value', icon: BadgeIndianRupee },
              { id: 'all', label: 'Group Picker', icon: Users },
            ].map((m) => {
              const Icon = m.icon;
              const active = finderMode === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setFinderMode(m.id)}
                  className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold transition ${
                    active
                      ? 'bg-[#E50914] text-white shadow-cine-glow'
                      : 'bg-[#0E1016] text-[#9CA3AF] border border-white/[0.08] hover:text-white'
                  }`}
                >
                  <Icon className="w-3.5 h-3.5" />
                  {m.label}
                </button>
              );
            })}
          </div>

          {/* Selected Recommendation Explanation Banner */}
          {activeRecReason && (
            <div className="px-4 py-3 rounded-xl bg-[#E8B84B]/10 border border-[#E8B84B]/30 text-xs text-[#E8B84B] flex items-start gap-2">
              <Sparkles className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{activeRecReason}</span>
            </div>
          )}

          {/* PERFECT TWO — COUPLE FRIENDLY */}
          {finderMode === 'perfect_two' && recs && (
            <section className="rounded-2xl bg-[#0E1016] border border-white/[0.08] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.22em] text-[#E8B84B]">
                    Couple-Friendly Finder
                  </span>
                  <h2 className="font-display text-xl font-bold text-white">
                    FIND THE PERFECT TWO
                  </h2>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {[
                    { id: 'bestViewForTwo', label: 'Best View for Two' },
                    { id: 'coupleComfort', label: 'Couple Comfort' },
                    { id: 'bestAudioForTwo', label: 'Best Audio for Two' },
                  ].map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setCoupleSubMode(sub.id)}
                      className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                        coupleSubMode === sub.id
                          ? 'bg-[#E8B84B] text-[#07070A] font-semibold'
                          : 'bg-white/[0.04] text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      {sub.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Preferences & Budget */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <div className="flex flex-wrap items-center gap-1.5">
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#9CA3AF] mr-1" />
                  {COUPLE_PREFS.map((p) => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setCouplePref(p.id)}
                      className={`px-2.5 py-1 rounded-full text-[11px] transition ${
                        couplePref === p.id
                          ? 'bg-[#E50914] text-white'
                          : 'bg-white/[0.04] text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      {p.label}
                    </button>
                  ))}
                </div>

                <div className="flex items-center gap-2">
                  <label htmlFor="couple-budget" className="text-[11px] text-[#9CA3AF]">
                    Max Budget (₹):
                  </label>
                  <input
                    id="couple-budget"
                    type="number"
                    min={0}
                    step={50}
                    placeholder="Any"
                    value={maxBudget}
                    onChange={(e) => setMaxBudget(e.target.value)}
                    className="w-20 px-2.5 py-1 rounded-full bg-[#07070A] border border-white/15 text-xs text-white"
                  />
                </div>
              </div>

              {perfectTwo.fallbackNote && (
                <p className="text-xs text-[#E8B84B]">{perfectTwo.fallbackNote}</p>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {activeCouplePairs.map((pair, idx) => {
                  const isActive =
                    selectedIds.length === 2 &&
                    selectedIds.includes(pair.seats[0]) &&
                    selectedIds.includes(pair.seats[1]);
                  return (
                    <div
                      key={pair.pairLabel}
                      className={`p-4 rounded-xl bg-[#07070A] border transition space-y-2 ${
                        isActive ? 'border-[#E50914]' : 'border-white/[0.07]'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-[10px] font-bold uppercase tracking-wider text-[#E8B84B]">
                          {idx === 0 ? 'Best Couple Seats' : `Option ${idx + 1}`} • Row {pair.row}
                        </span>
                        <span className="text-xs font-bold text-[#29C77A]">
                          {pair.pairScore}/100
                        </span>
                      </div>
                      <div className="flex items-baseline justify-between">
                        <h3 className="text-base font-bold text-white">{pair.pairLabel}</h3>
                        <span className="text-sm font-bold text-[#E8B84B]">₹{pair.totalPrice}</span>
                      </div>
                      <p className="text-[11px] text-[#9CA3AF]">
                        View {pair.viewScore}/100 •{' '}
                        {pair.audioScore !== null
                          ? `Audio ${pair.audioScore}/100`
                          : `Audio Est. ${pair.estimatedAudioScore}/100`}{' '}
                        • <span className="capitalize">{pair.category}</span>
                      </p>
                      <p className="text-[11px] text-white/70 line-clamp-2">{pair.reason}</p>
                      <div className="flex gap-2 pt-1">
                        <button
                          type="button"
                          onClick={() => applyRecommendation(pair.seats, pair.reason)}
                          className={`flex-1 py-2 rounded-full text-xs font-semibold transition ${
                            isActive
                              ? 'bg-[#29C77A] text-[#07070A]'
                              : 'bg-[#E50914] hover:bg-[#C70812] text-white'
                          }`}
                        >
                          {isActive ? 'Selected' : idx === 0 ? 'Select Pair' : 'Switch Pair'}
                        </button>
                        <button
                          type="button"
                          onClick={() => applyRecommendation(pair.seats, pair.reason, true)}
                          className="px-3.5 py-2 rounded-full bg-white/[0.06] text-xs text-[#E8B84B] hover:bg-white/[0.12] transition"
                        >
                          3D View
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-between pt-1">
                <button
                  type="button"
                  onClick={() => setComparePairsOpen((v) => !v)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#E8B84B] hover:underline"
                >
                  <Columns2 className="w-3.5 h-3.5" />
                  {comparePairsOpen ? 'Hide Comparison' : 'Compare Top Pairs'}
                </button>
                <span className="text-[10px] text-[#9CA3AF]">
                  Adjacent same-category seats; estimated compatibility only.
                </span>
              </div>

              {comparePairsOpen && activeCouplePairs.length > 0 && (
                <div className="overflow-x-auto rounded-xl border border-white/10 bg-[#07070A]">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-white/10 text-[#9CA3AF]">
                        <th className="p-2.5">Pair</th>
                        <th className="p-2.5">Category</th>
                        <th className="p-2.5">View</th>
                        <th className="p-2.5">Audio</th>
                        <th className="p-2.5">Pair Score</th>
                        <th className="p-2.5">Price</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/5">
                      {activeCouplePairs.map((p) => (
                        <tr key={`cmp-${p.pairLabel}`}>
                          <td className="p-2.5 font-bold text-white">{p.pairLabel}</td>
                          <td className="p-2.5 capitalize text-[#9CA3AF]">{p.category}</td>
                          <td className="p-2.5 text-[#29C77A]">{p.viewScore}/100</td>
                          <td className="p-2.5 text-sky-300">
                            {p.audioScore !== null ? `${p.audioScore}/100` : `${p.estimatedAudioScore} (Est.)`}
                          </td>
                          <td className="p-2.5 text-[#E8B84B] font-bold">{p.pairScore}/100</td>
                          <td className="p-2.5 text-white">₹{p.totalPrice}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          )}

          {/* BEST VIEW */}
          {finderMode === 'best_view' && recs && (
            <section className="rounded-2xl bg-[#0E1016] border border-white/[0.08] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#E8B84B]">
                    Estimated Sightline Geometry
                  </span>
                  <h2 className="font-display text-xl font-bold text-white">Best View Seats</h2>
                </div>
                <span className="text-[11px] text-[#9CA3AF]">
                  Target: 36–55° fill • &lt;13° off-centre • &lt;6° neck tilt
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {(recs.bestView || []).slice(0, 3).map((seat, i) => (
                  <div key={seat.seatId} className="p-4 rounded-xl bg-[#07070A] border border-white/[0.07] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-[10px] uppercase text-[#E8B84B] font-bold">
                        Option {i + 1} • {seat.category}
                      </span>
                      <span className="text-xs font-bold text-[#29C77A]">{seat.viewScore}/100</span>
                    </div>
                    <p className="text-base font-bold text-white">
                      Seat {seat.seatId} <span className="text-xs font-normal text-[#9CA3AF]">₹{seat.price}</span>
                    </p>
                    <p className="text-[11px] text-[#9CA3AF]">
                      Fill {seat.metrics?.screenFillDegrees}° • Off-centre {seat.metrics?.offCentreDegrees}° • Neck {seat.metrics?.neckAngleDegrees}°
                    </p>
                    <button
                      type="button"
                      onClick={() => applyRecommendation([seat.seatId], seat.reason, true)}
                      className="w-full py-2 rounded-full bg-[#E50914] hover:bg-[#C70812] text-white text-xs font-semibold transition"
                    >
                      Select & Preview 3D
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* BEST AUDIO */}
          {finderMode === 'best_audio' && recs && (
            <section className="rounded-2xl bg-[#0E1016] border border-white/[0.08] p-5 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-400">
                    Acoustic Positioning
                  </span>
                  <h2 className="font-display text-xl font-bold text-white">
                    Best Audio Position ({audioData.audioFormat})
                  </h2>
                  <p className="text-xs text-[#9CA3AF] mt-0.5">{audioData.speakerConfiguration}</p>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                    audioData.hasVerifiedCalibration
                      ? 'bg-[#29C77A]/15 text-[#29C77A]'
                      : 'bg-[#E8B84B]/15 text-[#E8B84B]'
                  }`}
                >
                  {audioData.hasVerifiedCalibration ? 'Verified Profile' : 'Estimated Positioning'}
                </span>
              </div>

              {!audioData.hasVerifiedCalibration && (
                <p className="text-xs text-[#E8B84B]">{audioData.disclaimer}</p>
              )}

              <div className="flex flex-wrap gap-2">
                {[
                  { id: 'bestBalancedSound', label: 'Balanced Sound' },
                  { id: 'immersiveSurround', label: 'Immersive Surround' },
                  { id: 'bestViewAndAudio', label: 'Best View + Audio' },
                ].map((sub) => (
                  <button
                    key={sub.id}
                    type="button"
                    onClick={() => setAudioSubMode(sub.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium transition ${
                      audioSubMode === sub.id
                        ? 'bg-sky-500 text-[#07070A] font-semibold'
                        : 'bg-white/[0.04] text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    {sub.label}
                  </button>
                ))}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {activeAudioSeats.slice(0, 4).map((s) => (
                  <div key={`aud-${s.seatId}`} className="p-4 rounded-xl bg-[#07070A] border border-white/[0.07] space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-white">Seat {s.seatId}</span>
                      <span className="text-xs font-bold text-sky-300">
                        {s.audioScore !== null
                          ? `Audio ${s.audioScore}/100`
                          : `Est. ${s.estimatedAudioScore}/100 (Geo)`}
                      </span>
                    </div>
                    <p className="text-xs text-[#9CA3AF]">{s.audioPosition} • View {s.viewScore}/100</p>
                    <p className="text-[11px] text-white/70">{s.audioReason}</p>
                    <button
                      type="button"
                      onClick={() =>
                        applyRecommendation(
                          [s.seatId],
                          `${s.seatId}: ${s.audioReason}`
                        )
                      }
                      className="w-full py-2 rounded-full bg-[#E50914] text-white text-xs font-semibold"
                    >
                      Select Seat
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* BEST VALUE */}
          {finderMode === 'best_value' && recs && (
            <section className="rounded-2xl bg-[#0E1016] border border-white/[0.08] p-5 space-y-4">
              <div>
                <span className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#29C77A]">
                  Viewing Comfort vs Ticket Price
                </span>
                <h2 className="font-display text-xl font-bold text-white">Best Value Seats</h2>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(recs.bestValue || []).map((s) => (
                  <div key={`val-${s.seatId}`} className="p-4 rounded-xl bg-[#07070A] border border-white/[0.07] flex items-center justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <p className="text-sm font-bold text-white">Seat {s.seatId} • ₹{s.price}</p>
                        <span className="px-2 py-0.5 rounded-full bg-[#29C77A]/15 text-[#29C77A] text-[10px] font-bold">
                          Value {s.valueScore}/100
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9CA3AF] capitalize">{s.category} • View {s.viewScore}/100</p>
                      <p className="text-[11px] text-white/70 line-clamp-1">{s.reason}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => applyRecommendation([s.seatId], s.reason)}
                      className="px-4 py-2 rounded-full bg-[#E50914] text-white text-xs font-semibold shrink-0"
                    >
                      Select
                    </button>
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* GROUP PICKER */}
          {finderMode === 'all' && recs && (
            <section className="rounded-2xl bg-[#0E1016] border border-white/[0.08] p-5 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-display text-xl font-bold text-white">Group Seat Finder</h2>
                <div className="flex items-center gap-1.5 bg-[#07070A] rounded-full px-3 py-1 border border-white/10">
                  <Users className="w-3.5 h-3.5 text-[#E8B84B]" />
                  {[2, 3, 4, 5, 6].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setGroupSize(n)}
                      className={`w-6 h-6 rounded-full text-xs font-bold ${
                        groupSize === n ? 'bg-[#E50914] text-white' : 'text-[#9CA3AF]'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(recs.bestForGroups || []).map((grp) => (
                  <button
                    key={grp.seats.join('-')}
                    type="button"
                    onClick={() => applyRecommendation(grp.seats, grp.reason)}
                    className="p-3.5 rounded-xl bg-[#07070A] hover:bg-white/[0.04] border border-white/[0.07] text-left flex items-center justify-between"
                  >
                    <div>
                      <p className="text-sm font-bold text-white">{grp.seats.join(', ')}</p>
                      <p className="text-[11px] text-[#9CA3AF]">₹{grp.totalPrice}</p>
                    </div>
                    <span className="text-xs font-bold text-[#E8B84B]">{grp.score}/100</span>
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* ==============================================================
              ZOOMABLE & PANNABLE INTERACTIVE SEAT MAP
             ============================================================== */}
          <section className="rounded-2xl bg-[#0E1016] border border-white/[0.08] overflow-hidden">
            <div className="px-4 py-3 border-b border-white/[0.08] flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-white">Interactive Seat Map</h2>
                <p className="text-[11px] text-[#9CA3AF]">
                  Zoom, pan, or click seats • Colour-coded by estimated ViewScore
                </p>
              </div>

              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
                  aria-label="Zoom out seat map"
                  className="p-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] text-white/80"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] text-[#9CA3AF] w-10 text-center">
                  {Math.round(mapZoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setMapZoom((z) => Math.min(1.55, Number((z + 0.15).toFixed(2))))}
                  aria-label="Zoom in seat map"
                  className="p-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] text-white/80"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setMapZoom(1)}
                  aria-label="Reset seat map zoom"
                  className="p-1.5 rounded-full bg-white/[0.05] hover:bg-white/[0.12] text-white/80"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  onClick={() => setSeatMapCollapsedMobile((v) => !v)}
                  className="lg:hidden inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-white/[0.06] text-xs text-[#E8B84B] ml-1"
                >
                  {seatMapCollapsedMobile ? 'Show Map' : 'Collapse'}
                  {seatMapCollapsedMobile ? <ChevronDown className="w-3.5 h-3.5" /> : <ChevronUp className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>

            <div
              ref={mapScrollRef}
              onMouseDown={handleMapMouseDown}
              onMouseMove={handleMapMouseMove}
              onMouseUp={stopMapDrag}
              onMouseLeave={stopMapDrag}
              className={`${seatMapCollapsedMobile ? 'hidden lg:block' : 'block'} p-4 sm:p-6 overflow-auto ${
                isDraggingMap ? 'cursor-grabbing' : 'cursor-grab'
              }`}
            >
              <div
                style={{
                  transform: `scale(${mapZoom})`,
                  transformOrigin: 'top center',
                  transition: 'transform 160ms ease-out',
                }}
                className="min-w-[540px] flex flex-col items-center"
              >
                {/* Screen Direction */}
                <div className="w-full max-w-lg mb-8 text-center">
                  <div className="h-2 rounded-t-full bg-gradient-to-r from-transparent via-[#E8B84B] to-transparent opacity-85 shadow-[0_8px_30px_rgba(232,184,75,0.35)]" />
                  <p className="text-[10px] tracking-[0.38em] uppercase text-[#9CA3AF] mt-2">
                    Screen This Way
                  </p>
                </div>

                {/* Seat Rows */}
                <div className="space-y-2">
                  {seatsByRow.map(({ row, seats: rowSeats }) => (
                    <div key={row} className="flex items-center gap-2.5">
                      <span className="w-5 text-xs font-bold text-[#9CA3AF] text-right">{row}</span>
                      <div className="flex items-center gap-1">
                        {rowSeats.map((seat) => {
                          const selected = selectedIds.includes(seat.seatId);
                          const isHighlightedRec = highlightedRecSeats.includes(seat.seatId);
                          const occupied = seat.status === 'occupied' || seat.status === 'held';
                          const unavailable = seat.status === 'unavailable';
                          const det = recs?.seatDetailsMap?.[seat.seatId];
                          const tier = det?.viewTier || 'blue';

                          let styleClass =
                            'bg-sky-950/60 border-sky-400/45 text-sky-200 hover:border-[#E8B84B]';
                          if (unavailable || occupied) {
                            styleClass =
                              'bg-[#1B1E28] border-transparent text-white/20 cursor-not-allowed';
                          } else if (selected) {
                            styleClass =
                              'bg-[#E50914] border-white text-white shadow-cine-glow scale-105';
                          } else if (tier === 'gold') {
                            styleClass =
                              'bg-[#4A3712]/90 border-[#E8B84B] text-[#E8B84B] hover:bg-[#5E4718]';
                          } else if (tier === 'green') {
                            styleClass =
                              'bg-[#123829]/90 border-[#29C77A]/70 text-[#29C77A] hover:bg-[#194D39]';
                          }

                          const recHighlightRing =
                            isHighlightedRec && !occupied && !unavailable
                              ? 'ring-2 ring-[#E8B84B] ring-offset-2 ring-offset-[#07070A] animate-pulse'
                              : '';

                          return (
                            <div key={seat.seatId} className="flex items-center">
                              <motion.button
                                type="button"
                                whileTap={!occupied && !unavailable ? { scale: 0.88 } : undefined}
                                disabled={occupied || unavailable}
                                onClick={() => toggleSeat(seat)}
                                title={`${seat.seatId} (${seat.category}) • ₹${seat.price}${
                                  det
                                    ? ` • View ${det.viewScore}/100${
                                        det.audioScore !== null
                                          ? ` • Audio ${det.audioScore}/100`
                                          : ` • Est. Audio ${det.estimatedAudioScore}/100`
                                      }`
                                    : ''
                                }`}
                                aria-label={`Seat ${seat.seatId}, ${seat.category}, ₹${seat.price}, ${
                                  selected ? 'selected' : seat.status
                                }`}
                                className={`w-7 h-7 sm:w-8 sm:h-8 rounded-t-lg rounded-b-sm border text-[10px] font-bold flex items-center justify-center transition ${styleClass} ${recHighlightRing} ${
                                  seat.category === 'recliner' ? 'w-9 sm:w-10' : ''
                                }`}
                              >
                                {seat.category === 'accessible' ? (
                                  <Accessibility className="w-3.5 h-3.5" />
                                ) : (
                                  seat.number
                                )}
                              </motion.button>
                              {seat.isAisleAfter && <div className="w-3 sm:w-4" />}
                            </div>
                          );
                        })}
                      </div>
                      <span className="w-5 text-xs font-bold text-[#9CA3AF] text-left">{row}</span>
                    </div>
                  ))}
                </div>
              </div>

              {/* Legend */}
              <div className="mt-7 pt-4 border-t border-white/[0.07] flex flex-wrap items-center justify-center gap-4 text-[11px] text-[#9CA3AF]">
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-[#4A3712] border border-[#E8B84B]" /> Gold: Excellent (85+)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-[#123829] border border-[#29C77A]" /> Green: Good (70–84)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-sky-950 border border-sky-400/50" /> Blue: Average
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-[#E50914] border border-white" /> Selected
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="w-3.5 h-3.5 rounded bg-[#1B1E28]" /> Sold / Held
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Accessibility className="w-3.5 h-3.5" /> Accessible
                </span>
              </div>
              <p className="text-[11px] text-center text-[#9CA3AF] mt-2.5 flex items-center justify-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-[#E8B84B]" />
                {recs?.methodologyNote}
              </p>
            </div>
          </section>

          {/* 3D AUDITORIUM PREVIEW */}
          {show3D && (
            <div ref={auditorium3DRef}>
              <Suspense fallback={<LoadingScreen label="Initializing 3D auditorium perspective..." />}>
                <AuditoriumPreview3D
                  seats={seats}
                  rows={showData.screen?.rows || 9}
                  seatsPerRow={showData.screen?.seatsPerRow || 14}
                  selectedIds={selectedIds}
                  seatDetailsMap={recs?.seatDetailsMap}
                  onToggleSeat={toggleSeat}
                  movieTitle={movie?.title}
                  audioProfile={showData.audioProfile}
                />
              </Suspense>
            </div>
          )}
        </div>
      </div>

      {/* Mobile Sticky Bottom Booking Bar */}
      {selectedIds.length > 0 && (
        <div className="lg:hidden fixed bottom-0 left-0 right-0 z-30 glass-panel border-t border-white/15 px-4 py-3 flex items-center justify-between gap-3">
          <div>
            <p className="text-xs text-[#9CA3AF]">{selectedIds.join(', ')}</p>
            <p className="text-base font-bold text-[#E8B84B]">₹{ticketTotal}</p>
          </div>
          <button
            type="button"
            disabled={holding}
            onClick={handleConfirmSeats}
            className="px-5 py-2.5 rounded-full bg-[#E50914] text-white text-xs font-semibold shadow-cine-glow"
          >
            {holding ? 'Holding...' : '3D Food Counter →'}
          </button>
        </div>
      )}
    </div>
  );
}

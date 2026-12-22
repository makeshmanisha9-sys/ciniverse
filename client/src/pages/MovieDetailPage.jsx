import { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  Star,
  Clock,
  Calendar,
  Play,
  Ticket,
  Heart,
  MapPin,
  MessageSquare,
  Send,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { moviesAPI, showsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import MovieCard from '../components/movies/MovieCard';
import TrailerModal from '../components/movies/TrailerModal';
import LoadingScreen from '../components/common/LoadingScreen';
import ErrorState from '../components/common/ErrorState';

export default function MovieDetailPage() {
  const { movieId } = useParams();
  const { isAuthenticated, isFavorite, toggleFavorite } = useAuth();
  const { addToast, city, setAtmosphereBackdrop } = useApp();

  const [movie, setMovie] = useState(null);
  const [similar, setSimilar] = useState([]);
  const [shows, setShows] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [trailerOpen, setTrailerOpen] = useState(false);

  const [rating, setRating] = useState(9);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);

  const loadMovie = async () => {
    setLoading(true);
    setError('');
    try {
      const [movieRes, showsRes] = await Promise.all([
        moviesAPI.get(movieId),
        showsAPI.list({ movieId }).catch(() => ({ shows: [] })),
      ]);
      setMovie(movieRes.movie);
      setAtmosphereBackdrop(movieRes.movie?.backdrop || movieRes.movie?.poster || null);
      setSimilar(movieRes.similar || []);
      const showList = showsRes.shows || [];
      setShows(showList);
      const dates = [...new Set(showList.map((s) => s.date))];
      if (dates[0]) setSelectedDate(dates[0]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadMovie();
    return () => setAtmosphereBackdrop(null);
  }, [movieId]);

  const dates = useMemo(() => [...new Set(shows.map((s) => s.date))], [shows]);

  const showsByCinema = useMemo(() => {
    const filtered = selectedDate ? shows.filter((s) => s.date === selectedDate) : shows;
    const map = new Map();
    for (const s of filtered) {
      const c = s.cinemaId;
      if (!c) continue;
      if (!map.has(c._id)) map.set(c._id, { cinema: c, shows: [] });
      map.get(c._id).shows.push(s);
    }
    return [...map.values()];
  }, [shows, selectedDate]);

  const handleToggleFav = async () => {
    if (!isAuthenticated) {
      addToast('Sign in to save favorites', 'info');
      return;
    }
    try {
      const res = await toggleFavorite(movie._id);
      addToast(res.isFavorite ? 'Added to favorites' : 'Removed from favorites', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim() || comment.trim().length < 3) {
      addToast('Please enter at least 3 characters for your review.', 'error');
      return;
    }
    setSubmittingReview(true);
    try {
      const res = await moviesAPI.addReview(movie._id, { rating, comment: comment.trim() });
      setMovie((prev) => ({ ...prev, reviews: res.reviews }));
      setComment('');
      addToast('Your review has been published!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  if (loading) return <LoadingScreen label="Loading film details..." />;
  if (error || !movie) return <ErrorState message={error || 'Movie not found'} onRetry={loadMovie} />;

  const fav = isFavorite(movie._id);
  const isComingSoon = movie.status === 'coming_soon';
  const showVerifiedRating = Boolean(movie.provenance?.verified && movie.rating > 0);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.4 }}
      className="pb-16"
    >
      {/* Full-Bleed Atmospheric Backdrop */}
      <section className="relative min-h-[540px] flex items-end overflow-hidden">
        <img
          src={movie.backdrop || movie.poster}
          onError={(e) => {
            if (movie.fallbackPoster) e.currentTarget.src = movie.fallbackPoster;
          }}
          alt={movie.title}
          className="absolute inset-0 w-full h-full object-cover opacity-55"
          style={{
            maskImage: 'linear-gradient(to bottom, black 55%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 55%, transparent 100%)',
          }}
        />
        <div className="absolute inset-0 cine-hero-vignette" />

        <div className="relative z-10 max-w-[1400px] mx-auto w-full px-4 sm:px-6 lg:px-10 pt-28 pb-12 flex flex-col md:flex-row gap-8 lg:gap-12 items-start md:items-end">
          {/* Depth Poster */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
            className="w-44 sm:w-56 rounded-2xl overflow-hidden shadow-[0_32px_70px_-15px_rgba(0,0,0,0.95)] border border-white/15 shrink-0 bg-[#0E1016]"
          >
            <img
              src={movie.poster}
              onError={(e) => {
                if (movie.fallbackPoster) e.currentTarget.src = movie.fallbackPoster;
              }}
              alt={movie.title}
              className="w-full aspect-[2/3] object-cover"
            />
          </motion.div>

          <div className="flex-1 space-y-4">
            <div className="flex flex-wrap items-center gap-2.5 text-xs">
              <span className="px-2.5 py-0.5 rounded-md bg-white/10 text-white font-semibold">
                {movie.certification}
              </span>
              {(movie.formats || []).map((f) => (
                <span
                  key={f}
                  className="px-2.5 py-0.5 rounded-md bg-[#E8B84B]/15 text-[#E8B84B] font-medium"
                >
                  {f}
                </span>
              ))}
              {isComingSoon && (
                <span className="px-2.5 py-0.5 rounded-md bg-[#E8B84B]/20 text-[#E8B84B] font-semibold">
                  Coming Soon
                </span>
              )}
              {movie.popularityLabel && (
                <span className="text-[#29C77A] font-medium">{movie.popularityLabel}</span>
              )}
            </div>

            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-bold text-white leading-tight">
              {movie.title}
            </h1>

            <p className="text-sm sm:text-base text-white/75 max-w-2xl leading-relaxed">
              {movie.description}
            </p>

            <div className="flex flex-wrap items-center gap-4 text-xs sm:text-sm text-[#9CA3AF]">
              {showVerifiedRating && (
                <span className="inline-flex items-center gap-1.5 text-white font-semibold">
                  <Star className="w-4 h-4 text-[#E8B84B] fill-[#E8B84B]" />
                  {Number(movie.rating).toFixed(1)}/10
                </span>
              )}
              <span className="inline-flex items-center gap-1.5">
                <Clock className="w-4 h-4 text-[#E8B84B]" />
                {movie.duration} mins
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Calendar className="w-4 h-4 text-[#E8B84B]" />
                {new Date(movie.releaseDate).toLocaleDateString('en-IN', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                })}
              </span>
              <span>{(movie.genres || []).join(' • ')}</span>
              <span className="text-white/85">{(movie.languages || []).join(', ')}</span>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-2">
              {!isComingSoon && (
                <Link
                  to={`/shows/${movie._id}`}
                  className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#E50914] hover:bg-[#C70812] text-white text-sm font-semibold shadow-cine-glow transition"
                >
                  <Ticket className="w-4 h-4" />
                  Book Tickets
                </Link>
              )}
              <button
                type="button"
                onClick={() => setTrailerOpen(true)}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full glass-panel hover:bg-white/[0.12] text-white text-sm font-medium transition"
              >
                <Play className="w-4 h-4 text-[#E8B84B] fill-[#E8B84B]" />
                {movie.trailer ? 'Watch Official Trailer' : 'Trailer Info'}
              </button>
              <button
                type="button"
                onClick={handleToggleFav}
                aria-label="Toggle favorite"
                className={`inline-flex items-center gap-2 px-5 py-3.5 rounded-full border text-sm font-medium transition ${
                  fav
                    ? 'bg-[#E50914]/20 border-[#E50914] text-white'
                    : 'bg-white/[0.04] border-white/10 text-[#9CA3AF] hover:text-white'
                }`}
              >
                <Heart className={`w-4 h-4 ${fav ? 'fill-[#E50914] text-[#E50914]' : ''}`} />
                {fav ? 'Saved' : 'Save'}
              </button>
            </div>
          </div>
        </div>
      </section>

      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 mt-14 space-y-16">
        {/* INLINE CINEMA SELECTION & AVAILABLE SHOWTIMES */}
        {!isComingSoon && (
          <section className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-[#E8B84B]">
                  {city} Theatres • Select Showtime
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                  Cinemas & Showtimes
                </h2>
              </div>

              {dates.length > 0 && (
                <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
                  {dates.map((d) => (
                    <button
                      key={d}
                      type="button"
                      onClick={() => setSelectedDate(d)}
                      className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                        selectedDate === d
                          ? 'bg-[#E50914] text-white shadow-cine-glow'
                          : 'bg-[#0E1016] text-[#9CA3AF] border border-white/10 hover:text-white'
                      }`}
                    >
                      {new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                      })}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {showsByCinema.length === 0 ? (
              <div className="py-10 px-6 rounded-2xl bg-[#0E1016] border border-white/[0.07] text-sm text-[#9CA3AF] flex flex-wrap items-center justify-between gap-4">
                <span>No active showtimes scheduled for this date.</span>
                <Link to={`/shows/${movie._id}`} className="text-[#E8B84B] font-semibold hover:underline">
                  View Full Showtime Filters →
                </Link>
              </div>
            ) : (
              <div className="divide-y divide-white/[0.07] rounded-2xl bg-[#0E1016] border border-white/[0.07]">
                {showsByCinema.map(({ cinema, shows: cShows }) => (
                  <div
                    key={cinema._id}
                    className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-5"
                  >
                    <div className="space-y-1">
                      <Link
                        to={`/cinemas/${cinema._id}`}
                        className="font-display text-lg font-bold text-white hover:text-[#E8B84B] transition"
                      >
                        {cinema.name}
                      </Link>
                      <p className="text-xs text-[#9CA3AF] flex items-center gap-1.5">
                        <MapPin className="w-3.5 h-3.5 text-[#E50914]" />
                        {cinema.area}, {cinema.city}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-2.5">
                      {cShows.map((s) => {
                        const soldOut = s.availability?.status === 'sold_out';
                        return soldOut ? (
                          <span
                            key={s._id}
                            className="px-4 py-2 rounded-xl bg-white/[0.03] border border-white/5 text-xs text-white/30 cursor-not-allowed"
                          >
                            {s.startTime} • Sold Out
                          </span>
                        ) : (
                          <Link
                            key={s._id}
                            to={`/seats/${s._id}`}
                            className="group px-4 py-2 rounded-xl bg-[#07070A] hover:bg-[#E50914] border border-white/10 hover:border-[#E50914] transition"
                          >
                            <div className="text-sm font-bold text-white">{s.startTime}</div>
                            <div className="text-[10px] text-[#9CA3AF] group-hover:text-white/90">
                              {s.format} • ₹{s.ticketPricing?.standard}
                            </div>
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {/* CAST & CREW + METADATA */}
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          <div className="lg:col-span-8 space-y-10">
            <div>
              <h2 className="font-display text-2xl font-bold text-white mb-5">Cast & Crew</h2>
              <div className="flex flex-wrap gap-4">
                <div className="px-4 py-3 rounded-xl bg-[#0E1016] border border-white/[0.07] flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-[#E50914]/20 text-[#E50914] flex items-center justify-center font-bold text-sm">
                    {movie.director?.charAt(0)}
                  </div>
                  <div>
                    <p className="text-sm font-semibold text-white">{movie.director}</p>
                    <p className="text-[11px] text-[#E8B84B]">Director</p>
                  </div>
                </div>

                {(movie.cast || []).map((member, i) => (
                  <div
                    key={`${member.name}-${i}`}
                    className="px-4 py-3 rounded-xl bg-[#0E1016] border border-white/[0.07] flex items-center gap-3"
                  >
                    <div className="w-10 h-10 rounded-full bg-white/[0.07] text-white flex items-center justify-center font-semibold text-sm">
                      {member.name?.charAt(0)}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-white">{member.name}</p>
                      <p className="text-[11px] text-[#9CA3AF]">{member.role}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Audience Reviews */}
            <div>
              <h2 className="font-display text-2xl font-bold text-white mb-5 flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-[#E8B84B]" /> Audience Notes
              </h2>

              {isAuthenticated ? (
                <form
                  onSubmit={handleReviewSubmit}
                  className="p-5 rounded-2xl bg-[#0E1016] border border-white/[0.07] mb-6 space-y-4"
                >
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-white">Add Your Review</span>
                    <select
                      aria-label="Rating out of 10"
                      value={rating}
                      onChange={(e) => setRating(Number(e.target.value))}
                      className="px-3 py-1 rounded-lg bg-[#07070A] border border-white/10 text-xs text-[#E8B84B] font-semibold"
                    >
                      {[10, 9, 8, 7, 6, 5, 4, 3, 2, 1].map((n) => (
                        <option key={n} value={n}>
                          {n} / 10
                        </option>
                      ))}
                    </select>
                  </div>
                  <textarea
                    rows={3}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder="Share your thoughts on cinematography, sound, and pacing..."
                    className="w-full rounded-xl bg-[#07070A] border border-white/10 p-3 text-sm text-white placeholder-[#9CA3AF] focus:outline-none focus:border-[#E8B84B]"
                  />
                  <button
                    type="submit"
                    disabled={submittingReview}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#E50914] hover:bg-[#C70812] disabled:opacity-50 text-white text-xs font-semibold transition"
                  >
                    <Send className="w-3.5 h-3.5" />
                    {submittingReview ? 'Publishing...' : 'Post Review'}
                  </button>
                </form>
              ) : (
                <p className="text-xs text-[#9CA3AF] mb-5">
                  <Link to="/login" className="text-[#E8B84B] underline">
                    Sign in
                  </Link>{' '}
                  to leave an audience review.
                </p>
              )}

              <div className="space-y-3">
                {(movie.reviews || []).length === 0 ? (
                  <p className="text-sm text-[#9CA3AF]">No audience reviews yet.</p>
                ) : (
                  movie.reviews.map((rev, idx) => (
                    <div
                      key={rev._id || idx}
                      className="p-4 rounded-xl bg-[#0E1016] border border-white/[0.06] space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-sm font-semibold text-white">{rev.userName}</span>
                        <span className="text-xs font-bold text-[#E8B84B]">{rev.rating}/10</span>
                      </div>
                      <p className="text-sm text-[#9CA3AF]">{rev.comment}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>

          {/* Provenance Sidebar */}
          <aside className="lg:col-span-4 space-y-4">
            <div className="p-6 rounded-2xl bg-[#0E1016] border border-white/[0.07] space-y-3.5 text-sm">
              <h3 className="font-display text-lg font-bold text-white">Film Specifications</h3>
              <dl className="space-y-2.5 text-xs">
                <div className="flex justify-between">
                  <dt className="text-[#9CA3AF]">Status</dt>
                  <dd className="text-white font-medium">
                    {isComingSoon ? 'Coming Soon' : 'Now Showing (Demo)'}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#9CA3AF]">Runtime</dt>
                  <dd className="text-white">{movie.duration} minutes</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#9CA3AF]">Formats</dt>
                  <dd className="text-white">{(movie.formats || []).join(', ')}</dd>
                </div>
                {movie.provenance?.source && (
                  <div className="pt-3 border-t border-white/[0.07] text-[11px] text-[#9CA3AF]">
                    Source: <span className="text-white">{movie.provenance.source}</span>{' '}
                    <span className={movie.provenance.verified ? 'text-[#29C77A]' : 'text-[#E8B84B]'}>
                      ({movie.provenance.verified ? 'Verified' : 'Reference Snapshot'})
                    </span>
                  </div>
                )}
              </dl>
            </div>
          </aside>
        </section>

        {/* Similar Movies */}
        {similar.length > 0 && (
          <section className="space-y-6">
            <h2 className="font-display text-2xl font-bold text-white">More Like This</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-5">
              {similar.map((m) => (
                <MovieCard key={m._id} movie={m} />
              ))}
            </div>
          </section>
        )}
      </div>

      <TrailerModal isOpen={trailerOpen} onClose={() => setTrailerOpen(false)} movie={movie} />
    </motion.div>
  );
}

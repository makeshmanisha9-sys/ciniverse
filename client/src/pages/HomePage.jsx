import { useEffect, useState, useMemo, useRef } from 'react';
import { Link } from 'react-router-dom';
import {
  Play,
  Ticket,
  ChevronLeft,
  ChevronRight,
  Armchair,
  Popcorn,
  ArrowRight,
  Calendar,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { moviesAPI } from '../services/api';
import { useApp } from '../context/AppContext';
import { prefersReducedMotion } from '../utils/webgl';
import MovieCard from '../components/movies/MovieCard';
import TrailerModal from '../components/movies/TrailerModal';
import LoadingScreen from '../components/common/LoadingScreen';
import ErrorState from '../components/common/ErrorState';

const LANGUAGE_TABS = ['All', 'Tamil', 'English', 'Hindi', 'Telugu', 'Malayalam'];

function getVerifiedCountdown(movie) {
  if (!movie?.provenance?.verified || !movie?.releaseDate) return null;
  const diff = new Date(movie.releaseDate).getTime() - Date.now();
  if (diff <= 0) return null;
  const days = Math.floor(diff / 86400000);
  const hours = Math.floor((diff % 86400000) / 3600000);
  return `${days}d ${hours}h`;
}

export default function HomePage() {
  const { city } = useApp();
  const railRef = useRef(null);

  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [heroIndex, setHeroIndex] = useState(0);
  const [trailerMovie, setTrailerMovie] = useState(null);
  const [activeLanguage, setActiveLanguage] = useState('All');

  const fetchMovies = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await moviesAPI.list({ sort: 'popularity' });
      setMovies(res.movies || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMovies();
  }, []);

  const featuredMovies = useMemo(() => {
    const feat = movies.filter((m) => m.featured && m.status === 'now_showing');
    return feat.length > 0 ? feat : movies.slice(0, 4);
  }, [movies]);

  useEffect(() => {
    if (featuredMovies.length <= 1) return;
    const timer = setInterval(() => {
      setHeroIndex((idx) => (idx + 1) % featuredMovies.length);
    }, 7500);
    return () => clearInterval(timer);
  }, [featuredMovies.length]);

  const nowShowing = useMemo(
    () => movies.filter((m) => m.status === 'now_showing'),
    [movies]
  );

  const comingSoon = useMemo(
    () => movies.filter((m) => m.status === 'coming_soon'),
    [movies]
  );

  const languageMovies = useMemo(() => {
    if (activeLanguage === 'All') return nowShowing;
    return nowShowing.filter((m) => m.languages?.includes(activeLanguage));
  }, [nowShowing, activeLanguage]);

  const scrollRail = (direction) => {
    if (!railRef.current) return;
    railRef.current.scrollBy({
      left: direction * 520,
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    });
  };

  if (loading) return <LoadingScreen label="Entering CINEVERSE..." />;
  if (error) return <ErrorState message={error} onRetry={fetchMovies} />;

  const heroMovie = featuredMovies[heroIndex] || movies[0];

  return (
    <div className="relative">
      {/* ================================================================
          CINEMATIC FULL-BLEED HERO
         ================================================================ */}
      {heroMovie && (
        <section
          aria-label="Featured Cinema"
          className="relative min-h-[82vh] sm:min-h-[86vh] flex items-end overflow-hidden"
        >
          <AnimatePresence>
            <motion.div
              key={heroMovie._id}
              initial={{ opacity: 0, scale: prefersReducedMotion() ? 1 : 1.04 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 1.1, ease: [0.22, 1, 0.36, 1] }}
              className="absolute inset-0"
            >
              <img
                src={heroMovie.backdrop || heroMovie.poster}
                onError={(e) => {
                  if (heroMovie.fallbackPoster) e.currentTarget.src = heroMovie.fallbackPoster;
                }}
                alt={heroMovie.title}
                className="w-full h-full object-cover opacity-80"
                style={{
                  maskImage: 'linear-gradient(to bottom, black 55%, transparent 100%)',
                  WebkitMaskImage: 'linear-gradient(to bottom, black 55%, transparent 100%)',
                }}
              />
              {/* Subtle Ambient Cinema Lighting */}
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_72%_32%,rgba(229,9,20,0.22),transparent_55%)]" />
              <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_25%_75%,rgba(232,184,75,0.12),transparent_50%)]" />
              <div className="absolute inset-0 cine-hero-vignette" />
            </motion.div>
          </AnimatePresence>

          <div className="relative z-10 w-full max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 pb-14 sm:pb-20 pt-28">
            <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-10">
              <motion.div
                key={`hero-copy-${heroMovie._id}`}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.55 }}
                className="max-w-2xl space-y-5"
              >
                <div className="flex flex-wrap items-center gap-3 text-xs tracking-[0.18em] uppercase text-[#E8B84B]">
                  <span>Now in {city}</span>
                  <span className="w-1 h-1 rounded-full bg-white/30" />
                  <span>{(heroMovie.languages || []).slice(0, 3).join(' • ')}</span>
                  <span className="w-1 h-1 rounded-full bg-white/30" />
                  <span>{(heroMovie.genres || []).slice(0, 2).join(' / ')}</span>
                </div>

                <h1 className="font-display text-4xl sm:text-6xl lg:text-[64px] font-bold text-white leading-[1.04] tracking-tight">
                  {heroMovie.title}
                </h1>

                <p className="text-sm sm:text-base text-white/75 leading-relaxed line-clamp-2 max-w-xl">
                  {heroMovie.description}
                </p>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#9CA3AF]">
                  <span className="px-2 py-0.5 rounded bg-white/10 text-white font-semibold">
                    {heroMovie.certification}
                  </span>
                  {heroMovie.releaseDate && (
                    <span className="inline-flex items-center gap-1.5">
                      <Calendar className="w-3.5 h-3.5 text-[#E8B84B]" />
                      {new Date(heroMovie.releaseDate).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                  )}
                  <span>{heroMovie.duration} mins</span>
                  {(heroMovie.formats || []).length > 0 && (
                    <span className="text-white/80">{heroMovie.formats.join(' • ')}</span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-3.5 pt-2">
                  <Link
                    to={`/shows/${heroMovie._id}`}
                    className="inline-flex items-center gap-2 px-7 py-3.5 rounded-full bg-[#E50914] hover:bg-[#C70812] text-white text-sm font-semibold shadow-cine-glow transition active:scale-[0.98]"
                  >
                    <Ticket className="w-4 h-4" />
                    Book Tickets
                  </Link>
                  <button
                    type="button"
                    onClick={() => setTrailerMovie(heroMovie)}
                    className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full glass-panel hover:bg-white/[0.12] text-white text-sm font-medium transition active:scale-[0.98]"
                  >
                    <Play className="w-4 h-4 text-[#E8B84B] fill-[#E8B84B]" />
                    Watch Trailer
                  </button>
                </div>
              </motion.div>

              {/* Minimal Slide Selector */}
              {featuredMovies.length > 1 && (
                <div className="flex items-center gap-4">
                  <div className="flex items-center gap-2">
                    {featuredMovies.map((m, idx) => (
                      <button
                        key={m._id}
                        type="button"
                        onClick={() => setHeroIndex(idx)}
                        aria-label={`Feature ${m.title}`}
                        className={`h-1 rounded-full transition-all duration-300 ${
                          idx === heroIndex
                            ? 'w-10 bg-[#E50914]'
                            : 'w-4 bg-white/25 hover:bg-white/50'
                        }`}
                      />
                    ))}
                  </div>
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setHeroIndex((i) => (i - 1 + featuredMovies.length) % featuredMovies.length)
                      }
                      aria-label="Previous slide"
                      className="w-9 h-9 rounded-full glass-panel flex items-center justify-center text-white/80 hover:text-white transition"
                    >
                      <ChevronLeft className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setHeroIndex((i) => (i + 1) % featuredMovies.length)}
                      aria-label="Next slide"
                      className="w-9 h-9 rounded-full glass-panel flex items-center justify-center text-white/80 hover:text-white transition"
                    >
                      <ChevronRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </section>
      )}

      {/* ================================================================
          NOW SHOWING — HORIZONTAL POSTER RAIL WITH 3D TILT
         ================================================================ */}
      <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 pt-14 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#E8B84B]">
              In Theatres • {city}
            </p>
            <h2 className="font-display text-2xl sm:text-4xl font-bold text-white mt-1">
              Now Showing
            </h2>
          </div>

          <div className="flex items-center gap-3 overflow-x-auto no-scrollbar pb-1">
            {LANGUAGE_TABS.map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => setActiveLanguage(lang)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition ${
                  activeLanguage === lang
                    ? 'bg-white text-[#07070A] font-semibold'
                    : 'text-[#9CA3AF] hover:text-white bg-white/[0.04]'
                }`}
              >
                {lang}
              </button>
            ))}

            <div className="hidden md:flex items-center gap-1.5 pl-2 border-l border-white/10">
              <button
                type="button"
                onClick={() => scrollRail(-1)}
                aria-label="Scroll movies left"
                className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-white/[0.12] flex items-center justify-center text-white/80 transition"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => scrollRail(1)}
                aria-label="Scroll movies right"
                className="w-8 h-8 rounded-full bg-white/[0.05] hover:bg-white/[0.12] flex items-center justify-center text-white/80 transition"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {languageMovies.length === 0 ? (
          <div className="py-12 text-center text-sm text-[#9CA3AF]">
            No titles found for {activeLanguage}.{' '}
            <button
              type="button"
              onClick={() => setActiveLanguage('All')}
              className="text-[#E8B84B] underline ml-1"
            >
              Show all languages
            </button>
          </div>
        ) : (
          <div
            ref={railRef}
            className="flex gap-5 overflow-x-auto no-scrollbar snap-x snap-mandatory pb-4 pt-2"
          >
            {languageMovies.map((movie) => (
              <MovieCard key={movie._id} movie={movie} compactRail />
            ))}
          </div>
        )}

        <div className="flex justify-end">
          <Link
            to="/movies"
            className="inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#E8B84B] hover:text-white transition"
          >
            Explore Full Catalogue ({movies.length}) <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </section>

      {/* ================================================================
          SIGNATURE EXPERIENCE EDITORIAL STRIP
         ================================================================ */}
      <motion.section
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.25 }}
        transition={{ duration: 0.5 }}
        className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-20"
      >
        <div className="relative rounded-3xl overflow-hidden bg-[#0b0d14]/65 backdrop-blur-xl border border-white/[0.08] px-6 py-10 sm:px-12 sm:py-14">
          <div className="pointer-events-none absolute -top-24 -right-24 w-96 h-96 rounded-full bg-[#E50914]/15 blur-3xl" />
          <div className="pointer-events-none absolute -bottom-24 -left-24 w-80 h-80 rounded-full bg-[#E8B84B]/10 blur-3xl" />

          <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
            <div className="lg:col-span-6 space-y-4">
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#E8B84B]">
                Precision Seat & Lounge Tech
              </p>
              <h2 className="font-display text-3xl sm:text-4xl font-bold text-white leading-tight">
                Choose the exact sightline, then order in our 3D concession lounge.
              </h2>
              <p className="text-sm text-[#9CA3AF] leading-relaxed max-w-lg">
                Preview screen fill, couple seating pairs, and acoustic positioning in Three.js while
                watching the film’s trailer—then step into our animated 3D snack counter before checkout.
              </p>
              <div className="pt-2 flex flex-wrap gap-3">
                <Link
                  to={nowShowing[0] ? `/shows/${nowShowing[0]._id}` : '/movies'}
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-[#E50914] hover:bg-[#C70812] text-white text-xs font-semibold transition"
                >
                  Experience Seat Finder <ArrowRight className="w-3.5 h-3.5" />
                </Link>
                <Link
                  to="/cinemas"
                  className="inline-flex items-center gap-2 px-6 py-3 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-white text-xs font-medium transition"
                >
                  Browse {city} Venues
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 grid grid-cols-1 sm:grid-cols-2 gap-6">
              <div className="space-y-2.5 border-l border-[#E50914]/50 pl-5">
                <Armchair className="w-5 h-5 text-[#E50914]" />
                <h3 className="font-semibold text-white text-sm">3D Auditorium & Perfect Two</h3>
                <p className="text-xs text-[#9CA3AF] leading-relaxed">
                  Compare two seats side-by-side in 3D with screen-fill angles, couple compatibility,
                  and acoustic zone ratings.
                </p>
              </div>
              <div className="space-y-2.5 border-l border-[#E8B84B]/50 pl-5">
                <Popcorn className="w-5 h-5 text-[#E8B84B]" />
                <h3 className="font-semibold text-white text-sm">Animated 3D Food Counter</h3>
                <p className="text-xs text-[#9CA3AF] leading-relaxed">
                  Watch your companion walk up to the counter as popcorn pops, drinks pour over ice,
                  and pizzas bake live in 3D.
                </p>
              </div>
            </div>
          </div>
        </div>
      </motion.section>

      {/* ================================================================
          COMING SOON — DISTINCT WIDESCREEN EDITORIAL TREATMENT
         ================================================================ */}
      {comingSoon.length > 0 && (
        <section className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 pb-8 space-y-6">
          <div className="flex items-end justify-between gap-4">
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#9CA3AF]">
                On the Horizon
              </p>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                Coming Soon
              </h2>
            </div>
            <Link
              to="/movies?status=coming_soon"
              className="text-xs font-semibold text-[#E8B84B] hover:text-white transition"
            >
              View Upcoming →
            </Link>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {comingSoon.map((movie) => {
              const countdown = getVerifiedCountdown(movie);
              return (
                <article
                  key={`soon-${movie._id}`}
                  className="group relative rounded-2xl overflow-hidden bg-[#0E1016] aspect-[16/9] flex items-end shadow-cine-card"
                >
                  <img
                    src={movie.backdrop || movie.poster}
                    onError={(e) => {
                      if (movie.fallbackPoster) e.currentTarget.src = movie.fallbackPoster;
                    }}
                    alt={movie.title}
                    className="absolute inset-0 w-full h-full object-cover transition-transform duration-700 group-hover:scale-105 opacity-75"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#07070A] via-[#07070A]/65 to-transparent" />

                  <div className="relative z-10 w-full p-6 flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                    <div className="space-y-1.5 max-w-md">
                      {countdown ? (
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E8B84B]/20 text-[#E8B84B] text-[11px] font-semibold">
                          Releases in {countdown}
                        </span>
                      ) : (
                        <span className="inline-block text-[11px] uppercase tracking-wider text-white/60">
                          Upcoming Release
                        </span>
                      )}
                      <h3 className="font-display text-2xl font-bold text-white">{movie.title}</h3>
                      <p className="text-xs text-[#9CA3AF]">
                        {(movie.languages || []).join(' • ')} • {(movie.genres || []).join(' / ')}
                      </p>
                    </div>

                    <div className="flex items-center gap-2.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => setTrailerMovie(movie)}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full glass-panel hover:bg-white/15 text-xs font-semibold text-white transition"
                      >
                        <Play className="w-3.5 h-3.5 text-[#E8B84B] fill-[#E8B84B]" />
                        Trailer
                      </button>
                      <Link
                        to={`/movies/${movie._id}`}
                        className="px-4 py-2 rounded-full bg-white text-[#07070A] text-xs font-semibold hover:bg-white/90 transition"
                      >
                        Details
                      </Link>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}

      <TrailerModal
        isOpen={Boolean(trailerMovie)}
        onClose={() => setTrailerMovie(null)}
        movie={trailerMovie}
      />
    </div>
  );
}

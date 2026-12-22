import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Star, Heart, Ticket, ArrowUpRight } from 'lucide-react';
import { motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useApp } from '../../context/AppContext';
import { prefersReducedMotion } from '../../utils/webgl';

/**
 * Premium Cinema Poster Card with 3D perspective tilt on hover
 * and sleek hover-reveal Book Now / View Details actions.
 */
export default function MovieCard({ movie, compactRail = false }) {
  const { isAuthenticated, isFavorite, toggleFavorite } = useAuth();
  const { addToast } = useApp();
  const [tilt, setTilt] = useState({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const fav = isFavorite(movie._id);
  const isComingSoon = movie.status === 'coming_soon';
  const showVerifiedRating = Boolean(movie.provenance?.verified && movie.rating > 0);

  const handleMouseMove = (e) => {
    if (prefersReducedMotion()) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width;
    const py = (e.clientY - rect.top) / rect.height;
    setTilt({
      rx: (0.5 - py) * 9,
      ry: (px - 0.5) * 11,
      gx: px * 100,
      gy: py * 100,
    });
  };

  const resetTilt = () => setTilt({ rx: 0, ry: 0, gx: 50, gy: 50 });

  const handleFav = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!isAuthenticated) {
      addToast('Sign in to save movies to your favorites', 'info');
      return;
    }
    try {
      const res = await toggleFavorite(movie._id);
      addToast(res.isFavorite ? `Added "${movie.title}" to favorites` : 'Removed from favorites', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  return (
    <motion.article
      onMouseMove={handleMouseMove}
      onMouseLeave={resetTilt}
      style={{
        transform: `perspective(900px) rotateX(${tilt.rx}deg) rotateY(${tilt.ry}deg)`,
        transition: 'transform 220ms cubic-bezier(0.22, 1, 0.36, 1)',
      }}
      className={`group relative flex flex-col shrink-0 ${
        compactRail ? 'w-[210px] sm:w-[235px] snap-start' : 'w-full'
      }`}
    >
      {/* Poster Frame */}
      <div className="relative aspect-[2/3] rounded-xl overflow-hidden bg-[#0E1016] shadow-cine-card">
        <Link to={`/movies/${movie._id}`} className="block w-full h-full">
          <img
            src={movie.poster}
            onError={(e) => {
              if (movie.fallbackPoster && !e.currentTarget.src.endsWith(movie.fallbackPoster)) {
                e.currentTarget.src = movie.fallbackPoster;
              }
            }}
            alt={`${movie.title} poster`}
            loading="lazy"
            className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
          />
        </Link>

        {/* Subtle Specular Spotlight */}
        <div
          className="pointer-events-none absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-300"
          style={{
            background: `radial-gradient(circle at ${tilt.gx}% ${tilt.gy}%, rgba(255,255,255,0.12), transparent 55%)`,
          }}
        />

        {/* Atmospheric Gradient */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-[#07070A] via-[#07070A]/25 to-black/20 opacity-85 group-hover:opacity-95 transition-opacity" />

        {/* Minimal Top Row */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <span className="px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-[10px] font-semibold tracking-wider text-white/90">
            {movie.certification}
          </span>
          <button
            type="button"
            onClick={handleFav}
            aria-label={fav ? `Remove ${movie.title} from favorites` : `Add ${movie.title} to favorites`}
            className={`w-8 h-8 rounded-full backdrop-blur-md flex items-center justify-center transition ${
              fav
                ? 'bg-[#E50914] text-white'
                : 'bg-black/55 text-white/75 hover:text-white hover:bg-black/80'
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${fav ? 'fill-current' : ''}`} />
          </button>
        </div>

        {/* Verified Rating Pill (shown ONLY when verified) */}
        {showVerifiedRating && (
          <div className="absolute top-3 left-14">
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-black/70 backdrop-blur-md text-[11px] font-semibold text-[#E8B84B]">
              <Star className="w-3 h-3 fill-[#E8B84B]" />
              {Number(movie.rating).toFixed(1)}
            </span>
          </div>
        )}

        {/* Hover Reveal Actions */}
        <div className="absolute inset-x-3 bottom-3 flex flex-col gap-2 translate-y-2 opacity-95 sm:opacity-0 sm:group-hover:opacity-100 sm:group-hover:translate-y-0 sm:group-focus-within:opacity-100 sm:group-focus-within:translate-y-0 transition-all duration-300">
          {!isComingSoon && (
            <Link
              to={`/shows/${movie._id}`}
              className="w-full py-2.5 rounded-lg bg-[#E50914] hover:bg-[#C70812] text-white text-xs font-semibold tracking-wide inline-flex items-center justify-center gap-1.5 shadow-cine-glow transition"
            >
              <Ticket className="w-3.5 h-3.5" />
              Book Now
            </Link>
          )}
          <Link
            to={`/movies/${movie._id}`}
            className="w-full py-2 rounded-lg bg-white/12 hover:bg-white/20 backdrop-blur-md text-white text-xs font-medium inline-flex items-center justify-center gap-1 transition"
          >
            View Details
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Minimal Metadata Below Poster */}
      <div className="pt-3 px-0.5 space-y-1">
        <Link to={`/movies/${movie._id}`}>
          <h3 className="font-display text-base font-semibold text-white line-clamp-1 group-hover:text-[#E8B84B] transition-colors">
            {movie.title}
          </h3>
        </Link>
        <p className="text-xs text-[#9CA3AF] line-clamp-1">
          {(movie.languages || []).slice(0, 2).join(', ')}
          {movie.genres?.length ? ` • ${movie.genres.slice(0, 2).join(' / ')}` : ''}
        </p>
      </div>
    </motion.article>
  );
}

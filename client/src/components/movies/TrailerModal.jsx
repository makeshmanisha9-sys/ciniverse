import { useEffect, useState } from 'react';
import { X, Film, ExternalLink } from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';

export default function TrailerModal({ isOpen, onClose, movie }) {
  const [showEmbed, setShowEmbed] = useState(true);

  useEffect(() => {
    setShowEmbed(true);
  }, [movie?._id]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen, onClose]);

  return (
    <AnimatePresence>
      {isOpen && movie && (
        <motion.div
          role="dialog"
          aria-modal="true"
          aria-label={`${movie.title} trailer`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={onClose}
          className="fixed inset-0 z-50 bg-black/88 backdrop-blur-lg flex items-center justify-center p-4"
        >
          <motion.div
            initial={{ scale: 0.95, opacity: 0, y: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0 }}
            exit={{ scale: 0.95, opacity: 0, y: 12 }}
            transition={{ duration: 0.25 }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-4xl rounded-2xl glass-panel overflow-hidden shadow-cine-card"
          >
            <div className="flex items-center justify-between px-5 py-3.5 border-b border-white/10">
              <div className="flex items-center gap-2.5 min-w-0">
                <Film className="w-4 h-4 text-[#E50914] shrink-0" />
                <h2 className="font-display text-lg text-white truncate">
                  {movie.title} — Official Trailer
                </h2>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {movie.trailer && (
                  <button
                    type="button"
                    onClick={() => setShowEmbed((v) => !v)}
                    className="px-3 py-1 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-xs text-[#E8B84B] transition"
                  >
                    {showEmbed ? 'Overview Card' : 'Load Video'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close trailer"
                  className="p-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.15] text-[#9CA3AF] hover:text-white transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="aspect-video bg-[#07070A] relative overflow-hidden">
              {movie.trailer && showEmbed ? (
                <>
                  <img
                    src={movie.backdrop || movie.poster}
                    onError={(e) => {
                      if (movie.fallbackPoster) e.currentTarget.src = movie.fallbackPoster;
                    }}
                    alt=""
                    className="absolute inset-0 w-full h-full object-cover opacity-30"
                  />
                  <iframe
                    title={`${movie.title} trailer`}
                    src={`${movie.trailer}${movie.trailer.includes('?') ? '&' : '?'}autoplay=0`}
                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                    allowFullScreen
                    className="relative z-10 w-full h-full border-0"
                  />
                </>
              ) : (
                <div className="relative w-full h-full flex flex-col items-center justify-center text-center p-8">
                  <img
                    src={movie.backdrop || movie.poster}
                    onError={(e) => {
                      if (movie.fallbackPoster) e.currentTarget.src = movie.fallbackPoster;
                    }}
                    alt={movie.title}
                    className="absolute inset-0 w-full h-full object-cover opacity-35"
                  />
                  <div className="relative z-10 max-w-xl space-y-3 glass-panel p-6 rounded-2xl">
                    <span className="text-[11px] uppercase tracking-[0.24em] text-[#E8B84B]">
                      {movie.trailer ? 'Film Preview' : 'Trailer Unavailable'}
                    </span>
                    <h3 className="font-display text-2xl text-white">{movie.title}</h3>
                    <p className="text-sm text-[#9CA3AF]">
                      {movie.trailer
                        ? movie.description
                        : 'No verified official trailer embed is currently available for this title.'}
                    </p>
                    {movie.trailer && (
                      <a
                        href={movie.trailer.replace('/embed/', '/watch?v=')}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-[#E8B84B] hover:underline pt-1"
                      >
                        Watch on YouTube <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

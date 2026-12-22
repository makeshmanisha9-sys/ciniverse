import { useEffect, useRef, useState } from 'react';
import {
  Play,
  Pause,
  Volume2,
  VolumeX,
  RotateCcw,
  Maximize2,
  Minimize2,
  Film,
  PictureInPicture2,
} from 'lucide-react';

/**
 * LiveTrailerPlayer
 * - Plays the exact movie's verified official trailer embed inside seat selection.
 * - Starts muted when browser autoplay requires it, with one-click Unmute, Play/Pause, Replay & Fullscreen.
 * - Preserves seat state across pause/resize/fullscreen.
 * - Shows movie poster with "Trailer unavailable" when no verified trailer URL exists.
 */
export default function LiveTrailerPlayer({ movie, compactFloating = false, onToggleFloating }) {
  const containerRef = useRef(null);
  const iframeRef = useRef(null);

  const [isPlaying, setIsPlaying] = useState(true);
  const [isMuted, setIsMuted] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const sendYTCommand = (func, args = []) => {
    const win = iframeRef.current?.contentWindow;
    if (!win) return;
    try {
      win.postMessage(
        JSON.stringify({ event: 'command', func, args }),
        '*'
      );
    } catch {
      // Ignore cross-origin postMessage fallback
    }
  };

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleTogglePlay = () => {
    if (isPlaying) {
      sendYTCommand('pauseVideo');
      setIsPlaying(false);
    } else {
      sendYTCommand('playVideo');
      setIsPlaying(true);
    }
  };

  const handleToggleMute = () => {
    if (isMuted) {
      sendYTCommand('unMute');
      sendYTCommand('playVideo');
      setIsMuted(false);
    } else {
      sendYTCommand('mute');
      setIsMuted(true);
    }
  };

  const handleReplay = () => {
    sendYTCommand('seekTo', [0, true]);
    sendYTCommand('playVideo');
    setIsPlaying(true);
  };

  const handleFullscreen = async () => {
    try {
      if (!document.fullscreenElement && containerRef.current?.requestFullscreen) {
        await containerRef.current.requestFullscreen();
      } else if (document.fullscreenElement && document.exitFullscreen) {
        await document.exitFullscreen();
      }
    } catch {
      // Ignore fullscreen denial
    }
  };

  const hasTrailer = Boolean(movie?.trailer && movie.trailer.trim());
  const embedSrc = hasTrailer
    ? `${movie.trailer}${movie.trailer.includes('?') ? '&' : '?'}enablejsapi=1&autoplay=1&mute=1&rel=0&modestbranding=1&playsinline=1`
    : '';

  const fallbackPoster = movie?.fallbackPoster || '/images/posters/vettaiyan.svg';

  return (
    <div
      ref={containerRef}
      className={`rounded-2xl bg-[#08090D] border border-white/15 overflow-hidden shadow-cine-card ${
        compactFloating
          ? 'fixed bottom-20 right-3 z-40 w-64 shadow-2xl border-[#F5B942]/60 lg:static lg:w-full'
          : 'w-full'
      }`}
    >
      {/* Top Status Strip */}
      <div className="px-3.5 py-2 bg-[#11131A] border-b border-white/10 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[#D71935] animate-pulse shrink-0" />
          <span className="text-[11px] font-semibold text-white truncate">
            {hasTrailer ? `Live Trailer • ${movie?.title}` : movie?.title}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          {movie?.trailerVerified && (
            <span className="px-1.5 py-0.5 rounded bg-[#29C77A]/15 text-[#29C77A] text-[10px] font-semibold">
              Official
            </span>
          )}
          {onToggleFloating && (
            <button
              type="button"
              onClick={onToggleFloating}
              aria-label={compactFloating ? 'Dock trailer player' : 'Float trailer player'}
              className="lg:hidden p-1 rounded bg-white/5 text-[#F5B942]"
              title={compactFloating ? 'Dock player' : 'Floating mini-player'}
            >
              <PictureInPicture2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* Video / Poster Stage */}
      <div className="relative aspect-video bg-[#08090D]">
        {hasTrailer ? (
          <>
            <img
              src={movie?.backdrop || movie?.poster || fallbackPoster}
              onError={(e) => {
                e.currentTarget.src = fallbackPoster;
              }}
              alt=""
              className="absolute inset-0 w-full h-full object-cover opacity-30"
            />
            <iframe
              ref={iframeRef}
              title={`${movie?.title || 'Movie'} official trailer`}
              src={embedSrc}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="relative z-10 w-full h-full border-0"
            />
            {isMuted && (
              <button
                type="button"
                onClick={handleToggleMute}
                className="absolute top-3 right-3 z-20 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#08090D]/85 hover:bg-[#D71935] border border-[#F5B942]/60 text-xs font-semibold text-white backdrop-blur-md transition"
              >
                <VolumeX className="w-3.5 h-3.5 text-[#F5B942]" />
                Tap to Unmute
              </button>
            )}
          </>
        ) : (
          <div className="relative w-full h-full flex items-center justify-center p-4">
            <img
              src={movie?.poster || fallbackPoster}
              onError={(e) => {
                e.currentTarget.src = fallbackPoster;
              }}
              alt={movie?.title || 'Movie poster'}
              className="absolute inset-0 w-full h-full object-cover opacity-40"
            />
            <div className="relative z-10 text-center bg-[#08090D]/85 border border-white/15 rounded-xl px-4 py-3 backdrop-blur-md max-w-xs">
              <Film className="w-5 h-5 text-[#F5B942] mx-auto mb-1" />
              <p className="text-xs font-semibold text-white">Trailer unavailable</p>
              <p className="text-[11px] text-[#A5A8B2] mt-0.5">
                No verified official trailer link is currently configured for this title.
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Controls Bar */}
      {hasTrailer && (
        <div className="px-3 py-2 bg-[#11131A] border-t border-white/10 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={handleTogglePlay}
              aria-label={isPlaying ? 'Pause trailer' : 'Resume trailer'}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#181B24] hover:bg-white/10 border border-white/10 text-xs text-white transition"
            >
              {isPlaying ? <Pause className="w-3.5 h-3.5 text-[#F5B942]" /> : <Play className="w-3.5 h-3.5 text-[#29C77A]" />}
              <span>{isPlaying ? 'Pause' : 'Play'}</span>
            </button>
            <button
              type="button"
              onClick={handleToggleMute}
              aria-label={isMuted ? 'Unmute trailer' : 'Mute trailer'}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#181B24] hover:bg-white/10 border border-white/10 text-xs text-white transition"
            >
              {isMuted ? <VolumeX className="w-3.5 h-3.5 text-[#EF4444]" /> : <Volume2 className="w-3.5 h-3.5 text-[#29C77A]" />}
              <span>{isMuted ? 'Unmute' : 'Mute'}</span>
            </button>
            <button
              type="button"
              onClick={handleReplay}
              aria-label="Replay trailer"
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#181B24] hover:bg-white/10 border border-white/10 text-xs text-[#A5A8B2] hover:text-white transition"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Replay</span>
            </button>
          </div>

          <button
            type="button"
            onClick={handleFullscreen}
            aria-label={isFullscreen ? 'Exit fullscreen' : 'Fullscreen trailer'}
            className="p-1.5 rounded-lg bg-[#181B24] hover:bg-white/10 border border-white/10 text-[#A5A8B2] hover:text-white transition"
          >
            {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Navigation, ExternalLink } from 'lucide-react';

/**
 * Renders Google Maps embed when VITE_GOOGLE_MAPS_API_KEY is configured,
 * and falls back cleanly to an interactive Chennai coordinate map with clickable venue pins.
 */
export default function CinemaMap({ cinemas = [], selectedCinemaId, onSelectCinema }) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY;
  const [hoveredId, setHoveredId] = useState(null);

  const activeCinema =
    cinemas.find((c) => c._id === (selectedCinemaId || hoveredId)) || cinemas[0];

  if (apiKey && activeCinema?.coordinates) {
    const { lat, lng } = activeCinema.coordinates;
    const src = `https://www.google.com/maps/embed/v1/place?key=${encodeURIComponent(
      apiKey
    )}&q=${lat},${lng}&zoom=13`;
    return (
      <div className="rounded-3xl overflow-hidden border border-white/10 bg-[#0E1016]">
        <iframe
          title={`${activeCinema.name} Map`}
          src={src}
          className="w-full h-80 border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
        />
      </div>
    );
  }

  // Normalize Chennai lat/lng bounds for interactive fallback radar map
  const lats = cinemas.map((c) => c.coordinates?.lat || 13.04);
  const lngs = cinemas.map((c) => c.coordinates?.lng || 80.23);
  const minLat = Math.min(...lats, 12.83) - 0.02;
  const maxLat = Math.max(...lats, 13.09) + 0.02;
  const minLng = Math.min(...lngs, 80.19) - 0.02;
  const maxLng = Math.max(...lngs, 80.29) + 0.02;

  const project = (lat, lng) => {
    const x = ((lng - minLng) / Math.max(0.01, maxLng - minLng)) * 80 + 10;
    const y = 90 - ((lat - minLat) / Math.max(0.01, maxLat - minLat)) * 78;
    return { x: `${x}%`, y: `${y}%` };
  };

  return (
    <div className="rounded-3xl bg-[#0E1016] border border-white/10 overflow-hidden shadow-cine-card">
      <div className="px-6 py-4 border-b border-white/10 flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Navigation className="w-4 h-4 text-[#E8B84B]" />
          <h3 className="text-sm font-semibold text-white">Chennai Venue Locator</h3>
        </div>
        <span className="text-[11px] text-[#9CA3AF]">
          Interactive coordinate radar (Google Maps API key optional)
        </span>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12">
        {/* Stylized Interactive Coordinate Plot */}
        <div className="lg:col-span-8 relative h-72 sm:h-80 bg-[#07070A] overflow-hidden">
          {/* Subtle grid lines */}
          <div
            className="absolute inset-0 opacity-20"
            style={{
              backgroundImage:
                'linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to bottom, rgba(255,255,255,0.08) 1px, transparent 1px)',
              backgroundSize: '40px 40px',
            }}
          />
          {/* Bay of Bengal coastline hint */}
          <div className="absolute right-0 top-0 bottom-0 w-1/5 bg-gradient-to-l from-[#102A43]/40 to-transparent pointer-events-none" />
          <span className="absolute right-3 bottom-3 text-[10px] tracking-[0.2em] uppercase text-sky-400/50">
            Marina Coastline
          </span>

          {cinemas.map((cinema, idx) => {
            const rawLat = cinema.coordinates?.lat || 13.05;
            const rawLng = cinema.coordinates?.lng || 80.25;
            // Slight visual jitter for closely co-located Royapettah venues so labels stay distinct
            const offsetLat = cinema.name.includes('Heritage') ? rawLat - 0.012 : rawLat;
            const offsetLng = cinema.name.includes('Heritage') ? rawLng - 0.015 : rawLng;
            const pos = project(offsetLat, offsetLng);
            const isSelected = activeCinema?._id === cinema._id;
            return (
              <button
                key={cinema._id}
                type="button"
                onClick={() => onSelectCinema?.(cinema._id)}
                onMouseEnter={() => setHoveredId(cinema._id)}
                style={{ left: pos.x, top: pos.y }}
                aria-label={`Select ${cinema.name}`}
                className={`absolute -translate-x-1/2 -translate-y-1/2 group flex flex-col items-center transition-transform ${
                  isSelected ? 'scale-110 z-20' : 'hover:scale-105 z-10'
                }`}
              >
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold mb-1 whitespace-nowrap border ${
                    isSelected
                      ? 'bg-[#E50914] text-white border-[#E8B84B]'
                      : 'bg-[#141720]/90 text-[#9CA3AF] border-white/15 group-hover:text-white'
                  }`}
                >
                  {cinema.area}
                </span>
                <span
                  className={`w-4 h-4 rounded-full border-2 shadow-lg ${
                    isSelected
                      ? 'bg-[#E8B84B] border-white'
                      : 'bg-[#E50914] border-[#07070A]'
                  }`}
                />
              </button>
            );
          })}
        </div>

        {/* Selected Venue Card */}
        <div className="lg:col-span-4 p-6 bg-[#141720] flex flex-col justify-between gap-4 border-t lg:border-t-0 lg:border-l border-white/10">
          {activeCinema ? (
            <>
              <div className="space-y-2">
                <span className="inline-flex items-center gap-1 text-xs text-[#E8B84B] font-semibold">
                  <MapPin className="w-3.5 h-3.5" /> {activeCinema.area}, {activeCinema.city}
                </span>
                <h4 className="font-display text-lg font-bold text-white">{activeCinema.name}</h4>
                <p className="text-xs text-[#9CA3AF] leading-relaxed">{activeCinema.address}</p>
                <p className="text-[11px] text-[#9CA3AF] font-mono">
                  {activeCinema.coordinates?.lat.toFixed(4)}° N, {activeCinema.coordinates?.lng.toFixed(4)}° E
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <Link
                  to={`/cinemas/${activeCinema._id}`}
                  className="w-full text-center py-2.5 rounded-full bg-[#E50914] hover:bg-[#B80710] text-white text-xs font-semibold transition"
                >
                  View Showtimes & Screens
                </Link>
                <a
                  href={`https://www.google.com/maps/search/?api=1&query=${activeCinema.coordinates?.lat},${activeCinema.coordinates?.lng}`}
                  target="_blank"
                  rel="noreferrer"
                  className="w-full text-center py-2.5 rounded-full bg-[#07070A] border border-white/10 text-xs text-[#9CA3AF] hover:text-white inline-flex items-center justify-center gap-1.5 transition"
                >
                  Open in Maps <ExternalLink className="w-3 h-3" />
                </a>
              </div>
            </>
          ) : (
            <p className="text-sm text-[#9CA3AF]">Select a pin to view cinema details.</p>
          )}
        </div>
      </div>
    </div>
  );
}

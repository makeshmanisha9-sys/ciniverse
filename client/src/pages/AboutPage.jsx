import { Link } from 'react-router-dom';
import { Clapperboard, Armchair, Popcorn, ShieldCheck } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="space-y-4 pb-8 border-b border-white/10">
        <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E8B84B]">
          About CINEVERSE
        </span>
        <h1 className="font-display text-3xl sm:text-5xl font-bold text-white leading-tight">
          Beyond watching movies. Experience the cinema.
        </h1>
        <p className="text-base text-[#9CA3AF] leading-relaxed max-w-3xl">
          CINEVERSE is a luxury cinema discovery, seat-intelligence, and interactive 3D concession
          booking platform tailored around Chennai’s premier multiplex destinations.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="p-7 rounded-3xl bg-[#0E1016] border border-white/10 space-y-3">
          <Armchair className="w-7 h-7 text-[#E50914]" />
          <h2 className="font-display text-xl font-bold text-white">Sightline Intelligence</h2>
          <p className="text-sm text-[#9CA3AF] leading-relaxed">
            Estimated auditorium dimensions compute 0–100 seat quality scores and let you preview
            perspective in Three.js before booking.
          </p>
        </div>
        <div className="p-7 rounded-3xl bg-[#0E1016] border border-white/10 space-y-3">
          <Popcorn className="w-7 h-7 text-[#E8B84B]" />
          <h2 className="font-display text-xl font-bold text-white">3D Food Counter</h2>
          <p className="text-sm text-[#9CA3AF] leading-relaxed">
            Order popcorn, beverages, burgers, and stone-baked pizza inside a stylized 3D lounge
            with rigged character animations and live preparation sequences.
          </p>
        </div>
        <div className="p-7 rounded-3xl bg-[#0E1016] border border-white/10 space-y-3">
          <ShieldCheck className="w-7 h-7 text-[#29C77A]" />
          <h2 className="font-display text-xl font-bold text-white">Verified Reservations</h2>
          <p className="text-sm text-[#9CA3AF] leading-relaxed">
            Atomic seat holds, server-side price recalculation, and verified payment confirmation
            prevent double-bookings.
          </p>
        </div>
      </div>

      <div className="p-8 rounded-3xl bg-[#0E1016] border border-white/10 flex flex-col sm:flex-row items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-2xl bg-[#E50914]/15 flex items-center justify-center shrink-0">
            <Clapperboard className="w-6 h-6 text-[#E50914]" />
          </div>
          <div>
            <h3 className="font-semibold text-white">Ready for tonight’s show?</h3>
            <p className="text-sm text-[#9CA3AF]">Explore demo showtimes across Chennai multiplexes.</p>
          </div>
        </div>
        <Link
          to="/movies"
          className="px-7 py-3 rounded-full bg-[#E50914] hover:bg-[#B80710] text-white text-sm font-semibold shadow-cine-glow transition"
        >
          Browse Movies
        </Link>
      </div>
    </div>
  );
}

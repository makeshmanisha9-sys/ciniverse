import { Link } from 'react-router-dom';

export default function Footer() {
  return (
    <footer className="bg-[#05060b]/55 backdrop-blur-md border-t border-white/[0.08] mt-24 no-print">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-5 space-y-4">
            <Link to="/" className="inline-flex items-center gap-3">
              <div className="w-7 h-7 rounded-full bg-[#E50914] flex items-center justify-center">
                <span className="w-2 h-2 rounded-full border-2 border-white" />
              </div>
              <span className="font-brand text-lg font-bold tracking-[0.22em] text-white">
                CINEVERSE
              </span>
            </Link>
            <p className="text-sm text-[#9CA3AF] max-w-sm leading-relaxed">
              Beyond watching movies. Experience intelligent seat sightlines, interactive 3D
              auditorium previews, and our animated 3D concession lounge.
            </p>
            <p className="text-[11px] text-[#E8B84B]/80 tracking-wide">
              Chennai Demo Mode • Simulated Showtimes & Test Checkout
            </p>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/50 mb-4">
              Discover
            </h3>
            <ul className="space-y-2.5 text-sm text-[#9CA3AF]">
              <li><Link to="/movies" className="hover:text-white transition">Now Showing</Link></li>
              <li><Link to="/movies?status=coming_soon" className="hover:text-white transition">Coming Soon</Link></li>
              <li><Link to="/cinemas" className="hover:text-white transition">Chennai Cinemas</Link></li>
              <li><Link to="/offers" className="hover:text-white transition">Offers & Privileges</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/50 mb-4">
              Account
            </h3>
            <ul className="space-y-2.5 text-sm text-[#9CA3AF]">
              <li><Link to="/my-bookings" className="hover:text-white transition">My Bookings</Link></li>
              <li><Link to="/favorites" className="hover:text-white transition">Favorites</Link></li>
              <li><Link to="/profile" className="hover:text-white transition">Profile Settings</Link></li>
              <li><Link to="/login" className="hover:text-white transition">Sign In / Register</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2">
            <h3 className="text-[11px] font-semibold uppercase tracking-[0.22em] text-white/50 mb-4">
              Platform
            </h3>
            <ul className="space-y-2.5 text-sm text-[#9CA3AF]">
              <li><Link to="/about" className="hover:text-white transition">About</Link></li>
              <li><Link to="/help" className="hover:text-white transition">Help & FAQ</Link></li>
              <li><Link to="/contact" className="hover:text-white transition">Contact</Link></li>
              <li><Link to="/admin" className="hover:text-white transition">Admin Console</Link></li>
            </ul>
          </div>
        </div>

        <div className="mt-12 pt-6 border-t border-white/[0.06] flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-white/45">
          <p>© {new Date().getFullYear()} CINEVERSE. Demo cinema inventory & verified test payment mode.</p>
          <p>Desktop • Laptop • Tablet • Mobile</p>
        </div>
      </div>
    </footer>
  );
}

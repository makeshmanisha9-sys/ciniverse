import { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import {
  Search,
  MapPin,
  User,
  Menu,
  X,
  LogOut,
  Heart,
  ShieldCheck,
  ChevronDown,
} from 'lucide-react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../../context/AuthContext';
import { useApp, DEMO_CITIES } from '../../context/AppContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { city, setCity, addToast } = useApp();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [cityOpen, setCityOpen] = useState(false);

  const isHeroRoute = pathname === '/' || /^\/movies\/[^/]+$/.test(pathname);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setMobileOpen(false);
    setCityOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!searchOpen) return;
    const onKey = (e) => {
      if (e.key === 'Escape') setSearchOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [searchOpen]);

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const q = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    navigate(q ? `/movies?search=${encodeURIComponent(q)}` : '/movies');
  };

  const handleLogout = async () => {
    await logout();
    addToast('Signed out of CINEVERSE', 'info');
    setMobileOpen(false);
    navigate('/');
  };

  const navLinkClass = ({ isActive }) =>
    `relative text-[13px] font-medium tracking-wide transition-colors whitespace-nowrap py-1 ${
      isActive ? 'text-white' : 'text-white/65 hover:text-white'
    }`;

  const navSurfaceClass =
    scrolled || !isHeroRoute
      ? 'bg-[#07070A]/82 backdrop-blur-xl border-b border-white/[0.08] shadow-[0_12px_40px_-18px_rgba(0,0,0,0.9)]'
      : 'bg-gradient-to-b from-[#07070A]/85 via-[#07070A]/40 to-transparent border-b border-transparent';

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-40 transition-all duration-300 no-print ${navSurfaceClass}`}
      >
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 h-[72px] flex items-center justify-between gap-6">
          {/* Brand Wordmark */}
          <Link to="/" className="flex items-center gap-3 group shrink-0">
            <div className="relative w-8 h-8 rounded-full bg-[#E50914] flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
              <span className="w-2.5 h-2.5 rounded-full border-2 border-white/95" />
            </div>
            <div className="flex flex-col leading-none">
              <span className="font-brand text-[18px] font-bold tracking-[0.22em] text-white">
                CINEVERSE
              </span>
              <span className="text-[9px] tracking-[0.34em] text-[#E8B84B]/90 uppercase mt-0.5">
                Cinema • 3D Lounge
              </span>
            </div>
          </Link>

          {/* Center Minimal Nav */}
          <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-8">
            <NavLink to="/movies" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <span>Movies</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute left-0 right-0 -bottom-1 h-[2px] bg-[#E50914] rounded-full"
                    />
                  )}
                </>
              )}
            </NavLink>
            <NavLink to="/cinemas" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <span>Cinemas</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute left-0 right-0 -bottom-1 h-[2px] bg-[#E50914] rounded-full"
                    />
                  )}
                </>
              )}
            </NavLink>
            <NavLink to="/offers" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <span>Offers</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute left-0 right-0 -bottom-1 h-[2px] bg-[#E50914] rounded-full"
                    />
                  )}
                </>
              )}
            </NavLink>
            <NavLink to="/my-bookings" className={navLinkClass}>
              {({ isActive }) => (
                <>
                  <span>My Bookings</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-underline"
                      className="absolute left-0 right-0 -bottom-1 h-[2px] bg-[#E50914] rounded-full"
                    />
                  )}
                </>
              )}
            </NavLink>
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <span className="inline-flex items-center gap-1.5 text-[#E8B84B]">
                  <ShieldCheck className="w-3.5 h-3.5" />
                  Admin
                </span>
              </NavLink>
            )}
          </nav>

          {/* Right Controls */}
          <div className="flex items-center gap-2.5 sm:gap-3">
            {/* Search Overlay Trigger */}
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Open search"
              className="w-9 h-9 rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/[0.08] transition"
            >
              <Search className="w-[18px] h-[18px]" />
            </button>

            {/* City Selector */}
            <div className="relative">
              <button
                type="button"
                onClick={() => setCityOpen((v) => !v)}
                aria-expanded={cityOpen}
                aria-label="Select city"
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-white/[0.1] border border-white/10 text-xs font-medium text-white transition"
              >
                <MapPin className="w-3.5 h-3.5 text-[#E8B84B]" />
                <span>{city}</span>
                <ChevronDown className="w-3 h-3 text-white/50" />
              </button>

              <AnimatePresence>
                {cityOpen && (
                  <motion.div
                    initial={{ opacity: 0, y: 6, scale: 0.97 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 6, scale: 0.97 }}
                    transition={{ duration: 0.16 }}
                    role="menu"
                    className="absolute right-0 mt-2 w-48 rounded-2xl glass-panel shadow-cine-card py-2 z-50"
                  >
                    <div className="px-3.5 py-1 text-[10px] uppercase tracking-[0.18em] text-[#9CA3AF]">
                      Select City
                    </div>
                    {DEMO_CITIES.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          setCity(c);
                          setCityOpen(false);
                          addToast(
                            c === 'Chennai'
                              ? 'Showing Chennai demo cinemas & showtimes'
                              : `City set to ${c} (Chennai has full demo catalog)`,
                            'info'
                          );
                        }}
                        className={`w-full text-left px-3.5 py-2 text-xs flex items-center justify-between hover:bg-white/[0.06] transition ${
                          city === c ? 'text-[#E8B84B] font-semibold' : 'text-white/85'
                        }`}
                      >
                        <span>{c}</span>
                        {c === 'Chennai' && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded-full bg-[#E50914]/20 text-[#E50914]">
                            Demo
                          </span>
                        )}
                      </button>
                    ))}
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Auth / Profile */}
            {isAuthenticated ? (
              <div className="hidden sm:flex items-center gap-1.5">
                <Link
                  to="/favorites"
                  aria-label="Favorite movies"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white/70 hover:text-[#E50914] hover:bg-white/[0.07] transition"
                >
                  <Heart className="w-4 h-4" />
                </Link>
                <Link
                  to="/profile"
                  className="flex items-center gap-2 pl-2 pr-3.5 py-1.5 rounded-full bg-white/[0.07] hover:bg-white/[0.12] border border-white/10 text-xs font-medium text-white transition"
                >
                  <span className="w-6 h-6 rounded-full bg-[#E50914] flex items-center justify-center text-[11px] font-bold">
                    {user?.name?.charAt(0)?.toUpperCase() || 'U'}
                  </span>
                  <span className="max-w-[90px] truncate">{user?.name?.split(' ')[0]}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  aria-label="Log out"
                  className="w-9 h-9 rounded-full flex items-center justify-center text-white/60 hover:text-white hover:bg-white/[0.07] transition"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <Link
                to="/login"
                className="hidden sm:inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E50914] hover:bg-[#C70812] text-white text-xs font-semibold tracking-wide transition shadow-cine-glow"
              >
                <User className="w-3.5 h-3.5" />
                Sign In
              </Link>
            )}

            {/* Mobile Menu Button */}
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
              className="lg:hidden w-9 h-9 rounded-full flex items-center justify-center bg-white/[0.07] border border-white/10 text-white"
            >
              {mobileOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
            </button>
          </div>
        </div>

        {/* Mobile / Tablet Drawer */}
        <AnimatePresence>
          {mobileOpen && (
            <motion.div
              initial={{ height: 0, opacity: 0 }}
              animate={{ height: 'auto', opacity: 1 }}
              exit={{ height: 0, opacity: 0 }}
              className="lg:hidden overflow-hidden border-t border-white/10 bg-[#0B0C11]/95 backdrop-blur-xl"
            >
              <div className="px-4 py-5 space-y-4">
                <form onSubmit={handleSearchSubmit} className="flex gap-2">
                  <input
                    type="search"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search movies..."
                    className="flex-1 bg-white/[0.06] border border-white/10 rounded-full px-4 py-2 text-sm text-white placeholder-[#9CA3AF]"
                  />
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-full bg-[#E50914] text-white text-xs font-semibold"
                  >
                    Search
                  </button>
                </form>

                <div className="grid grid-cols-2 gap-2">
                  {[
                    { to: '/', label: 'Home' },
                    { to: '/movies', label: 'Movies' },
                    { to: '/cinemas', label: 'Cinemas' },
                    { to: '/offers', label: 'Offers' },
                    { to: '/my-bookings', label: 'My Bookings' },
                    { to: '/favorites', label: 'Favorites' },
                    { to: '/about', label: 'About' },
                    { to: '/help', label: 'Help Center' },
                  ].map((item) => (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setMobileOpen(false)}
                      className="px-3.5 py-2.5 rounded-xl bg-white/[0.04] text-sm text-white/90 hover:text-[#E8B84B] transition"
                    >
                      {item.label}
                    </Link>
                  ))}
                </div>

                {isAdmin && (
                  <Link
                    to="/admin"
                    onClick={() => setMobileOpen(false)}
                    className="flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-[#E8B84B]/10 border border-[#E8B84B]/30 text-[#E8B84B] text-sm font-semibold"
                  >
                    <ShieldCheck className="w-4 h-4" /> Admin Console
                  </Link>
                )}

                <div className="pt-3 border-t border-white/10 flex items-center justify-between">
                  {isAuthenticated ? (
                    <>
                      <Link
                        to="/profile"
                        onClick={() => setMobileOpen(false)}
                        className="flex items-center gap-2 text-sm text-white"
                      >
                        <User className="w-4 h-4 text-[#E8B84B]" />
                        {user?.name}
                      </Link>
                      <button
                        type="button"
                        onClick={handleLogout}
                        className="px-3 py-1.5 rounded-full bg-white/[0.06] text-xs text-[#9CA3AF]"
                      >
                        Sign Out
                      </button>
                    </>
                  ) : (
                    <div className="flex gap-2 w-full">
                      <Link
                        to="/login"
                        onClick={() => setMobileOpen(false)}
                        className="flex-1 text-center py-2.5 rounded-full bg-[#E50914] text-white text-sm font-semibold"
                      >
                        Sign In
                      </Link>
                      <Link
                        to="/register"
                        onClick={() => setMobileOpen(false)}
                        className="flex-1 text-center py-2.5 rounded-full bg-white/[0.06] border border-white/10 text-white text-sm font-semibold"
                      >
                        Register
                      </Link>
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </header>

      {/* Spotlight Search Modal */}
      <AnimatePresence>
        {searchOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setSearchOpen(false)}
            className="fixed inset-0 z-50 bg-black/80 backdrop-blur-md flex items-start justify-center pt-24 px-4"
          >
            <motion.form
              initial={{ opacity: 0, y: -16, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -12, scale: 0.98 }}
              onClick={(e) => e.stopPropagation()}
              onSubmit={handleSearchSubmit}
              className="w-full max-w-2xl rounded-2xl glass-panel p-3 flex items-center gap-3 shadow-cine-card"
            >
              <Search className="w-5 h-5 text-[#E8B84B] ml-2 shrink-0" />
              <input
                type="search"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search films, genres, directors in Chennai..."
                aria-label="Search movies"
                className="flex-1 bg-transparent py-2.5 text-base text-white placeholder-[#9CA3AF] focus:outline-none"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl bg-[#E50914] hover:bg-[#C70812] text-white text-xs font-semibold transition"
              >
                Search
              </button>
              <button
                type="button"
                onClick={() => setSearchOpen(false)}
                aria-label="Close search"
                className="p-2 text-[#9CA3AF] hover:text-white"
              >
                <X className="w-4 h-4" />
              </button>
            </motion.form>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}

import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Film,
  Building2,
  Monitor,
  CalendarClock,
  Ticket,
  Popcorn,
  Users,
  BarChart3,
  Plus,
  Trash2,
  Edit3,
  Search,
  IndianRupee,
  XCircle,
  RefreshCw,
  Volume2,
  ShieldCheck,
  Upload,
} from 'lucide-react';
import {
  adminAPI,
  moviesAPI,
  cinemasAPI,
  showsAPI,
  foodAPI,
  bookingsAPI,
  syncAPI,
} from '../../services/api';
import { useApp } from '../../context/AppContext';
import LoadingScreen from '../../components/common/LoadingScreen';
import ErrorState from '../../components/common/ErrorState';

const TABS = [
  { id: 'overview', label: 'Overview', path: '/admin', icon: LayoutDashboard },
  { id: 'sync', label: 'Movie Sync', path: '/admin/sync', icon: RefreshCw },
  { id: 'movies', label: 'Movies & Trailers', path: '/admin/movies', icon: Film },
  { id: 'audio', label: 'Audio & Scoring', path: '/admin/audio', icon: Volume2 },
  { id: 'cinemas', label: 'Cinemas', path: '/admin/cinemas', icon: Building2 },
  { id: 'screens', label: 'Screens', path: '/admin/screens', icon: Monitor },
  { id: 'shows', label: 'Shows', path: '/admin/shows', icon: CalendarClock },
  { id: 'food', label: 'Food & Orders', path: '/admin/food', icon: Popcorn },
  { id: 'bookings', label: 'Bookings', path: '/admin/bookings', icon: Ticket },
  { id: 'users', label: 'Users', path: '/admin/users', icon: Users },
  { id: 'analytics', label: 'Analytics', path: '/admin/analytics', icon: BarChart3 },
];

export default function AdminDashboardPage({ initialTab = 'overview' }) {
  const { addToast } = useApp();
  const navigate = useNavigate();

  const [tab, setTab] = useState(initialTab);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [analytics, setAnalytics] = useState(null);
  const [movies, setMovies] = useState([]);
  const [cinemas, setCinemas] = useState([]);
  const [screens, setScreens] = useState([]);
  const [shows, setShows] = useState([]);
  const [foods, setFoods] = useState([]);
  const [foodOrders, setFoodOrders] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [users, setUsers] = useState([]);
  const [bookingSearch, setBookingSearch] = useState('');
  const [syncStatus, setSyncStatus] = useState(null);
  const [syncingNow, setSyncingNow] = useState(false);
  const [csvImportText, setCsvImportText] = useState(
    'title,genres,languages,certification,duration,trailer\nSample Chennai Film,Drama|Thriller,Tamil,UA13+,140,'
  );
  const [audioProfiles, setAudioProfiles] = useState([]);
  const [audioEdits, setAudioEdits] = useState({});
  const [screenDimEdits, setScreenDimEdits] = useState({});

  // Create/Edit Forms
  const [movieForm, setMovieForm] = useState({
    editingId: '',
    title: '',
    director: '',
    description: '',
    poster: '/images/posters/vettaiyan.svg',
    backdrop: '/images/backdrops/vettaiyan.svg',
    trailer: '',
    genres: 'Action, Thriller',
    languages: 'Tamil, English',
    duration: 145,
    certification: 'U/A',
    status: 'now_showing',
  });

  const [cinemaForm, setCinemaForm] = useState({
    editingId: '',
    name: '',
    area: '',
    address: '',
    city: 'Chennai',
    facilities: 'Dolby Atmos, Parking, Food Lounge',
    formats: '2D, 3D',
    lat: 13.055,
    lng: 80.25,
  });

  const [screenForm, setScreenForm] = useState({
    cinemaId: '',
    name: 'Audi 3 • Luxe Laser',
    rows: 8,
    seatsPerRow: 12,
    formats: '2D, 3D',
  });

  const [showForm, setShowForm] = useState({
    movieId: '',
    cinemaId: '',
    screenId: '',
    date: new Date().toISOString().slice(0, 10),
    startTime: '18:30',
    format: '2D',
    language: 'Tamil',
    standardPrice: 200,
  });

  const [foodForm, setFoodForm] = useState({
    editingId: '',
    name: '',
    category: 'Popcorn',
    description: '',
    price: 220,
    stock: 100,
    image: '/images/food/popcorn-salted.svg',
    animType: 'popcorn',
  });

  useEffect(() => {
    setTab(initialTab);
  }, [initialTab]);

  const loadAllAdminData = async () => {
    setLoading(true);
    setError('');
    try {
      const [anRes, mRes, cRes, scRes, shRes, fRes, foRes, bRes, uRes, syRes, apRes] = await Promise.all([
        adminAPI.analytics(),
        moviesAPI.list({ status: 'all' }),
        cinemasAPI.list({ city: 'All' }),
        adminAPI.listScreens(),
        showsAPI.list({}),
        foodAPI.list({ includeUnavailable: 'true' }),
        adminAPI.foodOrders(),
        adminAPI.bookings(bookingSearch),
        adminAPI.users(),
        syncAPI.status(),
        adminAPI.audioProfiles(),
      ]);

      setAnalytics(anRes);
      setMovies(mRes.movies || []);
      setCinemas(cRes.cinemas || []);
      setScreens(scRes.screens || []);
      setShows(shRes.shows || []);
      setFoods(fRes.products || []);
      setFoodOrders(foRes.orders || []);
      setBookings(bRes.bookings || []);
      setUsers(uRes.users || []);
      setSyncStatus(syRes);
      setAudioProfiles(apRes.profiles || []);

      if (cRes.cinemas?.[0] && !screenForm.cinemaId) {
        setScreenForm((p) => ({ ...p, cinemaId: cRes.cinemas[0]._id }));
      }
      if (mRes.movies?.[0] && !showForm.movieId) {
        setShowForm((p) => ({
          ...p,
          movieId: mRes.movies[0]._id,
          cinemaId: cRes.cinemas?.[0]?._id || '',
          screenId: scRes.screens?.[0]?._id || '',
        }));
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAllAdminData();
  }, []);

  const handleSaveMovie = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        title: movieForm.title.trim(),
        director: movieForm.director.trim(),
        description: movieForm.description.trim(),
        poster: movieForm.poster.trim() || '/images/posters/vettaiyan.svg',
        backdrop: movieForm.backdrop.trim() || '/images/backdrops/vettaiyan.svg',
        trailer: movieForm.trailer.trim(),
        genres: movieForm.genres.split(',').map((s) => s.trim()).filter(Boolean),
        languages: movieForm.languages.split(',').map((s) => s.trim()).filter(Boolean),
        duration: Number(movieForm.duration),
        certification: movieForm.certification,
        status: movieForm.status,
        releaseDate: new Date(),
      };
      if (movieForm.editingId) {
        await adminAPI.updateMovie(movieForm.editingId, payload);
        addToast('Movie updated!', 'success');
      } else {
        await adminAPI.createMovie(payload);
        addToast('Movie added to catalogue!', 'success');
      }
      setMovieForm({
        editingId: '',
        title: '',
        director: '',
        description: '',
        poster: '/images/posters/vettaiyan.svg',
        backdrop: '/images/backdrops/vettaiyan.svg',
        trailer: '',
        genres: 'Action, Thriller',
        languages: 'Tamil, English',
        duration: 145,
        certification: 'U/A',
        status: 'now_showing',
      });
      loadAllAdminData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleDeleteMovie = async (id) => {
    if (!window.confirm('Delete this movie?')) return;
    try {
      await adminAPI.deleteMovie(id);
      addToast('Movie deleted', 'info');
      loadAllAdminData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleSaveCinema = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: cinemaForm.name.trim(),
        area: cinemaForm.area.trim(),
        address: cinemaForm.address.trim(),
        city: cinemaForm.city.trim() || 'Chennai',
        facilities: cinemaForm.facilities.split(',').map((s) => s.trim()).filter(Boolean),
        formats: cinemaForm.formats.split(',').map((s) => s.trim()).filter(Boolean),
        coordinates: { lat: Number(cinemaForm.lat), lng: Number(cinemaForm.lng) },
        image: '/images/cinemas/luxe-ea.svg',
      };
      if (cinemaForm.editingId) {
        await adminAPI.updateCinema(cinemaForm.editingId, payload);
        addToast('Cinema updated!', 'success');
      } else {
        await adminAPI.createCinema(payload);
        addToast('Cinema added!', 'success');
      }
      setCinemaForm({
        editingId: '',
        name: '',
        area: '',
        address: '',
        city: 'Chennai',
        facilities: 'Dolby Atmos, Parking, Food Lounge',
        formats: '2D, 3D',
        lat: 13.055,
        lng: 80.25,
      });
      loadAllAdminData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleCreateScreen = async (e) => {
    e.preventDefault();
    try {
      await adminAPI.createScreen({
        cinemaId: screenForm.cinemaId,
        name: screenForm.name,
        rows: Number(screenForm.rows),
        seatsPerRow: Number(screenForm.seatsPerRow),
        formats: screenForm.formats.split(',').map((s) => s.trim()).filter(Boolean),
      });
      addToast('Screen created with seat grid!', 'success');
      loadAllAdminData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleCreateShow = async (e) => {
    e.preventDefault();
    try {
      const base = Number(showForm.standardPrice) || 200;
      await adminAPI.createShow({
        movieId: showForm.movieId,
        cinemaId: showForm.cinemaId,
        screenId: showForm.screenId,
        date: showForm.date,
        startTime: showForm.startTime,
        format: showForm.format,
        language: showForm.language,
        ticketPricing: {
          standard: base,
          premium: Math.round(base * 1.35),
          recliner: Math.round(base * 1.9),
          accessible: base,
        },
      });
      addToast('Show scheduled!', 'success');
      loadAllAdminData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleSaveFood = async (e) => {
    e.preventDefault();
    try {
      const payload = {
        name: foodForm.name.trim(),
        category: foodForm.category,
        description: foodForm.description.trim(),
        price: Number(foodForm.price),
        stock: Number(foodForm.stock),
        image: foodForm.image.trim() || '/images/food/popcorn-salted.svg',
        animType: foodForm.animType,
      };
      if (foodForm.editingId) {
        await adminAPI.updateFood(foodForm.editingId, payload);
        addToast('Food item updated!', 'success');
      } else {
        await adminAPI.createFood(payload);
        addToast('Food item added!', 'success');
      }
      setFoodForm({
        editingId: '',
        name: '',
        category: 'Popcorn',
        description: '',
        price: 220,
        stock: 100,
        image: '/images/food/popcorn-salted.svg',
        animType: 'popcorn',
      });
      loadAllAdminData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleBookingSearch = async (e) => {
    e.preventDefault();
    try {
      const res = await adminAPI.bookings(bookingSearch);
      setBookings(res.bookings || []);
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleCancelBookingAdmin = async (id) => {
    if (!window.confirm('Cancel this booking and release seats?')) return;
    try {
      await bookingsAPI.cancel(id);
      addToast('Booking cancelled & seats released', 'info');
      loadAllAdminData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleTriggerSync = async (mode = 'live_sync') => {
    setSyncingNow(true);
    try {
      const res = await syncAPI.trigger(mode);
      if (res.error) {
        addToast(`Sync notice: ${res.error}`, 'info');
      } else {
        addToast(
          `Sync complete: ${res.importedCount || 0} imported, ${res.updatedCount || 0} updated`,
          'success'
        );
      }
      loadAllAdminData();
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSyncingNow(false);
    }
  };

  const handleCsvImport = async (e) => {
    e.preventDefault();
    try {
      const res = await syncAPI.importCSV(csvImportText);
      addToast(`CSV imported: ${res.importedCount || 0} new, ${res.updatedCount || 0} updated`, 'success');
      loadAllAdminData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleToggleVerifyMovie = async (movie) => {
    try {
      await adminAPI.verifyMovie(movie._id, {
        verified: !movie.provenance?.verified,
        trailerVerified: Boolean(movie.trailer),
      });
      addToast(
        `${movie.title} marked ${!movie.provenance?.verified ? 'Verified' : 'Unverified'}`,
        'success'
      );
      loadAllAdminData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const handleSaveAudioProfile = async (screenId, profile) => {
    const edits = audioEdits[screenId] || {};
    try {
      await adminAPI.upsertAudioProfile(screenId, {
        audioFormat: edits.audioFormat ?? profile?.audioFormat ?? 'Dolby Atmos',
        speakerConfiguration:
          edits.speakerConfiguration ??
          profile?.speakerConfiguration ??
          'L/C/R Screen Array + Overhead Atmos',
        surroundConfiguration:
          edits.surroundConfiguration ??
          profile?.surroundConfiguration ??
          'Side & Rear Surround Arrays',
        verified: edits.verified ?? profile?.verified ?? false,
        source: edits.source ?? profile?.source ?? 'Admin Configured Profile',
      });
      addToast('Auditorium AudioProfile saved!', 'success');
      loadAllAdminData();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingScreen label="Loading CINEVERSE Admin Console..." />;
  if (error) return <ErrorState message={error} onRetry={loadAllAdminData} />;

  const stats = analytics?.stats || {};

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-xs font-semibold uppercase tracking-[0.2em] text-[#F5B942]">
            Administration Console
          </span>
          <h1 className="font-display text-3xl font-bold text-white mt-0.5">
            CINEVERSE Control Center
          </h1>
        </div>
        <Link
          to="/"
          className="px-4 py-2 rounded-xl bg-[#181B24] border border-white/15 text-xs font-semibold text-white hover:border-[#F5B942]/50 self-start"
        >
          View Live Storefront →
        </Link>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 pb-2 border-b border-white/10">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTab(t.id);
                navigate(t.path);
              }}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold transition ${
                active
                  ? 'bg-[#D71935] text-white shadow-cine-glow'
                  : 'bg-[#181B24] text-[#A5A8B2] border border-white/10 hover:text-white'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {/* OVERVIEW & ANALYTICS */}
      {(tab === 'overview' || tab === 'analytics') && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Total Revenue', value: `₹${stats.totalRevenue || 0}`, accent: 'text-[#F5B942]' },
              { label: 'Total Bookings', value: stats.totalBookings || 0, accent: 'text-[#29C77A]' },
              { label: 'Active Movies', value: stats.activeMovies || 0, accent: 'text-white' },
              { label: 'Chennai Cinemas', value: stats.cinemaCount || 0, accent: 'text-white' },
              { label: 'Food Revenue', value: `₹${stats.foodRevenue || 0}`, accent: 'text-[#F5B942]' },
              { label: 'Food Orders', value: stats.foodOrdersCount || 0, accent: 'text-[#29C77A]' },
              { label: 'Registered Users', value: stats.totalUsers || 0, accent: 'text-white' },
              { label: 'Scheduled Shows', value: shows.length, accent: 'text-white' },
            ].map((kpi) => (
              <div key={kpi.label} className="p-5 rounded-2xl bg-[#181B24] border border-white/10">
                <p className="text-xs text-[#A5A8B2]">{kpi.label}</p>
                <p className={`text-2xl font-bold mt-1 ${kpi.accent}`}>{kpi.value}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl bg-[#181B24] border border-white/10 p-6">
            <h2 className="font-display text-xl font-bold text-white mb-4">Recent Bookings</h2>
            {(analytics?.recentBookings || []).length === 0 ? (
              <p className="text-sm text-[#A5A8B2]">No bookings recorded yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead>
                    <tr className="border-b border-white/10 text-[#A5A8B2]">
                      <th className="py-2 pr-4">Reference</th>
                      <th className="py-2 pr-4">Guest</th>
                      <th className="py-2 pr-4">Movie</th>
                      <th className="py-2 pr-4">Status</th>
                      <th className="py-2">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {analytics.recentBookings.map((b) => (
                      <tr key={b._id}>
                        <td className="py-2.5 pr-4 font-mono text-[#F5B942]">{b.bookingReference}</td>
                        <td className="py-2.5 pr-4 text-white">{b.userId?.name || 'Guest'}</td>
                        <td className="py-2.5 pr-4 text-[#A5A8B2]">{b.showId?.movieId?.title}</td>
                        <td className="py-2.5 pr-4 uppercase font-semibold text-[#29C77A]">
                          {b.bookingStatus}
                        </td>
                        <td className="py-2.5 font-bold text-white">₹{b.totalAmount}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* MOVIES CRUD */}
      {tab === 'movies' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveMovie}
            className="lg:col-span-5 p-5 rounded-2xl bg-[#181B24] border border-white/10 space-y-3"
          >
            <h2 className="font-display text-lg font-bold text-white">
              {movieForm.editingId ? 'Edit Movie' : 'Add New Movie'}
            </h2>
            <input
              type="text"
              required
              placeholder="Movie Title"
              value={movieForm.title}
              onChange={(e) => setMovieForm({ ...movieForm, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder="Director"
              value={movieForm.director}
              onChange={(e) => setMovieForm({ ...movieForm, director: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            />
            <textarea
              rows={3}
              required
              placeholder="Synopsis"
              value={movieForm.description}
              onChange={(e) => setMovieForm({ ...movieForm, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="text"
                placeholder="Genres (comma-sep)"
                value={movieForm.genres}
                onChange={(e) => setMovieForm({ ...movieForm, genres: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              />
              <input
                type="text"
                placeholder="Languages (comma-sep)"
                value={movieForm.languages}
                onChange={(e) => setMovieForm({ ...movieForm, languages: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-3 gap-2">
              <input
                type="number"
                min={30}
                value={movieForm.duration}
                onChange={(e) => setMovieForm({ ...movieForm, duration: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              />
              <select
                value={movieForm.certification}
                onChange={(e) => setMovieForm({ ...movieForm, certification: e.target.value })}
                className="px-2 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              >
                {['U', 'U/A', 'A'].map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
              <select
                value={movieForm.status}
                onChange={(e) => setMovieForm({ ...movieForm, status: e.target.value })}
                className="px-2 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              >
                <option value="now_showing">Now Showing</option>
                <option value="coming_soon">Coming Soon</option>
              </select>
            </div>
            <input
              type="text"
              placeholder="Poster URL"
              value={movieForm.poster}
              onChange={(e) => setMovieForm({ ...movieForm, poster: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Trailer Embed URL"
              value={movieForm.trailer}
              onChange={(e) => setMovieForm({ ...movieForm, trailer: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#D71935] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
            >
              <Plus className="w-4 h-4" />
              {movieForm.editingId ? 'Update Movie' : 'Add Movie'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {movies.map((m) => (
              <div
                key={m._id}
                className="p-4 rounded-2xl bg-[#181B24] border border-white/10 flex flex-wrap items-center justify-between gap-4"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <img
                    src={m.poster}
                    onError={(e) => {
                      if (m.fallbackPoster) e.currentTarget.src = m.fallbackPoster;
                    }}
                    alt={m.title}
                    className="w-12 h-16 rounded-lg object-cover shrink-0"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-white text-sm truncate">{m.title}</p>
                      <span
                        className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                          m.provenance?.verified
                            ? 'bg-[#29C77A]/20 text-[#29C77A]'
                            : 'bg-[#F5B942]/15 text-[#F5B942]'
                        }`}
                      >
                        {m.provenance?.verified ? 'Verified' : 'Snapshot/Unverified'}
                      </span>
                    </div>
                    <p className="text-xs text-[#A5A8B2]">
                      {m.certification} • {m.duration}m • {m.status} •{' '}
                      {m.trailer ? 'Trailer Set' : 'No Trailer'}
                    </p>
                    {m.provenance?.source && (
                      <p className="text-[11px] text-[#A5A8B2] truncate">
                        Source: {m.provenance.source}
                      </p>
                    )}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleToggleVerifyMovie(m)}
                    title="Toggle verified status"
                    className="px-2.5 py-1.5 rounded-lg bg-[#11131A] border border-white/10 text-[11px] font-semibold text-[#29C77A] hover:border-[#29C77A]/50"
                  >
                    <ShieldCheck className="w-3.5 h-3.5 inline mr-1" />
                    {m.provenance?.verified ? 'Unverify' : 'Verify'}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setMovieForm({
                        editingId: m._id,
                        title: m.title,
                        director: m.director,
                        description: m.description,
                        poster: m.poster,
                        backdrop: m.backdrop,
                        trailer: m.trailer || '',
                        genres: (m.genres || []).join(', '),
                        languages: (m.languages || []).join(', '),
                        duration: m.duration,
                        certification: m.certification,
                        status: m.status,
                      })
                    }
                    className="p-2 rounded-lg bg-[#11131A] text-[#F5B942]"
                  >
                    <Edit3 className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteMovie(m._id)}
                    className="p-2 rounded-lg bg-[#11131A] text-[#EF4444]"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* MOVIE SOURCE SYNC & PROVENANCE */}
      {tab === 'sync' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#181B24] border border-[#F5B942]/30 p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#F5B942]">
                Source: https://seats.movie/chennai (robots.txt respected)
              </span>
              <h2 className="font-display text-2xl font-bold text-white">
                Movie Source Synchronization
              </h2>
              <p className="text-xs text-[#A5A8B2]">
                Scheduled sync runs every {syncStatus?.intervalMinutes || 360} minutes. Failed syncs never delete existing movies.
              </p>
            </div>
            <div className="flex flex-wrap gap-2.5">
              <button
                type="button"
                disabled={syncingNow}
                onClick={() => handleTriggerSync('live_sync')}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#D71935] hover:bg-[#B8132B] disabled:opacity-50 text-white text-xs font-semibold shadow-cine-glow transition"
              >
                <RefreshCw className={`w-4 h-4 ${syncingNow ? 'animate-spin' : ''}`} />
                {syncingNow ? 'Synchronizing...' : 'Sync Now (seats.movie/chennai)'}
              </button>
              <button
                type="button"
                disabled={syncingNow}
                onClick={() => handleTriggerSync('snapshot_seed')}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#11131A] border border-white/15 text-xs font-semibold text-[#F5B942] hover:border-[#F5B942]"
              >
                Restore 22-Title Dated Snapshot
              </button>
            </div>
          </div>

          {/* Sync Status Summary Cards */}
          {syncStatus?.lastSync && (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
              <div className="p-4 rounded-xl bg-[#181B24] border border-white/10">
                <p className="text-[11px] text-[#A5A8B2]">Last Sync</p>
                <p className="text-xs font-bold text-white mt-1">
                  {new Date(syncStatus.lastSync.finishedAt).toLocaleString('en-IN')}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#181B24] border border-white/10">
                <p className="text-[11px] text-[#A5A8B2]">Status</p>
                <p className="text-sm font-bold text-[#29C77A] uppercase mt-1">
                  {syncStatus.lastSync.status}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#181B24] border border-white/10">
                <p className="text-[11px] text-[#A5A8B2]">Imported</p>
                <p className="text-lg font-bold text-white mt-0.5">
                  {syncStatus.lastSync.importedCount}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#181B24] border border-white/10">
                <p className="text-[11px] text-[#A5A8B2]">Updated</p>
                <p className="text-lg font-bold text-[#F5B942] mt-0.5">
                  {syncStatus.lastSync.updatedCount}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#181B24] border border-white/10">
                <p className="text-[11px] text-[#A5A8B2]">Failed Imports</p>
                <p className="text-lg font-bold text-[#EF4444] mt-0.5">
                  {syncStatus.lastSync.failedCount}
                </p>
              </div>
              <div className="p-4 rounded-xl bg-[#181B24] border border-white/10">
                <p className="text-[11px] text-[#A5A8B2]">Missing Metadata</p>
                <p className="text-lg font-bold text-[#A5A8B2] mt-0.5">
                  {syncStatus.lastSync.missingMetadataCount}
                </p>
              </div>
            </div>
          )}

          {/* Manual CSV Import + Sync History */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleCsvImport}
              className="lg:col-span-5 p-5 rounded-2xl bg-[#181B24] border border-white/10 space-y-3"
            >
              <h3 className="font-display text-lg font-bold text-white flex items-center gap-2">
                <Upload className="w-4 h-4 text-[#F5B942]" /> Manual CSV Movie Import
              </h3>
              <p className="text-xs text-[#A5A8B2]">
                Fallback import mechanism when direct external sync is unavailable. Use pipe (<code>|</code>) for multi-value genres/languages.
              </p>
              <textarea
                rows={5}
                value={csvImportText}
                onChange={(e) => setCsvImportText(e.target.value)}
                className="w-full p-3 rounded-xl bg-[#11131A] border border-white/10 text-xs font-mono text-white"
              />
              <button
                type="submit"
                className="w-full py-2.5 rounded-xl bg-[#F5B942] text-[#08090D] text-xs font-bold"
              >
                Import CSV Rows
              </button>
            </form>

            <div className="lg:col-span-7 p-5 rounded-2xl bg-[#181B24] border border-white/10 space-y-3">
              <h3 className="font-display text-lg font-bold text-white">Sync History Log</h3>
              {(syncStatus?.recentLogs || []).length === 0 ? (
                <p className="text-xs text-[#A5A8B2]">No synchronization runs recorded yet.</p>
              ) : (
                <div className="space-y-2 text-xs">
                  {syncStatus.recentLogs.map((lg) => (
                    <div
                      key={lg._id}
                      className="p-3 rounded-xl bg-[#11131A] border border-white/10 space-y-1"
                    >
                      <div className="flex justify-between">
                        <span className="font-semibold text-white">
                          {lg.mode} • <span className="text-[#F5B942]">{lg.status.toUpperCase()}</span>
                        </span>
                        <span className="text-[#A5A8B2]">
                          {new Date(lg.finishedAt).toLocaleString('en-IN')}
                        </span>
                      </div>
                      <p className="text-[#A5A8B2]">
                        Imported: {lg.importedCount} • Updated: {lg.updatedCount} • Failed: {lg.failedCount} • Missing meta: {lg.missingMetadataCount}
                      </p>
                      {lg.robotsNote && <p className="text-[11px] text-[#29C77A]">{lg.robotsNote}</p>}
                      {lg.errorMessage && <p className="text-[11px] text-[#EF4444]">{lg.errorMessage}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* AUDIO PROFILES & SCORING CONFIGURATION */}
      {tab === 'audio' && (
        <div className="space-y-6">
          <div className="rounded-2xl bg-[#181B24] border border-white/10 p-5">
            <h2 className="font-display text-xl font-bold text-white">
              Auditorium Audio Profiles & Calibration Provenance
            </h2>
            <p className="text-xs text-[#A5A8B2] mt-1">
              Configure acoustic metadata per screen. Unverified profiles automatically display an estimated positioning notice on Seat Selection.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {screens.map((scr) => {
              const profile = audioProfiles.find(
                (p) => (p.screenId?._id || p.screenId) === scr._id
              );
              const edit = audioEdits[scr._id] || {};
              const format = edit.audioFormat ?? profile?.audioFormat ?? 'Dolby Atmos';
              const verified = edit.verified ?? profile?.verified ?? false;
              const speakerCfg =
                edit.speakerConfiguration ??
                profile?.speakerConfiguration ??
                'L/C/R Screen Array + Overhead Atmos';

              return (
                <div
                  key={scr._id}
                  className="p-5 rounded-2xl bg-[#181B24] border border-white/10 space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <p className="font-semibold text-white text-sm">{scr.name}</p>
                      <p className="text-xs text-[#A5A8B2]">{scr.cinemaId?.name}</p>
                    </div>
                    <span
                      className={`px-2.5 py-0.5 rounded text-[10px] font-bold ${
                        verified
                          ? 'bg-[#29C77A]/20 text-[#29C77A]'
                          : 'bg-[#F5B942]/15 text-[#F5B942]'
                      }`}
                    >
                      {verified ? 'Verified Calibration' : 'Estimated'}
                    </span>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs">
                    <select
                      value={format}
                      onChange={(e) =>
                        setAudioEdits((prev) => ({
                          ...prev,
                          [scr._id]: { ...prev[scr._id], audioFormat: e.target.value },
                        }))
                      }
                      className="px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-white"
                    >
                      {['Dolby Atmos', 'DTS:X', 'Dolby 7.1', 'IMAX 12-Channel', 'Auro 11.1', 'Standard Digital'].map(
                        (af) => (
                          <option key={af} value={af}>
                            {af}
                          </option>
                        )
                      )}
                    </select>

                    <label className="flex items-center gap-2 px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-white cursor-pointer">
                      <input
                        type="checkbox"
                        checked={verified}
                        onChange={(e) =>
                          setAudioEdits((prev) => ({
                            ...prev,
                            [scr._id]: { ...prev[scr._id], verified: e.target.checked },
                          }))
                        }
                      />
                      <span>Verified Audio Data</span>
                    </label>
                  </div>

                  <input
                    type="text"
                    value={speakerCfg}
                    onChange={(e) =>
                      setAudioEdits((prev) => ({
                        ...prev,
                        [scr._id]: { ...prev[scr._id], speakerConfiguration: e.target.value },
                      }))
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
                  />

                  <button
                    type="button"
                    onClick={() => handleSaveAudioProfile(scr._id, profile)}
                    className="w-full py-2 rounded-xl bg-[#D71935] hover:bg-[#B8132B] text-white text-xs font-semibold transition"
                  >
                    Save Audio Profile
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* CINEMAS CRUD */}
      {tab === 'cinemas' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveCinema}
            className="lg:col-span-5 p-5 rounded-2xl bg-[#181B24] border border-white/10 space-y-3"
          >
            <h2 className="font-display text-lg font-bold text-white">
              {cinemaForm.editingId ? 'Edit Cinema' : 'Add Cinema'}
            </h2>
            <input
              type="text"
              required
              placeholder="Cinema Name"
              value={cinemaForm.name}
              onChange={(e) => setCinemaForm({ ...cinemaForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder="Area (e.g. Adyar)"
              value={cinemaForm.area}
              onChange={(e) => setCinemaForm({ ...cinemaForm, area: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            />
            <input
              type="text"
              required
              placeholder="Full Street Address"
              value={cinemaForm.address}
              onChange={(e) => setCinemaForm({ ...cinemaForm, address: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            />
            <input
              type="text"
              placeholder="Facilities (comma-sep)"
              value={cinemaForm.facilities}
              onChange={(e) => setCinemaForm({ ...cinemaForm, facilities: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            />
            <button
              type="submit"
              className="w-full py-2.5 rounded-xl bg-[#D71935] text-white text-xs font-semibold"
            >
              {cinemaForm.editingId ? 'Update Cinema' : 'Add Cinema'}
            </button>
          </form>

          <div className="lg:col-span-7 space-y-3">
            {cinemas.map((c) => (
              <div
                key={c._id}
                className="p-4 rounded-2xl bg-[#181B24] border border-white/10 flex items-center justify-between gap-3"
              >
                <div>
                  <p className="font-semibold text-white text-sm">{c.name}</p>
                  <p className="text-xs text-[#A5A8B2]">
                    {c.area}, {c.city} • {c.screens?.length || 0} screens
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (!window.confirm('Remove cinema?')) return;
                    await adminAPI.deleteCinema(c._id);
                    loadAllAdminData();
                  }}
                  className="p-2 rounded-lg bg-[#11131A] text-[#EF4444]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* SCREENS */}
      {tab === 'screens' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateScreen}
            className="lg:col-span-4 p-5 rounded-2xl bg-[#181B24] border border-white/10 space-y-3"
          >
            <h2 className="font-display text-lg font-bold text-white">Add Auditorium Screen</h2>
            <select
              value={screenForm.cinemaId}
              onChange={(e) => setScreenForm({ ...screenForm, cinemaId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            >
              {cinemas.map((c) => (
                <option key={c._id} value={c._id}>{c.name}</option>
              ))}
            </select>
            <input
              type="text"
              required
              value={screenForm.name}
              onChange={(e) => setScreenForm({ ...screenForm, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            />
            <div className="grid grid-cols-2 gap-2">
              <input
                type="number"
                min={4}
                max={16}
                value={screenForm.rows}
                onChange={(e) => setScreenForm({ ...screenForm, rows: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              />
              <input
                type="number"
                min={6}
                max={20}
                value={screenForm.seatsPerRow}
                onChange={(e) => setScreenForm({ ...screenForm, seatsPerRow: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#D71935] text-white text-xs font-semibold">
              Create Screen
            </button>
          </form>

          <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
            {screens.map((s) => {
              const dimEdit = screenDimEdits[s._id] || {};
              const w = dimEdit.widthMeters ?? s.dimensions?.widthMeters ?? 18;
              const d = dimEdit.depthMeters ?? s.dimensions?.depthMeters ?? 22;
              const sw = dimEdit.screenWidthMeters ?? s.dimensions?.screenWidthMeters ?? 14;
              const sh = dimEdit.screenHeightMeters ?? s.dimensions?.screenHeightMeters ?? 6.2;
              const yaw = dimEdit.screenYawDegrees ?? s.dimensions?.screenYawDegrees ?? 0;

              return (
                <div key={s._id} className="p-4 rounded-2xl bg-[#181B24] border border-white/10 space-y-3">
                  <div className="flex justify-between items-start gap-2">
                    <div>
                      <p className="font-semibold text-white text-sm">{s.name}</p>
                      <p className="text-xs text-[#A5A8B2]">
                        {s.cinemaId?.name} • {s.rows}×{s.seatsPerRow} ({s.seats?.length} seats)
                      </p>
                      <span className="inline-block mt-1 text-[10px] text-[#F5B942]">
                        {s.dimensions?.isEstimatedDemo !== false ? 'Estimated Geometry' : 'Configured Geometry'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminAPI.deleteScreen(s._id);
                        loadAllAdminData();
                      }}
                      className="p-2 rounded-lg bg-[#11131A] text-[#EF4444]"
                      aria-label={`Delete ${s.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-2 text-[11px]">
                    <label className="space-y-1 text-[#A5A8B2]">
                      <span>Hall W (m)</span>
                      <input
                        type="number"
                        step="0.5"
                        value={w}
                        onChange={(e) =>
                          setScreenDimEdits((p) => ({
                            ...p,
                            [s._id]: { ...p[s._id], widthMeters: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2 py-1 rounded bg-[#11131A] border border-white/10 text-white"
                      />
                    </label>
                    <label className="space-y-1 text-[#A5A8B2]">
                      <span>Hall D (m)</span>
                      <input
                        type="number"
                        step="0.5"
                        value={d}
                        onChange={(e) =>
                          setScreenDimEdits((p) => ({
                            ...p,
                            [s._id]: { ...p[s._id], depthMeters: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2 py-1 rounded bg-[#11131A] border border-white/10 text-white"
                      />
                    </label>
                    <label className="space-y-1 text-[#A5A8B2]">
                      <span>Screen W (m)</span>
                      <input
                        type="number"
                        step="0.5"
                        value={sw}
                        onChange={(e) =>
                          setScreenDimEdits((p) => ({
                            ...p,
                            [s._id]: { ...p[s._id], screenWidthMeters: Number(e.target.value) },
                          }))
                        }
                        className="w-full px-2 py-1 rounded bg-[#11131A] border border-white/10 text-white"
                      />
                    </label>
                  </div>

                  <button
                    type="button"
                    onClick={async () => {
                      await adminAPI.updateScreenConfig(s._id, {
                        dimensions: {
                          widthMeters: w,
                          depthMeters: d,
                          screenWidthMeters: sw,
                          screenHeightMeters: sh,
                          screenYawDegrees: yaw,
                          isEstimatedDemo: false,
                        },
                      });
                      addToast(`Updated geometry for ${s.name}`, 'success');
                      loadAllAdminData();
                    }}
                    className="w-full py-1.5 rounded-lg bg-[#11131A] hover:bg-white/10 border border-white/15 text-xs font-semibold text-[#F5B942] transition"
                  >
                    Save Auditorium Geometry
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* SHOWS */}
      {tab === 'shows' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleCreateShow}
            className="lg:col-span-4 p-5 rounded-2xl bg-[#181B24] border border-white/10 space-y-3"
          >
            <h2 className="font-display text-lg font-bold text-white">Schedule Show</h2>
            <select
              value={showForm.movieId}
              onChange={(e) => setShowForm({ ...showForm, movieId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            >
              {movies.map((m) => <option key={m._id} value={m._id}>{m.title}</option>)}
            </select>
            <select
              value={showForm.cinemaId}
              onChange={(e) => setShowForm({ ...showForm, cinemaId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            >
              {cinemas.map((c) => <option key={c._id} value={c._id}>{c.name}</option>)}
            </select>
            <select
              value={showForm.screenId}
              onChange={(e) => setShowForm({ ...showForm, screenId: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
            >
              {screens
                .filter((sc) => !showForm.cinemaId || sc.cinemaId?._id === showForm.cinemaId)
                .map((sc) => <option key={sc._id} value={sc._id}>{sc.name}</option>)}
            </select>
            <div className="grid grid-cols-2 gap-2">
              <input
                type="date"
                value={showForm.date}
                onChange={(e) => setShowForm({ ...showForm, date: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              />
              <input
                type="time"
                value={showForm.startTime}
                onChange={(e) => setShowForm({ ...showForm, startTime: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <select
                value={showForm.format}
                onChange={(e) => setShowForm({ ...showForm, format: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              >
                {['2D', '3D', 'IMAX', '4DX'].map((f) => <option key={f} value={f}>{f}</option>)}
              </select>
              <input
                type="number"
                min={100}
                value={showForm.standardPrice}
                onChange={(e) => setShowForm({ ...showForm, standardPrice: e.target.value })}
                className="px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              />
            </div>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-[#D71935] text-white text-xs font-semibold">
              Add Showtime
            </button>
          </form>

          <div className="lg:col-span-8 space-y-2.5 max-h-[520px] overflow-y-auto pr-1">
            {shows.slice(0, 30).map((s) => (
              <div key={s._id} className="p-3.5 rounded-xl bg-[#181B24] border border-white/10 flex items-center justify-between text-xs">
                <div>
                  <p className="font-semibold text-white">{s.movieId?.title}</p>
                  <p className="text-[#A5A8B2]">
                    {s.cinemaId?.name} • {s.date} at {s.startTime} ({s.format}) • {s.availability?.availableSeats}/{s.availability?.totalSeats} left
                  </p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await adminAPI.deleteShow(s._id);
                    loadAllAdminData();
                  }}
                  className="p-1.5 text-[#EF4444]"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* FOOD & ORDERS */}
      {tab === 'food' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleSaveFood}
              className="lg:col-span-4 p-5 rounded-2xl bg-[#181B24] border border-white/10 space-y-3"
            >
              <h2 className="font-display text-lg font-bold text-white">
                {foodForm.editingId ? 'Edit Food Item' : 'Add Food Item'}
              </h2>
              <input
                type="text"
                required
                placeholder="Product Name"
                value={foodForm.name}
                onChange={(e) => setFoodForm({ ...foodForm, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              />
              <select
                value={foodForm.category}
                onChange={(e) => setFoodForm({ ...foodForm, category: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              >
                {['Popcorn', 'Combos', 'Pizza', 'Burgers', 'Snacks', 'Beverages', 'Desserts'].map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
              <textarea
                rows={2}
                required
                placeholder="Description"
                value={foodForm.description}
                onChange={(e) => setFoodForm({ ...foodForm, description: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="number"
                  min={20}
                  value={foodForm.price}
                  onChange={(e) => setFoodForm({ ...foodForm, price: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
                />
                <input
                  type="number"
                  min={0}
                  value={foodForm.stock}
                  onChange={(e) => setFoodForm({ ...foodForm, stock: e.target.value })}
                  className="px-3 py-2 rounded-xl bg-[#11131A] border border-white/10 text-xs text-white"
                />
              </div>
              <button type="submit" className="w-full py-2.5 rounded-xl bg-[#D71935] text-white text-xs font-semibold">
                {foodForm.editingId ? 'Update Item' : 'Add Food Item'}
              </button>
            </form>

            <div className="lg:col-span-8 grid grid-cols-1 sm:grid-cols-2 gap-3">
              {foods.map((f) => (
                <div key={f._id} className="p-3.5 rounded-xl bg-[#181B24] border border-white/10 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-3">
                    <img src={f.image} alt={f.name} className="w-11 h-11 rounded-lg object-cover" />
                    <div>
                      <p className="text-sm font-semibold text-white">{f.name}</p>
                      <p className="text-xs text-[#A5A8B2]">
                        {f.category} • ₹{f.price} • Stock: {f.stock}
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        setFoodForm({
                          editingId: f._id,
                          name: f.name,
                          category: f.category,
                          description: f.description,
                          price: f.price,
                          stock: f.stock,
                          image: f.image,
                          animType: f.animType || 'snack',
                        })
                      }
                      className="p-1.5 text-[#F5B942]"
                    >
                      <Edit3 className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={async () => {
                        await adminAPI.deleteFood(f._id);
                        loadAllAdminData();
                      }}
                      className="p-1.5 text-[#EF4444]"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#181B24] border border-white/10 p-5">
            <h3 className="font-display text-lg font-bold text-white mb-3">Concession Orders</h3>
            {foodOrders.length === 0 ? (
              <p className="text-xs text-[#A5A8B2]">No confirmed food orders yet.</p>
            ) : (
              <div className="space-y-2 text-xs">
                {foodOrders.map((o) => (
                  <div key={o._id} className="p-3 rounded-xl bg-[#11131A] flex justify-between">
                    <span className="text-white">
                      Pickup <strong className="text-[#F5B942]">{o.pickupCode}</strong> •{' '}
                      {o.products?.map((p) => `${p.name}×${p.quantity}`).join(', ')}
                    </span>
                    <span className="font-bold text-[#29C77A]">₹{o.total} ({o.status})</span>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* BOOKINGS */}
      {tab === 'bookings' && (
        <div className="space-y-4">
          <form onSubmit={handleBookingSearch} className="flex gap-2 max-w-md">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#A5A8B2] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="search"
                value={bookingSearch}
                onChange={(e) => setBookingSearch(e.target.value)}
                placeholder="Search by ref (CV-...), email, or movie..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-[#181B24] border border-white/10 text-xs text-white"
              />
            </div>
            <button type="submit" className="px-4 py-2 rounded-xl bg-[#D71935] text-white text-xs font-semibold">
              Search
            </button>
          </form>

          <div className="space-y-2.5">
            {bookings.map((b) => (
              <div key={b._id} className="p-4 rounded-xl bg-[#181B24] border border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
                <div>
                  <p className="font-mono text-[#F5B942] font-bold">
                    {b.bookingReference} • {b.bookingStatus.toUpperCase()} ({b.paymentStatus})
                  </p>
                  <p className="text-white font-semibold mt-0.5">{b.showId?.movieId?.title}</p>
                  <p className="text-[#A5A8B2]">
                    {b.userId?.email} • Seats: {b.seats?.map((s) => s.seatId).join(', ')}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="text-sm font-bold text-white inline-flex items-center">
                    <IndianRupee className="w-3.5 h-3.5 text-[#F5B942]" />
                    {b.totalAmount}
                  </span>
                  {b.bookingStatus !== 'cancelled' && (
                    <button
                      type="button"
                      onClick={() => handleCancelBookingAdmin(b._id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#EF4444]/15 text-[#EF4444] font-semibold"
                    >
                      <XCircle className="w-3.5 h-3.5" /> Cancel
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* USERS */}
      {tab === 'users' && (
        <div className="space-y-2.5">
          {users.map((u) => (
            <div key={u._id} className="p-4 rounded-xl bg-[#181B24] border border-white/10 flex items-center justify-between gap-3 text-xs">
              <div>
                <p className="text-sm font-semibold text-white">{u.name}</p>
                <p className="text-[#A5A8B2]">{u.email} • {u.preferredCity}</p>
              </div>
              <button
                type="button"
                onClick={async () => {
                  const nextRole = u.role === 'admin' ? 'user' : 'admin';
                  await adminAPI.updateUserRole(u._id, nextRole);
                  addToast(`Role updated to ${nextRole}`, 'success');
                  loadAllAdminData();
                }}
                className={`px-3 py-1.5 rounded-lg font-bold uppercase ${
                  u.role === 'admin'
                    ? 'bg-[#F5B942] text-[#08090D]'
                    : 'bg-[#11131A] border border-white/15 text-white'
                }`}
              >
                {u.role}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

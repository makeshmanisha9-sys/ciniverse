import { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { Calendar, Clock, MapPin, Film } from 'lucide-react';
import { moviesAPI, showsAPI } from '../services/api';
import { useApp } from '../context/AppContext';
import LoadingScreen from '../components/common/LoadingScreen';
import ErrorState from '../components/common/ErrorState';

const TIME_PERIODS = [
  { id: 'all', label: 'All Times' },
  { id: 'morning', label: 'Morning' },
  { id: 'afternoon', label: 'Afternoon' },
  { id: 'evening', label: 'Evening' },
  { id: 'night', label: 'Night' },
];

export default function ShowsPage() {
  const { movieId } = useParams();
  const { city } = useApp();

  const [movie, setMovie] = useState(null);
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedDate, setSelectedDate] = useState('');
  const [timeOfDay, setTimeOfDay] = useState('all');
  const [format, setFormat] = useState('All');
  const [cinemaFilter, setCinemaFilter] = useState('All');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [movieRes, showsRes] = await Promise.all([
        moviesAPI.get(movieId),
        showsAPI.list({ movieId }),
      ]);
      setMovie(movieRes.movie);
      const list = showsRes.shows || [];
      setShows(list);
      const dates = [...new Set(list.map((s) => s.date))];
      if (dates[0]) setSelectedDate(dates[0]);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [movieId]);

  const dates = useMemo(() => [...new Set(shows.map((s) => s.date))], [shows]);
  const cinemaNames = useMemo(
    () => ['All', ...new Set(shows.map((s) => s.cinemaId?.name).filter(Boolean))],
    [shows]
  );

  const groupedByCinema = useMemo(() => {
    const filtered = shows.filter((s) => {
      if (selectedDate && s.date !== selectedDate) return false;
      if (format !== 'All' && s.format !== format) return false;
      if (cinemaFilter !== 'All' && s.cinemaId?.name !== cinemaFilter) return false;
      if (timeOfDay !== 'all') {
        const hr = Number((s.startTime || '0').split(':')[0]);
        if (timeOfDay === 'morning' && hr >= 12) return false;
        if (timeOfDay === 'afternoon' && (hr < 12 || hr >= 16)) return false;
        if (timeOfDay === 'evening' && (hr < 16 || hr >= 20)) return false;
        if (timeOfDay === 'night' && hr < 20) return false;
      }
      return true;
    });

    const map = new Map();
    for (const s of filtered) {
      const c = s.cinemaId;
      if (!c) continue;
      if (!map.has(c._id)) map.set(c._id, { cinema: c, shows: [] });
      map.get(c._id).shows.push(s);
    }
    return [...map.values()];
  }, [shows, selectedDate, format, cinemaFilter, timeOfDay]);

  if (loading) return <LoadingScreen label="Fetching showtimes..." />;
  if (error || !movie) return <ErrorState message={error || 'Movie not found'} onRetry={loadData} />;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
      {/* Movie Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-white/[0.08]">
        <div className="flex items-center gap-4">
          <img
            src={movie.poster}
            onError={(e) => {
              if (movie.fallbackPoster) e.currentTarget.src = movie.fallbackPoster;
            }}
            alt={movie.title}
            className="w-16 h-24 rounded-xl object-cover shadow-cine-card"
          />
          <div>
            <p className="text-[11px] uppercase tracking-[0.22em] text-[#E8B84B] font-semibold">
              {city} Demo Showtimes
            </p>
            <h1 className="font-display text-2xl sm:text-4xl font-bold text-white mt-0.5">
              {movie.title}
            </h1>
            <p className="text-xs text-[#9CA3AF] mt-1">
              {movie.certification} • {movie.duration}m • {(movie.genres || []).join(', ')}
            </p>
          </div>
        </div>
        <Link
          to={`/movies/${movie._id}`}
          className="px-4 py-2 rounded-full bg-white/[0.06] hover:bg-white/[0.12] text-xs font-semibold text-white transition self-start"
        >
          <Film className="w-3.5 h-3.5 inline mr-1.5 text-[#E8B84B]" />
          Film Details
        </Link>
      </div>

      {/* Horizontal Scrolling Date Ribbon + Filters */}
      <div className="space-y-4">
        <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar pb-1">
          <span className="inline-flex items-center gap-1.5 text-xs text-[#9CA3AF] shrink-0 mr-1">
            <Calendar className="w-4 h-4 text-[#E8B84B]" /> Date
          </span>
          {dates.map((d) => {
            const dt = new Date(`${d}T00:00:00`);
            const active = selectedDate === d;
            return (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDate(d)}
                className={`px-5 py-2.5 rounded-2xl text-left shrink-0 transition ${
                  active
                    ? 'bg-[#E50914] text-white shadow-cine-glow'
                    : 'bg-[#0E1016] text-[#9CA3AF] border border-white/[0.08] hover:text-white'
                }`}
              >
                <div className="text-[10px] uppercase tracking-wider opacity-80">
                  {dt.toLocaleDateString('en-IN', { weekday: 'short' })}
                </div>
                <div className="text-xs font-bold">
                  {dt.toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })}
                </div>
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <div className="flex flex-wrap gap-2">
            {TIME_PERIODS.map((tp) => (
              <button
                key={tp.id}
                type="button"
                onClick={() => setTimeOfDay(tp.id)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
                  timeOfDay === tp.id
                    ? 'bg-[#E8B84B] text-[#07070A] font-semibold'
                    : 'bg-[#0E1016] text-[#9CA3AF] border border-white/[0.08] hover:text-white'
                }`}
              >
                {tp.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2.5">
            <select
              aria-label="Filter by format"
              value={format}
              onChange={(e) => setFormat(e.target.value)}
              className="px-3.5 py-2 rounded-full bg-[#0E1016] border border-white/10 text-xs text-white"
            >
              {['All', '2D', '3D', 'IMAX', '4DX'].map((f) => (
                <option key={f} value={f}>
                  {f === 'All' ? 'All Formats' : f}
                </option>
              ))}
            </select>

            <select
              aria-label="Filter by cinema"
              value={cinemaFilter}
              onChange={(e) => setCinemaFilter(e.target.value)}
              className="px-3.5 py-2 rounded-full bg-[#0E1016] border border-white/10 text-xs text-white"
            >
              {cinemaNames.map((c) => (
                <option key={c} value={c}>
                  {c === 'All' ? 'All Cinemas' : c}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Cinemas & Showtime Rows */}
      {groupedByCinema.length === 0 ? (
        <div className="py-14 text-center space-y-3 rounded-2xl bg-[#0E1016] border border-white/[0.07]">
          <p className="text-white font-semibold">No showtimes match your filters</p>
          <button
            type="button"
            onClick={() => {
              setTimeOfDay('all');
              setFormat('All');
              setCinemaFilter('All');
            }}
            className="px-4 py-2 rounded-full bg-[#E50914] text-white text-xs font-semibold"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="divide-y divide-white/[0.07] rounded-2xl bg-[#0E1016] border border-white/[0.07]">
          {groupedByCinema.map(({ cinema, shows: cShows }) => (
            <div key={cinema._id} className="p-6 space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <Link
                    to={`/cinemas/${cinema._id}`}
                    className="font-display text-xl font-bold text-white hover:text-[#E8B84B] transition"
                  >
                    {cinema.name}
                  </Link>
                  <p className="text-xs text-[#9CA3AF] flex items-center gap-1.5 mt-1">
                    <MapPin className="w-3.5 h-3.5 text-[#E50914]" /> {cinema.area}, {cinema.city}
                  </p>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {(cinema.facilities || []).slice(0, 3).map((fac) => (
                    <span key={fac} className="text-[11px] px-2.5 py-0.5 rounded-full bg-white/[0.04] text-[#9CA3AF]">
                      {fac}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {cShows.map((s) => {
                  const status = s.availability?.status || 'available';
                  const soldOut = status === 'sold_out';
                  const fillingFast = status === 'filling_fast';

                  return soldOut ? (
                    <div
                      key={s._id}
                      aria-disabled="true"
                      className="px-4 py-3 rounded-xl bg-white/[0.02] border border-white/5 opacity-45 min-w-[175px]"
                    >
                      <div className="text-sm font-bold text-white">{s.startTime}</div>
                      <div className="text-[11px] text-[#EF4444]">Sold Out</div>
                    </div>
                  ) : (
                    <Link
                      key={s._id}
                      to={`/seats/${s._id}`}
                      className="group px-4 py-3 rounded-xl bg-[#07070A] hover:bg-[#E50914] border border-white/10 hover:border-[#E50914] min-w-[180px] transition"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-sm font-bold text-white">
                          <Clock className="w-3.5 h-3.5 text-[#E8B84B] group-hover:text-white" />
                          {s.startTime}
                        </span>
                        <span
                          className={`text-[10px] font-semibold px-1.5 py-0.5 rounded ${
                            fillingFast
                              ? 'bg-[#E8B84B]/20 text-[#E8B84B] group-hover:bg-white/20 group-hover:text-white'
                              : 'bg-[#29C77A]/15 text-[#29C77A] group-hover:bg-white/20 group-hover:text-white'
                          }`}
                        >
                          {fillingFast ? 'Filling Fast' : 'Available'}
                        </span>
                      </div>
                      <p className="text-[11px] text-[#9CA3AF] group-hover:text-white/90 mt-1">
                        {s.screenId?.name} • {s.format}
                      </p>
                      <p className="text-[11px] text-white/80 mt-0.5">
                        From ₹{s.ticketPricing?.standard} • Demo inventory
                      </p>
                    </Link>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

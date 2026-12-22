import { useEffect, useState, useMemo } from 'react';
import { useParams, Link } from 'react-router-dom';
import { MapPin, Monitor, Car, Utensils, Clock } from 'lucide-react';
import { cinemasAPI } from '../services/api';
import CinemaMap from '../components/cinemas/CinemaMap';
import LoadingScreen from '../components/common/LoadingScreen';
import ErrorState from '../components/common/ErrorState';

export default function CinemaDetailPage() {
  const { cinemaId } = useParams();
  const [cinema, setCinema] = useState(null);
  const [shows, setShows] = useState([]);
  const [selectedDate, setSelectedDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadCinema = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await cinemasAPI.get(cinemaId);
      setCinema(res.cinema);
      const list = res.shows || [];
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
    loadCinema();
  }, [cinemaId]);

  const dates = useMemo(() => [...new Set(shows.map((s) => s.date))], [shows]);

  const showsByMovie = useMemo(() => {
    const filtered = selectedDate ? shows.filter((s) => s.date === selectedDate) : shows;
    const map = new Map();
    for (const s of filtered) {
      const m = s.movieId;
      if (!m) continue;
      if (!map.has(m._id)) map.set(m._id, { movie: m, shows: [] });
      map.get(m._id).shows.push(s);
    }
    return [...map.values()];
  }, [shows, selectedDate]);

  if (loading) return <LoadingScreen label="Loading cinema details..." />;
  if (error || !cinema) return <ErrorState message={error || 'Cinema not found'} onRetry={loadCinema} />;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-10">
      <section className="rounded-3xl bg-[#0E1016] border border-white/[0.07] overflow-hidden grid grid-cols-1 lg:grid-cols-12">
        <div className="lg:col-span-5 h-60 lg:h-auto bg-[#07070A]">
          <img src={cinema.image} alt={cinema.name} className="w-full h-full object-cover" />
        </div>
        <div className="lg:col-span-7 p-6 sm:p-10 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            {(cinema.formats || []).map((f) => (
              <span
                key={f}
                className="px-2.5 py-0.5 rounded-full bg-[#E50914]/15 text-xs font-semibold text-[#E50914]"
              >
                {f}
              </span>
            ))}
            <span className="text-xs text-[#E8B84B]">Demo Venue Schedule</span>
          </div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">{cinema.name}</h1>
          <p className="text-sm text-[#9CA3AF] flex items-start gap-2">
            <MapPin className="w-4 h-4 text-[#E8B84B] shrink-0 mt-0.5" />
            {cinema.address}
          </p>
          <p className="text-sm text-[#9CA3AF] leading-relaxed">{cinema.description}</p>
          <div className="flex flex-wrap gap-4 pt-2 text-xs text-[#9CA3AF]">
            {cinema.parkingAvailable && (
              <span className="inline-flex items-center gap-1.5 text-[#29C77A]">
                <Car className="w-4 h-4" /> Parking
              </span>
            )}
            {cinema.foodAvailable && (
              <span className="inline-flex items-center gap-1.5 text-[#E8B84B]">
                <Utensils className="w-4 h-4" /> 3D Food Lounge
              </span>
            )}
            <span className="inline-flex items-center gap-1.5 text-white">
              <Monitor className="w-4 h-4 text-[#E50914]" /> {cinema.screens?.length || 0} Auditoriums
            </span>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h2 className="font-display text-2xl font-bold text-white">Auditoriums</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {(cinema.screens || []).map((scr) => (
            <div
              key={scr._id}
              className="p-5 rounded-2xl bg-[#0E1016] border border-white/[0.07] flex items-center justify-between"
            >
              <div>
                <h3 className="font-semibold text-white">{scr.name}</h3>
                <p className="text-xs text-[#9CA3AF] mt-1">
                  {scr.rows} rows × {scr.seatsPerRow} seats ({scr.seats?.length || scr.rows * scr.seatsPerRow} capacity)
                </p>
              </div>
              <div className="flex gap-1.5">
                {(scr.formats || []).map((f) => (
                  <span key={f} className="px-2.5 py-0.5 rounded-full bg-white/[0.06] text-xs text-[#E8B84B]">
                    {f}
                  </span>
                ))}
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <h2 className="font-display text-2xl font-bold text-white">Showtimes</h2>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
            {dates.map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setSelectedDate(d)}
                className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition ${
                  selectedDate === d
                    ? 'bg-[#E50914] text-white'
                    : 'bg-[#0E1016] text-[#9CA3AF] border border-white/[0.08] hover:text-white'
                }`}
              >
                {new Date(`${d}T00:00:00`).toLocaleDateString('en-IN', {
                  weekday: 'short',
                  day: 'numeric',
                  month: 'short',
                })}
              </button>
            ))}
          </div>
        </div>

        {showsByMovie.length === 0 ? (
          <div className="p-8 rounded-2xl bg-[#0E1016] border border-white/[0.07] text-center text-[#9CA3AF]">
            No shows scheduled for the selected date.
          </div>
        ) : (
          <div className="divide-y divide-white/[0.07] rounded-2xl bg-[#0E1016] border border-white/[0.07]">
            {showsByMovie.map(({ movie, shows: mShows }) => (
              <div
                key={movie._id}
                className="p-5 sm:p-6 flex flex-col md:flex-row gap-5 items-start md:items-center justify-between"
              >
                <div className="flex items-center gap-4">
                  <img
                    src={movie.poster}
                    onError={(e) => {
                      if (movie.fallbackPoster) e.currentTarget.src = movie.fallbackPoster;
                    }}
                    alt={movie.title}
                    className="w-16 h-24 rounded-lg object-cover"
                  />
                  <div>
                    <Link
                      to={`/movies/${movie._id}`}
                      className="font-display text-lg font-bold text-white hover:text-[#E8B84B]"
                    >
                      {movie.title}
                    </Link>
                    <p className="text-xs text-[#9CA3AF] mt-1">
                      {movie.certification} • {movie.duration}m • {(movie.genres || []).join(', ')}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5">
                  {mShows.map((s) => (
                    <Link
                      key={s._id}
                      to={`/seats/${s._id}`}
                      className="px-4 py-2.5 rounded-xl bg-[#07070A] hover:bg-[#E50914] border border-white/10 hover:border-[#E50914] text-white transition group"
                    >
                      <div className="flex items-center gap-1.5 text-sm font-bold">
                        <Clock className="w-3.5 h-3.5 text-[#E8B84B] group-hover:text-white" />
                        {s.startTime}
                      </div>
                      <div className="text-[10px] text-[#9CA3AF] group-hover:text-white/90">
                        {s.format} • {s.language} • ₹{s.ticketPricing?.standard}
                      </div>
                    </Link>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      <CinemaMap cinemas={[cinema]} selectedCinemaId={cinema._id} />
    </div>
  );
}

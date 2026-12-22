import { useEffect, useState, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { Search, MapPin, Car, Utensils, Monitor, Map as MapIcon, List } from 'lucide-react';
import { cinemasAPI } from '../services/api';
import { useApp } from '../context/AppContext';
import CinemaMap from '../components/cinemas/CinemaMap';
import LoadingScreen from '../components/common/LoadingScreen';
import ErrorState from '../components/common/ErrorState';

export default function CinemasPage() {
  const { city } = useApp();
  const [cinemas, setCinemas] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [areaFilter, setAreaFilter] = useState('All');
  const [formatFilter, setFormatFilter] = useState('All');
  const [showMap, setShowMap] = useState(true);
  const [selectedCinemaId, setSelectedCinemaId] = useState('');

  const loadCinemas = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await cinemasAPI.list({ city: city === 'Chennai' ? 'Chennai' : 'All' });
      const list = res.cinemas || [];
      setCinemas(list);
      if (list[0]) setSelectedCinemaId(list[0]._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCinemas();
  }, [city]);

  const areas = useMemo(
    () => ['All', ...new Set(cinemas.map((c) => c.area).filter(Boolean))],
    [cinemas]
  );

  const filtered = useMemo(() => {
    return cinemas.filter((c) => {
      if (areaFilter !== 'All' && c.area !== areaFilter) return false;
      if (formatFilter !== 'All' && !c.formats?.includes(formatFilter)) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return (
          c.name.toLowerCase().includes(q) ||
          c.area.toLowerCase().includes(q) ||
          c.address.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [cinemas, areaFilter, formatFilter, search]);

  if (loading) return <LoadingScreen label="Loading Chennai cinemas..." />;
  if (error) return <ErrorState message={error} onRetry={loadCinemas} />;

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#E8B84B]">
            {city} Destinations • Demo Network
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white mt-1">
            Cinemas
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowMap((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-[#0E1016] border border-white/10 text-xs font-medium text-white hover:border-[#E8B84B]/50 transition self-start"
        >
          {showMap ? <List className="w-3.5 h-3.5 text-[#E8B84B]" /> : <MapIcon className="w-3.5 h-3.5 text-[#E8B84B]" />}
          {showMap ? 'Hide Map' : 'Show Map'}
        </button>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-3">
        <div className="sm:col-span-2 lg:col-span-6 relative">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search multiplexes by name, mall, or area..."
            aria-label="Search cinemas"
            className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#0E1016] border border-white/10 text-sm text-white placeholder-[#9CA3AF]"
          />
        </div>
        <div className="lg:col-span-3">
          <select
            aria-label="Filter by area"
            value={areaFilter}
            onChange={(e) => setAreaFilter(e.target.value)}
            className="w-full px-4 py-2.5 rounded-full bg-[#0E1016] border border-white/10 text-xs text-white"
          >
            {areas.map((a) => (
              <option key={a} value={a}>
                {a === 'All' ? 'All Areas' : a}
              </option>
            ))}
          </select>
        </div>
        <div className="lg:col-span-3">
          <select
            aria-label="Filter by screen format"
            value={formatFilter}
            onChange={(e) => setFormatFilter(e.target.value)}
            className="w-full px-4 py-2.5 rounded-full bg-[#0E1016] border border-white/10 text-xs text-white"
          >
            {['All', '2D', '3D', 'IMAX', '4DX'].map((f) => (
              <option key={f} value={f}>
                {f === 'All' ? 'All Formats' : f}
              </option>
            ))}
          </select>
        </div>
      </div>

      {showMap && filtered.length > 0 && (
        <CinemaMap
          cinemas={filtered}
          selectedCinemaId={selectedCinemaId}
          onSelectCinema={setSelectedCinemaId}
        />
      )}

      {/* Architectural Cinema List */}
      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#9CA3AF]">
          No cinemas match your search criteria.
        </div>
      ) : (
        <div className="divide-y divide-white/[0.08] rounded-2xl bg-[#0E1016] border border-white/[0.07]">
          {filtered.map((cinema) => (
            <article
              key={cinema._id}
              onMouseEnter={() => setSelectedCinemaId(cinema._id)}
              className="p-6 flex flex-col lg:flex-row gap-6 items-start lg:items-center justify-between hover:bg-white/[0.02] transition"
            >
              <div className="flex flex-col sm:flex-row gap-5 items-start sm:items-center flex-1">
                <img
                  src={cinema.image}
                  alt={cinema.name}
                  className="w-full sm:w-44 h-28 rounded-xl object-cover shrink-0 bg-[#07070A]"
                />
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-[#E8B84B] inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5" /> {cinema.area}, {cinema.city}
                    </span>
                    {(cinema.formats || []).map((f) => (
                      <span
                        key={f}
                        className="px-2 py-0.5 rounded bg-white/[0.06] text-[10px] font-semibold text-white"
                      >
                        {f}
                      </span>
                    ))}
                  </div>
                  <h2 className="font-display text-xl font-bold text-white">{cinema.name}</h2>
                  <p className="text-xs text-[#9CA3AF]">{cinema.address}</p>
                  <div className="flex flex-wrap gap-3 pt-1 text-[11px] text-[#9CA3AF]">
                    {cinema.parkingAvailable && (
                      <span className="inline-flex items-center gap-1 text-[#29C77A]">
                        <Car className="w-3.5 h-3.5" /> Parking
                      </span>
                    )}
                    {cinema.foodAvailable && (
                      <span className="inline-flex items-center gap-1 text-[#E8B84B]">
                        <Utensils className="w-3.5 h-3.5" /> 3D Food Lounge
                      </span>
                    )}
                    <span className="inline-flex items-center gap-1">
                      <Monitor className="w-3.5 h-3.5" /> {cinema.screens?.length || 0} Screens
                    </span>
                  </div>
                </div>
              </div>

              <Link
                to={`/cinemas/${cinema._id}`}
                className="px-6 py-2.5 rounded-full bg-[#E50914] hover:bg-[#C70812] text-white text-xs font-semibold transition shrink-0"
              >
                View Showtimes
              </Link>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

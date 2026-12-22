import { useEffect, useState, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Search, RotateCcw } from 'lucide-react';
import { moviesAPI } from '../services/api';
import MovieCard from '../components/movies/MovieCard';
import LoadingScreen from '../components/common/LoadingScreen';
import ErrorState from '../components/common/ErrorState';

const LANGUAGES = ['All', 'Tamil', 'English', 'Hindi', 'Telugu', 'Malayalam'];
const GENRES = ['All', 'Action', 'Thriller', 'Drama', 'Sci-Fi', 'Crime', 'Romance', 'Musical', 'Mystery', 'Adventure'];
const CERTIFICATIONS = ['All', 'U', 'U/A', 'UA', 'UA13+', 'UA16+', 'A'];
const STATUSES = [
  { value: 'all', label: 'All Releases' },
  { value: 'now_showing', label: 'Now Showing' },
  { value: 'coming_soon', label: 'Coming Soon' },
];

export default function MoviesPage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const [search, setSearch] = useState(searchParams.get('search') || '');
  const [language, setLanguage] = useState(searchParams.get('language') || 'All');
  const [genre, setGenre] = useState(searchParams.get('genre') || 'All');
  const [certification, setCertification] = useState(searchParams.get('certification') || 'All');
  const [status, setStatus] = useState(searchParams.get('status') || 'all');
  const [sort, setSort] = useState(searchParams.get('sort') || 'popularity');

  const [movies, setMovies] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const q = searchParams.get('search');
    const st = searchParams.get('status');
    const sr = searchParams.get('sort');
    if (q !== null) setSearch(q);
    if (st) setStatus(st);
    if (sr) setSort(sr);
  }, [searchParams]);

  const fetchMovies = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await moviesAPI.list({
        search: search || undefined,
        language,
        genre,
        certification,
        status,
        sort,
      });
      setMovies(res.movies || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [search, language, genre, certification, status, sort]);

  useEffect(() => {
    const timer = setTimeout(fetchMovies, 180);
    return () => clearTimeout(timer);
  }, [fetchMovies]);

  const resetFilters = () => {
    setSearch('');
    setLanguage('All');
    setGenre('All');
    setCertification('All');
    setStatus('all');
    setSort('popularity');
    setSearchParams({});
  };

  return (
    <div className="max-w-[1400px] mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#E8B84B]">
            CINEVERSE Catalogue
          </p>
          <h1 className="font-display text-3xl sm:text-5xl font-bold text-white mt-1">
            Explore Films
          </h1>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="w-4 h-4 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search title, director, genre..."
            aria-label="Search movies"
            className="w-full pl-11 pr-4 py-2.5 rounded-full bg-[#0E1016] border border-white/10 text-sm text-white placeholder-[#9CA3AF] focus:outline-none focus:border-[#E8B84B]"
          />
        </div>
      </div>

      {/* Sleek Filter Ribbon */}
      <div className="rounded-2xl bg-[#0E1016] border border-white/[0.07] p-4 space-y-4">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <select
            aria-label="Filter by language"
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#07070A] border border-white/10 text-xs text-white"
          >
            {LANGUAGES.map((l) => (
              <option key={l} value={l}>
                {l === 'All' ? 'All Languages' : l}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by genre"
            value={genre}
            onChange={(e) => setGenre(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#07070A] border border-white/10 text-xs text-white"
          >
            {GENRES.map((g) => (
              <option key={g} value={g}>
                {g === 'All' ? 'All Genres' : g}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort movies"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            className="px-3.5 py-2.5 rounded-xl bg-[#07070A] border border-white/10 text-xs text-white"
          >
            <option value="popularity">Sort: Popularity</option>
            <option value="rating">Sort: Rating</option>
            <option value="releaseDate">Sort: Latest Release</option>
            <option value="title">Sort: A–Z</option>
          </select>

          <button
            type="button"
            onClick={resetFilters}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-white/[0.04] hover:bg-white/[0.1] border border-white/10 text-xs text-[#9CA3AF] hover:text-white transition"
          >
            <RotateCcw className="w-3.5 h-3.5" /> Reset Filters
          </button>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/[0.06]">
          <div className="flex flex-wrap items-center gap-2">
            {STATUSES.map((s) => (
              <button
                key={s.value}
                type="button"
                onClick={() => setStatus(s.value)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition ${
                  status === s.value
                    ? 'bg-[#E50914] text-white'
                    : 'bg-white/[0.04] text-[#9CA3AF] hover:text-white'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {CERTIFICATIONS.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCertification(c)}
                className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition ${
                  certification === c
                    ? 'bg-[#E8B84B] text-[#07070A]'
                    : 'bg-white/[0.04] text-[#9CA3AF] hover:text-white'
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <LoadingScreen label="Filtering films..." />
      ) : error ? (
        <ErrorState message={error} onRetry={fetchMovies} />
      ) : movies.length === 0 ? (
        <div className="py-16 text-center space-y-3">
          <p className="font-display text-2xl text-white">No films match these filters</p>
          <button
            type="button"
            onClick={resetFilters}
            className="px-5 py-2.5 rounded-full bg-[#E50914] text-white text-xs font-semibold"
          >
            Clear All Filters
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
          {movies.map((movie) => (
            <MovieCard key={movie._id} movie={movie} />
          ))}
        </div>
      )}
    </div>
  );
}

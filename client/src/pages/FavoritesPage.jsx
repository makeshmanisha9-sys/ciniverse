import { Link } from 'react-router-dom';
import { Heart } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import MovieCard from '../components/movies/MovieCard';

export default function FavoritesPage() {
  const { favoriteMovies } = useAuth();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="pb-6 border-b border-white/10">
        <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E8B84B]">
          Saved Watchlist
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">Favorite Movies</h1>
      </div>

      {(!favoriteMovies || favoriteMovies.length === 0) ? (
        <div className="p-14 rounded-3xl bg-[#0E1016] border border-white/10 text-center space-y-4">
          <Heart className="w-10 h-10 text-[#E50914] mx-auto" />
          <p className="font-display text-2xl text-white">Your watchlist is empty</p>
          <p className="text-sm text-[#9CA3AF]">Tap the heart icon on any movie to save it here.</p>
          <Link
            to="/movies"
            className="inline-block px-6 py-3 rounded-full bg-[#E50914] hover:bg-[#B80710] text-white text-sm font-semibold transition"
          >
            Browse Movies
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {favoriteMovies.map((m) => (
            <MovieCard key={m._id} movie={m} />
          ))}
        </div>
      )}
    </div>
  );
}

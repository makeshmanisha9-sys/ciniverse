import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [favoriteMovies, setFavoriteMovies] = useState([]);
  const [loading, setLoading] = useState(true);

  const loadUser = useCallback(async () => {
    const token = localStorage.getItem('cineverse_token');
    if (!token) {
      setLoading(false);
      return;
    }
    try {
      const res = await authAPI.me();
      setUser(res.user);
      setFavoriteMovies(res.favoriteMovies || []);
    } catch {
      localStorage.removeItem('cineverse_token');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadUser();
  }, [loadUser]);

  const login = async (email, password) => {
    const res = await authAPI.login({ email, password });
    localStorage.setItem('cineverse_token', res.token);
    setUser(res.user);
    await loadUser();
    return res.user;
  };

  const register = async (payload) => {
    const res = await authAPI.register(payload);
    localStorage.setItem('cineverse_token', res.token);
    setUser(res.user);
    return res.user;
  };

  const logout = async () => {
    try {
      await authAPI.logout();
    } catch {
      // Ignore logout network error
    }
    localStorage.removeItem('cineverse_token');
    setUser(null);
    setFavoriteMovies([]);
  };

  const toggleFavorite = async (movieId) => {
    const res = await authAPI.toggleFavorite(movieId);
    await loadUser();
    return res;
  };

  const updateProfile = async (data) => {
    const res = await authAPI.updateProfile(data);
    setUser(res.user);
    return res.user;
  };

  const isFavorite = (movieId) =>
    (user?.favorites || []).some((id) => (typeof id === 'string' ? id : id?._id) === movieId);

  return (
    <AuthContext.Provider
      value={{
        user,
        favoriteMovies,
        loading,
        isAuthenticated: Boolean(user),
        isAdmin: user?.role === 'admin',
        login,
        register,
        logout,
        loadUser,
        toggleFavorite,
        updateProfile,
        isFavorite,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

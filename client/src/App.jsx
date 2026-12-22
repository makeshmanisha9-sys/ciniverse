import { lazy, Suspense, useEffect } from 'react';
import { Routes, Route, Navigate, useLocation } from 'react-router-dom';
import Layout from './components/layout/Layout';
import LoadingScreen from './components/common/LoadingScreen';
import ProtectedRoute from './components/common/ProtectedRoute';

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    document.documentElement.scrollTop = 0;
  }, [pathname]);
  return null;
}

const HomePage = lazy(() => import('./pages/HomePage'));
const MoviesPage = lazy(() => import('./pages/MoviesPage'));
const MovieDetailPage = lazy(() => import('./pages/MovieDetailPage'));
const CinemasPage = lazy(() => import('./pages/CinemasPage'));
const CinemaDetailPage = lazy(() => import('./pages/CinemaDetailPage'));
const ShowsPage = lazy(() => import('./pages/ShowsPage'));
const SeatSelectionPage = lazy(() => import('./pages/SeatSelectionPage'));
const FoodCounterPage = lazy(() => import('./pages/FoodCounterPage'));
const CheckoutPage = lazy(() => import('./pages/CheckoutPage'));
const BookingConfirmationPage = lazy(() => import('./pages/BookingConfirmationPage'));
const LoginPage = lazy(() => import('./pages/LoginPage'));
const RegisterPage = lazy(() => import('./pages/RegisterPage'));
const OffersPage = lazy(() => import('./pages/OffersPage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const HelpPage = lazy(() => import('./pages/HelpPage'));

const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const MyBookingsPage = lazy(() => import('./pages/MyBookingsPage'));
const BookingDetailPage = lazy(() => import('./pages/BookingDetailPage'));
const FavoritesPage = lazy(() => import('./pages/FavoritesPage'));

const AdminDashboardPage = lazy(() => import('./pages/admin/AdminDashboardPage'));

export default function App() {
  return (
    <Layout>
      <ScrollToTop />
      <Suspense fallback={<LoadingScreen />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<HomePage />} />
          <Route path="/movies" element={<MoviesPage />} />
          <Route path="/movies/:movieId" element={<MovieDetailPage />} />
          <Route path="/cinemas" element={<CinemasPage />} />
          <Route path="/cinemas/:cinemaId" element={<CinemaDetailPage />} />
          <Route path="/shows/:movieId" element={<ShowsPage />} />
          <Route path="/seats/:showId" element={<SeatSelectionPage />} />
          <Route path="/food-counter/:bookingSessionId" element={<FoodCounterPage />} />
          <Route path="/checkout/:bookingSessionId" element={<CheckoutPage />} />
          <Route path="/booking-confirmation/:bookingId" element={<BookingConfirmationPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/offers" element={<OffersPage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/help" element={<HelpPage />} />

          {/* User Protected Routes */}
          <Route
            path="/profile"
            element={
              <ProtectedRoute>
                <ProfilePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-bookings"
            element={
              <ProtectedRoute>
                <MyBookingsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/my-bookings/:bookingId"
            element={
              <ProtectedRoute>
                <BookingDetailPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/favorites"
            element={
              <ProtectedRoute>
                <FavoritesPage />
              </ProtectedRoute>
            }
          />

          {/* Admin Protected Routes */}
          <Route
            path="/admin"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboardPage initialTab="overview" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/movies"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboardPage initialTab="movies" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/cinemas"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboardPage initialTab="cinemas" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/screens"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboardPage initialTab="screens" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/shows"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboardPage initialTab="shows" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/bookings"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboardPage initialTab="bookings" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/food"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboardPage initialTab="food" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboardPage initialTab="users" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboardPage initialTab="analytics" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/sync"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboardPage initialTab="sync" />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/audio"
            element={
              <ProtectedRoute requireAdmin>
                <AdminDashboardPage initialTab="audio" />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Suspense>
    </Layout>
  );
}

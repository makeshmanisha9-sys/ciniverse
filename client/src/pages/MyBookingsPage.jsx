import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Ticket, Calendar, Clock, MapPin, Popcorn, XCircle } from 'lucide-react';
import { bookingsAPI } from '../services/api';
import { useApp } from '../context/AppContext';
import LoadingScreen from '../components/common/LoadingScreen';
import ErrorState from '../components/common/ErrorState';

export default function MyBookingsPage() {
  const { addToast } = useApp();
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBookings = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingsAPI.my();
      setBookings(res.bookings || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBookings();
  }, []);

  const handleCancel = async (id, ref) => {
    if (!window.confirm(`Cancel booking ${ref} and release seats back to inventory?`)) return;
    try {
      await bookingsAPI.cancel(id);
      addToast(`Booking ${ref} cancelled & seats released`, 'info');
      loadBookings();
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  if (loading) return <LoadingScreen label="Loading your cinema passes..." />;
  if (error) return <ErrorState message={error} onRetry={loadBookings} />;

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-white/10">
        <div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E8B84B]">
            Digital Wallet
          </span>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">My Bookings</h1>
        </div>
        <Link
          to="/movies"
          className="px-5 py-2.5 rounded-full bg-[#E50914] hover:bg-[#B80710] text-white text-xs font-semibold shadow-cine-glow transition"
        >
          Book New Movie
        </Link>
      </div>

      {bookings.length === 0 ? (
        <div className="p-14 rounded-3xl bg-[#0E1016] border border-white/10 text-center space-y-4">
          <Ticket className="w-10 h-10 text-[#E8B84B] mx-auto" />
          <p className="font-display text-2xl text-white">No bookings yet</p>
          <p className="text-sm text-[#9CA3AF] max-w-md mx-auto">
            Reserve seats in 3D and explore the animated food counter to create your first digital pass.
          </p>
          <Link
            to="/movies"
            className="inline-block px-6 py-3 rounded-full bg-[#E50914] hover:bg-[#B80710] text-white text-sm font-semibold transition"
          >
            Explore Movies
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const show = b.showId;
            const cancelled = b.bookingStatus === 'cancelled';
            return (
              <article
                key={b._id}
                className="rounded-3xl bg-[#0E1016] border border-white/10 hover:border-white/20 p-5 sm:p-6 flex flex-col sm:flex-row gap-5 justify-between transition"
              >
                <div className="flex gap-4 sm:gap-5">
                  <img
                    src={show?.movieId?.poster || '/images/posters/fallback.svg'}
                    onError={(e) => {
                      e.currentTarget.onerror = null;
                      e.currentTarget.src = '/images/posters/fallback.svg';
                    }}
                    alt={show?.movieId?.title}
                    className="w-20 h-28 rounded-2xl object-cover shrink-0 border border-white/10"
                  />
                  <div className="space-y-1.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-[#E8B84B]">{b.bookingReference}</span>
                      <span
                        className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          cancelled
                            ? 'bg-[#EF4444]/15 text-[#EF4444]'
                            : 'bg-[#29C77A]/15 text-[#29C77A]'
                        }`}
                      >
                        {b.bookingStatus}
                      </span>
                    </div>
                    <h2 className="font-display text-xl font-bold text-white">
                      {show?.movieId?.title}
                    </h2>
                    <p className="text-xs text-[#9CA3AF] flex items-center gap-1.5">
                      <MapPin className="w-3.5 h-3.5 text-[#E50914]" />
                      {show?.cinemaId?.name} • {show?.screenId?.name}
                    </p>
                    <p className="text-xs text-white/90 flex flex-wrap items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="w-3.5 h-3.5 text-[#E8B84B]" /> {show?.date}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3.5 h-3.5 text-[#E8B84B]" /> {show?.startTime}
                      </span>
                      <span>Seats: {b.seats?.map((s) => s.seatId).join(', ')}</span>
                    </p>
                    {b.foodItems?.length > 0 && (
                      <p className="text-xs text-[#E8B84B] inline-flex items-center gap-1.5">
                        <Popcorn className="w-3.5 h-3.5" />
                        {b.foodItems.reduce((sum, f) => sum + f.quantity, 0)} Snack items
                        {b.pickupCode ? ` • Pickup: ${b.pickupCode}` : ''}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-3 pt-3 sm:pt-0 border-t sm:border-t-0 border-white/10">
                  <div className="text-left sm:text-right">
                    <p className="text-xs text-[#9CA3AF]">Total Paid</p>
                    <p className="text-xl font-bold text-[#E8B84B]">₹{b.totalAmount}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Link
                      to={`/my-bookings/${b._id}`}
                      className="px-4 py-2 rounded-full bg-[#141720] border border-white/15 hover:border-[#E8B84B]/50 text-xs font-semibold text-white transition"
                    >
                      View Pass
                    </Link>
                    {!cancelled && (
                      <button
                        type="button"
                        onClick={() => handleCancel(b._id, b.bookingReference)}
                        className="p-2 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/30 text-[#EF4444] hover:bg-[#EF4444]/25 transition"
                        title="Cancel booking"
                        aria-label={`Cancel booking ${b.bookingReference}`}
                      >
                        <XCircle className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}

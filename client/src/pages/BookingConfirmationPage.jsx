import { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import {
  CheckCircle2,
  Printer,
  Download,
  Ticket,
  MapPin,
  Calendar,
  Clock,
  Popcorn,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { bookingsAPI } from '../services/api';
import LoadingScreen from '../components/common/LoadingScreen';
import ErrorState from '../components/common/ErrorState';

export default function BookingConfirmationPage() {
  const { bookingId } = useParams();
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadBooking = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await bookingsAPI.get(bookingId);
      setBooking(res.booking);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadBooking();
  }, [bookingId]);

  const handleDownloadTicket = () => {
    if (!booking) return;
    const show = booking.showId;
    const lines = [
      '==========================================',
      '          CINEVERSE DIGITAL TICKET        ',
      '==========================================',
      `Booking Ref : ${booking.bookingReference}`,
      `Status      : ${booking.bookingStatus.toUpperCase()}`,
      `Movie       : ${show?.movieId?.title}`,
      `Cinema      : ${show?.cinemaId?.name}`,
      `Screen      : ${show?.screenId?.name} (${show?.format})`,
      `Date & Time : ${show?.date} at ${show?.startTime}`,
      `Seats       : ${booking.seats?.map((s) => s.seatId).join(', ')}`,
      booking.foodItems?.length
        ? `Snacks      : ${booking.foodItems.map((f) => `${f.name} (${f.size}) x${f.quantity}`).join('; ')}`
        : 'Snacks      : None',
      booking.pickupCode ? `Pickup Code : ${booking.pickupCode}` : '',
      `Amount Paid : INR ${booking.totalAmount}`,
      `Booked On   : ${new Date(booking.createdAt).toLocaleString('en-IN')}`,
      '==========================================',
    ]
      .filter(Boolean)
      .join('\n');

    const blob = new Blob([lines], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CINEVERSE-${booking.bookingReference}.txt`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (loading) return <LoadingScreen label="Issuing digital cinema ticket..." />;
  if (error || !booking) return <ErrorState message={error || 'Booking not found'} onRetry={loadBooking} />;

  const show = booking.showId;
  const qrPayload = JSON.stringify({
    ref: booking.bookingReference,
    movie: show?.movieId?.title,
    seats: booking.seats?.map((s) => s.seatId),
    pickupCode: booking.pickupCode || null,
  });

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45 }}
      className="max-w-3xl mx-auto px-4 sm:px-6 py-10 space-y-6"
    >
      {/* Confirmation Hero Header */}
      <div className="flex items-center gap-4 pb-2 no-print">
        <motion.div
          initial={{ scale: 0.6 }}
          animate={{ scale: 1 }}
          transition={{ type: 'spring', stiffness: 240, damping: 16 }}
          className="w-12 h-12 rounded-full bg-[#29C77A]/20 text-[#29C77A] flex items-center justify-center shrink-0"
        >
          <CheckCircle2 className="w-7 h-7" />
        </motion.div>
        <div>
          <h1 className="font-display text-3xl font-bold text-white">Booking Confirmed</h1>
          <p className="text-xs text-[#9CA3AF]">
            Reference <strong className="text-[#E8B84B]">{booking.bookingReference}</strong> •{' '}
            {booking.paymentMode === 'razorpay_test' ? 'Razorpay Test' : 'CINEVERSE Test Mode'}
          </p>
        </div>
      </div>

      {/* Digital Cinema Ticket Card with Perforated Divider */}
      <motion.div
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ delay: 0.1, duration: 0.4 }}
        className="relative rounded-3xl bg-[#0E1016] border border-white/10 overflow-hidden shadow-cine-card"
      >
        <div className="p-6 sm:p-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
          <div className="md:col-span-8 space-y-4">
            <div>
              <span className="text-[10px] uppercase tracking-[0.26em] text-[#E8B84B] font-bold">
                CINEVERSE DIGITAL PASS • {booking.bookingReference}
              </span>
              <h2 className="font-display text-2xl sm:text-3xl font-bold text-white mt-1">
                {show?.movieId?.title}
              </h2>
              <p className="text-xs text-[#9CA3AF] mt-1">
                {show?.movieId?.certification} • {show?.format} • {show?.language}
              </p>
            </div>

            <div className="space-y-1.5 text-sm text-[#9CA3AF]">
              <p className="flex items-center gap-2 text-white">
                <MapPin className="w-4 h-4 text-[#E50914]" />
                {show?.cinemaId?.name} — {show?.screenId?.name}
              </p>
              <p className="flex items-center gap-4 text-xs">
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-3.5 h-3.5 text-[#E8B84B]" /> {show?.date}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 text-[#E8B84B]" /> {show?.startTime}
                </span>
              </p>
            </div>

            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-1.5">Seats</p>
              <div className="flex flex-wrap gap-1.5">
                {(booking.seats || []).map((s) => (
                  <span
                    key={s.seatId}
                    className="px-3 py-1 rounded-full bg-[#E50914]/20 border border-[#E50914]/45 text-xs font-bold text-white"
                  >
                    {s.seatId}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="md:col-span-4 flex flex-col items-center justify-center p-4 rounded-2xl bg-white text-[#07070A]">
            <QRCodeSVG value={qrPayload} size={136} />
            <p className="text-[11px] font-bold tracking-widest mt-2">{booking.bookingReference}</p>
            <p className="text-[10px] text-gray-600">Scan at Auditorium Gate</p>
          </div>
        </div>

        {/* Perforated Stub Divider */}
        <div className="relative flex items-center">
          <div className="w-5 h-5 rounded-full bg-[#07070A] -ml-2.5 border-r border-white/10" />
          <div className="flex-1 border-t border-dashed border-white/15 mx-2" />
          <div className="w-5 h-5 rounded-full bg-[#07070A] -mr-2.5 border-l border-white/10" />
        </div>

        {booking.foodItems?.length > 0 && (
          <div className="px-6 sm:px-8 py-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold text-white flex items-center gap-2">
                <Popcorn className="w-4 h-4 text-[#E8B84B]" /> Concession Pre-Order
              </h3>
              {booking.pickupCode && (
                <span className="px-3 py-1 rounded-full bg-[#E8B84B]/20 text-xs font-bold text-[#E8B84B]">
                  Pickup Code: {booking.pickupCode}
                </span>
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-[#9CA3AF]">
              {booking.foodItems.map((item, idx) => (
                <div key={idx} className="flex justify-between bg-[#07070A] px-3 py-2 rounded-xl">
                  <span>{item.name} ({item.size}) × {item.quantity}</span>
                  <span className="text-white">₹{item.unitPrice * item.quantity}</span>
                </div>
              ))}
            </div>
            <p className="text-xs text-[#29C77A]">
              Present pickup code <strong>{booking.pickupCode}</strong> at the CINEVERSE Order Pickup counter 10 minutes before showtime.
            </p>
          </div>
        )}

        <div className="px-6 sm:px-8 py-4 bg-[#07070A]/60 border-t border-white/[0.06] flex flex-wrap items-center justify-between gap-3 text-xs text-[#9CA3AF]">
          <span>Booked on {new Date(booking.createdAt).toLocaleString('en-IN')}</span>
          <span className="text-base font-bold text-white">
            Paid: <span className="text-[#E8B84B]">₹{booking.totalAmount}</span>
          </span>
        </div>
      </motion.div>

      <div className="flex flex-wrap items-center justify-center gap-3 no-print">
        <button
          type="button"
          onClick={handleDownloadTicket}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#E50914] hover:bg-[#C70812] text-white text-xs font-semibold transition"
        >
          <Download className="w-4 h-4" /> Download Ticket
        </button>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0E1016] border border-white/10 text-white text-xs font-semibold hover:border-[#E8B84B]/50 transition"
        >
          <Printer className="w-4 h-4 text-[#E8B84B]" /> Print Ticket
        </button>
        <Link
          to="/my-bookings"
          className="inline-flex items-center gap-2 px-6 py-2.5 rounded-full bg-[#0E1016] border border-white/10 text-white text-xs font-semibold hover:border-[#E8B84B]/50 transition"
        >
          <Ticket className="w-4 h-4 text-[#29C77A]" /> My Bookings
        </Link>
      </div>
    </motion.div>
  );
}

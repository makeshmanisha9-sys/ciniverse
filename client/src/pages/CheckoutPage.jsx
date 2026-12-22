import { useEffect, useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  CreditCard,
  Tag,
  ShieldCheck,
  Clock,
  Ticket,
  Popcorn,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import { motion } from 'framer-motion';
import { sessionsAPI, paymentsAPI, couponsAPI } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import LoadingScreen from '../components/common/LoadingScreen';
import ErrorState from '../components/common/ErrorState';

function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function CheckoutPage() {
  const { bookingSessionId } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated, login } = useAuth();
  const { addToast, serverCapabilities } = useApp();

  const [session, setSession] = useState(null);
  const [coupons, setCoupons] = useState([]);
  const [couponInput, setCouponInput] = useState('');
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  const [contact, setContact] = useState({
    name: user?.name || '',
    email: user?.email || '',
    phone: user?.phone || '',
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentError, setPaymentError] = useState('');
  const [pendingOrder, setPendingOrder] = useState(null);
  const [processingPayment, setProcessingPayment] = useState(false);

  useEffect(() => {
    if (user) {
      setContact((prev) => ({
        name: prev.name || user.name || '',
        email: prev.email || user.email || '',
        phone: prev.phone || user.phone || '',
      }));
    }
  }, [user]);

  const loadCheckout = async () => {
    setLoading(true);
    setError('');
    try {
      const [sessRes, coupRes] = await Promise.all([
        sessionsAPI.get(bookingSessionId),
        couponsAPI.list(),
      ]);
      setSession(sessRes.session);
      setCoupons(coupRes.coupons || []);
      if (sessRes.session?.couponCode) {
        setCouponInput(sessRes.session.couponCode);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCheckout();
  }, [bookingSessionId]);

  const handleApplyCoupon = async (codeOverride) => {
    const code = (codeOverride || couponInput).trim().toUpperCase();
    if (!code) return;
    setApplyingCoupon(true);
    try {
      const res = await sessionsAPI.applyCoupon(bookingSessionId, code);
      setSession(res.session);
      setCouponInput(code === 'REMOVE' ? '' : code);
      addToast(res.message, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setApplyingCoupon(false);
    }
  };

  const handleDemoQuickSignIn = async () => {
    try {
      const u = await login('aarav@cineverse.demo', 'Cineverse@123');
      addToast(`Signed in as ${u.name}`, 'success');
    } catch (err) {
      addToast(err.message, 'error');
    }
  };

  const startPayment = async () => {
    setPaymentError('');
    if (!isAuthenticated) {
      addToast('Please sign in first to complete your booking.', 'info');
      return;
    }
    if (!contact.name.trim() || !contact.email.includes('@')) {
      setPaymentError('Please enter a valid contact name and email.');
      return;
    }

    setProcessingPayment(true);
    try {
      const order = await paymentsAPI.createOrder(bookingSessionId);
      if (order.mode === 'razorpay_test' && order.keyId) {
        const loaded = await loadRazorpayScript();
        if (!loaded) throw new Error('Unable to load Razorpay Checkout script.');
        const rzp = new window.Razorpay({
          key: order.keyId,
          amount: order.amount,
          currency: order.currency,
          name: 'CINEVERSE',
          description: `Tickets for ${session.showId?.movieId?.title}`,
          order_id: order.orderId,
          prefill: { name: contact.name, email: contact.email, contact: contact.phone },
          handler: async (response) => {
            try {
              const verified = await paymentsAPI.verify({
                bookingSessionId,
                orderId: response.razorpay_order_id,
                paymentId: response.razorpay_payment_id,
                signature: response.razorpay_signature,
                mode: 'razorpay_test',
                contact,
              });
              localStorage.removeItem('cineverse_active_session');
              addToast('Payment verified & booking confirmed!', 'success');
              navigate(`/booking-confirmation/${verified.booking._id}`);
            } catch (verErr) {
              setPaymentError(verErr.message);
            }
          },
          modal: {
            ondismiss: async () => {
              await paymentsAPI.fail({ bookingSessionId, reason: 'Cancelled by user' });
              setPaymentError('Payment window closed before completion. Your seats are still held.');
            },
          },
        });
        rzp.open();
      } else {
        setPendingOrder(order);
      }
    } catch (err) {
      setPaymentError(err.message);
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleConfirmTestPayment = async () => {
    if (!pendingOrder) return;
    setProcessingPayment(true);
    setPaymentError('');
    try {
      const verified = await paymentsAPI.verify({
        bookingSessionId,
        orderId: pendingOrder.orderId,
        paymentId: `pay_demo_${Date.now()}`,
        demoToken: pendingOrder.demoToken,
        mode: 'demo_test',
        contact,
      });
      localStorage.removeItem('cineverse_active_session');
      addToast('Payment verified & booking confirmed!', 'success');
      navigate(`/booking-confirmation/${verified.booking._id}`);
    } catch (err) {
      setPaymentError(err.message);
    } finally {
      setProcessingPayment(false);
    }
  };

  const handleSimulateFailure = async (reason) => {
    try {
      const res = await paymentsAPI.fail({ bookingSessionId, reason });
      setPendingOrder(null);
      setPaymentError(res.message);
      addToast(reason, 'error');
    } catch (err) {
      setPaymentError(err.message);
    }
  };

  if (loading) return <LoadingScreen label="Preparing checkout..." />;
  if (error || !session) return <ErrorState message={error || 'Session not found'} onRetry={loadCheckout} />;

  const show = session.showId;
  const isExpired = session.status === 'expired' || new Date(session.expiresAt) <= new Date();

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-10 space-y-8"
    >
      <div>
        <p className="text-[11px] font-semibold uppercase tracking-[0.26em] text-[#E8B84B]">
          Final Step • Verified Checkout
        </p>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1">
          Complete Your Booking
        </h1>
      </div>

      {isExpired && (
        <div className="p-5 rounded-2xl bg-[#EF4444]/15 border border-[#EF4444]/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-[#EF4444] shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold text-white">Seat Hold Expired</p>
              <p className="text-xs text-[#9CA3AF]">Please pick seats again to continue.</p>
            </div>
          </div>
          <Link to={`/seats/${show?._id}`} className="px-5 py-2 rounded-full bg-[#E50914] text-white text-xs font-semibold">
            Re-select Seats
          </Link>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <div className="lg:col-span-7 space-y-6">
          {!isAuthenticated && (
            <div className="p-6 rounded-2xl bg-[#0E1016] border border-[#E8B84B]/35 space-y-3">
              <h2 className="font-display text-lg font-bold text-white">Sign In to Confirm Ticket</h2>
              <p className="text-xs text-[#9CA3AF]">
                Authentication secures your digital ticket and snack pickup pass.
              </p>
              <div className="flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={handleDemoQuickSignIn}
                  className="px-5 py-2 rounded-full bg-[#E50914] hover:bg-[#C70812] text-white text-xs font-semibold transition"
                >
                  One-Click Demo Customer Sign In
                </button>
                <Link
                  to="/login"
                  state={{ from: `/checkout/${bookingSessionId}` }}
                  className="px-5 py-2 rounded-full bg-white/[0.06] text-xs font-semibold text-white"
                >
                  Sign In
                </Link>
              </div>
            </div>
          )}

          {/* Contact */}
          <div className="rounded-2xl bg-[#0E1016] border border-white/[0.07] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-white">Guest Details</h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="chk-name" className="block text-xs text-[#9CA3AF] mb-1.5">Full Name</label>
                <input
                  id="chk-name"
                  type="text"
                  value={contact.name}
                  onChange={(e) => setContact({ ...contact, name: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#07070A] border border-white/10 text-sm text-white"
                />
              </div>
              <div>
                <label htmlFor="chk-phone" className="block text-xs text-[#9CA3AF] mb-1.5">Phone</label>
                <input
                  id="chk-phone"
                  type="tel"
                  value={contact.phone}
                  onChange={(e) => setContact({ ...contact, phone: e.target.value })}
                  className="w-full px-4 py-2.5 rounded-xl bg-[#07070A] border border-white/10 text-sm text-white"
                />
              </div>
            </div>
            <div>
              <label htmlFor="chk-email" className="block text-xs text-[#9CA3AF] mb-1.5">Email Address</label>
              <input
                id="chk-email"
                type="email"
                value={contact.email}
                onChange={(e) => setContact({ ...contact, email: e.target.value })}
                className="w-full px-4 py-2.5 rounded-xl bg-[#07070A] border border-white/10 text-sm text-white"
              />
            </div>
          </div>

          {/* Promo Code */}
          <div className="rounded-2xl bg-[#0E1016] border border-white/[0.07] p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#E8B84B]" /> Privilege Code
            </h2>
            <div className="flex gap-2">
              <input
                type="text"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                placeholder="Enter code (e.g. CINEFIRST)"
                aria-label="Coupon code"
                className="flex-1 px-4 py-2.5 rounded-full bg-[#07070A] border border-white/10 text-sm text-white uppercase"
              />
              <button
                type="button"
                disabled={applyingCoupon}
                onClick={() => handleApplyCoupon()}
                className="px-5 py-2.5 rounded-full bg-[#E8B84B] text-[#07070A] text-xs font-bold transition"
              >
                {applyingCoupon ? 'Applying...' : 'Apply'}
              </button>
              {session.couponCode && (
                <button
                  type="button"
                  onClick={() => handleApplyCoupon('REMOVE')}
                  className="px-4 py-2.5 rounded-full bg-white/[0.05] text-xs text-[#EF4444]"
                >
                  Remove
                </button>
              )}
            </div>
            {coupons.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {coupons.map((c) => (
                  <button
                    key={c._id}
                    type="button"
                    onClick={() => handleApplyCoupon(c.code)}
                    className={`px-3 py-1 rounded-full text-xs border transition ${
                      session.couponCode === c.code
                        ? 'bg-[#29C77A]/15 border-[#29C77A] text-[#29C77A]'
                        : 'bg-[#07070A] border-white/10 text-[#9CA3AF] hover:text-white'
                    }`}
                  >
                    <strong>{c.code}</strong> •{' '}
                    {c.discountType === 'percentage' ? `${c.discountValue}% off` : `₹${c.discountValue} off`}
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Payment */}
          <div className="rounded-2xl bg-[#0E1016] border border-white/[0.07] p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-white flex items-center gap-2">
                <CreditCard className="w-4 h-4 text-[#E50914]" /> Payment Method
              </h2>
              <span className="inline-flex items-center gap-1 text-[11px] text-[#29C77A]">
                <ShieldCheck className="w-3.5 h-3.5" /> Server-Verified
              </span>
            </div>

            <p className="text-xs text-[#9CA3AF]">
              {serverCapabilities.razorpayConfigured
                ? 'Razorpay Test Checkout active. No real charge occurs.'
                : 'CINEVERSE Verified Test Payment Mode (no card stored, zero real charge).'}
            </p>

            {paymentError && (
              <div className="p-3.5 rounded-xl bg-[#EF4444]/15 border border-[#EF4444]/40 text-xs text-[#EF4444]">
                {paymentError}
              </div>
            )}

            {!pendingOrder ? (
              <button
                type="button"
                disabled={!isAuthenticated || isExpired || processingPayment}
                onClick={startPayment}
                className="w-full py-3.5 rounded-full bg-[#E50914] hover:bg-[#C70812] disabled:opacity-40 text-white text-sm font-semibold shadow-cine-glow transition"
              >
                {processingPayment ? 'Creating Order...' : `Pay ₹${session.totalAmount} (Test Mode)`}
              </button>
            ) : (
              <div className="p-5 rounded-2xl bg-[#07070A] border border-[#E8B84B]/35 space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-[11px] font-bold text-[#E8B84B] uppercase tracking-wider">
                      Test Payment Simulator
                    </p>
                    <p className="text-xs text-[#9CA3AF]">
                      Order: <span className="font-mono text-white">{pendingOrder.orderId}</span>
                    </p>
                  </div>
                  <span className="text-lg font-bold text-white">₹{session.totalAmount}</span>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <button
                    type="button"
                    disabled={processingPayment}
                    onClick={handleConfirmTestPayment}
                    className="py-2.5 px-3 rounded-full bg-[#29C77A] text-[#07070A] text-xs font-bold inline-flex items-center justify-center gap-1.5"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    {processingPayment ? 'Verifying...' : 'Simulate Success'}
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateFailure('Simulated payment failure')}
                    className="py-2.5 px-3 rounded-full bg-[#EF4444]/15 border border-[#EF4444]/40 text-[#EF4444] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <XCircle className="w-4 h-4" />
                    Simulate Failure
                  </button>
                  <button
                    type="button"
                    onClick={() => handleSimulateFailure('Payment cancelled by user')}
                    className="py-2.5 px-3 rounded-full bg-white/[0.05] text-[#9CA3AF] hover:text-white text-xs font-semibold"
                  >
                    Cancel
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Floating Summary */}
        <aside className="lg:col-span-5 rounded-3xl glass-panel p-6 space-y-5 sticky top-24 shadow-cine-card">
          <div className="flex items-start gap-4 pb-4 border-b border-white/10">
            <img
              src={show?.movieId?.poster}
              onError={(e) => {
                if (show?.movieId?.fallbackPoster) e.currentTarget.src = show.movieId.fallbackPoster;
              }}
              alt={show?.movieId?.title}
              className="w-16 h-24 rounded-xl object-cover"
            />
            <div>
              <h2 className="font-display text-xl font-bold text-white">{show?.movieId?.title}</h2>
              <p className="text-xs text-[#E8B84B] mt-0.5">{show?.cinemaId?.name}</p>
              <p className="text-xs text-[#9CA3AF] mt-1">
                {show?.screenId?.name} • {show?.format} • {show?.language}
              </p>
              <p className="text-xs text-white mt-1 inline-flex items-center gap-1">
                <Clock className="w-3.5 h-3.5 text-[#E8B84B]" />
                {show?.date} at {show?.startTime}
              </p>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="flex justify-between text-white font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <Ticket className="w-4 h-4 text-[#E50914]" /> Seats ({session.seatDetails?.length})
              </span>
              <Link to={`/seats/${show?._id}`} className="text-[#E8B84B] hover:underline">
                Edit
              </Link>
            </div>
            {(session.seatDetails || []).map((s) => (
              <div key={s.seatId} className="flex justify-between text-[#9CA3AF]">
                <span>Seat {s.seatId} ({s.category})</span>
                <span className="text-white">₹{s.price}</span>
              </div>
            ))}
          </div>

          <div className="space-y-2 text-xs pt-3 border-t border-white/10">
            <div className="flex justify-between text-white font-semibold">
              <span className="inline-flex items-center gap-1.5">
                <Popcorn className="w-4 h-4 text-[#E8B84B]" /> Snacks (
                {session.foodItems?.reduce((a, b) => a + b.quantity, 0) || 0})
              </span>
              <Link to={`/food-counter/${bookingSessionId}`} className="text-[#E8B84B] hover:underline">
                Modify
              </Link>
            </div>
            {(!session.foodItems || session.foodItems.length === 0) ? (
              <p className="text-[#9CA3AF]">No snacks added</p>
            ) : (
              session.foodItems.map((item, idx) => (
                <div key={idx} className="flex justify-between text-[#9CA3AF]">
                  <span>{item.name} ({item.size}) × {item.quantity}</span>
                  <span className="text-white">₹{item.unitPrice * item.quantity}</span>
                </div>
              ))
            )}
          </div>

          <div className="pt-4 border-t border-white/10 space-y-2 text-xs">
            <div className="flex justify-between text-[#9CA3AF]">
              <span>Tickets</span>
              <span className="text-white">₹{session.ticketSubtotal}</span>
            </div>
            <div className="flex justify-between text-[#9CA3AF]">
              <span>Food</span>
              <span className="text-white">₹{session.foodSubtotal}</span>
            </div>
            <div className="flex justify-between text-[#9CA3AF]">
              <span>Convenience Fee</span>
              <span className="text-white">₹{session.convenienceFee}</span>
            </div>
            <div className="flex justify-between text-[#9CA3AF]">
              <span>GST</span>
              <span className="text-white">₹{session.taxAmount}</span>
            </div>
            {session.discountAmount > 0 && (
              <div className="flex justify-between text-[#29C77A] font-semibold">
                <span>Discount ({session.couponCode})</span>
                <span>-₹{session.discountAmount}</span>
              </div>
            )}
            <div className="flex justify-between text-lg font-bold text-white pt-3 border-t border-white/10">
              <span>Payable Total</span>
              <span className="text-[#E8B84B]">₹{session.totalAmount}</span>
            </div>
          </div>
        </aside>
      </div>
    </motion.div>
  );
}

import { useEffect, useState } from 'react';
import { Tag, Copy, Check, Sparkles } from 'lucide-react';
import { couponsAPI } from '../services/api';
import { useApp } from '../context/AppContext';
import LoadingScreen from '../components/common/LoadingScreen';
import ErrorState from '../components/common/ErrorState';

export default function OffersPage() {
  const { addToast } = useApp();
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [copiedCode, setCopiedCode] = useState('');

  const loadCoupons = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await couponsAPI.list();
      setCoupons(res.coupons || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCoupons();
  }, []);

  const copyCode = async (code) => {
    try {
      await navigator.clipboard.writeText(code);
      setCopiedCode(code);
      addToast(`Coupon ${code} copied to clipboard`, 'success');
      setTimeout(() => setCopiedCode(''), 2000);
    } catch {
      addToast(`Use code ${code} at checkout`, 'info');
    }
  };

  if (loading) return <LoadingScreen label="Loading cinema offers..." />;
  if (error) return <ErrorState message={error} onRetry={loadCoupons} />;

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="pb-6 border-b border-white/10">
        <span className="inline-flex items-center gap-1.5 text-[11px] uppercase tracking-[0.22em] text-[#E8B84B] font-semibold">
          <Sparkles className="w-3.5 h-3.5" /> Demo Promotions
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mt-1.5">
          Offers & Privilege Codes
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1">
          Apply any active promo code during Checkout. Discounts are verified server-side.
        </p>
      </div>

      {coupons.length === 0 ? (
        <div className="p-12 rounded-3xl bg-[#0E1016] border border-white/10 text-center text-[#9CA3AF]">
          No active promo codes available right now.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {coupons.map((c) => (
            <div
              key={c._id}
              className="rounded-3xl bg-[#0E1016] border border-[#E8B84B]/25 hover:border-[#E8B84B]/50 p-6 sm:p-7 flex flex-col justify-between gap-6 shadow-cine-card transition"
            >
              <div>
                <div className="flex items-center justify-between mb-4">
                  <span className="p-2.5 rounded-2xl bg-[#E50914]/15 text-[#E50914]">
                    <Tag className="w-5 h-5" />
                  </span>
                  <span className="text-xs px-3 py-1 rounded-full bg-[#29C77A]/15 text-[#29C77A] font-semibold">
                    {c.discountType === 'percentage' ? `${c.discountValue}% OFF` : `₹${c.discountValue} OFF`}
                  </span>
                </div>
                <h2 className="font-display text-2xl font-bold text-white tracking-wide">{c.code}</h2>
                <p className="text-sm text-[#9CA3AF] mt-2 leading-relaxed">{c.description}</p>
                <p className="text-xs text-[#9CA3AF] mt-4">
                  Min. order: ₹{c.minAmount} • Valid until{' '}
                  {new Date(c.expiryDate).toLocaleDateString('en-IN')}
                </p>
              </div>
              <button
                type="button"
                onClick={() => copyCode(c.code)}
                className="w-full py-3 rounded-full bg-[#07070A] hover:bg-white/10 border border-white/15 text-sm font-semibold text-[#E8B84B] inline-flex items-center justify-center gap-2 transition"
              >
                {copiedCode === c.code ? <Check className="w-4 h-4 text-[#29C77A]" /> : <Copy className="w-4 h-4" />}
                {copiedCode === c.code ? 'Copied!' : `Copy ${c.code}`}
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

import { useState } from 'react';
import { Link } from 'react-router-dom';
import { User, Save, Ticket, Heart, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp, DEMO_CITIES } from '../context/AppContext';

export default function ProfilePage() {
  const { user, isAdmin, updateProfile } = useAuth();
  const { addToast, setCity } = useApp();

  const [form, setForm] = useState({
    name: user?.name || '',
    phone: user?.phone || '',
    preferredCity: user?.preferredCity || 'Chennai',
    profileImage: user?.profileImage || '',
  });
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.name.trim().length < 2) {
      addToast('Name must be at least 2 characters.', 'error');
      return;
    }
    setSaving(true);
    try {
      await updateProfile(form);
      setCity(form.preferredCity);
      addToast('Profile settings saved!', 'success');
    } catch (err) {
      addToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5 pb-6 border-b border-white/10">
        <div className="flex items-center gap-5">
          <div className="w-16 h-16 rounded-2xl bg-[#E50914]/15 border border-[#E8B84B]/40 overflow-hidden flex items-center justify-center">
            {user?.profileImage ? (
              <img src={user.profileImage} alt={user.name} className="w-full h-full object-cover" />
            ) : (
              <User className="w-7 h-7 text-[#E8B84B]" />
            )}
          </div>
          <div>
            <h1 className="font-display text-3xl font-bold text-white">{user?.name}</h1>
            <p className="text-sm text-[#9CA3AF]">{user?.email}</p>
            <span className="inline-block mt-1.5 px-2.5 py-0.5 rounded-full bg-[#0E1016] border border-white/10 text-[10px] font-semibold tracking-wider uppercase text-[#E8B84B]">
              {user?.role} account
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-2.5">
          <Link
            to="/my-bookings"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0E1016] border border-white/15 text-xs font-semibold text-white hover:border-[#E8B84B]/50 transition"
          >
            <Ticket className="w-4 h-4 text-[#E50914]" /> My Bookings
          </Link>
          <Link
            to="/favorites"
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#0E1016] border border-white/15 text-xs font-semibold text-white hover:border-[#E8B84B]/50 transition"
          >
            <Heart className="w-4 h-4 text-[#E8B84B]" /> Watchlist
          </Link>
          {isAdmin && (
            <Link
              to="/admin"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#E8B84B] text-[#07070A] text-xs font-bold transition"
            >
              <ShieldCheck className="w-4 h-4" /> Admin Console
            </Link>
          )}
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-3xl bg-[#0E1016] border border-white/10 p-6 sm:p-8 space-y-6 shadow-cine-card"
      >
        <h2 className="font-display text-xl font-bold text-white">Account Settings</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label htmlFor="prof-name" className="block text-xs text-[#9CA3AF] mb-1.5">Full Name</label>
            <input
              id="prof-name"
              type="text"
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
            />
          </div>
          <div>
            <label htmlFor="prof-phone" className="block text-xs text-[#9CA3AF] mb-1.5">Phone Number</label>
            <input
              id="prof-phone"
              type="tel"
              value={form.phone}
              onChange={(e) => setForm({ ...form, phone: e.target.value })}
              className="w-full px-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
            />
          </div>
          <div>
            <label htmlFor="prof-city" className="block text-xs text-[#9CA3AF] mb-1.5">Preferred City</label>
            <select
              id="prof-city"
              value={form.preferredCity}
              onChange={(e) => setForm({ ...form, preferredCity: e.target.value })}
              className="w-full px-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
            >
              {DEMO_CITIES.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="prof-img" className="block text-xs text-[#9CA3AF] mb-1.5">Avatar URL</label>
            <input
              id="prof-img"
              type="text"
              value={form.profileImage}
              onChange={(e) => setForm({ ...form, profileImage: e.target.value })}
              placeholder="/images/avatars/aarav.svg"
              className="w-full px-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#E50914] hover:bg-[#B80710] disabled:opacity-50 text-white text-sm font-semibold shadow-cine-glow transition"
        >
          <Save className="w-4 h-4" />
          {saving ? 'Saving...' : 'Save Changes'}
        </button>
      </form>
    </div>
  );
}

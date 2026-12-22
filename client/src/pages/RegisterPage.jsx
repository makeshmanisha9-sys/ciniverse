import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { UserPlus, User, Mail, Lock } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';

export default function RegisterPage() {
  const { register } = useAuth();
  const { addToast, city } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.name.trim().length < 2) {
      setError('Full name must be at least 2 characters.');
      return;
    }
    if (!form.email.includes('@')) {
      setError('Please enter a valid email address.');
      return;
    }
    if (form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await register({
        name: form.name.trim(),
        email: form.email.trim(),
        password: form.password,
        preferredCity: city,
      });
      addToast(`Welcome to CINEVERSE, ${user.name}!`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-14 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,rgba(232,184,75,0.1),transparent_60%)]" />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md rounded-3xl bg-[#0E1016]/90 backdrop-blur-xl border border-white/10 p-8 sm:p-10 shadow-cine-card space-y-6"
      >
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#E50914]/15 border border-[#E50914]/30 text-[#E50914] flex items-center justify-center mb-3">
            <UserPlus className="w-5 h-5" />
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E8B84B]">
            Join CINEVERSE
          </span>
          <h1 className="font-display text-3xl font-bold text-white">Create Account</h1>
          <p className="text-xs text-[#9CA3AF]">Unlock instant digital tickets & 3D snack pre-orders.</p>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="reg-name" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
              Full Name
            </label>
            <div className="relative">
              <User className="w-4 h-4 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="reg-name"
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Aarav Krishnan"
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="reg-email"
                type="email"
                required
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="you@example.com"
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-pass" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
              Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="reg-pass"
                type="password"
                required
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Minimum 6 characters"
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="reg-cpass" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="reg-cpass"
                type="password"
                required
                value={form.confirmPassword}
                onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
                placeholder="Re-enter password"
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-full bg-[#E50914] hover:bg-[#B80710] disabled:opacity-50 text-white text-sm font-semibold shadow-cine-glow transition active:scale-95"
          >
            {submitting ? 'Creating Account...' : 'Create Account'}
          </button>
        </form>

        <p className="text-center text-xs text-[#9CA3AF]">
          Already have an account?{' '}
          <Link to="/login" state={{ from: redirectTo }} className="text-[#E8B84B] font-semibold hover:underline">
            Sign In
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

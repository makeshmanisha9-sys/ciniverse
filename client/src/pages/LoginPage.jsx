import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { LogIn, Mail, Lock, Sparkles, KeyRound } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useApp } from '../context/AppContext';
import { authAPI } from '../services/api';

export default function LoginPage() {
  const { login } = useAuth();
  const { addToast, serverCapabilities } = useApp();
  const navigate = useNavigate();
  const location = useLocation();
  const redirectTo = location.state?.from || '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [forgotOpen, setForgotOpen] = useState(false);
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotMsg, setForgotMsg] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (!email.includes('@') || password.length < 6) {
      setError('Please enter a valid email and password (minimum 6 characters).');
      return;
    }
    setSubmitting(true);
    try {
      const user = await login(email.trim(), password);
      addToast(`Welcome back, ${user.name}!`, 'success');
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const fillDemo = (role) => {
    if (role === 'admin') {
      setEmail('admin@cineverse.demo');
      setPassword('Admin@123');
    } else {
      setEmail('aarav@cineverse.demo');
      setPassword('Cineverse@123');
    }
  };

  const handleForgotSubmit = async (e) => {
    e.preventDefault();
    try {
      const res = await authAPI.forgotPassword(forgotEmail);
      setForgotMsg(res.message);
    } catch (err) {
      setForgotMsg(err.message);
    }
  };

  return (
    <div className="min-h-[82vh] flex items-center justify-center px-4 py-14 relative overflow-hidden">
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_top,rgba(229,9,20,0.12),transparent_60%)]" />
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        className="relative w-full max-w-md rounded-3xl bg-[#0E1016]/90 backdrop-blur-xl border border-white/10 p-8 sm:p-10 shadow-cine-card space-y-6"
      >
        <div className="text-center space-y-2">
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#E50914]/15 border border-[#E50914]/30 text-[#E50914] flex items-center justify-center mb-3">
            <LogIn className="w-5 h-5" />
          </div>
          <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E8B84B]">
            Member Access
          </span>
          <h1 className="font-display text-3xl font-bold text-white">Sign In</h1>
          <p className="text-xs text-[#9CA3AF]">
            Access your tickets, saved watchlist, and 3D concession orders.
          </p>
        </div>

        {/* Demo Quick Fill */}
        <div className="p-4 rounded-2xl bg-[#07070A] border border-[#E8B84B]/25 space-y-2.5">
          <p className="text-[11px] font-semibold text-[#E8B84B] flex items-center gap-1.5">
            <Sparkles className="w-3.5 h-3.5" /> Demo Accounts (Quick Fill)
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => fillDemo('user')}
              className="py-2 px-3 rounded-full bg-[#141720] hover:bg-white/10 border border-white/10 text-xs font-medium text-white transition"
            >
              Demo Customer
            </button>
            <button
              type="button"
              onClick={() => fillDemo('admin')}
              className="py-2 px-3 rounded-full bg-[#141720] hover:bg-white/10 border border-[#E8B84B]/25 text-xs font-medium text-[#E8B84B] transition"
            >
              Demo Admin
            </button>
          </div>
        </div>

        {error && (
          <div className="p-3.5 rounded-2xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-xs text-[#EF4444]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="login-email" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">
              Email Address
            </label>
            <div className="relative">
              <Mail className="w-4 h-4 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="login-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="login-password" className="text-xs font-medium text-[#9CA3AF]">
                Password
              </label>
              <button
                type="button"
                onClick={() => setForgotOpen((v) => !v)}
                className="text-[11px] text-[#E8B84B] hover:underline"
              >
                Forgot password?
              </button>
            </div>
            <div className="relative">
              <Lock className="w-4 h-4 text-[#9CA3AF] absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                id="login-password"
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full pl-11 pr-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full py-3.5 rounded-full bg-[#E50914] hover:bg-[#B80710] disabled:opacity-50 text-white text-sm font-semibold shadow-cine-glow transition active:scale-95"
          >
            {submitting ? 'Signing In...' : 'Sign In'}
          </button>
        </form>

        {/* Google Login Status */}
        <div className="pt-3 border-t border-white/10">
          {serverCapabilities.googleAuthConfigured ? (
            <button
              type="button"
              onClick={() => addToast('Use Google Sign-In credential flow when OAuth script is loaded.', 'info')}
              className="w-full py-2.5 rounded-full bg-[#07070A] border border-white/15 text-xs font-semibold text-white hover:border-white/30 transition"
            >
              Continue with Google
            </button>
          ) : (
            <p className="text-[11px] text-center text-[#9CA3AF]">
              Google Sign-In activates automatically when <code>GOOGLE_CLIENT_ID</code> is configured.
            </p>
          )}
        </div>

        {/* Forgot Password Panel */}
        {forgotOpen && (
          <form onSubmit={handleForgotSubmit} className="p-4 rounded-2xl bg-[#07070A] border border-white/10 space-y-3">
            <p className="text-xs font-semibold text-white flex items-center gap-1.5">
              <KeyRound className="w-3.5 h-3.5 text-[#E8B84B]" /> Reset Password
            </p>
            <input
              type="email"
              required
              value={forgotEmail}
              onChange={(e) => setForgotEmail(e.target.value)}
              placeholder="Enter registered email"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#0E1016] border border-white/10 text-xs text-white"
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-full bg-[#E8B84B] text-[#07070A] text-xs font-bold"
            >
              Request Reset
            </button>
            {forgotMsg && <p className="text-[11px] text-[#29C77A]">{forgotMsg}</p>}
          </form>
        )}

        <p className="text-center text-xs text-[#9CA3AF]">
          New to CINEVERSE?{' '}
          <Link to="/register" state={{ from: redirectTo }} className="text-[#E8B84B] font-semibold hover:underline">
            Create an account
          </Link>
        </p>
      </motion.div>
    </div>
  );
}

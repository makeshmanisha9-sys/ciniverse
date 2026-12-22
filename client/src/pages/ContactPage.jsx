import { useState } from 'react';
import { Mail, Phone, MapPin, Send } from 'lucide-react';
import { useApp } from '../context/AppContext';

export default function ContactPage() {
  const { addToast } = useApp();
  const [form, setForm] = useState({ name: '', email: '', message: '' });
  const [sent, setSent] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!form.name.trim() || !form.email.includes('@') || form.message.trim().length < 10) {
      addToast('Please enter your name, valid email, and at least 10 characters.', 'error');
      return;
    }
    setSent(true);
    addToast('Inquiry logged locally (demo concierge mode).', 'success');
    setForm({ name: '', email: '', message: '' });
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 grid grid-cols-1 md:grid-cols-12 gap-8">
      <div className="md:col-span-5 space-y-5">
        <span className="text-[11px] font-semibold uppercase tracking-[0.22em] text-[#E8B84B]">
          Concierge Desk
        </span>
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-white">Contact CINEVERSE</h1>
        <p className="text-sm text-[#9CA3AF] leading-relaxed">
          Questions about group bookings, auditorium accessibility, or concession pre-orders?
        </p>
        <div className="space-y-3 text-sm text-[#9CA3AF] pt-2">
          <p className="flex items-center gap-2.5"><MapPin className="w-4 h-4 text-[#E50914]" /> Royapettah, Chennai 600014</p>
          <p className="flex items-center gap-2.5"><Phone className="w-4 h-4 text-[#E8B84B]" /> +91 44 4000 2026 (Demo)</p>
          <p className="flex items-center gap-2.5"><Mail className="w-4 h-4 text-[#29C77A]" /> concierge@cineverse.demo</p>
        </div>
      </div>

      <form
        onSubmit={handleSubmit}
        className="md:col-span-7 p-6 sm:p-8 rounded-3xl bg-[#0E1016] border border-white/10 space-y-4 shadow-cine-card"
      >
        {sent && (
          <div className="p-3.5 rounded-2xl bg-[#29C77A]/15 border border-[#29C77A]/30 text-xs text-[#29C77A]">
            Thank you! Your message has been recorded in this demo session.
          </div>
        )}
        <div>
          <label htmlFor="contact-name" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Full Name</label>
          <input
            id="contact-name"
            type="text"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            required
            className="w-full px-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
          />
        </div>
        <div>
          <label htmlFor="contact-email" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Email Address</label>
          <input
            id="contact-email"
            type="email"
            value={form.email}
            onChange={(e) => setForm({ ...form, email: e.target.value })}
            required
            className="w-full px-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
          />
        </div>
        <div>
          <label htmlFor="contact-msg" className="block text-xs font-medium text-[#9CA3AF] mb-1.5">Message</label>
          <textarea
            id="contact-msg"
            rows={4}
            value={form.message}
            onChange={(e) => setForm({ ...form, message: e.target.value })}
            required
            className="w-full px-4 py-3 rounded-2xl bg-[#07070A] border border-white/10 text-sm text-white focus:outline-none focus:border-[#E8B84B]"
          />
        </div>
        <button
          type="submit"
          className="inline-flex items-center gap-2 px-7 py-3 rounded-full bg-[#E50914] hover:bg-[#B80710] text-white text-sm font-semibold shadow-cine-glow transition"
        >
          <Send className="w-4 h-4" /> Send Message
        </button>
      </form>
    </div>
  );
}

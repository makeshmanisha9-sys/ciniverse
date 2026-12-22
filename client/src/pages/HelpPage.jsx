import { useState } from 'react';
import { ChevronDown, HelpCircle } from 'lucide-react';

const FAQS = [
  {
    q: 'Are showtimes and payments real or simulated?',
    a: 'By default, CINEVERSE runs in Chennai Demo Mode with simulated auditorium inventory and server-signed test payments so you can test the entire booking journey without spending real money. If Razorpay test keys are added in server/.env, Razorpay Test Checkout is used automatically.',
  },
  {
    q: 'How long are selected seats held?',
    a: 'Selected seats are atomically held for 10 minutes while you browse the 3D Food Counter and complete checkout. If the timer expires, seats automatically return to available inventory.',
  },
  {
    q: 'How are Seat Quality Scores (0–100) calculated?',
    a: 'Scores combine estimated distance from the screen, horizontal centering, viewing angle, row elevation, and group adjacency using configurable estimated auditorium dimensions.',
  },
  {
    q: 'What happens if my device does not support WebGL for 3D?',
    a: 'Both the Seat Selection and Food Counter experiences include automatic WebGL detection and reduced-motion support, gracefully falling back to interactive 2D controls while keeping full ordering functionality.',
  },
];

export default function HelpPage() {
  const [openIdx, setOpenIdx] = useState(0);

  return (
    <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
      <div className="flex items-center gap-2 text-[#E8B84B] text-[11px] uppercase tracking-[0.22em] font-semibold mb-2">
        <HelpCircle className="w-4 h-4" /> Support
      </div>
      <h1 className="font-display text-3xl sm:text-4xl font-bold text-white mb-8">
        Frequently Asked Questions
      </h1>

      <div className="space-y-3">
        {FAQS.map((item, idx) => {
          const open = openIdx === idx;
          return (
            <div key={item.q} className="rounded-3xl bg-[#0E1016] border border-white/10 overflow-hidden">
              <button
                type="button"
                onClick={() => setOpenIdx(open ? -1 : idx)}
                aria-expanded={open}
                className="w-full px-6 py-5 text-left flex items-center justify-between gap-4 text-white font-semibold"
              >
                <span>{item.q}</span>
                <ChevronDown className={`w-5 h-5 text-[#E8B84B] transition-transform shrink-0 ${open ? 'rotate-180' : ''}`} />
              </button>
              {open && <div className="px-6 pb-5 text-sm text-[#9CA3AF] leading-relaxed">{item.a}</div>}
            </div>
          );
        })}
      </div>
    </div>
  );
}

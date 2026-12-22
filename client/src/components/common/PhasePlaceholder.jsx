import { Link } from 'react-router-dom';

export default function PhasePlaceholder({ title }) {
  return (
    <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-4">
      <h1 className="font-display text-3xl text-white">{title}</h1>
      <p className="text-sm text-[#A5A8B2]">Module initializing in upcoming build phase.</p>
      <Link to="/" className="inline-block px-5 py-2.5 rounded-xl bg-[#D71935] text-white text-sm font-semibold">
        Return Home
      </Link>
    </div>
  );
}

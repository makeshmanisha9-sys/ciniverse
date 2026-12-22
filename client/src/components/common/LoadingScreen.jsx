import { Film } from 'lucide-react';

export default function LoadingScreen({ label = 'Loading CINEVERSE...' }) {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center gap-4 px-4">
      <div className="relative flex items-center justify-center w-14 h-14 rounded-full glass-panel border border-[#E8B84B]/30">
        <Film className="w-6 h-6 text-[#E50914] animate-pulse" />
        <span className="absolute inset-0 rounded-full border-2 border-transparent border-t-[#E8B84B] animate-spin" />
      </div>
      <p className="text-sm text-[#9CA3AF] tracking-wide">{label}</p>
    </div>
  );
}

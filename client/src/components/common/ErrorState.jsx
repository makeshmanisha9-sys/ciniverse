import { AlertTriangle, RefreshCw } from 'lucide-react';

export default function ErrorState({ title = 'Unable to load content', message, onRetry }) {
  return (
    <div className="max-w-lg mx-auto my-14 p-8 rounded-2xl bg-[#181B24] border border-[#EF4444]/30 text-center">
      <div className="w-12 h-12 mx-auto mb-4 rounded-full bg-[#EF4444]/15 flex items-center justify-center">
        <AlertTriangle className="w-6 h-6 text-[#EF4444]" />
      </div>
      <h2 className="font-display text-xl text-white mb-2">{title}</h2>
      <p className="text-sm text-[#A5A8B2] mb-6">{message || 'Please check your connection and try again.'}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#D71935] hover:bg-[#B8132B] text-white text-sm font-semibold transition"
        >
          <RefreshCw className="w-4 h-4" />
          Try Again
        </button>
      )}
    </div>
  );
}

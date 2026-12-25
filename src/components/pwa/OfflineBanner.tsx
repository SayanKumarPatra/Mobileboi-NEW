import { RefreshCw, WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/useOnlineStatus.ts';

export function OfflineBanner() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="alert"
      className="fixed inset-x-3 top-3 z-[60] mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[#BA1A1A]/30 bg-[#0B192C] px-4 py-3 text-white shadow-[0_12px_28px_rgba(0,0,0,0.28)]"
    >
      <div className="flex items-center gap-2.5">
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[#BA1A1A]/20 text-[#FCA5A5]">
          <WifiOff className="h-4 w-4" />
        </span>
        <div>
          <p className="text-sm font-bold leading-snug">ইন্টারনেট সংযোগ নেই</p>
          <p className="text-[11px] text-white/70">সংরক্ষিত তথ্য দিয়ে অফলাইনে দেখানো হচ্ছে</p>
        </div>
      </div>
      <button
        type="button"
        onClick={() => window.location.reload()}
        className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg bg-white/15 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/25"
      >
        <RefreshCw className="h-3.5 w-3.5" />
        <span>আবার চেষ্টা করুন</span>
      </button>
    </div>
  );
}

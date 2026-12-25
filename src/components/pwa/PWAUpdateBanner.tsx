import { RefreshCw, X } from 'lucide-react';
import { useRegisterSW } from 'virtual:pwa-register/react';

function ProductionPWAUpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error) {
      console.error('PWA registration error:', error);
    },
  });

  if (!needRefresh) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed inset-x-3 bottom-[calc(72px+env(safe-area-inset-bottom))] z-50 mx-auto flex max-w-md items-center justify-between gap-3 rounded-2xl border border-[#C4A46B]/40 bg-[#102447] px-4 py-3 text-white shadow-[0_12px_32px_rgba(11,25,44,0.35)] md:bottom-5"
    >
      <div className="min-w-0">
        <p className="text-sm font-bold leading-snug">নতুন আপডেট উপলব্ধ</p>
        <p className="text-xs text-white/75">সর্বশেষ সুবিধা পেতে এখনই আপডেট করুন।</p>
      </div>
      <div className="flex shrink-0 items-center gap-1.5">
        <button
          type="button"
          onClick={() => void updateServiceWorker(true)}
          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-xl bg-[#C4A46B] px-3 text-xs font-bold text-[#0B192C] transition-colors hover:bg-[#D5B982]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>এখন আপডেট করুন</span>
        </button>
        <button
          type="button"
          onClick={() => setNeedRefresh(false)}
          aria-label="পরে করুন"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/70 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function PWAUpdateBanner() {
  if (!import.meta.env.PROD) return null;
  return <ProductionPWAUpdateBanner />;
}

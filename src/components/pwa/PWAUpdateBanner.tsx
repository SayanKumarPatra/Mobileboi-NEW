import { ArrowUp, Clock, RefreshCw, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';

const LOGO_SRC = '/assets/aistudio/MB_LOGO__526c0376.png';
const LOGO_WEBP = '/assets/aistudio/logo-icon.webp';
const EXIT_DURATION_MS = 250;

function UpdateIllustration() {
  const [logoFailed, setLogoFailed] = useState(false);

  return (
    <div
      aria-hidden="true"
      className="relative flex h-[92px] w-[86px] shrink-0 items-center justify-center min-[375px]:h-[100px] min-[375px]:w-[104px]"
    >
      {/* Subtle organic navy shapes matching reference depth (no glow/neon) */}
      <span className="absolute top-[22px] left-0 h-[36px] w-[52px] -rotate-[18deg] rounded-full bg-[#1C3861]/70" />
      <span className="absolute right-[2px] bottom-[12px] h-[38px] w-[56px] -rotate-[22deg] rounded-full bg-[#24446F]/60" />

      {/* Subtle golden four-point sparkles */}
      <svg
        viewBox="0 0 16 16"
        className="absolute top-[10px] left-[4px] h-[11px] w-[11px] text-[#C4A56B]"
        fill="currentColor"
      >
        <path d="M8 0c.5 4.2 3.8 7.5 8 8-4.2.5-7.5 3.8-8 8-.5-4.2-3.8-7.5-8-8 4.2-.5 7.5-3.8 8-8Z" />
      </svg>
      <svg
        viewBox="0 0 16 16"
        className="absolute right-[3px] bottom-[10px] h-[9px] w-[9px] text-[#C4A56B]"
        fill="currentColor"
      >
        <path d="M8 0c.5 4.2 3.8 7.5 8 8-4.2.5-7.5 3.8-8 8-.5-4.2-3.8-7.5-8-8 4.2-.5 7.5-3.8 8-8Z" />
      </svg>

      {/* Tilted smartphone body with muted golden bezel */}
      <div className="relative flex h-[78px] w-[48px] -rotate-[6deg] flex-col items-center justify-between rounded-[11px] border-[2.5px] border-[#C4A56B] bg-[#0B1B38] p-1 shadow-[0_8px_18px_rgba(6,14,30,0.45)] min-[375px]:h-[84px] min-[375px]:w-[52px]">
        {/* Top speaker notch */}
        <span className="h-[2.5px] w-[14px] rounded-full bg-[#C4A56B]/85" />

        {/* Real Mobile Boi logo inside screen */}
        <div className="flex flex-1 flex-col items-center justify-center gap-1">
          {!logoFailed ? (
            <picture className="block">
              <source srcSet={LOGO_WEBP} type="image/webp" />
              <img
                src={LOGO_SRC}
                alt=""
                width={256}
                height={224}
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setLogoFailed(true)}
                className="h-[22px] w-auto object-contain min-[375px]:h-[25px]"
              />
            </picture>
          ) : (
            <span className="text-[11px] font-bold leading-none tracking-wide text-white">
              MB
            </span>
          )}
          <RefreshCw className="h-[18px] w-[18px] text-white/95" strokeWidth={2.2} />
        </div>

        {/* Bottom home indicator */}
        <span className="h-[2px] w-[14px] rounded-full bg-white/30" />
      </div>

      {/* Muted golden circular upward-arrow update badge */}
      <span className="absolute right-[6px] bottom-[8px] flex h-[30px] w-[30px] items-center justify-center rounded-full border-2 border-[#102446] bg-[#C4A56B] text-[#102446] shadow-[0_4px_10px_rgba(6,14,30,0.38)] min-[375px]:right-[9px] min-[375px]:h-[33px] min-[375px]:w-[33px]">
        <ArrowUp className="h-[16px] w-[16px] min-[375px]:h-[17px] min-[375px]:w-[17px]" strokeWidth={2.6} />
      </span>
    </div>
  );
}

function ProductionPWAUpdateBanner() {
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({
    onRegisterError(error) {
      console.error('PWA registration error:', error);
    },
  });

  const [mounted, setMounted] = useState(needRefresh);
  const [visible, setVisible] = useState(false);
  const exitTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (exitTimerRef.current !== null) {
      window.clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    if (rafRef.current !== null) {
      window.cancelAnimationFrame(rafRef.current);
      rafRef.current = null;
    }

    if (needRefresh) {
      setMounted(true);
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = window.requestAnimationFrame(() => {
          setVisible(true);
        });
      });
    } else {
      setVisible(false);
      exitTimerRef.current = window.setTimeout(() => {
        setMounted(false);
      }, EXIT_DURATION_MS);
    }

    return () => {
      if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
      if (rafRef.current !== null) window.cancelAnimationFrame(rafRef.current);
    };
  }, [needRefresh]);

  const handleDismiss = () => {
    if (!visible && !needRefresh) return;
    setVisible(false);
    if (exitTimerRef.current !== null) window.clearTimeout(exitTimerRef.current);
    exitTimerRef.current = window.setTimeout(() => {
      setNeedRefresh(false);
      setMounted(false);
    }, EXIT_DURATION_MS);
  };

  if (!mounted) return null;

  return (
    <aside
      role="status"
      aria-live="polite"
      aria-label="নতুন আপডেট উপলব্ধ"
      className="pointer-events-none fixed inset-x-[10px] bottom-[calc(80px+env(safe-area-inset-bottom))] z-50 mx-auto max-w-[440px] md:bottom-5"
    >
      <div
        className={`pointer-events-auto relative rounded-[26px] border border-white/12 bg-[#102446] px-3.5 pt-2.5 pb-3.5 text-white shadow-[0_14px_36px_rgba(6,14,30,0.42)] min-[375px]:px-4 min-[375px]:pb-4 motion-reduce:transition-none ${
          visible
            ? 'translate-y-0 transition-transform duration-[350ms] ease-out'
            : 'translate-y-[calc(100%+110px)] transition-transform duration-[250ms] ease-in'
        }`}
      >
        {/* Top center drag handle */}
        <div
          aria-hidden="true"
          className="mx-auto mb-2 h-[4px] w-[42px] rounded-full bg-[#7A8EA8]/75"
        />

        {/* Top right close button with 44px touch target */}
        <button
          type="button"
          onClick={handleDismiss}
          aria-label="বন্ধ করুন"
          className="absolute top-1.5 right-1.5 inline-flex h-[44px] w-[44px] items-center justify-center rounded-full text-white/85 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#C4A56B]"
        >
          <span className="flex h-[28px] w-[28px] items-center justify-center rounded-full bg-white/12 transition-colors hover:bg-white/20">
            <X className="h-[15px] w-[15px]" strokeWidth={2.2} />
          </span>
        </button>

        {/* Main content: Illustration | Divider | Text */}
        <div className="flex items-center gap-3 pr-7 min-[375px]:gap-3.5 min-[375px]:pr-8">
          <UpdateIllustration />

          <span
            aria-hidden="true"
            className="h-[78px] w-[1px] shrink-0 bg-white/20"
          />

          <div className="min-w-0 flex-1">
            <h2 className="text-[17px] font-bold leading-[1.28] text-white min-[375px]:text-[19px]">
              নতুন আপডেট উপলব্ধ
            </h2>
            <p className="mt-1.5 text-[12px] leading-[1.48] text-[#CBD5E1] min-[375px]:text-[13px]">
              সর্বশেষ সুবিধা, উন্নত পারফরম্যান্স এবং নতুন ফিচার পেতে এখনই আপডেট করুন।
            </p>
          </div>
        </div>

        {/* Action buttons: side-by-side pills, >=44px touch target */}
        <div className="mt-3.5 grid grid-cols-2 gap-2.5">
          <button
            type="button"
            onClick={() => void updateServiceWorker(true)}
            className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-full bg-[#C4A56B] px-2.5 text-[12px] font-bold whitespace-nowrap text-[#102446] transition-colors hover:bg-[#CEB17A] active:scale-[0.98] min-[360px]:px-3 min-[360px]:text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
          >
            <RefreshCw className="h-[16px] w-[16px] shrink-0" strokeWidth={2.2} />
            <span className="truncate">এখন আপডেট করুন</span>
          </button>

          <button
            type="button"
            onClick={handleDismiss}
            className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-full border border-[#CBD5E1]/55 bg-transparent px-2.5 text-[12px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-white/10 active:scale-[0.98] min-[360px]:px-3 min-[360px]:text-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4A56B]"
          >
            <Clock className="h-[15px] w-[15px] shrink-0" strokeWidth={2.1} />
            <span className="truncate">পরে মনে করিয়ে দিন</span>
          </button>
        </div>
      </div>
    </aside>
  );
}

export function PWAUpdateBanner() {
  if (!import.meta.env.PROD) return null;
  return <ProductionPWAUpdateBanner />;
}

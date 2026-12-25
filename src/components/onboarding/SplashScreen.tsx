import { useEffect, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
}

export function SplashScreen({ onFinish }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const exitTimer = window.setTimeout(() => setExiting(true), 1850);
    const doneTimer = window.setTimeout(() => onFinish(), 2200);
    return () => {
      window.clearTimeout(exitTimer);
      window.clearTimeout(doneTimer);
    };
  }, [onFinish]);

  return (
    <div
      className={`fixed inset-0 z-[100] flex flex-col items-center justify-center overflow-hidden bg-gradient-to-b from-[#17365D] via-[#102447] to-[#0B192C] text-white transition-opacity duration-350 ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      role="presentation"
      aria-label="MOBILE BOI লোড হচ্ছে"
    >
      {/* Subtle book-page corner curves matching Splash Reference */}
      <svg
        aria-hidden="true"
        viewBox="0 0 320 140"
        fill="none"
        className="pointer-events-none absolute top-0 left-0 h-28 w-64 opacity-90 sm:h-36 sm:w-80"
      >
        <path
          d="M0 0H210C150 28 70 40 0 118V0Z"
          fill="url(#topPageGrad)"
          fillOpacity="0.92"
        />
        <defs>
          <linearGradient id="topPageGrad" x1="0" y1="0" x2="180" y2="100">
            <stop stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#CBD5E1" stopOpacity="0.3" />
          </linearGradient>
        </defs>
      </svg>

      <svg
        aria-hidden="true"
        viewBox="0 0 360 160"
        fill="none"
        className="pointer-events-none absolute right-0 bottom-0 h-32 w-72 opacity-90 sm:h-40 sm:w-96"
      >
        <path
          d="M360 160H120C205 128 285 92 360 18V160Z"
          fill="url(#bottomPageGrad)"
          fillOpacity="0.92"
        />
        <defs>
          <linearGradient id="bottomPageGrad" x1="360" y1="160" x2="160" y2="60">
            <stop stopColor="#FFFFFF" />
            <stop offset="1" stopColor="#94A3B8" stopOpacity="0.25" />
          </linearGradient>
        </defs>
      </svg>

      {/* Center Official Logo Reveal Sequence */}
      <div className="animate-mb-bg relative z-10 flex flex-col items-center px-6 text-center">
        <div className="animate-mb-logo relative overflow-hidden rounded-2xl">
          <img
            src="/assets/aistudio/MB_LOGO__526c0376.png"
            alt="MOBILE BOI Official Logo"
            referrerPolicy="no-referrer"
            className="h-32 w-auto object-contain sm:h-40"
          />
        </div>

        {/* Hairline open-book divider */}
        <div className="animate-mb-tagline mt-5 flex items-center gap-3 opacity-85">
          <span className="h-[1px] w-12 bg-white/35" />
          <svg
            aria-hidden="true"
            viewBox="0 0 36 18"
            fill="none"
            className="h-4 w-9 text-[#C4A46B]"
          >
            <path
              d="M2 15C7 10 13 10 18 14C23 10 29 10 34 15V4C29 1 23 1 18 5C13 1 7 1 2 4V15Z"
              stroke="currentColor"
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
          <span className="h-[1px] w-12 bg-white/35" />
        </div>

        <p className="animate-mb-tagline mt-3 text-[18px] font-medium tracking-wide text-white/95 sm:text-[20px]">
          জ্ঞানের জগৎ, এখন আপনার হাতে
        </p>

        {/* Subtle progress bar */}
        <div className="animate-mb-tagline mt-10 w-52">
          <p className="text-xs font-medium text-white/70">প্রস্তুত হচ্ছে...</p>
          <div className="mt-2.5 h-1.5 overflow-hidden rounded-full bg-white/20">
            <div className="animate-mb-progress h-full w-full rounded-full bg-white" />
          </div>
        </div>
      </div>
    </div>
  );
}

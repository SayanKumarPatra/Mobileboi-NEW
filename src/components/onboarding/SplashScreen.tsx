import { useEffect, useRef, useState } from 'react';

interface SplashScreenProps {
  onFinish: () => void;
  /** Real app initialization signal (e.g. Firebase auth check finished) */
  isReady?: boolean;
}

const SPLASH_LOGO_SRC = '/assets/aistudio/20261226_184646_2b97065f.png';
const SPLASH_LOGO_WEBP = '/assets/aistudio/logo-splash.webp';
const INTRO_DURATION_MS = 3850;
const REDUCED_MOTION_DURATION_MS = 2000;
const EXIT_DURATION_MS = 230;
const MAX_WAIT_SAFETY_MS = 6500;

export function SplashScreen({ onFinish, isReady = true }: SplashScreenProps) {
  const [introDone, setIntroDone] = useState(false);
  const [safetyDone, setSafetyDone] = useState(false);
  const [exiting, setExiting] = useState(false);
  const finishedRef = useRef(false);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const introTimer = window.setTimeout(
      () => setIntroDone(true),
      prefersReduced ? REDUCED_MOTION_DURATION_MS : INTRO_DURATION_MS
    );
    const safetyTimer = window.setTimeout(() => setSafetyDone(true), MAX_WAIT_SAFETY_MS);
    return () => {
      window.clearTimeout(introTimer);
      window.clearTimeout(safetyTimer);
    };
  }, []);

  const canExit = introDone && (isReady || safetyDone);

  useEffect(() => {
    if (!canExit || finishedRef.current) return;
    setExiting(true);
    const doneTimer = window.setTimeout(() => {
      if (!finishedRef.current) {
        finishedRef.current = true;
        onFinish();
      }
    }, EXIT_DURATION_MS);
    return () => window.clearTimeout(doneTimer);
  }, [canExit, onFinish]);

  const isWaitingForApp = introDone && !isReady && !safetyDone;

  return (
    <div
      className={`fixed inset-0 z-[100] flex h-[100dvh] w-full flex-col items-center justify-center overflow-hidden bg-[radial-gradient(ellipse_at_50%_40%,#183657_0%,#112744_55%,#0D1B30_100%)] text-white transition-opacity duration-[230ms] ease-out motion-reduce:duration-200 ${
        exiting ? 'pointer-events-none opacity-0' : 'opacity-100'
      }`}
      role="presentation"
      aria-label="MOBILE BOI"
    >
      {/* Ultra-subtle curved background lines that never compete with the logo */}
      <svg
        aria-hidden="true"
        viewBox="0 0 430 900"
        preserveAspectRatio="xMidYMid slice"
        fill="none"
        className="pointer-events-none absolute inset-0 h-full w-full"
      >
        <path
          d="M-60 190C90 95 250 120 490 25"
          stroke="#DBC18A"
          strokeOpacity="0.06"
          strokeWidth="1.2"
        />
        <path
          d="M-50 740C120 650 280 680 495 570"
          stroke="#FFFFFF"
          strokeOpacity="0.05"
          strokeWidth="1.2"
        />
      </svg>

      {/* Center Signature Brand Reveal */}
      <div className="relative z-10 flex flex-col items-center px-6 text-center">
        {/* Stage combining Book Opening (0–300ms+) and Original White Logo Reveal (300–800ms) */}
        <div className="relative flex items-center justify-center">
          {/* Phase 01: Minimal CSS 3D Book Opening (two ivory leaves turning outward from center spine) */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center [perspective:820px]"
          >
            <div className="relative flex h-[116px] w-[96px] items-stretch justify-center sm:h-[132px] sm:w-[112px]">
              {/* Left Ivory Page */}
              <div className="mb-splash-page-left relative w-1/2 rounded-l-[5px] border-y border-l border-[#E6DFD1] bg-[linear-gradient(270deg,#E8E2D5_0%,#FAF8F4_38%,#FFFFFF_100%)] shadow-[inset_-4px_0_10px_rgba(13,27,48,0.14),-4px_8px_18px_rgba(6,14,30,0.32)]">
                <span className="absolute top-[22%] right-2 left-2 h-[1.5px] rounded-full bg-[#CBD5E1]/65" />
                <span className="absolute top-[36%] right-2 left-2 h-[1.5px] rounded-full bg-[#CBD5E1]/50" />
                <span className="absolute top-[50%] right-2 left-2.5 h-[1.5px] rounded-full bg-[#CBD5E1]/40" />
              </div>

              {/* Center Muted Gold Spine Hairline */}
              <span className="mb-splash-spine absolute inset-y-0 left-1/2 z-10 w-[2px] -translate-x-1/2 rounded-full bg-[#DBC18A]" />

              {/* Right Ivory Page */}
              <div className="mb-splash-page-right relative w-1/2 rounded-r-[5px] border-y border-r border-[#E6DFD1] bg-[linear-gradient(90deg,#E8E2D5_0%,#FAF8F4_38%,#FFFFFF_100%)] shadow-[inset_4px_0_10px_rgba(13,27,48,0.14),4px_8px_18px_rgba(6,14,30,0.32)]">
                <span className="absolute top-[22%] right-2 left-2 h-[1.5px] rounded-full bg-[#CBD5E1]/65" />
                <span className="absolute top-[36%] right-2 left-2 h-[1.5px] rounded-full bg-[#CBD5E1]/50" />
                <span className="absolute top-[50%] right-2.5 left-2 h-[1.5px] rounded-full bg-[#CBD5E1]/40" />
              </div>
            </div>
          </div>

          {/* Phase 02: Exact Original Transparent White PNG Logo emerging via center clip-path reveal */}
          <div className="mb-splash-logo relative z-10 -my-[38px] flex items-center justify-center sm:-my-[44px]">
            <picture className="block">
              <source srcSet={SPLASH_LOGO_WEBP} type="image/webp" />
              <img
                src={SPLASH_LOGO_SRC}
                alt="MOBILE BOI — মোবাইল বই"
                width={520}
                height={736}
                draggable={false}
                loading="eager"
                fetchPriority="high"
                decoding="sync"
                className="block h-auto w-[138px] object-contain select-none sm:w-[158px]"
              />
            </picture>
          </div>
        </div>

        {/* Phase 03: Open Book Icon Divider in Soft Muted Gold (#DBC18A) */}
        <div className="mt-3.5 flex items-center gap-2.5 sm:mt-4">
          <span
            aria-hidden="true"
            className="mb-splash-divider-line-l h-[1px] w-11 bg-[#DBC18A]/55 sm:w-14"
          />
          <svg
            aria-hidden="true"
            viewBox="0 0 36 20"
            fill="none"
            className={`h-[17px] w-[30px] shrink-0 text-[#DBC18A] ${
              isWaitingForApp ? 'mb-splash-book-icon--waiting' : 'mb-splash-book-icon'
            }`}
          >
            <path
              d="M2.5 16.5C7.2 12.2 12.8 12.2 18 15.8C23.2 12.2 28.8 12.2 33.5 16.5V4.8C28.8 1.6 23.2 1.6 18 5.2C12.8 1.6 7.2 1.6 2.5 4.8V16.5Z"
              stroke="currentColor"
              strokeWidth="1.45"
              strokeLinejoin="round"
            />
            <path
              d="M18 5.2V15.8"
              stroke="currentColor"
              strokeWidth="1.2"
              strokeLinecap="round"
            />
          </svg>
          <span
            aria-hidden="true"
            className="mb-splash-divider-line-r h-[1px] w-11 bg-[#DBC18A]/55 sm:w-14"
          />
        </div>

        {/* Tagline Reveal */}
        <p className="mb-splash-tagline mt-2.5 text-[13.5px] font-medium tracking-[0.02em] text-white/92 sm:text-[14.5px]">
          জ্ঞানের জগৎ, এখন আপনার হাতে
        </p>
      </div>
    </div>
  );
}

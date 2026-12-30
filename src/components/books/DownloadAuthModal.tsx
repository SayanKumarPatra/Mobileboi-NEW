import { Lock, LogIn, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAppState } from '../../hooks/useAppState.tsx';

interface DownloadAuthModalProps {
  open: boolean;
  bookTitle?: string;
  aboveBottomNav?: boolean;
  onClose: () => void;
}

const EXIT_DURATION_MS = 250;

export function DownloadAuthModal({
  open,
  bookTitle,
  aboveBottomNav = true,
  onClose,
}: DownloadAuthModalProps) {
  const location = useLocation();
  const { language } = useAppState();
  const isEn = language === 'en';
  const [mounted, setMounted] = useState(open);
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

    if (open) {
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
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!mounted) return null;

  const returnPath = `${location.pathname}${location.search}`;
  const bottomOffsetClass = aboveBottomNav
    ? 'bottom-[calc(80px+env(safe-area-inset-bottom))] md:bottom-5'
    : 'bottom-[calc(12px+env(safe-area-inset-bottom))] md:bottom-5';

  return (
    <>
      {/* Subtle backdrop scrim */}
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-[80] bg-[#0B192C]/45 backdrop-blur-[1.5px] transition-opacity duration-[250ms] ease-out motion-reduce:transition-none ${
          visible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      {/* Compact Slide-Up Bottom Sheet rising smoothly above the Bottom Navigation Bar */}
      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="download-auth-sheet-title"
        aria-describedby="download-auth-sheet-desc"
        className={`pointer-events-none fixed inset-x-[10px] z-[90] mx-auto max-w-[440px] ${bottomOffsetClass}`}
      >
        <div
          className={`pointer-events-auto relative rounded-[24px] border border-white/12 bg-[#102446] px-3.5 pt-2 pb-3 text-white shadow-[0_14px_36px_rgba(6,14,30,0.44)] min-[375px]:px-4 min-[375px]:pb-3.5 motion-reduce:transition-none ${
            visible
              ? 'translate-y-0 transition-transform duration-[320ms] ease-out'
              : 'translate-y-[calc(100%+110px)] transition-transform duration-[250ms] ease-in'
          }`}
        >
          {/* Top center horizontal drag handle */}
          <div
            aria-hidden="true"
            className="mx-auto mb-1.5 h-[4px] w-[42px] rounded-full bg-[#7A8EA8]/75"
          />

          {/* Top right close button with 44px touch target */}
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
            className="absolute top-1 right-1 inline-flex h-[44px] w-[44px] items-center justify-center rounded-full text-white/85 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-[-4px] focus-visible:outline-[#C4A56B]"
          >
            <span className="flex h-[26px] w-[26px] items-center justify-center rounded-full bg-white/12 transition-colors hover:bg-white/20">
              <X className="h-[14px] w-[14px]" strokeWidth={2.2} />
            </span>
          </button>

          {/* Compact content row: Lock badge | Divider | Text */}
          <div className="flex items-center gap-3 pr-8">
            <div
              aria-hidden="true"
              className="flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-full border border-[#C4A56B]/45 bg-[#C4A56B]/18 text-[#C4A56B]"
            >
              <Lock className="h-[20px] w-[20px]" strokeWidth={2.1} />
            </div>

            <div className="min-w-0 flex-1">
              <h2
                id="download-auth-sheet-title"
                className="text-[15.5px] font-bold leading-[1.25] text-white min-[375px]:text-[16.5px]"
              >
                {isEn ? 'Login to Download' : 'ডাউনলোড করতে লগইন করুন'}
              </h2>
              {bookTitle && (
                <p className="mt-0.5 truncate text-[11px] font-medium text-[#C4A56B]/95">
                  {bookTitle}
                </p>
              )}
              <p
                id="download-auth-sheet-desc"
                className="mt-0.5 text-[12px] leading-[1.42] text-[#CBD5E1] min-[375px]:text-[12.5px]"
              >
                {isEn
                  ? 'Please register or log in first. Otherwise, you will not be able to download.'
                  : 'আপনি আগে রেজিস্ট্রেশন বা লগইন করুন। নাহলে আপনি ডাউনলোড করতে পারবেন না।'}
              </p>
            </div>
          </div>

          {/* Side-by-side compact 44px pill buttons */}
          <div className="mt-3 grid grid-cols-2 gap-2">
            <Link
              to="/auth"
              state={{ from: returnPath }}
              onClick={onClose}
              className="inline-flex min-h-[44px] min-w-0 items-center justify-center gap-1.5 rounded-full bg-[#C4A56B] px-2.5 text-[12px] font-bold whitespace-nowrap text-[#102446] transition-colors hover:bg-[#CEB17A] active:scale-[0.98] min-[360px]:text-[12.5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              <LogIn className="h-[15px] w-[15px] shrink-0" strokeWidth={2.2} />
              <span className="truncate">{isEn ? 'Login / Register' : 'লগইন / রেজিস্ট্রেশন'}</span>
            </Link>

            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] min-w-0 items-center justify-center rounded-full border border-[#CBD5E1]/50 bg-transparent px-2.5 text-[12.5px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-white/10 active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4A56B]"
            >
              {isEn ? 'Close' : 'বন্ধ করুন'}
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}

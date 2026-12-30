import { ExternalLink, LogIn, UserPlus, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAppState } from '../../hooks/useAppState.tsx';
import {
  MOBILEBOI_APP_SIZE_LABEL,
  UPTODOWN_APP_URL,
  UPTODOWN_BADGE_SRC,
} from '../../utils/appDownload.ts';

export type DownloadGateMode = 'install' | 'auth';

interface DownloadAuthModalProps {
  open: boolean;
  mode?: DownloadGateMode;
  bookTitle?: string;
  aboveBottomNav?: boolean;
  onClose: () => void;
}

const EXIT_DURATION_MS = 200;
const NAVY_LOGO_WEBP = '/assets/aistudio/logo-navy.webp';
const WHITE_LOGO_WEBP = '/assets/aistudio/logo-white-trimmed.webp';

export function DownloadAuthModal({
  open,
  mode = 'install',
  bookTitle,
  aboveBottomNav = true,
  onClose,
}: DownloadAuthModalProps) {
  const location = useLocation();
  const { language } = useAppState();
  const isEn = language === 'en';
  const [mounted, setMounted] = useState(open);
  const [visible, setVisible] = useState(false);
  const [renderedMode, setRenderedMode] = useState<DownloadGateMode>(mode);
  const exitTimerRef = useRef<number | null>(null);
  const rafRef = useRef<number | null>(null);

  useEffect(() => {
    if (open) {
      setRenderedMode(mode);
    }
  }, [open, mode]);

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
  const isInstallMode = renderedMode === 'install';
  const bottomOffsetClass = aboveBottomNav
    ? 'bottom-[calc(76px+env(safe-area-inset-bottom))] md:bottom-5'
    : 'bottom-[calc(10px+env(safe-area-inset-bottom))] md:bottom-5';

  return (
    <>
      <div
        onClick={onClose}
        aria-hidden="true"
        className={`fixed inset-0 z-[80] bg-[#0B192C]/45 backdrop-blur-[1.5px] transition-opacity duration-[200ms] ease-out motion-reduce:transition-none ${
          visible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      />

      <aside
        role="dialog"
        aria-modal="true"
        aria-labelledby="download-gate-title"
        aria-describedby="download-gate-desc"
        className={`pointer-events-none fixed inset-x-2.5 z-[90] mx-auto max-w-[460px] ${bottomOffsetClass}`}
      >
        <div
          className={`pointer-events-auto relative rounded-[16px] border border-[#E2E8F0] bg-white px-3.5 py-2.5 text-[#0B192C] shadow-[0_12px_30px_rgba(11,25,44,0.18)] transition-all duration-[220ms] ease-out motion-reduce:transition-none dark:border-white/12 dark:bg-[#102446] dark:text-white dark:shadow-[0_14px_34px_rgba(6,14,30,0.48)] ${
            visible ? 'translate-y-0 opacity-100' : 'translate-y-5 opacity-0'
          }`}
        >
          {/* Compact Top Row: Logo + Uptodown + Size + Close */}
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
              <img
                src={NAVY_LOGO_WEBP}
                alt="MobileBoi"
                width={106}
                height={28}
                draggable={false}
                className="h-[20px] w-auto shrink-0 object-contain dark:hidden"
              />
              <img
                src={WHITE_LOGO_WEBP}
                alt="MobileBoi"
                width={106}
                height={28}
                draggable={false}
                className="hidden h-[20px] w-auto shrink-0 object-contain dark:block"
              />
              {isInstallMode && (
                <>
                  <span
                    aria-hidden="true"
                    className="h-3.5 w-px shrink-0 bg-[#CBD5E1] dark:bg-white/20"
                  />
                  <img
                    src={UPTODOWN_BADGE_SRC}
                    alt="Uptodown"
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="h-[19px] w-auto max-w-[76px] shrink-0 rounded-[3px] object-contain"
                  />
                  <span className="shrink-0 rounded border border-[#E2E8F0] bg-[#F8FAFC] px-1.5 py-[1px] text-[10.5px] font-semibold leading-tight text-[#102446] dark:border-white/12 dark:bg-white/10 dark:text-[#F1F5F9]">
                    {isEn
                      ? `Size: ${MOBILEBOI_APP_SIZE_LABEL}`
                      : `অ্যাপের সাইজ: ${MOBILEBOI_APP_SIZE_LABEL}`}
                  </span>
                </>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
              className="-mr-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0B192C] dark:text-white/75 dark:hover:bg-white/10 dark:hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4A46B]"
            >
              <X className="h-4 w-4" strokeWidth={2.2} />
            </button>
          </div>

          {/* Tight Text Block */}
          <div className="mt-1.5">
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
              <h2
                id="download-gate-title"
                className="text-[14.5px] font-bold leading-[1.22] text-[#102446] dark:text-white"
              >
                {isInstallMode
                  ? isEn
                    ? 'Install the App'
                    : 'অ্যাপ ইনস্টল করুন'
                  : isEn
                    ? 'Thank you for installing the app!'
                    : 'অ্যাপ ইনস্টল করার জন্য ধন্যবাদ!'}
              </h2>
              {bookTitle && (
                <span className="max-w-full truncate text-[11px] font-semibold leading-[1.2] text-[#9A7B3E] dark:text-[#C4A46B]">
                  • {bookTitle}
                </span>
              )}
            </div>

            <p
              id="download-gate-desc"
              className="mt-1 text-[12px] leading-[1.38] text-[#475569] dark:text-[#CBD5E1]"
            >
              {isInstallMode
                ? isEn
                  ? 'To download books for free, please install the MobileBoi app first. After installing, log in to download any available book.'
                  : 'বিনামূল্যে বই ডাউনলোড করতে প্রথমে MobileBoi অ্যাপটি ইনস্টল করুন। অ্যাপটি ইনস্টল করার পর লগইন করে আপনার পছন্দের যেকোনো উপলব্ধ বই ডাউনলোড করতে পারবেন।'
                : isEn
                  ? 'Welcome to the MobileBoi family. Please log in or create a new account to download books for free.'
                  : 'MobileBoi পরিবারে আপনাকে স্বাগতম। বিনামূল্যে বই ডাউনলোড করতে এখন আপনার অ্যাকাউন্টে লগইন করুন অথবা একটি নতুন অ্যাকাউন্ট তৈরি করুন।'}
            </p>
          </div>

          {/* Compact Side-by-Side Actions */}
          {isInstallMode ? (
            <div className="mt-2.5 flex items-center gap-2">
              <a
                href={UPTODOWN_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={onClose}
                className="inline-flex h-[38px] min-w-0 flex-1 items-center justify-center gap-1.5 rounded-[10px] bg-[#102446] px-3 text-[12.5px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#19335E] active:scale-[0.98] dark:bg-[#C4A46B] dark:text-[#102446] dark:hover:bg-[#D2B57E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4A46B]"
              >
                <span className="truncate">
                  {isEn ? 'Download from Uptodown' : 'Uptodown থেকে ডাউনলোড করুন'}
                </span>
                <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
              </a>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-[38px] shrink-0 items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-transparent px-3.5 text-[12.5px] font-semibold whitespace-nowrap text-[#334155] transition-colors hover:bg-[#F1F5F9] active:scale-[0.98] dark:border-white/20 dark:text-[#E2E8F0] dark:hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4A46B]"
              >
                {isEn ? 'Maybe later' : 'পরে করব'}
              </button>
            </div>
          ) : (
            <div className="mt-2.5 flex flex-col gap-1.5 sm:flex-row sm:items-center sm:gap-2">
              <div className="grid flex-1 grid-cols-2 gap-1.5 sm:gap-2">
                <Link
                  to="/auth"
                  state={{ from: returnPath, mode: 'login' }}
                  onClick={onClose}
                  className="inline-flex h-[38px] min-w-0 items-center justify-center gap-1 rounded-[10px] bg-[#102446] px-2.5 text-[12px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#19335E] active:scale-[0.98] dark:bg-[#C4A46B] dark:text-[#102446] dark:hover:bg-[#D2B57E] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4A46B]"
                >
                  <LogIn className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  <span className="truncate">{isEn ? 'Log In' : 'লগইন করুন'}</span>
                </Link>

                <Link
                  to="/auth"
                  state={{ from: returnPath, mode: 'register' }}
                  onClick={onClose}
                  className="inline-flex h-[38px] min-w-0 items-center justify-center gap-1 rounded-[10px] border border-[#102446]/25 bg-[#F8FAFC] px-2.5 text-[12px] font-semibold whitespace-nowrap text-[#102446] transition-colors hover:bg-[#EEF2F6] active:scale-[0.98] dark:border-[#C4A46B]/55 dark:bg-white/8 dark:text-white dark:hover:bg-white/14 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4A46B]"
                >
                  <UserPlus className="h-3.5 w-3.5 shrink-0" strokeWidth={2.2} />
                  <span className="truncate">{isEn ? 'Create Account' : 'অ্যাকাউন্ট তৈরি করুন'}</span>
                </Link>
              </div>

              <button
                type="button"
                onClick={onClose}
                className="inline-flex h-[34px] shrink-0 items-center justify-center rounded-[10px] border border-[#CBD5E1] bg-transparent px-3 text-[12px] font-semibold whitespace-nowrap text-[#334155] transition-colors hover:bg-[#F1F5F9] active:scale-[0.98] sm:h-[38px] dark:border-white/20 dark:text-[#E2E8F0] dark:hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#C4A46B]"
              >
                {isEn ? 'Maybe later' : 'পরে করব'}
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}

import { CheckCircle2, Coffee, Heart } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/useSiteSettings.tsx';
import { toBengaliNumber } from '../../utils/format.ts';
import { FooterAppDownloadBadge } from '../pwa/FooterAppDownloadBadge.tsx';
import { VisitorCounter } from './VisitorCounter.tsx';

const WHITE_LOGO_SRC = '/assets/aistudio/20261226_184452_9aef5504.png';
const WHITE_LOGO_WEBP = '/assets/aistudio/logo-white-trimmed.webp';
const DONATION_QR_SRC = '/assets/aistudio/Screenshot_2026_1228_190433_f661bb72.png';
const DONATION_QR_WEBP = '/assets/aistudio/donation-qr.webp';
const BADGE_HABAJABA_SRC = '/assets/aistudio/FB_IMG_1798446512639_93ea9924.jpg';
const BADGE_HABAJABA_WEBP = '/assets/aistudio/badge-habajaba.webp';
const BADGE_SAYAN_SRC = '/assets/aistudio/IMG_20261228_135901_b0ef0151.png';
const BADGE_SAYAN_WEBP = '/assets/aistudio/badge-sayan.webp';
const DONATION_UPI_ID = 'BHARATPE2D0I0H4R5P81095@unitype';

const LIBRARY_LINKS = [
  { to: '/', label: 'হোম' },
  { to: '/explore', label: 'বই খুঁজুন' },
  { to: '/library', label: 'লাইব্রেরি' },
  { to: '/downloads', label: 'ডাউনলোড' },
];

export function PublicFooter() {
  const { settings } = useSiteSettings();
  const [snackbarState, setSnackbarState] = useState<'hidden' | 'copied' | 'error'>('hidden');
  const snackbarTimerRef = useRef<number | null>(null);
  const currentYear = toBengaliNumber(new Date().getFullYear());

  useEffect(() => {
    return () => {
      if (snackbarTimerRef.current !== null) {
        window.clearTimeout(snackbarTimerRef.current);
      }
    };
  }, []);

  const showSnackbar = (state: 'copied' | 'error') => {
    if (snackbarTimerRef.current !== null) {
      window.clearTimeout(snackbarTimerRef.current);
    }
    setSnackbarState(state);
    snackbarTimerRef.current = window.setTimeout(() => {
      setSnackbarState('hidden');
      snackbarTimerRef.current = null;
    }, 3600);
  };

  const handleCopyUpi = async () => {
    let copied = false;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(DONATION_UPI_ID);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied) {
      try {
        const input = document.createElement('input');
        input.value = DONATION_UPI_ID;
        input.setAttribute('readonly', '');
        input.style.position = 'fixed';
        input.style.top = '-9999px';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.focus();
        input.select();
        copied = document.execCommand('copy');
        document.body.removeChild(input);
      } catch {
        copied = false;
      }
    }

    showSnackbar(copied ? 'copied' : 'error');
  };

  return (
    <>
      <footer className="w-full bg-[#10243B] pt-4 pb-[calc(70px+env(safe-area-inset-bottom))] text-white sm:pt-5 md:pb-3">
        <div className="mx-auto max-w-[1280px] px-[12px] sm:px-4">
          {/* Row 1: Larger Logo (left) & Install Button (right) */}
          <div className="flex items-center justify-between gap-3">
            <Link
              to="/"
              aria-label="মোবাইল বই হোম পেজ"
              className="inline-flex shrink-0 items-center focus-visible:outline-2 focus-visible:outline-white"
            >
              <picture className="block">
                <source srcSet={WHITE_LOGO_WEBP} type="image/webp" />
                <img
                  src={WHITE_LOGO_SRC}
                  alt={`${settings.siteName || 'MOBILE BOI'} — মোবাইল বই`}
                  width={580}
                  height={156}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="h-auto w-[156px] object-contain sm:w-[184px]"
                />
              </picture>
            </Link>

            <FooterAppDownloadBadge />
          </div>

          {/* Row 2: Description tucked neatly beneath logo with compact gap before columns */}
          <p className="mt-1.5 mb-3.5 max-w-[46ch] text-[12.5px] leading-[1.48] text-[#CBD5E1] sm:mb-4 sm:text-[13px]">
            বিনামূল্যে বাংলা বই, ই-বুক ও PDF ডাউনলোডের একটি নির্ভরযোগ্য ডিজিটাল পাঠাগার।
          </p>

          {/* Row 3: Left-shifted পাঠাগার & তথ্য ও নীতিমালা + Compact Donation section bounded by their combined size */}
          <div className="grid grid-cols-[18fr_30fr_52fr] items-stretch gap-x-0 sm:grid-cols-[160px_210px_minmax(0,370px)] md:grid-cols-[190px_250px_minmax(0,440px)]">
            {/* Column 1: পাঠাগার */}
            <nav aria-label="পাঠাগার" className="min-w-0 pr-[4px] sm:pr-4">
              <h3 className="text-[11.5px] font-semibold leading-[16px] text-white min-[390px]:text-[12.5px] sm:text-[13px]">
                পাঠাগার
              </h3>
              <ul className="mt-[2px]">
                {LIBRARY_LINKS.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="block truncate text-[10.5px] leading-[18px] text-[#CBD5E1] transition-colors duration-150 hover:text-white min-[360px]:text-[11px] min-[390px]:text-[11.5px] sm:text-[12px] focus-visible:outline-2 focus-visible:outline-white"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>

            {/* Column 2: তথ্য ও নীতিমালা */}
            <nav
              aria-label="তথ্য ও নীতিমালা"
              className="min-w-0 border-x border-[#405268] px-[5px] sm:px-4"
            >
              <h3 className="text-[11.5px] font-semibold leading-[16px] text-white min-[390px]:text-[12.5px] sm:text-[13px]">
                তথ্য ও নীতিমালা
              </h3>
              <ul className="mt-[2px]">
                <li>
                  <Link
                    to="/about"
                    className="block truncate text-[10.5px] leading-[18px] text-[#CBD5E1] transition-colors duration-150 hover:text-white min-[360px]:text-[11px] min-[390px]:text-[11.5px] sm:text-[12px] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    আমাদের সম্পর্কে
                  </Link>
                </li>
                <li>
                  <Link
                    to="/privacy-policy"
                    className="block truncate text-[10.5px] leading-[18px] text-[#CBD5E1] transition-colors duration-150 hover:text-white min-[360px]:text-[11px] min-[390px]:text-[11.5px] sm:text-[12px] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    গোপনীয়তা নীতি
                  </Link>
                </li>
                <li>
                  <Link
                    to="/terms-and-conditions"
                    className="block truncate text-[10.5px] leading-[18px] text-[#CBD5E1] transition-colors duration-150 hover:text-white min-[360px]:text-[11px] min-[390px]:text-[11.5px] sm:text-[12px] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    ব্যবহারের শর্তাবলি
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="block truncate text-[10.5px] leading-[18px] text-[#CBD5E1] transition-colors duration-150 hover:text-white min-[360px]:text-[11px] min-[390px]:text-[11.5px] sm:text-[12px] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    যোগাযোগ করুন
                  </Link>
                </li>
              </ul>
            </nav>

            {/* Column 3: সহযোগিতা করুন (Full-width heading + opening line across top, QR & button tucked lower right with remaining text beside them) */}
            <div className="min-w-0 pl-[6px] sm:pl-4">
              <h3 className="flex items-center gap-1 text-[11px] font-semibold leading-[16px] text-white min-[390px]:text-[12px] sm:gap-1.5 sm:text-[13px]">
                <Heart
                  className="h-[11.5px] w-[11.5px] shrink-0 text-[#F87171] min-[390px]:h-[12.5px] min-[390px]:w-[12.5px] sm:h-[13.5px] sm:w-[13.5px]"
                  strokeWidth={2.2}
                  aria-hidden="true"
                />
                <span className="truncate">সহযোগিতা করুন</span>
              </h3>

              <div className="mt-[2px] text-[8.5px] leading-[1.24] text-[#CBD5E1] min-[390px]:text-[9px] sm:mt-[3px] sm:text-[10.5px] sm:leading-[1.32]">
                <p>
                  প্রিয় পাঠক, মোবাইল বইয়ের কোনো বই আপনাকে আনন্দ দিলে বা উপকারে এলে,
                </p>

                <div className="mt-[2px] flow-root sm:mt-[3px]">
                  <div className="float-right ml-1.5 flex flex-col items-center gap-[3px] sm:ml-2.5 sm:gap-1">
                    <div className="flex h-[52px] w-[52px] items-center justify-center overflow-hidden rounded-[4px] bg-white p-[2.5px] shadow-[0_1px_4px_rgba(0,0,0,0.22)] min-[390px]:h-[56px] min-[390px]:w-[56px] sm:h-[58px] sm:w-[58px] sm:rounded-[5px] sm:p-[3px]">
                      <picture className="flex h-full w-full items-center justify-center">
                        <source srcSet={DONATION_QR_WEBP} type="image/webp" />
                        <img
                          src={DONATION_QR_SRC}
                          alt="মোবাইল বই সহযোগিতা UPI QR কোড"
                          width={320}
                          height={320}
                          loading="lazy"
                          decoding="async"
                          draggable={false}
                          className="h-full w-full object-contain"
                        />
                      </picture>
                    </div>

                    <button
                      type="button"
                      onClick={() => void handleCopyUpi()}
                      aria-label="Buy Me a Coffee — UPI ID কপি করুন"
                      className="inline-flex items-center gap-[3px] rounded-[6px] border border-[#F5C563]/85 bg-[#172C47]/90 px-[5px] py-[3px] text-[8.5px] font-semibold leading-none whitespace-nowrap text-[#FDE68A] transition-all duration-150 hover:border-[#F5C563] hover:bg-[#F5C563]/15 active:scale-[0.96] min-[390px]:gap-1 min-[390px]:px-1.5 min-[390px]:text-[9px] sm:rounded-[7px] sm:px-2 sm:py-[4px] sm:text-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C563]"
                    >
                      <Coffee
                        className="h-[9.5px] w-[9.5px] shrink-0 text-[#F5C563] min-[390px]:h-[10.5px] min-[390px]:w-[10.5px] sm:h-[11.5px] sm:w-[11.5px]"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                      <span>Buy Me a Coffee</span>
                    </button>
                  </div>

                  <p>
                    চাইলে অনুদান দিতে পারেন। আপনাদের সহযোগিতা এই সাইট সচল রাখতে সহায়তা করবে।
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Row 4: Minimal Divider, Left-Aligned Credits & Right-Aligned Visit Counter Above 3 Logos */}
          <div className="mt-3 flex flex-wrap items-end justify-between gap-x-2.5 gap-y-2 border-t border-white/15 pt-2.5 pb-1 sm:flex-nowrap sm:items-center sm:gap-x-4">
            <div className="min-w-0 flex-1 text-left text-[10.5px] font-normal leading-[1.52] text-[#CBD5E1] min-[390px]:text-[11px] sm:text-[11.5px] sm:leading-[1.55]">
              <p>© {currentYear} মোবাইল বই। সর্বস্বত্ব সংরক্ষিত।</p>
              <p>
                ডিজাইন ও ডেভেলপমেন্ট:{' '}
                <a
                  href="https://sayankumarpatra.web.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-inherit underline decoration-dotted decoration-[#CBD5E1]/75 underline-offset-[3px]"
                >
                  সায়ান কুমার পাত্র
                </a>
              </p>
              <p>প্রতিষ্ঠাতা — হাবাজাবা টেক</p>
            </div>

            <div className="flex shrink-0 flex-col items-center gap-2 pb-1 sm:border-l sm:border-[#405268] sm:pb-0.5 sm:pl-4">
              <div className="-mt-1 sm:-mt-1">
                <VisitorCounter layout="footer-inline" />
              </div>

              <div className="flex shrink-0 items-center gap-1">
                {/* 1. Mobile Boi Official Logo */}
                <div className="flex h-[18px] w-[30px] items-center justify-center overflow-hidden rounded-[3px] border border-white/15 bg-[#152D4A] p-[1.5px] sm:h-[20px] sm:w-[34px] sm:rounded-[4px] sm:p-[2px]">
                  <picture className="flex h-full w-full items-center justify-center">
                    <source srcSet="/assets/aistudio/logo-center-btn.webp" type="image/webp" />
                    <img
                      src="/assets/aistudio/20261226_184646_2b97065f.png"
                      alt="মোবাইল বই"
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="h-full w-full object-contain"
                    />
                  </picture>
                </div>

                {/* 2. Habajaba Tech Official Logo */}
                <div className="flex h-[18px] w-[30px] items-center justify-center overflow-hidden rounded-[3px] border border-white/15 bg-[linear-gradient(180deg,#080010_0%,#1E0139_52%,#45017A_100%)] sm:h-[20px] sm:w-[34px] sm:rounded-[4px]">
                  <picture className="flex h-full w-full items-center justify-center">
                    <source srcSet={BADGE_HABAJABA_WEBP} type="image/webp" />
                    <img
                      src={BADGE_HABAJABA_SRC}
                      alt="হাবাজাবা টেক"
                      width={160}
                      height={160}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="h-full w-full object-contain"
                    />
                  </picture>
                </div>

                {/* 3. Sayan Kumar Patra Official Personal Logo */}
                <div className="flex h-[18px] w-[30px] items-center justify-center overflow-hidden rounded-[3px] border border-white/15 bg-black p-[1.5px] sm:h-[20px] sm:w-[34px] sm:rounded-[4px] sm:p-[2px]">
                  <picture className="flex h-full w-full items-center justify-center">
                    <source srcSet={BADGE_SAYAN_WEBP} type="image/webp" />
                    <img
                      src={BADGE_SAYAN_SRC}
                      alt="সায়ান কুমার পাত্র"
                      width={160}
                      height={160}
                      loading="lazy"
                      decoding="async"
                      draggable={false}
                      className="h-full w-full object-contain"
                    />
                  </picture>
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>

      {/* Bottom Snackbar Notification on UPI ID Copy */}
      {snackbarState !== 'hidden' && (
        <div
          role="status"
          aria-live="polite"
          className={`animate-toast-in fixed bottom-[calc(88px+env(safe-area-inset-bottom))] left-1/2 z-[70] flex w-[calc(100vw-28px)] max-w-[360px] items-start gap-2.5 rounded-[12px] border px-3.5 py-2.5 text-white shadow-[0_10px_28px_rgba(11,25,44,0.32)] md:bottom-6 ${
            snackbarState === 'copied'
              ? 'border-[#F5C563]/45 bg-[#112440]'
              : 'border-[#DC2626]/50 bg-[#7F1D1D]'
          }`}
        >
          {snackbarState === 'copied' ? (
            <>
              <CheckCircle2
                className="mt-0.5 h-[18px] w-[18px] shrink-0 text-[#F5C563]"
                strokeWidth={2.2}
                aria-hidden="true"
              />
              <div className="min-w-0 flex-1 text-left">
                <p className="text-[12.5px] font-semibold leading-[1.3] text-white">
                  UPI ID কপি হয়েছে!
                </p>
                <p className="mt-0.5 text-[11px] leading-[1.38] text-[#CBD5E1]">
                  আপনার পছন্দের UPI অ্যাপ থেকে অনুদান দিয়ে আমাদের সহযোগিতা করুন।
                </p>
              </div>
            </>
          ) : (
            <p className="text-[12px] font-medium leading-[1.4] text-white">
              UPI ID কপি করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।
            </p>
          )}
        </div>
      )}
    </>
  );
}

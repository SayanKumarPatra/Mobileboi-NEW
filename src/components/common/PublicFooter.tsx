import { CheckCircle2, Coffee, Heart, X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../hooks/useAppState.tsx';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';
import { useSiteSettings } from '../../hooks/useSiteSettings.tsx';
import { UPTODOWN_APP_URL, UPTODOWN_BADGE_SRC } from '../../utils/appDownload.ts';
import { copyDonationUpiId } from '../../utils/donation.ts';
import { formatNumberByLang } from '../../utils/format.ts';
import { FooterAppDownloadBadge } from '../pwa/FooterAppDownloadBadge.tsx';
import { VisitorCounter } from './VisitorCounter.tsx';

const WHITE_LOGO_SRC = '/assets/aistudio/20261226_184452_9aef5504.png';
const WHITE_LOGO_WEBP = '/assets/aistudio/logo-white-trimmed.webp';
const BADGE_HABAJABA_SRC = '/assets/aistudio/FB_IMG_1798446512639_93ea9924.jpg';
const BADGE_HABAJABA_WEBP = '/assets/aistudio/badge-habajaba.webp';
const BADGE_SAYAN_SRC = '/assets/aistudio/IMG_20261228_135901_b0ef0151.png';
const BADGE_SAYAN_WEBP = '/assets/aistudio/badge-sayan.webp';

export function PublicFooter() {
  const { settings } = useSiteSettings();
  const { language } = useAppState();
  const { isInstalled } = usePWAInstall();
  const isEn = language === 'en';
  const [snackbarState, setSnackbarState] = useState<'hidden' | 'copied' | 'error'>('hidden');
  const snackbarTimerRef = useRef<number | null>(null);
  const currentYear = formatNumberByLang(new Date().getFullYear(), language);

  const libraryLinks = isEn
    ? [
        { to: '/', label: 'Home' },
        { to: '/explore', label: 'Explore' },
        { to: '/library', label: 'Library' },
        { to: '/downloads', label: 'Downloads' },
      ]
    : [
        { to: '/', label: 'হোম' },
        { to: '/explore', label: 'বই খুঁজুন' },
        { to: '/library', label: 'লাইব্রেরি' },
        { to: '/downloads', label: 'ডাউনলোড' },
      ];

  const infoLinks = isEn
    ? [
        { to: '/about', label: 'About Us' },
        { to: '/privacy-policy', label: 'Privacy Policy' },
        { to: '/terms-and-conditions', label: 'Terms' },
        { to: '/contact', label: 'Contact Us' },
      ]
    : [
        { to: '/about', label: 'আমাদের সম্পর্কে' },
        { to: '/privacy-policy', label: 'গোপনীয়তা নীতি' },
        { to: '/terms-and-conditions', label: 'ব্যবহারের শর্তাবলি' },
        { to: '/contact', label: 'যোগাযোগ করুন' },
      ];

  useEffect(() => {
    return () => {
      if (snackbarTimerRef.current !== null) {
        window.clearTimeout(snackbarTimerRef.current);
      }
    };
  }, []);

  const hideSnackbar = () => {
    if (snackbarTimerRef.current !== null) {
      window.clearTimeout(snackbarTimerRef.current);
      snackbarTimerRef.current = null;
    }
    setSnackbarState('hidden');
  };

  const showSnackbar = (state: 'copied' | 'error') => {
    if (snackbarTimerRef.current !== null) {
      window.clearTimeout(snackbarTimerRef.current);
    }
    setSnackbarState(state);
    snackbarTimerRef.current = window.setTimeout(() => {
      setSnackbarState('hidden');
      snackbarTimerRef.current = null;
    }, 6500);
  };

  const handleCopyUpi = async () => {
    const copied = await copyDonationUpiId();
    showSnackbar(copied ? 'copied' : 'error');
  };

  const renderSnackbarPopover = (pointerClass: string) =>
    snackbarState !== 'hidden' && (
      <div
        role="status"
        aria-live="polite"
        className={`animate-popover-up absolute inset-x-0 bottom-[calc(100%+10px)] z-50 flex w-full items-start gap-2.5 rounded-[12px] border px-3 py-2.5 text-white shadow-[0_12px_32px_rgba(6,16,32,0.55)] sm:left-auto sm:right-0 sm:w-[380px] ${
          snackbarState === 'copied'
            ? 'border-[#F5C563]/60 bg-[#0F223D]'
            : 'border-[#DC2626]/60 bg-[#7F1D1D]'
        }`}
      >
        {snackbarState === 'copied' ? (
          <>
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F5C563]/15 ring-1 ring-[#F5C563]/45">
              <CheckCircle2
                className="h-4 w-4 text-[#F5C563]"
                strokeWidth={2.3}
                aria-hidden="true"
              />
            </span>
            <div className="min-w-0 flex-1 text-left">
              <p className="flex items-center gap-1.5 text-[12.5px] font-bold leading-[1.3] text-[#FDE68A]">
                <span>{isEn ? 'UPI ID Copied!' : 'UPI ID কপি হয়েছে!'}</span>
                <Coffee className="h-3.5 w-3.5 shrink-0 text-[#F5C563]" strokeWidth={2.2} aria-hidden="true" />
              </p>
              <p className="mt-1 text-[11px] leading-[1.48] text-[#E2E8F0]">
                {isEn
                  ? 'Sir/Madam, please paste the copied UPI ID into any UPI app on your phone to support us.'
                  : 'স্যার/ম্যাডাম, আপনার মোবাইলে থাকা যেকোনো UPI অ্যাপে কপি করা UPI ID টি পেস্ট করে আমাদেরকে সহযোগিতা করুন।'}
              </p>
            </div>
          </>
        ) : (
          <p className="flex-1 text-left text-[11.5px] font-medium leading-[1.45] text-white">
            {isEn
              ? 'Could not copy the UPI ID. Please try again.'
              : 'UPI ID কপি করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'}
          </p>
        )}

        <button
          type="button"
          onClick={hideSnackbar}
          aria-label={isEn ? 'Close notification' : 'বার্তা বন্ধ করুন'}
          className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#CBD5E1] transition-colors hover:bg-white/10 hover:text-white"
        >
          <X className="h-3.5 w-3.5" strokeWidth={2.2} />
        </button>

        {/* Small downward pointer aimed at the Buy Me a Coffee button */}
        <span
          aria-hidden="true"
          className={`absolute -bottom-[6px] h-2.5 w-2.5 rotate-45 border-r border-b ${pointerClass} ${
            snackbarState === 'copied'
              ? 'border-[#F5C563]/60 bg-[#0F223D]'
              : 'border-[#DC2626]/60 bg-[#7F1D1D]'
          }`}
        />
      </div>
    );

  return (
    <footer className="w-full overflow-x-clip bg-[#10243B] pt-2 pb-[calc(80px+env(safe-area-inset-bottom))] text-white md:pt-3.5 md:pb-3.5">
      {/* ==================== Mobile Footer (Ultra-Compact & Minimal) ==================== */}
      <div className="mx-auto max-w-[1040px] px-3 md:hidden">
        {/* Row 1: Logo (left) & Install + Uptodown Badges (right), Tagline below */}
        <div>
          <div className="flex items-center justify-between gap-2">
            <Link
              to="/"
              aria-label={isEn ? 'MobileBoi home page' : 'মোবাইল বই হোম পেজ'}
              className="inline-flex shrink-0 items-center focus-visible:outline-2 focus-visible:outline-white"
            >
              <picture className="block">
                <source srcSet={WHITE_LOGO_WEBP} type="image/webp" />
                <img
                  src={WHITE_LOGO_SRC}
                  alt={`${settings.siteName || 'MOBILE BOI'} — ${isEn ? 'MobileBoi' : 'মোবাইল বই'}`}
                  width={580}
                  height={156}
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="h-auto w-[96px] object-contain min-[360px]:w-[106px] min-[390px]:w-[114px]"
                />
              </picture>
            </Link>

            {!isInstalled && (
              <div className="-my-1 flex shrink-0 items-center gap-1.5">
                <FooterAppDownloadBadge compact />
                <a
                  href={UPTODOWN_APP_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  title="Download MobileBoi"
                  className="inline-flex min-h-[32px] shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                >
                  <img
                    src={UPTODOWN_BADGE_SRC}
                    alt="Download MobileBoi"
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    referrerPolicy="no-referrer"
                    className="h-[24px] w-auto max-w-[92px] rounded-[4px] object-contain transition-opacity duration-150 hover:opacity-90 active:scale-[0.97] min-[360px]:h-[26px] min-[360px]:max-w-[100px]"
                  />
                </a>
              </div>
            )}
          </div>

          <p className="text-[9px] leading-[1.25] text-[#CBD5E1] min-[360px]:text-[9.5px]">
            {isEn
              ? 'Free digital library of Bengali books & e-books.'
              : 'বিনামূল্যে বাংলা বই ও ই-বুকের ডিজিটাল পাঠাগার।'}
          </p>
        </div>

        {/* Row 2: Library & Info/Policies Side-by-Side 2x2 Divider Grids */}
        <div className="relative mt-1.5 grid grid-cols-2 items-stretch">
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0.5 bottom-0.5 left-1/2 w-px -translate-x-1/2 bg-white/[0.15]"
          />

          {/* Left Column: পাঠাগার / Library */}
          <nav aria-label={isEn ? 'Library' : 'পাঠাগার'} className="min-w-0 pr-2">
            <h3 className="text-center text-[11px] font-bold leading-[1.2] text-white min-[360px]:text-[11.5px]">
              {isEn ? 'Library' : 'পাঠাগার'}
            </h3>
            <ul className="mt-1 grid grid-cols-2">
              {libraryLinks.map((item, idx) => (
                <li
                  key={item.to}
                  className={`min-w-0 ${idx % 2 === 0 ? 'border-r border-white/[0.14]' : ''} ${
                    idx < 2 ? 'border-b border-white/[0.14]' : ''
                  }`}
                >
                  <Link
                    to={item.to}
                    className="flex min-h-[24px] items-center justify-center px-1 py-0.5 text-center text-[10px] leading-[1.2] whitespace-nowrap text-[#CBD5E1] transition-colors duration-150 hover:text-white active:text-white min-[360px]:text-[10.5px] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>

          {/* Right Column: তথ্য ও নীতিমালা / Info & Policies */}
          <nav aria-label={isEn ? 'Info & Policies' : 'তথ্য ও নীতিমালা'} className="min-w-0 pl-2">
            <h3 className="text-center text-[11px] font-bold leading-[1.2] text-white min-[360px]:text-[11.5px]">
              {isEn ? 'Info & Policies' : 'তথ্য ও নীতিমালা'}
            </h3>
            <ul className="mt-1 grid grid-cols-[1.16fr_0.84fr]">
              {infoLinks.map((item, idx) => (
                <li
                  key={item.to}
                  className={`min-w-0 ${idx % 2 === 0 ? 'border-r border-white/[0.14]' : ''} ${
                    idx < 2 ? 'border-b border-white/[0.14]' : ''
                  }`}
                >
                  <Link
                    to={item.to}
                    className="flex min-h-[24px] items-center justify-center px-1 py-0.5 text-center text-[8.6px] leading-[1.2] whitespace-nowrap text-[#CBD5E1] transition-colors duration-150 hover:text-white active:text-white min-[360px]:text-[9.5px] min-[390px]:text-[10px] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    {item.label}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
        </div>

        {/* Row 3: Support Section (Divider Top & Bottom, No Box) */}
        <div className="relative mt-1.5 flex items-center justify-between gap-2 border-y border-white/[0.15] py-1">
          {renderSnackbarPopover('right-10')}

          <div className="flex min-w-0 items-center gap-1.5">
            <Heart
              className="h-[14px] w-[14px] shrink-0 text-[#F87171]"
              strokeWidth={2.1}
              aria-hidden="true"
            />
            <div className="min-w-0">
              <p className="text-[10.8px] font-bold leading-[1.2] text-white min-[360px]:text-[11.2px]">
                {isEn ? 'Support Us' : 'সহযোগিতা করুন'}
              </p>
              <p className="truncate text-[9px] leading-[1.2] text-[#CBD5E1] min-[360px]:text-[9.5px]">
                {isEn ? 'Help keep this library running.' : 'পাঠাগারটি সচল রাখতে পাশে থাকুন।'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyUpi()}
            aria-label={
              isEn ? 'Buy Me a Coffee — Copy UPI ID' : 'Buy Me a Coffee — UPI ID কপি করুন'
            }
            className="inline-flex min-h-[28px] shrink-0 items-center gap-1.5 bg-transparent px-1 py-0.5 text-[10.8px] font-semibold leading-none whitespace-nowrap transition-opacity duration-150 hover:opacity-85 active:scale-[0.97] min-[360px]:text-[11.2px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C563]"
          >
            <Coffee
              className="h-[13.5px] w-[13.5px] shrink-0 text-[#F5C563]"
              strokeWidth={2.1}
              aria-hidden="true"
            />
            <span className="mb-text-shimmer-gold-on-dark">Buy Me a Coffee</span>
          </button>
        </div>

        {/* Row 4: Centered Total Visits, Copyright & Single-Line Developer Info */}
        <div className="mt-1.5 flex flex-col items-center text-center">
          <VisitorCounter layout="footer-inline" />

          <p className="mt-0.5 text-[9.5px] leading-[1.28] text-[#CBD5E1] min-[360px]:text-[10px]">
            {isEn
              ? `© ${currentYear} MobileBoi. All rights reserved.`
              : `© ${currentYear} মোবাইল বই। সর্বস্বত্ব সংরক্ষিত।`}
          </p>

          <p className="mt-0.5 max-w-full whitespace-nowrap text-[8.8px] leading-[1.28] text-[#CBD5E1] min-[360px]:text-[9.4px] min-[390px]:text-[10px]">
            {isEn ? 'Design & Development: ' : 'ডিজাইন ও ডেভেলপমেন্ট: '}
            <a
              href="https://sayankumarpatra.web.app"
              target="_blank"
              rel="noopener noreferrer"
              className="text-inherit underline decoration-dotted decoration-[#CBD5E1]/75 underline-offset-[2px] hover:text-white"
            >
              {isEn ? 'Sayan Kumar Patra' : 'সায়ান কুমার পাত্র'}
            </a>
            {isEn ? ' | Founder – Habajaba Tech' : ' | প্রতিষ্ঠাতা – হাবাজাবা টেক'}
          </p>
        </div>
      </div>

      {/* ==================== Desktop Footer (Unchanged) ==================== */}
      <div className="mx-auto hidden max-w-[1040px] px-3 sm:px-5 md:block">
        {/* Row 1: Logo (left) & Install Button (right) + Short Tagline */}
        <div className="flex items-center justify-between gap-2.5">
          <Link
            to="/"
            aria-label={isEn ? 'MobileBoi home page' : 'মোবাইল বই হোম পেজ'}
            className="inline-flex shrink-0 items-center focus-visible:outline-2 focus-visible:outline-white"
          >
            <picture className="block">
              <source srcSet={WHITE_LOGO_WEBP} type="image/webp" />
              <img
                src={WHITE_LOGO_SRC}
                alt={`${settings.siteName || 'MOBILE BOI'} — ${isEn ? 'MobileBoi' : 'মোবাইল বই'}`}
                width={580}
                height={156}
                loading="lazy"
                decoding="async"
                draggable={false}
                referrerPolicy="no-referrer"
                className="h-auto w-[136px] object-contain sm:w-[158px]"
              />
            </picture>
          </Link>

          {!isInstalled && (
            <div className="flex shrink-0 items-center gap-2">
              <FooterAppDownloadBadge />
              <a
                href={UPTODOWN_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                title="Download MobileBoi"
                className="inline-flex min-h-[36px] shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                <img
                  src={UPTODOWN_BADGE_SRC}
                  alt="Download MobileBoi"
                  loading="lazy"
                  decoding="async"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="h-[29px] w-auto rounded-[5px] object-contain transition-opacity duration-150 hover:opacity-90 active:scale-[0.97]"
                />
              </a>
            </div>
          )}
        </div>

        <p className="mt-0.5 text-[11px] leading-[1.4] text-[#CBD5E1] sm:text-[12.5px]">
          {isEn
            ? 'Free digital library of Bengali books & e-books.'
            : 'বিনামূল্যে বাংলা বই ও ই-বুকের ডিজিটাল পাঠাগার।'}
        </p>

        {/* Row 2: Two Equal Side-by-Side 2x2 Link Grids with Centered Headings & Thin Vertical Divider */}
        <div className="relative mt-2.5 grid grid-cols-2 items-stretch sm:mt-3">
          {/* Subtle centered vertical divider */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute top-0.5 bottom-0.5 left-1/2 w-px -translate-x-1/2 bg-gradient-to-b from-transparent via-[#4B607A]/70 to-transparent"
          />

          {/* Left Column: পাঠাগার / Library */}
          <nav aria-label={isEn ? 'Library' : 'পাঠাগার'} className="min-w-0 pr-2.5 sm:pr-6">
            <div className="mx-auto w-fit max-w-full">
              <h3 className="text-center text-[12.5px] font-bold leading-[1.3] text-white sm:text-[14px]">
                {isEn ? 'Library' : 'পাঠাগার'}
              </h3>
              <ul className="mt-1 grid grid-cols-[auto_auto] justify-items-start gap-x-5 gap-y-0.5 sm:mt-1.5 sm:gap-x-9 sm:gap-y-1">
                {libraryLinks.map((item) => (
                  <li key={item.to} className="min-w-0">
                    <Link
                      to={item.to}
                      className="block whitespace-nowrap text-left text-[10px] leading-[1.55] text-[#CBD5E1] transition-colors duration-150 hover:text-white min-[360px]:text-[10.5px] min-[400px]:text-[11px] sm:text-[12.5px] focus-visible:outline-2 focus-visible:outline-white"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </nav>

          {/* Right Column: তথ্য ও নীতিমালা / Info & Policies */}
          <nav aria-label={isEn ? 'Info & Policies' : 'তথ্য ও নীতিমালা'} className="min-w-0 pl-2.5 sm:pl-6">
            <div className="mx-auto w-fit max-w-full">
              <h3 className="text-center text-[12.5px] font-bold leading-[1.3] text-white sm:text-[14px]">
                {isEn ? 'Info & Policies' : 'তথ্য ও নীতিমালা'}
              </h3>
              <ul className="mt-1 grid grid-cols-[auto_auto] justify-items-start gap-x-2.5 gap-y-0.5 sm:mt-1.5 sm:gap-x-7 sm:gap-y-1">
                {infoLinks.map((item) => (
                  <li key={item.to} className="min-w-0">
                    <Link
                      to={item.to}
                      className="block truncate text-left text-[9.5px] leading-[1.55] text-[#CBD5E1] transition-colors duration-150 hover:text-white min-[360px]:text-[10px] min-[400px]:text-[10.5px] sm:text-[12.5px] focus-visible:outline-2 focus-visible:outline-white"
                    >
                      {item.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>
          </nav>
        </div>

        {/* Row 3: Compact Rounded Support Card (No Large QR, UPI Copy Preserved) */}
        <div className="relative mt-2.5 flex items-center justify-between gap-2 rounded-[10px] border border-white/10 bg-[#162C47]/95 px-2.5 py-2 sm:mt-3 sm:rounded-[11px] sm:px-3.5 sm:py-2">
          {/* Anchored Above-Button Notification on UPI ID Copy */}
          {snackbarState !== 'hidden' && (
            <div
              role="status"
              aria-live="polite"
              className={`animate-popover-up absolute inset-x-0 bottom-[calc(100%+10px)] z-50 flex w-full items-start gap-2.5 rounded-[12px] border px-3 py-2.5 text-white shadow-[0_12px_32px_rgba(6,16,32,0.55)] sm:left-auto sm:right-0 sm:w-[380px] ${
                snackbarState === 'copied'
                  ? 'border-[#F5C563]/60 bg-[#0F223D]'
                  : 'border-[#DC2626]/60 bg-[#7F1D1D]'
              }`}
            >
              {snackbarState === 'copied' ? (
                <>
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F5C563]/15 ring-1 ring-[#F5C563]/45">
                    <CheckCircle2
                      className="h-4 w-4 text-[#F5C563]"
                      strokeWidth={2.3}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0 flex-1 text-left">
                    <p className="flex items-center gap-1.5 text-[12.5px] font-bold leading-[1.3] text-[#FDE68A]">
                      <span>{isEn ? 'UPI ID Copied!' : 'UPI ID কপি হয়েছে!'}</span>
                      <Coffee className="h-3.5 w-3.5 shrink-0 text-[#F5C563]" strokeWidth={2.2} aria-hidden="true" />
                    </p>
                    <p className="mt-1 text-[11px] leading-[1.48] text-[#E2E8F0]">
                      {isEn
                        ? 'Sir/Madam, please paste the copied UPI ID into any UPI app on your phone to support us.'
                        : 'স্যার/ম্যাডাম, আপনার মোবাইলে থাকা যেকোনো UPI অ্যাপে কপি করা UPI ID টি পেস্ট করে আমাদেরকে সহযোগিতা করুন।'}
                    </p>
                  </div>
                </>
              ) : (
                <p className="flex-1 text-left text-[11.5px] font-medium leading-[1.45] text-white">
                  {isEn
                    ? 'Could not copy the UPI ID. Please try again.'
                    : 'UPI ID কপি করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'}
                </p>
              )}

              <button
                type="button"
                onClick={hideSnackbar}
                aria-label={isEn ? 'Close notification' : 'বার্তা বন্ধ করুন'}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#CBD5E1] transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>

              {/* Small downward pointer aimed at the Buy Me a Coffee button */}
              <span
                aria-hidden="true"
                className={`absolute right-12 -bottom-[6px] h-2.5 w-2.5 rotate-45 border-r border-b sm:right-14 ${
                  snackbarState === 'copied'
                    ? 'border-[#F5C563]/60 bg-[#0F223D]'
                    : 'border-[#DC2626]/60 bg-[#7F1D1D]'
                }`}
              />
            </div>
          )}

          <div className="flex min-w-0 items-center gap-1.5 sm:gap-2">
            <Heart
              className="h-[15px] w-[15px] shrink-0 text-[#F87171] sm:h-[17px] sm:w-[17px]"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <div className="flex min-w-0 flex-col sm:flex-row sm:items-center sm:gap-2">
              <span className="text-[11.5px] font-bold leading-[1.25] whitespace-nowrap text-white sm:text-[13.5px]">
                {isEn ? 'Support Us' : 'সহযোগিতা করুন'}
              </span>
              <span
                aria-hidden="true"
                className="hidden h-3 w-px shrink-0 bg-white/30 sm:inline-block"
              />
              <span className="truncate text-[9.5px] leading-[1.3] text-[#CBD5E1] min-[390px]:text-[10px] sm:text-[12px]">
                {isEn ? 'Help keep this library running.' : 'পাঠাগারটি সচল রাখতে পাশে থাকুন।'}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleCopyUpi()}
            aria-label={
              isEn ? 'Buy Me a Coffee — Copy UPI ID' : 'Buy Me a Coffee — UPI ID কপি করুন'
            }
            className="mb-coffee-shimmer inline-flex shrink-0 items-center gap-1 rounded-[7px] border border-[#F5C563]/90 bg-[#19304C] px-2 py-[5px] text-[10px] font-semibold leading-none whitespace-nowrap text-[#FDE68A] transition-all duration-150 hover:border-[#F5C563] hover:bg-[#F5C563]/15 active:scale-[0.97] min-[390px]:gap-1.5 min-[390px]:px-2.5 min-[390px]:text-[10.5px] sm:rounded-[8px] sm:px-3 sm:py-[6px] sm:text-[11.5px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C563]"
          >
            <Coffee
              className="h-[11.5px] w-[11.5px] shrink-0 text-[#F5C563] sm:h-[13px] sm:w-[13px]"
              strokeWidth={2.2}
              aria-hidden="true"
            />
            <span>Buy Me a Coffee</span>
          </button>
        </div>

        {/* Row 4: Thin Horizontal Divider, Left Credits & Right Live Visitor Counter Above 3 Logos */}
        <div className="mt-2.5 flex items-end justify-between gap-2.5 border-t border-white/15 pt-2 sm:mt-3 sm:items-center sm:gap-4 sm:pt-2.5">
          <div className="min-w-0 flex-1 text-left text-[9.5px] font-normal leading-[1.46] text-[#CBD5E1] min-[360px]:text-[10px] min-[390px]:text-[10.5px] sm:text-[11.5px] sm:leading-[1.52]">
            <p>
              {isEn
                ? `© ${currentYear} MobileBoi. All rights reserved.`
                : `© ${currentYear} মোবাইল বই। সর্বস্বত্ব সংরক্ষিত।`}
            </p>
            <p>
              {isEn ? 'Design & Development: ' : 'ডিজাইন ও ডেভেলপমেন্ট: '}
              <a
                href="https://sayankumarpatra.web.app"
                target="_blank"
                rel="noopener noreferrer"
                className="text-inherit underline decoration-dotted decoration-[#CBD5E1]/75 underline-offset-[3px] hover:text-white"
              >
                {isEn ? 'Sayan Kumar Patra' : 'সায়ান কুমার পাত্র'}
              </a>
            </p>
            <p>{isEn ? 'Founder — Habajaba Tech' : 'প্রতিষ্ঠাতা — হাবাজাবা টেক'}</p>
          </div>

          <div className="flex shrink-0 flex-col items-end gap-1.5">
            <VisitorCounter layout="footer-inline" />

            <div className="flex shrink-0 items-center gap-1.5">
              {/* 1. Mobile Boi Official Logo */}
              <div className="flex h-[19px] w-[32px] items-center justify-center overflow-hidden rounded-[4px] border border-white/15 bg-[#152D4A] p-[1.5px] sm:h-[22px] sm:w-[36px] sm:p-[2px]">
                <picture className="flex h-full w-full items-center justify-center">
                  <source srcSet="/assets/aistudio/logo-center-btn.webp" type="image/webp" />
                  <img
                    src="/assets/aistudio/20261226_184646_2b97065f.png"
                    alt={isEn ? 'MobileBoi' : 'মোবাইল বই'}
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                </picture>
              </div>

              {/* 2. Habajaba Tech Official Logo */}
              <div className="flex h-[19px] w-[32px] items-center justify-center overflow-hidden rounded-[4px] border border-white/15 bg-[linear-gradient(180deg,#080010_0%,#1E0139_52%,#45017A_100%)] sm:h-[22px] sm:w-[36px]">
                <picture className="flex h-full w-full items-center justify-center">
                  <source srcSet={BADGE_HABAJABA_WEBP} type="image/webp" />
                  <img
                    src={BADGE_HABAJABA_SRC}
                    alt={isEn ? 'Habajaba Tech' : 'হাবাজাবা টেক'}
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
              <div className="flex h-[19px] w-[32px] items-center justify-center overflow-hidden rounded-[4px] border border-white/15 bg-black p-[1.5px] sm:h-[22px] sm:w-[36px] sm:p-[2px]">
                <picture className="flex h-full w-full items-center justify-center">
                  <source srcSet={BADGE_SAYAN_WEBP} type="image/webp" />
                  <img
                    src={BADGE_SAYAN_SRC}
                    alt={isEn ? 'Sayan Kumar Patra' : 'সায়ান কুমার পাত্র'}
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
  );
}

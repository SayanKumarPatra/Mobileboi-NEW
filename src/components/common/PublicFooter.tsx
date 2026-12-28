import { Coffee, Heart } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/useSiteSettings.tsx';
import { toBengaliNumber } from '../../utils/format.ts';
import { FooterAppDownloadBadge } from '../pwa/FooterAppDownloadBadge.tsx';
import { ContactModal } from './ContactModal.tsx';
import {
  DONATION_UPI_DEEP_LINK,
  UpiDonationModal,
} from './UpiDonationModal.tsx';
import { VisitorCounter } from './VisitorCounter.tsx';

const WHITE_LOGO_SRC = '/assets/aistudio/20261226_184452_9aef5504.png';
const WHITE_LOGO_WEBP = '/assets/aistudio/logo-white-trimmed.webp';

const LIBRARY_LINKS = [
  { to: '/', label: 'হোম' },
  { to: '/explore', label: 'বই খুঁজুন' },
  { to: '/library', label: 'লাইব্রেরি' },
  { to: '/downloads', label: 'ডাউনলোড' },
];

export function PublicFooter() {
  const { settings } = useSiteSettings();
  const [contactOpen, setContactOpen] = useState(false);
  const [donationOpen, setDonationOpen] = useState(false);
  const fallbackTimerRef = useRef<number | null>(null);
  const currentYear = toBengaliNumber(new Date().getFullYear());

  useEffect(() => {
    const clearFallback = () => {
      if (document.hidden && fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
        fallbackTimerRef.current = null;
      }
    };
    document.addEventListener('visibilitychange', clearFallback);
    return () => {
      document.removeEventListener('visibilitychange', clearFallback);
      if (fallbackTimerRef.current !== null) {
        window.clearTimeout(fallbackTimerRef.current);
      }
    };
  }, []);

  const handleDonateClick = () => {
    // Allow the native upi:// anchor intent to launch immediately;
    // if the browser stays visible (e.g. desktop or no UPI handler), show copy fallback.
    if (fallbackTimerRef.current !== null) {
      window.clearTimeout(fallbackTimerRef.current);
    }
    fallbackTimerRef.current = window.setTimeout(() => {
      fallbackTimerRef.current = null;
      if (!document.hidden) {
        setDonationOpen(true);
      }
    }, 750);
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

          {/* Row 3: Left-shifted পাঠাগার & তথ্য ও নীতিমালা + Compact Donation section */}
          <div className="grid grid-cols-[21fr_34fr_45fr] items-stretch gap-x-0 sm:grid-cols-[160px_210px_minmax(0,1fr)] md:grid-cols-[190px_250px_minmax(0,1fr)]">
            {/* Column 1: পাঠাগার */}
            <nav aria-label="পাঠাগার" className="min-w-0 pr-[5px] sm:pr-4">
              <h3 className="text-[11.5px] font-semibold leading-[16px] text-white min-[390px]:text-[12.5px] sm:text-[13px]">
                পাঠাগার
              </h3>
              <ul className="mt-[2px]">
                {LIBRARY_LINKS.map((item) => (
                  <li key={item.to}>
                    <Link
                      to={item.to}
                      className="block truncate text-[11px] leading-[18px] text-[#CBD5E1] transition-colors duration-150 hover:text-white min-[360px]:text-[11.5px] sm:text-[12px] focus-visible:outline-2 focus-visible:outline-white"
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
              className="min-w-0 border-x border-[#405268] px-[6px] sm:px-4"
            >
              <h3 className="text-[11.5px] font-semibold leading-[16px] text-white min-[390px]:text-[12.5px] sm:text-[13px]">
                তথ্য ও নীতিমালা
              </h3>
              <ul className="mt-[2px]">
                <li>
                  <Link
                    to="/about"
                    className="block truncate text-[11px] leading-[18px] text-[#CBD5E1] transition-colors duration-150 hover:text-white min-[360px]:text-[11.5px] sm:text-[12px] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    আমাদের সম্পর্কে
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about#privacy"
                    className="block truncate text-[11px] leading-[18px] text-[#CBD5E1] transition-colors duration-150 hover:text-white min-[360px]:text-[11.5px] sm:text-[12px] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    গোপনীয়তা নীতি
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about#copyright"
                    className="block truncate text-[11px] leading-[18px] text-[#CBD5E1] transition-colors duration-150 hover:text-white min-[360px]:text-[11.5px] sm:text-[12px] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    ব্যবহারের শর্তাবলি
                  </Link>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => setContactOpen(true)}
                    className="block w-full truncate text-left text-[11px] leading-[18px] text-[#CBD5E1] transition-colors duration-150 hover:text-white min-[360px]:text-[11.5px] sm:text-[12px] focus-visible:outline-2 focus-visible:outline-white"
                  >
                    যোগাযোগ করুন
                  </button>
                </li>
              </ul>
            </nav>

            {/* Column 3: সহযোগিতা করুন (Direct UPI Donation — no QR code, no forced amount) */}
            <div className="flex min-w-0 flex-col justify-between pl-[7px] sm:pl-5">
              <div>
                <h3 className="flex items-center gap-1 text-[11.5px] font-semibold leading-[16px] text-white min-[390px]:text-[12.5px] sm:gap-1.5 sm:text-[13px]">
                  <Heart
                    className="h-[13px] w-[13px] shrink-0 text-[#F87171] sm:h-[14px] sm:w-[14px]"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span className="truncate">সহযোগিতা করুন</span>
                </h3>
                <p className="mt-1 line-clamp-2 max-w-[34ch] text-[10.5px] leading-[1.35] text-[#CBD5E1] min-[390px]:text-[11px] sm:text-[12px] sm:leading-[1.45]">
                  মোবাইল বই ভালো লাগলে, পাঠাগারটি সচল রাখতে পাশে থাকুন।
                </p>
              </div>

              <div className="mt-1.5 sm:mt-2">
                <a
                  href={DONATION_UPI_DEEP_LINK}
                  onClick={handleDonateClick}
                  aria-label="UPI দিয়ে মোবাইল বই-এ সহযোগিতা করুন (Buy Me a Coffee)"
                  className="inline-flex items-center gap-1 rounded-[8px] border border-[#F5C563]/85 bg-[#172C47]/80 px-2 py-1 text-[10.5px] font-semibold leading-none whitespace-nowrap text-[#FDE68A] transition-all duration-150 hover:border-[#F5C563] hover:bg-[#F5C563]/15 active:scale-[0.97] min-[390px]:gap-1.5 min-[390px]:px-2.5 min-[390px]:py-[5px] min-[390px]:text-[11px] sm:px-3 sm:py-1.5 sm:text-[12px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F5C563]"
                >
                  <Coffee
                    className="h-[12px] w-[12px] shrink-0 text-[#F5C563] sm:h-[14px] sm:w-[14px]"
                    strokeWidth={2.2}
                    aria-hidden="true"
                  />
                  <span>Buy Me a Coffee</span>
                </a>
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

            <div className="flex shrink-0 flex-col items-center gap-1.5 sm:border-l sm:border-[#405268] sm:pl-4">
              <VisitorCounter layout="footer-inline" />

              <div className="flex shrink-0 items-center gap-1.5">
                {/* 1. Mobile Boi Official Logo */}
                <div className="flex h-[28px] w-[46px] items-center justify-center overflow-hidden rounded-[5px] border border-white/15 bg-[#152D4A] p-[3px] sm:h-[30px] sm:w-[50px]">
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
                <div className="flex h-[28px] w-[46px] items-center justify-center overflow-hidden rounded-[5px] border border-white/15 bg-[linear-gradient(180deg,#080010_0%,#1E0139_52%,#45017A_100%)] sm:h-[30px] sm:w-[50px]">
                  <img
                    src="/assets/aistudio/FB_IMG_1798446512639_93ea9924.jpg"
                    alt="হাবাজাবা টেক"
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                </div>

                {/* 3. Sayan Kumar Patra Official Personal Logo */}
                <div className="flex h-[28px] w-[46px] items-center justify-center overflow-hidden rounded-[5px] border border-white/15 bg-black p-[2px] sm:h-[30px] sm:w-[50px]">
                  <img
                    src="/assets/aistudio/IMG_20261228_135901_b0ef0151.png"
                    alt="সায়ান কুমার পাত্র"
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    className="h-full w-full object-contain"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </footer>

      <ContactModal open={contactOpen} onClose={() => setContactOpen(false)} />
      <UpiDonationModal open={donationOpen} onClose={() => setDonationOpen(false)} />
    </>
  );
}

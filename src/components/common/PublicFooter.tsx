import { Link } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/useSiteSettings.tsx';
import { toBengaliNumber } from '../../utils/format.ts';
import { FooterAppDownloadBadge } from '../pwa/FooterAppDownloadBadge.tsx';
import { BrandLogo } from './BrandLogo.tsx';
import { VisitorCounter } from './VisitorCounter.tsx';

export function PublicFooter() {
  const { settings } = useSiteSettings();
  const currentYear = toBengaliNumber(new Date().getFullYear());

  return (
    <footer className="border-t border-[#E2E8F0] bg-white dark:border-[#24395A] dark:bg-[#13223A]">
      <div className="mx-auto max-w-[1280px] px-4 pt-5 pb-[calc(104px+env(safe-area-inset-bottom))] sm:px-6 sm:pt-6 md:pb-5">
        <div className="grid grid-cols-1 gap-4 text-left md:grid-cols-12 md:gap-6">
          {/* Brand Section — Left Aligned */}
          <div className="flex min-w-0 flex-col items-start text-left md:col-span-6">
            <Link to="/" className="inline-flex items-center rounded-lg">
              <BrandLogo
                siteName={settings.siteName}
                logoUrl={settings.siteLogoUrl}
                variant="light-bg"
                compact
              />
            </Link>
            <p className="mt-1.5 max-w-sm text-[13px] leading-[1.55] text-[#64748B] dark:text-[#94A3B8]">
              {settings.footerTagline ||
                'বাংলা পাঠকদের জন্য একটি সহজ, নির্ভরযোগ্য ও বিনামূল্যের ডিজিটাল ই-বুক পাঠাগার।'}
            </p>
            <FooterAppDownloadBadge />
          </div>

          {/* Navigation Links — Left Aligned (2 compact columns) */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-3 text-left md:col-span-6 md:gap-6">
            <nav aria-label="প্রয়োজনীয় লিংক">
              <h3 className="text-[13px] font-semibold text-[#0B192C] dark:text-white">
                পাঠাগার
              </h3>
              <ul className="mt-1 space-y-0.5 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
                <li>
                  <Link
                    to="/"
                    className="inline-flex min-h-[26px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    হোম
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore"
                    className="inline-flex min-h-[26px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    বই খুঁজুন
                  </Link>
                </li>
                <li>
                  <Link
                    to="/library"
                    className="inline-flex min-h-[26px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    লাইব্রেরি
                  </Link>
                </li>
                <li>
                  <Link
                    to="/downloads"
                    className="inline-flex min-h-[26px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    ডাউনলোড
                  </Link>
                </li>
              </ul>
            </nav>

            <nav aria-label="তথ্য ও নীতিমালা">
              <h3 className="text-[13px] font-semibold text-[#0B192C] dark:text-white">
                তথ্য ও নীতিমালা
              </h3>
              <ul className="mt-1 space-y-0.5 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
                <li>
                  <Link
                    to="/about"
                    className="inline-flex min-h-[26px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    আমাদের সম্পর্কে
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="inline-flex min-h-[26px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    যোগাযোগ
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about#privacy"
                    className="inline-flex min-h-[26px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    গোপনীয়তা নীতি
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about#copyright"
                    className="inline-flex min-h-[26px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    ব্যবহারের শর্তাবলি
                  </Link>
                </li>
              </ul>
            </nav>
          </div>
        </div>

        {/* Bottom Center Section — Visitor Counter & Dynamic Copyright */}
        <div className="mt-3.5 flex flex-col items-center justify-center gap-0.5 border-t border-[#E2E8F0] pt-3 text-center text-[12.5px] text-[#64748B] sm:mt-4 dark:border-[#24395A] dark:text-[#94A3B8]">
          <VisitorCounter />
          <p>© {currentYear} মোবাইল বই। সর্বস্বত্ব সংরক্ষিত।</p>
        </div>
      </div>
    </footer>
  );
}

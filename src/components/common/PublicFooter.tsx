import { AtSign, Globe, Mail, PlayCircle } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/useSiteSettings.tsx';
import { isSafeHttpUrl } from '../../utils/format.ts';
import { FooterAppDownloadBadge } from '../pwa/FooterAppDownloadBadge.tsx';
import { BrandLogo } from './BrandLogo.tsx';
import { VisitorCounter } from './VisitorCounter.tsx';

export function PublicFooter() {
  const { settings } = useSiteSettings();

  const socialLinks = [
    { label: 'Facebook', url: settings.facebookUrl, icon: Globe },
    { label: 'YouTube', url: settings.youtubeUrl, icon: PlayCircle },
    { label: 'X (Twitter)', url: settings.twitterUrl, icon: AtSign },
  ].filter((item) => isSafeHttpUrl(item.url));

  const hasContactInfo = Boolean(settings.contactEmail) || socialLinks.length > 0;

  return (
    <footer className="mt-6 border-t border-[#E2E8F0] bg-white sm:mt-10 dark:border-[#24395A] dark:bg-[#13223A]">
      <div className="mx-auto max-w-[1280px] px-4 py-6 sm:px-6 sm:py-10">
        <div className="grid grid-cols-1 gap-6 md:grid-cols-12 md:gap-8">
          {/* Brand & Tagline */}
          <div className="min-w-0 md:col-span-5">
            <Link to="/" className="inline-flex items-center rounded-lg">
              <BrandLogo
                siteName={settings.siteName}
                logoUrl={settings.siteLogoUrl}
                variant="light-bg"
                compact
              />
            </Link>
            <p className="mt-2.5 max-w-sm text-[13px] leading-[1.65] text-[#64748B] sm:text-sm dark:text-[#94A3B8]">
              {settings.footerTagline ||
                'বাংলা পাঠকদের জন্য একটি সহজ, নির্ভরযোগ্য ও বিনামূল্যের ডিজিটাল ই-বুক পাঠাগার।'}
            </p>
            <FooterAppDownloadBadge />
          </div>

          {/* Mobile 2-column compact link grid / Desktop separate columns */}
          <div className="grid grid-cols-2 gap-x-6 gap-y-5 md:col-span-5 md:gap-8">
            <nav aria-label="প্রয়োজনীয় লিংক">
              <h3 className="text-[13px] font-semibold text-[#0B192C] dark:text-white">
                পাঠাগার
              </h3>
              <ul className="mt-2 space-y-1 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
                <li>
                  <Link
                    to="/"
                    className="inline-flex min-h-[32px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    হোম
                  </Link>
                </li>
                <li>
                  <Link
                    to="/explore"
                    className="inline-flex min-h-[32px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    বই খুঁজুন
                  </Link>
                </li>
                <li>
                  <Link
                    to="/library"
                    className="inline-flex min-h-[32px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    লাইব্রেরি
                  </Link>
                </li>
                <li>
                  <Link
                    to="/downloads"
                    className="inline-flex min-h-[32px] items-center hover:text-[#102447] dark:hover:text-white"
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
              <ul className="mt-2 space-y-1 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
                <li>
                  <Link
                    to="/about"
                    className="inline-flex min-h-[32px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    আমাদের সম্পর্কে
                  </Link>
                </li>
                <li>
                  <Link
                    to="/contact"
                    className="inline-flex min-h-[32px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    যোগাযোগ
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about#privacy"
                    className="inline-flex min-h-[32px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    গোপনীয়তা নীতি
                  </Link>
                </li>
                <li>
                  <Link
                    to="/about#copyright"
                    className="inline-flex min-h-[32px] items-center hover:text-[#102447] dark:hover:text-white"
                  >
                    ব্যবহারের শর্তাবলি
                  </Link>
                </li>
              </ul>
            </nav>
          </div>

          {/* Contact & Real Social Links (rendered only when configured) */}
          {hasContactInfo && (
            <div className="min-w-0 md:col-span-2">
              <h3 className="text-[13px] font-semibold text-[#0B192C] dark:text-white">
                যুক্ত থাকুন
              </h3>
              {settings.contactEmail && (
                <a
                  href={`mailto:${settings.contactEmail}`}
                  className="mt-2 inline-flex max-w-full items-center gap-1.5 text-[12.5px] text-[#64748B] hover:text-[#102447] dark:text-[#94A3B8] dark:hover:text-white"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0" />
                  <span className="truncate font-mono">{settings.contactEmail}</span>
                </a>
              )}
              {socialLinks.length > 0 && (
                <div className="mt-3 flex flex-wrap items-center gap-2">
                  {socialLinks.map((item) => {
                    const Icon = item.icon;
                    return (
                      <a
                        key={item.label}
                        href={item.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        aria-label={item.label}
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] text-[#102447] transition-colors hover:border-[#102447] hover:bg-white dark:border-[#24395A] dark:bg-[#0B1526] dark:text-[#E2E8F0] dark:hover:border-[#C4A46B]"
                      >
                        <Icon className="h-4 w-4" strokeWidth={2} />
                      </a>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        <div className="mt-6 flex flex-col items-center gap-2 border-t border-[#E2E8F0] pt-4 text-center text-[12.5px] text-[#64748B] sm:mt-8 sm:flex-row sm:items-center sm:justify-between sm:text-left dark:border-[#24395A] dark:text-[#94A3B8]">
          <p>© ২০২৬ {settings.siteName}। সর্বস্বত্ব সংরক্ষিত।</p>
          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1 sm:justify-end">
            <VisitorCounter />
            <p className="hidden sm:block">বিনামূল্যে বাংলা ই-বুক পাঠাগার</p>
          </div>
        </div>
      </div>
    </footer>
  );
}

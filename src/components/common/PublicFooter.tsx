import { Link } from 'react-router-dom';
import { useSiteSettings } from '../../hooks/useSiteSettings.tsx';
import { BrandLogo } from './BrandLogo.tsx';

export function PublicFooter() {
  const { settings } = useSiteSettings();

  return (
    <footer className="mt-4 border-t border-[#E2E8F0] bg-white sm:mt-8 dark:border-[#24395A] dark:bg-[#13223A]">
      <div className="mx-auto max-w-[1280px] px-4 py-5 sm:px-6 sm:py-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-start">
          <div className="max-w-md">
            <Link to="/" className="inline-flex items-center">
              <BrandLogo siteName={settings.siteName} logoUrl={settings.siteLogoUrl} variant="light-bg" compact />
            </Link>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              {settings.footerTagline}
            </p>
          </div>

          <nav aria-label="ফুটার লিংক" className="flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            <Link to="/" className="inline-flex min-h-[34px] items-center hover:text-[#102447] dark:hover:text-white">
              হোম
            </Link>
            <Link to="/explore" className="inline-flex min-h-[34px] items-center hover:text-[#102447] dark:hover:text-white">
              বই খুঁজুন
            </Link>
            <Link to="/library" className="inline-flex min-h-[34px] items-center hover:text-[#102447] dark:hover:text-white">
              লাইব্রেরি
            </Link>
            <Link to="/about" className="inline-flex min-h-[34px] items-center hover:text-[#102447] dark:hover:text-white">
              আমাদের সম্পর্কে
            </Link>
            <Link to="/contact" className="inline-flex min-h-[34px] items-center hover:text-[#102447] dark:hover:text-white">
              যোগাযোগ
            </Link>
          </nav>
        </div>

        <div className="mt-4 flex flex-col gap-1 border-t border-[#E2E8F0] pt-4 text-[13px] text-[#64748B] sm:mt-6 sm:flex-row sm:items-center sm:justify-between dark:border-[#24395A] dark:text-[#94A3B8]">
          {settings.contactEmail && (
            <a href={`mailto:${settings.contactEmail}`} className="font-mono hover:text-[#102447] dark:hover:text-white">
              {settings.contactEmail}
            </a>
          )}
          <p>© ২০২৬ {settings.siteName}। সর্বস্বত্ব সংরক্ষিত।</p>
        </div>
      </div>
    </footer>
  );
}

import { type LucideIcon } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../hooks/useAppState.tsx';

interface InfoPageLayoutProps {
  icon: LucideIcon;
  title: string;
  description: string;
  pageTitle: string;
  lastUpdated?: string;
  children: ReactNode;
  footerNav?: Array<{ to: string; label: string }>;
}

export function InfoPageLayout({
  icon: Icon,
  title,
  description,
  pageTitle,
  lastUpdated,
  children,
  footerNav,
}: InfoPageLayoutProps) {
  const { language } = useAppState();
  const isEn = language === 'en';

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    document.title = `${pageTitle} — ${isEn ? 'MobileBoi' : 'মোবাইল বই'}`;
  }, [pageTitle, isEn]);

  return (
    <article className="mx-auto max-w-[840px] px-4 pt-4 pb-8 sm:px-6 sm:pt-6 sm:pb-10">
      <header className="border-b border-[#E2E8F0] pb-3.5 sm:pb-4 dark:border-[#24395A]">
        <div className="flex items-start gap-2.5">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#10243B]/[0.07] text-[#10243B] dark:bg-[#F4C542]/12 dark:text-[#F4C542]">
            <Icon className="h-[18px] w-[18px]" strokeWidth={2} aria-hidden="true" />
          </span>
          <div className="min-w-0 flex-1">
            <h1 className="text-[21px] font-bold leading-[1.25] tracking-[-0.01em] text-[#0B192C] sm:text-[24px] dark:text-[#F1F5F9]">
              {title}
            </h1>
            <p className="mt-0.5 text-[14px] leading-[1.55] text-[#475569] sm:text-[15px] dark:text-[#94A3B8]">
              {description}
            </p>
            {lastUpdated && (
              <p className="mt-1 text-[12px] font-medium text-[#64748B] sm:text-[12.5px] dark:text-[#94A3B8]">
                {isEn ? 'Last Updated: ' : 'সর্বশেষ আপডেট: '}
                {lastUpdated}
              </p>
            )}
          </div>
        </div>
      </header>

      <div className="mt-4 space-y-4 text-[15px] leading-[1.62] text-[#334155] sm:mt-5 sm:space-y-[18px] sm:text-[15.5px] dark:text-[#CBD5E1]">
        {children}
      </div>

      {footerNav && footerNav.length > 0 && (
        <nav
          aria-label={isEn ? 'Related pages' : 'সম্পর্কিত পেজ'}
          className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 border-t border-[#E2E8F0] pt-3.5 text-[14px] font-medium text-[#10243B] dark:border-[#24395A] dark:text-[#F4C542]"
        >
          {footerNav.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="underline decoration-[#CBD5E1] underline-offset-4 transition-colors hover:decoration-current dark:decoration-[#334E73]"
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </article>
  );
}

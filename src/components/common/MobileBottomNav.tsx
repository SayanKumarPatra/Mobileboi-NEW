import type { LucideIcon } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';

export interface FloatingNavItem {
  to: string;
  label: string;
  icon: LucideIcon;
  isCenter?: boolean;
  isActive?: (pathname: string, search: string) => boolean;
}

interface MobileBottomNavProps {
  items: FloatingNavItem[];
  ariaLabel: string;
  hideAt?: 'md' | 'lg';
}

export function MobileBottomNav({ items, ariaLabel, hideAt = 'md' }: MobileBottomNavProps) {
  const { pathname, search } = useLocation();
  const hideClass = hideAt === 'lg' ? 'lg:hidden' : 'md:hidden';

  return (
    <nav
      aria-label={ariaLabel}
      className={`fixed inset-x-0 bottom-0 z-40 w-full border-t border-[#E2E8F0] bg-white pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_20px_rgba(16,36,71,0.08)] dark:border-[#24395A] dark:bg-[#13223A] ${hideClass}`}
    >
      <div className="relative mx-auto h-[60px] w-full max-w-[640px]">
        {/* Smooth upward curved arch fused seamlessly into top center */}
        <svg
          aria-hidden="true"
          viewBox="0 0 116 18"
          fill="none"
          className="pointer-events-none absolute -top-[14px] left-1/2 h-[18px] w-[116px] -translate-x-1/2 drop-shadow-[0_-3px_5px_rgba(16,36,71,0.05)]"
        >
          <path
            d="M0 15C20 15 30 2 58 2C86 2 96 15 116 15V18H0V15Z"
            className="fill-white dark:fill-[#13223A]"
          />
          <path
            d="M0 15C20 15 30 2 58 2C86 2 96 15 116 15"
            className="stroke-[#E2E8F0] dark:stroke-[#24395A]"
            strokeWidth="1"
          />
        </svg>
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-0 left-1/2 h-[8px] w-[114px] -translate-x-1/2 bg-white dark:bg-[#13223A]"
        />

        <ul className="relative z-10 grid h-full grid-cols-5 items-center px-1">
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.isActive
              ? item.isActive(pathname, search)
              : pathname === item.to;

            if (item.isCenter) {
              return (
                <li key={item.to + item.label} className="flex justify-center">
                  <Link
                    to={item.to}
                    className="group flex flex-col items-center justify-end pb-1 focus-visible:rounded-full focus-visible:outline-2 focus-visible:outline-[#102447]"
                  >
                    <span
                      className={`-mt-6 flex h-[48px] w-[48px] items-center justify-center rounded-full bg-[#102447] text-white shadow-[0_6px_16px_rgba(16,36,71,0.32)] transition-transform duration-150 group-active:scale-95 ${
                        active
                          ? 'ring-2 ring-[#C4A46B] ring-offset-2 ring-offset-white dark:ring-offset-[#13223A]'
                          : ''
                      }`}
                    >
                      <Icon className="h-[21px] w-[21px]" strokeWidth={2.1} />
                    </span>
                    <span
                      className={`mt-1 text-[10.5px] leading-none whitespace-nowrap transition-colors ${
                        active
                          ? 'font-bold text-[#102447] dark:text-white'
                          : 'font-semibold text-[#0B192C] dark:text-[#E2E8F0]'
                      }`}
                    >
                      {item.label}
                    </span>
                  </Link>
                </li>
              );
            }

            return (
              <li key={item.to + item.label} className="flex justify-center">
                <Link
                  to={item.to}
                  className={`flex min-h-[48px] w-full flex-col items-center justify-center gap-1 rounded-xl transition-colors duration-150 active:scale-95 ${
                    active
                      ? 'text-[#102447] dark:text-white'
                      : 'text-[#64748B] hover:text-[#102447] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  <Icon className="h-[20px] w-[20px]" strokeWidth={active ? 2.4 : 1.85} />
                  <span
                    className={`text-[10.5px] leading-none whitespace-nowrap ${
                      active ? 'font-bold' : 'font-medium'
                    }`}
                  >
                    {item.label}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </nav>
  );
}

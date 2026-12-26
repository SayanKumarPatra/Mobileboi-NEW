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
      className={`fixed inset-x-0 bottom-0 z-40 w-full pb-[env(safe-area-inset-bottom)] ${hideClass}`}
    >
      {/* Frosted Liquid Glass curved bar matching reference silhouette */}
      <div className="relative mx-auto w-full max-w-[640px]">
        {/* Upward curved arch sitting flush above bar top edge (zero seam line) */}
        <svg
          aria-hidden="true"
          viewBox="0 0 132 22"
          fill="none"
          className="pointer-events-none absolute -top-[21px] left-1/2 z-0 h-[22px] w-[132px] -translate-x-1/2 drop-shadow-[0_-4px_10px_rgba(17,36,64,0.06)]"
        >
          <path
            d="M0 22C22 22 34 2 66 2C98 2 110 22 132 22H0Z"
            className="fill-white/82 dark:fill-[#13223A]/82"
          />
          <path
            d="M0 21.5C22 21.5 34 2 66 2C98 2 110 21.5 132 21.5"
            className="stroke-white/95 dark:stroke-white/20"
            strokeWidth="1.2"
          />
        </svg>

        {/* Main Liquid Glass bar surface */}
        <div
          className="relative z-10 h-[70px] rounded-t-[26px] border-t border-white/90 bg-white/80 shadow-[0_-8px_28px_rgba(17,36,64,0.09),inset_0_1px_0_rgba(255,255,255,0.95)] backdrop-blur-xl dark:border-white/15 dark:bg-[#13223A]/82 dark:shadow-[0_-8px_28px_rgba(0,0,0,0.40),inset_0_1px_0_rgba(255,255,255,0.10)]"
          style={{ WebkitBackdropFilter: 'blur(20px) saturate(160%)' }}
        >
          <ul className="relative z-10 grid h-full grid-cols-5 items-center px-1.5">
            {items.map((item) => {
              const Icon = item.icon;
              const active = item.isActive
                ? item.isActive(pathname, search)
                : pathname === item.to;

              if (item.isCenter) {
                return (
                  <li key={item.to + item.label} className="flex min-w-0 justify-center">
                    <Link
                      to={item.to}
                      aria-current={active ? 'page' : undefined}
                      className="group flex min-h-[60px] w-full flex-col items-center justify-end pb-2 focus-visible:rounded-[14px] focus-visible:outline-2 focus-visible:outline-[#112440] dark:focus-visible:outline-[#F4C542]"
                    >
                      <span
                        className={`-mt-9 flex h-[54px] w-[54px] items-center justify-center rounded-full bg-gradient-to-b from-[#162E5C] to-[#0A1D42] text-white shadow-[0_8px_20px_rgba(11,31,77,0.34),inset_0_1px_1px_rgba(255,255,255,0.28)] transition-all duration-150 ease-in-out group-active:scale-[0.95] ${
                          active
                            ? 'ring-[3px] ring-[#F4C542] ring-offset-2 ring-offset-white/90 dark:ring-offset-[#13223A]'
                            : 'ring-[2px] ring-white/80 dark:ring-white/20'
                        }`}
                      >
                        <Icon className="h-[25px] w-[25px]" strokeWidth={2} />
                      </span>
                      <span
                        className={`mt-1.5 text-[11.5px] leading-[1.15] whitespace-nowrap transition-colors duration-150 ${
                          active
                            ? 'font-bold text-[#112440] dark:text-[#F4C542]'
                            : 'font-semibold text-[#1E293B] dark:text-[#E2E8F0]'
                        }`}
                      >
                        {item.label}
                      </span>
                    </Link>
                  </li>
                );
              }

              const isHomeFilled = item.to === '/' && active;

              return (
                <li key={item.to + item.label} className="flex min-w-0 justify-center">
                  <Link
                    to={item.to}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[54px] w-full flex-col items-center justify-center gap-1 rounded-[14px] px-0.5 transition-all duration-150 ease-in-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#112440] dark:focus-visible:outline-[#F4C542] ${
                      active
                        ? 'text-[#0E244D] dark:text-white'
                        : 'text-[#475569] hover:text-[#112440] dark:text-[#94A3B8] dark:hover:text-white'
                    }`}
                  >
                    <Icon
                      className={`h-[24px] w-[24px] ${isHomeFilled ? 'fill-current' : ''}`}
                      strokeWidth={active ? 2.15 : 1.85}
                    />
                    <span
                      className={`text-[11.5px] leading-[1.15] whitespace-nowrap transition-colors duration-150 ${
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
      </div>

      {/* Bottom safe-area frosted extension */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 -z-10 h-[env(safe-area-inset-bottom)] bg-white/80 backdrop-blur-xl dark:bg-[#13223A]/82"
      />
    </nav>
  );
}

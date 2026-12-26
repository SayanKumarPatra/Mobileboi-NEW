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
      className={`fixed inset-x-0 bottom-0 z-40 w-full border-t border-[#E2E8F0] bg-white/95 pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(17,36,64,0.06)] backdrop-blur-md dark:border-[#24395A] dark:bg-[#13223A]/95 ${hideClass}`}
    >
      <div className="mx-auto h-[68px] w-full max-w-[640px] px-1.5">
        <ul className="grid h-full grid-cols-5 items-center gap-0.5">
          {items.map((item) => {
            const Icon = item.icon;
            const active = item.isActive
              ? item.isActive(pathname, search)
              : pathname === item.to;

            return (
              <li key={item.to + item.label} className="flex min-w-0 justify-center">
                <Link
                  to={item.to}
                  aria-current={active ? 'page' : undefined}
                  className={`flex min-h-[52px] w-full flex-col items-center justify-center gap-1 rounded-[14px] px-0.5 transition-all duration-200 ease-in-out active:scale-[0.96] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#112440] dark:focus-visible:outline-[#F4C542] ${
                    active
                      ? 'text-[#112440] dark:text-white'
                      : 'text-[#64748B] hover:text-[#112440] dark:text-[#94A3B8] dark:hover:text-white'
                  }`}
                >
                  <span
                    className={`flex h-[30px] w-[46px] items-center justify-center rounded-full transition-colors duration-[220ms] ease-in-out ${
                      active
                        ? 'bg-[#112440]/10 dark:bg-white/14'
                        : 'bg-transparent'
                    }`}
                  >
                    <Icon
                      className="h-[22px] w-[22px]"
                      strokeWidth={active ? 2.15 : 1.75}
                    />
                  </span>
                  <span
                    className={`text-[11px] leading-[1.2] whitespace-nowrap transition-colors duration-200 ${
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

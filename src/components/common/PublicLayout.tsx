import { Download, Home, LibraryBig, Search, User } from 'lucide-react';
import { useMemo } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { useAppState } from '../../hooks/useAppState.tsx';
import { MobileBottomNav, type FloatingNavItem } from './MobileBottomNav.tsx';
import { PublicFooter } from './PublicFooter.tsx';
import { PublicHeader } from './PublicHeader.tsx';

const FOOTER_ROUTES = new Set([
  '/',
  '/about',
  '/privacy-policy',
  '/terms-and-conditions',
  '/contact',
]);

const BOTTOM_BOOKS_DECOR_ROUTES = new Set([
  '/library',
  '/downloads',
  '/profile',
]);

const BOTTOM_BOOKS_ILLUSTRATION_SRC =
  '/assets/aistudio/file_0000000096ac9211b4324932373646ce_24177e36.png';

export function PublicLayout() {
  const { language } = useAppState();
  const { pathname } = useLocation();
  const isEn = language === 'en';

  const normalizedPathname =
    pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const showFooter = FOOTER_ROUTES.has(normalizedPathname);
  const showBottomBooksDecor = BOTTOM_BOOKS_DECOR_ROUTES.has(normalizedPathname);

  const navItems = useMemo<FloatingNavItem[]>(
    () => [
      {
        to: '/',
        label: isEn ? 'Home' : 'হোম',
        icon: Home,
        customIcon: 'home',
        isActive: (path) => path === '/',
      },
      {
        to: '/explore',
        label: isEn ? 'Explore' : 'বই খুঁজুন',
        icon: Search,
        customIcon: 'search',
        isActive: (path) =>
          path === '/explore' || path === '/books' || path.startsWith('/book/'),
      },
      {
        to: '/library',
        label: isEn ? 'Library' : 'লাইব্রেরি',
        icon: LibraryBig,
        customIcon: 'library',
        isCenter: true,
        isActive: (path) => path === '/library',
      },
      {
        to: '/downloads',
        label: isEn ? 'Downloads' : 'ডাউনলোড',
        icon: Download,
        customIcon: 'download',
        isActive: (path) => path === '/downloads',
      },
      {
        to: '/profile',
        label: isEn ? 'Profile' : 'প্রোফাইল',
        icon: User,
        customIcon: 'profile',
        isActive: (path) =>
          path === '/profile' ||
          path === '/about' ||
          path === '/privacy-policy' ||
          path === '/terms-and-conditions' ||
          path === '/contact',
      },
    ],
    [isEn]
  );

  return (
    <div className="relative isolate flex min-h-screen flex-col bg-[#F5F7FA] text-[#101828] dark:bg-[#0B1526] dark:text-[#F1F5F9]">
      <PublicHeader />

      {/* Decorative faded books rising gently from behind the mobile bottom nav bar (Library, Downloads, Profile) */}
      {showBottomBooksDecor && (
        <>
          {/* Mobile: smaller left & right open books lifted clearly with only a delicate touch at the nav bar edge */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-[calc(54px+env(safe-area-inset-bottom))] flex items-end justify-between overflow-hidden select-none mix-blend-multiply md:hidden dark:mix-blend-screen"
          >
            <div className="relative -ml-0.5 aspect-[586/268] w-[27vw] max-w-[112px] shrink-0 overflow-hidden">
              <img
                src={BOTTOM_BOOKS_ILLUSTRATION_SRC}
                alt=""
                aria-hidden="true"
                width={2172}
                height={724}
                decoding="async"
                draggable={false}
                className="block -mt-[72.8%] -ml-[13%] h-auto w-[370%] max-w-none opacity-[0.26] brightness-[1.015] contrast-[1.02] select-none dark:opacity-[0.11] dark:invert dark:hue-rotate-180 dark:brightness-100 dark:contrast-100"
              />
            </div>

            <div className="relative -mr-0.5 aspect-[413/268] w-[20vw] max-w-[86px] shrink-0 overflow-hidden">
              <img
                src={BOTTOM_BOOKS_ILLUSTRATION_SRC}
                alt=""
                aria-hidden="true"
                width={2172}
                height={724}
                decoding="async"
                draggable={false}
                className="block -mt-[103.5%] -ml-[413%] h-auto w-[526%] max-w-none opacity-[0.26] brightness-[1.015] contrast-[1.02] select-none dark:opacity-[0.11] dark:invert dark:hue-rotate-180 dark:brightness-100 dark:contrast-100"
              />
            </div>
          </div>

          {/* Tablet / Desktop: subtle compact panorama anchored flush to bottom */}
          <div
            aria-hidden="true"
            className="pointer-events-none fixed inset-x-0 bottom-0 hidden justify-center overflow-hidden select-none mix-blend-multiply md:flex dark:mix-blend-screen"
          >
            <div className="w-full max-w-[760px] overflow-hidden">
              <img
                src={BOTTOM_BOOKS_ILLUSTRATION_SRC}
                alt=""
                aria-hidden="true"
                width={2172}
                height={724}
                decoding="async"
                draggable={false}
                className="block -mt-[19.3%] -mb-[1.2%] h-auto w-full opacity-[0.26] brightness-[1.015] contrast-[1.02] select-none dark:opacity-[0.11] dark:invert dark:hue-rotate-180 dark:brightness-100 dark:contrast-100"
              />
            </div>
          </div>
        </>
      )}

      <main
        className={`relative z-10 min-w-0 flex-1 ${
          showFooter
            ? ''
            : showBottomBooksDecor
              ? 'pb-[calc(112px+env(safe-area-inset-bottom))] md:pb-24'
              : 'pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-8'
        }`}
      >
        <Outlet />
      </main>
      {showFooter && <PublicFooter />}
      <MobileBottomNav
        items={navItems}
        ariaLabel={isEn ? 'Mobile navigation' : 'মোবাইল নেভিগেশন'}
      />
    </div>
  );
}

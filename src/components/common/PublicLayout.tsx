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

export function PublicLayout() {
  const { language } = useAppState();
  const { pathname } = useLocation();
  const isEn = language === 'en';

  const normalizedPathname =
    pathname.length > 1 && pathname.endsWith('/') ? pathname.slice(0, -1) : pathname;
  const showFooter = FOOTER_ROUTES.has(normalizedPathname);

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
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#101828] dark:bg-[#0B1526] dark:text-[#F1F5F9]">
      <PublicHeader />
      <main
        className={`min-w-0 flex-1 ${
          showFooter ? '' : 'pb-[calc(88px+env(safe-area-inset-bottom))] md:pb-8'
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

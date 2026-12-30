import { Download, Home, LibraryBig, Search, User } from 'lucide-react';
import { useMemo } from 'react';
import { Outlet } from 'react-router-dom';
import { useAppState } from '../../hooks/useAppState.tsx';
import { MobileBottomNav, type FloatingNavItem } from './MobileBottomNav.tsx';
import { PublicFooter } from './PublicFooter.tsx';
import { PublicHeader } from './PublicHeader.tsx';

export function PublicLayout() {
  const { language } = useAppState();
  const isEn = language === 'en';

  const navItems = useMemo<FloatingNavItem[]>(
    () => [
      {
        to: '/',
        label: isEn ? 'Home' : 'হোম',
        icon: Home,
        customIcon: 'home',
        isActive: (pathname) => pathname === '/',
      },
      {
        to: '/explore',
        label: isEn ? 'Explore' : 'বই খুঁজুন',
        icon: Search,
        customIcon: 'search',
        isActive: (pathname) =>
          pathname === '/explore' || pathname === '/books' || pathname.startsWith('/book/'),
      },
      {
        to: '/library',
        label: isEn ? 'Library' : 'লাইব্রেরি',
        icon: LibraryBig,
        customIcon: 'library',
        isCenter: true,
        isActive: (pathname) => pathname === '/library',
      },
      {
        to: '/downloads',
        label: isEn ? 'Downloads' : 'ডাউনলোড',
        icon: Download,
        customIcon: 'download',
        isActive: (pathname) => pathname === '/downloads',
      },
      {
        to: '/profile',
        label: isEn ? 'Profile' : 'প্রোফাইল',
        icon: User,
        customIcon: 'profile',
        isActive: (pathname) =>
          pathname === '/profile' ||
          pathname === '/about' ||
          pathname === '/privacy-policy' ||
          pathname === '/terms-and-conditions' ||
          pathname === '/contact',
      },
    ],
    [isEn]
  );

  return (
    <div className="flex min-h-screen flex-col bg-[#F5F7FA] text-[#101828] dark:bg-[#0B1526] dark:text-[#F1F5F9]">
      <PublicHeader />
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
      <PublicFooter />
      <MobileBottomNav
        items={navItems}
        ariaLabel={isEn ? 'Mobile navigation' : 'মোবাইল নেভিগেশন'}
      />
    </div>
  );
}

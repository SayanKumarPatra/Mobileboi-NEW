import { Download, Home, Library, Search, User } from 'lucide-react';
import { Outlet } from 'react-router-dom';
import { MobileBottomNav, type FloatingNavItem } from './MobileBottomNav.tsx';
import { PublicFooter } from './PublicFooter.tsx';
import { PublicHeader } from './PublicHeader.tsx';

const PUBLIC_MOBILE_NAV: FloatingNavItem[] = [
  {
    to: '/',
    label: 'হোম',
    icon: Home,
    isActive: (pathname) => pathname === '/',
  },
  {
    to: '/explore',
    label: 'বই খুঁজুন',
    icon: Search,
    isActive: (pathname) => pathname === '/explore' || pathname === '/books' || pathname.startsWith('/book/'),
  },
  {
    to: '/library',
    label: 'লাইব্রেরি',
    icon: Library,
    isCenter: true,
    isActive: (pathname) => pathname === '/library',
  },
  {
    to: '/downloads',
    label: 'ডাউনলোড',
    icon: Download,
    isActive: (pathname) => pathname === '/downloads',
  },
  {
    to: '/profile',
    label: 'প্রোফাইল',
    icon: User,
    isActive: (pathname) => pathname === '/profile' || pathname === '/about' || pathname === '/contact',
  },
];

export function PublicLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] pb-[calc(76px+env(safe-area-inset-bottom))] text-[#0B192C] md:pb-0 dark:bg-[#0B1526] dark:text-[#F1F5F9]">
      <PublicHeader />
      <main className="min-w-0 flex-1">
        <Outlet />
      </main>
      <PublicFooter />
      <MobileBottomNav items={PUBLIC_MOBILE_NAV} ariaLabel="মোবাইল নেভিগেশন" />
    </div>
  );
}

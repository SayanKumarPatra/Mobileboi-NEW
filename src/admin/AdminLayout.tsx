import {
  Bell,
  BookCopy,
  ExternalLink,
  FolderKanban,
  History,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Megaphone,
  Plus,
  PlusCircle,
  Settings,
  Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo.tsx';
import { MobileBottomNav, type FloatingNavItem } from '../components/common/MobileBottomNav.tsx';
import { useSiteSettings } from '../hooks/useSiteSettings.tsx';
import { fetchAdminMe, logoutAdmin } from '../services/api.ts';
import type { AdminUser } from '../types/index.ts';

const ADMIN_NAV = [
  { to: '/admin/dashboard', label: 'ড্যাশবোর্ড', icon: LayoutDashboard },
  { to: '/admin/books', label: 'বই পরিচালনা', icon: BookCopy },
  { to: '/admin/books/add', label: 'নতুন বই যোগ', icon: PlusCircle },
  { to: '/admin/categories', label: 'বিভাগ পরিচালনা', icon: FolderKanban },
  { to: '/admin/homepage', label: 'হোমপেজ ও ব্যানার', icon: ImageIcon },
  { to: '/admin/users', label: 'ইউজার পরিচালনা', icon: Users },
  { to: '/admin/ads', label: 'বিজ্ঞাপন নিয়ন্ত্রণ', icon: Megaphone },
  { to: '/admin/notifications', label: 'নোটিফিকেশন', icon: Bell },
  { to: '/admin/releases', label: 'অ্যাপ রিলিজ', icon: History },
  { to: '/admin/settings', label: 'সেটিংস ও ব্র্যান্ডিং', icon: Settings },
];

const ADMIN_MOBILE_NAV: FloatingNavItem[] = [
  {
    to: '/admin/dashboard',
    label: 'ড্যাশবোর্ড',
    icon: LayoutDashboard,
    isActive: (pathname) => pathname === '/admin/dashboard',
  },
  {
    to: '/admin/books',
    label: 'বইসমূহ',
    icon: BookCopy,
    isActive: (pathname) =>
      pathname === '/admin/books' || /^\/admin\/books\/\d+\/edit/.test(pathname),
  },
  {
    to: '/admin/books/add',
    label: 'নতুন বই',
    icon: Plus,
    isCenter: true,
    isActive: (pathname) => pathname === '/admin/books/add',
  },
  {
    to: '/admin/homepage',
    label: 'হোমপেজ',
    icon: ImageIcon,
    isActive: (pathname) => pathname === '/admin/homepage',
  },
  {
    to: '/admin/settings',
    label: 'সেটিংস',
    icon: Settings,
    isActive: (pathname) =>
      pathname === '/admin/settings' ||
      pathname === '/admin/categories' ||
      pathname === '/admin/users' ||
      pathname === '/admin/ads' ||
      pathname === '/admin/notifications' ||
      pathname === '/admin/releases',
  },
];

export function AdminLayout() {
  const { settings } = useSiteSettings();
  const navigate = useNavigate();
  const [user, setUser] = useState<AdminUser | null>(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      const status = await fetchAdminMe();
      if (!active) return;
      if (!status.authenticated || !status.user) {
        navigate('/admin/login', { replace: true });
        return;
      }
      setUser(status.user);
      setChecking(false);
    };
    void verify();
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleLogout = async () => {
    await logoutAdmin();
    navigate('/admin/login', { replace: true });
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] dark:bg-[#0B1526]">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#F7F8FA] pb-[calc(60px+env(safe-area-inset-bottom))] text-[#0B192C] dark:bg-[#0B1526] dark:text-[#F1F5F9] lg:flex-row lg:pb-0">
      {/* Desktop Deep Navy Sidebar */}
      <aside className="hidden w-64 shrink-0 flex-col bg-[#102447] text-white lg:sticky lg:top-0 lg:flex lg:h-screen">
        <div className="flex h-16 items-center border-b border-white/10 px-5">
          <Link to="/" aria-label="মোবাইল বই হোম পেজ" className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-white">
            <BrandLogo compact siteName={settings.siteName} logoUrl={settings.siteLogoUrl} />
          </Link>
        </div>

        <nav aria-label="অ্যাডমিন নেভিগেশন" className="flex-1 space-y-1 overflow-y-auto p-3">
          {ADMIN_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/admin/books'}
                className={({ isActive }) =>
                  `flex min-h-[42px] items-center gap-3 rounded-xl px-3.5 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-white text-[#102447] font-semibold shadow-sm'
                      : 'text-white/80 hover:bg-white/10 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span className="truncate">{item.label}</span>
              </NavLink>
            );
          })}
        </nav>

        <div className="space-y-2 border-t border-white/10 p-3">
          <Link
            to="/"
            className="flex min-h-[40px] items-center gap-2.5 rounded-xl px-3.5 text-sm font-medium text-white/80 transition-colors hover:bg-white/10 hover:text-white"
          >
            <ExternalLink className="h-4 w-4" />
            <span>পাবলিক সাইট দেখুন</span>
          </Link>
          <button
            type="button"
            onClick={() => void handleLogout()}
            className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3.5 text-sm font-semibold text-[#FFB4AB] transition-colors hover:bg-[#BA1A1A]/25"
          >
            <LogOut className="h-4 w-4" />
            <span>লগআউট</span>
          </button>
          {user && (
            <p className="truncate px-3.5 pt-1 font-mono text-[11px] text-white/50">{user.email}</p>
          )}
        </div>
      </aside>

      {/* Mobile Header & Main Content */}
      <div className="flex flex-1 flex-col">
        <header className="sticky top-0 z-30 bg-[#102447] text-white shadow-sm lg:hidden">
          <div className="flex h-14 items-center justify-between px-4">
            <Link to="/" aria-label="মোবাইল বই হোম পেজ" className="inline-flex min-w-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-white">
              <BrandLogo compact siteName={settings.siteName} logoUrl={settings.siteLogoUrl} />
            </Link>

            <button
              type="button"
              onClick={() => void handleLogout()}
              aria-label="লগআউট"
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white/10 px-3 text-xs font-semibold text-white transition-colors hover:bg-white/20"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span>লগআউট</span>
            </button>
          </div>

          {/* Mobile quick section strip */}
          <div className="flex gap-1.5 overflow-x-auto border-t border-white/10 px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {[
              { to: '/admin/categories', label: 'বিভাগ' },
              { to: '/admin/users', label: 'ইউজার' },
              { to: '/admin/ads', label: 'বিজ্ঞাপন' },
              { to: '/admin/notifications', label: 'নোটিফিকেশন' },
              { to: '/admin/releases', label: 'অ্যাপ রিলিজ' },
              { to: '/admin/settings', label: 'ব্র্যান্ডিং' },
              { to: '/', label: 'পাবলিক সাইট' },
            ].map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="shrink-0 rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-white/90 hover:bg-white/20"
              >
                {item.label}
              </Link>
            ))}
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1180px] flex-1 px-4 py-4 sm:px-6 sm:py-6 lg:px-8 lg:py-8">
          <Outlet />
        </main>
      </div>

      {/* Floating Detached Mobile Admin Navigation */}
      <MobileBottomNav items={ADMIN_MOBILE_NAV} ariaLabel="মোবাইল অ্যাডমিন নেভিগেশন" hideAt="lg" />
    </div>
  );
}

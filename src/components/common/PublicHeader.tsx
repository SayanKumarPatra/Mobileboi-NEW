import { Bell, User, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAppState } from '../../hooks/useAppState.tsx';
import { useSiteSettings } from '../../hooks/useSiteSettings.tsx';
import { fetchNotifications } from '../../services/api.ts';
import type { AppNotification } from '../../types/index.ts';
import { formatBengaliDate } from '../../utils/format.ts';
import { PWAInstallButton } from '../pwa/PWAInstallButton.tsx';
import { BrandLogo } from './BrandLogo.tsx';

const DESKTOP_NAV = [
  { to: '/', label: 'হোম', end: true },
  { to: '/explore', label: 'বই খুঁজুন', end: false },
  { to: '/library', label: 'লাইব্রেরি', end: false },
  { to: '/downloads', label: 'ডাউনলোড', end: false },
  { to: '/profile', label: 'প্রোফাইল', end: false },
];

export function PublicHeader() {
  const { settings } = useSiteSettings();
  const { user } = useAppState();
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);

  useEffect(() => {
    if (!notifOpen) return;
    void fetchNotifications().then(setNotifications);
  }, [notifOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#102447] text-white shadow-[0_1px_8px_rgba(11,25,44,0.16)]">
        <div className="mx-auto flex h-14 max-w-[1280px] items-center justify-between gap-2 px-3 sm:gap-4 sm:px-6 md:h-16">
          <Link
            to="/"
            className="inline-flex min-w-0 shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-white"
            aria-label={`${settings.siteName} হোম পেজ`}
          >
            <BrandLogo siteName={settings.siteName} logoUrl={settings.siteLogoUrl} variant="navy-bg" />
          </Link>

          <nav aria-label="প্রধান নেভিগেশন" className="hidden items-center gap-6 lg:gap-7 md:flex">
            {DESKTOP_NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative shrink-0 whitespace-nowrap py-1.5 text-[14.5px] font-medium transition-colors ${
                    isActive ? 'font-semibold text-white' : 'text-white/75 hover:text-white'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    {item.label}
                    {isActive && (
                      <span
                        aria-hidden="true"
                        className="absolute right-0 -bottom-[17px] left-0 h-[2.5px] rounded-full bg-[#C4A46B]"
                      />
                    )}
                  </>
                )}
              </NavLink>
            ))}
          </nav>

          <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
            <PWAInstallButton variant="pill" />
            <button
              type="button"
              onClick={() => setNotifOpen(true)}
              aria-label="নোটিফিকেশন দেখুন"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-white/10 text-white transition-colors hover:bg-white/20 active:scale-95 sm:h-10 sm:w-10 sm:rounded-full"
            >
              <Bell className="h-[18px] w-[18px]" strokeWidth={2} />
            </button>

            <Link
              to={user ? '/profile' : '/auth'}
              aria-label={user ? 'প্রোফাইল' : 'লগইন বা গেস্ট অ্যাকাউন্ট'}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white px-2.5 text-[#102447] transition-colors hover:bg-[#F1F5F9] active:scale-95 sm:h-10 sm:gap-2 sm:rounded-full sm:px-3"
            >
              <User className="h-[17px] w-[17px] sm:h-[18px] sm:w-[18px]" strokeWidth={2.1} />
              <span className="hidden max-w-[96px] truncate text-xs font-semibold sm:inline">
                {user ? user.name.split(' ')[0] : 'লগইন'}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Notification Slide-Down / Modal Sheet */}
      {notifOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-start sm:justify-end sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label="নোটিফিকেশন তালিকা"
          onClick={() => setNotifOpen(false)}
        >
          <div
            className="animate-sheet-up max-h-[75vh] w-full max-w-md overflow-y-auto rounded-t-3xl border border-[#E2E8F0] bg-white p-5 text-[#0B192C] shadow-2xl sm:mt-12 sm:rounded-2xl dark:border-[#24395A] dark:bg-[#13223A] dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 dark:border-[#24395A]">
              <h2 className="text-lg font-bold">নোটিফিকেশন</h2>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                aria-label="বন্ধ করুন"
                className="inline-flex h-9 w-9 items-center justify-center rounded-full hover:bg-[#F1F5F9] dark:hover:bg-white/10"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {notifications.length === 0 ? (
                <p className="py-6 text-center text-sm text-[#64748B]">
                  এই মুহূর্তে কোনো নতুন নোটিফিকেশন নেই।
                </p>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-3.5 dark:border-[#24395A] dark:bg-[#0B1526]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-sm font-bold text-[#0B192C] dark:text-white">{n.title}</h3>
                      <span className="shrink-0 font-mono text-[11px] text-[#64748B]">
                        {formatBengaliDate(n.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-xs leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                      {n.message}
                    </p>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}

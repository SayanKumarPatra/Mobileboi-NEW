import { Bell, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import { useAppState } from '../../hooks/useAppState.tsx';
import { useSiteSettings } from '../../hooks/useSiteSettings.tsx';
import { fetchNotifications, getCachedNotifications } from '../../services/api.ts';
import type { AppNotification } from '../../types/index.ts';
import { formatBengaliDate } from '../../utils/format.ts';
import {
  GUEST_PROFILE_AVATAR_FIT_STYLE,
  getDefaultProfileAvatar,
  getProfileAvatarSrc,
  getProfileAvatarWebpSrc,
} from '../../utils/profileAvatar.ts';
import { PWAInstallButton } from '../pwa/PWAInstallButton.tsx';
import { BrandLogo } from './BrandLogo.tsx';

const DESKTOP_NAV = [
  { to: '/', label: 'হোম', end: true },
  { to: '/explore', label: 'বই খুঁজুন', end: false },
  { to: '/library', label: 'লাইব্রেরি', end: false },
  { to: '/downloads', label: 'ডাউনলোড', end: false },
  { to: '/profile', label: 'প্রোফাইল', end: false },
];

const LAST_SEEN_NOTIF_KEY = 'mobileboi_last_seen_notif_id';

function getLastSeenNotifId(): string {
  try {
    return localStorage.getItem(LAST_SEEN_NOTIF_KEY) ?? '';
  } catch {
    return '';
  }
}

function setLastSeenNotifId(id: string): void {
  try {
    localStorage.setItem(LAST_SEEN_NOTIF_KEY, id);
  } catch {
    // ignore storage errors
  }
}

export function PublicHeader() {
  const { settings } = useSiteSettings();
  const { user, language } = useAppState();
  const isEn = language === 'en';
  const [notifOpen, setNotifOpen] = useState(false);
  const [notifications, setNotifications] = useState<AppNotification[]>(
    () => getCachedNotifications() ?? []
  );
  const [hasUnread, setHasUnread] = useState<boolean>(() => {
    const cached = getCachedNotifications();
    if (!cached || cached.length === 0) return false;
    const newestKey = String(cached[0].id || cached[0].createdAt || '');
    return Boolean(newestKey && newestKey !== getLastSeenNotifId());
  });

  const desktopNav = isEn
    ? [
        { to: '/', label: 'Home', end: true },
        { to: '/explore', label: 'Explore', end: false },
        { to: '/library', label: 'Library', end: false },
        { to: '/downloads', label: 'Downloads', end: false },
        { to: '/profile', label: 'Profile', end: false },
      ]
    : DESKTOP_NAV;

  // Check real active notifications once on mount to decide honest unread indicator (served from cache when fresh)
  useEffect(() => {
    let active = true;
    void fetchNotifications().then((items) => {
      if (!active) return;
      setNotifications(items);
      if (items.length === 0) {
        setHasUnread(false);
        return;
      }
      const newestKey = String(items[0].id || items[0].createdAt || '');
      const seenKey = getLastSeenNotifId();
      setHasUnread(Boolean(newestKey && newestKey !== seenKey));
    });
    return () => {
      active = false;
    };
  }, []);

  // Refresh notifications when opening modal & mark real newest notification as seen
  useEffect(() => {
    if (!notifOpen) return;
    let active = true;
    void fetchNotifications().then((items) => {
      if (!active) return;
      setNotifications(items);
      if (items.length > 0) {
        const newestKey = String(items[0].id || items[0].createdAt || '');
        if (newestKey) setLastSeenNotifId(newestKey);
      }
      setHasUnread(false);
    });
    return () => {
      active = false;
    };
  }, [notifOpen]);

  return (
    <>
      <header className="sticky top-0 z-40 bg-[#112440] text-white">
        <div className="mx-auto flex h-[52px] max-w-[1280px] items-center justify-between gap-2 px-3 sm:h-[62px] sm:gap-4 sm:px-6 md:h-[68px]">
          <Link
            to="/"
            className="inline-flex min-w-0 shrink-0 items-center rounded-[11px] py-0.5 focus-visible:outline-2 focus-visible:outline-white sm:py-1"
            aria-label={isEn ? `${settings.siteName} home page` : `${settings.siteName} হোম পেজ`}
          >
            <BrandLogo siteName={settings.siteName} logoUrl={settings.siteLogoUrl} variant="navy-bg" compact />
          </Link>

          <nav aria-label={isEn ? 'Main navigation' : 'প্রধান নেভিগেশন'} className="hidden items-center gap-6 lg:gap-7 md:flex">
            {desktopNav.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `relative shrink-0 whitespace-nowrap py-1.5 text-[14.5px] font-medium transition-colors duration-200 ease-in-out ${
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
                        className="absolute right-0 -bottom-[19px] left-0 h-[3px] rounded-full bg-[#F4C542]"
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
              aria-label={
                isEn
                  ? hasUnread
                    ? 'View new notifications'
                    : 'View notifications'
                  : hasUnread
                    ? 'নতুন নোটিফিকেশন দেখুন'
                    : 'নোটিফিকেশন দেখুন'
              }
              className="relative inline-flex h-[36px] w-[36px] items-center justify-center rounded-[10px] border border-white/15 bg-[#233C5E]/85 text-white shadow-[0_2px_6px_rgba(0,0,0,0.14)] transition-all duration-150 ease-in-out hover:bg-[#233C5E] active:scale-[0.96] sm:h-[42px] sm:w-[42px] sm:rounded-[13px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4C542]"
            >
              <Bell className="h-[18px] w-[18px] sm:h-[21px] sm:w-[21px]" strokeWidth={1.85} />
              {hasUnread && (
                <span
                  aria-hidden="true"
                  className="absolute top-2 right-2 h-1.5 w-1.5 rounded-full bg-[#F4C542] ring-2 ring-[#112440] sm:top-2.5 sm:right-2.5 sm:h-2 sm:w-2"
                />
              )}
            </button>

            <Link
              to={user ? '/profile' : '/auth'}
              aria-label={
                isEn
                  ? user
                    ? 'Profile'
                    : 'Login or Guest account'
                  : user
                    ? 'প্রোফাইল'
                    : 'লগইন বা গেস্ট অ্যাকাউন্ট'
              }
              className="inline-flex h-[36px] min-w-[36px] items-center justify-center gap-1.5 rounded-[10px] bg-white px-1.5 text-[#112440] shadow-[0_2px_6px_rgba(0,0,0,0.14)] transition-all duration-150 ease-in-out hover:bg-[#F5F7FA] active:scale-[0.96] sm:h-[42px] sm:min-w-[42px] sm:gap-2 sm:rounded-[13px] sm:pr-3.5 sm:pl-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#F4C542]"
            >
              {(() => {
                const avatarSrc = getProfileAvatarSrc(user);
                const avatarWebp = getProfileAvatarWebpSrc(user);
                const fallbackSrc = getDefaultProfileAvatar(user);
                return (
                  <picture className="block h-[24px] w-[24px] shrink-0 overflow-hidden rounded-full ring-1 ring-[#112440]/10 sm:h-[26px] sm:w-[26px]">
                    {avatarWebp && <source srcSet={avatarWebp} type="image/webp" />}
                    <img
                      key={avatarSrc}
                      src={avatarSrc}
                      alt={user ? user.name : isEn ? 'Guest reader' : 'গেস্ট পাঠক'}
                      width={26}
                      height={26}
                      decoding="async"
                      onError={(e) => {
                        const img = e.currentTarget;
                        if (img.src !== new URL(fallbackSrc, window.location.origin).href && !img.dataset.fallback) {
                          img.dataset.fallback = '1';
                          img.src = fallbackSrc;
                        }
                      }}
                      style={!user ? GUEST_PROFILE_AVATAR_FIT_STYLE : undefined}
                      className="h-full w-full bg-[#FDF7EA] object-cover object-center select-none"
                    />
                  </picture>
                );
              })()}
              <span className="hidden max-w-[96px] truncate text-[13px] font-semibold sm:inline">
                {user ? user.name.split(' ')[0] : isEn ? 'Login' : 'লগইন'}
              </span>
            </Link>
          </div>
        </div>
      </header>

      {/* Notification Slide-Up / Modal Sheet */}
      {notifOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-start sm:justify-end sm:p-5"
          role="dialog"
          aria-modal="true"
          aria-label={isEn ? 'Notifications list' : 'নোটিফিকেশন তালিকা'}
          onClick={() => setNotifOpen(false)}
        >
          <div
            className="animate-sheet-up max-h-[75vh] w-full max-w-md overflow-y-auto rounded-t-[20px] border border-[#E2E8F0] bg-white p-5 pb-7 text-[#101828] shadow-2xl sm:mt-14 sm:rounded-[18px] sm:pb-5 dark:border-[#24395A] dark:bg-[#13223A] dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#CBD5E1] sm:hidden dark:bg-[#334E73]" />
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 dark:border-[#24395A]">
              <h2 className="flex items-center gap-2 text-[17px] font-bold">
                <Bell className="h-[19px] w-[19px] text-[#112440] dark:text-[#F4C542]" strokeWidth={1.9} />
                <span>{isEn ? 'Notifications' : 'নোটিফিকেশন'}</span>
              </h2>
              <button
                type="button"
                onClick={() => setNotifOpen(false)}
                aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[12px] text-[#64748B] transition-colors hover:bg-[#F5F7FA] hover:text-[#101828] active:scale-[0.97] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" strokeWidth={1.9} />
              </button>
            </div>
            <div className="mt-4 space-y-3">
              {notifications.length === 0 ? (
                <div className="py-8 text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#F5F7FA] text-[#64748B] dark:bg-[#0B1526] dark:text-[#94A3B8]">
                    <Bell className="h-6 w-6" strokeWidth={1.75} />
                  </div>
                  <p className="mt-3 text-sm text-[#64748B] dark:text-[#94A3B8]">
                    {isEn
                      ? 'No new notifications right now.'
                      : 'এই মুহূর্তে কোনো নতুন নোটিফিকেশন নেই।'}
                  </p>
                </div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className="rounded-[14px] border border-[#E2E8F0] bg-[#F5F7FA] p-3.5 dark:border-[#24395A] dark:bg-[#0B1526]"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="text-[14px] font-bold leading-[1.45] text-[#101828] dark:text-white">
                        {n.title}
                      </h3>
                      <span className="shrink-0 font-mono text-[11px] text-[#64748B] tabular-nums">
                        {formatBengaliDate(n.createdAt)}
                      </span>
                    </div>
                    <p className="mt-1 text-[13px] leading-[1.6] text-[#64748B] dark:text-[#94A3B8]">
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

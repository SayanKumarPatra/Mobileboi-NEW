import {
  AlertCircle,
  BookOpen,
  BookOpenCheck,
  CheckCircle2,
  ChevronRight,
  Clock,
  Coffee,
  Crown,
  Download,
  FileText,
  Globe,
  Info,
  LogOut,
  Mail,
  Moon,
  Pencil,
  Shield,
  Sun,
  TrendingUp,
  UserPlus,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState, type FormEvent, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { LogoutConfirmModal } from '../components/profile/LogoutConfirmModal.tsx';
import { ProfileMenuRow } from '../components/profile/ProfileMenuRow.tsx';
import { PWAInstallButton } from '../components/pwa/PWAInstallButton.tsx';
import { PWAUpdateRow } from '../components/pwa/PWAUpdateRow.tsx';
import { useAppState, type AppLanguage } from '../hooks/useAppState.tsx';
import { getCurrentBuildVersion, mergeAppReleases, subscribeAppReleases } from '../services/api.ts';
import { copyDonationUpiId } from '../utils/donation.ts';
import { toBengaliNumber } from '../utils/format.ts';
import {
  getDefaultProfileAvatar,
  getProfileAvatarFitStyle,
  getProfileAvatarSrc,
  getProfileAvatarWebpSrc,
} from '../utils/profileAvatar.ts';
import {
  formatReadingDurationBn,
  getHonestProgressPercent,
  getPagesReadCount,
} from '../utils/readingProgress.ts';

function formatReadingDurationEn(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  if (safe < 60) return safe > 0 ? `${safe} sec` : '';
  const totalMinutes = Math.floor(safe / 60);
  const hours = Math.floor(totalMinutes / 60);
  const minutes = totalMinutes % 60;
  if (hours > 0) {
    return minutes > 0 ? `${hours}h ${minutes}m` : `${hours}h`;
  }
  return `${totalMinutes} min`;
}

export function Profile() {
  // App install row stays permanently visible (shows "ইনস্টল করা হয়েছে" once installed)
  const {
    user,
    theme,
    toggleTheme,
    language,
    setLanguage,
    logout,
    logoutAllDevices,
    updateName,
    readingHistory,
    downloads,
    showToast,
  } = useAppState();

  const isEn = language === 'en';
  const fmtNum = (n: number) => (isEn ? String(n) : toBengaliNumber(n));

  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name ?? '');
  const [saving, setSaving] = useState(false);
  const [supportNotice, setSupportNotice] = useState<'hidden' | 'copied' | 'error'>('hidden');
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const supportTimerRef = useRef<number | null>(null);
  const buildVersion = getCurrentBuildVersion();
  const [liveVersion, setLiveVersion] = useState<string | null>(null);
  const appVersion = liveVersion ?? buildVersion;

  useEffect(() => {
    const unsubscribe = subscribeAppReleases(
      (releases) => {
        const merged = mergeAppReleases(releases);
        setLiveVersion(merged[0]?.version ?? null);
      },
      () => {
        const merged = mergeAppReleases([]);
        setLiveVersion(merged[0]?.version ?? null);
      }
    );
    return () => {
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    return () => {
      if (supportTimerRef.current !== null) {
        window.clearTimeout(supportTimerRef.current);
      }
    };
  }, []);

  const hideSupportNotice = () => {
    if (supportTimerRef.current !== null) {
      window.clearTimeout(supportTimerRef.current);
      supportTimerRef.current = null;
    }
    setSupportNotice('hidden');
  };

  const handleSupportCopy = async () => {
    const copied = await copyDonationUpiId();
    if (supportTimerRef.current !== null) {
      window.clearTimeout(supportTimerRef.current);
    }
    setSupportNotice(copied ? 'copied' : 'error');
    supportTimerRef.current = window.setTimeout(() => {
      setSupportNotice('hidden');
      supportTimerRef.current = null;
    }, 6500);
  };

  const stats = useMemo(() => {
    const totalBooksRead = readingHistory.length;
    let currentlyReading = 0;
    let completedBooks = 0;
    let totalPagesRead = 0;
    let progressSum = 0;
    let totalSec = 0;

    for (const item of readingHistory) {
      const pct = getHonestProgressPercent(item);
      progressSum += pct;
      if (pct >= 100) completedBooks += 1;
      else currentlyReading += 1;
      totalPagesRead += getPagesReadCount(item);
      totalSec += item.activeDurationSeconds ?? 0;
    }

    const avgProgress = totalBooksRead > 0 ? Math.round(progressSum / totalBooksRead) : 0;

    return {
      totalBooksRead,
      currentlyReading,
      completedBooks,
      totalPagesRead,
      avgProgress,
      totalReadingTimeLabel: isEn
        ? formatReadingDurationEn(totalSec)
        : formatReadingDurationBn(totalSec),
    };
  }, [readingHistory, isEn]);

  const handleLanguageChange = (next: AppLanguage) => {
    if (next === language) return;
    setLanguage(next);
    showToast(next === 'en' ? 'Language changed to English' : 'ভাষা বাংলা নির্বাচন করা হয়েছে');
  };

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    setSaving(true);
    try {
      await updateName(nameInput.trim());
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  const handleStatInfo = (e: MouseEvent<HTMLButtonElement>, message: string) => {
    e.preventDefault();
    e.stopPropagation();
    showToast(message);
  };

  const supportLinks = [
    {
      label: isEn ? 'About Us' : 'আমাদের সম্পর্কে',
      icon: Info,
      iconColorClass: 'text-[#6D28D9] dark:text-[#A78BFA]',
      iconBgClass: 'bg-[#F3EEFF] dark:bg-[#7C3AED]/20',
      to: '/about',
    },
    {
      label: isEn ? 'Privacy Policy' : 'গোপনীয়তা নীতি',
      icon: Shield,
      iconColorClass: 'text-[#059669] dark:text-[#34D399]',
      iconBgClass: 'bg-[#E6FAF5] dark:bg-[#10B981]/20',
      to: '/privacy-policy',
    },
    {
      label: isEn ? 'Terms & Conditions' : 'ব্যবহারের শর্তাবলি',
      icon: FileText,
      iconColorClass: 'text-[#475569] dark:text-[#CBD5E1]',
      iconBgClass: 'bg-[#EEF2F6] dark:bg-white/10',
      to: '/terms-and-conditions',
    },
    {
      label: isEn ? 'Contact Us' : 'যোগাযোগ করুন',
      icon: Mail,
      iconColorClass: 'text-[#2563EB] dark:text-[#60A5FA]',
      iconBgClass: 'bg-[#EBF3FF] dark:bg-[#3B82F6]/20',
      to: '/contact',
    },
  ];

  return (
    <div className="mx-auto max-w-[780px] overflow-x-clip px-3 pt-2 pb-2 sm:px-5 sm:pt-4 sm:pb-5">
      <h1 className="text-[17px] font-bold leading-tight tracking-[-0.01em] text-[#101828] sm:text-[21px] dark:text-white">
        {isEn ? 'Profile' : 'প্রোফাইল'}
      </h1>

      {/* A. Profile Card — Clean, Compact, Unified Default Avatar for Guest & Registered */}
      <section className="mt-2 rounded-[14px] border border-[#E2E8F0] bg-white px-3 py-3 shadow-[0_1px_4px_rgba(15,23,42,0.04)] sm:mt-2.5 sm:rounded-[16px] sm:px-4 sm:py-3.5 dark:border-[#24395A] dark:bg-[#13223A]">
        <div className="flex items-center gap-3 sm:gap-3.5">
          {/* Profile Avatar (Guest / Registered default, prioritizing any uploaded user photo) */}
          {(() => {
            const avatarSrc = getProfileAvatarSrc(user);
            const avatarWebp = getProfileAvatarWebpSrc(user);
            const fallbackSrc = getDefaultProfileAvatar(user);
            return (
              <div className="h-[72px] w-[72px] shrink-0 overflow-hidden rounded-full bg-[#FDF7EA] ring-1 ring-[#CBD5E1]/60 sm:h-[80px] sm:w-[80px] dark:ring-[#334E73]">
                <picture className="block h-full w-full">
                  {avatarWebp && <source srcSet={avatarWebp} type="image/webp" />}
                  <img
                    key={avatarSrc}
                    src={avatarSrc}
                    alt={user ? user.name : isEn ? 'Guest Reader' : 'গেস্ট পাঠক'}
                    width={80}
                    height={80}
                    decoding="async"
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.src !== new URL(fallbackSrc, window.location.origin).href && !img.dataset.fallback) {
                        img.dataset.fallback = '1';
                        img.src = fallbackSrc;
                      }
                    }}
                    style={getProfileAvatarFitStyle(user)}
                    className="h-full w-full object-cover object-center select-none"
                  />
                </picture>
              </div>
            );
          })()}

          {!user ? (
            /* Guest User State */
            <div className="min-w-0 flex-1">
              <h2 className="truncate text-[17.5px] font-bold leading-[1.2] text-[#0F172A] sm:text-[19.5px] dark:text-white">
                {isEn ? 'Guest Reader' : 'গেস্ট পাঠক'}
              </h2>
              <p className="mt-0.5 text-[11.5px] leading-[1.35] text-[#475569] sm:text-[12.5px] dark:text-[#CBD5E1]">
                {isEn
                  ? 'Your reading data is saved on this device'
                  : 'আপনার পড়ার তথ্য এই ডিভাইসে সংরক্ষিত হচ্ছে'}
              </p>
              <Link
                to="/auth"
                className="mt-2 inline-flex min-h-[30px] items-center gap-1.5 rounded-full bg-[#0E2440] px-3.5 py-1 text-[11.5px] font-semibold whitespace-nowrap text-white transition-colors duration-150 ease-out hover:bg-[#1B385C] active:scale-[0.98] sm:min-h-[32px] sm:text-[12px] dark:bg-[#2563EB] dark:hover:bg-[#1D4ED8]"
              >
                <UserPlus className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
                <span>{isEn ? 'Login / Create Account' : 'লগইন / অ্যাকাউন্ট তৈরি'}</span>
              </Link>
            </div>
          ) : (
            /* Registered User State */
            <div className="min-w-0 flex-1">
              <div className="flex items-start justify-between gap-2">
                <div className="flex min-w-0 items-center gap-1.5">
                  <h2 className="truncate text-[16px] font-bold leading-[1.25] text-[#0F172A] sm:text-[18.5px] dark:text-white">
                    {user.name}
                  </h2>
                  {/* Blue Verification Badge for Registered Account */}
                  <svg
                    viewBox="3 1.12 18 18"
                    className="h-[16px] w-[16px] shrink-0 sm:h-[17px] sm:w-[17px]"
                    aria-label={isEn ? 'Registered account' : 'নিবন্ধিত অ্যাকাউন্ট'}
                    role="img"
                  >
                    <path
                      fill="#2563EB"
                      d="M12 2.25c1.1 0 2.09.52 2.72 1.35 1.04-.17 2.1.18 2.86.94.76.76 1.11 1.82.94 2.86.83.63 1.35 1.62 1.35 2.72s-.52 2.09-1.35 2.72c.17 1.04-.18 2.1-.94 2.86-.76.76-1.82 1.11-2.86.94-.63.83-1.62 1.35-2.72 1.35s-2.09-.52-2.72-1.35c-1.04.17-2.1-.18-2.86-.94-.76-.76-1.11-1.82-.94-2.86-.83-.63-1.35-1.62-1.35-2.72s.52-2.09 1.35-2.72c-.17-1.04.18-2.1.94-2.86.76-.76 1.82-1.11 2.86-.94.63-.83 1.62-1.35 2.72-1.35Z"
                    />
                    <path
                      fill="none"
                      stroke="#FFFFFF"
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M8.8 10.3l2.1 2.1 4.3-4.3"
                    />
                  </svg>
                </div>

                {/* Top-right compact Edit button */}
                <button
                  type="button"
                  onClick={() => {
                    setNameInput(user.name);
                    setEditing((prev) => !prev);
                  }}
                  aria-label={
                    editing
                      ? isEn
                        ? 'Cancel editing'
                        : 'সম্পাদনা বাতিল করুন'
                      : isEn
                        ? 'Edit profile'
                        : 'প্রোফাইল সম্পাদনা'
                  }
                  className="inline-flex shrink-0 items-center gap-1 rounded-full border border-[#CBD5E1] bg-white px-2.5 py-1 text-[11px] font-medium whitespace-nowrap text-[#334155] transition-colors duration-150 ease-out hover:bg-[#F8FAFC] active:scale-[0.97] sm:px-3 sm:text-[11.5px] dark:border-[#334E73] dark:bg-[#0F1E36] dark:text-[#E2E8F0] dark:hover:bg-[#172B49]"
                >
                  <span>{editing ? (isEn ? 'Cancel' : 'বাতিল') : isEn ? 'Edit' : 'সম্পাদনা'}</span>
                  <Pencil className="h-3 w-3 shrink-0" strokeWidth={2} />
                </button>
              </div>

              <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[11.5px] leading-[1.3] text-[#334155] sm:text-[12.5px] dark:text-[#CBD5E1]">
                <Mail className="h-[13.5px] w-[13.5px] shrink-0 text-[#16A34A] dark:text-[#4ADE80]" strokeWidth={2.1} />
                <span className="truncate">{user.email}</span>
              </div>

              <div className="mt-1.5">
                <span className="inline-flex items-center gap-1 rounded-full bg-[#EDE9FE] px-2.5 py-0.5 text-[11px] font-semibold text-[#6D28D9] sm:text-[11.5px] dark:bg-[#7C3AED]/25 dark:text-[#DDD6FE]">
                  <Crown
                    className="h-3 w-3 shrink-0 fill-[#F59E0B] text-[#F59E0B]"
                    strokeWidth={2}
                  />
                  <span>{isEn ? 'Free Account' : 'ফ্রি অ্যাকাউন্ট'}</span>
                </span>
              </div>
            </div>
          )}
        </div>

        {user && editing && (
          <form
            onSubmit={handleSaveName}
            className="mt-2.5 flex flex-col gap-1.5 border-t border-[#E2E8F0] pt-2.5 sm:flex-row dark:border-[#24395A]"
          >
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder={isEn ? 'Enter your name' : 'আপনার নাম লিখুন'}
              aria-label={isEn ? 'Your name' : 'আপনার নাম'}
              className="min-h-[38px] flex-1 rounded-[9px] border border-[#CBD5E1] bg-white px-2.5 text-[13px] text-[#0B192C] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#2563EB]/30 dark:border-[#334E73] dark:bg-[#0B1526] dark:text-white"
            />
            <div className="flex gap-1.5">
              <button
                type="submit"
                disabled={saving || !nameInput.trim()}
                className="min-h-[38px] flex-1 shrink-0 rounded-[9px] bg-[#0E2440] px-3.5 text-[12.5px] font-semibold text-white disabled:opacity-60 sm:flex-none dark:bg-[#2563EB]"
              >
                {saving
                  ? isEn
                    ? 'Saving...'
                    : 'সংরক্ষণ...'
                  : isEn
                    ? 'Save'
                    : 'সংরক্ষণ'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[38px] shrink-0 rounded-[9px] border border-[#CBD5E1] bg-white px-3 text-[12.5px] font-medium text-[#475569] dark:border-[#334E73] dark:bg-transparent dark:text-[#CBD5E1]"
              >
                {isEn ? 'Cancel' : 'বাতিল'}
              </button>
            </div>
          </form>
        )}
      </section>

      {/* B. Reading Statistics — Compact Asymmetric 2-column Pastel Bento Layout */}
      <section aria-label={isEn ? 'Reading Statistics' : 'পড়ার পরিসংখ্যান'} className="mt-2.5 sm:mt-3.5">
        <div className="mb-1.5 flex items-baseline justify-between gap-2">
          <h2 className="text-[14.5px] font-semibold leading-[1.3] text-[#0B192C] sm:text-[16px] dark:text-white">
            {isEn ? 'Reading Statistics' : 'পড়ার পরিসংখ্যান'}
          </h2>
          {stats.totalReadingTimeLabel && (
            <span className="text-[10.5px] font-medium text-[#64748B] tabular-nums sm:text-[11px] dark:text-[#94A3B8]">
              {isEn ? 'Total time: ' : 'মোট সময়: '}
              {stats.totalReadingTimeLabel}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 grid-rows-[auto_auto_auto] gap-2 sm:gap-2.5">
          {/* Left Top Big Card — পড়ার অগ্রগতি (spans rows 1 & 2) */}
          <Link
            to="/library?tab=reading"
            className="col-start-1 row-span-2 row-start-1 flex min-w-0 flex-col justify-between rounded-[12px] border border-[#BBF7D0]/80 bg-[linear-gradient(135deg,#DCFCE7_0%,#EFFDF5_52%,#FFFFFF_100%)] p-2.5 transition-transform duration-150 ease-out active:scale-[0.985] sm:rounded-[14px] sm:p-3.5 dark:border-[#34D399]/20 dark:bg-[linear-gradient(135deg,rgba(16,185,129,0.22)_0%,rgba(5,150,105,0.08)_50%,#13223A_100%)]"
          >
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex min-w-0 items-center gap-1">
                  <TrendingUp
                    className="h-[16px] w-[16px] shrink-0 text-[#059669] sm:h-[18px] sm:w-[18px] dark:text-[#34D399]"
                    strokeWidth={2.2}
                  />
                  <span className="truncate text-[11px] font-semibold leading-[1.2] text-[#1E293B] min-[375px]:text-[12px] sm:text-[13px] dark:text-[#CBD5E1]">
                    {isEn ? 'Reading Progress' : 'পড়ার অগ্রগতি'}
                  </span>
                </span>
                <ChevronRight
                  className="h-3.5 w-3.5 shrink-0 text-[#0B192C]/75 dark:text-[#CBD5E1]"
                  strokeWidth={2.1}
                />
              </div>

              <p className="mt-1.5 text-[24px] font-bold leading-none tracking-[-0.02em] text-[#0F172A] tabular-nums sm:mt-2 sm:text-[28px] dark:text-white">
                {fmtNum(stats.avgProgress)}%
              </p>
            </div>

            <div className="mt-2.5 sm:mt-3">
              <div className="h-[5px] overflow-hidden rounded-full bg-[#0F172A]/12 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,#10B981_0%,#059669_100%)] transition-all duration-300 dark:bg-[linear-gradient(90deg,#34D399_0%,#10B981_100%)]"
                  style={{ width: `${Math.min(100, Math.max(0, stats.avgProgress))}%` }}
                />
              </div>
              <p className="mt-1.5 truncate text-[10px] font-medium leading-[1.25] text-[#334155] tabular-nums min-[375px]:text-[10.5px] sm:text-[11.5px] dark:text-[#CBD5E1]">
                {isEn
                  ? `${fmtNum(stats.totalPagesRead)} pages read`
                  : `মোট ${fmtNum(stats.totalPagesRead)} পৃষ্ঠা পড়া হয়েছে`}
              </p>
            </div>
          </Link>

          {/* Right 1st Card — মোট পড়া বই */}
          <Link
            to="/library?tab=reading"
            className="col-start-2 row-start-1 flex min-h-[58px] min-w-0 flex-col justify-between rounded-[12px] border border-[#F59E0B]/18 bg-[linear-gradient(90deg,#FFEAD6_0%,#FFF5EA_62%,#FFFFFF_100%)] px-2.5 py-2 transition-transform duration-150 ease-out active:scale-[0.985] sm:min-h-[66px] sm:rounded-[14px] sm:px-3 sm:py-2.5 dark:border-[#FDBA74]/18 dark:bg-[linear-gradient(90deg,rgba(234,146,55,0.22)_0%,rgba(234,146,55,0.08)_60%,#13223A_100%)]"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-medium leading-[1.2] text-[#334155] min-[375px]:text-[11.5px] sm:text-[12.5px] dark:text-[#CBD5E1]">
                {isEn ? 'Books Started' : 'মোট পড়া বই'}
              </span>
              <button
                type="button"
                aria-label={isEn ? 'Info about books started' : 'মোট পড়া বই সম্পর্কে তথ্য'}
                onClick={(e) =>
                  handleStatInfo(
                    e,
                    isEn
                      ? `You have started reading ${fmtNum(stats.totalBooksRead)} books`
                      : `আপনি এ পর্যন্ত ${fmtNum(stats.totalBooksRead)}টি বই পড়া শুরু করেছেন`
                  )
                }
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:text-[#475569] dark:hover:text-white"
              >
                <AlertCircle className="h-[13px] w-[13px]" strokeWidth={1.8} />
              </button>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 sm:gap-2">
              <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[6px] bg-[#EA9237] text-white sm:h-[24px] sm:w-[24px] sm:rounded-[7px]">
                <BookOpen className="h-[13px] w-[13px] sm:h-[14px] sm:w-[14px]" strokeWidth={2.2} />
              </span>
              <p className="truncate text-[19px] font-bold leading-none text-[#0F172A] tabular-nums sm:text-[22px] dark:text-white">
                {fmtNum(stats.totalBooksRead)}
              </p>
            </div>
          </Link>

          {/* Right 2nd Card — বর্তমানে পড়ছেন */}
          <Link
            to="/library?tab=reading"
            className="col-start-2 row-start-2 flex min-h-[58px] min-w-0 flex-col justify-between rounded-[12px] border border-[#3B82F6]/18 bg-[linear-gradient(90deg,#DCEEFF_0%,#F0F7FF_62%,#FFFFFF_100%)] px-2.5 py-2 transition-transform duration-150 ease-out active:scale-[0.985] sm:min-h-[66px] sm:rounded-[14px] sm:px-3 sm:py-2.5 dark:border-[#60A5FA]/18 dark:bg-[linear-gradient(90deg,rgba(59,130,246,0.22)_0%,rgba(59,130,246,0.08)_60%,#13223A_100%)]"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-medium leading-[1.2] text-[#334155] min-[375px]:text-[11.5px] sm:text-[12.5px] dark:text-[#CBD5E1]">
                {isEn ? 'Reading Now' : 'বর্তমানে পড়ছেন'}
              </span>
              <button
                type="button"
                aria-label={isEn ? 'Info about reading now' : 'বর্তমানে পড়ছেন সম্পর্কে তথ্য'}
                onClick={(e) =>
                  handleStatInfo(
                    e,
                    isEn
                      ? `You currently have ${fmtNum(stats.currentlyReading)} books in progress`
                      : `আপনার ${fmtNum(stats.currentlyReading)}টি বই এখনো চলমান আছে`
                  )
                }
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:text-[#475569] dark:hover:text-white"
              >
                <AlertCircle className="h-[13px] w-[13px]" strokeWidth={1.8} />
              </button>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 sm:gap-2">
              <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[6px] bg-[#4F8EF7] text-white sm:h-[24px] sm:w-[24px] sm:rounded-[7px]">
                <Clock className="h-[13px] w-[13px] sm:h-[14px] sm:w-[14px]" strokeWidth={2.2} />
              </span>
              <p className="truncate text-[19px] font-bold leading-none text-[#0F172A] tabular-nums sm:text-[22px] dark:text-white">
                {fmtNum(stats.currentlyReading)}
              </p>
            </div>
          </Link>

          {/* Left Bottom Small Card — মোট ডাউনলোড */}
          <Link
            to="/downloads"
            className="col-start-1 row-start-3 flex min-h-[58px] min-w-0 flex-col justify-between rounded-[12px] border border-[#F59E0B]/20 bg-[linear-gradient(90deg,#FFF0C4_0%,#FFF9E6_62%,#FFFFFF_100%)] px-2.5 py-2 transition-transform duration-150 ease-out active:scale-[0.985] sm:min-h-[66px] sm:rounded-[14px] sm:px-3 sm:py-2.5 dark:border-[#FCD34D]/18 dark:bg-[linear-gradient(90deg,rgba(245,158,11,0.22)_0%,rgba(245,158,11,0.08)_60%,#13223A_100%)]"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-medium leading-[1.2] text-[#334155] min-[375px]:text-[11.5px] sm:text-[12.5px] dark:text-[#CBD5E1]">
                {isEn ? 'Downloads' : 'মোট ডাউনলোড'}
              </span>
              <button
                type="button"
                aria-label={isEn ? 'Info about downloads' : 'মোট ডাউনলোড সম্পর্কে তথ্য'}
                onClick={(e) =>
                  handleStatInfo(
                    e,
                    isEn
                      ? `You have downloaded ${fmtNum(downloads.length)} books`
                      : `আপনি মোট ${fmtNum(downloads.length)}টি বই ডাউনলোড করেছেন`
                  )
                }
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:text-[#475569] dark:hover:text-white"
              >
                <AlertCircle className="h-[13px] w-[13px]" strokeWidth={1.8} />
              </button>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 sm:gap-2">
              <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[6px] bg-[#F5B82E] text-white sm:h-[24px] sm:w-[24px] sm:rounded-[7px]">
                <Download className="h-[13px] w-[13px] sm:h-[14px] sm:w-[14px]" strokeWidth={2.3} />
              </span>
              <p className="truncate text-[19px] font-bold leading-none text-[#0F172A] tabular-nums sm:text-[22px] dark:text-white">
                {fmtNum(downloads.length)}
              </p>
            </div>
          </Link>

          {/* Right 3rd Card — সম্পূর্ণ পড়া বই */}
          <Link
            to="/library?tab=reading"
            className="col-start-2 row-start-3 flex min-h-[58px] min-w-0 flex-col justify-between rounded-[12px] border border-[#7C3AED]/18 bg-[linear-gradient(90deg,#E9E0FF_0%,#F5F1FF_62%,#FFFFFF_100%)] px-2.5 py-2 transition-transform duration-150 ease-out active:scale-[0.985] sm:min-h-[66px] sm:rounded-[14px] sm:px-3 sm:py-2.5 dark:border-[#A78BFA]/18 dark:bg-[linear-gradient(90deg,rgba(124,58,237,0.22)_0%,rgba(124,58,237,0.08)_60%,#13223A_100%)]"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-medium leading-[1.2] text-[#334155] min-[375px]:text-[11.5px] sm:text-[12.5px] dark:text-[#CBD5E1]">
                {isEn ? 'Completed' : 'সম্পূর্ণ পড়া বই'}
              </span>
              <button
                type="button"
                aria-label={isEn ? 'Info about completed books' : 'সম্পূর্ণ পড়া বই সম্পর্কে তথ্য'}
                onClick={(e) =>
                  handleStatInfo(
                    e,
                    isEn
                      ? `You have completed ${fmtNum(stats.completedBooks)} books`
                      : `আপনি মোট ${fmtNum(stats.completedBooks)}টি বই সম্পূর্ণ পড়েছেন`
                  )
                }
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:text-[#475569] dark:hover:text-white"
              >
                <AlertCircle className="h-[13px] w-[13px]" strokeWidth={1.8} />
              </button>
            </div>
            <div className="mt-1.5 flex items-center gap-1.5 sm:gap-2">
              <span className="flex h-[22px] w-[22px] shrink-0 items-center justify-center rounded-[6px] bg-[#6D4AFF] text-white sm:h-[24px] sm:w-[24px] sm:rounded-[7px]">
                <BookOpenCheck className="h-[13px] w-[13px] sm:h-[14px] sm:w-[14px]" strokeWidth={2.2} />
              </span>
              <p className="truncate text-[19px] font-bold leading-none text-[#0F172A] tabular-nums sm:text-[22px] dark:text-white">
                {fmtNum(stats.completedBooks)}
              </p>
            </div>
          </Link>
        </div>
      </section>

      <hr aria-hidden="true" className="my-2.5 border-0 border-t border-dashed border-[#CBD5E1] sm:my-3 dark:border-[#24395A]" />

      {/* C. Settings (Real working settings only) */}
      <section aria-label={isEn ? 'Settings' : 'সেটিংস'}>
        <h2 className="mb-1.5 text-[15px] font-bold leading-[1.3] text-[#0B192C] sm:text-[16px] dark:text-white">
          {isEn ? 'Settings' : 'সেটিংস'}
        </h2>
        <div className="overflow-hidden rounded-[16px] border border-[#E2E8F0] bg-white shadow-[0_1px_4px_rgba(15,23,42,0.03)] dark:border-[#24395A] dark:bg-[#13223A]">
          <ProfileMenuRow
            label={isEn ? 'Appearance' : 'থিম পরিবর্তন'}
            icon={theme === 'dark' ? Sun : Moon}
            iconColorClass={
              theme === 'dark'
                ? 'text-[#D97706] dark:text-[#FBBF24]'
                : 'text-[#334155] dark:text-[#CBD5E1]'
            }
            iconBgClass={
              theme === 'dark'
                ? 'bg-[#FEF3C7]/70 dark:bg-[#F59E0B]/20'
                : 'bg-[#EBF2F8] dark:bg-white/10'
            }
            meta={
              theme === 'dark'
                ? isEn
                  ? 'Dark Mode'
                  : 'ডার্ক মোড'
                : isEn
                  ? 'Light Mode'
                  : 'লাইট মোড'
            }
            onClick={toggleTheme}
            showChevron
            isLast={false}
          />

          <ProfileMenuRow
            label={isEn ? 'Language' : 'ভাষা'}
            icon={Globe}
            iconColorClass="text-[#6D28D9] dark:text-[#A78BFA]"
            iconBgClass="bg-[#F3EEFF] dark:bg-[#7C3AED]/20"
            meta={
              <div
                role="group"
                aria-label={isEn ? 'Select language' : 'ভাষা নির্বাচন করুন'}
                className="inline-flex items-center rounded-full bg-[#F1F5F9] p-[2px] dark:bg-[#0B1526]"
              >
                <button
                  type="button"
                  onClick={() => handleLanguageChange('bn')}
                  aria-pressed={language === 'bn'}
                  className={`rounded-full px-2.5 py-[3px] text-[11px] font-semibold leading-tight whitespace-nowrap transition-colors duration-150 ${
                    language === 'bn'
                      ? 'bg-[#0E2440] text-white shadow-xs dark:bg-[#2563EB]'
                      : 'text-[#475569] hover:text-[#0B192C] dark:text-[#CBD5E1] dark:hover:text-white'
                  }`}
                >
                  বাংলা
                </button>
                <button
                  type="button"
                  onClick={() => handleLanguageChange('en')}
                  aria-pressed={language === 'en'}
                  className={`rounded-full px-2.5 py-[3px] text-[11px] font-semibold leading-tight whitespace-nowrap transition-colors duration-150 ${
                    language === 'en'
                      ? 'bg-[#0E2440] text-white shadow-xs dark:bg-[#2563EB]'
                      : 'text-[#475569] hover:text-[#0B192C] dark:text-[#CBD5E1] dark:hover:text-white'
                  }`}
                >
                  English
                </button>
              </div>
            }
            isLast={false}
          />

          <PWAInstallButton variant="row" isLast={false} />

          <PWAUpdateRow isLast={false} />

          <ProfileMenuRow
            label={isEn ? 'App Version' : 'অ্যাপ ভার্সন'}
            icon={Info}
            iconColorClass="text-[#1E293B] dark:text-[#CBD5E1]"
            iconBgClass="bg-[#EBF2F8] dark:bg-white/10"
            to="/app-version"
            meta={
              <span className="mb-text-shimmer-gold font-semibold tabular-nums">
                v{appVersion}
              </span>
            }
            showChevron
            isLast
          />
        </div>
      </section>

      {/* E. Info & Support (Accessible to both Guest and Registered users) */}
      <section aria-label={isEn ? 'Info & Support' : 'তথ্য ও সহায়তা'} className="mt-2.5 sm:mt-3">
        <h2 className="mb-1.5 text-[15px] font-bold leading-[1.3] text-[#0B192C] sm:text-[16px] dark:text-white">
          {isEn ? 'Info & Support' : 'তথ্য ও সহায়তা'}
        </h2>
        <div className="relative">
          {supportNotice !== 'hidden' && (
            <div
              role="status"
              aria-live="polite"
              className={`animate-popover-up absolute inset-x-0 bottom-[calc(100%+10px)] z-50 flex w-full items-start gap-2.5 rounded-[12px] border px-3 py-2.5 text-white shadow-[0_12px_32px_rgba(6,16,32,0.45)] sm:left-auto sm:right-0 sm:w-[380px] ${
                supportNotice === 'copied'
                  ? 'border-[#F5C563]/60 bg-[#0F223D]'
                  : 'border-[#DC2626]/60 bg-[#7F1D1D]'
              }`}
            >
              {supportNotice === 'copied' ? (
                <>
                  <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F5C563]/15 ring-1 ring-[#F5C563]/45">
                    <CheckCircle2
                      className="h-4 w-4 text-[#F5C563]"
                      strokeWidth={2.3}
                      aria-hidden="true"
                    />
                  </span>
                  <div className="min-w-0 flex-1 text-left">
                    <p className="flex items-center gap-1.5 text-[12.5px] font-bold leading-[1.3] text-[#FDE68A]">
                      <span>{isEn ? 'UPI ID Copied!' : 'UPI ID কপি হয়েছে!'}</span>
                      <Coffee
                        className="h-3.5 w-3.5 shrink-0 text-[#F5C563]"
                        strokeWidth={2.2}
                        aria-hidden="true"
                      />
                    </p>
                    <p className="mt-1 text-[11px] leading-[1.48] text-[#E2E8F0]">
                      {isEn
                        ? 'Sir/Madam, please paste the copied UPI ID into any UPI app on your phone to support us.'
                        : 'স্যার/ম্যাডাম, আপনার মোবাইলে থাকা যেকোনো UPI অ্যাপে কপি করা UPI ID টি পেস্ট করে আমাদেরকে সহযোগিতা করুন।'}
                    </p>
                  </div>
                </>
              ) : (
                <p className="flex-1 text-left text-[11.5px] font-medium leading-[1.45] text-white">
                  {isEn
                    ? 'Could not copy the UPI ID. Please try again.'
                    : 'UPI ID কপি করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'}
                </p>
              )}

              <button
                type="button"
                onClick={hideSupportNotice}
                aria-label={isEn ? 'Close notification' : 'বার্তা বন্ধ করুন'}
                className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-md text-[#CBD5E1] transition-colors hover:bg-white/10 hover:text-white"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2.2} />
              </button>
            </div>
          )}

          <div className="overflow-hidden rounded-[16px] border border-[#E2E8F0] bg-white shadow-[0_1px_4px_rgba(15,23,42,0.03)] dark:border-[#24395A] dark:bg-[#13223A]">
            {supportLinks.map((item) => (
              <ProfileMenuRow
                key={item.to}
                label={item.label}
                icon={item.icon}
                iconColorClass={item.iconColorClass}
                iconBgClass={item.iconBgClass}
                to={item.to}
                showChevron
                isLast={false}
              />
            ))}

            <ProfileMenuRow
              label={isEn ? 'Support Us' : 'সহযোগিতা করুন'}
              icon={Coffee}
              iconColorClass="text-[#B45309] dark:text-[#FBBF24]"
              iconBgClass="bg-[#FEF5E7] dark:bg-[#F59E0B]/20"
              onClick={() => void handleSupportCopy()}
              meta={
                <span className="mb-text-shimmer-gold font-semibold whitespace-nowrap">
                  Buy Me a Coffee
                </span>
              }
              showChevron
              isLast
            />
          </div>
        </div>
      </section>

      {user && (
        <div className="mt-2 overflow-hidden rounded-[16px] border border-[#E2E8F0] bg-white shadow-[0_1px_4px_rgba(15,23,42,0.03)] sm:mt-2.5 dark:border-[#24395A] dark:bg-[#13223A]">
          <ProfileMenuRow
            label={isEn ? 'Log Out' : 'লগআউট করুন'}
            icon={LogOut}
            iconColorClass="text-[#DC2626] dark:text-[#F87171]"
            iconBgClass="bg-[#FDECEC] dark:bg-[#EF4444]/20"
            labelClassName="font-semibold text-[#DC2626] dark:text-[#F87171]"
            onClick={() => setShowLogoutModal(true)}
            showChevron
            isLast
          />
        </div>
      )}

      <LogoutConfirmModal
        open={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onLogoutCurrentDevice={logout}
        onLogoutAllDevices={logoutAllDevices}
      />
    </div>
  );
}

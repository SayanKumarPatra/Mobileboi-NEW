import {
  AlertCircle,
  BookOpen,
  BookOpenCheck,
  ChevronRight,
  CircleUserRound,
  Clock,
  Download,
  FileText,
  Globe,
  HelpCircle,
  Info,
  LogOut,
  Moon,
  Pencil,
  Shield,
  Sun,
  TrendingUp,
  UserPlus,
} from 'lucide-react';
import { useMemo, useState, type FormEvent, type MouseEvent } from 'react';
import { Link } from 'react-router-dom';
import { ProfileMenuRow } from '../components/profile/ProfileMenuRow.tsx';
import { PWAInstallButton } from '../components/pwa/PWAInstallButton.tsx';
import { PWAUpdateRow } from '../components/pwa/PWAUpdateRow.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { useSiteSettings } from '../hooks/useSiteSettings.tsx';
import { toBengaliNumber } from '../utils/format.ts';
import {
  formatReadingDurationBn,
  getHonestProgressPercent,
  getPagesReadCount,
} from '../utils/readingProgress.ts';

export function Profile() {
  const { settings } = useSiteSettings();
  // App install row stays permanently visible (shows "ইনস্টল করা হয়েছে" once installed)
  const {
    user,
    theme,
    toggleTheme,
    logout,
    updateName,
    readingHistory,
    downloads,
    showToast,
  } = useAppState();

  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name ?? '');
  const [saving, setSaving] = useState(false);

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
      totalReadingTimeLabel: formatReadingDurationBn(totalSec),
    };
  }, [readingHistory]);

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
      label: 'আমাদের সম্পর্কে',
      icon: Info,
      iconColorClass: 'text-[#6366F1] dark:text-[#818CF8]',
      to: '/about',
    },
    {
      label: 'যোগাযোগ ও সহায়তা',
      icon: HelpCircle,
      iconColorClass: 'text-[#2563EB] dark:text-[#60A5FA]',
      to: '/contact',
    },
    {
      label: 'গোপনীয়তা নীতি',
      icon: Shield,
      iconColorClass: 'text-[#0D9488] dark:text-[#2DD4BF]',
      to: '/about#privacy',
    },
    {
      label: 'ব্যবহারের শর্তাবলি',
      icon: FileText,
      iconColorClass: 'text-[#64748B] dark:text-[#94A3B8]',
      to: '/about#copyright',
    },
  ];

  return (
    <div className="mx-auto max-w-[780px] overflow-x-clip px-3 pt-2 pb-2 sm:px-5 sm:pt-4 sm:pb-5">
      <h1 className="text-[17px] font-bold leading-tight tracking-[-0.01em] text-[#101828] sm:text-[21px] dark:text-white">
        প্রোফাইল
      </h1>

      {/* A. Compact Side-by-Side Profile Header (Circular Avatar on Left + Details on Right) */}
      <section className="relative mt-2 overflow-hidden rounded-[14px] border border-[#C4B5FD]/40 bg-[linear-gradient(135deg,#EDE9FE_0%,#F5F3FF_45%,#FFFFFF_100%)] px-3 py-2.5 shadow-[0_2px_10px_rgba(124,58,237,0.06)] sm:mt-2.5 sm:px-4 sm:py-3.5 dark:border-[#7C3AED]/25 dark:bg-[linear-gradient(135deg,rgba(124,58,237,0.22)_0%,rgba(59,130,246,0.10)_52%,#13223A_100%)]">
        {/* Subtle decorative corner glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-8 -right-8 h-24 w-24 rounded-full bg-[#C4B5FD]/25 blur-xl dark:bg-[#7C3AED]/15"
        />

        <div className="relative flex items-center gap-3">
          {/* Circular Avatar with Purple Ring & Corner Edit Badge */}
          <div className="relative shrink-0">
            <div className="flex h-[58px] w-[58px] items-center justify-center rounded-full border-2 border-[#A78BFA] bg-[linear-gradient(145deg,#DDD6FE_0%,#E0E7FF_100%)] text-[#5B21B6] shadow-[0_3px_10px_rgba(124,58,237,0.16)] sm:h-[68px] sm:w-[68px] dark:border-[#A78BFA]/80 dark:bg-[linear-gradient(145deg,rgba(124,58,237,0.35)_0%,rgba(37,99,235,0.25)_100%)] dark:text-[#EDE9FE]">
              <CircleUserRound className="h-9 w-9 sm:h-10 sm:w-10" strokeWidth={1.6} />
            </div>

            {user && (
              <button
                type="button"
                onClick={() => {
                  setNameInput(user.name);
                  setEditing((prev) => !prev);
                }}
                aria-label={editing ? 'সম্পাদনা বাতিল করুন' : 'প্রোফাইল সম্পাদনা'}
                title={editing ? 'বাতিল' : 'প্রোফাইল সম্পাদনা'}
                className="absolute -right-0.5 -bottom-0.5 inline-flex h-[24px] w-[24px] items-center justify-center rounded-full border-2 border-white bg-[#7C3AED] text-white shadow-sm transition-colors duration-150 ease-out hover:bg-[#6D28D9] active:scale-95 dark:border-[#13223A]"
              >
                <Pencil className="h-2.5 w-2.5" strokeWidth={2.3} />
              </button>
            )}
          </div>

          {/* Right side: Name, Email / Subtitle, Compact Action */}
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[16.5px] font-bold leading-[1.25] text-[#0B192C] sm:text-[18.5px] dark:text-white">
              {user ? user.name : 'গেস্ট পাঠক'}
            </h2>
            <p className="mt-0.5 truncate text-[11.5px] leading-[1.3] text-[#475569] sm:text-[12.5px] dark:text-[#CBD5E1]">
              {user ? user.email : 'স্থানীয়ভাবে আপনার লাইব্রেরি সংরক্ষিত হচ্ছে'}
            </p>
            {!user && (
              <Link
                to="/auth"
                className="mt-1.5 inline-flex min-h-[28px] items-center gap-1.5 rounded-full bg-[#102447] px-3 py-1 text-[11.5px] font-semibold text-white transition-colors duration-150 ease-out hover:bg-[#1E3A6D] active:scale-[0.98] dark:bg-[#7C3AED] dark:hover:bg-[#6D28D9]"
              >
                <UserPlus className="h-3 w-3 shrink-0" />
                <span>লগইন / অ্যাকাউন্ট</span>
              </Link>
            )}
          </div>
        </div>

        {user && editing && (
          <form
            onSubmit={handleSaveName}
            className="relative mt-2.5 flex flex-col gap-1.5 border-t border-[#7C3AED]/15 pt-2.5 sm:flex-row dark:border-white/10"
          >
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="আপনার নাম লিখুন"
              aria-label="আপনার নাম"
              className="min-h-[38px] flex-1 rounded-[9px] border border-[#C4B5FD]/60 bg-white px-2.5 text-[13px] text-[#0B192C] placeholder:text-[#94A3B8] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/40 dark:border-[#334E73] dark:bg-[#0B1526] dark:text-white"
            />
            <div className="flex gap-1.5">
              <button
                type="submit"
                disabled={saving || !nameInput.trim()}
                className="min-h-[38px] flex-1 shrink-0 rounded-[9px] bg-[#7C3AED] px-3.5 text-[12.5px] font-semibold text-white disabled:opacity-60 sm:flex-none"
              >
                {saving ? 'সংরক্ষণ...' : 'সংরক্ষণ'}
              </button>
              <button
                type="button"
                onClick={() => setEditing(false)}
                className="min-h-[38px] shrink-0 rounded-[9px] border border-[#CBD5E1] bg-white px-3 text-[12.5px] font-medium text-[#475569] dark:border-[#334E73] dark:bg-transparent dark:text-[#CBD5E1]"
              >
                বাতিল
              </button>
            </div>
          </form>
        )}
      </section>

      {/* B. Reading Statistics — Asymmetric 2-column Pastel Bento Layout */}
      <section aria-label="পড়ার পরিসংখ্যান" className="mt-3 sm:mt-4">
        <div className="mb-2 flex items-baseline justify-between gap-2">
          <h2 className="text-[14.5px] font-semibold leading-[1.3] text-[#0B192C] sm:text-[16px] dark:text-white">
            পড়ার পরিসংখ্যান
          </h2>
          {stats.totalReadingTimeLabel && (
            <span className="text-[11px] font-medium text-[#64748B] tabular-nums dark:text-[#94A3B8]">
              মোট সময়: {stats.totalReadingTimeLabel}
            </span>
          )}
        </div>

        <div className="grid grid-cols-2 grid-rows-[auto_auto_auto] gap-2.5 sm:gap-3">
          {/* Left Top Big Card — পড়ার অগ্রগতি (spans rows 1 & 2) */}
          <Link
            to="/library?tab=reading"
            className="col-start-1 row-span-2 row-start-1 flex min-w-0 flex-col justify-between rounded-[14px] border border-[#E2E8F0] bg-[linear-gradient(135deg,#DCFCE7_0%,#EFFDF5_46%,#FFFFFF_100%)] p-3 transition-transform duration-150 ease-out active:scale-[0.985] sm:rounded-[16px] sm:p-4 dark:border-[#34D399]/20 dark:bg-[linear-gradient(135deg,rgba(16,185,129,0.22)_0%,rgba(5,150,105,0.08)_50%,#13223A_100%)]"
          >
            <div>
              <div className="flex items-center justify-between gap-1">
                <span className="inline-flex min-w-0 items-center gap-1.5">
                  <TrendingUp
                    className="h-[18px] w-[18px] shrink-0 text-[#059669] sm:h-[20px] sm:w-[20px] dark:text-[#34D399]"
                    strokeWidth={2.2}
                  />
                  <span className="truncate text-[11.5px] font-medium leading-[1.25] text-[#475569] min-[375px]:text-[12.5px] sm:text-[13.5px] dark:text-[#CBD5E1]">
                    পড়ার অগ্রগতি
                  </span>
                </span>
                <ChevronRight
                  className="h-4 w-4 shrink-0 text-[#0B192C]/75 dark:text-[#CBD5E1]"
                  strokeWidth={2.1}
                />
              </div>

              <p className="mt-2.5 text-[28px] font-bold leading-none tracking-[-0.02em] text-[#0F172A] tabular-nums sm:mt-3 sm:text-[34px] dark:text-white">
                {toBengaliNumber(stats.avgProgress)}%
              </p>
            </div>

            <div className="mt-4">
              <div className="h-[5px] overflow-hidden rounded-full bg-[#059669]/12 dark:bg-white/10">
                <div
                  className="h-full rounded-full bg-[linear-gradient(90deg,#10B981_0%,#059669_100%)] transition-all duration-300 dark:bg-[linear-gradient(90deg,#34D399_0%,#10B981_100%)]"
                  style={{ width: `${Math.min(100, Math.max(0, stats.avgProgress))}%` }}
                />
              </div>
              {stats.totalPagesRead > 0 && (
                <p className="mt-1.5 truncate text-[10.5px] font-medium text-[#475569] tabular-nums sm:text-[11.5px] dark:text-[#94A3B8]">
                  মোট {toBengaliNumber(stats.totalPagesRead)} পৃষ্ঠা পড়া হয়েছে
                </p>
              )}
            </div>
          </Link>

          {/* Right 1st Card — মোট পড়া বই */}
          <Link
            to="/library?tab=reading"
            className="col-start-2 row-start-1 flex min-h-[78px] min-w-0 flex-col justify-between rounded-[14px] border border-[#F59E0B]/15 bg-[linear-gradient(90deg,#FFEAD6_0%,#FFF5EA_58%,#FFFFFF_100%)] px-3 py-2.5 transition-transform duration-150 ease-out active:scale-[0.985] sm:min-h-[88px] sm:rounded-[16px] sm:px-3.5 sm:py-3 dark:border-[#FDBA74]/18 dark:bg-[linear-gradient(90deg,rgba(234,146,55,0.22)_0%,rgba(234,146,55,0.08)_60%,#13223A_100%)]"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-medium leading-[1.25] text-[#475569] min-[375px]:text-[12px] sm:text-[13px] dark:text-[#CBD5E1]">
                মোট পড়া বই
              </span>
              <button
                type="button"
                aria-label="মোট পড়া বই সম্পর্কে তথ্য"
                onClick={(e) =>
                  handleStatInfo(
                    e,
                    `আপনি এ পর্যন্ত ${toBengaliNumber(stats.totalBooksRead)}টি বই পড়া শুরু করেছেন`
                  )
                }
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:text-[#475569] dark:hover:text-white"
              >
                <AlertCircle className="h-[14px] w-[14px]" strokeWidth={1.8} />
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-[7px] bg-[#EA9237] text-white sm:h-[26px] sm:w-[26px] sm:rounded-[8px]">
                <BookOpen className="h-[14px] w-[14px] sm:h-[15px] sm:w-[15px]" strokeWidth={2.2} />
              </span>
              <p className="truncate text-[22px] font-bold leading-none text-[#0F172A] tabular-nums sm:text-[26px] dark:text-white">
                {toBengaliNumber(stats.totalBooksRead)}
              </p>
            </div>
          </Link>

          {/* Right 2nd Card — বর্তমানে পড়ছেন */}
          <Link
            to="/library?tab=reading"
            className="col-start-2 row-start-2 flex min-h-[78px] min-w-0 flex-col justify-between rounded-[14px] border border-[#3B82F6]/15 bg-[linear-gradient(90deg,#DCEEFF_0%,#F0F7FF_58%,#FFFFFF_100%)] px-3 py-2.5 transition-transform duration-150 ease-out active:scale-[0.985] sm:min-h-[88px] sm:rounded-[16px] sm:px-3.5 sm:py-3 dark:border-[#60A5FA]/18 dark:bg-[linear-gradient(90deg,rgba(59,130,246,0.22)_0%,rgba(59,130,246,0.08)_60%,#13223A_100%)]"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-medium leading-[1.25] text-[#475569] min-[375px]:text-[12px] sm:text-[13px] dark:text-[#CBD5E1]">
                বর্তমানে পড়ছেন
              </span>
              <button
                type="button"
                aria-label="বর্তমানে পড়ছেন সম্পর্কে তথ্য"
                onClick={(e) =>
                  handleStatInfo(
                    e,
                    `আপনার ${toBengaliNumber(stats.currentlyReading)}টি বই এখনো চলমান আছে`
                  )
                }
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:text-[#475569] dark:hover:text-white"
              >
                <AlertCircle className="h-[14px] w-[14px]" strokeWidth={1.8} />
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-[7px] bg-[#4F8EF7] text-white sm:h-[26px] sm:w-[26px] sm:rounded-[8px]">
                <Clock className="h-[14px] w-[14px] sm:h-[15px] sm:w-[15px]" strokeWidth={2.2} />
              </span>
              <p className="truncate text-[22px] font-bold leading-none text-[#0F172A] tabular-nums sm:text-[26px] dark:text-white">
                {toBengaliNumber(stats.currentlyReading)}
              </p>
            </div>
          </Link>

          {/* Left Bottom Small Card — মোট ডাউনলোড */}
          <Link
            to="/downloads"
            className="col-start-1 row-start-3 flex min-h-[78px] min-w-0 flex-col justify-between rounded-[14px] border border-[#F59E0B]/18 bg-[linear-gradient(90deg,#FFF0C4_0%,#FFF9E6_58%,#FFFFFF_100%)] px-3 py-2.5 transition-transform duration-150 ease-out active:scale-[0.985] sm:min-h-[88px] sm:rounded-[16px] sm:px-3.5 sm:py-3 dark:border-[#FCD34D]/18 dark:bg-[linear-gradient(90deg,rgba(245,158,11,0.22)_0%,rgba(245,158,11,0.08)_60%,#13223A_100%)]"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-medium leading-[1.25] text-[#475569] min-[375px]:text-[12px] sm:text-[13px] dark:text-[#CBD5E1]">
                মোট ডাউনলোড
              </span>
              <button
                type="button"
                aria-label="মোট ডাউনলোড সম্পর্কে তথ্য"
                onClick={(e) =>
                  handleStatInfo(
                    e,
                    `আপনি মোট ${toBengaliNumber(downloads.length)}টি বই ডাউনলোড করেছেন`
                  )
                }
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:text-[#475569] dark:hover:text-white"
              >
                <AlertCircle className="h-[14px] w-[14px]" strokeWidth={1.8} />
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-[7px] bg-[#F5B82E] text-white sm:h-[26px] sm:w-[26px] sm:rounded-[8px]">
                <Download className="h-[14px] w-[14px] sm:h-[15px] sm:w-[15px]" strokeWidth={2.3} />
              </span>
              <p className="truncate text-[22px] font-bold leading-none text-[#0F172A] tabular-nums sm:text-[26px] dark:text-white">
                {toBengaliNumber(downloads.length)}
              </p>
            </div>
          </Link>

          {/* Right 3rd Card — সম্পূর্ণ পড়া বই */}
          <Link
            to="/library?tab=reading"
            className="col-start-2 row-start-3 flex min-h-[78px] min-w-0 flex-col justify-between rounded-[14px] border border-[#7C3AED]/15 bg-[linear-gradient(90deg,#E9E0FF_0%,#F5F1FF_58%,#FFFFFF_100%)] px-3 py-2.5 transition-transform duration-150 ease-out active:scale-[0.985] sm:min-h-[88px] sm:rounded-[16px] sm:px-3.5 sm:py-3 dark:border-[#A78BFA]/18 dark:bg-[linear-gradient(90deg,rgba(124,58,237,0.22)_0%,rgba(124,58,237,0.08)_60%,#13223A_100%)]"
          >
            <div className="flex items-center justify-between gap-1">
              <span className="truncate text-[11px] font-medium leading-[1.25] text-[#475569] min-[375px]:text-[12px] sm:text-[13px] dark:text-[#CBD5E1]">
                সম্পূর্ণ পড়া বই
              </span>
              <button
                type="button"
                aria-label="সম্পূর্ণ পড়া বই সম্পর্কে তথ্য"
                onClick={(e) =>
                  handleStatInfo(
                    e,
                    `আপনি মোট ${toBengaliNumber(stats.completedBooks)}টি বই সম্পূর্ণ পড়েছেন`
                  )
                }
                className="inline-flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-[#94A3B8] transition-colors hover:text-[#475569] dark:hover:text-white"
              >
                <AlertCircle className="h-[14px] w-[14px]" strokeWidth={1.8} />
              </button>
            </div>
            <div className="mt-2 flex items-center gap-2">
              <span className="flex h-[24px] w-[24px] shrink-0 items-center justify-center rounded-[7px] bg-[#6D4AFF] text-white sm:h-[26px] sm:w-[26px] sm:rounded-[8px]">
                <BookOpenCheck className="h-[14px] w-[14px] sm:h-[15px] sm:w-[15px]" strokeWidth={2.2} />
              </span>
              <p className="truncate text-[22px] font-bold leading-none text-[#0F172A] tabular-nums sm:text-[26px] dark:text-white">
                {toBengaliNumber(stats.completedBooks)}
              </p>
            </div>
          </Link>
        </div>
      </section>

      <hr aria-hidden="true" className="my-3 border-0 border-t border-dashed border-[#CBD5E1] sm:my-4 dark:border-[#24395A]" />

      {/* C. Settings (Real working settings only) */}
      <section aria-label="সেটিংস">
        <h2 className="mb-1 text-[14px] font-semibold leading-[1.3] text-[#0B192C] sm:text-[15.5px] dark:text-white">
          সেটিংস
        </h2>
        <div className="overflow-hidden rounded-[10px] bg-white dark:bg-[#13223A]">
          <ProfileMenuRow
            label="থিম পরিবর্তন"
            icon={theme === 'dark' ? Sun : Moon}
            iconColorClass={theme === 'dark' ? 'text-[#D97706] dark:text-[#FBBF24]' : 'text-[#64748B]'}
            meta={theme === 'dark' ? 'ডার্ক মোড' : 'লাইট মোড'}
            onClick={toggleTheme}
            isLast={false}
          />

          <ProfileMenuRow
            label="ভাষা"
            icon={Globe}
            iconColorClass="text-[#6366F1] dark:text-[#818CF8]"
            meta={`বাংলা · ${settings.siteName}`}
            isLast={false}
          />

          <PWAInstallButton variant="row" isLast={false} />

          <PWAUpdateRow isLast />
        </div>
      </section>

      {/* E. Support & Policies */}
      <section aria-label="সহায়তা ও তথ্য" className="mt-2.5 sm:mt-3.5">
        <h2 className="mb-1 text-[14px] font-semibold leading-[1.3] text-[#0B192C] sm:text-[15.5px] dark:text-white">
          সহায়তা ও তথ্য
        </h2>
        <div className="overflow-hidden rounded-[10px] bg-white dark:bg-[#13223A]">
          {supportLinks.map((item, index) => (
            <ProfileMenuRow
              key={item.label}
              label={item.label}
              icon={item.icon}
              iconColorClass={item.iconColorClass}
              to={item.to}
              showChevron
              isLast={index === supportLinks.length - 1}
            />
          ))}
        </div>
      </section>

      {user && (
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-2.5 inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-[10px] border border-[#DC2626]/25 bg-white px-4 py-1.5 text-[13px] font-semibold text-[#DC2626] transition-colors duration-150 ease-out hover:bg-[#DC2626]/8 active:bg-[#DC2626]/12 dark:bg-[#13223A] dark:text-[#F87171] dark:hover:bg-[#DC2626]/15"
        >
          <LogOut className="h-[16px] w-[16px]" strokeWidth={1.9} />
          <span>লগআউট করুন</span>
        </button>
      )}
    </div>
  );
}

import {
  BookOpen,
  BookOpenCheck,
  CircleUserRound,
  Clock,
  Download,
  FileText,
  Globe,
  HelpCircle,
  History,
  Info,
  LibraryBig,
  LogOut,
  Moon,
  Pencil,
  Shield,
  Sun,
  TrendingUp,
  UserPlus,
  UsersRound,
} from 'lucide-react';
import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { ProfileMenuRow } from '../components/profile/ProfileMenuRow.tsx';
import { ProfileStatCard, type ProfileStatAccent } from '../components/profile/ProfileStatCard.tsx';
import { PWAInstallButton } from '../components/pwa/PWAInstallButton.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { usePWAInstall } from '../hooks/usePWAInstall.ts';
import { useSiteSettings } from '../hooks/useSiteSettings.tsx';
import { recordVisitSession, subscribeTotalVisits } from '../services/visitorCounter.ts';
import { toBengaliNumber } from '../utils/format.ts';
import {
  formatReadingDurationBn,
  getHonestProgressPercent,
  getPagesReadCount,
} from '../utils/readingProgress.ts';

export function Profile() {
  const { settings } = useSiteSettings();
  const { isInstallable, isInstalled, isIOS } = usePWAInstall();
  const showInstallRow = !isInstalled && (isInstallable || isIOS);
  const {
    user,
    theme,
    toggleTheme,
    logout,
    updateName,
    savedSlugs,
    readingHistory,
    downloads,
  } = useAppState();

  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name ?? '');
  const [saving, setSaving] = useState(false);
  const [totalVisits, setTotalVisits] = useState<number | null>(null);

  // Live real-time subscription to total site visits without page refresh
  useEffect(() => {
    void recordVisitSession();
    const unsubscribe = subscribeTotalVisits((count) => {
      setTotalVisits(count);
    });
    return () => unsubscribe();
  }, []);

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

  const overviewStats: Array<{
    label: string;
    value: string;
    icon: typeof BookOpen;
    accent: ProfileStatAccent;
    to: string;
  }> = [
    {
      label: 'মোট পড়া বই',
      value: toBengaliNumber(stats.totalBooksRead),
      icon: BookOpen,
      accent: 'sky',
      to: '/library?tab=history',
    },
    {
      label: 'বর্তমানে পড়ছেন',
      value: toBengaliNumber(stats.currentlyReading),
      icon: Clock,
      accent: 'orange',
      to: '/library?tab=reading',
    },
    {
      label: 'সম্পূর্ণ পড়া বই',
      value: toBengaliNumber(stats.completedBooks),
      icon: BookOpenCheck,
      accent: 'mint',
      to: '/library?tab=history',
    },
    {
      label: 'মোট পড়া পৃষ্ঠা',
      value: toBengaliNumber(stats.totalPagesRead),
      icon: FileText,
      accent: 'lavender',
      to: '/library?tab=history',
    },
    {
      label: 'মোট ভিজিট',
      value: totalVisits === null ? '—' : toBengaliNumber(totalVisits),
      icon: UsersRound,
      accent: 'yellow',
      to: '',
    },
    {
      label: 'মোট ডাউনলোড',
      value: toBengaliNumber(downloads.length),
      icon: Download,
      accent: 'pink',
      to: '/downloads',
    },
  ];

  const accountLinks = [
    {
      label: 'আমার লাইব্রেরি',
      icon: LibraryBig,
      iconColorClass: 'text-[#2563EB] dark:text-[#60A5FA]',
      to: '/library?tab=saved',
      meta: `${toBengaliNumber(savedSlugs.length)}টি`,
    },
    {
      label: 'পড়া চলছে',
      icon: BookOpen,
      iconColorClass: 'text-[#EA580C] dark:text-[#FB923C]',
      to: '/library?tab=reading',
      meta: `${toBengaliNumber(stats.currentlyReading)}টি`,
    },
    {
      label: 'ডাউনলোড তালিকা',
      icon: Download,
      iconColorClass: 'text-[#059669] dark:text-[#34D399]',
      to: '/downloads',
      meta: `${toBengaliNumber(downloads.length)}টি`,
    },
    {
      label: 'পড়ার ইতিহাস',
      icon: History,
      iconColorClass: 'text-[#0891B2] dark:text-[#22D3EE]',
      to: '/library?tab=history',
      meta: `${toBengaliNumber(stats.totalBooksRead)}টি`,
    },
  ];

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

      {/* B. Real-Time Reading & Activity Overview */}
      <section aria-label="পড়ার সারসংক্ষেপ" className="mt-2.5 sm:mt-3.5">
        <div className="mb-1 flex items-baseline justify-between gap-2">
          <h2 className="text-[14px] font-semibold leading-[1.3] text-[#0B192C] sm:text-[15.5px] dark:text-white">
            পড়ার সারসংক্ষেপ
          </h2>
          {stats.totalReadingTimeLabel && (
            <span className="text-[11px] font-medium text-[#64748B] tabular-nums dark:text-[#94A3B8]">
              মোট সময়: {stats.totalReadingTimeLabel}
            </span>
          )}
        </div>

        {/* Colorful Reading Progress Summary Card */}
        <div className="mb-1.5 rounded-[10px] border border-[#2563EB]/15 bg-[linear-gradient(135deg,#EEF2FF_0%,#E0F2FE_55%,#FFFFFF_100%)] px-2.5 py-2 sm:mb-2 sm:px-3 sm:py-2.5 dark:border-[#60A5FA]/20 dark:bg-[linear-gradient(135deg,rgba(37,99,235,0.22)_0%,rgba(99,102,241,0.12)_55%,#13223A_100%)]">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#1E3A8A] dark:text-[#BFDBFE]">
              <TrendingUp className="h-[15px] w-[15px] text-[#2563EB] dark:text-[#60A5FA]" strokeWidth={2.1} />
              <span>পড়ার অগ্রগতি</span>
            </span>
            <span className="text-[14px] font-bold text-[#4338CA] tabular-nums dark:text-[#A5B4FC]">
              {toBengaliNumber(stats.avgProgress)}%
            </span>
          </div>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/80 dark:bg-[#0B1526]/60">
            <div
              className="h-full rounded-full bg-[linear-gradient(90deg,#2563EB_0%,#6366F1_55%,#7C3AED_100%)] transition-all duration-300 dark:bg-[linear-gradient(90deg,#60A5FA_0%,#818CF8_60%,#A78BFA_100%)]"
              style={{ width: `${stats.avgProgress}%` }}
            />
          </div>
          <p className="mt-1 truncate text-[10.5px] leading-[1.3] text-[#475569] tabular-nums sm:text-[11.5px] dark:text-[#CBD5E1]">
            {stats.totalBooksRead > 0
              ? `${toBengaliNumber(stats.totalBooksRead)}টি বইয়ে মোট ${toBengaliNumber(stats.totalPagesRead)} পৃষ্ঠা পড়া হয়েছে`
              : 'যেকোনো বই পড়া শুরু করলে এখানে রিয়েল-টাইম অগ্রগতি দেখাবে'}
          </p>
        </div>

        {/* 6 Core Real-Time Pastel Gradient Stat Tiles (Compact 3x2 Mobile Grid) */}
        <div className="grid grid-cols-3 gap-1.5 sm:gap-2">
          {overviewStats.map((stat) => (
            <ProfileStatCard
              key={stat.label}
              label={stat.label}
              value={stat.value}
              icon={stat.icon}
              accent={stat.accent}
              to={stat.to || undefined}
            />
          ))}
        </div>
      </section>

      {/* C. Account & Library */}
      <section aria-label="অ্যাকাউন্ট ও লাইব্রেরি" className="mt-2.5 sm:mt-3.5">
        <h2 className="mb-1 text-[14px] font-semibold leading-[1.3] text-[#0B192C] sm:text-[15.5px] dark:text-white">
          অ্যাকাউন্ট ও লাইব্রেরি
        </h2>
        <div className="overflow-hidden rounded-[10px] bg-white dark:bg-[#13223A]">
          {accountLinks.map((item, index) => (
            <ProfileMenuRow
              key={item.label}
              label={item.label}
              icon={item.icon}
              iconColorClass={item.iconColorClass}
              to={item.to}
              meta={item.meta}
              showChevron
              isLast={index === accountLinks.length - 1}
            />
          ))}
        </div>
      </section>

      {/* D. Settings (Real working settings only) */}
      <section aria-label="সেটিংস" className="mt-2.5 sm:mt-3.5">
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
            isLast={!showInstallRow}
          />

          {showInstallRow && <PWAInstallButton variant="row" />}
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

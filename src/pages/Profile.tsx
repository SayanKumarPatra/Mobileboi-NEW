import {
  BookOpen,
  BookOpenCheck,
  ChevronRight,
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
import { PWAInstallButton } from '../components/pwa/PWAInstallButton.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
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

  const overviewStats = [
    {
      label: 'মোট পড়া বই',
      value: toBengaliNumber(stats.totalBooksRead),
      icon: BookOpen,
      to: '/library?tab=history',
    },
    {
      label: 'বর্তমানে পড়ছেন',
      value: toBengaliNumber(stats.currentlyReading),
      icon: Clock,
      to: '/library?tab=reading',
    },
    {
      label: 'সম্পূর্ণ পড়া বই',
      value: toBengaliNumber(stats.completedBooks),
      icon: BookOpenCheck,
      to: '/library?tab=history',
    },
    {
      label: 'মোট পড়া পৃষ্ঠা',
      value: toBengaliNumber(stats.totalPagesRead),
      icon: FileText,
      to: '/library?tab=history',
    },
    {
      label: 'মোট ভিজিট',
      value: totalVisits === null ? '—' : toBengaliNumber(totalVisits),
      icon: UsersRound,
      to: '',
    },
    {
      label: 'মোট ডাউনলোড',
      value: toBengaliNumber(downloads.length),
      icon: Download,
      to: '/downloads',
    },
  ];

  const accountLinks = [
    { label: 'আমার লাইব্রেরি', icon: LibraryBig, to: '/library?tab=saved', meta: `${toBengaliNumber(savedSlugs.length)}টি` },
    { label: 'পড়া চলছে', icon: BookOpen, to: '/library?tab=reading', meta: `${toBengaliNumber(stats.currentlyReading)}টি` },
    { label: 'ডাউনলোড তালিকা', icon: Download, to: '/downloads', meta: `${toBengaliNumber(downloads.length)}টি` },
    { label: 'পড়ার ইতিহাস', icon: History, to: '/library?tab=history', meta: `${toBengaliNumber(stats.totalBooksRead)}টি` },
  ];

  const supportLinks = [
    { label: 'আমাদের সম্পর্কে', icon: Info, to: '/about' },
    { label: 'যোগাযোগ ও সহায়তা', icon: HelpCircle, to: '/contact' },
    { label: 'গোপনীয়তা নীতি', icon: Shield, to: '/about#privacy' },
    { label: 'ব্যবহারের শর্তাবলি', icon: FileText, to: '/about#copyright' },
  ];

  return (
    <div className="mx-auto max-w-[780px] px-4 py-4 sm:px-6 sm:py-6">
      <h1 className="text-[22px] font-bold tracking-[-0.01em] text-[#101828] sm:text-[26px] dark:text-white">
        প্রোফাইল
      </h1>

      {/* A. Profile Header */}
      <section className="mt-4 rounded-[18px] bg-[#112440] p-4 text-white shadow-[0_4px_16px_rgba(17,36,64,0.12)] sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex min-w-0 items-center gap-3.5">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[14px] bg-white/12 text-white">
              <CircleUserRound className="h-8 w-8" strokeWidth={1.75} />
            </div>
            <div className="min-w-0">
              <h2 className="truncate text-[18px] font-semibold leading-[1.35] sm:text-[20px]">
                {user ? user.name : 'গেস্ট পাঠক'}
              </h2>
              <p className="mt-0.5 truncate text-[13px] text-white/75">
                {user ? user.email : 'স্থানীয়ভাবে আপনার লাইব্রেরি ও অগ্রগতি সংরক্ষিত হচ্ছে'}
              </p>
            </div>
          </div>

          {!user ? (
            <Link
              to="/auth"
              className="inline-flex min-h-[40px] shrink-0 items-center justify-center gap-2 rounded-lg bg-white px-4 py-2 text-[13px] font-semibold text-[#102447] transition-colors hover:bg-[#F1F5F9] active:scale-[0.98]"
            >
              <UserPlus className="h-4 w-4" />
              <span>লগইন / অ্যাকাউন্ট</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setNameInput(user.name);
                setEditing((prev) => !prev);
              }}
              className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white/12 px-3.5 py-2 text-[13px] font-medium text-white transition-colors hover:bg-white/20"
            >
              <Pencil className="h-3.5 w-3.5" />
              <span>{editing ? 'বাতিল' : 'প্রোফাইল সম্পাদনা'}</span>
            </button>
          )}
        </div>

        {user && editing && (
          <form
            onSubmit={handleSaveName}
            className="mt-4 flex flex-col gap-2 border-t border-white/15 pt-4 sm:flex-row"
          >
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              placeholder="আপনার নাম লিখুন"
              aria-label="আপনার নাম"
              className="min-h-[40px] flex-1 rounded-lg bg-white/12 px-3 text-sm text-white placeholder:text-white/60 focus:outline-none focus:ring-2 focus:ring-[#C4A46B]/60"
            />
            <button
              type="submit"
              disabled={saving || !nameInput.trim()}
              className="min-h-[40px] shrink-0 rounded-lg bg-white px-4 text-[13px] font-semibold text-[#102447] disabled:opacity-60"
            >
              {saving ? 'সংরক্ষণ...' : 'সংরক্ষণ'}
            </button>
          </form>
        )}
      </section>

      {/* B. Real-Time Reading & Activity Overview */}
      <section aria-label="পড়ার সারসংক্ষেপ" className="mt-5">
        <div className="mb-2.5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 className="text-[14px] font-semibold text-[#0B192C] dark:text-white">
            পড়ার সারসংক্ষেপ
          </h2>
          {stats.totalReadingTimeLabel && (
            <span className="text-xs font-medium text-[#64748B] tabular-nums dark:text-[#94A3B8]">
              মোট সময়: {stats.totalReadingTimeLabel}
            </span>
          )}
        </div>

        {/* Reading Progress Summary Card */}
        <div className="mb-card mb-3 rounded-xl p-3.5 sm:p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="inline-flex items-center gap-2 text-[13px] font-semibold text-[#0B192C] dark:text-white">
              <TrendingUp className="h-4 w-4 text-[#102447] dark:text-[#C4A46B]" />
              <span>পড়ার অগ্রগতি</span>
            </span>
            <span className="text-[15px] font-bold text-[#102447] tabular-nums dark:text-[#C4A46B]">
              {toBengaliNumber(stats.avgProgress)}%
            </span>
          </div>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#24395A]">
            <div
              className="h-full rounded-full bg-[#102447] transition-all duration-300 dark:bg-[#C4A46B]"
              style={{ width: `${stats.avgProgress}%` }}
            />
          </div>
          <p className="mt-1.5 text-[11.5px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
            {stats.totalBooksRead > 0
              ? `${toBengaliNumber(stats.totalBooksRead)}টি বইয়ে মোট ${toBengaliNumber(stats.totalPagesRead)} পৃষ্ঠা পড়া হয়েছে`
              : 'যেকোনো বই পড়া শুরু করলে এখানে রিয়েল-টাইম অগ্রগতি দেখাবে'}
          </p>
        </div>

        {/* 6 Core Real-Time Stat Tiles */}
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3">
          {overviewStats.map((stat) => {
            const Icon = stat.icon;
            const inner = (
              <>
                <div className="flex items-center justify-between gap-2">
                  <span className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                    {stat.label}
                  </span>
                  <Icon className="h-4 w-4 shrink-0 text-[#102447]/70 dark:text-[#C4A46B]" />
                </div>
                <p className="mt-1.5 text-[20px] font-semibold leading-[1.25] text-[#0B192C] tabular-nums sm:text-[22px] dark:text-white">
                  {stat.value}
                </p>
              </>
            );

            if (!stat.to) {
              return (
                <div key={stat.label} className="mb-card flex flex-col rounded-xl p-3 sm:p-3.5">
                  {inner}
                </div>
              );
            }

            return (
              <Link
                key={stat.label}
                to={stat.to}
                className="mb-card flex flex-col rounded-xl p-3 sm:p-3.5"
              >
                {inner}
              </Link>
            );
          })}
        </div>
      </section>

      {/* C. Account & Library */}
      <section aria-label="অ্যাকাউন্ট ও লাইব্রেরি" className="mt-5">
        <h2 className="mb-2.5 text-[14px] font-semibold text-[#0B192C] dark:text-white">
          অ্যাকাউন্ট ও লাইব্রেরি
        </h2>
        <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:divide-[#24395A] dark:border-[#24395A] dark:bg-[#13223A]">
          {accountLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                className="flex min-h-[50px] items-center justify-between gap-3 px-4 transition-colors hover:bg-[#F7F8FA] dark:hover:bg-white/5"
              >
                <span className="inline-flex min-w-0 items-center gap-3 text-[14px] font-medium text-[#0B192C] dark:text-white">
                  <Icon className="h-[18px] w-[18px] shrink-0 text-[#102447] dark:text-[#C4A46B]" />
                  <span className="truncate">{item.label}</span>
                </span>
                <span className="inline-flex shrink-0 items-center gap-1.5 text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                  {item.meta && <span>{item.meta}</span>}
                  <ChevronRight className="h-4 w-4 text-[#94A3B8]" />
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {/* D. Settings (Real working settings only) */}
      <section aria-label="সেটিংস" className="mt-5">
        <h2 className="mb-2.5 text-[14px] font-semibold text-[#0B192C] dark:text-white">
          সেটিংস
        </h2>
        <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:divide-[#24395A] dark:border-[#24395A] dark:bg-[#13223A]">
          <button
            type="button"
            onClick={toggleTheme}
            className="flex min-h-[50px] w-full items-center justify-between gap-3 px-4 text-left transition-colors hover:bg-[#F7F8FA] dark:hover:bg-white/5"
          >
            <span className="inline-flex items-center gap-3 text-[14px] font-medium text-[#0B192C] dark:text-white">
              {theme === 'dark' ? (
                <Sun className="h-[18px] w-[18px] shrink-0 text-[#C4A46B]" />
              ) : (
                <Moon className="h-[18px] w-[18px] shrink-0 text-[#102447]" />
              )}
              <span>থিম পরিবর্তন</span>
            </span>
            <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              {theme === 'dark' ? 'ডার্ক মোড' : 'লাইট মোড'}
            </span>
          </button>

          <div className="flex min-h-[50px] items-center justify-between gap-3 px-4">
            <span className="inline-flex items-center gap-3 text-[14px] font-medium text-[#0B192C] dark:text-white">
              <Globe className="h-[18px] w-[18px] shrink-0 text-[#102447] dark:text-[#C4A46B]" />
              <span>ভাষা</span>
            </span>
            <span className="truncate text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
              বাংলা · {settings.siteName}
            </span>
          </div>

          <PWAInstallButton variant="row" />
        </div>
      </section>

      {/* E. Support & Policies */}
      <section aria-label="সহায়তা ও তথ্য" className="mt-5">
        <h2 className="mb-2.5 text-[14px] font-semibold text-[#0B192C] dark:text-white">
          সহায়তা ও তথ্য
        </h2>
        <div className="divide-y divide-[#E2E8F0] overflow-hidden rounded-xl border border-[#E2E8F0] bg-white dark:divide-[#24395A] dark:border-[#24395A] dark:bg-[#13223A]">
          {supportLinks.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.label}
                to={item.to}
                className="flex min-h-[50px] items-center justify-between gap-3 px-4 transition-colors hover:bg-[#F7F8FA] dark:hover:bg-white/5"
              >
                <span className="inline-flex min-w-0 items-center gap-3 text-[14px] font-medium text-[#0B192C] dark:text-white">
                  <Icon className="h-[18px] w-[18px] shrink-0 text-[#102447] dark:text-[#C4A46B]" />
                  <span className="truncate">{item.label}</span>
                </span>
                <ChevronRight className="h-4 w-4 shrink-0 text-[#94A3B8]" />
              </Link>
            );
          })}
        </div>
      </section>

      {user && (
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-5 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-[12px] border border-[#DC2626]/30 bg-white px-5 py-2.5 text-sm font-semibold text-[#DC2626] transition-all duration-150 hover:bg-[#DC2626]/10 active:scale-[0.98] dark:bg-[#13223A] dark:hover:bg-[#DC2626]/15"
        >
          <LogOut className="h-4 w-4" strokeWidth={1.9} />
          <span>লগআউট করুন</span>
        </button>
      )}
    </div>
  );
}

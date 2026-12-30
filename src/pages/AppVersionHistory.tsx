import {
  ArrowLeft,
  Bug,
  Calendar,
  ChevronDown,
  ChevronUp,
  Clock,
  Info,
  Palette,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Wrench,
  type LucideIcon,
} from 'lucide-react';
import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { useSiteSettings } from '../hooks/useSiteSettings.tsx';
import { fetchAppReleases } from '../services/api.ts';
import type {
  AppReleaseRecord,
  LocalizedReleaseNote,
  ReleaseNotesCategories,
} from '../types/index.ts';

interface NoteSectionMeta {
  key: keyof ReleaseNotesCategories;
  labelBn: string;
  labelEn: string;
  icon: LucideIcon;
  iconColorClass: string;
  iconBgClass: string;
}

const NOTE_SECTIONS: NoteSectionMeta[] = [
  {
    key: 'features',
    labelBn: 'নতুন যুক্ত হওয়া ফিচার',
    labelEn: 'New Features',
    icon: Sparkles,
    iconColorClass: 'text-[#059669] dark:text-[#34D399]',
    iconBgClass: 'bg-[#E6FAF5] dark:bg-[#10B981]/20',
  },
  {
    key: 'improvements',
    labelBn: 'উন্নত করা ফিচার',
    labelEn: 'Improvements',
    icon: Wrench,
    iconColorClass: 'text-[#2563EB] dark:text-[#60A5FA]',
    iconBgClass: 'bg-[#EBF3FF] dark:bg-[#3B82F6]/20',
  },
  {
    key: 'bugFixes',
    labelBn: 'সমাধান করা সমস্যা',
    labelEn: 'Bug Fixes',
    icon: Bug,
    iconColorClass: 'text-[#DC2626] dark:text-[#F87171]',
    iconBgClass: 'bg-[#FDECEC] dark:bg-[#EF4444]/20',
  },
  {
    key: 'uiChanges',
    labelBn: 'ডিজাইন পরিবর্তন',
    labelEn: 'UI/UX Changes',
    icon: Palette,
    iconColorClass: 'text-[#6D28D9] dark:text-[#A78BFA]',
    iconBgClass: 'bg-[#F3EEFF] dark:bg-[#7C3AED]/20',
  },
  {
    key: 'securityUpdates',
    labelBn: 'নিরাপত্তা সংক্রান্ত আপডেট',
    labelEn: 'Security Updates',
    icon: ShieldCheck,
    iconColorClass: 'text-[#B45309] dark:text-[#FBBF24]',
    iconBgClass: 'bg-[#FEF5E7] dark:bg-[#F59E0B]/20',
  },
];

function getLocalizedNoteText(note: LocalizedReleaseNote, isEn: boolean): string {
  const primary = isEn ? note.en : note.bn;
  const fallback = isEn ? note.bn : note.en;
  return (primary || fallback || '').trim();
}

function formatServerDate(iso: string, isEn: boolean): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  return new Intl.DateTimeFormat(isEn ? 'en-US' : 'bn-BD', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

function formatServerTime(iso: string, isEn: boolean): string {
  const d = new Date(iso);
  if (!Number.isFinite(d.getTime())) return '';
  return new Intl.DateTimeFormat(isEn ? 'en-US' : 'bn-BD', {
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  }).format(d);
}

function compareSemver(a: string, b: string): number {
  const cleanA = a.replace(/^v/i, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  const cleanB = b.replace(/^v/i, '').split('-')[0].split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(cleanA.length, cleanB.length, 3);
  for (let i = 0; i < len; i += 1) {
    const va = cleanA[i] ?? 0;
    const vb = cleanB[i] ?? 0;
    if (va !== vb) return va - vb;
  }
  return 0;
}

function ReleaseNotesView({
  notes,
  isEn,
}: {
  notes: ReleaseNotesCategories;
  isEn: boolean;
}) {
  const populated = NOTE_SECTIONS.map((meta) => {
    const items = (notes[meta.key] ?? [])
      .map((item) => getLocalizedNoteText(item, isEn))
      .filter(Boolean);
    return { meta, items };
  }).filter((section) => section.items.length > 0);

  if (populated.length === 0) {
    return (
      <p className="text-[13px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
        {isEn
          ? 'No release notes were attached to this version.'
          : 'এই ভার্সনের জন্য কোনো বিস্তারিত আপডেট বিবরণ যুক্ত করা হয়নি।'}
      </p>
    );
  }

  return (
    <div className="space-y-3.5">
      {populated.map(({ meta, items }) => {
        const Icon = meta.icon;
        return (
          <div key={meta.key}>
            <div className="flex items-center gap-2">
              <span
                className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-[8px] ${meta.iconBgClass}`}
              >
                <Icon className={`h-4 w-4 ${meta.iconColorClass}`} strokeWidth={2} />
              </span>
              <h4 className="text-[13.5px] font-semibold text-[#0F172A] dark:text-white">
                {isEn ? meta.labelEn : meta.labelBn}
              </h4>
            </div>
            <ul className="mt-2 space-y-1.5 pl-9">
              {items.map((text, idx) => (
                <li
                  key={`${meta.key}-${idx}`}
                  className="list-disc text-[13px] leading-[1.55] text-[#334155] marker:text-[#94A3B8] dark:text-[#CBD5E1]"
                >
                  {text}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
    </div>
  );
}

export function AppVersionHistory() {
  const navigate = useNavigate();
  const { language } = useAppState();
  const { settings } = useSiteSettings();
  const isEn = language === 'en';

  const currentVersion = (
    typeof __APP_VERSION__ === 'string' && __APP_VERSION__.trim() ? __APP_VERSION__.trim() : '0.0.0'
  ).replace(/^v/i, '');

  const [releases, setReleases] = useState<AppReleaseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [expandedId, setExpandedId] = useState<string | null>(null);

  const loadReleases = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAppReleases();
      setReleases(list);
    } catch {
      setError(
        isEn
          ? 'Could not load release history from the server. Please try again later.'
          : 'সার্ভার থেকে আপডেট হিস্ট্রি লোড করা যায়নি। অনুগ্রহ করে পরে আবার চেষ্টা করুন।'
      );
    } finally {
      setLoading(false);
    }
  }, [isEn]);

  useEffect(() => {
    void loadReleases();
  }, [loadReleases]);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/profile');
    }
  };

  const latestRelease = releases[0] ?? null;
  const previousReleases = releases.slice(1);
  const hasNewerPublished =
    Boolean(latestRelease) && compareSemver(latestRelease!.version, currentVersion) > 0;

  return (
    <div className="mx-auto max-w-[760px] px-3 pt-3 pb-10 sm:px-5 sm:pt-5">
      {/* Header with Back Button */}
      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={handleBack}
          aria-label={isEn ? 'Go back' : 'ফিরে যান'}
          className="inline-flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full border border-[#E2E8F0] bg-white text-[#0F172A] transition-colors hover:bg-[#F1F5F9] active:scale-[0.96] dark:border-[#24395A] dark:bg-[#13223A] dark:text-white dark:hover:bg-[#1C3152]"
        >
          <ArrowLeft className="h-[18px] w-[18px]" strokeWidth={2.1} />
        </button>
        <h1 className="truncate text-[17px] font-bold leading-tight text-[#0F172A] sm:text-[20px] dark:text-white">
          {isEn ? 'App Version & Update History' : 'অ্যাপ ভার্সন ও আপডেট হিস্ট্রি'}
        </h1>
      </div>

      {/* App Identity & Version Summary Card */}
      <section className="mt-3 rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_4px_rgba(15,23,42,0.03)] sm:p-5 dark:border-[#24395A] dark:bg-[#13223A]">
        <div className="flex flex-col items-center text-center sm:flex-row sm:items-center sm:justify-between sm:text-left">
          <div className="flex flex-col items-center gap-1.5 sm:flex-row sm:gap-3">
            <BrandLogo
              compact
              variant="light-bg"
              siteName={settings.siteName}
              logoUrl={settings.siteLogoUrl}
            />
          </div>
          <p className="mt-2 text-[12.5px] font-medium text-[#64748B] sm:mt-0 dark:text-[#94A3B8]">
            {settings.siteName || 'MOBILE BOI'}
          </p>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-2.5">
          <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-[#24395A] dark:bg-[#0F1E36]">
            <p className="text-[11.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              {isEn ? 'Current Version' : 'বর্তমানে ব্যবহৃত ভার্সন'}
            </p>
            <p className="mt-1 text-[17px] font-bold tabular-nums text-[#0F172A] dark:text-white">
              <span className="mb-text-shimmer-gold">v{currentVersion}</span>
            </p>
          </div>

          <div className="rounded-[12px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 dark:border-[#24395A] dark:bg-[#0F1E36]">
            <p className="text-[11.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              {isEn ? 'Latest Published' : 'সর্বশেষ প্রকাশিত ভার্সন'}
            </p>
            <p className="mt-1 text-[17px] font-bold tabular-nums text-[#0F172A] dark:text-white">
              {loading ? (
                <span className="text-[13px] font-medium text-[#94A3B8]">
                  {isEn ? 'Loading...' : 'লোড হচ্ছে...'}
                </span>
              ) : latestRelease ? (
                `v${latestRelease.version}`
              ) : (
                <span className="text-[13px] font-medium text-[#94A3B8]">
                  {isEn ? 'Unavailable' : 'তথ্য নেই'}
                </span>
              )}
            </p>
          </div>
        </div>

        {latestRelease && (
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1.5 border-t border-[#EEF2F6] pt-3 text-[12.5px] text-[#475569] dark:border-[#223552] dark:text-[#CBD5E1]">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-3.5 w-3.5 shrink-0 text-[#64748B] dark:text-[#94A3B8]" />
              <span>
                {isEn ? 'Updated: ' : 'সর্বশেষ আপডেটের তারিখ: '}
                <strong className="font-semibold text-[#0F172A] dark:text-white">
                  {formatServerDate(latestRelease.releasedAt, isEn)}
                </strong>
              </span>
            </span>
            <span className="inline-flex items-center gap-1.5">
              <Clock className="h-3.5 w-3.5 shrink-0 text-[#64748B] dark:text-[#94A3B8]" />
              <span>
                {isEn ? 'Time: ' : 'সময়: '}
                <strong className="font-semibold text-[#0F172A] dark:text-white">
                  {formatServerTime(latestRelease.releasedAt, isEn)}
                </strong>
              </span>
            </span>
          </div>
        )}

        {hasNewerPublished && (
          <div className="mt-3 flex items-start gap-2 rounded-[10px] border border-[#F59E0B]/35 bg-[#FFFBEB] px-3 py-2.5 text-[12.5px] leading-[1.45] text-[#92400E] dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/12 dark:text-[#FDE68A]">
            <Info className="mt-0.5 h-4 w-4 shrink-0" strokeWidth={2} />
            <span>
              {isEn
                ? `A newer version (v${latestRelease!.version}) is published on the server while this device is running cached version v${currentVersion}. Go to Profile → App Update to check and apply the latest version.`
                : `সার্ভারে নতুন ভার্সন (v${latestRelease!.version}) প্রকাশিত হয়েছে, কিন্তু এই ডিভাইসে এখনো ক্যাশড ভার্সন v${currentVersion} চলছে। আপডেট করতে প্রোফাইল → অ্যাপ আপডেট থেকে চেক করুন।`}
            </span>
          </div>
        )}
      </section>

      {/* Loading State */}
      {loading && (
        <div className="mt-4 space-y-3" aria-busy="true">
          <div className="mb-skeleton h-28 rounded-[16px]" />
          <div className="mb-skeleton h-20 rounded-[16px]" />
        </div>
      )}

      {/* Error State */}
      {!loading && error && (
        <section className="mt-4 rounded-[16px] border border-[#FECACA] bg-white p-5 text-center dark:border-[#EF4444]/30 dark:bg-[#13223A]">
          <p className="text-[13.5px] font-medium text-[#DC2626] dark:text-[#F87171]">{error}</p>
          <button
            type="button"
            onClick={() => void loadReleases()}
            className="mt-3 inline-flex min-h-[38px] cursor-pointer items-center gap-1.5 rounded-[10px] bg-[#0E2440] px-4 text-[13px] font-semibold text-white transition-colors hover:bg-[#1B385C] dark:bg-[#2563EB]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>{isEn ? 'Retry' : 'আবার চেষ্টা করুন'}</span>
          </button>
        </section>
      )}

      {/* Honest Empty State — never fabricate fake release notes or dates */}
      {!loading && !error && releases.length === 0 && (
        <section className="mt-4 rounded-[16px] border border-[#E2E8F0] bg-white p-6 text-center shadow-[0_1px_4px_rgba(15,23,42,0.03)] dark:border-[#24395A] dark:bg-[#13223A]">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B] dark:bg-white/10 dark:text-[#94A3B8]">
            <Info className="h-6 w-6" strokeWidth={1.9} />
          </span>
          <h2 className="mt-3 text-[15px] font-bold text-[#0F172A] dark:text-white">
            {isEn ? 'No Release History Published Yet' : 'এখনো কোনো আপডেট হিস্ট্রি প্রকাশিত হয়নি'}
          </h2>
          <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
            {isEn
              ? 'Release notes and server deployment timestamps will appear here once published from the Admin Panel.'
              : 'অ্যাডমিন প্যানেল থেকে নতুন ভার্সন ও রিলিজ নোট প্রকাশিত হলে সার্ভারের প্রকৃত তারিখ ও সময়সহ এখানে প্রদর্শিত হবে।'}
          </p>
        </section>
      )}

      {/* Latest Release Details */}
      {!loading && !error && latestRelease && (
        <section className="mt-4">
          <h2 className="mb-2 text-[14.5px] font-bold text-[#0F172A] sm:text-[15.5px] dark:text-white">
            {isEn
              ? `What's in v${latestRelease.version}`
              : `সর্বশেষ আপডেট (v${latestRelease.version})`}
          </h2>
          <div className="rounded-[16px] border border-[#E2E8F0] bg-white p-4 shadow-[0_1px_4px_rgba(15,23,42,0.03)] sm:p-5 dark:border-[#24395A] dark:bg-[#13223A]">
            <ReleaseNotesView notes={latestRelease.notes} isEn={isEn} />
          </div>
        </section>
      )}

      {/* Previous Versions History */}
      {!loading && !error && previousReleases.length > 0 && (
        <section className="mt-5">
          <h2 className="mb-2 text-[14.5px] font-bold text-[#0F172A] sm:text-[15.5px] dark:text-white">
            {isEn ? 'Previous Versions' : 'পুরোনো ভার্সনগুলোর আপডেট হিস্ট্রি'}
          </h2>
          <div className="space-y-2.5">
            {previousReleases.map((rel) => {
              const isOpen = expandedId === rel.id;
              return (
                <div
                  key={rel.id}
                  className="overflow-hidden rounded-[14px] border border-[#E2E8F0] bg-white shadow-[0_1px_4px_rgba(15,23,42,0.02)] dark:border-[#24395A] dark:bg-[#13223A]"
                >
                  <button
                    type="button"
                    onClick={() => setExpandedId(isOpen ? null : rel.id)}
                    aria-expanded={isOpen}
                    className="flex w-full cursor-pointer items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#F8FAFC] dark:hover:bg-white/[0.03]"
                  >
                    <div className="min-w-0">
                      <span className="block text-[14.5px] font-bold tabular-nums text-[#0F172A] dark:text-white">
                        v{rel.version}
                      </span>
                      <span className="mt-0.5 block text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                        {formatServerDate(rel.releasedAt, isEn)} ·{' '}
                        {formatServerTime(rel.releasedAt, isEn)}
                      </span>
                    </div>
                    {isOpen ? (
                      <ChevronUp className="h-4 w-4 shrink-0 text-[#64748B]" />
                    ) : (
                      <ChevronDown className="h-4 w-4 shrink-0 text-[#64748B]" />
                    )}
                  </button>
                  {isOpen && (
                    <div className="border-t border-[#EEF2F6] px-4 py-3.5 dark:border-[#223552]">
                      <ReleaseNotesView notes={rel.notes} isEn={isEn} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}

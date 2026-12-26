import {
  ArrowRight,
  BookOpen,
  BookPlus,
  CircleAlert,
  Clock,
  RefreshCw,
  TrendingUp,
  UsersRound,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookCard } from '../components/books/BookCard.tsx';
import { AdSlot } from '../components/common/AdSlot.tsx';
import { SearchBar, type SearchSuggestion } from '../components/common/SearchBar.tsx';
import { BannerCarousel } from '../components/home/BannerCarousel.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { fetchHomeData, subscribeHomeData } from '../services/api.ts';
import type { Book, HomeDataResponse } from '../types/index.ts';
import { toBengaliNumber } from '../utils/format.ts';
import { formatReadingDurationBn, getHonestProgressPercent } from '../utils/readingProgress.ts';

function hasValidCreatedAt(book: Book): boolean {
  if (!book.createdAt || typeof book.createdAt !== 'string') return false;
  const ts = new Date(book.createdAt).getTime();
  return Number.isFinite(ts) && ts > 0;
}

export function Home() {
  const navigate = useNavigate();
  const { readingHistory } = useAppState();
  const [searchQuery, setSearchQuery] = useState('');
  const [homeData, setHomeData] = useState<HomeDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [authorsOpen, setAuthorsOpen] = useState(false);

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchHomeData();
      setHomeData(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'হোম পেজের তথ্য লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubscribe = subscribeHomeData((data) => {
      setHomeData(data);
      setError('');
      setLoading(false);
    });
    return unsubscribe;
  }, []);

  useEffect(() => {
    if (homeData?.bannersError) {
      console.warn('Banner load issue:', homeData.bannersError);
    }
  }, [homeData?.bannersError]);

  const handleSearch = (query: string) => {
    const q = query.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  const uniqueBooks = useMemo<Book[]>(() => {
    if (!homeData) return [];
    const seen = new Set<string>();
    const list: Book[] = [];
    for (const book of [
      ...homeData.popularBooks,
      ...homeData.newBooks,
      ...homeData.featuredBooks,
    ]) {
      if (seen.has(book.slug)) continue;
      seen.add(book.slug);
      list.push(book);
    }
    return list;
  }, [homeData]);

  const searchSuggestions = useMemo<SearchSuggestion[]>(
    () =>
      uniqueBooks.map((book) => ({
        label: book.title,
        sublabel: book.author,
        query: book.title,
      })),
    [uniqueBooks]
  );

  // Real unique authors derived strictly from loaded database books
  const uniqueAuthors = useMemo(() => {
    const counts = new Map<string, number>();
    for (const book of uniqueBooks) {
      const author = (book.author ?? '').trim();
      if (!author) continue;
      counts.set(author, (counts.get(author) ?? 0) + 1);
    }
    return Array.from(counts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name, 'bn'));
  }, [uniqueBooks]);

  // Only include books that actually have valid creation timestamps from the DB
  const datedNewBooks = useMemo(() => {
    if (!homeData) return [];
    return homeData.newBooks
      .filter(hasValidCreatedAt)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }, [homeData]);

  const latestProgress = readingHistory[0];
  const progressPercent = latestProgress ? getHonestProgressPercent(latestProgress) : 0;
  const latestDurationLabel = latestProgress
    ? formatReadingDurationBn(latestProgress.activeDurationSeconds)
    : '';

  const sections = homeData?.sections ?? [
    { id: 'banners', label: 'স্লাইডিং ব্যানার', visible: true, orderIndex: 0 },
    { id: 'continueReading', label: 'পড়া চালিয়ে যান', visible: true, orderIndex: 1 },
    { id: 'popular', label: 'জনপ্রিয় বই', visible: true, orderIndex: 2 },
    { id: 'newBooks', label: 'নতুন সংযোজন', visible: true, orderIndex: 3 },
    { id: 'featured', label: 'নির্বাচিত বই', visible: true, orderIndex: 4 },
    { id: 'adSlot', label: 'বিজ্ঞাপন স্লট', visible: false, orderIndex: 5 },
  ];

  const totalLoadedBooks = uniqueBooks.length;
  const booksErrorMessage = error || homeData?.booksError || '';

  const renderQuickNav = () => {
    if (!homeData) return null;
    const items: Array<{
      key: string;
      label: string;
      icon: typeof BookOpen;
      to?: string;
      onClick?: () => void;
    }> = [];

    if (totalLoadedBooks > 0) {
      items.push({ key: 'all', label: 'সকল বই', icon: BookOpen, to: '/explore' });
    }
    if (uniqueAuthors.length > 0) {
      items.push({
        key: 'authors',
        label: 'লেখক',
        icon: UsersRound,
        onClick: () => setAuthorsOpen(true),
      });
    }
    if (homeData.popularBooks.length > 0) {
      items.push({
        key: 'popular',
        label: 'জনপ্রিয়',
        icon: TrendingUp,
        to: '/explore?sort=popular',
      });
    }
    if (datedNewBooks.length > 0) {
      items.push({
        key: 'new',
        label: 'নতুন বই',
        icon: BookPlus,
        to: '/explore?sort=latest',
      });
    }
    if (readingHistory.length > 0) {
      items.push({
        key: 'reading',
        label: 'পড়া চলছে',
        icon: Clock,
        to: '/library?tab=reading',
      });
    }

    if (items.length === 0) return null;

    return (
      <nav aria-label="দ্রুত নেভিগেশন" className="no-scrollbar -mx-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div className="flex gap-[10px]">
          {items.map((item) => {
            const Icon = item.icon;
            const inner = (
              <>
                <span className="flex h-[42px] w-[42px] items-center justify-center rounded-[12px] bg-[#112440]/[0.07] text-[#112440] transition-colors duration-200 group-hover:bg-[#112440]/[0.12] dark:bg-white/10 dark:text-[#F4C542]">
                  <Icon className="h-[22px] w-[22px]" strokeWidth={1.85} />
                </span>
                <span className="w-full truncate text-center text-[12px] font-semibold leading-[1.3] text-[#101828] dark:text-[#E2E8F0]">
                  {item.label}
                </span>
              </>
            );

            const cls =
              'mb-card group flex min-h-[78px] w-[78px] shrink-0 flex-col items-center justify-center gap-1.5 rounded-[16px] px-1.5 py-2.5 active:scale-[0.97] sm:w-[88px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#112440] dark:focus-visible:outline-[#F4C542]';

            if (item.onClick) {
              return (
                <button key={item.key} type="button" onClick={item.onClick} className={cls}>
                  {inner}
                </button>
              );
            }

            return (
              <Link key={item.key} to={item.to!} className={cls}>
                {inner}
              </Link>
            );
          })}
        </div>
      </nav>
    );
  };

  const renderSection = (id: string) => {
    switch (id) {
      case 'banners':
        return (
          <div key="banners" className="space-y-4">
            {homeData && homeData.banners.length > 0 && (
              <BannerCarousel banners={homeData.banners} />
            )}
            {homeData && <AdSlot ads={homeData.ads} placement="homeBelowBanner" />}
            {renderQuickNav()}
          </div>
        );

      case 'continueReading':
        if (!latestProgress) return null;
        return (
          <section key="continueReading" aria-label="পড়া চালিয়ে যান">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="mb-section-title">পড়া চালিয়ে যান</h2>
              <Link
                to="/library?tab=reading"
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-[13px] font-semibold whitespace-nowrap text-[#233C5E] transition-colors hover:text-[#112440] dark:text-[#F4C542]"
              >
                <span>সব দেখুন</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
              </Link>
            </div>

            <div className="mb-card flex items-center gap-3.5 rounded-[18px] p-3.5 sm:gap-4 sm:p-4">
              <Link
                to={`/read/${encodeURIComponent(latestProgress.slug)}`}
                className="aspect-[2/3] w-[62px] shrink-0 overflow-hidden rounded-[10px] border border-[#E2E8F0]/70 bg-[#F5F7FA] sm:w-[70px] dark:border-[#24395A] dark:bg-[#0F1D32]"
              >
                <img
                  src={latestProgress.coverUrl}
                  alt={latestProgress.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain object-center"
                />
              </Link>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[16px] font-bold leading-[1.4] text-[#101828] sm:text-[17.5px] dark:text-white">
                  {latestProgress.title}
                </h3>
                <p className="mt-0.5 truncate text-[13px] leading-[1.45] text-[#64748B] dark:text-[#94A3B8]">
                  {latestProgress.author}
                </p>

                <div
                  className="mt-2.5 h-[6px] overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#24395A]"
                  role="progressbar"
                  aria-valuenow={progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label="পড়ার অগ্রগতি"
                >
                  <div
                    className="h-full rounded-full bg-[#112440] transition-all duration-300 ease-in-out dark:bg-[#F4C542]"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[12px] leading-[1.4] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                  <span className="whitespace-nowrap font-semibold text-[#112440] dark:text-[#F4C542]">
                    {toBengaliNumber(progressPercent)}% পড়া হয়েছে
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">
                    পৃষ্ঠা {toBengaliNumber(latestProgress.currentPage)}/{toBengaliNumber(latestProgress.totalPages)}
                  </span>
                  {latestDurationLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">{latestDurationLabel}</span>
                    </>
                  )}
                </p>
              </div>

              <Link
                to={`/read/${encodeURIComponent(latestProgress.slug)}`}
                aria-label="পড়া চালিয়ে যান"
                title="পড়া চালিয়ে যান"
                className="inline-flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[12px] bg-[#112440] text-white shadow-[0_2px_8px_rgba(17,36,64,0.18)] transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97] sm:h-[48px] sm:w-[48px]"
              >
                <BookOpen className="h-[22px] w-[22px]" strokeWidth={1.9} />
              </Link>
            </div>
          </section>
        );

      case 'popular':
        if (!homeData || homeData.popularBooks.length === 0) return null;
        return (
          <section key="popular" aria-label="জনপ্রিয় বই">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="mb-section-title">জনপ্রিয় বই</h2>
              <Link
                to="/explore?sort=popular"
                className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-[13px] font-semibold whitespace-nowrap text-[#233C5E] transition-colors hover:text-[#112440] dark:text-[#F4C542]"
              >
                <span>সব দেখুন</span>
                <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
              </Link>
            </div>

            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-1 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0 lg:grid-cols-5">
              {homeData.popularBooks.slice(0, 6).map((book) => (
                <div key={book.id} className="md:hidden">
                  <BookCard book={book} variant="carousel" />
                </div>
              ))}
              {homeData.popularBooks.slice(0, 5).map((book) => (
                <div key={`desk-${book.id}`} className="hidden md:block">
                  <BookCard book={book} variant="grid" />
                </div>
              ))}
            </div>
          </section>
        );

      case 'newBooks':
        if (!homeData || datedNewBooks.length === 0) return null;
        return (
          <section key="newBooks" aria-label="নতুন যোগ হওয়া বই" className="space-y-4">
            <AdSlot ads={homeData.ads} placement="homeMidFeed" itemIndex={1} />
            <div>
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2 className="mb-section-title">নতুন যোগ হওয়া বই</h2>
                <Link
                  to="/explore?sort=latest"
                  className="inline-flex min-h-[36px] shrink-0 items-center gap-1 text-[13px] font-semibold whitespace-nowrap text-[#233C5E] transition-colors hover:text-[#112440] dark:text-[#F4C542]"
                >
                  <span>সব দেখুন</span>
                  <ArrowRight className="h-4 w-4" strokeWidth={1.9} />
                </Link>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                {datedNewBooks.slice(0, 6).map((book) => (
                  <BookCard key={book.id} book={book} variant="grid" />
                ))}
              </div>
            </div>
          </section>
        );

      case 'featured':
        if (!homeData || homeData.featuredBooks.length === 0) return null;
        return (
          <section key="featured" aria-label="নির্বাচিত বই">
            <h2 className="mb-section-title mb-3">নির্বাচিত বই</h2>
            <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
              {homeData.featuredBooks.map((book) => (
                <BookCard key={book.id} book={book} variant="horizontal" />
              ))}
            </div>
          </section>
        );

      case 'adSlot': {
        const newBooksVisible =
          Boolean(homeData && datedNewBooks.length > 0) &&
          sections.some((s) => s.id === 'newBooks' && s.visible);
        if (newBooksVisible) return null;
        return homeData ? (
          <AdSlot key="adSlot" ads={homeData.ads} placement="homeMidFeed" itemIndex={1} />
        ) : null;
      }

      default:
        return null;
    }
  };

  return (
    <div>
      {/* Compact Navy Search Strip */}
      <div className="bg-[#112440] px-4 pt-1 pb-4 sm:px-6 sm:pb-5">
        <div className="mx-auto max-w-[1280px]">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onSubmit={handleSearch}
            onFilterClick={() => navigate('/explore')}
            filterAriaLabel="ফিল্টার ও সব বই"
            placeholder="বই, লেখক বা বিষয় খুঁজুন..."
            ariaLabel="বই অনুসন্ধান"
            surface="navy"
            showSubmitButton
            suggestions={searchSuggestions}
            className="max-w-xl"
          />
        </div>
      </div>

      {/* Main Content Container */}
      <div className="bg-[#F5F7FA] pt-4 pb-6 sm:pt-5 sm:pb-8 dark:bg-[#0B1526]">
        <div className="mx-auto max-w-[1280px] space-y-6 px-4 sm:space-y-7 sm:px-6">
          {loading ? (
            <div className="space-y-6" aria-busy="true" aria-label="তথ্য লোড হচ্ছে">
              {/* Banner Skeleton */}
              <div className="mb-skeleton aspect-[2.35/1] max-h-[164px] w-full rounded-[18px] sm:aspect-auto sm:h-[240px] sm:max-h-none md:h-[270px] lg:h-[300px]" />

              {/* Quick Nav Skeleton */}
              <div className="flex gap-[10px] overflow-hidden">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="mb-skeleton h-[78px] w-[78px] shrink-0 rounded-[16px] sm:w-[88px]" />
                ))}
              </div>

              {/* Continue Reading Skeleton */}
              <div className="mb-skeleton h-[108px] w-full rounded-[18px]" />

              {/* Book Shelf Skeleton */}
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className={`rounded-[14px] border border-[#E2E8F0] bg-white p-2.5 dark:border-[#24395A] dark:bg-[#13223A] ${
                      i > 2 ? 'hidden sm:block' : ''
                    } ${i > 3 ? 'sm:hidden lg:block' : ''}`}
                  >
                    <div className="mb-skeleton aspect-[2/3] w-full rounded-[10px]" />
                    <div className="mb-skeleton mt-2.5 h-4 w-4/5 rounded" />
                    <div className="mb-skeleton mt-1.5 h-3 w-1/2 rounded" />
                  </div>
                ))}
              </div>
            </div>
          ) : (
            <>
              {/* Render all available homepage sections */}
              {sections.filter((s) => s.visible).map((s) => renderSection(s.id))}

              {/* Inline Bengali Error Banner */}
              {booksErrorMessage && (
                <section
                  role="alert"
                  className="flex flex-col items-start justify-between gap-4 rounded-[16px] border border-[#DC2626]/25 bg-white p-5 shadow-[0_2px_8px_rgba(17,36,64,0.04)] sm:flex-row sm:items-center dark:border-[#DC2626]/35 dark:bg-[#13223A]"
                >
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[12px] bg-[#DC2626]/10 text-[#DC2626]">
                      <CircleAlert className="h-[22px] w-[22px]" strokeWidth={1.9} />
                    </div>
                    <div>
                      <h2 className="text-[15px] font-bold text-[#101828] sm:text-base dark:text-white">
                        বইয়ের তালিকা লোড করা যায়নি
                      </h2>
                      <p className="mt-0.5 text-[13px] leading-relaxed text-[#64748B] sm:text-sm dark:text-[#94A3B8]">
                        {booksErrorMessage}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => void load()}
                    className="inline-flex min-h-[44px] shrink-0 items-center gap-2 rounded-[12px] bg-[#112440] px-4 py-2 text-[13.5px] font-semibold text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97]"
                  >
                    <RefreshCw className="h-4 w-4" strokeWidth={1.9} />
                    <span>আবার চেষ্টা করুন</span>
                  </button>
                </section>
              )}

              {/* Friendly Empty State when DB connects cleanly with 0 published books */}
              {!booksErrorMessage && totalLoadedBooks === 0 && (
                <section className="rounded-[18px] border border-[#E2E8F0] bg-white p-8 text-center shadow-[0_2px_8px_rgba(17,36,64,0.04)] dark:border-[#24395A] dark:bg-[#13223A]">
                  <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#112440]/[0.06] text-[#112440] dark:bg-white/10 dark:text-[#F4C542]">
                    <BookOpen className="h-7 w-7" strokeWidth={1.8} />
                  </div>
                  <h2 className="mt-3.5 text-[18px] font-bold text-[#101828] dark:text-white">
                    কোনো বই পাওয়া যায়নি।
                  </h2>
                  <p className="mx-auto mt-1 max-w-md text-[13.5px] text-[#64748B] dark:text-[#94A3B8]">
                    নতুন বই যুক্ত হলে সেগুলো এখানে স্বয়ংক্রিয়ভাবে দেখা যাবে।
                  </p>
                  <button
                    type="button"
                    onClick={() => void load()}
                    className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-[#112440] px-5 py-2 text-[13.5px] font-semibold text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97]"
                  >
                    <RefreshCw className="h-4 w-4" strokeWidth={1.9} />
                    <span>রিফ্রেশ করুন</span>
                  </button>
                </section>
              )}
            </>
          )}
        </div>
      </div>

      {/* Real Authors Bottom Sheet / Dialog (derived exclusively from loaded DB books) */}
      {authorsOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/45 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="লেখক তালিকা"
          onClick={() => setAuthorsOpen(false)}
        >
          <div
            className="animate-sheet-up max-h-[75vh] w-full max-w-md overflow-y-auto rounded-t-[20px] border border-[#E2E8F0] bg-white p-5 pb-7 text-[#101828] shadow-2xl sm:rounded-[18px] sm:pb-5 dark:border-[#24395A] dark:bg-[#13223A] dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-3 h-1.5 w-10 rounded-full bg-[#CBD5E1] sm:hidden dark:bg-[#334E73]" />
            <div className="flex items-center justify-between border-b border-[#E2E8F0] pb-3 dark:border-[#24395A]">
              <h2 className="flex items-center gap-2 text-[17px] font-bold">
                <UsersRound className="h-[19px] w-[19px] text-[#112440] dark:text-[#F4C542]" strokeWidth={1.9} />
                <span>লেখক তালিকা</span>
              </h2>
              <button
                type="button"
                onClick={() => setAuthorsOpen(false)}
                aria-label="বন্ধ করুন"
                className="inline-flex h-[40px] w-[40px] items-center justify-center rounded-[12px] text-[#64748B] transition-colors hover:bg-[#F5F7FA] hover:text-[#101828] active:scale-[0.97] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-5 w-5" strokeWidth={1.9} />
              </button>
            </div>
            <ul className="mt-3 divide-y divide-[#E2E8F0] dark:divide-[#24395A]">
              {uniqueAuthors.map((author) => (
                <li key={author.name}>
                  <Link
                    to={`/explore?q=${encodeURIComponent(author.name)}`}
                    onClick={() => setAuthorsOpen(false)}
                    className="flex min-h-[48px] items-center justify-between gap-3 px-1.5 py-2.5 text-[14px] font-medium text-[#101828] transition-colors hover:text-[#233C5E] dark:text-white dark:hover:text-[#F4C542]"
                  >
                    <span className="truncate">{author.name}</span>
                    <span className="shrink-0 text-[12px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                      {toBengaliNumber(author.count)}টি বই
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

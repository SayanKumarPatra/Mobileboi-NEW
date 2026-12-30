import {
  ArrowRight,
  BookOpen,
  CircleAlert,
  LayoutGrid,
  RefreshCw,
  TrendingUp,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookCard } from '../components/books/BookCard.tsx';
import { ComingSoonBookCard } from '../components/books/ComingSoonBookCard.tsx';
import { AdSlot } from '../components/common/AdSlot.tsx';
import { SearchBar, type SearchSuggestion } from '../components/common/SearchBar.tsx';
import { BannerCarousel } from '../components/home/BannerCarousel.tsx';
import { TodaysBookBanner } from '../components/home/TodaysBookBanner.tsx';
import { AUDIOBOOK_ICON_SRC, AUDIOBOOKS_ROUTE } from '../utils/audiobooks.ts';
import { useAppState } from '../hooks/useAppState.tsx';
import {
  fetchHomeData,
  getCachedHomeData,
  getCachedPublishedBooks,
  subscribeHomeData,
  subscribePublishedBooks,
} from '../services/api.ts';
import type { Book, Category, HomeDataResponse } from '../types/index.ts';
import { bookBelongsToCategory } from '../utils/categories.ts';
import {
  getCategorySoftBg,
  normalizeCategoryColor,
  renderCategoryIcon,
} from '../utils/categoryIcons.tsx';
import { formatNumberByLang } from '../utils/format.ts';
import { formatReadingDuration, getHonestProgressPercent } from '../utils/readingProgress.ts';

function hasValidCreatedAt(book: Book): boolean {
  if (!book.createdAt || typeof book.createdAt !== 'string') return false;
  const ts = new Date(book.createdAt).getTime();
  return Number.isFinite(ts) && ts > 0;
}

function getBookPublishTimestamp(book: Book): number {
  const publishedTs = book.publishedAt ? new Date(book.publishedAt).getTime() : 0;
  if (Number.isFinite(publishedTs) && publishedTs > 0) return publishedTs;
  // Legacy fallback for books published before publishedAt existed; never use updatedAt
  const createdTs = book.createdAt ? new Date(book.createdAt).getTime() : 0;
  return Number.isFinite(createdTs) && createdTs > 0 ? createdTs : 0;
}

const HOME_SCROLL_STORAGE_KEY = 'mobileboi_home_scroll_y';

export function Home() {
  const navigate = useNavigate();
  const { readingHistory, language } = useAppState();
  const isEn = language === 'en';
  const [searchQuery, setSearchQuery] = useState('');
  const [homeData, setHomeData] = useState<HomeDataResponse | null>(() => getCachedHomeData());
  const [allPublishedBooks, setAllPublishedBooks] = useState<Book[]>(
    () => getCachedPublishedBooks() ?? []
  );
  const [loading, setLoading] = useState<boolean>(() => !getCachedHomeData());
  const [error, setError] = useState('');

  const load = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchHomeData();
      setHomeData(data);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Could not load home page data.'
            : 'হোম পেজের তথ্য লোড করা যায়নি।'
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const unsubHome = subscribeHomeData((data) => {
      setHomeData(data);
      setError('');
      setLoading(false);
    });
    const unsubBooks = subscribePublishedBooks((books) => {
      setAllPublishedBooks(books);
    });
    return () => {
      unsubHome();
      unsubBooks();
    };
  }, []);

  useEffect(() => {
    if (homeData?.bannersError) {
      console.warn('Banner load issue:', homeData.bannersError);
    }
  }, [homeData?.bannersError]);

  // Restore scroll position smoothly when returning via Back from any route, and save on leave
  useEffect(() => {
    if (loading) return;
    try {
      const savedY = sessionStorage.getItem(HOME_SCROLL_STORAGE_KEY);
      if (savedY !== null) {
        sessionStorage.removeItem(HOME_SCROLL_STORAGE_KEY);
        const y = Number(savedY);
        if (Number.isFinite(y) && y > 0) {
          window.requestAnimationFrame(() => {
            window.scrollTo({ top: y, behavior: 'auto' });
          });
        }
      }
    } catch {
      // ignore storage errors
    }
  }, [loading]);

  useEffect(() => {
    return () => {
      try {
        if (window.scrollY > 0) {
          sessionStorage.setItem(HOME_SCROLL_STORAGE_KEY, String(Math.round(window.scrollY)));
        }
      } catch {
        // ignore storage errors
      }
    };
  }, []);

  const navigateToCategories = () => {
    try {
      sessionStorage.setItem(HOME_SCROLL_STORAGE_KEY, String(Math.round(window.scrollY)));
    } catch {
      // ignore storage errors
    }
    navigate('/categories');
  };

  const navigateToAuthors = () => {
    try {
      sessionStorage.setItem(HOME_SCROLL_STORAGE_KEY, String(Math.round(window.scrollY)));
    } catch {
      // ignore storage errors
    }
    navigate('/authors');
  };

  const navigateToAudiobooks = () => {
    try {
      sessionStorage.setItem(HOME_SCROLL_STORAGE_KEY, String(Math.round(window.scrollY)));
    } catch {
      // ignore storage errors
    }
    navigate(AUDIOBOOKS_ROUTE);
  };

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

  // Automatically pick strictly the most recently published book (by server publishedAt, never updatedAt)
  const todaysBook = useMemo<Book | null>(() => {
    const merged = new Map<string, Book>();
    for (const book of [...allPublishedBooks, ...uniqueBooks]) {
      if (!book || book.published !== true) continue;
      if (!book.slug || !book.title || !book.coverUrl) continue;
      const existing = merged.get(book.slug);
      if (!existing || getBookPublishTimestamp(book) >= getBookPublishTimestamp(existing)) {
        merged.set(book.slug, book);
      }
    }
    let latest: Book | null = null;
    let latestTs = -1;
    let latestId = -1;
    for (const book of merged.values()) {
      const ts = getBookPublishTimestamp(book);
      const idNum = typeof book.id === 'number' && Number.isFinite(book.id) ? book.id : 0;
      if (ts > latestTs || (ts === latestTs && idNum > latestId)) {
        latest = book;
        latestTs = ts;
        latestId = idNum;
      }
    }
    return latest;
  }, [allPublishedBooks, uniqueBooks]);

  // Dynamic topic/category shelves sourced strictly from live active categories & published books
  const categoryTopicShelves = useMemo<Array<{ category: Category; books: Book[] }>>(() => {
    const allCategories = homeData?.categories ?? [];
    const activeCategories = allCategories.filter((cat) => cat.active);
    if (activeCategories.length === 0) return [];

    const sourceBooks = allPublishedBooks.length > 0 ? allPublishedBooks : uniqueBooks;
    if (sourceBooks.length === 0) return [];

    const sortedSource = [...sourceBooks].sort((a, b) => {
      const ta = hasValidCreatedAt(a) ? new Date(a.createdAt).getTime() : 0;
      const tb = hasValidCreatedAt(b) ? new Date(b.createdAt).getTime() : 0;
      return tb - ta;
    });

    const shelves: Array<{ category: Category; books: Book[] }> = [];
    for (const cat of activeCategories) {
      const seen = new Set<string>();
      const matching: Book[] = [];
      for (const book of sortedSource) {
        if (!bookBelongsToCategory(book, cat.id, allCategories)) continue;
        const key = String(book.slug || book.id);
        if (seen.has(key)) continue;
        seen.add(key);
        matching.push(book);
        if (matching.length >= 3) break;
      }
      if (matching.length > 0) {
        shelves.push({ category: cat, books: matching });
      }
    }
    return shelves;
  }, [homeData?.categories, allPublishedBooks, uniqueBooks]);

  const latestProgress = readingHistory[0];
  const progressPercent = latestProgress ? getHonestProgressPercent(latestProgress) : 0;
  const latestDurationLabel = latestProgress
    ? formatReadingDuration(latestProgress.activeDurationSeconds, language)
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
      iconSrc?: string;
      iconWebpSrc?: string;
      icon?: typeof BookOpen;
      iconClass?: string;
      to?: string;
      onClick?: () => void;
    }> = [];

    if (totalLoadedBooks > 0) {
      items.push({
        key: 'all',
        label: isEn ? 'All Books' : 'সকল বই',
        iconSrc: '/assets/aistudio/Glossy_Purple_Open_Book_Icon_feab591c.png',
        iconWebpSrc: '/assets/aistudio/icon-all-books.webp',
        to: '/explore',
      });
    }
    items.push({
      key: 'subjects',
      label: isEn ? 'Categories' : 'বিষয়ভিত্তিক',
      iconSrc: '/assets/aistudio/Glossy_Orange_Collection_Grid_Icon_aab33d8b.png',
      iconWebpSrc: '/assets/aistudio/icon-subjects.webp',
      onClick: navigateToCategories,
    });
    if (uniqueAuthors.length > 0) {
      items.push({
        key: 'authors',
        label: isEn ? 'Authors' : 'লেখক',
        iconSrc: '/assets/aistudio/Glossy_Blue_Author_Quill_Icon_23416037.png',
        iconWebpSrc: '/assets/aistudio/icon-authors.webp',
        onClick: navigateToAuthors,
      });
    }
    if (homeData.popularBooks.length > 0) {
      items.push({
        key: 'popular',
        label: isEn ? 'Popular' : 'জনপ্রিয়',
        iconSrc: '/assets/aistudio/Glossy_Pink_Flame_Button_b7910672.png',
        iconWebpSrc: '/assets/aistudio/icon-popular.webp',
        to: '/explore?sort=popular',
      });
    }
    items.push({
      key: 'audiobooks',
      label: isEn ? 'Audiobook' : 'অডিওবুক',
      iconSrc: AUDIOBOOK_ICON_SRC,
      onClick: navigateToAudiobooks,
    });

    const visibleItems = items.slice(0, 5);
    if (visibleItems.length === 0) return null;

    return (
      <nav aria-label={isEn ? 'Quick navigation' : 'দ্রুত নেভিগেশন'} className="px-0.5 py-1 sm:px-0 sm:py-1.5">
        <div className="grid grid-cols-5 items-start gap-0.5 min-[390px]:gap-1 sm:gap-4">
          {visibleItems.map((item) => {
            const FallbackIcon = item.icon;
            const inner = (
              <>
                {item.iconSrc ? (
                  <picture className="block shrink-0">
                    {item.iconWebpSrc && <source srcSet={item.iconWebpSrc} type="image/webp" />}
                    <img
                      src={item.iconSrc}
                      alt=""
                      aria-hidden="true"
                      width={256}
                      height={256}
                      fetchPriority="auto"
                      decoding="async"
                      draggable={false}
                      referrerPolicy="no-referrer"
                      className="h-[42px] w-[42px] shrink-0 object-contain select-none min-[360px]:h-[46px] min-[360px]:w-[46px] min-[390px]:h-[50px] min-[390px]:w-[50px] sm:h-[56px] sm:w-[56px]"
                    />
                  </picture>
                ) : FallbackIcon ? (
                  <span
                    className={`flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-full min-[360px]:h-[46px] min-[360px]:w-[46px] min-[390px]:h-[50px] min-[390px]:w-[50px] sm:h-[56px] sm:w-[56px] ${item.iconClass ?? ''}`}
                  >
                    <FallbackIcon className="h-6 w-6 sm:h-8 sm:w-8" strokeWidth={2} />
                  </span>
                ) : null}
                <span className="w-full text-center text-[10px] font-medium leading-[1.3] tracking-[-0.01em] whitespace-nowrap text-[#101828] min-[360px]:text-[10.5px] min-[390px]:text-[11.5px] sm:text-[13px] sm:font-semibold sm:tracking-normal dark:text-[#E2E8F0]">
                  {item.label}
                </span>
              </>
            );

            const cls =
              'flex min-h-[44px] w-full min-w-0 flex-col items-center justify-start gap-[5px] rounded-xl transition-transform duration-150 ease-out active:scale-[0.95] sm:gap-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#112440] dark:focus-visible:outline-[#F4C542]';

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
          <div key="banners" className="space-y-0.5 sm:space-y-1">
            {homeData && homeData.banners.length > 0 && (
              <BannerCarousel banners={homeData.banners} />
            )}
            {homeData && <AdSlot ads={homeData.ads} placement="homeBelowBanner" />}
            {renderQuickNav()}
            {todaysBook && <TodaysBookBanner book={todaysBook} isEn={isEn} />}
          </div>
        );

      case 'continueReading':
        if (!latestProgress) return null;
        return (
          <section key="continueReading" aria-label={isEn ? 'Continue Reading' : 'পড়া চালিয়ে যান'}>
            <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-3">
              <h2 className="mb-section-title !text-[15px] sm:!text-[1.25rem]">
                {isEn ? 'Continue Reading' : 'পড়া চালিয়ে যান'}
              </h2>
              <Link
                to="/library?tab=reading"
                className="inline-flex min-h-[28px] shrink-0 items-center gap-0.5 text-[11.5px] font-semibold whitespace-nowrap text-[#233C5E] transition-colors hover:text-[#112440] sm:min-h-[36px] sm:gap-1 sm:text-[13px] dark:text-[#F4C542]"
              >
                <span>{isEn ? 'View All' : 'সব দেখুন'}</span>
                <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.9} />
              </Link>
            </div>

            <div className="mb-card flex items-center gap-2.5 rounded-[14px] p-2.5 sm:gap-4 sm:rounded-[18px] sm:p-4">
              <Link
                to={`/read/${encodeURIComponent(latestProgress.slug)}`}
                className="aspect-[2/3] w-[46px] shrink-0 overflow-hidden rounded-[8px] border border-[#E2E8F0]/70 bg-[#F5F7FA] sm:w-[70px] sm:rounded-[10px] dark:border-[#24395A] dark:bg-[#0F1D32]"
              >
                <img
                  src={latestProgress.coverUrl}
                  alt={latestProgress.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain object-center"
                />
              </Link>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[13.5px] font-bold leading-[1.3] text-[#101828] sm:text-[17.5px] sm:leading-[1.4] dark:text-white">
                  {latestProgress.title}
                </h3>
                <p className="mt-0.5 truncate text-[11.5px] leading-[1.3] text-[#64748B] sm:text-[13px] sm:leading-[1.45] dark:text-[#94A3B8]">
                  {latestProgress.author}
                </p>

                <div
                  className="mt-1.5 h-[5px] overflow-hidden rounded-full bg-[#E2E8F0] sm:mt-2.5 sm:h-[6px] dark:bg-[#24395A]"
                  role="progressbar"
                  aria-valuenow={progressPercent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-label={isEn ? 'Reading progress' : 'পড়ার অগ্রগতি'}
                >
                  <div
                    className="h-full rounded-full bg-[#112440] transition-all duration-300 ease-in-out dark:bg-[#F4C542]"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="mt-1 flex flex-wrap items-center gap-x-1 text-[10.5px] leading-[1.3] text-[#64748B] tabular-nums sm:mt-2 sm:gap-x-1.5 sm:text-[12px] sm:leading-[1.4] dark:text-[#94A3B8]">
                  <span className="whitespace-nowrap font-semibold text-[#112440] dark:text-[#F4C542]">
                    {formatNumberByLang(progressPercent, language)}%{' '}
                    {isEn ? 'read' : 'পড়া হয়েছে'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">
                    {isEn ? 'Page' : 'পৃষ্ঠা'}{' '}
                    {formatNumberByLang(latestProgress.currentPage, language)}/
                    {formatNumberByLang(latestProgress.totalPages, language)}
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
                aria-label={isEn ? 'Continue Reading' : 'পড়া চালিয়ে যান'}
                title={isEn ? 'Continue Reading' : 'পড়া চালিয়ে যান'}
                className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-[10px] bg-[#112440] text-white shadow-[0_2px_6px_rgba(17,36,64,0.16)] transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97] sm:h-[48px] sm:w-[48px] sm:rounded-[12px]"
              >
                <BookOpen className="h-[18px] w-[18px] sm:h-[22px] sm:w-[22px]" strokeWidth={1.9} />
              </Link>
            </div>
          </section>
        );

      case 'popular':
        if (!homeData || homeData.popularBooks.length === 0) return null;
        return (
          <div key="popular" className="space-y-2.5 sm:space-y-4">
            <section aria-label={isEn ? 'Popular Books' : 'জনপ্রিয় বই'}>
              <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-3">
                <h2 className="mb-section-title !text-[15px] sm:!text-[1.25rem]">
                  {isEn ? 'Popular Books' : 'জনপ্রিয় বই'}
                </h2>
                <Link
                  to="/explore?sort=popular"
                  className="inline-flex min-h-[28px] shrink-0 items-center gap-0.5 text-[11.5px] font-semibold whitespace-nowrap text-[#233C5E] transition-colors hover:text-[#112440] sm:min-h-[36px] sm:gap-1 sm:text-[13px] dark:text-[#F4C542]"
                >
                  <span>{isEn ? 'View All' : 'সব দেখুন'}</span>
                  <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.9} />
                </Link>
              </div>

              <div className="no-scrollbar -mx-3 flex gap-2 overflow-x-auto px-3 pb-0.5 sm:gap-3 md:mx-0 md:grid md:grid-cols-4 md:gap-4 md:overflow-visible md:px-0 lg:grid-cols-5">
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

            {/* Subject-wise Books — Dynamic Active Categories from Database */}
            {(() => {
              const liveCategories: Category[] = (homeData?.categories ?? [])
                .filter((cat) => cat.active)
                .slice(0, 6);
              if (liveCategories.length === 0) return null;
              return (
                <section id="subject-categories" aria-label={isEn ? 'Categories' : 'বিষয়ভিত্তিক বই'} className="scroll-mt-16">
                  <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-[14px]">
                    <h2 className="mb-section-title !text-[15px] sm:!text-[1.25rem]">
                      {isEn ? 'Categories' : 'বিষয়ভিত্তিক বই'}
                    </h2>
                    <button
                      type="button"
                      onClick={navigateToCategories}
                      className="inline-flex min-h-[28px] shrink-0 items-center gap-0.5 text-[11.5px] font-semibold whitespace-nowrap text-[#233C5E] transition-colors hover:text-[#112440] sm:min-h-[36px] sm:gap-1 sm:text-[13px] dark:text-[#F4C542]"
                    >
                      <span>{isEn ? 'View All' : 'সব দেখুন'}</span>
                      <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.9} />
                    </button>
                  </div>

                  <div className="grid grid-cols-3 gap-1.5 sm:gap-2.5 lg:grid-cols-6">
                    {liveCategories.map((cat) => {
                      const safeColor = normalizeCategoryColor(cat.color);
                      return (
                        <Link
                          key={cat.id}
                          to={`/explore?category=${encodeURIComponent(cat.slug || cat.id)}`}
                          className="group flex min-h-[46px] min-w-0 flex-col items-center justify-center gap-1 rounded-[10px] border border-[#DCE3ED] bg-[#FFFFFF] px-1.5 py-1.5 text-center transition-all duration-150 ease-in-out hover:-translate-y-[1px] hover:shadow-[0_4px_12px_rgba(17,36,64,0.07)] active:scale-[0.97] min-[375px]:flex-row min-[375px]:justify-start min-[375px]:text-left sm:min-h-[60px] sm:gap-2.5 sm:rounded-[14px] sm:p-2.5 dark:border-[#24395A] dark:bg-[#13223A]"
                        >
                          <span
                            className="flex h-[26px] w-[26px] shrink-0 items-center justify-center overflow-hidden rounded-[8px] transition-transform duration-150 group-hover:scale-105 sm:h-[36px] sm:w-[36px] sm:rounded-[10px]"
                            style={{
                              backgroundColor: getCategorySoftBg(safeColor, 0.14),
                              color: safeColor,
                            }}
                          >
                            {cat.imageUrl ? (
                              <img
                                src={cat.imageUrl}
                                alt=""
                                loading="lazy"
                                decoding="async"
                                referrerPolicy="no-referrer"
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              renderCategoryIcon(cat.icon, 'h-[15px] w-[15px] sm:h-[22px] sm:w-[22px]')
                            )}
                          </span>
                          <span className="line-clamp-2 min-w-0 flex-1 text-[10.5px] font-semibold leading-[1.22] text-[#101828] sm:text-[13px] sm:leading-[1.3] dark:text-[#F1F5F9]">
                            {cat.name}
                          </span>
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })()}

            {/* Offline Reading standalone image banner slot — awaiting user-supplied image asset */}
          </div>
        );

      case 'newBooks': {
        const hasNewBooks = Boolean(homeData && datedNewBooks.length > 0);
        if (!hasNewBooks && categoryTopicShelves.length === 0) return null;
        return (
          <div key="newBooks" className="space-y-2.5 sm:space-y-5">
            {hasNewBooks && homeData && (
              <section aria-label={isEn ? 'Newly Added Books' : 'নতুন যোগ হওয়া বই'} className="space-y-1.5 sm:space-y-2.5">
                <AdSlot ads={homeData.ads} placement="homeMidFeed" itemIndex={1} />
                <div>
                  <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-3">
                    <h2 className="mb-section-title !text-[15px] sm:!text-[1.25rem]">
                      {isEn ? 'Newly Added Books' : 'নতুন যোগ হওয়া বই'}
                    </h2>
                    <Link
                      to="/explore?sort=latest"
                      className="inline-flex min-h-[28px] shrink-0 items-center gap-0.5 text-[11.5px] font-semibold whitespace-nowrap text-[#233C5E] transition-colors hover:text-[#112440] sm:min-h-[36px] sm:gap-1 sm:text-[13px] dark:text-[#F4C542]"
                    >
                      <span>{isEn ? 'View All' : 'সব দেখুন'}</span>
                      <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.9} />
                    </Link>
                  </div>

                  <div className="grid grid-cols-3 gap-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                    {datedNewBooks.slice(0, 6).map((book) => (
                      <BookCard key={book.id} book={book} variant="grid" />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Dynamic Topic/Category Shelves pulled straight from active DB categories (3 books each) */}
            {categoryTopicShelves.map(({ category, books }) => (
              <section key={`topic-${category.id}`} aria-label={category.name}>
                <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-3">
                  <h2 className="mb-section-title !text-[15px] sm:!text-[1.25rem]">{category.name}</h2>
                  <Link
                    to={`/explore?category=${encodeURIComponent(category.slug || category.id)}`}
                    className="inline-flex min-h-[28px] shrink-0 items-center gap-0.5 text-[11.5px] font-semibold whitespace-nowrap text-[#233C5E] transition-colors hover:text-[#112440] sm:min-h-[36px] sm:gap-1 sm:text-[13px] dark:text-[#F4C542]"
                  >
                    <span>{isEn ? 'View All' : 'সব দেখুন'}</span>
                    <ArrowRight className="h-3.5 w-3.5 sm:h-4 sm:w-4" strokeWidth={1.9} />
                  </Link>
                </div>

                <div className="grid grid-cols-3 gap-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
                  {books.map((book) => (
                    <BookCard key={`${category.id}-${book.id}`} book={book} variant="grid" />
                  ))}
                  {Array.from({ length: Math.max(0, 3 - books.length) }).map((_, idx) => (
                    <ComingSoonBookCard
                      key={`${category.id}-coming-soon-${idx}`}
                      categoryName={category.name}
                    />
                  ))}
                </div>
              </section>
            ))}
          </div>
        );
      }

      case 'featured':
        if (!homeData || homeData.featuredBooks.length === 0) return null;
        return (
          <section key="featured" aria-label={isEn ? 'Featured Books' : 'নির্বাচিত বই'}>
            <h2 className="mb-section-title mb-1.5 !text-[15px] sm:mb-3 sm:!text-[1.25rem]">
              {isEn ? 'Featured Books' : 'নির্বাচিত বই'}
            </h2>
            <div className="grid grid-cols-1 gap-2 sm:gap-4 md:grid-cols-2">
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
      {/* Rounded Deep Navy Search Strip seamlessly merged with Header */}
      <div className="rounded-b-[16px] bg-[#112440] px-3 pt-0 pb-2 shadow-[0_4px_14px_rgba(17,36,64,0.10)] sm:rounded-b-[24px] sm:px-6 sm:pt-1 sm:pb-4">
        <div className="mx-auto max-w-[1280px]">
          <SearchBar
            value={searchQuery}
            onChange={setSearchQuery}
            onSubmit={handleSearch}
            onFilterClick={() => navigate('/explore')}
            filterAriaLabel={isEn ? 'Filters and all books' : 'ফিল্টার ও সব বই'}
            placeholder={
              isEn
                ? 'Search books, authors, categories...'
                : 'বই, লেখক, বিষয় বা প্রকাশনী খুঁজুন...'
            }
            ariaLabel={isEn ? 'Search books' : 'বই অনুসন্ধান'}
            surface="navy"
            showSubmitButton
            suggestions={searchSuggestions}
            className="max-w-xl"
          />
        </div>
      </div>

      {/* Main Content Container */}
      <div className="bg-[#F5F7FA] pt-1 pb-3 sm:pt-1.5 sm:pb-6 dark:bg-[#0B1526]">
        <div className="mx-auto max-w-[1280px] space-y-2.5 px-3 sm:space-y-5 sm:px-6">
          {loading ? (
            <div className="space-y-2 sm:space-y-4" aria-busy="true" aria-label={isEn ? 'Loading content' : 'তথ্য লোড হচ্ছে'}>
              {/* Banner Skeleton */}
              <div className="mb-skeleton aspect-[2.75/1] max-h-[138px] w-full rounded-[10px] sm:aspect-auto sm:h-[205px] sm:max-h-none sm:rounded-[12px] md:h-[235px] lg:h-[260px]" />

              {/* Quick Nav Skeleton */}
              <div className="grid grid-cols-5 gap-0.5 px-0.5 py-1 min-[390px]:gap-1 sm:gap-4 sm:px-0 sm:py-1.5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div key={i} className="flex flex-col items-center gap-[5px] sm:gap-2">
                    <div className="mb-skeleton h-[42px] w-[42px] rounded-full min-[360px]:h-[46px] min-[360px]:w-[46px] min-[390px]:h-[50px] min-[390px]:w-[50px] sm:h-[56px] sm:w-[56px]" />
                    <div className="mb-skeleton h-3 w-10 rounded sm:w-14" />
                  </div>
                ))}
              </div>

              {/* Continue Reading Skeleton */}
              <div className="mb-skeleton h-[76px] w-full rounded-[14px] sm:h-[108px] sm:rounded-[18px]" />

              {/* Book Shelf Skeleton */}
              <div className="grid grid-cols-3 gap-2 sm:grid-cols-3 sm:gap-4 lg:grid-cols-5">
                {[1, 2, 3, 4, 5].map((i) => (
                  <div
                    key={i}
                    className={`rounded-[11px] border border-[#E2E8F0] bg-white p-1.5 sm:rounded-[14px] sm:p-2.5 dark:border-[#24395A] dark:bg-[#13223A] ${
                      i > 3 ? 'hidden lg:block' : ''
                    }`}
                  >
                    <div className="mb-skeleton aspect-[3/4] w-full rounded-[8px] sm:aspect-[2/3] sm:rounded-[10px]" />
                    <div className="mb-skeleton mt-1.5 h-3 w-4/5 rounded sm:mt-2.5 sm:h-4" />
                    <div className="mb-skeleton mt-1 h-2.5 w-1/2 rounded sm:mt-1.5 sm:h-3" />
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
                        {isEn ? 'Could not load books' : 'বইয়ের তালিকা লোড করা যায়নি'}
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
                    <span>{isEn ? 'Try Again' : 'আবার চেষ্টা করুন'}</span>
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
                    {isEn ? 'No books found.' : 'কোনো বই পাওয়া যায়নি।'}
                  </h2>
                  <p className="mx-auto mt-1 max-w-md text-[13.5px] text-[#64748B] dark:text-[#94A3B8]">
                    {isEn
                      ? 'New books will appear here automatically once added.'
                      : 'নতুন বই যুক্ত হলে সেগুলো এখানে স্বয়ংক্রিয়ভাবে দেখা যাবে।'}
                  </p>
                  <button
                    type="button"
                    onClick={() => void load()}
                    className="mt-5 inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-[#112440] px-5 py-2 text-[13.5px] font-semibold text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97]"
                  >
                    <RefreshCw className="h-4 w-4" strokeWidth={1.9} />
                    <span>{isEn ? 'Refresh' : 'রিফ্রেশ করুন'}</span>
                  </button>
                </section>
              )}

            </>
          )}
        </div>
      </div>
    </div>
  );
}

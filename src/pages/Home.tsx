import { ArrowRight, Play, Search, SlidersHorizontal } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BookCard } from '../components/books/BookCard.tsx';
import { AdSlot } from '../components/common/AdSlot.tsx';
import { BannerCarousel } from '../components/home/BannerCarousel.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { fetchHomeData } from '../services/api.ts';
import type { HomeDataResponse } from '../types/index.ts';
import { toBengaliNumber } from '../utils/format.ts';

export function Home() {
  const navigate = useNavigate();
  const { readingHistory } = useAppState();
  const [searchQuery, setSearchQuery] = useState('');
  const [homeData, setHomeData] = useState<HomeDataResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
    void load();
  }, []);

  const handleSearch = (event: FormEvent) => {
    event.preventDefault();
    const q = searchQuery.trim();
    navigate(q ? `/explore?q=${encodeURIComponent(q)}` : '/explore');
  };

  const latestProgress = readingHistory[0];
  const progressPercent = latestProgress
    ? Math.min(
        100,
        Math.max(
          5,
          Math.round(
            (latestProgress.currentPage / Math.max(1, latestProgress.totalPages)) * 100
          )
        )
      )
    : 0;

  const sections = homeData?.sections ?? [
    { id: 'banners', label: 'স্লাইডিং ব্যানার', visible: true, orderIndex: 0 },
    { id: 'continueReading', label: 'পড়া চালিয়ে যান', visible: true, orderIndex: 1 },
    { id: 'popular', label: 'জনপ্রিয় বই', visible: true, orderIndex: 2 },
    { id: 'newBooks', label: 'নতুন সংযোজন', visible: true, orderIndex: 3 },
    { id: 'featured', label: 'নির্বাচিত বই', visible: true, orderIndex: 4 },
    { id: 'adSlot', label: 'বিজ্ঞাপন স্লট', visible: false, orderIndex: 5 },
  ];

  const renderSection = (id: string) => {
    switch (id) {
      case 'banners':
        return homeData && homeData.banners.length > 0 ? (
          <div key="banners" className="space-y-4">
            <BannerCarousel banners={homeData.banners} />
            <AdSlot ads={homeData.ads} placement="homeBelowBanner" />
          </div>
        ) : null;

      case 'continueReading':
        if (!latestProgress) return null;
        return (
          <section key="continueReading" aria-label="পড়া চালিয়ে যান">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-[20px] font-bold text-[#0B192C] sm:text-[22px] dark:text-white">
                পড়া চালিয়ে যান
              </h2>
              <Link
                to="/library"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#17365D] hover:underline sm:text-sm dark:text-[#C4A46B]"
              >
                <span>সব দেখুন</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="mb-card flex items-center gap-4 rounded-2xl p-3.5 sm:p-4">
              <Link
                to={`/read/${encodeURIComponent(latestProgress.slug)}`}
                className="aspect-[3/4] w-[62px] shrink-0 overflow-hidden rounded-lg bg-[#F1F5F9] sm:w-[72px]"
              >
                <img
                  src={latestProgress.coverUrl}
                  alt={latestProgress.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </Link>

              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[16px] font-bold text-[#0B192C] dark:text-white">
                  {latestProgress.title}
                </h3>
                <p className="truncate text-xs text-[#64748B] sm:text-sm dark:text-[#94A3B8]">
                  {latestProgress.author}
                </p>

                <div className="mt-2.5 h-2 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#24395A]">
                  <div
                    className="h-full rounded-full bg-[#102447] transition-all duration-300 dark:bg-[#C4A46B]"
                    style={{ width: `${progressPercent}%` }}
                  />
                </div>
                <p className="mt-1 text-xs font-medium text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                  {toBengaliNumber(progressPercent)}% পড়া হয়েছে · পৃষ্ঠা{' '}
                  {toBengaliNumber(latestProgress.currentPage)}/{toBengaliNumber(latestProgress.totalPages)}
                </p>
              </div>

              <Link
                to={`/read/${encodeURIComponent(latestProgress.slug)}`}
                aria-label="পড়া চালিয়ে যান"
                className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#102447] text-white shadow-md transition-transform hover:bg-[#17365D] active:scale-95"
              >
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              </Link>
            </div>
          </section>
        );

      case 'popular':
        if (!homeData || homeData.popularBooks.length === 0) return null;
        return (
          <section key="popular" aria-label="জনপ্রিয় বই">
            <div className="mb-3.5 flex items-center justify-between">
              <h2 className="text-[20px] font-bold text-[#0B192C] sm:text-[22px] dark:text-white">
                জনপ্রিয় বই
              </h2>
              <Link
                to="/explore?sort=popular"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#17365D] hover:underline sm:text-sm dark:text-[#C4A46B]"
              >
                <span>সব দেখুন</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            {/* Horizontal scrollable on mobile, responsive grid on desktop */}
            <div className="no-scrollbar -mx-4 flex gap-3 overflow-x-auto px-4 pb-2 md:mx-0 md:grid md:grid-cols-4 md:gap-5 md:overflow-visible md:px-0 lg:grid-cols-5">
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
        if (!homeData || homeData.newBooks.length === 0) return null;
        return (
          <section key="newBooks" aria-label="নতুন সংযোজন" className="space-y-4">
            <AdSlot ads={homeData.ads} placement="homeMidFeed" />
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-bold text-[#0B192C] sm:text-[22px] dark:text-white">
                নতুন সংযোজন
              </h2>
              <Link
                to="/explore?sort=latest"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#17365D] hover:underline sm:text-sm dark:text-[#C4A46B]"
              >
                <span>সব দেখুন</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
              {homeData.newBooks.slice(0, 6).map((book) => (
                <BookCard key={book.id} book={book} variant="grid" />
              ))}
            </div>
          </section>
        );

      case 'featured':
        if (!homeData || homeData.featuredBooks.length === 0) return null;
        return (
          <section key="featured" aria-label="নির্বাচিত বই">
            <h2 className="mb-3.5 text-[20px] font-bold text-[#0B192C] sm:text-[22px] dark:text-white">
              নির্বাচিত বই
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
              {homeData.featuredBooks.map((book) => (
                <BookCard key={book.id} book={book} variant="horizontal" />
              ))}
            </div>
          </section>
        );

      case 'adSlot':
        return homeData ? (
          <AdSlot key="adSlot" ads={homeData.ads} placement="homeMidFeed" />
        ) : null;

      default:
        return null;
    }
  };

  return (
    <div>
      {/* Deep Navy Header Search Extension matching Reference */}
      <div className="bg-[#102447] px-4 pt-1.5 pb-8 sm:px-6 sm:pb-10">
        <div className="mx-auto max-w-[1280px]">
          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="বই অনুসন্ধান"
            className="mx-auto flex max-w-2xl items-center gap-2 rounded-2xl bg-white p-1.5 shadow-[0_8px_24px_rgba(11,25,44,0.22)] md:mx-0"
          >
            <Search className="ml-2.5 h-5 w-5 shrink-0 text-[#64748B]" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="বই, লেখক বা বিষয় খুঁজুন..."
              aria-label="বই, লেখক বা বিষয় খুঁজুন"
              className="min-h-[42px] flex-1 bg-transparent px-1 text-[15px] text-[#0B192C] placeholder:text-[#64748B] focus:outline-none"
            />
            <button
              type="button"
              onClick={() => navigate('/explore')}
              aria-label="ফিল্টার ও সব বই"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#102447] transition-colors hover:bg-[#F1F5F9]"
            >
              <SlidersHorizontal className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>

      {/* Rounded White/Soft Content Container */}
      <div className="relative z-10 -mt-5 rounded-t-[24px] bg-[#F7F8FA] pt-4 pb-4 sm:-mt-6 sm:rounded-t-[28px] sm:pt-7 sm:pb-6 dark:bg-[#0B1526]">
        <div className="mx-auto max-w-[1280px] space-y-5 px-4 sm:space-y-8 sm:px-6">
          {loading ? (
            <div className="space-y-6">
              <div className="h-48 animate-pulse rounded-2xl bg-[#E2E8F0] sm:h-64 dark:bg-[#13223A]" />
              <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
                {[1, 2, 3, 4].map((i) => (
                  <div key={i} className="h-56 animate-pulse rounded-2xl bg-[#E2E8F0] dark:bg-[#13223A]" />
                ))}
              </div>
            </div>
          ) : error ? (
            <div className="rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center dark:border-[#24395A] dark:bg-[#13223A]">
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">{error}</p>
              <button
                type="button"
                onClick={() => void load()}
                className="mt-4 min-h-[44px] rounded-xl bg-[#102447] px-5 py-2.5 text-sm font-semibold text-white"
              >
                আবার চেষ্টা করুন
              </button>
            </div>
          ) : (
            sections.filter((s) => s.visible).map((s) => renderSection(s.id))
          )}
        </div>
      </div>
    </div>
  );
}

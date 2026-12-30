import { BookOpen } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookCard } from '../components/books/BookCard.tsx';
import { LiquidTabs } from '../components/common/LiquidTabs.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { fetchPublicBooks, getCachedPublishedBooks } from '../services/api.ts';
import type { Book } from '../types/index.ts';
import { formatNumberByLang } from '../utils/format.ts';
import { formatReadingDuration, getHonestProgressPercent } from '../utils/readingProgress.ts';

type LibraryTab = 'saved' | 'reading';

function parseTab(raw: string | null): LibraryTab {
  if (raw === 'reading') return 'reading';
  return 'saved';
}

export function Library() {
  const { savedSlugs, readingHistory, language } = useAppState();
  const isEn = language === 'en';
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = parseTab(searchParams.get('tab'));
  const [allBooks, setAllBooks] = useState<Book[]>(() => getCachedPublishedBooks() ?? []);
  const [loading, setLoading] = useState<boolean>(() => !getCachedPublishedBooks());

  const setTab = (next: LibraryTab) => {
    const params = new URLSearchParams(searchParams);
    if (next === 'saved') params.delete('tab');
    else params.set('tab', next);
    setSearchParams(params, { replace: true });
  };

  useEffect(() => {
    let active = true;
    fetchPublicBooks({ limit: 200 })
      .then((res) => {
        if (active) setAllBooks(res.books);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const savedBooks = savedSlugs
    .map((slug) => allBooks.find((b) => b.slug === slug))
    .filter((b): b is Book => Boolean(b));

  const renderProgressList = () => {
    if (readingHistory.length === 0) {
      return (
        <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-10 text-center shadow-[0_2px_8px_rgba(17,36,64,0.04)] dark:border-[#24395A] dark:bg-[#13223A]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#112440]/[0.06] text-[#112440] dark:bg-white/10 dark:text-[#F4C542]">
            <BookOpen className="h-7 w-7" strokeWidth={1.8} />
          </div>
          <p className="mt-3.5 text-sm text-[#64748B] dark:text-[#94A3B8]">
            {isEn
              ? 'You have not started reading any book yet.'
              : 'এখনো কোনো বই পড়া শুরু করা হয়নি।'}
          </p>
          <Link
            to="/explore"
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-[12px] bg-[#112440] px-5 py-2.5 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97]"
          >
            {isEn ? 'Start Reading' : 'বই পড়া শুরু করুন'}
          </Link>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
        {readingHistory.map((item) => {
          const pct = getHonestProgressPercent(item);
          const durationLabel = formatReadingDuration(item.activeDurationSeconds, language);
          return (
            <div key={item.slug} className="mb-card flex min-w-0 items-center gap-3.5 rounded-[18px] p-3.5 sm:gap-4 sm:p-4">
              <Link
                to={`/read/${encodeURIComponent(item.slug)}`}
                className="aspect-[2/3] w-[60px] shrink-0 overflow-hidden rounded-[10px] border border-[#E2E8F0]/70 bg-[#F5F7FA] sm:w-[66px] dark:border-[#24395A] dark:bg-[#0F1D32]"
              >
                <img
                  src={item.coverUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-contain object-center"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[16px] font-bold leading-[1.4] text-[#101828] dark:text-white">
                  {item.title}
                </h3>
                <p className="mt-0.5 truncate text-[13px] leading-[1.45] text-[#64748B] dark:text-[#94A3B8]">
                  {item.author}
                </p>
                <div className="mt-2.5 h-[6px] overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#24395A]">
                  <div
                    className="h-full rounded-full bg-[#112440] transition-all duration-300 dark:bg-[#F4C542]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-2 flex flex-wrap items-center gap-x-1.5 text-[12px] leading-[1.4] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                  <span className="whitespace-nowrap font-semibold text-[#112440] dark:text-[#F4C542]">
                    {formatNumberByLang(pct, language)}% {isEn ? 'read' : 'পড়া হয়েছে'}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">
                    {isEn ? 'Page' : 'পৃষ্ঠা'} {formatNumberByLang(item.currentPage, language)}/
                    {formatNumberByLang(item.totalPages, language)}
                  </span>
                  {durationLabel && (
                    <>
                      <span aria-hidden="true">·</span>
                      <span className="whitespace-nowrap">{durationLabel}</span>
                    </>
                  )}
                </p>
              </div>
              <Link
                to={`/read/${encodeURIComponent(item.slug)}`}
                aria-label={
                  isEn ? `Continue reading ${item.title}` : `${item.title} পড়া চালিয়ে যান`
                }
                className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[12px] bg-[#112440] text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97]"
              >
                <BookOpen className="h-[20px] w-[20px]" strokeWidth={1.9} />
              </Link>
            </div>
          );
        })}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-4 sm:px-6 sm:py-6">
      <h1 className="text-[22px] font-semibold tracking-[-0.01em] text-[#0B192C] sm:text-[26px] dark:text-white">
        {isEn ? 'My Library' : 'আমার লাইব্রেরি'}
      </h1>
      <p className="mt-0.5 text-[13px] text-[#64748B] sm:text-sm dark:text-[#94A3B8]">
        {isEn
          ? 'Your saved books and reading progress in one place'
          : 'সংরক্ষিত বই এবং পড়ার অগ্রগতি এক জায়গায়'}
      </p>

      <div className="mt-4 max-w-md">
        <LiquidTabs<LibraryTab>
          ariaLabel={isEn ? 'Library tabs' : 'লাইব্রেরি ট্যাব'}
          value={tab}
          onChange={setTab}
          options={[
            { value: 'saved', label: isEn ? 'Saved' : 'সংরক্ষিত' },
            { value: 'reading', label: isEn ? 'Reading' : 'পড়া চলছে' },
          ]}
        />
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5" aria-busy="true">
            {[1, 2, 3, 4].map((i) => (
              <div
                key={i}
                className="rounded-[14px] border border-[#E2E8F0] bg-white p-2.5 dark:border-[#24395A] dark:bg-[#13223A]"
              >
                <div className="mb-skeleton aspect-[2/3] w-full rounded-[10px]" />
                <div className="mb-skeleton mt-2.5 h-4 w-4/5 rounded" />
                <div className="mb-skeleton mt-1.5 h-3 w-1/2 rounded" />
              </div>
            ))}
          </div>
        ) : tab === 'saved' ? (
          savedBooks.length === 0 ? (
            <div className="rounded-[18px] border border-[#E2E8F0] bg-white p-10 text-center shadow-[0_2px_8px_rgba(17,36,64,0.04)] dark:border-[#24395A] dark:bg-[#13223A]">
              <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#112440]/[0.06] text-[#112440] dark:bg-white/10 dark:text-[#F4C542]">
                <BookOpen className="h-7 w-7" strokeWidth={1.8} />
              </div>
              <p className="mt-3.5 text-sm text-[#64748B] dark:text-[#94A3B8]">
                {isEn
                  ? 'No books saved to your library yet.'
                  : 'এখনো কোনো বই লাইব্রেরিতে সংরক্ষণ করা হয়নি।'}
              </p>
              <Link
                to="/explore"
                className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[12px] bg-[#112440] px-5 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97]"
              >
                {isEn ? 'Explore Books' : 'বই খুঁজুন'}
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
              {savedBooks.map((book) => (
                <BookCard key={book.id} book={book} />
              ))}
            </div>
          )
        ) : (
          renderProgressList()
        )}
      </div>
    </div>
  );
}

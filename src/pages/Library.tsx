import { BookOpen, Play } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { BookCard } from '../components/books/BookCard.tsx';
import { LiquidTabs } from '../components/common/LiquidTabs.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { fetchPublicBooks } from '../services/api.ts';
import type { Book } from '../types/index.ts';
import { toBengaliNumber } from '../utils/format.ts';
import { formatReadingDurationBn, getHonestProgressPercent } from '../utils/readingProgress.ts';

type LibraryTab = 'saved' | 'reading' | 'history';

function parseTab(raw: string | null): LibraryTab {
  if (raw === 'reading' || raw === 'history') return raw;
  return 'saved';
}

export function Library() {
  const { savedSlugs, readingHistory } = useAppState();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = parseTab(searchParams.get('tab'));
  const [allBooks, setAllBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);

  const setTab = (next: LibraryTab) => {
    const params = new URLSearchParams(searchParams);
    if (next === 'saved') params.delete('tab');
    else params.set('tab', next);
    setSearchParams(params, { replace: true });
  };

  useEffect(() => {
    let active = true;
    fetchPublicBooks({ limit: 50 })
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

  const savedBooks = allBooks.filter((b) => savedSlugs.includes(b.slug));

  const renderProgressList = () => {
    if (readingHistory.length === 0) {
      return (
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center dark:border-[#24395A] dark:bg-[#13223A]">
          <BookOpen className="mx-auto h-9 w-9 text-[#64748B]" />
          <p className="mt-3 text-sm text-[#64748B] dark:text-[#94A3B8]">
            এখনো কোনো বই পড়ার ইতিহাস নেই।
          </p>
          <Link
            to="/explore"
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#102447] px-5 py-2.5 text-sm font-semibold text-white"
          >
            বই পড়া শুরু করুন
          </Link>
        </div>
      );
    }

    return (
      <div className="grid grid-cols-1 gap-3 sm:gap-4 md:grid-cols-2">
        {readingHistory.map((item) => {
          const pct = getHonestProgressPercent(item);
          const durationLabel = formatReadingDurationBn(item.activeDurationSeconds);
          return (
            <div key={item.slug} className="mb-card flex min-w-0 items-center gap-3 rounded-xl p-3 sm:gap-4 sm:p-4">
              <Link
                to={`/read/${encodeURIComponent(item.slug)}`}
                className="aspect-[3/4] w-[58px] shrink-0 overflow-hidden rounded-lg bg-[#F1F5F9] sm:w-[64px]"
              >
                <img
                  src={item.coverUrl}
                  alt={item.title}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              </Link>
              <div className="min-w-0 flex-1">
                <h3 className="truncate text-[15px] font-semibold leading-[1.45] text-[#0B192C] dark:text-white">
                  {item.title}
                </h3>
                <p className="truncate text-xs leading-[1.45] text-[#64748B] dark:text-[#94A3B8]">
                  {item.author}
                </p>
                <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#24395A]">
                  <div
                    className="h-full rounded-full bg-[#102447] dark:bg-[#C4A46B]"
                    style={{ width: `${pct}%` }}
                  />
                </div>
                <p className="mt-1.5 flex flex-wrap items-center gap-x-1.5 text-[11.5px] leading-[1.4] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                  <span className="whitespace-nowrap">{toBengaliNumber(pct)}% পড়া হয়েছে</span>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap">
                    পৃষ্ঠা {toBengaliNumber(item.currentPage)}/{toBengaliNumber(item.totalPages)}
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
                aria-label={`${item.title} পড়া চালিয়ে যান`}
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#102447] text-white transition-colors hover:bg-[#17365D] active:scale-95"
              >
                <Play className="ml-0.5 h-4 w-4 fill-current" />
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
        আমার লাইব্রেরি
      </h1>
      <p className="mt-0.5 text-[13px] text-[#64748B] sm:text-sm dark:text-[#94A3B8]">
        সংরক্ষিত বই এবং পড়ার অগ্রগতি এক জায়গায়
      </p>

      <div className="mt-4 max-w-md">
        <LiquidTabs<LibraryTab>
          ariaLabel="লাইব্রেরি ট্যাব"
          value={tab}
          onChange={setTab}
          options={[
            { value: 'saved', label: 'সংরক্ষিত' },
            { value: 'reading', label: 'পড়া চলছে' },
            { value: 'history', label: 'ইতিহাস' },
          ]}
        />
      </div>

      <div className="mt-5">
        {loading ? (
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="h-52 animate-pulse rounded-xl bg-[#E2E8F0] sm:h-56 dark:bg-[#13223A]" />
            ))}
          </div>
        ) : tab === 'saved' ? (
          savedBooks.length === 0 ? (
            <div className="rounded-xl border border-[#E2E8F0] bg-white p-10 text-center dark:border-[#24395A] dark:bg-[#13223A]">
              <BookOpen className="mx-auto h-9 w-9 text-[#64748B]" />
              <p className="mt-3 text-sm text-[#64748B] dark:text-[#94A3B8]">
                এখনো কোনো বই লাইব্রেরিতে সংরক্ষণ করা হয়নি।
              </p>
              <Link
                to="/explore"
                className="mt-4 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#102447] px-5 py-2 text-sm font-semibold text-white hover:bg-[#17365D]"
              >
                বই খুঁজুন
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

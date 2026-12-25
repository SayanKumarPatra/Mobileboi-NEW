import { BookOpen, Search, SlidersHorizontal, X } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useSearchParams } from 'react-router-dom';
import { BookCard } from '../components/books/BookCard.tsx';
import { AdSlot } from '../components/common/AdSlot.tsx';
import { LiquidTabs } from '../components/common/LiquidTabs.tsx';
import { fetchHomeData, fetchPublicBooks } from '../services/api.ts';
import type { AdSlotConfig, Book, SortOrder } from '../types/index.ts';
import { toBengaliNumber } from '../utils/format.ts';

const PAGE_SIZE = 12;

export function AllBooks() {
  const [searchParams, setSearchParams] = useSearchParams();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const initialQuery = searchParams.get('q') ?? '';
  const rawSort = searchParams.get('sort');
  const initialSort: SortOrder =
    rawSort === 'oldest' ? 'oldest' : rawSort === 'popular' ? 'popular' : 'latest';

  const [inputQuery, setInputQuery] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [sortOrder, setSortOrder] = useState<SortOrder>(initialSort);
  const [books, setBooks] = useState<Book[]>([]);
  const [total, setTotal] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [ads, setAds] = useState<AdSlotConfig | null>(null);

  useEffect(() => {
    void fetchHomeData()
      .then((d) => setAds(d.ads))
      .catch(() => {});
  }, []);

  const fetchBooksPage = useCallback(
    async (query: string, sort: SortOrder, targetPage: number, append: boolean) => {
      if (append) setLoadingMore(true);
      else setLoading(true);
      setError('');
      try {
        const res = await fetchPublicBooks({
          q: query,
          sort,
          page: targetPage,
          limit: PAGE_SIZE,
        });
        setBooks((prev) => (append ? [...prev, ...res.books] : res.books));
        setTotal(res.total);
        setHasMore(res.hasMore);
        setPage(res.page);
      } catch (err) {
        setError(err instanceof Error ? err.message : 'বইয়ের তালিকা লোড করা যায়নি।');
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    []
  );

  useEffect(() => {
    const qParam = searchParams.get('q') ?? '';
    const sRaw = searchParams.get('sort');
    const sParam: SortOrder =
      sRaw === 'oldest' ? 'oldest' : sRaw === 'popular' ? 'popular' : 'latest';
    setInputQuery(qParam);
    setActiveQuery(qParam);
    setSortOrder(sParam);
    void fetchBooksPage(qParam, sParam, 1, false);
    if (searchParams.get('search') === '1') {
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchParams, fetchBooksPage]);

  const applyParams = (q: string, sort: SortOrder) => {
    const next = new URLSearchParams();
    if (q.trim()) next.set('q', q.trim());
    if (sort !== 'latest') next.set('sort', sort);
    setSearchParams(next);
  };

  const handleSearchSubmit = (event: FormEvent) => {
    event.preventDefault();
    applyParams(inputQuery, sortOrder);
  };

  const handleClearSearch = () => {
    setInputQuery('');
    applyParams('', sortOrder);
  };

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-4 sm:px-6 sm:py-8">
      <div className="flex flex-col justify-between gap-2 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-[26px] font-bold tracking-[-0.015em] text-[#0B192C] sm:text-[32px] dark:text-white">
            বই খুঁজুন
          </h1>
          <p className="mt-1 text-sm text-[#64748B] tabular-nums dark:text-[#94A3B8]">
            {loading
              ? 'বইয়ের তালিকা সংগ্রহ করা হচ্ছে...'
              : `মোট ${toBengaliNumber(total)}টি বই উপলব্ধ`}
          </p>
        </div>
      </div>

      {/* Live Search & Tabs */}
      <div className="mt-5 flex flex-col gap-3.5 md:flex-row md:items-center md:justify-between">
        <form
          onSubmit={handleSearchSubmit}
          role="search"
          aria-label="বই অনুসন্ধান করুন"
          className="flex flex-1 items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-1.5 shadow-[0_2px_8px_rgba(16,36,71,0.03)] focus-within:border-[#102447] focus-within:ring-2 focus-within:ring-[#102447]/15 md:max-w-lg dark:border-[#24395A] dark:bg-[#13223A]"
        >
          <Search className="ml-2.5 h-5 w-5 shrink-0 text-[#64748B]" />
          <input
            ref={searchInputRef}
            type="search"
            value={inputQuery}
            onChange={(e) => setInputQuery(e.target.value)}
            placeholder="বইয়ের নাম বা লেখক খুঁজুন..."
            aria-label="বইয়ের নাম বা লেখক খুঁজুন"
            className="min-h-[40px] flex-1 bg-transparent px-1 text-[15px] text-[#0B192C] placeholder:text-[#64748B] focus:outline-none dark:text-white"
          />
          {inputQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              aria-label="খোঁজার লেখা মুছুন"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#F1F5F9] dark:hover:bg-white/10"
            >
              <X className="h-4 w-4" />
            </button>
          )}
          <button
            type="button"
            onClick={() => setFilterSheetOpen(true)}
            aria-label="সর্টিং অপশন"
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#102447] hover:bg-[#F1F5F9] md:hidden dark:text-white dark:hover:bg-white/10"
          >
            <SlidersHorizontal className="h-4 w-4" />
          </button>
          <button
            type="submit"
            className="hidden min-h-[40px] shrink-0 items-center justify-center rounded-xl bg-[#102447] px-4 text-sm font-semibold text-white hover:bg-[#17365D] md:inline-flex"
          >
            খুঁজুন
          </button>
        </form>

        <div className="hidden w-full md:block md:w-[340px]">
          <LiquidTabs<SortOrder>
            ariaLabel="বই সাজানোর ক্রম"
            value={sortOrder}
            onChange={(next) => applyParams(activeQuery, next)}
            options={[
              { value: 'latest', label: 'নতুন বই' },
              { value: 'popular', label: 'জনপ্রিয়' },
              { value: 'oldest', label: 'পুরোনো' },
            ]}
          />
        </div>
      </div>

      {/* Results Grid */}
      {loading ? (
        <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="h-60 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white p-3 dark:border-[#24395A] dark:bg-[#13223A]"
            />
          ))}
        </div>
      ) : error ? (
        <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center dark:border-[#24395A] dark:bg-[#13223A]">
          <p className="text-sm text-[#64748B]">{error}</p>
          <button
            type="button"
            onClick={() => void fetchBooksPage(activeQuery, sortOrder, 1, false)}
            className="mt-4 min-h-[44px] rounded-xl bg-[#102447] px-5 py-2.5 text-sm font-semibold text-white"
          >
            আবার চেষ্টা করুন
          </button>
        </div>
      ) : books.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center dark:border-[#24395A] dark:bg-[#13223A]">
          <BookOpen className="mx-auto h-10 w-10 text-[#64748B]" />
          <h2 className="mt-3 text-lg font-bold text-[#0B192C] dark:text-white">
            কোনো বই পাওয়া যায়নি
          </h2>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            অন্য কোনো শিরোনাম বা লেখকের নাম দিয়ে চেষ্টা করুন।
          </p>
          {activeQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="mt-5 min-h-[44px] rounded-xl bg-[#102447] px-5 py-2.5 text-sm font-semibold text-white"
            >
              সব বই দেখুন
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-7 grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4 xl:grid-cols-5">
            {books.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>

          <div className="mt-8">
            <AdSlot ads={ads} placement="exploreFeed" />
          </div>

          {hasMore && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() => void fetchBooksPage(activeQuery, sortOrder, page + 1, true)}
                className="min-h-[46px] w-full max-w-sm rounded-xl border border-[#E2E8F0] bg-white px-6 py-3 text-sm font-semibold text-[#102447] transition-colors hover:bg-[#F1F5F9] disabled:opacity-60 dark:border-[#24395A] dark:bg-[#13223A] dark:text-white"
              >
                {loadingMore ? 'লোড হচ্ছে...' : 'আরও বই দেখুন'}
              </button>
            </div>
          )}
        </>
      )}

      {/* Mobile Filter / Sort Bottom Sheet */}
      {filterSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end bg-black/45 backdrop-blur-[2px] md:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="সাজানোর ক্রম নির্বাচন করুন"
          onClick={() => setFilterSheetOpen(false)}
        >
          <div
            className="animate-sheet-up w-full rounded-t-3xl bg-white p-5 pb-8 text-[#0B192C] shadow-2xl dark:bg-[#13223A] dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[#CBD5E1]" />
            <h2 className="text-lg font-bold">বই সাজানোর ক্রম</h2>
            <div className="mt-4 space-y-2">
              {(
                [
                  { value: 'latest', label: 'সর্বশেষ প্রকাশিত' },
                  { value: 'popular', label: 'জনপ্রিয় বই' },
                  { value: 'oldest', label: 'পুরোনো থেকে নতুন' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => {
                    applyParams(activeQuery, opt.value);
                    setFilterSheetOpen(false);
                  }}
                  className={`flex min-h-[48px] w-full items-center justify-between rounded-xl px-4 text-sm font-semibold ${
                    sortOrder === opt.value
                      ? 'bg-[#102447] text-white'
                      : 'border border-[#E2E8F0] bg-[#F7F8FA] text-[#0B192C] dark:border-[#24395A] dark:bg-[#0B1526] dark:text-white'
                  }`}
                >
                  <span>{opt.label}</span>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

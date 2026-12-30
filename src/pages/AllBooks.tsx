import { BookOpen, CircleAlert, CircleCheck, RefreshCw, X } from 'lucide-react';
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigationType, useSearchParams } from 'react-router-dom';
import { BookCard } from '../components/books/BookCard.tsx';
import { AdSlot } from '../components/common/AdSlot.tsx';
import { AuthorAvatar } from '../components/common/AuthorAvatar.tsx';
import { LiquidTabs } from '../components/common/LiquidTabs.tsx';
import { SearchBar, type SearchSuggestion } from '../components/common/SearchBar.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import {
  fetchPublicAds,
  fetchPublicBooks,
  getCachedActiveCategories,
  getCachedAds,
  subscribeCategories,
} from '../services/api.ts';
import type { AdSlotConfig, Book, Category, SortOrder } from '../types/index.ts';
import { resolveCategoryByIdOrSlug } from '../utils/categories.ts';
import { formatNumberByLang } from '../utils/format.ts';

const PAGE_SIZE = 12;
const ALLBOOKS_SCROLL_KEY = 'mobileboi_allbooks_scroll_y';

interface AllBooksQueryCacheEntry {
  books: Book[];
  total: number;
  page: number;
  hasMore: boolean;
  cachedAt: number;
}
const allBooksQueryCache = new Map<string, AllBooksQueryCacheEntry>();
const ALLBOOKS_CACHE_TTL_MS = 120_000;

function makeQueryCacheKey(
  q: string,
  category: string,
  author: string,
  authorId: string,
  sort: SortOrder
): string {
  return JSON.stringify([q.trim(), category.trim(), author.trim(), authorId.trim(), sort]);
}

export function AllBooks() {
  const { language } = useAppState();
  const isEn = language === 'en';
  const [searchParams, setSearchParams] = useSearchParams();
  const location = useLocation();
  const navigationType = useNavigationType();
  const searchInputRef = useRef<HTMLInputElement>(null);

  const initialQuery = searchParams.get('q') ?? '';
  const initialCategory = searchParams.get('category') ?? '';
  const initialAuthor = searchParams.get('author') ?? '';
  const initialAuthorId = searchParams.get('authorId') ?? '';
  const rawSort = searchParams.get('sort');
  const initialSort: SortOrder =
    rawSort === 'oldest' ? 'oldest' : rawSort === 'popular' ? 'popular' : 'latest';
  const initialCache = allBooksQueryCache.get(
    makeQueryCacheKey(initialQuery, initialCategory, initialAuthor, initialAuthorId, initialSort)
  );

  const [inputQuery, setInputQuery] = useState(initialQuery);
  const [activeQuery, setActiveQuery] = useState(initialQuery);
  const [activeCategory, setActiveCategory] = useState(initialCategory);
  const [activeAuthor, setActiveAuthor] = useState(initialAuthor);
  const [activeAuthorId, setActiveAuthorId] = useState(initialAuthorId);
  const [sortOrder, setSortOrder] = useState<SortOrder>(initialSort);
  const [books, setBooks] = useState<Book[]>(() => initialCache?.books ?? []);
  const [total, setTotal] = useState<number>(() => initialCache?.total ?? 0);
  const [page, setPage] = useState<number>(() => initialCache?.page ?? 1);
  const [hasMore, setHasMore] = useState<boolean>(() => initialCache?.hasMore ?? false);
  const [loading, setLoading] = useState<boolean>(() => !initialCache);
  const [loadingMore, setLoadingMore] = useState(false);
  const [error, setError] = useState('');
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [ads, setAds] = useState<AdSlotConfig | null>(() => getCachedAds());
  const [categories, setCategories] = useState<Category[]>(
    () => getCachedActiveCategories() ?? []
  );

  useEffect(() => {
    void fetchPublicAds()
      .then((nextAds) => setAds(nextAds))
      .catch(() => {});
  }, []);

  useEffect(() => {
    return subscribeCategories(
      (list) => setCategories(list),
      { activeOnly: true }
    );
  }, []);

  // Always start at the very top (scrollY = 0) when opening via "সব দেখুন", category, or filter links
  useLayoutEffect(() => {
    if (navigationType === 'POP') return;
    try {
      sessionStorage.removeItem(ALLBOOKS_SCROLL_KEY);
    } catch {
      // ignore storage errors
    }
    const resetToTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    resetToTop();
    const raf = window.requestAnimationFrame(resetToTop);
    return () => window.cancelAnimationFrame(raf);
  }, [location.key, searchParams, navigationType]);

  // Save scroll position on unmount so Back navigation returns cleanly to the same row
  useEffect(() => {
    return () => {
      try {
        if (window.scrollY > 0) {
          sessionStorage.setItem(ALLBOOKS_SCROLL_KEY, String(Math.round(window.scrollY)));
        }
      } catch {
        // ignore storage errors
      }
    };
  }, []);

  const fetchBooksPage = useCallback(
    async (
      query: string,
      category: string,
      author: string,
      authorId: string,
      sort: SortOrder,
      targetPage: number,
      append: boolean,
      silent = false
    ) => {
      const cacheKey = makeQueryCacheKey(query, category, author, authorId, sort);
      if (append) setLoadingMore(true);
      else if (!silent) setLoading(true);
      setError('');
      try {
        const res = await fetchPublicBooks({
          q: query,
          category: category || undefined,
          author: author || undefined,
          authorId: authorId || undefined,
          sort,
          page: targetPage,
          limit: PAGE_SIZE,
        });
        setBooks((prev) => {
          const next = append ? [...prev, ...res.books] : res.books;
          allBooksQueryCache.set(cacheKey, {
            books: next,
            total: res.total,
            page: res.page,
            hasMore: res.hasMore,
            cachedAt: Date.now(),
          });
          return next;
        });
        setTotal(res.total);
        setHasMore(res.hasMore);
        setPage(res.page);
      } catch (err) {
        if (!silent) {
          setError(
            err instanceof Error
              ? err.message
              : isEn
                ? 'Could not load books.'
                : 'বইয়ের তালিকা লোড করা যায়নি।'
          );
        }
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [isEn]
  );

  useEffect(() => {
    const qParam = searchParams.get('q') ?? '';
    const catParam = searchParams.get('category') ?? '';
    const authorParam = searchParams.get('author') ?? '';
    const authorIdParam = searchParams.get('authorId') ?? '';
    const sRaw = searchParams.get('sort');
    const sParam: SortOrder =
      sRaw === 'oldest' ? 'oldest' : sRaw === 'popular' ? 'popular' : 'latest';
    setInputQuery(qParam);
    setActiveQuery(qParam);
    setActiveCategory(catParam);
    setActiveAuthor(authorParam);
    setActiveAuthorId(authorIdParam);
    setSortOrder(sParam);

    const cacheKey = makeQueryCacheKey(qParam, catParam, authorParam, authorIdParam, sParam);
    const cached = allBooksQueryCache.get(cacheKey);
    if (cached) {
      setBooks(cached.books);
      setTotal(cached.total);
      setHasMore(cached.hasMore);
      setPage(cached.page);
      setLoading(false);
      if (Date.now() - cached.cachedAt > ALLBOOKS_CACHE_TTL_MS) {
        void fetchBooksPage(qParam, catParam, authorParam, authorIdParam, sParam, 1, false, true);
      }
      if (navigationType === 'POP') {
        try {
          const savedY = sessionStorage.getItem(ALLBOOKS_SCROLL_KEY);
          if (savedY !== null) {
            sessionStorage.removeItem(ALLBOOKS_SCROLL_KEY);
            const y = Number(savedY);
            if (Number.isFinite(y) && y > 0) {
              window.requestAnimationFrame(() => window.scrollTo({ top: y, behavior: 'auto' }));
            }
          }
        } catch {
          // ignore storage errors
        }
      }
    } else {
      void fetchBooksPage(qParam, catParam, authorParam, authorIdParam, sParam, 1, false);
    }

    if (searchParams.get('search') === '1') {
      window.setTimeout(() => searchInputRef.current?.focus(), 60);
    }
  }, [searchParams, fetchBooksPage, navigationType]);

  const applyParams = (
    q: string,
    sort: SortOrder,
    category = activeCategory,
    author = activeAuthor,
    authorId = activeAuthorId
  ) => {
    const next = new URLSearchParams();
    if (category.trim()) next.set('category', category.trim());
    if (author.trim()) next.set('author', author.trim());
    if (authorId.trim()) next.set('authorId', authorId.trim());
    if (q.trim()) next.set('q', q.trim());
    if (sort !== 'latest') next.set('sort', sort);
    setSearchParams(next);
  };

  const handleSearchSubmit = (query: string) => {
    applyParams(query, sortOrder, activeCategory, activeAuthor, activeAuthorId);
  };

  const handleClearSearch = () => {
    setInputQuery('');
    applyParams('', sortOrder, activeCategory, activeAuthor, activeAuthorId);
  };

  const handleClearCategory = () => {
    setActiveCategory('');
    applyParams(activeQuery, sortOrder, '', activeAuthor, activeAuthorId);
  };

  const handleClearAuthor = () => {
    setActiveAuthor('');
    setActiveAuthorId('');
    applyParams(activeQuery, sortOrder, activeCategory, '', '');
  };

  const suggestions = useMemo<SearchSuggestion[]>(
    () =>
      books.slice(0, 6).map((book) => ({
        label: book.title,
        sublabel: book.author,
        query: book.title,
      })),
    [books]
  );

  const activeCategoryDef = useMemo(() => {
    const resolved = resolveCategoryByIdOrSlug(categories, activeCategory);
    return resolved && resolved.active ? resolved : null;
  }, [categories, activeCategory]);
  const sortLabel = isEn
    ? sortOrder === 'popular'
      ? 'Popular'
      : sortOrder === 'oldest'
        ? 'Oldest'
        : 'Latest'
    : sortOrder === 'popular'
      ? 'জনপ্রিয়'
      : sortOrder === 'oldest'
        ? 'পুরোনো'
        : 'নতুন বই';

  const totalFmt = formatNumberByLang(total, language);

  return (
    <div className="mx-auto max-w-[1280px] px-4 py-4 sm:px-6 sm:py-6">
      <div className="flex flex-col justify-between gap-1 sm:flex-row sm:items-end">
        <div>
          {activeAuthor ? (
            <div className="flex items-center gap-2.5">
              <AuthorAvatar
                name={activeAuthor}
                imageUrl={books.find((b) => Boolean(b.authorImage))?.authorImage}
                sizeClass="h-9 w-9 sm:h-10 sm:w-10"
                pxSize={40}
              />
              <h1 className="min-w-0 truncate text-[22px] font-semibold tracking-[-0.01em] text-[#0B192C] sm:text-[26px] dark:text-white">
                {activeAuthor}
              </h1>
            </div>
          ) : (
            <h1 className="text-[22px] font-semibold tracking-[-0.01em] text-[#0B192C] sm:text-[26px] dark:text-white">
              {activeCategoryDef
                ? activeCategoryDef.name
                : isEn
                  ? 'Explore Books'
                  : 'বই খুঁজুন'}
            </h1>
          )}
          <p className="mt-0.5 text-[13px] text-[#64748B] tabular-nums sm:text-sm dark:text-[#94A3B8]">
            {loading
              ? isEn
                ? 'Loading books...'
                : 'বইয়ের তালিকা সংগ্রহ করা হচ্ছে...'
              : activeQuery
                ? isEn
                  ? `${totalFmt} ${total === 1 ? 'book' : 'books'} found for “${activeQuery}”`
                  : `“${activeQuery}” এর জন্য ${totalFmt}টি বই পাওয়া গেছে`
                : activeAuthor
                  ? isEn
                    ? `${totalFmt} ${total === 1 ? 'book' : 'books'} by this author`
                    : `এই লেখকের ${totalFmt}টি বই পাওয়া গেছে`
                  : activeCategoryDef
                    ? isEn
                      ? `${totalFmt} ${total === 1 ? 'book' : 'books'} in this category`
                      : `এই বিষয়ে ${totalFmt}টি বই পাওয়া গেছে`
                    : isEn
                      ? `${totalFmt} ${total === 1 ? 'book' : 'books'} available`
                      : `মোট ${totalFmt}টি বই উপলব্ধ`}
          </p>
        </div>
      </div>

      {/* Compact Shared Search & Sort */}
      <div className="mt-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <SearchBar
          inputRef={searchInputRef}
          value={inputQuery}
          onChange={setInputQuery}
          onSubmit={handleSearchSubmit}
          onClear={handleClearSearch}
          onFilterClick={() => setFilterSheetOpen(true)}
          filterAriaLabel={isEn ? `Sort order: ${sortLabel}` : `সাজানোর ক্রম: ${sortLabel}`}
          filterActive={sortOrder !== 'latest'}
          placeholder={isEn ? 'Search book title or author...' : 'বইয়ের নাম বা লেখক খুঁজুন...'}
          ariaLabel={isEn ? 'Search books' : 'বই অনুসন্ধান করুন'}
          showSubmitButton
          suggestions={suggestions}
          className="md:max-w-lg"
        />

        <div className="hidden w-full shrink-0 md:block md:w-[320px]">
          <LiquidTabs<SortOrder>
            ariaLabel={isEn ? 'Sort books' : 'বই সাজানোর ক্রম'}
            value={sortOrder}
            onChange={(next) => applyParams(activeQuery, next)}
            options={[
              { value: 'latest', label: isEn ? 'Latest' : 'নতুন বই' },
              { value: 'popular', label: isEn ? 'Popular' : 'জনপ্রিয়' },
              { value: 'oldest', label: isEn ? 'Oldest' : 'পুরোনো' },
            ]}
          />
        </div>
      </div>

      {/* Active filter / query summary row */}
      {(activeAuthor || activeCategoryDef || activeQuery || sortOrder !== 'latest') && (
        <div className="mt-3 flex flex-wrap items-center gap-x-2.5 gap-y-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
          {activeAuthor && (
            <button
              type="button"
              onClick={handleClearAuthor}
              className="inline-flex items-center gap-1 rounded-lg bg-[#E8EEF7] px-2.5 py-1 font-medium text-[#102447] hover:bg-[#DCE6F4] dark:bg-[#13223A] dark:text-[#E2E8F0]"
            >
              <span className="max-w-[180px] truncate">{activeAuthor}</span>
              <X className="h-3 w-3 shrink-0" />
            </button>
          )}
          {activeCategoryDef && (
            <button
              type="button"
              onClick={handleClearCategory}
              className="inline-flex items-center gap-1 rounded-lg bg-[#E8EEF7] px-2.5 py-1 font-medium text-[#102447] hover:bg-[#DCE6F4] dark:bg-[#13223A] dark:text-[#E2E8F0]"
            >
              <span className="max-w-[180px] truncate">{activeCategoryDef.name}</span>
              <X className="h-3 w-3 shrink-0" />
            </button>
          )}
          {activeQuery && (
            <button
              type="button"
              onClick={handleClearSearch}
              className="inline-flex items-center gap-1 rounded-lg bg-[#E8EEF7] px-2.5 py-1 font-medium text-[#102447] hover:bg-[#DCE6F4] dark:bg-[#13223A] dark:text-[#E2E8F0]"
            >
              <span className="max-w-[180px] truncate">{activeQuery}</span>
              <X className="h-3 w-3 shrink-0" />
            </button>
          )}
          <span className="md:hidden">
            {isEn ? `Sort: ${sortLabel}` : `ক্রম: ${sortLabel}`}
          </span>
        </div>
      )}

      {/* Results Grid */}
      {loading ? (
        <div
          className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5"
          aria-busy="true"
          aria-label={isEn ? 'Loading books' : 'বই লোড হচ্ছে'}
        >
          {[1, 2, 3, 4, 5, 6].map((idx) => (
            <div
              key={idx}
              className="rounded-[14px] border border-[#E2E8F0] bg-white p-2.5 dark:border-[#24395A] dark:bg-[#13223A]"
            >
              <div className="mb-skeleton aspect-[2/3] w-full rounded-[10px]" />
              <div className="mb-skeleton mt-2.5 h-4 w-4/5 rounded" />
              <div className="mb-skeleton mt-1.5 h-3 w-1/2 rounded" />
            </div>
          ))}
        </div>
      ) : error ? (
        <div
          role="alert"
          className="mt-6 rounded-[18px] border border-[#DC2626]/25 bg-white p-8 text-center shadow-[0_2px_8px_rgba(17,36,64,0.04)] sm:p-10 dark:border-[#DC2626]/35 dark:bg-[#13223A]"
        >
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] bg-[#DC2626]/10 text-[#DC2626]">
            <CircleAlert className="h-6 w-6" strokeWidth={1.9} />
          </div>
          <p className="mt-3 text-sm text-[#64748B] dark:text-[#94A3B8]">{error}</p>
          <button
            type="button"
            onClick={() =>
              void fetchBooksPage(
                activeQuery,
                activeCategory,
                activeAuthor,
                activeAuthorId,
                sortOrder,
                1,
                false
              )
            }
            className="mt-4 inline-flex min-h-[44px] items-center gap-2 rounded-[12px] bg-[#112440] px-5 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97]"
          >
            <RefreshCw className="h-4 w-4" strokeWidth={1.9} />
            <span>{isEn ? 'Try Again' : 'আবার চেষ্টা করুন'}</span>
          </button>
        </div>
      ) : books.length === 0 ? (
        <div className="mt-6 rounded-[18px] border border-[#E2E8F0] bg-white p-10 text-center shadow-[0_2px_8px_rgba(17,36,64,0.04)] dark:border-[#24395A] dark:bg-[#13223A]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#112440]/[0.06] text-[#112440] dark:bg-white/10 dark:text-[#F4C542]">
            <BookOpen className="h-7 w-7" strokeWidth={1.8} />
          </div>
          <h2 className="mt-3.5 text-[17px] font-bold text-[#101828] sm:text-lg dark:text-white">
            {activeQuery
              ? isEn
                ? 'No search results found.'
                : 'কোনো অনুসন্ধান ফলাফল পাওয়া যায়নি।'
              : isEn
                ? 'No books found.'
                : 'কোনো বই পাওয়া যায়নি।'}
          </h2>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            {activeAuthor && !activeQuery
              ? isEn
                ? 'No books are available for this author right now.'
                : 'এই লেখকের বর্তমানে কোনো বই উপলব্ধ নেই।'
              : activeCategoryDef && !activeQuery
                ? isEn
                  ? 'No books have been added to this category yet.'
                  : 'এই বিষয়ে বর্তমানে কোনো বই যুক্ত হয়নি।'
                : isEn
                  ? 'Try searching with another book title or author name.'
                  : 'অন্য কোনো শিরোনাম বা লেখকের নাম দিয়ে চেষ্টা করুন।'}
          </p>
          {(activeQuery || activeCategoryDef || activeAuthor) && (
            <button
              type="button"
              onClick={
                activeQuery
                  ? handleClearSearch
                  : activeAuthor
                    ? handleClearAuthor
                    : handleClearCategory
              }
              className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[12px] bg-[#112440] px-5 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97]"
            >
              {isEn ? 'View All Books' : 'সব বই দেখুন'}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
            {books.map((book) => (
              <BookCard key={book.id} book={book} />
            ))}
          </div>

          <AdSlot ads={ads} placement="exploreFeed" className="mt-6" />

          {hasMore && (
            <div className="mt-6 flex justify-center">
              <button
                type="button"
                disabled={loadingMore}
                onClick={() =>
                  void fetchBooksPage(
                    activeQuery,
                    activeCategory,
                    activeAuthor,
                    activeAuthorId,
                    sortOrder,
                    page + 1,
                    true
                  )
                }
                className="min-h-[44px] w-full max-w-xs rounded-[12px] border border-[#E2E8F0] bg-white px-6 py-2.5 text-sm font-semibold text-[#112440] transition-all duration-150 hover:bg-[#F5F7FA] active:scale-[0.97] disabled:opacity-60 dark:border-[#24395A] dark:bg-[#13223A] dark:text-white dark:hover:bg-white/5"
              >
                {loadingMore
                  ? isEn
                    ? 'Loading...'
                    : 'লোড হচ্ছে...'
                  : isEn
                    ? 'Load More Books'
                    : 'আরও বই দেখুন'}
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
          aria-label={isEn ? 'Choose sort order' : 'সাজানোর ক্রম নির্বাচন করুন'}
          onClick={() => setFilterSheetOpen(false)}
        >
          <div
            className="animate-sheet-up w-full rounded-t-[20px] bg-white p-5 pb-[calc(28px+env(safe-area-inset-bottom))] text-[#101828] shadow-2xl dark:bg-[#13223A] dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 h-1.5 w-10 rounded-full bg-[#CBD5E1] dark:bg-[#334E73]" />
            <h2 className="text-[17px] font-bold">{isEn ? 'Sort Books' : 'বই সাজানোর ক্রম'}</h2>
            <div className="mt-4 space-y-2.5">
              {(
                [
                  { value: 'latest', label: isEn ? 'Latest Published' : 'সর্বশেষ প্রকাশিত' },
                  { value: 'popular', label: isEn ? 'Popular Books' : 'জনপ্রিয় বই' },
                  { value: 'oldest', label: isEn ? 'Oldest First' : 'পুরোনো থেকে নতুন' },
                ] as const
              ).map((opt) => {
                const selected = sortOrder === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => {
                      applyParams(activeQuery, opt.value);
                      setFilterSheetOpen(false);
                    }}
                    className={`flex min-h-[48px] w-full items-center justify-between rounded-[12px] px-4 text-sm font-semibold transition-all duration-150 active:scale-[0.98] ${
                      selected
                        ? 'bg-[#112440] text-white'
                        : 'border border-[#E2E8F0] bg-[#F5F7FA] text-[#101828] dark:border-[#24395A] dark:bg-[#0B1526] dark:text-white'
                    }`}
                  >
                    <span>{opt.label}</span>
                    {selected && <CircleCheck className="h-5 w-5 text-[#F4C542]" strokeWidth={2} />}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

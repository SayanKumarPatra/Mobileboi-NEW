import { ArrowLeft, ChevronRight, Search, User, X } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  getCachedActiveCategories,
  getCachedPublishedBooks,
  subscribeCategories,
  subscribePublishedBooks,
} from '../services/api.ts';
import type { Book, Category } from '../types/index.ts';
import {
  buildAuthorsList,
  filterAuthors,
  getAuthorBooksUrl,
  type AuthorSummary,
} from '../utils/authors.ts';
import { toBengaliNumber } from '../utils/format.ts';

const AUTHORS_SEARCH_STORAGE_KEY = 'mobileboi_authors_search';
const AUTHORS_SCROLL_STORAGE_KEY = 'mobileboi_authors_scroll_y';

function AuthorAvatar({ author }: { author: AuthorSummary }) {
  const [failed, setFailed] = useState(false);

  if (author.imageUrl && !failed) {
    return (
      <img
        src={author.imageUrl}
        alt={author.name}
        width={48}
        height={48}
        loading="lazy"
        decoding="async"
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-12 w-12 shrink-0 rounded-full bg-[#E8EEF5] object-cover object-top dark:bg-[#1E3352]"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#E8EEF5] text-[#12263D] dark:bg-[#1E3352] dark:text-[#E2E8F0]"
    >
      <User className="h-6 w-6" strokeWidth={1.85} />
    </span>
  );
}

export function Authors() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState<string>(() => {
    try {
      return sessionStorage.getItem(AUTHORS_SEARCH_STORAGE_KEY) ?? '';
    } catch {
      return '';
    }
  });
  const [debouncedQuery, setDebouncedQuery] = useState(searchQuery);
  const [books, setBooks] = useState<Book[] | null>(() => getCachedPublishedBooks());
  const [categories, setCategories] = useState<Category[]>(
    () => getCachedActiveCategories() ?? []
  );
  const [loadError, setLoadError] = useState(false);
  const [entered, setEntered] = useState(false);

  const authors = useMemo<AuthorSummary[] | null>(
    () => (books ? buildAuthorsList(books, categories) : null),
    [books, categories]
  );

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchQuery), 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    document.title = 'লেখক — MOBILE BOI';
    const raf = window.requestAnimationFrame(() => setEntered(true));
    return () => {
      window.cancelAnimationFrame(raf);
      document.title = 'MOBILE BOI — জ্ঞানের জগৎ, এখন আপনার হাতে';
    };
  }, []);

  // Persist search text so returning from an author's books keeps the filter
  useEffect(() => {
    try {
      if (searchQuery) {
        sessionStorage.setItem(AUTHORS_SEARCH_STORAGE_KEY, searchQuery);
      } else {
        sessionStorage.removeItem(AUTHORS_SEARCH_STORAGE_KEY);
      }
    } catch {
      // ignore storage errors
    }
  }, [searchQuery]);

  // Single live subscription reusing existing published books & active categories metadata
  useEffect(() => {
    let active = true;
    const unsubscribeBooks = subscribePublishedBooks(
      (nextBooks) => {
        if (!active) return;
        setLoadError(false);
        setBooks(nextBooks);
      },
      () => {
        if (!active) return;
        setLoadError(true);
        setBooks([]);
      }
    );
    const unsubscribeCats = subscribeCategories(
      (nextCats) => {
        if (!active) return;
        setCategories(nextCats);
      },
      { activeOnly: true }
    );
    return () => {
      active = false;
      unsubscribeBooks();
      unsubscribeCats();
    };
  }, []);

  // Restore scroll position when returning from an author's book listing
  useEffect(() => {
    if (authors === null) return;
    try {
      const savedY = sessionStorage.getItem(AUTHORS_SCROLL_STORAGE_KEY);
      if (savedY !== null) {
        sessionStorage.removeItem(AUTHORS_SCROLL_STORAGE_KEY);
        const y = Number(savedY);
        if (Number.isFinite(y) && y > 0) {
          window.requestAnimationFrame(() => {
            window.scrollTo({ top: y, behavior: 'auto' });
          });
          return;
        }
      }
    } catch {
      // ignore storage errors
    }
    window.scrollTo(0, 0);
  }, [authors === null]);

  const filteredAuthors = useMemo(
    () => (authors ? filterAuthors(authors, debouncedQuery) : []),
    [authors, debouncedQuery]
  );

  const handleBack = () => {
    try {
      sessionStorage.removeItem(AUTHORS_SEARCH_STORAGE_KEY);
      sessionStorage.removeItem(AUTHORS_SCROLL_STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  const handleAuthorNavigate = () => {
    try {
      sessionStorage.setItem(AUTHORS_SCROLL_STORAGE_KEY, String(Math.round(window.scrollY)));
    } catch {
      // ignore storage errors
    }
  };

  return (
    <div
      className={`min-h-[calc(100dvh-52px)] w-full bg-[#F5F7FA] pb-[calc(88px+env(safe-area-inset-bottom))] transition-opacity duration-200 ease-out dark:bg-[#0B1526] md:pb-10 ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="mx-auto w-full max-w-[680px]">
        {/* Clean Title Section — Back Arrow + লেখক */}
        <div className="flex h-12 items-center gap-1 px-4">
          <button
            type="button"
            onClick={handleBack}
            aria-label="পিছনে ফিরে যান"
            className="-ml-2.5 inline-flex h-11 w-11 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[#12263D] transition-colors hover:bg-[#E2E8F0]/70 active:scale-95 dark:text-[#F1F5F9] dark:hover:bg-white/10"
          >
            <ArrowLeft className="h-[22px] w-[22px]" strokeWidth={2.2} />
          </button>
          <h1 className="min-w-0 truncate text-[22px] font-bold leading-[1.25] text-[#12263D] dark:text-[#F1F5F9]">
            লেখক
          </h1>
        </div>

        {/* Clean Author Search Bar (no filter icon, filter button, or sort button) */}
        <div className="mx-4 mt-2">
          <div className="flex h-[46px] items-center rounded-[24px] border border-[#E2E8F0] bg-[#FFFFFF] px-[14px] focus-within:border-[#12263D]/35 dark:border-[#24395A] dark:bg-[#13223A] dark:focus-within:border-[#F4C542]/50">
            <Search
              className="h-5 w-5 shrink-0 text-[#64748B] dark:text-[#94A3B8]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="লেখক খুঁজুন..."
              aria-label="লেখক খুঁজুন"
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent pl-2.5 text-[14px] text-[#12263D] placeholder:text-[#64748B] focus:outline-none dark:text-[#F1F5F9] dark:placeholder:text-[#94A3B8]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="সার্চ মুছে ফেলুন"
                className="-mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#12263D] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-4 w-4" strokeWidth={2} />
              </button>
            )}
          </div>
        </div>

        {/* Compact Vertical Author List */}
        {authors === null ? (
          <ul
            aria-busy="true"
            aria-label="লেখক তালিকা লোড হচ্ছে"
            className="mx-4 mt-3 space-y-2"
          >
            {[1, 2, 3, 4, 5].map((i) => (
              <li
                key={i}
                className="flex min-h-[76px] items-center gap-3 rounded-[12px] border border-[#E5E7EB] bg-[#FFFFFF] p-3 dark:border-[#24395A] dark:bg-[#13223A]"
              >
                <div className="mb-skeleton h-12 w-12 shrink-0 rounded-full" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="mb-skeleton h-4 w-2/3 rounded" />
                  <div className="mb-skeleton h-3 w-1/3 rounded" />
                </div>
              </li>
            ))}
          </ul>
        ) : filteredAuthors.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <p className="text-[15px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              কোনো লেখক পাওয়া যায়নি।
            </p>
          </div>
        ) : (
          <ul aria-label="লেখক তালিকা" className="mx-4 mt-3 space-y-2">
            {filteredAuthors.map((author) => (
              <li key={author.key}>
                <Link
                  to={getAuthorBooksUrl(author)}
                  onClick={handleAuthorNavigate}
                  className="flex min-h-[76px] w-full items-center gap-3 rounded-[12px] border border-[#E5E7EB] bg-[#FFFFFF] p-3 transition-colors duration-150 hover:bg-[#F8FAFC] active:bg-[#F1F5F9] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12263D] dark:border-[#24395A] dark:bg-[#13223A] dark:hover:bg-[#182B47] dark:active:bg-[#1E3352] dark:focus-visible:outline-[#F4C542]"
                >
                  <AuthorAvatar author={author} />

                  <span className="min-w-0 flex-1">
                    <span className="line-clamp-2 block text-[17px] font-semibold leading-[1.3] text-[#12263D] dark:text-[#F1F5F9]">
                      {author.name}
                    </span>
                    {author.categoryLabel && (
                      <span className="mt-0.5 block truncate text-[13px] font-normal leading-[1.3] text-[#64748B] dark:text-[#94A3B8]">
                        {author.categoryLabel}
                      </span>
                    )}
                    {!loadError && author.bookCount > 0 && (
                      <span className="mt-0.5 block text-[12px] font-normal leading-[1.3] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                        {toBengaliNumber(author.bookCount)}টি বই
                      </span>
                    )}
                  </span>

                  <ChevronRight
                    className="h-[18px] w-[18px] shrink-0 text-[#64748B] dark:text-[#94A3B8]"
                    strokeWidth={2}
                    aria-hidden="true"
                  />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

import { ArrowLeft, ChevronRight, FolderOpen, Search, X } from 'lucide-react';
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
  computeDynamicCategoryBookCounts,
  filterCategoriesByQuery,
} from '../utils/categories.ts';
import {
  getCategorySoftBg,
  normalizeCategoryColor,
  renderCategoryIcon,
} from '../utils/categoryIcons.tsx';
import { toBengaliNumber } from '../utils/format.ts';

export function Categories() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [categories, setCategories] = useState<Category[]>(
    () => getCachedActiveCategories() ?? []
  );
  const [loadingCats, setLoadingCats] = useState<boolean>(
    () => !getCachedActiveCategories()
  );
  const [books, setBooks] = useState<Book[] | null>(() => getCachedPublishedBooks());
  const [catError, setCatError] = useState(false);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedQuery(searchQuery), 250);
    return () => window.clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'বিষয়ভিত্তিক বই — MOBILE BOI';
    const raf = window.requestAnimationFrame(() => setEntered(true));
    return () => {
      window.cancelAnimationFrame(raf);
      document.title = 'MOBILE BOI — জ্ঞানের জগৎ, এখন আপনার হাতে';
    };
  }, []);

  // Live subscription to active dynamic categories from Firebase RTDB
  useEffect(() => {
    let active = true;
    const unsubCats = subscribeCategories(
      (list) => {
        if (!active) return;
        setCategories(list);
        setCatError(false);
        setLoadingCats(false);
      },
      {
        activeOnly: true,
        onError: () => {
          if (!active) return;
          setCatError(true);
          setLoadingCats(false);
        },
      }
    );

    const unsubBooks = subscribePublishedBooks(
      (nextBooks) => {
        if (!active) return;
        setBooks(nextBooks);
      },
      () => {
        if (!active) return;
        setBooks(null);
      }
    );

    return () => {
      active = false;
      unsubCats();
      unsubBooks();
    };
  }, []);

  const counts = useMemo<Record<string, number> | null>(() => {
    if (!books) return null;
    return computeDynamicCategoryBookCounts(books, categories, { publishedOnly: true });
  }, [books, categories]);

  const filteredCategories = useMemo(
    () => filterCategoriesByQuery(categories, debouncedQuery),
    [categories, debouncedQuery]
  );

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div
      className={`min-h-[calc(100dvh-52px)] w-full bg-[#F5F7FA] pb-[calc(88px+env(safe-area-inset-bottom))] transition-opacity duration-200 ease-out dark:bg-[#0B1526] md:pb-10 ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="mx-auto w-full max-w-[680px]">
        {/* Clean Title Section — Back Arrow + বিষয়ভিত্তিক বই */}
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
            বিষয়ভিত্তিক বই
          </h1>
        </div>

        {/* Clean Category Search Bar */}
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
              placeholder="বিষয় খুঁজুন..."
              aria-label="বিষয় খুঁজুন"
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

        {/* Vertical Dynamic Category List */}
        {loadingCats ? (
          <div className="mt-3 divide-y divide-[#E5E7EB] dark:divide-[#24395A]">
            {[1, 2, 3, 4].map((idx) => (
              <div key={idx} className="flex items-center gap-3 px-4 py-3">
                <div className="mb-skeleton h-[46px] w-[46px] shrink-0 rounded-[14px]" />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="mb-skeleton h-4 w-2/5 rounded" />
                  <div className="mb-skeleton h-3 w-16 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : catError ? (
          <div className="px-4 py-14 text-center">
            <p className="text-[15px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              বিভাগের তালিকা এই মুহূর্তে লোড করা যায়নি।
            </p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E2E8F0]/60 text-[#64748B] dark:bg-[#13223A] dark:text-[#94A3B8]">
              <FolderOpen className="h-6 w-6" strokeWidth={1.8} />
            </div>
            <p className="mt-3 text-[15px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              {categories.length === 0
                ? 'এখনো কোনো সক্রিয় বিভাগ যুক্ত হয়নি।'
                : 'কোনো বিষয় পাওয়া যায়নি।'}
            </p>
          </div>
        ) : (
          <ul
            aria-label="বিষয় তালিকা"
            className="mt-2.5 divide-y divide-[#E5E7EB] dark:divide-[#24395A]"
          >
            {filteredCategories.map((cat) => {
              const count = counts ? counts[cat.id] ?? 0 : null;
              const safeColor = normalizeCategoryColor(cat.color);
              return (
                <li key={cat.id}>
                  <Link
                    to={`/explore?category=${encodeURIComponent(cat.slug || cat.id)}`}
                    className="flex min-h-[68px] w-full items-center gap-3 px-4 py-[10px] transition-colors duration-150 hover:bg-black/[0.02] active:bg-black/[0.045] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#12263D] dark:hover:bg-white/[0.03] dark:active:bg-white/[0.05] dark:focus-visible:outline-[#F4C542]"
                  >
                    <span
                      className="flex h-[46px] w-[46px] shrink-0 items-center justify-center overflow-hidden rounded-[14px]"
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
                        renderCategoryIcon(cat.icon, 'h-[22px] w-[22px]')
                      )}
                    </span>

                    <span
                      aria-hidden="true"
                      className="h-[30px] w-[2px] shrink-0 rounded-full"
                      style={{ backgroundColor: safeColor }}
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px] font-bold leading-[1.35] text-[#12263D] dark:text-[#F1F5F9]">
                        {cat.name}
                      </span>
                      {count !== null && (
                        <span className="mt-0.5 block text-[13px] font-normal leading-[1.3] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                          {toBengaliNumber(count)}টি বই
                        </span>
                      )}
                    </span>

                    <span
                      aria-hidden="true"
                      className="flex h-[28px] w-[28px] shrink-0 items-center justify-center rounded-full bg-[#EEF2F6] text-[#64748B] dark:bg-[#1A2F4D] dark:text-[#94A3B8]"
                    >
                      <ChevronRight className="h-[18px] w-[18px]" strokeWidth={2} />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}

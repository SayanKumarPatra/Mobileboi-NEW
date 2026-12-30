import { ArrowLeft, BookOpen, FolderOpen, Search, X } from 'lucide-react';
import { type CSSProperties, useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState.tsx';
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
  normalizeCategoryName,
} from '../utils/categories.ts';
import {
  getCategorySoftBg,
  normalizeCategoryColor,
  renderCategoryIcon,
} from '../utils/categoryIcons.tsx';
import { formatNumberByLang } from '../utils/format.ts';

interface CategoryCardPalette {
  iconColor: string;
  gradientRight: string;
  borderColor: string;
  darkTint: string;
  darkBorder: string;
}

const REFERENCE_CATEGORY_PALETTES: Array<{
  keys: string[];
  iconColor: string;
  gradientRight: string;
}> = [
  {
    keys: ['প্রোগ্রামিং', 'programming'],
    iconColor: '#9333EA',
    gradientRight: '#E9D5FF',
  },
  {
    keys: ['ওয়েব ডেভেলপমেন্ট', 'ওয়েব ডেভেলপমেন্ট', 'web-development', 'web development'],
    iconColor: '#F59E0B',
    gradientRight: '#FFEDD5',
  },
  {
    keys: ['ডেটা সায়েন্স', 'ডেটা সায়েন্স', 'data-science', 'data science'],
    iconColor: '#16A34A',
    gradientRight: '#D1FAE5',
  },
  {
    keys: ['আইটি ও সফটওয়্যার', 'আইটি ও সফটওয়্যার', 'it-software', 'it & software'],
    iconColor: '#1689F5',
    gradientRight: '#DBEAFE',
  },
  {
    keys: ['শিক্ষা ও ক্যারিয়ার', 'শিক্ষা ও ক্যারিয়ার', 'education-career', 'education'],
    iconColor: '#EC4899',
    gradientRight: '#FCE7F3',
  },
  {
    keys: ['অন্যান্য বিষয়', 'অন্যান্য বিষয়', 'others', 'other'],
    iconColor: '#7C3AED',
    gradientRight: '#EDE9FE',
  },
];

function hexToRgba(hex: string, alpha: number): string {
  const safe = normalizeCategoryColor(hex);
  const r = Number.parseInt(safe.slice(1, 3), 16);
  const g = Number.parseInt(safe.slice(3, 5), 16);
  const b = Number.parseInt(safe.slice(5, 7), 16);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function getCategoryCardPalette(cat: Category): CategoryCardPalette {
  const normName = normalizeCategoryName(cat.name);
  const normSlug = (cat.slug || '').trim().toLowerCase();
  const normId = (cat.id || '').trim().toLowerCase();

  const matched = REFERENCE_CATEGORY_PALETTES.find((entry) =>
    entry.keys.some((key) => {
      const nk = normalizeCategoryName(key);
      return normName === nk || normSlug === key || normId === key;
    })
  );

  if (matched) {
    return {
      iconColor: matched.iconColor,
      gradientRight: matched.gradientRight,
      borderColor: hexToRgba(matched.iconColor, 0.18),
      darkTint: hexToRgba(matched.iconColor, 0.24),
      darkBorder: hexToRgba(matched.iconColor, 0.34),
    };
  }

  const fallbackColor = normalizeCategoryColor(cat.color);
  return {
    iconColor: fallbackColor,
    gradientRight: getCategorySoftBg(fallbackColor, 0.16),
    borderColor: hexToRgba(fallbackColor, 0.18),
    darkTint: hexToRgba(fallbackColor, 0.24),
    darkBorder: hexToRgba(fallbackColor, 0.34),
  };
}

export function Categories() {
  const navigate = useNavigate();
  const { language } = useAppState();
  const isEn = language === 'en';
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
    document.title = isEn ? 'Categories — MOBILE BOI' : 'বিষয়ভিত্তিক বই — MOBILE BOI';
    const raf = window.requestAnimationFrame(() => setEntered(true));
    return () => {
      window.cancelAnimationFrame(raf);
      document.title = isEn
        ? 'MOBILE BOI — World of Knowledge in Your Hands'
        : 'MOBILE BOI — জ্ঞানের জগৎ, এখন আপনার হাতে';
    };
  }, [isEn]);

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
      className={`w-full overflow-x-clip bg-[#F5F7FA] pt-0.5 pb-4 transition-opacity duration-200 ease-out dark:bg-[#0B1526] md:pb-6 ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="mx-auto w-full max-w-[680px]">
        {/* Clean Compact Title Section — Back Arrow + বিষয়ভিত্তিক বই */}
        <div className="flex h-10 items-center gap-0.5 px-3 min-[390px]:px-3.5 sm:px-4">
          <button
            type="button"
            onClick={handleBack}
            aria-label={isEn ? 'Go back' : 'পিছনে ফিরে যান'}
            className="-ml-2 inline-flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[#12263D] transition-colors hover:bg-[#E2E8F0]/70 active:scale-95 dark:text-[#F1F5F9] dark:hover:bg-white/10"
          >
            <ArrowLeft className="h-[20px] w-[20px]" strokeWidth={2.2} />
          </button>
          <h1 className="min-w-0 truncate text-[19px] font-bold leading-[1.2] text-[#12263D] sm:text-[20px] dark:text-[#F1F5F9]">
            {isEn ? 'Categories' : 'বিষয়ভিত্তিক বই'}
          </h1>
        </div>

        {/* Clean Compact Category Search Bar */}
        <div className="mx-3 mt-1 min-[390px]:mx-3.5 sm:mx-4">
          <div className="flex h-[40px] items-center rounded-[20px] border border-[#E2E8F0] bg-[#FFFFFF] px-3 focus-within:border-[#12263D]/35 dark:border-[#24395A] dark:bg-[#13223A] dark:focus-within:border-[#F4C542]/50">
            <Search
              className="h-[17px] w-[17px] shrink-0 text-[#64748B] dark:text-[#94A3B8]"
              strokeWidth={2}
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isEn ? 'Search categories...' : 'বিষয় খুঁজুন...'}
              aria-label={isEn ? 'Search categories' : 'বিষয় খুঁজুন'}
              autoComplete="off"
              className="min-w-0 flex-1 bg-transparent pl-2 text-[13.5px] text-[#12263D] placeholder:text-[#64748B] focus:outline-none dark:text-[#F1F5F9] dark:placeholder:text-[#94A3B8]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label={isEn ? 'Clear search' : 'সার্চ মুছে ফেলুন'}
                className="-mr-1 inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#12263D] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
              >
                <X className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            )}
          </div>
        </div>

        {/* Two-Column Flat Compact Gradient Category Grid */}
        {loadingCats ? (
          <div className="mt-2.5 grid grid-cols-2 gap-[7px] px-3 sm:gap-[8px] min-[390px]:px-3.5 sm:px-4">
            {[1, 2, 3, 4, 5, 6].map((idx) => (
              <div
                key={idx}
                className="flex min-h-[48px] items-center gap-[6px] rounded-[11px] border border-[#E2E8F0] bg-white px-2 py-1.5 min-[390px]:px-2.5 dark:border-[#24395A] dark:bg-[#13223A]"
              >
                <div className="mb-skeleton h-[28px] w-[28px] shrink-0 rounded-[7px] min-[360px]:h-[30px] min-[360px]:w-[30px]" />
                <div className="h-[24px] w-px shrink-0 bg-[#E2E8F0] dark:bg-[#24395A]" />
                <div className="min-w-0 flex-1 space-y-1">
                  <div className="mb-skeleton h-3 w-4/5 rounded" />
                  <div className="mb-skeleton h-2.5 w-10 rounded" />
                </div>
              </div>
            ))}
          </div>
        ) : catError ? (
          <div className="px-4 py-10 text-center">
            <p className="text-[14px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              {isEn
                ? 'Could not load categories right now.'
                : 'বিভাগের তালিকা এই মুহূর্তে লোড করা যায়নি।'}
            </p>
          </div>
        ) : filteredCategories.length === 0 ? (
          <div className="px-4 py-10 text-center">
            <div className="mx-auto flex h-11 w-11 items-center justify-center rounded-2xl bg-[#E2E8F0]/60 text-[#64748B] dark:bg-[#13223A] dark:text-[#94A3B8]">
              <FolderOpen className="h-5 w-5" strokeWidth={1.8} />
            </div>
            <p className="mt-2.5 text-[14px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              {categories.length === 0
                ? isEn
                  ? 'No active categories added yet.'
                  : 'এখনো কোনো সক্রিয় বিভাগ যুক্ত হয়নি।'
                : isEn
                  ? 'No categories found.'
                  : 'কোনো বিষয় পাওয়া যায়নি।'}
            </p>
          </div>
        ) : (
          <ul
            aria-label={isEn ? 'Categories list' : 'বিষয় তালিকা'}
            className="mt-2.5 grid grid-cols-2 gap-[7px] px-3 sm:gap-[8px] min-[390px]:px-3.5 sm:px-4"
          >
            {filteredCategories.map((cat) => {
              const count = counts ? counts[cat.id] ?? 0 : null;
              const palette = getCategoryCardPalette(cat);
              const isLongTitle = cat.name.trim().length >= 13;
              const cardVars = {
                '--cat-right': palette.gradientRight,
                '--cat-border': palette.borderColor,
                '--cat-dark-right': palette.darkTint,
                '--cat-dark-border': palette.darkBorder,
              } as CSSProperties;

              return (
                <li key={cat.id} className="min-w-0">
                  <Link
                    to={`/explore?category=${encodeURIComponent(cat.slug || cat.id)}`}
                    style={cardVars}
                    className="flex h-full min-h-[48px] w-full items-center gap-[6px] rounded-[11px] border border-[var(--cat-border)] bg-[linear-gradient(90deg,#FFFFFF_0%,#FFFFFF_14%,var(--cat-right)_100%)] px-2 py-1.5 transition-transform duration-150 ease-out active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#12263D] min-[390px]:gap-[7px] min-[390px]:px-2.5 dark:border-[var(--cat-dark-border)] dark:bg-[linear-gradient(90deg,#13223A_0%,var(--cat-dark-right)_100%)] dark:focus-visible:outline-[#F4C542]"
                  >
                    <span
                      className="flex h-[28px] w-[28px] shrink-0 items-center justify-center overflow-hidden rounded-[7px] text-white min-[360px]:h-[30px] min-[360px]:w-[30px]"
                      style={{ backgroundColor: palette.iconColor }}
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
                        renderCategoryIcon(
                          cat.icon,
                          'h-[15px] w-[15px] min-[360px]:h-[16px] min-[360px]:w-[16px]'
                        )
                      )}
                    </span>

                    <span
                      aria-hidden="true"
                      className="h-[24px] w-px shrink-0 bg-[#64748B]/30 dark:bg-[#94A3B8]/25"
                    />

                    <span className="flex min-w-0 flex-1 flex-col justify-center">
                      <span
                        className={`block break-words font-semibold leading-[1.2] tracking-[-0.01em] text-[#0F172A] dark:text-[#F1F5F9] ${
                          isLongTitle
                            ? 'text-[10.75px] min-[360px]:text-[11.25px] min-[390px]:text-[12px] sm:text-[12.5px]'
                            : 'text-[12px] min-[360px]:text-[12.5px] min-[390px]:text-[13px] sm:text-[13.5px]'
                        }`}
                      >
                        {cat.name}
                      </span>
                      {count !== null && (
                        <span className="mt-[1px] inline-flex items-center gap-1 text-[10px] font-normal leading-[1.2] text-[#64748B] tabular-nums min-[360px]:text-[10.5px] min-[390px]:text-[11px] sm:text-[11.5px] dark:text-[#94A3B8]">
                          <BookOpen
                            className="h-[10px] w-[10px] shrink-0 text-[#64748B] min-[390px]:h-[10.5px] min-[390px]:w-[10.5px] dark:text-[#94A3B8]"
                            strokeWidth={1.85}
                            aria-hidden="true"
                          />
                          <span>
                            {formatNumberByLang(count, language)}{' '}
                            {isEn ? (count === 1 ? 'book' : 'books') : 'টি বই'}
                          </span>
                        </span>
                      )}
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

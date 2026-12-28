import {
  ArrowLeft,
  BarChart3,
  BookOpen,
  ChevronRight,
  Code2,
  GraduationCap,
  Layers,
  Search,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { subscribePublishedBooks } from '../services/api.ts';
import {
  computeCategoryBookCounts,
  filterSubjectCategories,
  type SubjectCategoryId,
} from '../utils/categories.ts';
import { toBengaliNumber } from '../utils/format.ts';

/** Crisp Monitor-with-Code icon matching the existing Homepage Web Development shortcut. */
function MonitorCodeIcon({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.9}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      <rect x="2.5" y="3.5" width="19" height="13" rx="2.2" />
      <path d="M8.5 20.5h7" />
      <path d="M12 16.5v4" />
      <path d="M10.1 8.1L8.3 10l1.8 1.9" />
      <path d="M13.9 8.1L15.7 10l-1.8 1.9" />
    </svg>
  );
}

const ICON_BOX_CLASSES: Record<SubjectCategoryId, string> = {
  programming: 'bg-[#F3E8FF] text-[#9333EA] dark:bg-[#9333EA]/20 dark:text-[#D8B4FE]',
  'web-development': 'bg-[#E0F2FE] text-[#0284C7] dark:bg-[#0284C7]/20 dark:text-[#7DD3FC]',
  'data-science': 'bg-[#EDE9FE] text-[#7C3AED] dark:bg-[#7C3AED]/20 dark:text-[#C4B5FD]',
  'it-software': 'bg-[#FFF1E6] text-[#EA580C] dark:bg-[#EA580C]/20 dark:text-[#FDBA74]',
  'education-career': 'bg-[#DCFCE7] text-[#16A34A] dark:bg-[#16A34A]/20 dark:text-[#86EFAC]',
  others: 'bg-[#FCE7F3] text-[#DB2777] dark:bg-[#DB2777]/20 dark:text-[#F9A8D4]',
};

const ACCENT_LINE_CLASSES: Record<SubjectCategoryId, string> = {
  programming: 'bg-[#9333EA]',
  'web-development': 'bg-[#0284C7]',
  'data-science': 'bg-[#7C3AED]',
  'it-software': 'bg-[#EA580C]',
  'education-career': 'bg-[#16A34A]',
  others: 'bg-[#DB2777]',
};

function renderCategoryIcon(id: SubjectCategoryId) {
  switch (id) {
    case 'programming':
      return <Code2 className="h-[22px] w-[22px]" strokeWidth={2.05} aria-hidden="true" />;
    case 'web-development':
      return <MonitorCodeIcon className="h-[22px] w-[22px]" />;
    case 'data-science':
      return <BarChart3 className="h-[22px] w-[22px]" strokeWidth={2.05} aria-hidden="true" />;
    case 'it-software':
      return <Layers className="h-[22px] w-[22px]" strokeWidth={2} aria-hidden="true" />;
    case 'education-career':
      return <GraduationCap className="h-[22px] w-[22px]" strokeWidth={2} aria-hidden="true" />;
    case 'others':
      return <BookOpen className="h-[22px] w-[22px]" strokeWidth={2} aria-hidden="true" />;
  }
}

export function Categories() {
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [counts, setCounts] = useState<Record<SubjectCategoryId, number> | null>(null);
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = 'বিষয়ভিত্তিক বই — MOBILE BOI';
    const raf = window.requestAnimationFrame(() => setEntered(true));
    return () => {
      window.cancelAnimationFrame(raf);
      document.title = 'MOBILE BOI — জ্ঞানের জগৎ, এখন আপনার হাতে';
    };
  }, []);

  // Single live subscription reusing existing published books metadata (no per-category requests)
  useEffect(() => {
    let active = true;
    const unsubscribe = subscribePublishedBooks(
      (books) => {
        if (!active) return;
        setCounts(computeCategoryBookCounts(books));
      },
      () => {
        if (!active) return;
        // Hide counts honestly on DB error — never display fabricated or stale fallback numbers
        setCounts(null);
      }
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const filteredCategories = useMemo(
    () => filterSubjectCategories(searchQuery),
    [searchQuery]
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

        {/* Slim Official Banner — 65:12 (390×72 on 390px viewport), rounded top corners only, seamless 12px bottom fade */}
        <div className="relative m-0 aspect-[65/12] w-full overflow-hidden rounded-t-[16px] rounded-b-none bg-[#002855]">
          <picture className="block h-full w-full">
            <source
              srcSet="/assets/aistudio/categories-banner-780.webp 780w, /assets/aistudio/categories-banner.webp 1170w"
              sizes="(max-width: 680px) 100vw, 680px"
              type="image/webp"
            />
            <img
              src="/assets/aistudio/categories-banner.webp"
              alt="বিষয়ভিত্তিক বই — আপনার পছন্দের বিষয় বেছে বই পড়ুন"
              width={1170}
              height={216}
              loading="eager"
              fetchPriority="high"
              decoding="async"
              draggable={false}
              className="block h-full w-full select-none object-cover object-right"
            />
          </picture>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-3 bg-gradient-to-t from-[#F5F7FA] to-transparent dark:from-[#0B1526]"
          />
        </div>

        {/* Clean Category Search Bar (no filter icon or filter button) */}
        <div className="mx-4 mt-3">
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

        {/* Vertical Category List */}
        {filteredCategories.length === 0 ? (
          <div className="px-4 py-14 text-center">
            <p className="text-[15px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              কোনো বিষয় পাওয়া যায়নি।
            </p>
          </div>
        ) : (
          <ul
            aria-label="বিষয় তালিকা"
            className="mt-2.5 divide-y divide-[#E5E7EB] dark:divide-[#24395A]"
          >
            {filteredCategories.map((cat) => {
              const count = counts ? counts[cat.id] : null;
              return (
                <li key={cat.id}>
                  <Link
                    to={`/explore?category=${encodeURIComponent(cat.id)}`}
                    className="flex min-h-[68px] w-full items-center gap-3 px-4 py-[10px] transition-colors duration-150 hover:bg-black/[0.02] active:bg-black/[0.045] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[#12263D] dark:hover:bg-white/[0.03] dark:active:bg-white/[0.05] dark:focus-visible:outline-[#F4C542]"
                  >
                    <span
                      className={`flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-[14px] ${ICON_BOX_CLASSES[cat.id]}`}
                    >
                      {renderCategoryIcon(cat.id)}
                    </span>

                    <span
                      aria-hidden="true"
                      className={`h-[30px] w-[2px] shrink-0 rounded-full ${ACCENT_LINE_CLASSES[cat.id]}`}
                    />

                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-[17px] font-bold leading-[1.35] text-[#12263D] dark:text-[#F1F5F9]">
                        {cat.label}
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

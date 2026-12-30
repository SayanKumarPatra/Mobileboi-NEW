import { Bookmark, BookOpen, Download } from 'lucide-react';
import { memo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../../hooks/useAppState.tsx';
import type { Book } from '../../types/index.ts';
import { formatNumberByLang } from '../../utils/format.ts';

interface BookCardProps {
  book: Book;
  variant?: 'grid' | 'horizontal' | 'carousel';
}

export const BookCard = memo(function BookCard({ book, variant = 'grid' }: BookCardProps) {
  const { savedSlugs, toggleSaved, language } = useAppState();
  const isEn = language === 'en';
  const cardRef = useRef<HTMLDivElement>(null);
  const rectRef = useRef<DOMRect | null>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const isSaved = savedSlugs.includes(book.slug);

  const handleBookmarkClick = (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();
    toggleSaved(book.slug);
  };

  const handlePointerEnter = () => {
    const el = cardRef.current;
    if (el) rectRef.current = el.getBoundingClientRect();
  };

  const handlePointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== 'mouse') return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    const el = cardRef.current;
    if (!el) return;
    const rect = rectRef.current ?? el.getBoundingClientRect();
    rectRef.current = rect;
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 4;
    const rotateX = (0.5 - y) * 4;
    el.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
  };

  const handlePointerLeave = () => {
    rectRef.current = null;
    const el = cardRef.current;
    if (el) el.style.transform = 'rotateX(0deg) rotateY(0deg)';
  };

  const detailUrl = `/book/${encodeURIComponent(book.slug)}`;
  const hasDownloads = typeof book.downloadsCount === 'number' && book.downloadsCount > 0;

  const cover = (className: string) => (
    <div
      className={`relative overflow-hidden rounded-[10px] border border-[#E2E8F0]/70 bg-[#F5F7FA] dark:border-[#24395A] dark:bg-[#0F1D32] ${className}`}
    >
      {!imgFailed && book.coverUrl ? (
        <img
          src={book.coverUrl}
          alt={`${book.title} — ${book.author}`}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          className="h-full w-full object-contain object-center transition-transform duration-200 ease-in-out group-hover:scale-[1.02]"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-[#E8EEF7]/60 p-3 text-center dark:bg-[#162742]">
          <BookOpen className="h-7 w-7 text-[#112440]/60 dark:text-[#94A3B8]" strokeWidth={1.75} />
          <span className="mt-2 line-clamp-2 text-[12px] font-semibold leading-[1.4] text-[#101828] dark:text-[#E2E8F0]">
            {book.title}
          </span>
        </div>
      )}
    </div>
  );

  const bookmarkButton = (extraClass: string) => (
    <button
      type="button"
      onClick={handleBookmarkClick}
      aria-pressed={isSaved}
      aria-label={
        isEn
          ? isSaved
            ? `Remove ${book.title} from saved`
            : `Save ${book.title}`
          : isSaved
            ? `${book.title} সংরক্ষিত থেকে সরান`
            : `${book.title} সংরক্ষিত করুন`
      }
      title={
        isEn
          ? isSaved
            ? 'Remove from saved'
            : 'Save book'
          : isSaved
            ? 'সংরক্ষিত থেকে সরান'
            : 'সংরক্ষিত করুন'
      }
      className={`inline-flex shrink-0 items-center justify-center rounded-full transition-all duration-150 active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#112440] ${
        isSaved
          ? 'bg-[#112440] text-[#F4C542] shadow-[0_2px_6px_rgba(17,36,64,0.28)] dark:bg-[#F4C542] dark:text-[#0B192C]'
          : 'border border-[#E2E8F0]/90 bg-white/90 text-[#334155] shadow-[0_2px_6px_rgba(15,23,42,0.12)] backdrop-blur-sm hover:bg-white hover:text-[#112440] dark:border-white/15 dark:bg-[#0F1D32]/85 dark:text-[#E2E8F0] dark:hover:bg-[#162B49]'
      } ${extraClass}`}
    >
      <Bookmark
        className="h-[13.5px] w-[13.5px] sm:h-[15px] sm:w-[15px]"
        strokeWidth={2}
        fill={isSaved ? 'currentColor' : 'none'}
      />
    </button>
  );

  if (variant === 'horizontal') {
    return (
      <article className="mb-card group flex min-w-0 items-start gap-2.5 rounded-[13px] p-2.5 sm:items-center sm:gap-4 sm:rounded-[16px] sm:p-4">
        <Link
          to={detailUrl}
          className="shrink-0 rounded-[9px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#112440]"
          aria-label={book.title}
        >
          {cover('aspect-[3/4] w-[62px] sm:aspect-[2/3] sm:w-[96px]')}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col">
          <div className="flex items-start justify-between gap-2">
            <h3 className="line-clamp-2 min-w-0 flex-1 text-[13.5px] font-bold leading-[1.35] text-[#101828] sm:text-[16.5px] dark:text-white">
              <Link to={detailUrl} className="hover:text-[#233C5E] dark:hover:text-[#F4C542]">
                {book.title}
              </Link>
            </h3>
            {bookmarkButton('h-7 w-7 sm:h-8 sm:w-8')}
          </div>
          <p className="mt-0.5 truncate text-[11.5px] leading-[1.35] text-[#64748B] sm:text-[13.5px] dark:text-[#94A3B8]">
            {book.author}
          </p>
          {book.description && (
            <p className="mt-1 line-clamp-2 text-[11.5px] leading-[1.45] text-[#64748B] sm:mt-1.5 sm:text-[13px] dark:text-[#94A3B8]">
              {book.description}
            </p>
          )}
          {hasDownloads && (
            <p className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#64748B] tabular-nums sm:mt-1.5 sm:text-[12px] dark:text-[#94A3B8]">
              <Download className="h-3 w-3 shrink-0 sm:h-3.5 sm:w-3.5" strokeWidth={1.85} />
              <span>
                {formatNumberByLang(book.downloadsCount!, language)}{' '}
                {isEn ? 'downloads' : 'ডাউনলোড'}
              </span>
            </p>
          )}
          <div className="mt-2 flex flex-wrap items-center gap-1.5 sm:mt-3 sm:gap-2">
            <Link
              to={`/read/${encodeURIComponent(book.slug)}`}
              className="inline-flex min-h-[34px] items-center justify-center gap-1 rounded-[10px] bg-[#112440] px-3 py-1.5 text-[12px] font-semibold whitespace-nowrap text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97] sm:min-h-[40px] sm:gap-1.5 sm:rounded-[12px] sm:px-4 sm:py-2 sm:text-[13px]"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0 sm:h-4 sm:w-4" strokeWidth={1.9} />
              <span>{isEn ? 'Read Book' : 'বই পড়ুন'}</span>
            </Link>
            <Link
              to={detailUrl}
              className="inline-flex min-h-[34px] items-center justify-center rounded-[10px] border border-[#E2E8F0] px-2.5 py-1.5 text-[12px] font-medium whitespace-nowrap text-[#101828] transition-all duration-150 hover:bg-[#F5F7FA] active:scale-[0.97] sm:min-h-[40px] sm:rounded-[12px] sm:px-3.5 sm:py-2 sm:text-[13px] dark:border-[#24395A] dark:text-[#E2E8F0] dark:hover:bg-white/10"
            >
              {isEn ? 'Details' : 'বিস্তারিত'}
            </Link>
          </div>
        </div>
      </article>
    );
  }

  return (
    <div
      className={
        variant === 'carousel'
          ? 'w-[30.5vw] min-w-[104px] max-w-[126px] shrink-0 sm:w-[168px] sm:max-w-none'
          : 'tilt-stage h-full min-w-0'
      }
      onPointerEnter={variant === 'grid' ? handlePointerEnter : undefined}
      onPointerMove={variant === 'grid' ? handlePointerMove : undefined}
      onPointerLeave={variant === 'grid' ? handlePointerLeave : undefined}
    >
      <article
        ref={cardRef}
        className="mb-card tilt-inner group flex h-full min-w-0 flex-col rounded-[11px] p-1.5 active:scale-[0.98] sm:rounded-[14px] sm:p-2.5"
      >
        <div className="relative">
          <Link
            to={detailUrl}
            className="block rounded-[8px] sm:rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#112440]"
            aria-label={book.title}
          >
            {cover('aspect-[3/4] w-full sm:aspect-[2/3]')}
          </Link>
          {bookmarkButton('absolute top-1.5 right-1.5 z-10 h-[26px] w-[26px] sm:top-2 sm:right-2 sm:h-[30px] sm:w-[30px]')}
        </div>

        <div className="mt-1.5 flex flex-1 flex-col px-0.5 pb-0.5 sm:mt-2.5">
          <h3 className="line-clamp-2 text-[11.5px] font-semibold leading-[1.3] text-[#101828] sm:text-[15px] sm:leading-[1.42] dark:text-white">
            <Link to={detailUrl} className="hover:text-[#233C5E] dark:hover:text-[#F4C542]">
              {book.title}
            </Link>
          </h3>
          <p className="mt-0.5 line-clamp-1 text-[10.5px] leading-[1.3] text-[#64748B] sm:text-[12.5px] sm:leading-[1.45] dark:text-[#94A3B8]">
            {book.author}
          </p>
          {hasDownloads && (
            <p className="mt-auto inline-flex items-center gap-1 pt-1 text-[10px] leading-none text-[#64748B] tabular-nums sm:pt-1.5 sm:text-[11.5px] dark:text-[#94A3B8]">
              <Download className="h-2.5 w-2.5 shrink-0 sm:h-3 sm:w-3" strokeWidth={1.85} />
              <span>{formatNumberByLang(book.downloadsCount!, language)}</span>
            </p>
          )}
        </div>
      </article>
    </div>
  );
});

import { BookOpen, Download } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Book } from '../../types/index.ts';
import { toBengaliNumber } from '../../utils/format.ts';

interface BookCardProps {
  book: Book;
  variant?: 'grid' | 'horizontal' | 'carousel';
}

export function BookCard({ book, variant = 'grid' }: BookCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const [imgFailed, setImgFailed] = useState(false);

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
    const rect = el.getBoundingClientRect();
    const x = (event.clientX - rect.left) / rect.width;
    const y = (event.clientY - rect.top) / rect.height;
    const rotateY = (x - 0.5) * 4;
    const rotateX = (0.5 - y) * 4;
    el.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
  };

  const handlePointerLeave = () => {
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

  if (variant === 'horizontal') {
    return (
      <article className="mb-card group flex min-w-0 items-start gap-3.5 rounded-[16px] p-3.5 sm:items-center sm:gap-4 sm:p-4">
        <Link
          to={detailUrl}
          className="shrink-0 rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#112440]"
          aria-label={book.title}
        >
          {cover('aspect-[2/3] w-[78px] sm:w-[96px]')}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="line-clamp-2 text-[15.5px] font-bold leading-[1.42] text-[#101828] sm:text-[16.5px] dark:text-white">
            <Link to={detailUrl} className="hover:text-[#233C5E] dark:hover:text-[#F4C542]">
              {book.title}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-[13px] leading-[1.45] text-[#64748B] sm:text-[13.5px] dark:text-[#94A3B8]">
            {book.author}
          </p>
          {book.description && (
            <p className="mt-1.5 line-clamp-2 text-[12.5px] leading-[1.55] text-[#64748B] sm:text-[13px] dark:text-[#94A3B8]">
              {book.description}
            </p>
          )}
          {hasDownloads && (
            <p className="mt-1.5 inline-flex items-center gap-1 text-[12px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
              <Download className="h-3.5 w-3.5 shrink-0" strokeWidth={1.85} />
              <span>{toBengaliNumber(book.downloadsCount!)} ডাউনলোড</span>
            </p>
          )}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Link
              to={`/read/${encodeURIComponent(book.slug)}`}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-[12px] bg-[#112440] px-4 py-2 text-[13px] font-semibold whitespace-nowrap text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97]"
            >
              <BookOpen className="h-4 w-4 shrink-0" strokeWidth={1.9} />
              <span>বই পড়ুন</span>
            </Link>
            <Link
              to={detailUrl}
              className="inline-flex min-h-[40px] items-center justify-center rounded-[12px] border border-[#E2E8F0] px-3.5 py-2 text-[13px] font-medium whitespace-nowrap text-[#101828] transition-all duration-150 hover:bg-[#F5F7FA] active:scale-[0.97] dark:border-[#24395A] dark:text-[#E2E8F0] dark:hover:bg-white/10"
            >
              বিস্তারিত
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
          ? 'w-[42vw] min-w-[138px] max-w-[164px] shrink-0 sm:w-[168px]'
          : 'tilt-stage h-full min-w-0'
      }
      onPointerMove={variant === 'grid' ? handlePointerMove : undefined}
      onPointerLeave={variant === 'grid' ? handlePointerLeave : undefined}
    >
      <article
        ref={cardRef}
        className="mb-card tilt-inner group flex h-full min-w-0 flex-col rounded-[14px] p-2 active:scale-[0.98] sm:p-2.5"
      >
        <Link
          to={detailUrl}
          className="block rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#112440]"
          aria-label={book.title}
        >
          {cover('aspect-[2/3] w-full')}
        </Link>

        <div className="mt-2.5 flex flex-1 flex-col px-0.5 pb-0.5">
          <h3 className="line-clamp-2 text-[14px] font-semibold leading-[1.42] text-[#101828] sm:text-[15px] dark:text-white">
            <Link to={detailUrl} className="hover:text-[#233C5E] dark:hover:text-[#F4C542]">
              {book.title}
            </Link>
          </h3>
          <p className="mt-0.5 line-clamp-1 text-[12px] leading-[1.45] text-[#64748B] sm:text-[12.5px] dark:text-[#94A3B8]">
            {book.author}
          </p>
          {hasDownloads && (
            <p className="mt-auto pt-1.5 inline-flex items-center gap-1 text-[11.5px] leading-none text-[#64748B] tabular-nums dark:text-[#94A3B8]">
              <Download className="h-3 w-3 shrink-0" strokeWidth={1.85} />
              <span>{toBengaliNumber(book.downloadsCount!)}</span>
            </p>
          )}
        </div>
      </article>
    </div>
  );
}

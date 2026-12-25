import { BookOpen } from 'lucide-react';
import { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Book } from '../../types/index.ts';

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
    const rotateY = (x - 0.5) * 4.5;
    const rotateX = (0.5 - y) * 4.5;
    el.style.transform = `rotateX(${rotateX.toFixed(2)}deg) rotateY(${rotateY.toFixed(2)}deg)`;
  };

  const handlePointerLeave = () => {
    const el = cardRef.current;
    if (el) el.style.transform = 'rotateX(0deg) rotateY(0deg)';
  };

  const detailUrl = `/book/${encodeURIComponent(book.slug)}`;

  const cover = (className: string) => (
    <div className={`relative overflow-hidden rounded-xl bg-[#F1F5F9] dark:bg-[#0B1526] ${className}`}>
      {!imgFailed ? (
        <img
          src={book.coverUrl}
          alt={`${book.title} — ${book.author}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          onError={() => setImgFailed(true)}
        />
      ) : (
        <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#17365D]/15 to-[#E8EEF7] p-3 text-center">
          <BookOpen className="h-7 w-7 text-[#102447]/65" />
          <span className="mt-2 line-clamp-2 text-xs font-semibold text-[#0B192C]">
            {book.title}
          </span>
        </div>
      )}
    </div>
  );

  if (variant === 'horizontal') {
    return (
      <article className="mb-card group flex min-w-0 items-start gap-3 rounded-xl p-3 sm:items-center sm:gap-4 sm:p-4">
        <Link to={detailUrl} className="shrink-0 rounded-lg" aria-label={book.title}>
          {cover('aspect-[3/4] w-[78px] rounded-lg sm:w-[98px]')}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="line-clamp-2 text-[15px] font-semibold leading-[1.45] text-[#0B192C] sm:text-[16px] dark:text-white">
            <Link to={detailUrl} className="hover:text-[#17365D] dark:hover:text-[#C4A46B]">
              {book.title}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-[12.5px] leading-[1.45] text-[#64748B] sm:text-[13.5px] dark:text-[#94A3B8]">
            {book.author}
          </p>
          {book.description && (
            <p className="mt-1 line-clamp-2 text-xs leading-[1.55] text-[#64748B] sm:text-[13px] dark:text-[#94A3B8]">
              {book.description}
            </p>
          )}
          <div className="mt-2.5 flex flex-wrap items-center gap-2">
            <Link
              to={`/read/${encodeURIComponent(book.slug)}`}
              className="inline-flex min-h-[36px] items-center justify-center gap-1.5 rounded-lg bg-[#102447] px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#17365D] active:scale-[0.98] sm:min-h-[38px] sm:text-[13px]"
            >
              <BookOpen className="h-3.5 w-3.5 shrink-0" />
              <span>বই পড়ুন</span>
            </Link>
            <Link
              to={detailUrl}
              className="inline-flex min-h-[36px] items-center justify-center rounded-lg border border-[#E2E8F0] px-3 py-1.5 text-xs font-medium whitespace-nowrap text-[#0B192C] transition-colors hover:bg-[#F1F5F9] active:scale-[0.98] sm:min-h-[38px] sm:text-[13px] dark:border-[#24395A] dark:text-[#E2E8F0] dark:hover:bg-white/10"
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
      className={variant === 'carousel' ? 'w-[140px] shrink-0 sm:w-[164px]' : 'tilt-stage h-full min-w-0'}
      onPointerMove={variant === 'grid' ? handlePointerMove : undefined}
      onPointerLeave={variant === 'grid' ? handlePointerLeave : undefined}
    >
      <article
        ref={cardRef}
        className="mb-card tilt-inner group flex h-full min-w-0 flex-col rounded-xl p-2 sm:p-2.5"
      >
        <Link to={detailUrl} className="block rounded-lg" aria-label={book.title}>
          {cover('aspect-[3/4] w-full rounded-lg')}
        </Link>

        <div className="mt-2 flex flex-1 flex-col px-0.5 pb-0.5">
          <h3 className="line-clamp-2 text-[13.5px] font-semibold leading-[1.45] text-[#0B192C] sm:text-[14.5px] dark:text-white">
            <Link to={detailUrl} className="hover:text-[#17365D] dark:hover:text-[#C4A46B]">
              {book.title}
            </Link>
          </h3>
          <p className="mt-0.5 line-clamp-1 text-[12px] leading-[1.45] text-[#64748B] sm:text-[12.5px] dark:text-[#94A3B8]">
            {book.author}
          </p>
        </div>
      </article>
    </div>
  );
}

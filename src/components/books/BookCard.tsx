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
      <article className="mb-card group flex items-center gap-4 rounded-2xl p-3.5 sm:gap-5 sm:p-4">
        <Link to={detailUrl} className="shrink-0 rounded-xl" aria-label={book.title}>
          {cover('aspect-[3/4] w-[88px] sm:w-[106px]')}
        </Link>

        <div className="flex min-w-0 flex-1 flex-col">
          <h3 className="truncate text-[17px] font-bold leading-snug text-[#0B192C] dark:text-white">
            <Link to={detailUrl} className="hover:text-[#17365D] dark:hover:text-[#C4A46B]">
              {book.title}
            </Link>
          </h3>
          <p className="mt-0.5 truncate text-sm text-[#64748B] dark:text-[#94A3B8]">
            {book.author}
          </p>
          {book.description && (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#64748B] sm:text-sm dark:text-[#94A3B8]">
              {book.description}
            </p>
          )}
          <div className="mt-3 flex items-center gap-2">
            <Link
              to={`/read/${encodeURIComponent(book.slug)}`}
              className="inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl bg-[#102447] px-4 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#17365D] sm:text-sm"
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>বই পড়ুন</span>
            </Link>
            <Link
              to={detailUrl}
              className="inline-flex min-h-[40px] items-center justify-center rounded-xl border border-[#E2E8F0] px-3.5 py-2 text-xs font-semibold text-[#0B192C] transition-colors hover:bg-[#F1F5F9] dark:border-[#24395A] dark:text-[#E2E8F0] dark:hover:bg-white/10"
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
      className={variant === 'carousel' ? 'w-[144px] shrink-0 sm:w-[168px]' : 'tilt-stage h-full'}
      onPointerMove={variant === 'grid' ? handlePointerMove : undefined}
      onPointerLeave={variant === 'grid' ? handlePointerLeave : undefined}
    >
      <article
        ref={cardRef}
        className="mb-card tilt-inner group flex h-full flex-col rounded-2xl p-2.5 sm:p-3"
      >
        <Link to={detailUrl} className="block rounded-xl" aria-label={book.title}>
          {cover('aspect-[3/4] w-full')}
        </Link>

        <div className="mt-2.5 flex flex-1 flex-col px-0.5">
          <h3 className="line-clamp-1 text-[14px] font-bold leading-snug text-[#0B192C] sm:text-[15px] dark:text-white">
            <Link to={detailUrl} className="hover:text-[#17365D] dark:hover:text-[#C4A46B]">
              {book.title}
            </Link>
          </h3>
          <p className="mt-0.5 line-clamp-1 text-[12px] text-[#64748B] sm:text-[13px] dark:text-[#94A3B8]">
            {book.author}
          </p>
        </div>
      </article>
    </div>
  );
}

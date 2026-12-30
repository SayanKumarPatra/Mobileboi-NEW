import { ArrowRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Book } from '../../types/index.ts';

const WATERMARK_BOOKS_SRC =
  '/assets/aistudio/file_0000000096ac9211b4324932373646ce_24177e36.png';

interface TodaysBookBannerProps {
  book: Book;
  isEn: boolean;
}

export function TodaysBookBanner({ book, isEn }: TodaysBookBannerProps) {
  const readingHref = `/read/${encodeURIComponent(book.slug)}`;

  return (
    <section
      aria-label={isEn ? "Today's Book" : 'আজকের বই'}
      className="pt-1.5 sm:pt-2.5"
    >
      <div className="mb-1.5 flex items-center justify-between gap-2 sm:mb-2.5">
        <h2 className="mb-section-title !text-[15px] sm:!text-[1.25rem]">
          {isEn ? "Today's Book" : 'আজকের বই'}
        </h2>
      </div>

      <Link
        to={readingHref}
        data-book-id={book.id}
        aria-label={
          isEn
            ? `Read ${book.title} by ${book.author}`
            : `${book.title} — ${book.author} পড়ুন`
        }
        className="group relative flex min-h-[76px] w-full items-center justify-between gap-2 overflow-hidden rounded-[8px] border-0 bg-[linear-gradient(135deg,#D8EBF7,#ACDDE1)] px-3 py-1.5 shadow-none outline-none transition-transform duration-150 active:scale-[0.99] focus-visible:outline-none min-[390px]:min-h-[82px] min-[390px]:px-3.5 sm:min-h-[96px] sm:gap-4 sm:px-5 sm:py-2 lg:min-h-[106px] lg:px-6"
      >
        {/* Soft bottom watermark illustration */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center overflow-hidden opacity-[0.26] mix-blend-multiply select-none"
        >
          <div className="w-[88%] max-w-[560px] overflow-hidden sm:w-[70%]">
            <img
              src={WATERMARK_BOOKS_SRC}
              alt=""
              aria-hidden="true"
              width={2172}
              height={724}
              decoding="async"
              draggable={false}
              className="block -mt-[19.4%] -mb-[1.2%] h-auto w-full select-none"
            />
          </div>
        </div>

        {/* Left: Book title & author */}
        <div className="relative z-10 min-w-0 flex-1 pr-1 sm:pr-2">
          <h3 className="line-clamp-1 text-[14.5px] font-bold leading-[1.2] text-[#183B50] min-[360px]:text-[15.5px] min-[390px]:text-[16.5px] sm:text-[19px] lg:text-[21px]">
            {book.title}
          </h3>
          <p className="mt-0.5 truncate text-[11.5px] font-medium leading-[1.22] text-[#385970] min-[390px]:text-[12px] sm:mt-1 sm:text-[13px] lg:text-[14px]">
            {book.author}
          </p>
        </div>

        {/* Middle-right: Read pill button */}
        <div className="relative z-10 shrink-0">
          <span className="inline-flex min-h-[28px] items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[11.5px] font-bold whitespace-nowrap text-[#112440] transition-colors duration-150 group-hover:bg-[#F1F7FB] sm:min-h-[32px] sm:gap-1.5 sm:px-3.5 sm:py-1 sm:text-[12.5px] lg:px-4 lg:text-[13px]">
            <span>{isEn ? 'Read' : 'পড়ুন'}</span>
            <ArrowRight
              className="h-3 w-3 shrink-0 transition-transform duration-150 group-hover:translate-x-0.5 sm:h-3.5 sm:w-3.5"
              strokeWidth={2.4}
              aria-hidden="true"
            />
          </span>
        </div>

        {/* Right: Realistic CSS 3D Hardcover Book Mockup */}
        <div className="mb-todays-3d-stage relative z-10 flex shrink-0 items-center justify-center pl-1 sm:pl-2">
          <div className="mb-todays-3d-book motion-reduce:transition-none">
            {/* Soft contact shadow beneath the book */}
            <span aria-hidden="true" className="mb-todays-3d-shadow" />
            {/* Back board thickness */}
            <span aria-hidden="true" className="mb-todays-3d-back" />
            {/* Thick white/cream page block */}
            <span aria-hidden="true" className="mb-todays-3d-pages" />
            {/* Top page block edge */}
            <span aria-hidden="true" className="mb-todays-3d-pages-top" />
            {/* Left rounded binding spine */}
            <span aria-hidden="true" className="mb-todays-3d-spine" />
            {/* Real front cover image with spine groove & sheen */}
            <div className="mb-todays-3d-front">
              <img
                src={book.coverUrl}
                alt=""
                aria-hidden="true"
                loading="eager"
                decoding="async"
                draggable={false}
                referrerPolicy="no-referrer"
                className="h-full w-full object-cover object-center select-none"
              />
            </div>
          </div>
        </div>
      </Link>
    </section>
  );
}

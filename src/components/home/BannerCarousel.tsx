import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { BannerItem } from '../../types/index.ts';
import { isSafeHttpUrl } from '../../utils/format.ts';

interface BannerCarouselProps {
  banners: BannerItem[];
}

export function BannerCarousel({ banners }: BannerCarouselProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const touchStartX = useRef<number | null>(null);

  const count = banners.length;
  const activeIdx = count > 0 ? index % count : 0;

  useEffect(() => {
    if (count <= 1 || paused) return;
    const timer = window.setInterval(() => {
      setIndex((prev) => (prev + 1) % count);
    }, 4800);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  if (count === 0) return null;

  const current = banners[activeIdx];
  const isExternal = current.ctaUrl.startsWith('http') && isSafeHttpUrl(current.ctaUrl);

  const handlePrev = () => {
    setPaused(true);
    setIndex((prev) => (prev - 1 + count) % count);
  };

  const handleNext = () => {
    setPaused(true);
    setIndex((prev) => (prev + 1) % count);
  };

  return (
    <section
      aria-label="প্রধান ব্যানার"
      className="relative"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onTouchStart={(e) => {
        touchStartX.current = e.touches[0]?.clientX ?? null;
        setPaused(true);
      }}
      onTouchEnd={(e) => {
        if (touchStartX.current === null) return;
        const dx = (e.changedTouches[0]?.clientX ?? 0) - touchStartX.current;
        if (dx > 40) handlePrev();
        else if (dx < -40) handleNext();
        touchStartX.current = null;
      }}
    >
      <div className="relative min-h-[190px] overflow-hidden rounded-2xl bg-[#102447] text-white shadow-[0_10px_28px_rgba(16,36,71,0.16)] sm:min-h-[240px] lg:min-h-[280px]">
        {/* Background Editorial Artwork with Measured Deep Navy Scrim */}
        <img
          key={current.id}
          src={current.imageUrl}
          alt={current.title}
          referrerPolicy="no-referrer"
          className="absolute inset-0 h-full w-full object-cover object-center opacity-55 transition-opacity duration-500"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#0B192C]/95 via-[#102447]/80 to-[#102447]/30"
        />

        <div className="relative z-10 flex h-full min-h-[190px] flex-col justify-center p-5 sm:min-h-[240px] sm:p-8 lg:min-h-[280px] lg:p-11">
          <div className="max-w-lg">
            <h2 className="text-balance text-[22px] font-bold leading-[1.2] text-white sm:text-[30px] lg:text-[36px]">
              {current.title}
            </h2>
            {current.subtitle && (
              <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-white/85 sm:text-[16px]">
                {current.subtitle}
              </p>
            )}
            <div className="mt-4 sm:mt-6">
              {isExternal ? (
                <a
                  href={current.ctaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-[#102447] shadow-sm transition-transform hover:bg-[#F1F5F9] active:scale-95"
                >
                  <span>{current.ctaLabel || 'বই দেখুন'}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
              ) : (
                <Link
                  to={current.ctaUrl || '/explore'}
                  className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-[#102447] shadow-sm transition-transform hover:bg-[#F1F5F9] active:scale-95"
                >
                  <span>{current.ctaLabel || 'বই দেখুন'}</span>
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
            </div>
          </div>
        </div>

        {/* Desktop Prev / Next Controls */}
        {count > 1 && (
          <>
            <button
              type="button"
              onClick={handlePrev}
              aria-label="আগের ব্যানার"
              className="absolute top-1/2 left-3 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-sm transition-colors hover:bg-black/45 md:inline-flex"
            >
              <ChevronLeft className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              aria-label="পরের ব্যানার"
              className="absolute top-1/2 right-3 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/25 text-white backdrop-blur-sm transition-colors hover:bg-black/45 md:inline-flex"
            >
              <ChevronRight className="h-5 w-5" />
            </button>
          </>
        )}
      </div>

      {/* Animated Pagination Dots */}
      {count > 1 && (
        <div className="mt-3 flex items-center justify-center gap-1.5">
          {banners.map((b, i) => {
            const active = i === activeIdx;
            return (
              <button
                key={b.id}
                type="button"
                aria-label={`ব্যানার ${i + 1}`}
                onClick={() => {
                  setPaused(true);
                  setIndex(i);
                }}
                className={`h-2 rounded-full transition-all duration-200 ${
                  active ? 'w-6 bg-[#102447] dark:bg-[#C4A46B]' : 'w-2 bg-[#CBD5E1] dark:bg-[#334155]'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

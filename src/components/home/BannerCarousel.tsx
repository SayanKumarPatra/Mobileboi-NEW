import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { BannerItem } from '../../types/index.ts';
import { isSafeHttpUrl } from '../../utils/format.ts';
import { BannerImageFrame } from './BannerImageFrame.tsx';
import { LiquidBannerDrag, type LiquidBannerDragHandle } from './LiquidBannerDrag.tsx';

interface BannerCarouselProps {
  banners: BannerItem[];
}

export function BannerCarousel({ banners }: BannerCarouselProps) {
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [failedImages, setFailedImages] = useState<Record<string, true>>({});
  const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);
  const liquidRef = useRef<LiquidBannerDragHandle>(null);

  const activeBanners = useMemo(
    () =>
      banners.filter(
        (b) => b && b.active !== false && (b.imageUrl.trim().length > 0 || b.title.trim().length > 0)
      ),
    [banners]
  );

  const count = activeBanners.length;
  const activeIdx = count > 0 ? index % count : 0;

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setPrefersReducedMotion(mq.matches);
    const onChange = (e: MediaQueryListEvent) => setPrefersReducedMotion(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  useEffect(() => {
    if (count <= 1 || paused || dragging || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      if (liquidRef.current) {
        liquidRef.current.go(1);
      } else {
        setIndex((prev) => (prev + 1) % count);
      }
    }, 6200);
    return () => window.clearInterval(timer);
  }, [count, paused, dragging, prefersReducedMotion]);

  if (count === 0) return null;

  const current = activeBanners[activeIdx];
  const rawCtaUrl = (current.ctaUrl ?? '').trim();
  const isExternal = rawCtaUrl.startsWith('http') && isSafeHttpUrl(rawCtaUrl);
  const isInternal = rawCtaUrl.startsWith('/') && !rawCtaUrl.startsWith('//');
  const hasValidLink = isExternal || isInternal;

  const imageSrc = (current.imageUrl ?? '').trim();
  const imageKey = imageSrc ? `${current.id}:${imageSrc.slice(0, 32)}:${imageSrc.slice(-24)}:${imageSrc.length}` : '';
  const showImage = Boolean(imageSrc) && !failedImages[imageKey];
  const isImageOnly = showImage && (current.imageOnly === true || !current.title.trim());

  const handlePrev = () => {
    setPaused(true);
    if (liquidRef.current) {
      liquidRef.current.go(-1);
    } else {
      setIndex((prev) => (prev - 1 + count) % count);
    }
  };

  const handleNext = () => {
    setPaused(true);
    if (liquidRef.current) {
      liquidRef.current.go(1);
    } else {
      setIndex((prev) => (prev + 1) % count);
    }
  };

  const handleMarkImageFailed = () =>
    setFailedImages((prev) => ({
      ...prev,
      [imageKey]: true,
    }));

  return (
    <section
      aria-label="প্রধান ব্যানার"
      aria-roledescription="carousel"
      tabIndex={count > 1 ? 0 : undefined}
      className="relative rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#112440] sm:rounded-[12px] dark:focus-visible:outline-[#F4C542]"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
      onKeyDown={(e) => {
        if (count < 2 || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
        if (e.key === 'ArrowRight') {
          e.preventDefault();
          handleNext();
        } else if (e.key === 'ArrowLeft') {
          e.preventDefault();
          handlePrev();
        }
      }}
    >
      <LiquidBannerDrag
        ref={liquidRef}
        banners={activeBanners}
        activeIndex={activeIdx}
        onIndexChange={setIndex}
        onDraggingChange={setDragging}
      >
        {isImageOnly ? (
        <div className="relative">
          {hasValidLink ? (
            isExternal ? (
              <a
                href={rawCtaUrl}
                target="_blank"
                rel="noopener noreferrer"
                draggable={false}
                aria-label={current.title || 'ব্যানার খুলুন'}
                className="block rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#112440] sm:rounded-[12px] dark:focus-visible:outline-[#F4C542]"
              >
                <BannerImageFrame
                  key={imageKey}
                  src={imageSrc}
                  alt={current.title || 'প্রধান ব্যানার'}
                  onError={handleMarkImageFailed}
                  className="rounded-[10px] shadow-[0_6px_20px_rgba(17,36,64,0.10)] sm:rounded-[12px]"
                />
              </a>
            ) : (
              <Link
                to={rawCtaUrl}
                draggable={false}
                aria-label={current.title || 'ব্যানার খুলুন'}
                className="block rounded-[10px] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#112440] sm:rounded-[12px] dark:focus-visible:outline-[#F4C542]"
              >
                <BannerImageFrame
                  key={imageKey}
                  src={imageSrc}
                  alt={current.title || 'প্রধান ব্যানার'}
                  onError={handleMarkImageFailed}
                  className="rounded-[10px] shadow-[0_6px_20px_rgba(17,36,64,0.10)] sm:rounded-[12px]"
                />
              </Link>
            )
          ) : (
            <BannerImageFrame
              key={imageKey}
              src={imageSrc}
              alt={current.title || 'প্রধান ব্যানার'}
              onError={handleMarkImageFailed}
              className="rounded-[10px] shadow-[0_6px_20px_rgba(17,36,64,0.10)] sm:rounded-[12px]"
            />
          )}

          {count > 1 && (
            <>
              <button
                type="button"
                onClick={handlePrev}
                aria-label="আগের ব্যানার"
                className="absolute top-1/2 left-3 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition-all duration-150 hover:bg-black/55 active:scale-[0.95] md:inline-flex"
              >
                <ChevronLeft className="h-5 w-5" strokeWidth={2} />
              </button>
              <button
                type="button"
                onClick={handleNext}
                aria-label="পরের ব্যানার"
                className="absolute top-1/2 right-3 z-20 hidden h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-black/35 text-white backdrop-blur-sm transition-all duration-150 hover:bg-black/55 active:scale-[0.95] md:inline-flex"
              >
                <ChevronRight className="h-5 w-5" strokeWidth={2} />
              </button>
            </>
          )}
        </div>
      ) : (
        <div className="relative aspect-[2.75/1] max-h-[138px] w-full overflow-hidden rounded-[10px] bg-[#102447] text-white shadow-[0_10px_28px_rgba(16,36,71,0.16)] sm:aspect-auto sm:h-[205px] sm:max-h-none sm:rounded-[12px] md:h-[235px] lg:h-[260px]">
          {showImage && (
            <img
              key={imageKey}
              src={imageSrc}
              alt={current.title}
              draggable={false}
              referrerPolicy="no-referrer"
              onError={handleMarkImageFailed}
              className="absolute inset-0 h-full w-full object-cover object-center opacity-70 transition-opacity duration-500"
            />
          )}
          <div
            aria-hidden="true"
            className={
              showImage
                ? 'absolute inset-0 bg-gradient-to-r from-[#0B192C]/92 via-[#102447]/72 to-[#102447]/20'
                : 'absolute inset-0 bg-gradient-to-br from-[#0B192C] via-[#102447] to-[#1D3E72]'
            }
          />

          <div className="relative z-10 flex h-full flex-col justify-center p-4 sm:p-8 lg:p-11">
            <div className="max-w-lg">
              <h2 className="line-clamp-2 text-balance text-[19px] font-bold leading-[1.38] text-white sm:text-[28px] lg:text-[34px]">
                {current.title}
              </h2>
              {current.subtitle && (
                <p className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-white/85 sm:text-[16px]">
                  {current.subtitle}
                </p>
              )}
              {hasValidLink && (
                <div className="mt-4 sm:mt-6">
                  {isExternal ? (
                    <a
                      href={rawCtaUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-[#102447] shadow-sm transition-transform hover:bg-[#F1F5F9] active:scale-95"
                    >
                      <span>{current.ctaLabel || 'বই দেখুন'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </a>
                  ) : (
                    <Link
                      to={rawCtaUrl}
                      className="inline-flex min-h-[42px] items-center gap-2 rounded-full bg-white px-5 py-2 text-sm font-semibold text-[#102447] shadow-sm transition-transform hover:bg-[#F1F5F9] active:scale-95"
                    >
                      <span>{current.ctaLabel || 'বই দেখুন'}</span>
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              )}
            </div>
          </div>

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
      )}

      </LiquidBannerDrag>

      {/* Minimal Pagination Indicators */}
      {count > 1 && (
        <div className="mt-1 flex items-center justify-center gap-1 sm:gap-1.5" role="tablist" aria-label="ব্যানার স্লাইড">
          {activeBanners.map((b, i) => {
            const active = i === activeIdx;
            return (
              <button
                key={b.id}
                type="button"
                role="tab"
                aria-selected={active}
                aria-current={active ? 'true' : undefined}
                aria-label={`ব্যানার ${i + 1}`}
                onClick={() => {
                  setPaused(true);
                  if (liquidRef.current) {
                    liquidRef.current.goTo(i);
                  } else {
                    setIndex(i);
                  }
                }}
                className={`h-[5px] rounded-full transition-all duration-200 ease-in-out sm:h-[7px] ${
                  active
                    ? 'w-5 bg-[#112440] sm:w-6 dark:bg-[#F4C542]'
                    : 'w-[5px] bg-[#CBD5E1] hover:bg-[#94A3B8] sm:w-[7px] dark:bg-[#334155]'
                }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}

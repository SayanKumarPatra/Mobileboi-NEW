import { useEffect, useRef, useState } from 'react';

interface BannerImageFrameProps {
  src: string;
  alt: string;
  onError?: () => void;
  children?: React.ReactNode;
  className?: string;
}

/**
 * Mobile-first fixed-size banner frame used identically across both the live
 * homepage carousel and the Admin preview.
 *
 * - Keeps the banner strictly within a compact, consistent height across mobile
 *   and desktop regardless of the uploaded image's original dimensions.
 * - Landscape images that match the frame ratio render full-bleed (object-cover).
 * - Square, portrait, or mismatched images render fully uncropped (object-contain)
 *   over a soft blurred ambient backdrop of the same photo so text/edges are never
 *   chopped off and the banner never stretches excessively tall.
 */
export function BannerImageFrame({
  src,
  alt,
  onError,
  children,
  className = '',
}: BannerImageFrameProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [imgRatio, setImgRatio] = useState<number | null>(null);
  const [frameRatio, setFrameRatio] = useState<number>(2);

  useEffect(() => {
    setImgRatio(null);
  }, [src]);

  useEffect(() => {
    const el = frameRef.current;
    if (!el) return;

    const measure = () => {
      if (el.clientWidth > 0 && el.clientHeight > 0) {
        setFrameRatio(el.clientWidth / el.clientHeight);
      }
    };

    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const ratioDiff =
    imgRatio && frameRatio > 0
      ? Math.max(frameRatio / imgRatio, imgRatio / frameRatio)
      : 1;

  // Use crisp full-bleed cover only when the image naturally fits the banner frame
  // (up to ~1.38x difference). Otherwise show the full image cleanly with ambient sides.
  const useCover = imgRatio === null || ratioDiff <= 1.38;

  return (
    <div
      ref={frameRef}
      className={`relative w-full aspect-[2.75/1] max-h-[138px] overflow-hidden rounded-[10px] bg-[#102447]/8 sm:aspect-auto sm:h-[205px] sm:max-h-none sm:rounded-[12px] md:h-[235px] lg:h-[260px] dark:bg-[#13223A] ${className}`}
    >
      {/* Ambient blurred backdrop shown only when image aspect ratio differs from frame */}
      {!useCover && (
        <img
          src={src}
          alt=""
          aria-hidden="true"
          draggable={false}
          decoding="async"
          referrerPolicy="no-referrer"
          className="pointer-events-none absolute inset-0 h-full w-full scale-110 object-cover opacity-55 blur-xl"
        />
      )}

      {/* Subtle scrim on ambient sides so the crisp foreground banner pops cleanly */}
      {!useCover && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[#0B192C]/15 dark:bg-[#0B1526]/30"
        />
      )}

      {/* Primary Banner Image */}
      <img
        src={src}
        alt={alt}
        draggable={false}
        fetchPriority="high"
        decoding="async"
        referrerPolicy="no-referrer"
        onLoad={(e) => {
          const img = e.currentTarget;
          if (img.naturalWidth > 0 && img.naturalHeight > 0) {
            setImgRatio(img.naturalWidth / img.naturalHeight);
          }
        }}
        onError={onError}
        className={
          useCover
            ? 'relative z-[1] block h-full w-full object-cover object-center'
            : 'relative z-[1] mx-auto block h-full w-full object-contain object-center'
        }
      />

      {children}
    </div>
  );
}

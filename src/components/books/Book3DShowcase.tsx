import { BookOpen } from 'lucide-react';
import { useRef, useState, type CSSProperties, type PointerEvent } from 'react';

export interface Book3DShowcaseProps {
  /** Real book cover image URL from Firebase Realtime Database */
  coverUrl: string;
  /** Book title used for accessibility and fallback cover */
  title: string;
  /** Optional author name used in alt text and fallback cover */
  author?: string;
  /** Showcase scale preset */
  size?: 'sm' | 'md' | 'lg';
  /** Enable subtle mouse hover tilt on desktop and touch tilt on mobile */
  interactive?: boolean;
  /** Show the clean soft white & ice-blue product photography backdrop */
  showStudioBackdrop?: boolean;
  /** Optional extra class names for the outer container */
  className?: string;
}

const SIZE_CONFIG = {
  sm: { width: 146, depth: 20, pedestalWidth: 234, pedestalHeight: 46, pedestalDepth: 12 },
  md: { width: 170, depth: 24, pedestalWidth: 274, pedestalHeight: 54, pedestalDepth: 14 },
  lg: { width: 214, depth: 30, pedestalWidth: 344, pedestalHeight: 66, pedestalDepth: 17 },
} as const;

const DEFAULT_RATIO = 0.71; // Natural portrait hardcover proportion
const BASE_ROTATE_X = 1.5;
const BASE_ROTATE_Y = -16.5;

export function Book3DShowcase({
  coverUrl,
  title,
  author,
  size = 'lg',
  interactive = true,
  showStudioBackdrop = true,
  className = '',
}: Book3DShowcaseProps) {
  const stageRef = useRef<HTMLDivElement>(null);
  const bookRef = useRef<HTMLDivElement>(null);
  const [imgFailed, setImgFailed] = useState(false);
  const [aspectRatio, setAspectRatio] = useState<number>(DEFAULT_RATIO);

  const cfg = SIZE_CONFIG[size];
  // Compute real height from the image's natural aspect ratio so covers are never cropped or stretched
  const bookWidth = cfg.width;
  const bookHeight = Math.round(bookWidth / aspectRatio);

  const prefersReducedMotion = () =>
    typeof window !== 'undefined' &&
    window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  const setTilt = (rx: number, ry: number) => {
    const el = bookRef.current;
    if (!el) return;
    el.style.setProperty('--mb3d-rx', `${rx.toFixed(2)}deg`);
    el.style.setProperty('--mb3d-ry', `${ry.toFixed(2)}deg`);
  };

  const resetTilt = () => {
    setTilt(BASE_ROTATE_X, BASE_ROTATE_Y);
  };

  const applyTiltFromClientPoint = (clientX: number, clientY: number, isTouch: boolean) => {
    if (!interactive || prefersReducedMotion()) return;
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const nx = Math.max(-0.5, Math.min(0.5, (clientX - rect.left) / rect.width - 0.5));
    const ny = Math.max(-0.5, Math.min(0.5, (clientY - rect.top) / rect.height - 0.5));
    const maxY = isTouch ? 6 : 8.5;
    const maxX = isTouch ? 3 : 4.5;
    setTilt(BASE_ROTATE_X - ny * maxX * 2, BASE_ROTATE_Y + nx * maxY * 2);
  };

  const handlePointerMove = (event: PointerEvent<HTMLDivElement>) => {
    applyTiltFromClientPoint(event.clientX, event.clientY, event.pointerType !== 'mouse');
  };

  const handlePointerDown = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType === 'mouse') return;
    applyTiltFromClientPoint(event.clientX, event.clientY, true);
  };

  const handleImageLoad = (event: React.SyntheticEvent<HTMLImageElement>) => {
    const { naturalWidth, naturalHeight } = event.currentTarget;
    if (naturalWidth > 0 && naturalHeight > 0) {
      // Clamp extreme ratios so the 3D hardcover frame stays balanced while keeping image uncropped
      const clamped = Math.max(0.58, Math.min(0.86, naturalWidth / naturalHeight));
      setAspectRatio(clamped);
      setImgFailed(false);
    }
  };

  const styleVars = {
    '--mb3d-bk-w': `${bookWidth}px`,
    '--mb3d-bk-h': `${bookHeight}px`,
    '--mb3d-bk-d': `${cfg.depth}px`,
    '--mb3d-ped-w': `${cfg.pedestalWidth}px`,
    '--mb3d-ped-h': `${cfg.pedestalHeight}px`,
    '--mb3d-ped-d': `${cfg.pedestalDepth}px`,
    '--mb3d-rx': `${BASE_ROTATE_X}deg`,
    '--mb3d-ry': `${BASE_ROTATE_Y}deg`,
  } as CSSProperties;

  const altText = author ? `${title} — ${author}` : title;

  return (
    <div
      ref={stageRef}
      style={styleVars}
      onPointerMove={interactive ? handlePointerMove : undefined}
      onPointerDown={interactive ? handlePointerDown : undefined}
      onPointerUp={interactive ? resetTilt : undefined}
      onPointerCancel={interactive ? resetTilt : undefined}
      onPointerLeave={interactive ? resetTilt : undefined}
      className={`mb3d-stage ${showStudioBackdrop ? 'mb3d-stage--studio rounded-2xl' : 'mb3d-stage--plain'} ${className}`}
    >
      <div className="mb3d-scene">
        {/* 3D Hardcover Book */}
        <div className="mb3d-perspective">
          <div
            ref={bookRef}
            className="mb3d-book"
            role="img"
            aria-label={`${altText} (3D হার্ডকভার প্রদর্শনী)`}
          >
            {/* Front Cover (Real Firebase image, never distorted or cropped) */}
            <div className="mb3d-front">
              {coverUrl && !imgFailed ? (
                <img
                  src={coverUrl}
                  alt={altText}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  draggable={false}
                  onLoad={handleImageLoad}
                  onError={() => setImgFailed(true)}
                  className="block h-full w-full bg-[#F8FAFC] object-contain"
                />
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center bg-gradient-to-br from-[#F8FAFC] via-[#E8EEF7] to-[#D9E5F4] p-5 text-center">
                  <BookOpen className="h-9 w-9 text-[#102447]/65" />
                  <p className="mt-3 line-clamp-3 text-sm font-bold leading-snug text-[#0B192C]">
                    {title}
                  </p>
                  {author && (
                    <p className="mt-1 line-clamp-2 text-xs font-medium text-[#475569]">
                      {author}
                    </p>
                  )}
                </div>
              )}
            </div>

            {/* Thin front hardcover board outer lip */}
            <div className="mb3d-front-edge" aria-hidden="true" />

            {/* Left rounded hardcover spine face */}
            <div className="mb3d-spine" aria-hidden="true" />

            {/* Recessed layered white paper block on right */}
            <div className="mb3d-pages" aria-hidden="true" />

            {/* Subtle top white pages face */}
            <div className="mb3d-pages-top" aria-hidden="true" />

            {/* Back hardcover board projecting cleanly behind page block */}
            <div className="mb3d-back" aria-hidden="true" />

            {/* Crisp far-right thickness edge of back hardcover board */}
            <div className="mb3d-back-edge" aria-hidden="true" />

            {/* Bottom sealing plane so book grounds solidly onto pedestal */}
            <div className="mb3d-bottom-edge" aria-hidden="true" />
          </div>
        </div>

        {/* Circular 3D Elliptical Pedestal Platform */}
        <div className="mb3d-pedestal" aria-hidden="true">
          <div className="mb3d-pedestal-floor-shadow" />
          <div className="mb3d-pedestal-wall" />
          <div className="mb3d-pedestal-skirt" />
          <div className="mb3d-pedestal-top">
            <div className="mb3d-pedestal-reflection" />
            <div className="mb3d-contact-shadow" />
            <div className="mb3d-page-shadow" />
          </div>
        </div>
      </div>
    </div>
  );
}

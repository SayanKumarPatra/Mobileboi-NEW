import { useState } from 'react';

interface BrandLogoProps {
  siteName?: string;
  logoUrl?: string;
  variant?: 'navy-bg' | 'light-bg';
  compact?: boolean;
  hideText?: boolean;
}

export function BrandLogo({
  siteName = 'MOBILE BOI',
  logoUrl,
  variant = 'navy-bg',
  compact = false,
  hideText = false,
}: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = !imgFailed && logoUrl ? logoUrl : '/assets/aistudio/MB_LOGO__526c0376.png';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <span
        className={`inline-flex shrink-0 items-center justify-center overflow-hidden rounded-lg ${
          variant === 'light-bg' ? 'bg-[#102447] px-1.5 py-0.5' : ''
        } ${compact ? 'h-8' : 'h-9 sm:h-10'}`}
      >
        <img
          src={src}
          alt={siteName}
          referrerPolicy="no-referrer"
          className={compact ? 'h-7 w-auto object-contain' : 'h-8 w-auto object-contain sm:h-9'}
          onError={() => setImgFailed(true)}
        />
      </span>
      {!hideText && variant === 'navy-bg' && (
        <span className="hidden text-[17px] font-bold tracking-wide text-white sm:inline">
          {siteName}
        </span>
      )}
      {!hideText && variant === 'light-bg' && (
        <span className="text-[17px] font-bold tracking-wide text-[#0B192C] dark:text-white">
          {siteName}
        </span>
      )}
    </span>
  );
}

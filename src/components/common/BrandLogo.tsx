import { useState } from 'react';

interface BrandLogoProps {
  siteName?: string;
  logoUrl?: string;
  variant?: 'navy-bg' | 'light-bg';
  compact?: boolean;
  hideText?: boolean;
}

const WHITE_FULL_LOGO_SRC = '/assets/aistudio/20261226_184452_9aef5504.png';
const NAVY_FULL_LOGO_SRC = '/assets/aistudio/20261226_184524_1d2e662b.png';
const ICON_ONLY_FALLBACK_SRC = '/assets/aistudio/MB_LOGO__526c0376.png';

export function BrandLogo({
  siteName = 'MOBILE BOI',
  logoUrl,
  variant = 'navy-bg',
  compact = false,
  hideText = false,
}: BrandLogoProps) {
  const [iconFailed, setIconFailed] = useState(false);

  if (hideText) {
    const iconSrc = !iconFailed && logoUrl ? logoUrl : ICON_ONLY_FALLBACK_SRC;
    return (
      <span className="inline-flex shrink-0 items-center whitespace-nowrap">
        <img
          src={iconSrc}
          alt={siteName}
          referrerPolicy="no-referrer"
          draggable={false}
          className="h-7 w-auto shrink-0 object-contain"
          onError={() => setIconFailed(true)}
        />
      </span>
    );
  }

  const sizeClass = compact
    ? 'h-[42px] sm:h-[48px] md:h-[52px]'
    : 'h-[48px] sm:h-[54px] md:h-[60px]';

  if (variant === 'light-bg') {
    return (
      <span className="inline-flex shrink-0 items-center whitespace-nowrap">
        <img
          src={NAVY_FULL_LOGO_SRC}
          alt={`${siteName} — মোবাইল বই`}
          draggable={false}
          className={`${sizeClass} block w-auto shrink-0 object-contain dark:hidden`}
        />
        <img
          src={WHITE_FULL_LOGO_SRC}
          alt={`${siteName} — মোবাইল বই`}
          draggable={false}
          className={`${sizeClass} hidden w-auto shrink-0 object-contain dark:block`}
        />
      </span>
    );
  }

  return (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap">
      <img
        src={WHITE_FULL_LOGO_SRC}
        alt={`${siteName} — মোবাইল বই`}
        draggable={false}
        className={`${sizeClass} block w-auto shrink-0 object-contain`}
      />
    </span>
  );
}

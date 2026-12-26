import { useState } from 'react';

interface BrandLogoProps {
  siteName?: string;
  logoUrl?: string;
  variant?: 'navy-bg' | 'light-bg';
  compact?: boolean;
  hideText?: boolean;
}

const WHITE_FULL_LOGO_SRC = '/assets/aistudio/20261226_184452_9aef5504.png';
const WHITE_FULL_LOGO_WEBP = '/assets/aistudio/logo-white.webp';
const NAVY_FULL_LOGO_SRC = '/assets/aistudio/20261226_184524_1d2e662b.png';
const NAVY_FULL_LOGO_WEBP = '/assets/aistudio/logo-navy.webp';
const ICON_ONLY_FALLBACK_SRC = '/assets/aistudio/MB_LOGO__526c0376.png';
const ICON_ONLY_FALLBACK_WEBP = '/assets/aistudio/logo-icon.webp';

export function BrandLogo({
  siteName = 'MOBILE BOI',
  logoUrl,
  variant = 'navy-bg',
  compact = false,
  hideText = false,
}: BrandLogoProps) {
  const [iconFailed, setIconFailed] = useState(false);

  if (hideText) {
    const useCustom = !iconFailed && Boolean(logoUrl);
    return (
      <span className="inline-flex shrink-0 items-center whitespace-nowrap">
        {useCustom ? (
          <img
            src={logoUrl}
            alt={siteName}
            width={32}
            height={28}
            decoding="async"
            referrerPolicy="no-referrer"
            draggable={false}
            className="h-7 w-auto shrink-0 object-contain"
            onError={() => setIconFailed(true)}
          />
        ) : (
          <picture className="inline-flex shrink-0 items-center">
            <source srcSet={ICON_ONLY_FALLBACK_WEBP} type="image/webp" />
            <img
              src={ICON_ONLY_FALLBACK_SRC}
              alt={siteName}
              width={32}
              height={28}
              decoding="async"
              referrerPolicy="no-referrer"
              draggable={false}
              className="h-7 w-auto shrink-0 object-contain"
            />
          </picture>
        )}
      </span>
    );
  }

  const sizeClass = compact
    ? 'h-[42px] sm:h-[48px] md:h-[52px]'
    : 'h-[48px] sm:h-[54px] md:h-[60px]';

  if (variant === 'light-bg') {
    return (
      <span className="inline-flex shrink-0 items-center whitespace-nowrap">
        <picture className="block dark:hidden">
          <source srcSet={NAVY_FULL_LOGO_WEBP} type="image/webp" />
          <img
            src={NAVY_FULL_LOGO_SRC}
            alt={`${siteName} — মোবাইল বই`}
            width={640}
            height={236}
            decoding="async"
            draggable={false}
            className={`${sizeClass} block w-auto shrink-0 object-contain`}
          />
        </picture>
        <picture className="hidden dark:block">
          <source srcSet={WHITE_FULL_LOGO_WEBP} type="image/webp" />
          <img
            src={WHITE_FULL_LOGO_SRC}
            alt={`${siteName} — মোবাইল বই`}
            width={640}
            height={236}
            decoding="async"
            draggable={false}
            className={`${sizeClass} block w-auto shrink-0 object-contain`}
          />
        </picture>
      </span>
    );
  }

  return (
    <span className="inline-flex shrink-0 items-center whitespace-nowrap">
      <picture className="block">
        <source srcSet={WHITE_FULL_LOGO_WEBP} type="image/webp" />
        <img
          src={WHITE_FULL_LOGO_SRC}
          alt={`${siteName} — মোবাইল বই`}
          width={640}
          height={236}
          fetchPriority="high"
          decoding="async"
          draggable={false}
          className={`${sizeClass} block w-auto shrink-0 object-contain`}
        />
      </picture>
    </span>
  );
}

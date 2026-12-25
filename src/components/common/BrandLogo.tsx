import { useState } from 'react';

interface BrandLogoProps {
  siteName?: string;
  logoUrl?: string;
  variant?: 'navy-bg' | 'light-bg';
  compact?: boolean;
  hideText?: boolean;
}

const DEFAULT_LOGO_SRC = '/assets/aistudio/MB_LOGO__526c0376.png';
const WORDMARK_SRC = '/assets/mobile-boi-wordmark.png';

export function BrandLogo({
  siteName = 'MOBILE BOI',
  logoUrl,
  variant = 'navy-bg',
  compact = false,
  hideText = false,
}: BrandLogoProps) {
  const [logoFailed, setLogoFailed] = useState(false);
  const [wordmarkFailed, setWordmarkFailed] = useState(false);

  const logoSrc = !logoFailed && logoUrl ? logoUrl : DEFAULT_LOGO_SRC;

  const isLightContainer = variant === 'light-bg' && !hideText;

  return (
    <span
      className={`inline-flex shrink-0 items-center whitespace-nowrap ${
        compact ? 'gap-2 sm:gap-2.5' : 'gap-2 sm:gap-2.5 md:gap-3'
      } ${isLightContainer ? 'rounded-xl bg-[#102447] px-2.5 py-1.5 sm:px-3 sm:py-2' : ''}`}
    >
      <img
        src={logoSrc}
        alt={siteName}
        referrerPolicy="no-referrer"
        className={`w-auto shrink-0 object-contain ${
          hideText
            ? 'h-7'
            : compact
              ? 'h-7 sm:h-8'
              : 'h-8 sm:h-9 md:h-10'
        }`}
        onError={() => setLogoFailed(true)}
      />

      {!hideText &&
        (!wordmarkFailed ? (
          <img
            src={WORDMARK_SRC}
            alt="মোবাইল বই"
            draggable={false}
            className={`w-auto shrink-0 object-contain ${
              compact
                ? 'h-[22px] sm:h-[26px]'
                : 'h-[24px] sm:h-[27px] md:h-[32px] lg:h-[34px]'
            }`}
            onError={() => setWordmarkFailed(true)}
          />
        ) : (
          <span className="text-[17px] font-bold tracking-wide text-white">
            মোবাইল বই
          </span>
        ))}
    </span>
  );
}

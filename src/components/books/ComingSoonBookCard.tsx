import { memo } from 'react';
import { useAppState } from '../../hooks/useAppState.tsx';

interface ComingSoonBookCardProps {
  categoryName?: string;
}

const WHITE_FULL_LOGO_SRC = '/assets/aistudio/20261226_184452_9aef5504.png';
const WHITE_FULL_LOGO_WEBP = '/assets/aistudio/logo-white.webp';

export const ComingSoonBookCard = memo(function ComingSoonBookCard({
  categoryName,
}: ComingSoonBookCardProps) {
  const { language } = useAppState();
  const isEn = language === 'en';

  return (
    <div className="h-full min-w-0">
      <article
        aria-label={
          isEn
            ? categoryName
              ? `${categoryName} — new books coming soon`
              : 'New books coming soon'
            : categoryName
              ? `${categoryName} — নতুন বই শীঘ্রই আসছে`
              : 'নতুন বই শীঘ্রই আসছে'
        }
        className="mb-card flex h-full min-w-0 flex-col rounded-[11px] p-1.5 sm:rounded-[14px] sm:p-2.5"
      >
        {/* Hardcover book-styled placeholder matching exact BookCard aspect ratio */}
        <div className="relative flex aspect-[3/4] w-full flex-col items-center justify-center overflow-hidden rounded-[8px] border border-[#1E3A5F]/40 bg-[linear-gradient(155deg,#193357_0%,#112440_58%,#0B192C_100%)] p-2 text-center select-none sm:aspect-[2/3] sm:rounded-[10px] sm:p-3 dark:border-[#F4C542]/20">
          {/* Subtle left hardcover spine groove */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 left-0 w-[8%] bg-[linear-gradient(90deg,rgba(255,255,255,0.16)_0%,rgba(0,0,0,0.22)_45%,rgba(255,255,255,0.06)_72%,rgba(0,0,0,0)_100%)]"
          />

          {/* Delicate inner frame border */}
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-[5px] rounded-[5px] border border-[#F4C542]/25 sm:inset-[7px] sm:rounded-[6px]"
          />

          {/* Official MOBILE BOI Logo */}
          <picture className="relative z-10 block w-[74%] max-w-[112px]">
            <source srcSet={WHITE_FULL_LOGO_WEBP} type="image/webp" />
            <img
              src={WHITE_FULL_LOGO_SRC}
              alt="MOBILE BOI"
              width={640}
              height={236}
              loading="lazy"
              decoding="async"
              draggable={false}
              className="h-auto w-full object-contain opacity-95"
            />
          </picture>

          <span
            aria-hidden="true"
            className="relative z-10 my-1.5 h-px w-6 rounded-full bg-[#F4C542]/55 sm:my-2.5 sm:w-9"
          />

          <span className="relative z-10 text-[9px] font-semibold leading-[1.2] tracking-[0.04em] text-[#F4C542] uppercase sm:text-[10.5px]">
            Coming Soon
          </span>
        </div>

        {/* Text area matching BookCard spacing so row cards align neatly */}
        <div className="mt-1.5 flex flex-1 flex-col px-0.5 pb-0.5 sm:mt-2.5">
          <p className="line-clamp-2 text-[11.5px] font-semibold leading-[1.3] text-[#334155] sm:text-[15px] sm:leading-[1.42] dark:text-[#CBD5E1]">
            {isEn ? 'Coming Soon' : 'শীঘ্রই আসছে'}
          </p>
          <p className="mt-0.5 line-clamp-1 text-[10.5px] leading-[1.3] text-[#64748B] sm:text-[12.5px] sm:leading-[1.45] dark:text-[#94A3B8]">
            {categoryName || (isEn ? 'More books on the way' : 'নতুন বই যুক্ত হচ্ছে')}
          </p>
        </div>
      </article>
    </div>
  );
});

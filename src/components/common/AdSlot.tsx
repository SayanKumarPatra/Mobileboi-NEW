import { ExternalLink } from 'lucide-react';
import type { AdSlotConfig } from '../../types/index.ts';
import { isSafeHttpUrl } from '../../utils/format.ts';

interface AdSlotProps {
  ads?: AdSlotConfig | null;
  placement: 'homeBelowBanner' | 'homeMidFeed' | 'exploreFeed' | 'bookDetailsBottom';
}

export function AdSlot({ ads, placement }: AdSlotProps) {
  if (!ads || !ads.enabled || !ads[placement] || !ads.adTitle.trim()) {
    return null;
  }

  const safeHref = isSafeHttpUrl(ads.adTargetUrl) ? ads.adTargetUrl : '';

  return (
    <aside
      aria-label="বিজ্ঞাপন"
      className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-[0_2px_8px_rgba(16,36,71,0.03)] dark:border-[#24395A] dark:bg-[#13223A]"
    >
      <div className="flex items-center justify-between gap-2 text-[11px] font-medium text-[#64748B] dark:text-[#94A3B8]">
        <span>{ads.adLabel || 'বিজ্ঞাপন'}</span>
        {ads.providerName && <span>{ads.providerName}</span>}
      </div>
      <div className="mt-2 flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div>
          <p className="text-sm font-bold text-[#0B192C] dark:text-white">{ads.adTitle}</p>
          {ads.adDescription && (
            <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              {ads.adDescription}
            </p>
          )}
        </div>
        {safeHref && (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer sponsored"
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-1.5 text-xs font-semibold text-[#102447] hover:bg-[#E8EEF7] dark:border-[#24395A] dark:bg-[#0B1526] dark:text-white"
          >
            <span>বিস্তারিত</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>
    </aside>
  );
}

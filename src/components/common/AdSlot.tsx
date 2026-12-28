import type { AdSlotConfig, AdvertisementItem } from '../../types/index.ts';
import { isSafeHttpUrl } from '../../utils/format.ts';
import { isValidImageSource } from '../../utils/mediaUpload.ts';

interface AdSlotProps {
  ads?: AdSlotConfig | null;
  placement: 'homeBelowBanner' | 'homeMidFeed' | 'exploreFeed' | 'bookDetailsBottom';
  className?: string;
  /** Optional index to pick a specific active ad when multiple ads exist. */
  itemIndex?: number;
}

function pickActiveAd(ads: AdSlotConfig | null | undefined, itemIndex = 0): AdvertisementItem | null {
  if (!ads || !Array.isArray(ads.items)) return null;
  const activeItems = ads.items
    .filter(
      (item) =>
        item &&
        item.active === true &&
        isValidImageSource(item.imageUrl) &&
        isSafeHttpUrl(item.destinationUrl)
    )
    .sort((a, b) => a.orderIndex - b.orderIndex);
  if (activeItems.length === 0) return null;
  return activeItems[itemIndex % activeItems.length];
}

export function AdSlot({ ads, placement, className = '', itemIndex = 0 }: AdSlotProps) {
  if (!ads || !ads.enabled || !ads[placement]) {
    return null;
  }

  const activeAd = pickActiveAd(ads, itemIndex);
  if (!activeAd) {
    return null;
  }

  return (
    <aside aria-label="বিজ্ঞাপন" className={`w-full ${className}`}>
      <p className="mb-[2px] text-[9px] font-medium leading-none tracking-wide text-[#64748B] sm:mb-0.5 sm:text-[10px] dark:text-[#94A3B8]">
        বিজ্ঞাপন
      </p>
      <a
        href={activeAd.destinationUrl}
        target="_blank"
        rel="noopener noreferrer sponsored"
        aria-label="বিজ্ঞাপন খুলুন"
        className="block w-full overflow-hidden rounded-lg focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#102447] dark:focus-visible:outline-[#C4A46B]"
      >
        <div className="w-full overflow-hidden">
          <img
            src={activeAd.imageUrl}
            alt="বিজ্ঞাপন"
            loading="lazy"
            referrerPolicy="no-referrer"
            className="block h-auto max-h-[180px] w-full object-contain object-center sm:max-h-[300px]"
          />
        </div>
      </a>
    </aside>
  );
}

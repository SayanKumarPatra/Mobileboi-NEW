import type { AppReleaseRecord } from '../types/index.ts';

/**
 * Bundled latest release notes for MobileBoi.
 * Keep ONLY the latest release entry here (replace on each version bump).
 * Firebase appReleases records with the same version override this entry if edited by an admin.
 */
export const BUNDLED_APP_RELEASES: AppReleaseRecord[] = [
  {
    id: 'bundled-v1.0.1',
    version: '1.0.1',
    releasedAt: '2026-12-30T10:35:00.000Z',
    notes: {
      uiChanges: [
        {
          bn: 'লেখক তালিকা, লেখকের বইয়ের পেজ এবং বইয়ের বিস্তারিত পেজে সাধারণ আইকনের পরিবর্তে নতুন গোলাকার ডিফল্ট Author Avatar (MB লোগোসহ) যুক্ত করা হয়েছে।',
          en: 'Replaced the generic author icon with the new circular Default Author Avatar (with MB logo) across the Authors list, author book listing, and Book Details page.',
        },
      ],
      improvements: [
        {
          bn: 'কোনো লেখকের নিজস্ব প্রোফাইল ছবি থাকলে তা অপরিবর্তিত থাকবে; ছবি না থাকলে বা লোড না হলে স্বয়ংক্রিয়ভাবে ডিফল্ট Author Avatar দেখাবে।',
          en: 'Authors with custom profile photos keep their own photo; authors without one automatically fall back to the Default Author Avatar.',
        },
      ],
    },
  },
];

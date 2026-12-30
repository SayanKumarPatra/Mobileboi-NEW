import type { AppReleaseRecord } from '../types/index.ts';

/**
 * Bundled latest release notes for MobileBoi.
 * Keep ONLY the latest release entry here (replace on each version bump).
 * Firebase appReleases records with the same version override this entry if edited by an admin.
 */
export const BUNDLED_APP_RELEASES: AppReleaseRecord[] = [
  {
    id: 'bundled-v1.0.2',
    version: '1.0.2',
    releasedAt: '2026-12-30T11:03:00.000Z',
    notes: {
      features: [
        {
          bn: 'ফুটারে ‘ইনস্টল করুন’ বাটনের ঠিক পাশে ছোট আকারে Uptodown থেকে Android অ্যাপ ডাউনলোড ব্যাজ ও লিংক যুক্ত করা হয়েছে।',
          en: 'Added a compact Uptodown Android download badge and link right beside the Install button in the footer.',
        },
      ],
    },
  },
];

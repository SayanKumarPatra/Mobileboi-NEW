import type { AppReleaseRecord } from '../types/index.ts';

/**
 * Bundled release history for MobileBoi.
 * Whenever a new real release is shipped and package.json version is bumped,
 * prepend a new factual bilingual entry here (Firebase appReleases records
 * with the same version override these entries when edited by an admin).
 */
export const BUNDLED_APP_RELEASES: AppReleaseRecord[] = [
  {
    id: 'bundled-v1.0.0',
    version: '1.0.0',
    releasedAt: '2026-12-30T10:24:00.000Z',
    notes: {
      features: [
        {
          bn: 'হোমপেজে প্রকৃত প্রকাশের সময় (publishedAt) অনুযায়ী ‘আজকের বই’ ব্যানার যুক্ত করা হয়েছে।',
          en: "Added the 'Today's Book' banner on the homepage driven by the real publish timestamp (publishedAt).",
        },
        {
          bn: 'আলাদা ‘অডিওবুক’ পেজ এবং হোমপেজে ৫-কলামের কুইক নেভিগেশন যুক্ত করা হয়েছে।',
          en: 'Added a dedicated Audiobooks page and 5-column homepage quick navigation.',
        },
        {
          bn: 'আলাদা ‘অ্যাপ ভার্সন ও আপডেট হিস্ট্রি’ পেজ এবং অ্যাডমিন প্যানেলে রিলিজ ম্যানেজার যুক্ত করা হয়েছে।',
          en: 'Added a dedicated App Version & Update History page and an Admin Panel release manager.',
        },
        {
          bn: 'ফুটারে লাইভ মোট ভিজিট কাউন্টার যুক্ত করা হয়েছে।',
          en: 'Added a live total visit counter in the footer.',
        },
        {
          bn: 'প্রোফাইল পেজে লগআউট কনফার্মেশন ডায়ালগ যুক্ত করা হয়েছে।',
          en: 'Added a logout confirmation sheet on the Profile page.',
        },
      ],
      improvements: [
        {
          bn: 'প্রোফাইল, অ্যাপ ভার্সন হিস্ট্রি ও অ্যাপ আপডেট চেক সরাসরি Firebase-এর রিয়েল-টাইম রিলিজ ডেটার সঙ্গে যুক্ত করা হয়েছে।',
          en: 'Connected Profile, App Version History, and App Update checks directly to realtime Firebase release data.',
        },
        {
          bn: '‘আজকের বই’ ব্যানার থেকে সরাসরি রিডারে বই পড়ার লিংক যুক্ত করা হয়েছে এবং এডিট করলে (updatedAt) যেন বই পরিবর্তন না হয় তা নিশ্চিত করা হয়েছে।',
          en: "Linked Today's Book directly to the reader and ensured metadata edits (updatedAt) never alter the featured book.",
        },
        {
          bn: 'প্রোফাইলের ‘সেটিংস’, ‘তথ্য ও সহায়তা’ এবং ‘লগআউট’ রো আরও কমপ্যাক্ট ও দ্রুত স্ক্যানযোগ্য করা হয়েছে।',
          en: 'Compacted Profile Settings, Info & Support, and Logout rows for faster mobile scanning.',
        },
        {
          bn: 'অ্যাডমিন প্যানেল থেকে বিল্ট-ইন রিলিজ নোট এক ক্লিকে Firebase-এ সংরক্ষণের সুবিধা যুক্ত করা হয়েছে।',
          en: 'Added one-click sync in the Admin Panel to copy bundled release notes into Firebase.',
        },
      ],
      bugFixes: [
        {
          bn: 'প্রোফাইল পেজে অ্যাপ ভার্সন স্থিরভাবে v0.0.0 দেখানোর সমস্যা সমাধান করা হয়েছে।',
          en: 'Fixed the Profile page App Version staying stuck at v0.0.0.',
        },
        {
          bn: 'নতুন প্রকাশিত সার্ভার ভার্সন অ্যাপ আপডেট চেকে শনাক্ত না হওয়ার সমস্যা সমাধান করা হয়েছে।',
          en: 'Fixed App Update checks failing to detect newly published server versions.',
        },
        {
          bn: 'পুরোনো প্রকাশিত বই এডিট করলে ‘আজকের বই’ বদলে যাওয়ার সমস্যা ঠিক করা হয়েছে।',
          en: "Fixed editing an already-published book causing Today's Book to change unexpectedly.",
        },
        {
          bn: 'নিচের নেভিগেশন বারের পেছনের সাজানো বইয়ের ইলাস্ট্রেশন কেটে যাওয়ার সমস্যা ঠিক করা হয়েছে।',
          en: 'Fixed clipping of the decorative book illustration behind the mobile bottom navigation bar.',
        },
      ],
      uiChanges: [
        {
          bn: '‘আজকের বই’ ব্যানারে হালকা আকাশি ও সফট টিল গ্রেডিয়েন্ট, ডার্ক নেভি টাইপোগ্রাফি এবং সাদা ‘পড়ুন’ বাটন ব্যবহার করা হয়েছে।',
          en: "Updated Today's Book banner with a flat sky-blue to soft-teal gradient, dark navy text, and a clean white Read button.",
        },
        {
          bn: 'প্রোফাইল মেনু রো-গুলোতে হালকা রঙিন রাউন্ডেড আইকন বক্স ও সম্পূর্ণ ক্লিকযোগ্য রো লেআউট যুক্ত করা হয়েছে।',
          en: 'Redesigned Profile menu rows with soft rounded tinted icon boxes and full-row click targets.',
        },
        {
          bn: 'প্রোফাইল ও ফুটারে গোল্ড ও গ্রিন টেক্সট-অনলি শিমার ইফেক্ট যুক্ত করা হয়েছে।',
          en: 'Added gold and green text-only shimmer accents across Profile and Footer actions.',
        },
        {
          bn: 'মোবাইল ফুটারটি আরও ছোট, মিনিমাল ও পরিষ্কার করা হয়েছে (২×২ ডিভাইডার গ্রিডসহ এবং নিচের লোগো ছাড়াই)।',
          en: 'Redesigned the Mobile Footer into an ultra-compact minimal layout with 2×2 divider grids and removed bottom logos.',
        },
      ],
      securityUpdates: [
        {
          bn: 'বইয়ের ফাইল সুরক্ষার জন্য কন্টেন্ট প্রোটেকশন এবং সাইন্ড ডাউনলোড URL ব্যবস্থা যুক্ত করা হয়েছে।',
          en: 'Implemented content protection and signed download URLs for book files.',
        },
        {
          bn: 'Firebase Realtime Database রুলসে appReleases-এর জন্য শুধুমাত্র অ্যাডমিন রাইট ও ডেটা ভ্যালিডেশন যুক্ত করা হয়েছে।',
          en: 'Added admin-only write and schema validation rules for appReleases in Firebase Realtime Database.',
        },
        {
          bn: 'রিলিজ প্রকাশের সময় সার্ভার টাইমস্ট্যাম্প (serverTimestamp) এবং ভার্সন ফরম্যাট ভ্যালিডেশন নিশ্চিত করা হয়েছে।',
          en: 'Enforced server timestamps (serverTimestamp) and version format validation when publishing releases.',
        },
      ],
    },
  },
];

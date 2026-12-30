import type { AppReleaseRecord } from '../types/index.ts';

/**
 * Bundled latest release notes for MobileBoi.
 * Keep ONLY the latest release entry here (replace on each version bump).
 * Firebase appReleases records with the same version override this entry if edited by an admin.
 */
export const BUNDLED_APP_RELEASES: AppReleaseRecord[] = [
  {
    id: 'bundled-v1.0.3',
    version: '1.0.3',
    releasedAt: '2026-12-30T12:09:00.000Z',
    notes: {
      features: [
        {
          bn: 'নতুন ৩-ধাপের বই ডাউনলোড ফ্লো যুক্ত করা হয়েছে—সাধারণ ব্রাউজারে অ্যাপ ইনস্টল পপআপ, অ্যাপে গেস্ট অবস্থায় লগইন/রেজিস্ট্রেশন পপআপ এবং অ্যাপে লগইন করা অবস্থায় সরাসরি ডাউনলোড।',
          en: 'Added a new 3-step book download flow: app install prompt in regular browsers, login/register prompt for guests inside the app, and direct download for signed-in app users.',
        },
        {
          bn: 'প্রোফাইল থেকে “সব ডিভাইস থেকে লগআউট” সুবিধা কার্যকর করা হয়েছে, যাতে একই অ্যাকাউন্টের অন্যান্য ডিভাইসগুলো অনলাইনে এলেই লগআউট হয়ে যায়।',
          en: 'Enabled “Log out from all devices” from Profile so other signed-in devices automatically log out when back online.',
        },
      ],
      improvements: [
        {
          bn: 'অ্যাপ ইনস্টল করা থাকলে ফুটার ও প্রোফাইলের ইনস্টল এবং Uptodown বাটনগুলো কোনো ফাঁকা জায়গা বা স্ট্যাটাস ছাড়াই সম্পূর্ণ লুকানো থাকে।',
          en: 'Install and Uptodown buttons in the footer and profile now hide cleanly with no empty space or status label once the app is installed.',
        },
        {
          bn: 'ফুটারের Google Play Store ও Uptodown বাটন দুটির ডিজাইন অপরিবর্তিত রেখে সরাসরি অফিসিয়াল Uptodown পেজে লিংক করা হয়েছে এবং হেডারের বাড়তি ডাউনলোড আইকন সরানো হয়েছে।',
          en: 'Linked both footer Google Play Store and Uptodown buttons directly to the official Uptodown page (keeping Play Store link separately configurable) and removed the extra header download icon.',
        },
      ],
      bugFixes: [
        {
          bn: 'Uptodown থেকে ইনস্টল করা Android অ্যাপ (WebView ও TWA) সঠিকভাবে শনাক্ত করার ফিক্স যুক্ত করা হয়েছে যাতে লগইনের পর বই ডাউনলোড নিরবচ্ছিন্নভাবে কাজ করে।',
          en: 'Fixed Android app (WebView & TWA) detection for the Uptodown APK so signed-in users can download books without repeated prompts.',
        },
        {
          bn: 'লগআউট কনফার্ম মডালটি বটম নেভিগেশন বারের উপরে দেখানোর ফিক্স করা হয়েছে যাতে “বাতিল করুন” বাটনটি পুরোপুরি দৃশ্যমান থাকে।',
          en: 'Fixed the logout confirmation modal stacking above the bottom navigation bar so the Cancel button is always visible.',
        },
      ],
      uiChanges: [
        {
          bn: 'ডাউনলোড পপআপটি Light ও Dark Mode-এ আরও কমপ্যাক্ট ও চ্যাপ্টা করে সাজানো হয়েছে এবং ফুটারের Play Store ও Uptodown আইকন সামান্য বড় করা হয়েছে।',
          en: 'Redesigned the download popup to be flatter and more compact in both Light and Dark Mode, and slightly enlarged the footer Play Store and Uptodown badges.',
        },
      ],
      securityUpdates: [
        {
          bn: 'বই ডাউনলোড টোকেন রুটে আসল Firebase ID টোকেন ও অ্যাপ যাচাইকরণ যুক্ত করা হয়েছে এবং TWA-র জন্য Digital Asset Links (`assetlinks.json`) কনফিগার করা হয়েছে।',
          en: 'Added server-side Firebase ID token and app client verification for book download tokens, and configured Digital Asset Links (`assetlinks.json`) for TWA.',
        },
      ],
    },
  },
];

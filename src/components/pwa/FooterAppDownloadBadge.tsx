import { Share, X } from 'lucide-react';
import { useState } from 'react';
import { OFFICIAL_PLAY_STORE_URL } from '../../config/appLinks.ts';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';
import { isSafeHttpUrl } from '../../utils/format.ts';

function PlayIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-6 w-6 shrink-0"
      fill="none"
    >
      <path d="M3.6 2.3C3.2 2.7 3 3.3 3 4.1v15.8c0 .8.2 1.4.6 1.8l.1.1 8.8-8.8v-.2L3.7 2.2l-.1.1Z" fill="#32BBFF" />
      <path d="M15.4 15.9 12.5 13v-.2l2.9-2.9.1.1 3.5 2c1 .6 1 1.5 0 2l-3.5 2-.1-.1Z" fill="#FFBC00" />
      <path d="M15.5 15.8 12.5 12.8 3.6 21.7c.3.3.9.4 1.5 0l10.4-5.9Z" fill="#FF3A44" />
      <path d="M15.5 9.8 5.1 3.9c-.6-.4-1.2-.3-1.5 0l8.9 8.9 3-3Z" fill="#00E676" />
    </svg>
  );
}

export function FooterAppDownloadBadge() {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  const hasOfficialPlayStore = isSafeHttpUrl(OFFICIAL_PLAY_STORE_URL);

  // If already installed as a standalone PWA and no Play Store listing exists, hide prompt
  if (isInstalled && !hasOfficialPlayStore) {
    return null;
  }

  const handleClick = () => {
    if (isInstallable) {
      void install();
      return;
    }
    setShowGuide(true);
  };

  const badgeInner = (
    <>
      <PlayIcon />
      <span className="flex min-w-0 flex-col items-start text-left leading-tight">
        <span className="text-[10px] font-medium tracking-wide text-white/75">
          {hasOfficialPlayStore ? 'Google Play' : 'ওয়েব অ্যাপ (PWA)'}
        </span>
        <span className="mt-0.5 text-[13.5px] font-semibold whitespace-nowrap text-white">
          অ্যাপ ডাউনলোড করুন
        </span>
      </span>
    </>
  );

  const badgeClass =
    'mt-4 inline-flex min-h-[46px] items-center gap-2.5 rounded-xl border border-[#1E3356] bg-[#0B192C] px-3.5 py-2 text-white transition-colors hover:bg-[#102447] active:scale-[0.98] dark:border-[#334E73] dark:bg-[#0B1526] dark:hover:bg-[#173054]';

  return (
    <>
      {hasOfficialPlayStore ? (
        <a
          href={OFFICIAL_PLAY_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="Google Play থেকে অ্যাপ ডাউনলোড করুন"
          className={badgeClass}
        >
          {badgeInner}
        </a>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          aria-label="মোবাইল বই ওয়েব অ্যাপ ইনস্টল করুন"
          className={badgeClass}
        >
          {badgeInner}
        </button>
      )}

      {showGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="অ্যাপ ইনস্টল করার নির্দেশনা"
          onClick={() => setShowGuide(false)}
        >
          <div
            className="animate-sheet-up w-full max-w-sm rounded-t-2xl border border-[#E2E8F0] bg-white p-5 text-[#0B192C] shadow-xl sm:rounded-2xl dark:border-[#24395A] dark:bg-[#13223A] dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="MOBILE BOI"
                  className="h-10 w-10 rounded-xl border border-[#E2E8F0] dark:border-[#24395A]"
                />
                <div>
                  <h3 className="text-[15.5px] font-semibold">মোবাইল বই ইনস্টল করুন</h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {isIOS ? 'iPhone ও iPad (Safari)' : 'ব্রাউজার থেকে হোম স্ক্রিনে যুক্ত করুন'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="বন্ধ করুন"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg hover:bg-[#F1F5F9] dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-4 space-y-2.5 text-[13.5px] leading-[1.6] text-[#334155] dark:text-[#CBD5E1]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#102447] text-[11px] font-semibold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                    ১
                  </span>
                  <span>
                    Safari ব্রাউজারের <Share className="mx-0.5 inline h-3.5 w-3.5" />{' '}
                    <strong>Share</strong> বাটনে ট্যাপ করুন।
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#102447] text-[11px] font-semibold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                    ২
                  </span>
                  <span>
                    <strong>Add to Home Screen</strong> নির্বাচন করুন।
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#102447] text-[11px] font-semibold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                    ৩
                  </span>
                  <span>
                    ডানে <strong>Add</strong> চাপলেই অ্যাপটি হোম স্ক্রিনে যুক্ত হবে।
                  </span>
                </li>
              </ol>
            ) : (
              <ol className="mt-4 space-y-2.5 text-[13.5px] leading-[1.6] text-[#334155] dark:text-[#CBD5E1]">
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#102447] text-[11px] font-semibold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                    ১
                  </span>
                  <span>ব্রাউজারের উপরের মেনু (⋮) আইকনে ট্যাপ করুন।</span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#102447] text-[11px] font-semibold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                    ২
                  </span>
                  <span>
                    <strong>Add to Home screen</strong> অথবা <strong>Install app</strong> নির্বাচন করুন।
                  </span>
                </li>
                <li className="flex items-start gap-2.5">
                  <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#102447] text-[11px] font-semibold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                    ৩
                  </span>
                  <span>
                    এই অ্যাপটি বর্তমানে PWA ওয়েব অ্যাপ হিসেবে প্রকাশিত; অফিসিয়াল Play Store লিংক এখনো যুক্ত হয়নি।
                  </span>
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-5 min-h-[42px] w-full rounded-xl bg-[#102447] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] dark:bg-[#C4A46B] dark:text-[#0B192C]"
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}
    </>
  );
}

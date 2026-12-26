import { Download, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';

interface PWAInstallButtonProps {
  variant?: 'row' | 'pill';
}

export function PWAInstallButton({ variant = 'row' }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  // Never show install prompt when already running as an installed standalone app
  if (isInstalled) return null;

  // Hide when neither native install prompt nor iOS manual guide applies
  if (!isInstallable && !isIOS) return null;

  const handleClick = () => {
    if (isInstallable) {
      void install();
    } else if (isIOS) {
      setShowIOSGuide(true);
    }
  };

  return (
    <>
      {variant === 'row' ? (
        <button
          type="button"
          onClick={handleClick}
          className="flex w-full items-center gap-2.5 px-3 text-left transition-colors duration-150 ease-out hover:bg-[#0B192C]/[0.03] active:bg-[#0B192C]/[0.06] dark:hover:bg-white/[0.04] dark:active:bg-white/[0.08]"
        >
          <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
            <Smartphone className="h-[18px] w-[18px] text-[#0D9488] dark:text-[#2DD4BF]" strokeWidth={1.9} />
          </span>
          <span className="flex min-h-[40px] min-w-0 flex-1 items-center justify-between gap-2 py-1.5 sm:min-h-[42px] sm:py-2">
            <span className="truncate text-[13.5px] font-medium leading-[1.3] text-[#0B192C] sm:text-[14px] dark:text-white">
              অ্যাপ ইনস্টল করুন
            </span>
            <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#102447] px-2 py-0.5 text-[11px] font-semibold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
              <Download className="h-3 w-3" />
              <span>{isIOS ? 'গাইড' : 'ইনস্টল'}</span>
            </span>
          </span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-white/15 px-2.5 text-xs font-semibold text-white transition-colors hover:bg-white/25 sm:rounded-full sm:px-3"
          aria-label="অ্যাপ ইনস্টল করুন"
        >
          <Download className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">ইনস্টল</span>
        </button>
      )}

      {showIOSGuide && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-label="আইফোন বা আইপ্যাডে অ্যাপ ইনস্টল নির্দেশনা"
          onClick={() => setShowIOSGuide(false)}
        >
          <div
            className="animate-sheet-up w-full max-w-sm rounded-t-3xl border border-[#E2E8F0] bg-white p-6 text-[#0B192C] shadow-2xl sm:rounded-2xl dark:border-[#24395A] dark:bg-[#13223A] dark:text-white"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="MOBILE BOI"
                  className="h-11 w-11 rounded-xl border border-[#E2E8F0] dark:border-[#24395A]"
                />
                <div>
                  <h3 className="text-base font-bold">মোবাইল বই ইনস্টল করুন</h3>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    iPhone ও iPad (Safari)
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                aria-label="বন্ধ করুন"
                className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F1F5F9] dark:hover:bg-white/10"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <ol className="mt-5 space-y-3 text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#102447] text-[11px] font-bold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                  ১
                </span>
                <span>
                  Safari ব্রাউজারের নিচে <Share className="mx-0.5 inline h-4 w-4" />{' '}
                  <strong>Share</strong> বাটনে ট্যাপ করুন।
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#102447] text-[11px] font-bold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                  ২
                </span>
                <span>
                  নিচে স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।
                </span>
              </li>
              <li className="flex items-start gap-2.5">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#102447] text-[11px] font-bold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                  ৩
                </span>
                <span>
                  উপরের ডানে <strong>Add</strong> চাপলেই অ্যাপটি হোম স্ক্রিনে যুক্ত হবে।
                </span>
              </li>
            </ol>

            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-[#102447] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] dark:bg-[#C4A46B] dark:text-[#0B192C]"
            >
              বুঝেছি
            </button>
          </div>
        </div>
      )}
    </>
  );
}

import { CheckCircle2, Download, MoreVertical, Share, Smartphone, X } from 'lucide-react';
import { useState } from 'react';
import { useAppState } from '../../hooks/useAppState.tsx';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';

interface PWAInstallGuideModalProps {
  open: boolean;
  isIOS: boolean;
  isAndroid: boolean;
  onClose: () => void;
}

export function PWAInstallGuideModal({
  open,
  isIOS,
  isAndroid,
  onClose,
}: PWAInstallGuideModalProps) {
  const { language } = useAppState();
  const isEn = language === 'en';
  if (!open) return null;

  const deviceSubtitle = isIOS
    ? isEn
      ? 'iPhone & iPad (Safari)'
      : 'iPhone ও iPad (Safari)'
    : isAndroid
      ? isEn
        ? 'Android Browser'
        : 'Android ব্রাউজার'
      : isEn
        ? 'Install from your browser'
        : 'আপনার ব্রাউজার থেকে ইনস্টল করুন';

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={isEn ? 'MobileBoi app install guide' : 'মোবাইল বই অ্যাপ ইনস্টল নির্দেশনা'}
      onClick={onClose}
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
              <h3 className="text-base font-bold">
                {isEn ? 'Install MobileBoi' : 'মোবাইল বই ইনস্টল করুন'}
              </h3>
              <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">{deviceSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full hover:bg-[#F1F5F9] dark:hover:bg-white/10"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {isIOS ? (
          <ol className="mt-5 space-y-3 text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#112441] text-[11px] font-bold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                {isEn ? '1' : '১'}
              </span>
              <span>
                {isEn ? (
                  <>
                    Tap the <Share className="mx-0.5 inline h-4 w-4" /> <strong>Share</strong> button at the bottom of Safari.
                  </>
                ) : (
                  <>
                    Safari ব্রাউজারের নিচে <Share className="mx-0.5 inline h-4 w-4" />{' '}
                    <strong>Share</strong> বাটনে ট্যাপ করুন।
                  </>
                )}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#112441] text-[11px] font-bold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                {isEn ? '2' : '২'}
              </span>
              <span>
                {isEn ? (
                  <>
                    Scroll down and select <strong>Add to Home Screen</strong>.
                  </>
                ) : (
                  <>
                    নিচে স্ক্রল করে <strong>Add to Home Screen</strong> নির্বাচন করুন।
                  </>
                )}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#112441] text-[11px] font-bold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                {isEn ? '3' : '৩'}
              </span>
              <span>
                {isEn ? (
                  <>
                    Tap <strong>Add</strong> at the top right to add the app to your home screen.
                  </>
                ) : (
                  <>
                    উপরের ডানে <strong>Add</strong> চাপলেই অ্যাপটি হোম স্ক্রিনে যুক্ত হবে।
                  </>
                )}
              </span>
            </li>
          </ol>
        ) : isAndroid ? (
          <ol className="mt-5 space-y-3 text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#112441] text-[11px] font-bold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                {isEn ? '1' : '১'}
              </span>
              <span>
                {isEn ? (
                  <>
                    Tap the <MoreVertical className="mx-0.5 inline h-4 w-4" /> <strong>Menu</strong> icon at the top right of Chrome.
                  </>
                ) : (
                  <>
                    Chrome বা আপনার ব্রাউজারের উপরের ডানে{' '}
                    <MoreVertical className="mx-0.5 inline h-4 w-4" /> <strong>মেনু</strong> আইকনে ট্যাপ করুন।
                  </>
                )}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#112441] text-[11px] font-bold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                {isEn ? '2' : '২'}
              </span>
              <span>
                {isEn ? (
                  <>
                    Choose <strong>Install app</strong> or <strong>Add to Home screen</strong>.
                  </>
                ) : (
                  <>
                    তালিকা থেকে <strong>Install app</strong> অথবা{' '}
                    <strong>Add to Home screen</strong> বেছে নিন।
                  </>
                )}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#112441] text-[11px] font-bold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                {isEn ? '3' : '৩'}
              </span>
              <span>
                {isEn ? (
                  <>
                    Confirm <strong>Install</strong> to place the app on your home screen.
                  </>
                ) : (
                  <>
                    <strong>Install</strong> নিশ্চিত করলেই অ্যাপটি মোবাইলের হোম স্ক্রিনে যুক্ত হবে।
                  </>
                )}
              </span>
            </li>
          </ol>
        ) : (
          <ol className="mt-5 space-y-3 text-sm leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#112441] text-[11px] font-bold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                {isEn ? '1' : '১'}
              </span>
              <span>
                {isEn ? (
                  <>
                    Click the <strong>Install</strong> icon on the right side of the Chrome or Edge address bar.
                  </>
                ) : (
                  <>
                    Chrome বা Edge ব্রাউজারের অ্যাড্রেস বারের ডানদিকে থাকা{' '}
                    <strong>Install</strong> আইকনে ক্লিক করুন।
                  </>
                )}
              </span>
            </li>
            <li className="flex items-start gap-2.5">
              <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[#112441] text-[11px] font-bold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                {isEn ? '2' : '২'}
              </span>
              <span>
                {isEn ? (
                  <>
                    Or select <strong>Install MOBILE BOI</strong> from the browser menu.
                  </>
                ) : (
                  <>
                    অথবা ব্রাউজার মেনু থেকে <strong>Install MOBILE BOI</strong> নির্বাচন করুন।
                  </>
                )}
              </span>
            </li>
          </ol>
        )}

        <button
          type="button"
          onClick={onClose}
          className="mt-6 min-h-[44px] w-full rounded-xl bg-[#112441] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] dark:bg-[#C4A46B] dark:text-[#0B192C]"
        >
          {isEn ? 'Got it' : 'বুঝেছি'}
        </button>
      </div>
    </div>
  );
}

interface PWAInstallButtonProps {
  variant?: 'row' | 'pill';
  isLast?: boolean;
}

export function PWAInstallButton({ variant = 'row', isLast = true }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const { language } = useAppState();
  const isEn = language === 'en';
  const [showGuide, setShowGuide] = useState(false);

  const handleClick = () => {
    if (isInstalled) return;
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  if (variant === 'row') {
    return (
      <>
        <button
          type="button"
          onClick={handleClick}
          disabled={isInstalled}
          className={`flex w-full items-center gap-2.5 px-3 text-left transition-colors duration-150 ease-out ${
            isInstalled
              ? 'cursor-default opacity-85'
              : 'hover:bg-[#0B192C]/[0.03] active:bg-[#0B192C]/[0.06] dark:hover:bg-white/[0.04] dark:active:bg-white/[0.08]'
          }`}
        >
          <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
            {isInstalled ? (
              <CheckCircle2 className="h-[18px] w-[18px] text-emerald-600 dark:text-emerald-400" strokeWidth={1.9} />
            ) : (
              <Smartphone className="h-[18px] w-[18px] text-[#0D9488] dark:text-[#2DD4BF]" strokeWidth={1.9} />
            )}
          </span>
          <span
            className={`flex min-h-[40px] min-w-0 flex-1 items-center justify-between gap-2 py-1.5 sm:min-h-[42px] sm:py-2 ${
              isLast ? '' : 'border-b border-[#E5E7EB] dark:border-[#24395A]'
            }`}
          >
            <span className="truncate text-[13.5px] font-medium leading-[1.3] text-[#0B192C] sm:text-[14px] dark:text-white">
              {isInstalled
                ? isEn
                  ? 'App Installed'
                  : 'অ্যাপ ইনস্টল করা হয়েছে'
                : isEn
                  ? 'Install App'
                  : 'অ্যাপ ইনস্টল করুন'}
            </span>
            {isInstalled ? (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
                {isEn ? 'Installed' : 'ইনস্টলড'}
              </span>
            ) : (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#112441] px-2 py-0.5 text-[11px] font-semibold text-white dark:bg-[#C4A46B] dark:text-[#0B192C]">
                <Download className="h-3 w-3" />
                <span>
                  {isInstallable
                    ? isEn
                      ? 'Install'
                      : 'ইনস্টল'
                    : isEn
                      ? 'Guide'
                      : 'গাইড'}
                </span>
              </span>
            )}
          </span>
        </button>

        <PWAInstallGuideModal
          open={showGuide}
          isIOS={isIOS}
          isAndroid={isAndroid}
          onClose={() => setShowGuide(false)}
        />
      </>
    );
  }

  return (
    <>
      {isInstalled ? (
        <span
          aria-label={isEn ? 'App installed' : 'অ্যাপ ইনস্টল করা হয়েছে'}
          className="inline-flex h-[36px] shrink-0 items-center gap-1.5 rounded-[10px] border border-emerald-400/30 bg-emerald-500/15 px-2.5 text-xs font-semibold whitespace-nowrap text-emerald-100 sm:h-[38px] sm:rounded-full sm:px-3"
        >
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">{isEn ? 'Installed' : 'ইনস্টল করা হয়েছে'}</span>
        </span>
      ) : (
        <button
          type="button"
          onClick={handleClick}
          className="inline-flex h-[36px] shrink-0 items-center gap-1.5 rounded-[10px] bg-white/15 px-2.5 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-white/25 active:scale-[0.97] sm:h-[38px] sm:rounded-full sm:px-3"
          aria-label={isEn ? 'Install app' : 'অ্যাপ ইনস্টল করুন'}
        >
          <Download className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline">{isEn ? 'Install App' : 'ইনস্টল করুন'}</span>
        </button>
      )}

      <PWAInstallGuideModal
        open={showGuide}
        isIOS={isIOS}
        isAndroid={isAndroid}
        onClose={() => setShowGuide(false)}
      />
    </>
  );
}

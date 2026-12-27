import { AlertCircle, ExternalLink, RotateCw } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { ReaderTheme } from '../../types/index.ts';

interface GoogleDrivePdfPreviewProps {
  previewUrl: string | null;
  openUrl: string | null;
  title: string;
  readerTheme?: ReaderTheme;
  compact?: boolean;
  onStatusChange?: (stage: 'loading-pdf' | 'ready' | 'error', message: string) => void;
}

const LOAD_TIMEOUT_MS = 12_000;
const ERROR_MESSAGE =
  'বইটি প্রদর্শন করা যাচ্ছে না। অনুগ্রহ করে Google Drive-এর শেয়ারিং অনুমতি অথবা ইন্টারনেট সংযোগ পরীক্ষা করুন।';

export function GoogleDrivePdfPreview({
  previewUrl,
  openUrl,
  title,
  readerTheme = 'light',
  compact = false,
  onStatusChange,
}: GoogleDrivePdfPreviewProps) {
  const [stage, setStage] = useState<'loading' | 'loaded' | 'error'>(previewUrl ? 'loading' : 'error');
  const [retryKey, setRetryKey] = useState(0);

  useEffect(() => {
    if (!previewUrl) {
      setStage('error');
      onStatusChange?.('error', 'সঠিক Google Drive File ID পাওয়া যায়নি');
      return;
    }

    setStage('loading');
    onStatusChange?.('loading-pdf', 'Google Drive প্রিভিউ লোড হচ্ছে...');

    const timer = window.setTimeout(() => {
      setStage((prev) => {
        if (prev === 'loading') {
          onStatusChange?.('error', 'প্রিভিউ লোড হতে বেশি সময় নিচ্ছে');
          return 'error';
        }
        return prev;
      });
    }, LOAD_TIMEOUT_MS);

    return () => {
      window.clearTimeout(timer);
    };
  }, [previewUrl, retryKey, onStatusChange]);

  const handleLoad = () => {
    // Note: iframe onLoad fires even if Google Drive shows a permission/sign-in page,
    // so we report "loaded" honestly without guaranteeing the PDF pages are accessible.
    setStage('loaded');
    onStatusChange?.('ready', 'Google Drive প্রিভিউ খোলা হয়েছে');
  };

  const handleError = () => {
    setStage('error');
    onStatusChange?.('error', 'Google Drive প্রিভিউ লোড করা যায়নি');
  };

  const handleRetry = () => {
    setRetryKey((prev) => prev + 1);
  };

  const theme =
    readerTheme === 'dark'
      ? {
          wrapper: 'bg-[#0B1526]',
          bar: 'border-[#1E3150] bg-[#0F213D] text-[#CBD5E1]',
          card: 'border-[#253B5E] bg-[#0F213D] text-[#F1F5F9]',
          muted: 'text-[#94A3B8]',
          btnPrimary: 'bg-[#C4A46B] text-[#0B192C] hover:bg-[#D4B882]',
          btnOutline: 'border-[#2E486E] bg-[#162C4E] text-[#F1F5F9] hover:bg-[#1E3A63]',
          spinner: 'border-[#253B5E] border-t-[#C4A46B]',
        }
      : readerTheme === 'sepia'
        ? {
            wrapper: 'bg-[#F3EAD7]',
            bar: 'border-[#E0D4B8] bg-[#FAF4E6] text-[#5C4421]',
            card: 'border-[#D9CCB0] bg-[#FFFBF2] text-[#3B2E1E]',
            muted: 'text-[#6B563A]',
            btnPrimary: 'bg-[#5C4421] text-white hover:bg-[#49361A]',
            btnOutline: 'border-[#D9CCB0] bg-[#FFFBF2] text-[#3B2E1E] hover:bg-[#EFE4CB]',
            spinner: 'border-[#D9CCB0] border-t-[#5C4421]',
          }
        : {
            wrapper: 'bg-[#F1F5F9]',
            bar: 'border-[#E2E8F0] bg-white text-[#475569]',
            card: 'border-[#E2E8F0] bg-white text-[#0B192C]',
            muted: 'text-[#64748B]',
            btnPrimary: 'bg-[#102447] text-white hover:bg-[#17365D]',
            btnOutline: 'border-[#CBD5E1] bg-white text-[#0B192C] hover:bg-[#F7F8FA]',
            spinner: 'border-[#CBD5E1] border-t-[#102447]',
          };

  return (
    <div
      className={`flex w-full flex-col ${
        compact ? '' : 'h-full min-h-0 flex-1'
      } ${theme.wrapper}`}
    >
      {/* Full-area Preview Viewport (definite height via absolute iframe — never collapses to 150px) */}
      <div
        className={`relative w-full ${
          compact
            ? 'h-[380px] overflow-hidden rounded-t-xl border border-b-0 border-[#E2E8F0] dark:border-[#253B5E]'
            : 'min-h-0 flex-1'
        }`}
      >
        {stage === 'loading' && (
          <div
            role="status"
            className={`absolute inset-0 z-10 flex flex-col items-center justify-center px-4 text-center ${theme.wrapper}`}
          >
            <div className={`h-8 w-8 animate-spin rounded-full border-[3px] ${theme.spinner}`} />
            <p className="mt-3 text-sm font-medium text-[#0B192C] dark:text-[#F1F5F9]">
              {compact ? 'Google Drive থেকে বইটি লোড হচ্ছে...' : 'বইটি খোলা হচ্ছে...'}
            </p>
          </div>
        )}

        {stage === 'error' ? (
          <div className="absolute inset-0 flex items-center justify-center p-4">
            <div className={`w-full max-w-md rounded-xl border p-5 text-center sm:p-6 ${theme.card}`}>
              <AlertCircle className="mx-auto h-7 w-7 text-[#BA1A1A] dark:text-[#FFB4AB]" />
              {compact ? (
                <>
                  <h2 className="mt-2.5 text-base font-semibold">প্রিভিউ লোড হয়নি</h2>
                  <p className={`mt-1.5 text-[13.5px] leading-[1.65] ${theme.muted}`}>
                    {previewUrl
                      ? ERROR_MESSAGE
                      : 'এই Google Drive লিংক থেকে সঠিক File ID পাওয়া যায়নি। অনুগ্রহ করে শেয়ারিং লিংকটি যাচাই করুন।'}
                  </p>
                </>
              ) : (
                <p className={`mt-2.5 text-sm font-medium leading-[1.6] ${theme.muted}`}>
                  বইটি খুলতে সমস্যা হচ্ছে। আবার চেষ্টা করুন।
                </p>
              )}
              <div className="mt-4 flex flex-col justify-center gap-2 sm:flex-row">
                {previewUrl && (
                  <button
                    type="button"
                    onClick={handleRetry}
                    className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition-colors ${theme.btnPrimary}`}
                  >
                    <RotateCw className="h-4 w-4 shrink-0" />
                    <span>আবার চেষ্টা করুন</span>
                  </button>
                )}
                {compact && openUrl && (
                  <a
                    href={openUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={`inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-medium transition-colors ${theme.btnOutline}`}
                  >
                    <ExternalLink className="h-4 w-4 shrink-0" />
                    <span>Google Drive-এ খুলুন</span>
                  </a>
                )}
              </div>
            </div>
          </div>
        ) : previewUrl ? (
          <>
            <iframe
              key={`${previewUrl}-${retryKey}`}
              src={previewUrl}
              title={`${title} — বইয়ের প্রিভিউ`}
              allow="autoplay; fullscreen"
              allowFullScreen
              referrerPolicy="no-referrer"
              sandbox="allow-scripts allow-same-origin allow-forms"
              onLoad={handleLoad}
              onError={handleError}
              className="absolute inset-0 block h-full w-full border-0 bg-white"
            />
            {!compact && (
              <div
                aria-hidden="true"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onPointerDown={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onTouchStart={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onTouchEnd={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                }}
                className="pointer-events-auto absolute top-2 right-2 z-20 flex h-12 w-12 touch-none select-none items-center justify-center rounded-[10px] bg-[#112441] p-1.5"
              >
                <picture className="pointer-events-none flex h-full w-full items-center justify-center select-none">
                  <source srcSet="/assets/aistudio/logo-overlay-badge.webp" type="image/webp" />
                  <img
                    src="/assets/aistudio/20261226_184646_2b97065f.png"
                    alt=""
                    width={32}
                    height={28}
                    draggable={false}
                    decoding="async"
                    className="pointer-events-none h-auto max-h-[30px] w-auto max-w-[34px] select-none object-contain"
                  />
                </picture>
              </div>
            )}
          </>
        ) : null}
      </div>

      {/* Helper footer bar shown ONLY in Admin compact preview so full Reader keeps maximum height */}
      {compact && (
        <div
          className={`flex flex-col gap-2 rounded-b-xl border border-[#E2E8F0] px-3 py-2.5 text-xs sm:flex-row sm:items-center sm:justify-between dark:border-[#253B5E] ${theme.bar}`}
        >
          <p className="leading-[1.5]">
            {stage === 'error'
              ? 'সরাসরি প্রিভিউ সমস্যা হলে Google Drive-এ খুলে যাচাই করুন।'
              : 'Google Drive-এ “Anyone with the link → Viewer” চালু না থাকলে বইটি দেখা যাবে না।'}
          </p>

          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={handleRetry}
              className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg border px-2.5 font-medium whitespace-nowrap transition-colors ${theme.btnOutline}`}
            >
              <RotateCw className="h-3.5 w-3.5 shrink-0" />
              <span>আবার চেষ্টা</span>
            </button>

            {openUrl && (
              <a
                href={openUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={`inline-flex min-h-[32px] items-center gap-1.5 rounded-lg px-2.5 font-semibold whitespace-nowrap transition-colors ${theme.btnPrimary}`}
              >
                <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                <span>Drive-এ খুলুন</span>
              </a>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

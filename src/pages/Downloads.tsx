import { BookOpen, Download, ExternalLink, RotateCw, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState.tsx';
import { formatBengaliDate } from '../utils/format.ts';

function formatBytes(bytes?: number): string {
  if (!bytes) return 'PDF';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function DownloadCover({ src, alt }: { src: string; alt: string }) {
  const [failed, setFailed] = useState(false);
  if (!src || failed) {
    return (
      <div className="flex aspect-[2/3] w-12 shrink-0 items-center justify-center rounded-[10px] border border-[#E2E8F0] bg-[#F5F7FA] text-[#64748B] sm:w-14 dark:border-[#24395A] dark:bg-[#0F1D32]">
        <BookOpen className="h-5 w-5" strokeWidth={1.8} />
      </div>
    );
  }
  return (
    <div className="aspect-[2/3] w-12 shrink-0 overflow-hidden rounded-[10px] border border-[#E2E8F0] bg-[#F5F7FA] sm:w-14 dark:border-[#24395A] dark:bg-[#0F1D32]">
      <img
        src={src}
        alt={alt}
        referrerPolicy="no-referrer"
        onError={() => setFailed(true)}
        className="h-full w-full object-contain object-center"
      />
    </div>
  );
}

function PdfDownloadIcon() {
  return (
    <svg
      viewBox="0 0 112 104"
      fill="none"
      aria-hidden="true"
      className="h-[88px] w-[96px] sm:h-[96px] sm:w-[104px]"
    >
      {/* Subtle top-right corner rays */}
      <path d="M84 13L88 6" stroke="#9AA8B8" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M92 22L100 18" stroke="#9AA8B8" strokeWidth="3.5" strokeLinecap="round" />
      <path d="M94 34L103 34" stroke="#9AA8B8" strokeWidth="3.5" strokeLinecap="round" />

      {/* Folded-corner document outline */}
      <path
        d="M32 14H66L84 32V82C84 87.5228 79.5228 92 74 92H32C26.4772 92 22 87.5228 22 82V24C22 18.4772 26.4772 14 32 14Z"
        stroke="#8B9BAC"
        strokeWidth="3.8"
        strokeLinejoin="round"
        className="fill-transparent dark:stroke-[#94A3B8]"
      />
      <path
        d="M66 14V26C66 29.3137 68.6863 32 72 32H84"
        stroke="#8B9BAC"
        strokeWidth="3.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="dark:stroke-[#94A3B8]"
      />

      {/* Red PDF badge */}
      <rect x="10" y="45" width="42" height="22" rx="5" fill="#DC4437" />
      <text
        x="31"
        y="60.5"
        textAnchor="middle"
        fill="#FFFFFF"
        fontSize="13.5"
        fontWeight="700"
        fontFamily="Inter, system-ui, sans-serif"
        letterSpacing="0.03em"
      >
        PDF
      </text>

      {/* Download arrow & tray */}
      <path
        d="M64 49V69"
        stroke="#78889A"
        strokeWidth="3.6"
        strokeLinecap="round"
        className="dark:stroke-[#CBD5E1]"
      />
      <path
        d="M55.5 61.5L64 70L72.5 61.5"
        stroke="#78889A"
        strokeWidth="3.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="dark:stroke-[#CBD5E1]"
      />
      <path
        d="M55 79H73"
        stroke="#78889A"
        strokeWidth="3.6"
        strokeLinecap="round"
        className="dark:stroke-[#CBD5E1]"
      />
    </svg>
  );
}

export function Downloads() {
  const { downloads, removeDownloadRecord, language } = useAppState();
  const isEn = language === 'en';

  return (
    <div className="mx-auto max-w-[960px] px-4 pt-3.5 pb-6 sm:px-6 sm:pt-5 sm:pb-8">
      <div className="w-fit">
        <h1 className="text-[22px] font-bold leading-[1.25] tracking-[-0.01em] text-[#0B192C] sm:text-[25px] dark:text-white">
          {isEn ? 'Downloads' : 'ডাউনলোড তালিকা'}
        </h1>
        <div
          aria-hidden="true"
          className="mt-1.5 h-[3px] w-[142px] rounded-full bg-[linear-gradient(90deg,#1689F5_0%,rgba(22,137,245,0.45)_58%,rgba(22,137,245,0)_100%)]"
        />
      </div>

      {downloads.length === 0 ? (
        <div className="flex flex-col items-center justify-center px-2 pt-10 pb-8 text-center sm:pt-14 sm:pb-12">
          <PdfDownloadIcon />
          <p className="mt-4 text-[16px] font-medium leading-[1.45] text-[#101828] sm:text-[17px] dark:text-[#E2E8F0]">
            {isEn ? 'No books downloaded yet.' : 'এখনো কোনো বই ডাউনলোড করা হয়নি।'}
          </p>
          <Link
            to="/explore"
            className="mt-6 inline-flex min-h-[46px] min-w-[164px] items-center justify-center gap-2 rounded-[14px] bg-[#112440] px-6 py-2.5 text-[15px] font-semibold text-white transition-colors duration-150 hover:bg-[#233C5E] active:scale-[0.98]"
          >
            <Download className="h-[18px] w-[18px] shrink-0" strokeWidth={2.1} aria-hidden="true" />
            <span>{isEn ? 'Explore Books' : 'বই খুঁজুন'}</span>
          </Link>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {downloads.map((item) => (
            <article
              key={`${item.slug}-${item.downloadedAt}`}
              className="mb-card flex flex-col gap-3 rounded-[16px] p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:p-4"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                <DownloadCover src={item.coverUrl} alt={item.title} />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-[15.5px] font-bold leading-[1.45] text-[#101828] dark:text-white">
                    {item.title}
                  </h2>
                  <p className="truncate text-[12.5px] leading-[1.45] text-[#64748B] dark:text-[#94A3B8]">
                    {item.author}
                  </p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-1.5 font-mono text-[11px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                    <span className="whitespace-nowrap">{formatBytes(item.fileSizeBytes)}</span>
                    <span aria-hidden="true">·</span>
                    <span className="whitespace-nowrap">{formatBengaliDate(item.downloadedAt)}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 sm:shrink-0">
                <Link
                  to={`/read/${encodeURIComponent(item.slug)}`}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[12px] border border-[#E2E8F0] px-3.5 text-[12.5px] font-medium whitespace-nowrap text-[#101828] transition-all duration-150 hover:bg-[#F5F7FA] active:scale-[0.97] sm:flex-none dark:border-[#24395A] dark:text-white dark:hover:bg-white/10"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
                  <span>{isEn ? 'Read' : 'পড়ুন'}</span>
                </Link>
                <Link
                  to={`/book/${encodeURIComponent(item.slug)}`}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-[#112440] px-3.5 text-[12.5px] font-semibold whitespace-nowrap text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97] sm:flex-none"
                >
                  <RotateCw className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
                  <span>{isEn ? 'Again' : 'আবার'}</span>
                </Link>
                <button
                  type="button"
                  onClick={() => removeDownloadRecord(item.slug)}
                  aria-label={isEn ? 'Remove from list' : 'তালিকা থেকে সরান'}
                  className="inline-flex h-[40px] w-[40px] shrink-0 items-center justify-center rounded-[12px] border border-[#DC2626]/25 text-[#DC2626] transition-all duration-150 hover:bg-[#DC2626]/10 active:scale-[0.97]"
                >
                  <Trash2 className="h-4 w-4" strokeWidth={1.9} />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

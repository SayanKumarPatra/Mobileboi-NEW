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

export function Downloads() {
  const { downloads, removeDownloadRecord } = useAppState();

  return (
    <div className="mx-auto max-w-[960px] px-4 py-4 sm:px-6 sm:py-6">
      <h1 className="text-[22px] font-semibold tracking-[-0.01em] text-[#0B192C] sm:text-[26px] dark:text-white">
        ডাউনলোড তালিকা
      </h1>
      <p className="mt-0.5 text-[13px] leading-[1.55] text-[#64748B] sm:text-sm dark:text-[#94A3B8]">
        আপনার ডাউনলোড করা PDF বইগুলোর ইতিহাস (মূল ফাইল ব্রাউজারের ডাউনলোড ফোল্ডারে সংরক্ষিত থাকে)
      </p>

      {downloads.length === 0 ? (
        <div className="mt-6 rounded-[18px] border border-[#E2E8F0] bg-white p-10 text-center shadow-[0_2px_8px_rgba(17,36,64,0.04)] dark:border-[#24395A] dark:bg-[#13223A]">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-[16px] bg-[#112440]/[0.06] text-[#112440] dark:bg-white/10 dark:text-[#F4C542]">
            <Download className="h-7 w-7" strokeWidth={1.8} />
          </div>
          <h2 className="mt-3.5 text-[17px] font-bold text-[#101828] sm:text-lg dark:text-white">
            আপনার ডাউনলোড করা বই এখানে দেখা যাবে।
          </h2>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            যেকোনো বইয়ের পাতা থেকে PDF ডাউনলোড করলে সেটি এই তালিকায় যুক্ত হবে।
          </p>
          <Link
            to="/explore"
            className="mt-4 inline-flex min-h-[44px] items-center justify-center rounded-[12px] bg-[#112440] px-5 py-2 text-sm font-semibold text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97]"
          >
            বই খুঁজুন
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
                  <span>পড়ুন</span>
                </Link>
                <Link
                  to={`/book/${encodeURIComponent(item.slug)}`}
                  className="inline-flex min-h-[40px] flex-1 items-center justify-center gap-1.5 rounded-[12px] bg-[#112440] px-3.5 text-[12.5px] font-semibold whitespace-nowrap text-white transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.97] sm:flex-none"
                >
                  <RotateCw className="h-3.5 w-3.5 shrink-0" strokeWidth={1.9} />
                  <span>আবার</span>
                </Link>
                <button
                  type="button"
                  onClick={() => removeDownloadRecord(item.slug)}
                  aria-label="তালিকা থেকে সরান"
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

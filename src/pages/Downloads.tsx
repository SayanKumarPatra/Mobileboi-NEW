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
      <div className="flex aspect-[3/4] w-12 shrink-0 items-center justify-center rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] text-[#64748B] sm:w-14 dark:border-[#24395A] dark:bg-[#0B1526]">
        <BookOpen className="h-5 w-5" />
      </div>
    );
  }
  return (
    <img
      src={src}
      alt={alt}
      referrerPolicy="no-referrer"
      onError={() => setFailed(true)}
      className="aspect-[3/4] w-12 shrink-0 rounded-lg border border-[#E2E8F0] object-cover sm:w-14 dark:border-[#24395A]"
    />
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
        <div className="mt-6 rounded-xl border border-[#E2E8F0] bg-white p-10 text-center dark:border-[#24395A] dark:bg-[#13223A]">
          <Download className="mx-auto h-9 w-9 text-[#64748B]" />
          <h2 className="mt-3 text-base font-semibold text-[#0B192C] sm:text-lg dark:text-white">
            কোনো ডাউনলোড রেকর্ড নেই
          </h2>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            যেকোনো বইয়ের পাতা থেকে PDF ডাউনলোড করলে সেটি এখানে দেখা যাবে।
          </p>
          <Link
            to="/explore"
            className="mt-4 inline-flex min-h-[42px] items-center justify-center rounded-xl bg-[#102447] px-5 py-2 text-sm font-semibold text-white hover:bg-[#17365D]"
          >
            বই খুঁজুন
          </Link>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {downloads.map((item) => (
            <article
              key={`${item.slug}-${item.downloadedAt}`}
              className="mb-card flex flex-col gap-3 rounded-xl p-3.5 sm:flex-row sm:items-center sm:gap-4 sm:p-4"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3">
                <DownloadCover src={item.coverUrl} alt={item.title} />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate text-[15px] font-semibold leading-[1.45] text-[#0B192C] dark:text-white">
                    {item.title}
                  </h2>
                  <p className="truncate text-xs leading-[1.45] text-[#64748B] dark:text-[#94A3B8]">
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
                  className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg border border-[#E2E8F0] px-3 text-xs font-medium whitespace-nowrap text-[#0B192C] transition-colors hover:bg-[#F1F5F9] sm:flex-none dark:border-[#24395A] dark:text-white dark:hover:bg-white/10"
                >
                  <ExternalLink className="h-3.5 w-3.5 shrink-0" />
                  <span>পড়ুন</span>
                </Link>
                <Link
                  to={`/book/${encodeURIComponent(item.slug)}`}
                  className="inline-flex min-h-[36px] flex-1 items-center justify-center gap-1.5 rounded-lg bg-[#102447] px-3 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#17365D] sm:flex-none"
                >
                  <RotateCw className="h-3.5 w-3.5 shrink-0" />
                  <span>আবার</span>
                </Link>
                <button
                  type="button"
                  onClick={() => removeDownloadRecord(item.slug)}
                  aria-label="তালিকা থেকে সরান"
                  className="inline-flex h-[36px] w-[36px] shrink-0 items-center justify-center rounded-lg border border-[#BA1A1A]/25 text-[#BA1A1A] transition-colors hover:bg-[#FFDAD6]/40"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

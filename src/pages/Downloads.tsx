import { Download, ExternalLink, RotateCw, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState.tsx';
import { formatBengaliDate } from '../utils/format.ts';

function formatBytes(bytes?: number): string {
  if (!bytes) return 'PDF';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function Downloads() {
  const { downloads, recordDownload, removeDownloadRecord } = useAppState();

  return (
    <div className="mx-auto max-w-[1000px] px-4 py-4 sm:px-6 sm:py-8">
      <h1 className="text-[26px] font-bold tracking-[-0.015em] text-[#0B192C] sm:text-[32px] dark:text-white">
        ডাউনলোড তালিকা
      </h1>
      <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
        আপনার ডাউনলোড করা PDF বইগুলোর ইতিহাস (মূল ফাইল ব্রাউজারের ডাউনলোড ফোল্ডারে সংরক্ষিত থাকে)
      </p>

      {downloads.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-[#E2E8F0] bg-white p-12 text-center dark:border-[#24395A] dark:bg-[#13223A]">
          <Download className="mx-auto h-10 w-10 text-[#64748B]" />
          <h2 className="mt-3 text-lg font-bold text-[#0B192C] dark:text-white">
            কোনো ডাউনলোড রেকর্ড নেই
          </h2>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            যেকোনো বইয়ের পাতা থেকে PDF ডাউনলোড করলে সেটি এখানে দেখা যাবে।
          </p>
          <Link
            to="/explore"
            className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#102447] px-5 py-2.5 text-sm font-semibold text-white"
          >
            বই খুঁজুন
          </Link>
        </div>
      ) : (
        <div className="mt-6 space-y-3.5">
          {downloads.map((item) => (
            <article
              key={`${item.slug}-${item.downloadedAt}`}
              className="mb-card flex flex-wrap items-center gap-4 rounded-2xl p-4"
            >
              <img
                src={item.coverUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="aspect-[3/4] w-14 shrink-0 rounded-lg border border-[#E2E8F0] object-cover"
              />
              <div className="min-w-0 flex-1">
                <h2 className="truncate text-base font-bold text-[#0B192C] dark:text-white">
                  {item.title}
                </h2>
                <p className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">{item.author}</p>
                <p className="mt-1 font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {formatBytes(item.fileSizeBytes)} · {formatBengaliDate(item.downloadedAt)}
                </p>
              </div>

              <div className="flex items-center gap-2">
                <Link
                  to={`/read/${encodeURIComponent(item.slug)}`}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] px-3 text-xs font-semibold text-[#0B192C] hover:bg-[#F1F5F9] dark:border-[#24395A] dark:text-white dark:hover:bg-white/10"
                >
                  <ExternalLink className="h-3.5 w-3.5" />
                  <span>পড়ুন</span>
                </Link>
                <a
                  href={`/api/books/${encodeURIComponent(item.slug)}/file?download=1`}
                  download={`${item.slug}.pdf`}
                  onClick={() =>
                    recordDownload({
                      slug: item.slug,
                      title: item.title,
                      author: item.author,
                      coverUrl: item.coverUrl,
                      fileSizeBytes: item.fileSizeBytes,
                      status: 'completed',
                    })
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#102447] px-3 text-xs font-semibold text-white hover:bg-[#17365D]"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>আবার</span>
                </a>
                <button
                  type="button"
                  onClick={() => removeDownloadRecord(item.slug)}
                  aria-label="তালিকা থেকে সরান"
                  className="inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-[#BA1A1A]/25 text-[#BA1A1A] hover:bg-[#FFDAD6]/40"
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

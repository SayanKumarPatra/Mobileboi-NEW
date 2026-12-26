import {
  BookOpen,
  Download,
  Eye,
  Image as ImageIcon,
  List,
  Megaphone,
  Pencil,
  Plus,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/common/ConfirmDialog.tsx';
import { deleteBook, fetchAdminBooks } from '../services/api.ts';
import type { AdminStats, Book } from '../types/index.ts';
import { formatBengaliDate, toBengaliNumber } from '../utils/format.ts';

const EMPTY_STATS: AdminStats = {
  totalBooks: 0,
  publishedBooks: 0,
  unpublishedBooks: 0,
  totalUsers: 0,
  activeReaders: 0,
  totalDownloads: 0,
  totalViews: 0,
};

export function Dashboard() {
  const [books, setBooks] = useState<Book[]>([]);
  const [stats, setStats] = useState<AdminStats>(EMPTY_STATS);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [bookToDelete, setBookToDelete] = useState<Book | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminBooks();
      setBooks(data.books);
      setStats({ ...EMPTY_STATS, ...data.stats });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ড্যাশবোর্ড তথ্য লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleConfirmDelete = async () => {
    if (!bookToDelete) return;
    setDeleting(true);
    try {
      await deleteBook(bookToDelete.id);
      setBookToDelete(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বইটি মুছে ফেলা যায়নি।');
    } finally {
      setDeleting(false);
    }
  };

  // Top books by real views + downloads for chart
  const chartBooks = useMemo(() => {
    return [...books]
      .sort(
        (a, b) =>
          (b.viewsCount ?? 0) +
          (b.downloadsCount ?? 0) -
          ((a.viewsCount ?? 0) + (a.downloadsCount ?? 0))
      )
      .slice(0, 6);
  }, [books]);

  const maxChartVal = useMemo(() => {
    let max = 1;
    for (const b of chartBooks) {
      max = Math.max(max, b.viewsCount ?? 0, b.downloadsCount ?? 0);
    }
    return max;
  }, [chartBooks]);

  return (
    <div>
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9] sm:text-[30px]">
            ড্যাশবোর্ড ও পরিসংখ্যান
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            MOBILE BOI প্ল্যাটফর্মের রিয়েল-টাইম ডেটা সারসংক্ষেপ
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            to="/admin/books/add"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#17365D] sm:flex-none"
          >
            <Plus className="h-4 w-4" />
            <span>নতুন বই যোগ</span>
          </Link>
          <Link
            to="/admin/books"
            className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-semibold text-[#0B192C] whitespace-nowrap transition-colors hover:border-[#102447] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9] sm:flex-none"
          >
            <List className="h-4 w-4" />
            <span>সব বই</span>
          </Link>
        </div>
      </div>

      {/* Bento Stats Grid */}
      <div className="mt-6 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <div className="rounded-2xl bg-[#102447] p-5 text-white shadow-sm">
          <div className="flex items-center justify-between text-white/75">
            <span className="text-xs font-medium sm:text-sm">মোট বই</span>
            <BookOpen className="h-4 w-4 text-[#C4A46B]" />
          </div>
          <p className="mt-3 text-[32px] font-bold leading-[1.2] tabular-nums sm:text-[38px]">
            {loading ? '—' : toBengaliNumber(stats.totalBooks)}
          </p>
          <p className="mt-2 text-xs text-white/70">
            প্রকাশিত {toBengaliNumber(stats.publishedBooks)} · খসড়া{' '}
            {toBengaliNumber(stats.unpublishedBooks)}
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D]">
          <div className="flex items-center justify-between text-[#64748B] dark:text-[#94A3B8]">
            <span className="text-xs font-medium sm:text-sm">মোট ইউজার</span>
            <Users className="h-4 w-4 text-[#102447] dark:text-[#C4A46B]" />
          </div>
          <p className="mt-3 text-[32px] font-bold leading-[1.2] text-[#0B192C] tabular-nums dark:text-[#F1F5F9] sm:text-[38px]">
            {loading ? '—' : toBengaliNumber(stats.totalUsers)}
          </p>
          <p className="mt-2 inline-flex items-center gap-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <UserCheck className="h-3.5 w-3.5 text-emerald-600 dark:text-emerald-400" />
            <span>সক্রিয় পাঠক: {toBengaliNumber(stats.activeReaders)}</span>
          </p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D]">
          <div className="flex items-center justify-between text-[#64748B] dark:text-[#94A3B8]">
            <span className="text-xs font-medium sm:text-sm">মোট ডাউনলোড</span>
            <Download className="h-4 w-4 text-[#102447] dark:text-[#C4A46B]" />
          </div>
          <p className="mt-3 text-[32px] font-bold leading-[1.2] text-[#0B192C] tabular-nums dark:text-[#F1F5F9] sm:text-[38px]">
            {loading ? '—' : toBengaliNumber(stats.totalDownloads)}
          </p>
          <p className="mt-2 text-xs text-[#64748B] dark:text-[#94A3B8]">মূল PDF ডাউনলোড সংখ্যা</p>
        </div>

        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D]">
          <div className="flex items-center justify-between text-[#64748B] dark:text-[#94A3B8]">
            <span className="text-xs font-medium sm:text-sm">মোট ভিউ</span>
            <Eye className="h-4 w-4 text-[#102447] dark:text-[#C4A46B]" />
          </div>
          <p className="mt-3 text-[32px] font-bold leading-[1.2] text-[#0B192C] tabular-nums dark:text-[#F1F5F9] sm:text-[38px]">
            {loading ? '—' : toBengaliNumber(stats.totalViews)}
          </p>
          <p className="mt-2 text-xs text-[#64748B] dark:text-[#94A3B8]">বই বিস্তারিত ও রিডার ভিউ</p>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-3 text-sm text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]">
          {error}
        </div>
      )}

      {/* Bento Middle Row: Analytics Chart + Quick Controls */}
      <div className="mt-6 grid grid-cols-1 gap-5 lg:grid-cols-3">
        {/* Views vs Downloads Bar Chart (Real DB counts) */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] lg:col-span-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">
              শীর্ষ বইয়ের ভিউ ও ডাউনলোড
            </h2>
            <div className="flex items-center gap-4 text-xs text-[#64748B] dark:text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#102447] dark:bg-[#60A5FA]" />
                ভিউ
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-sm bg-[#C4A46B]" />
                ডাউনলোড
              </span>
            </div>
          </div>

          {loading ? (
            <div className="mt-5 h-52 animate-pulse rounded-xl bg-[#F7F8FA] dark:bg-[#0B1526]" />
          ) : chartBooks.length === 0 ? (
            <p className="mt-8 text-center text-sm text-[#64748B] dark:text-[#94A3B8]">
              পরিসংখ্যান দেখানোর জন্য এখনো কোনো বই নেই।
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {chartBooks.map((book) => {
                const views = book.viewsCount ?? 0;
                const dls = book.downloadsCount ?? 0;
                const viewsPct = Math.round((views / maxChartVal) * 100);
                const dlsPct = Math.round((dls / maxChartVal) * 100);
                return (
                  <div key={book.id}>
                    <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                      <span className="truncate font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                        {book.title}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                        {toBengaliNumber(views)} / {toBengaliNumber(dls)}
                      </span>
                    </div>
                    <div className="mt-1.5 space-y-1">
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF1F6] dark:bg-[#0B1526]">
                        <div
                          className="h-full rounded-full bg-[#102447] transition-all dark:bg-[#60A5FA]"
                          style={{ width: `${views > 0 ? Math.max(4, viewsPct) : 0}%` }}
                        />
                      </div>
                      <div className="h-2 w-full overflow-hidden rounded-full bg-[#EEF1F6] dark:bg-[#0B1526]">
                        <div
                          className="h-full rounded-full bg-[#C4A46B] transition-all"
                          style={{ width: `${dls > 0 ? Math.max(4, dlsPct) : 0}%` }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>

        {/* Quick Actions Card */}
        <section className="flex flex-col justify-between rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D]">
          <div>
            <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">দ্রুত পরিচালনা</h2>
            <p className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
              প্রয়োজনীয় সেকশনে সরাসরি যান
            </p>
            <div className="mt-4 space-y-2.5">
              <Link
                to="/admin/homepage"
                className="flex min-h-[46px] items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 text-sm font-semibold text-[#0B192C] transition-colors hover:border-[#102447] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9] dark:hover:border-[#C4A46B]"
              >
                <ImageIcon className="h-4 w-4 text-[#102447] dark:text-[#C4A46B]" />
                <span>ব্যানার ও হোমপেজ সাজান</span>
              </Link>
              <Link
                to="/admin/users"
                className="flex min-h-[46px] items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 text-sm font-semibold text-[#0B192C] transition-colors hover:border-[#102447] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9] dark:hover:border-[#C4A46B]"
              >
                <Users className="h-4 w-4 text-[#102447] dark:text-[#C4A46B]" />
                <span>ইউজার তালিকা দেখুন</span>
              </Link>
              <Link
                to="/admin/ads"
                className="flex min-h-[46px] items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 text-sm font-semibold text-[#0B192C] transition-colors hover:border-[#102447] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9] dark:hover:border-[#C4A46B]"
              >
                <Megaphone className="h-4 w-4 text-[#102447] dark:text-[#C4A46B]" />
                <span>বিজ্ঞাপন নিয়ন্ত্রণ</span>
              </Link>
            </div>
          </div>
          <p className="mt-5 text-[11px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
            সব পরিসংখ্যান সরাসরি ডাটাবেস থেকে সংগৃহীত। কোনো ডামি ডেটা দেখানো হয় না।
          </p>
        </section>
      </div>

      {/* Recent Books */}
      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-[#0B192C] dark:text-[#F1F5F9]">
            সাম্প্রতিক বইসমূহ
          </h2>
          <Link
            to="/admin/books"
            className="text-sm font-semibold text-[#102447] hover:underline dark:text-[#C4A46B]"
          >
            সব দেখুন
          </Link>
        </div>

        {loading ? (
          <div className="mt-4 space-y-3">
            {[1, 2, 3].map((idx) => (
              <div
                key={idx}
                className="h-24 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white dark:border-[#253B5E] dark:bg-[#0F213D]"
              />
            ))}
          </div>
        ) : books.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center dark:border-[#253B5E] dark:bg-[#0F213D]">
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              এখনো কোনো বই আপলোড করা হয়নি।
            </p>
          </div>
        ) : (
          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {books.slice(0, 6).map((book) => (
              <article
                key={book.id}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-5"
              >
                <div className="flex items-start gap-3.5">
                  <img
                    src={book.coverUrl}
                    alt={book.title}
                    referrerPolicy="no-referrer"
                    className="aspect-[3/4] w-14 shrink-0 rounded-lg border border-[#E2E8F0] object-cover dark:border-[#253B5E]"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-base font-bold text-[#0B192C] dark:text-[#F1F5F9]">
                        {book.title}
                      </h3>
                      <span
                        className={`shrink-0 text-xs font-semibold ${
                          book.published
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-[#BA1A1A] dark:text-[#FFB4AB]'
                        }`}
                      >
                        {book.published ? 'প্রকাশিত' : 'খসড়া'}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-sm text-[#64748B] dark:text-[#94A3B8]">
                      {book.author}
                    </p>
                    <p className="mt-1 font-mono text-[11px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                      {formatBengaliDate(book.createdAt)} · ভিউ {toBengaliNumber(book.viewsCount ?? 0)}{' '}
                      · ডাউনলোড {toBengaliNumber(book.downloadsCount ?? 0)}
                    </p>
                  </div>
                </div>

                <div className="mt-3.5 flex items-center justify-end gap-2 border-t border-[#E2E8F0]/70 pt-3 dark:border-[#253B5E]">
                  <Link
                    to={`/admin/books/${book.id}/edit`}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0B192C] transition-colors hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>সম্পাদনা</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() => setBookToDelete(book)}
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#BA1A1A]/30 bg-white px-3.5 py-1.5 text-xs font-semibold text-[#BA1A1A] transition-colors hover:bg-[#FFDAD6]/45 dark:bg-transparent dark:text-[#FFB4AB]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>মুছুন</span>
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(bookToDelete)}
        title="বইটি মুছে ফেলবেন?"
        description={
          bookToDelete
            ? `“${bookToDelete.title}” বইটি এবং এর সংশ্লিষ্ট কভার ছবি ও PDF ফাইল স্থায়ীভাবে মুছে ফেলা হবে।`
            : ''
        }
        confirmLabel="হ্যাঁ, মুছে ফেলুন"
        destructive
        loading={deleting}
        onCancel={() => setBookToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}

import {
  CheckCircle2,
  Eye,
  EyeOff,
  Flame,
  Pencil,
  Plus,
  Search,
  Star,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ConfirmDialog } from '../components/common/ConfirmDialog.tsx';
import { LiquidTabs } from '../components/common/LiquidTabs.tsx';
import { deleteBook, fetchAdminBooks, updateBookStatus } from '../services/api.ts';
import type { Book } from '../types/index.ts';
import { toBengaliNumber } from '../utils/format.ts';

type FilterTab = 'all' | 'published' | 'unpublished';

export function BookManagement() {
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterTab>('all');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [bookToDelete, setBookToDelete] = useState<Book | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadBooks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminBooks();
      setBooks(data.books);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বইয়ের তালিকা লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBooks();
  }, [loadBooks]);

  const filteredBooks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return books.filter((book) => {
      if (filter === 'published' && !book.published) return false;
      if (filter === 'unpublished' && book.published) return false;
      if (q && !book.title.toLowerCase().includes(q) && !book.author.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });
  }, [books, filter, search]);

  const handleToggleStatus = async (
    book: Book,
    patch: { published?: boolean; isFeatured?: boolean; isPopular?: boolean }
  ) => {
    setBusyId(book.id);
    setError('');
    try {
      const updated = await updateBookStatus(book.id, patch);
      setBooks((prev) => prev.map((item) => (item.id === book.id ? updated : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বইয়ের অবস্থা পরিবর্তন করা যায়নি।');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!bookToDelete) return;
    setDeleting(true);
    try {
      await deleteBook(bookToDelete.id);
      setBooks((prev) => prev.filter((item) => item.id !== bookToDelete.id));
      setBookToDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বইটি মুছে ফেলা যায়নি।');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h1 className="text-[26px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9] sm:text-[30px]">
          বই পরিচালনা
        </h1>
        <Link
          to="/admin/books/add"
          className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#102447] px-4 py-2.5 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#17365D]"
        >
          <Plus className="h-4 w-4" />
          <span>নতুন বই</span>
        </Link>
      </div>

      {/* Search & Filter */}
      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-1.5 transition-colors focus-within:border-[#102447]/60 dark:border-[#253B5E] dark:bg-[#0F213D] dark:focus-within:border-[#C4A46B]/70 md:max-w-md">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="বইয়ের শিরোনাম বা লেখক খুঁজুন..."
            aria-label="বই খুঁজুন"
            className="min-h-[40px] flex-1 appearance-none bg-transparent px-3 text-[15px] text-[#0B192C] placeholder:text-[#94A3B8] focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0 dark:text-[#F1F5F9]"
          />
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#64748B] dark:bg-[#0B1526] dark:text-[#94A3B8]">
            <Search className="h-4 w-4" />
          </span>
        </div>

        <div className="w-full md:w-[340px]">
          <LiquidTabs<FilterTab>
            ariaLabel="বইয়ের প্রকাশনা ফিল্টার"
            value={filter}
            onChange={setFilter}
            options={[
              { value: 'all', label: `সব (${toBengaliNumber(books.length)})` },
              { value: 'published', label: 'প্রকাশিত' },
              { value: 'unpublished', label: 'অপ্রকাশিত' },
            ]}
          />
        </div>
      </div>

      {error && (
        <div className="mt-5 rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-3 text-sm text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]">
          {error}
        </div>
      )}

      {loading ? (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-32 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white dark:border-[#253B5E] dark:bg-[#0F213D]"
            />
          ))}
        </div>
      ) : filteredBooks.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center dark:border-[#253B5E] dark:bg-[#0F213D]">
          <p className="text-[15px] text-[#64748B] dark:text-[#94A3B8]">কোনো বই পাওয়া যায়নি।</p>
        </div>
      ) : (
        <div className="mt-6 space-y-4">
          {filteredBooks.map((book) => (
            <article
              key={book.id}
              className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-5"
            >
              <div className="flex items-start gap-4">
                <div className="aspect-[3/4] w-16 shrink-0 overflow-hidden rounded-lg border border-[#E2E8F0] bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#0B1526] sm:w-[72px]">
                  <img
                    src={book.coverUrl}
                    alt={book.title}
                    referrerPolicy="no-referrer"
                    className="h-full w-full object-cover"
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-2">
                    <h2 className="truncate text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">
                      {book.title}
                    </h2>
                    <span
                      className={`shrink-0 text-xs font-semibold ${
                        book.published
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-[#BA1A1A] dark:text-[#FFB4AB]'
                      }`}
                    >
                      {book.published ? 'প্রকাশিত' : 'অপ্রকাশিত'}
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-sm text-[#64748B] dark:text-[#94A3B8]">
                    {book.author}
                  </p>
                  <p className="mt-1 font-mono text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                    {book.slug} · ভিউ {toBengaliNumber(book.viewsCount ?? 0)} · ডাউনলোড{' '}
                    {toBengaliNumber(book.downloadsCount ?? 0)}
                  </p>
                </div>
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[#E2E8F0]/70 pt-3 dark:border-[#253B5E]">
                {book.published && (
                  <Link
                    to={`/book/${encodeURIComponent(book.slug)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-sm font-semibold text-[#0B192C] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>দেখুন</span>
                  </Link>
                )}

                <Link
                  to={`/admin/books/${book.id}/edit`}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-sm font-semibold text-[#0B192C] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  <span>সম্পাদনা</span>
                </Link>

                <button
                  type="button"
                  disabled={busyId === book.id}
                  onClick={() => void handleToggleStatus(book, { published: !book.published })}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 py-1.5 text-sm font-semibold text-[#102447] hover:bg-[#F7F8FA] disabled:opacity-50 dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
                >
                  {book.published ? (
                    <>
                      <EyeOff className="h-3.5 w-3.5" />
                      <span>লুকান</span>
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      <span>প্রকাশ</span>
                    </>
                  )}
                </button>

                <button
                  type="button"
                  disabled={busyId === book.id}
                  onClick={() => void handleToggleStatus(book, { isFeatured: !book.isFeatured })}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-sm font-semibold disabled:opacity-50 ${
                    book.isFeatured
                      ? 'border-[#102447]/30 bg-[#102447]/10 text-[#102447] dark:border-[#C4A46B]/40 dark:bg-[#C4A46B]/20 dark:text-[#E5CA97]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#94A3B8]'
                  }`}
                >
                  <Star className={`h-3.5 w-3.5 ${book.isFeatured ? 'fill-current' : ''}`} />
                  <span>নির্বাচিত</span>
                </button>

                <button
                  type="button"
                  disabled={busyId === book.id}
                  onClick={() => void handleToggleStatus(book, { isPopular: !book.isPopular })}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3.5 py-1.5 text-sm font-semibold disabled:opacity-50 ${
                    book.isPopular
                      ? 'border-[#C4A46B]/50 bg-[#C4A46B]/15 text-[#7A5D24] dark:text-[#E5CA97]'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#94A3B8]'
                  }`}
                >
                  <Flame className={`h-3.5 w-3.5 ${book.isPopular ? 'fill-current' : ''}`} />
                  <span>জনপ্রিয়</span>
                </button>

                <button
                  type="button"
                  onClick={() => setBookToDelete(book)}
                  aria-label={`${book.title} মুছে ফেলুন`}
                  className="ml-auto inline-flex h-[38px] w-[38px] items-center justify-center rounded-xl border border-[#BA1A1A]/30 bg-white text-[#BA1A1A] hover:bg-[#FFDAD6]/45 dark:bg-transparent dark:text-[#FFB4AB]"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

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

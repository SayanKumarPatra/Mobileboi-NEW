import { ArrowLeft, Plus, Save, Trash2 } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { LiquidTabs } from '../components/common/LiquidTabs.tsx';
import { fetchAdminBook, updateBook } from '../services/api.ts';
import type { Book, BookChapter } from '../types/index.ts';

type PublishMode = 'publish' | 'draft';

export function EditBook() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [authorBio, setAuthorBio] = useState('');
  const [description, setDescription] = useState('');
  const [copyrightNote, setCopyrightNote] = useState('');
  const [pageCount, setPageCount] = useState('');
  const [publishMode, setPublishMode] = useState<PublishMode>('publish');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPopular, setIsPopular] = useState(false);
  const [chapters, setChapters] = useState<BookChapter[]>([]);

  const [newCover, setNewCover] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState('');
  const [newPdf, setNewPdf] = useState<File | null>(null);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const bookId = Number.parseInt(id ?? '', 10);
    if (!Number.isFinite(bookId)) {
      setError('বইয়ের আইডি সঠিক নয়।');
      setLoading(false);
      return;
    }

    let active = true;
    const load = async () => {
      try {
        const fetched = await fetchAdminBook(bookId);
        if (!active) return;
        setBook(fetched);
        setTitle(fetched.title);
        setAuthor(fetched.author);
        setAuthorBio(fetched.authorBio ?? '');
        setDescription(fetched.description);
        setCopyrightNote(fetched.copyrightNote ?? '');
        setPageCount(fetched.pageCount ? String(fetched.pageCount) : '');
        setPublishMode(fetched.published ? 'publish' : 'draft');
        setIsFeatured(fetched.isFeatured);
        setIsPopular(Boolean(fetched.isPopular));
        setChapters(Array.isArray(fetched.chapters) ? fetched.chapters : []);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'বইয়ের তথ্য পাওয়া যায়নি।');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, [id]);

  useEffect(() => {
    return () => {
      if (coverPreview) URL.revokeObjectURL(coverPreview);
    };
  }, [coverPreview]);

  const handleCoverPick = (file: File | null) => {
    if (coverPreview) URL.revokeObjectURL(coverPreview);
    setNewCover(file);
    setCoverPreview(file ? URL.createObjectURL(file) : '');
  };

  const addChapter = () => {
    setChapters((prev) => [
      ...prev,
      { title: '', page: prev.length > 0 ? prev[prev.length - 1].page + 10 : 1 },
    ]);
  };

  const updateChapter = (index: number, patch: Partial<BookChapter>) => {
    setChapters((prev) => prev.map((ch, idx) => (idx === index ? { ...ch, ...patch } : ch)));
  };

  const removeChapter = (index: number) => {
    setChapters((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!book) return;
    setError('');
    setSuccess('');

    const cleanChapters = chapters.filter((ch) => ch.title.trim());

    const formData = new FormData();
    formData.append('title', title.trim());
    formData.append('author', author.trim());
    formData.append('authorBio', authorBio.trim());
    formData.append('description', description.trim());
    formData.append('copyrightNote', copyrightNote.trim());
    if (pageCount.trim()) formData.append('pageCount', pageCount.trim());
    formData.append('published', publishMode === 'publish' ? 'true' : 'false');
    formData.append('isFeatured', isFeatured ? 'true' : 'false');
    formData.append('isPopular', isPopular ? 'true' : 'false');
    formData.append('chapters', JSON.stringify(cleanChapters));
    if (newCover) formData.append('cover', newCover);
    if (newPdf) formData.append('pdf', newPdf);

    setSaving(true);
    try {
      const updated = await updateBook(book.id, formData);
      setBook(updated);
      setNewCover(null);
      setNewPdf(null);
      setCoverPreview('');
      setSuccess('পরিবর্তনগুলো সফলভাবে সংরক্ষিত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বই আপডেট করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 text-[15px] text-[#0B192C] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15 dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9] dark:focus:border-[#C4A46B]';

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
      </div>
    );
  }

  return (
    <div className="max-w-2xl">
      <div className="flex items-center gap-3">
        <Link
          to="/admin/books"
          aria-label="বই পরিচালনায় ফিরে যান"
          className="inline-flex h-11 w-11 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0B192C] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]"
        >
          <ArrowLeft className="h-5 w-5" />
        </Link>
        <h1 className="text-[26px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9]">
          বই সম্পাদনা
        </h1>
      </div>

      {!book ? (
        <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center dark:border-[#253B5E] dark:bg-[#0F213D]">
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            {error || 'বইটি পাওয়া যায়নি।'}
          </p>
          <button
            type="button"
            onClick={() => navigate('/admin/books')}
            className="mt-4 min-h-[44px] rounded-xl bg-[#102447] px-5 py-2.5 text-sm font-semibold text-white"
          >
            বইয়ের তালিকায় ফিরুন
          </button>
        </div>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="mt-6 space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-7"
        >
          {error && (
            <div
              role="alert"
              className="rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-3 text-sm font-medium text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]"
            >
              {error}
            </div>
          )}
          {success && (
            <div
              role="status"
              className="rounded-xl border border-emerald-600/25 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-900/25 dark:text-emerald-300"
            >
              {success}
            </div>
          )}

          <div>
            <label
              htmlFor="edit-title"
              className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              বইয়ের শিরোনাম
            </label>
            <input
              id="edit-title"
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="edit-author"
              className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              লেখকের নাম
            </label>
            <input
              id="edit-author"
              type="text"
              required
              value={author}
              onChange={(e) => setAuthor(e.target.value)}
              className={inputClass}
            />
          </div>

          <div>
            <label
              htmlFor="edit-desc"
              className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              বিবরণ
            </label>
            <textarea
              id="edit-desc"
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className={`${inputClass} py-3`}
            />
          </div>

          <div>
            <label
              htmlFor="edit-author-bio"
              className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              লেখক পরিচিতি
            </label>
            <textarea
              id="edit-author-bio"
              rows={2}
              value={authorBio}
              onChange={(e) => setAuthorBio(e.target.value)}
              className={`${inputClass} py-3`}
            />
          </div>

          {/* Current Cover Replace */}
          <div className="flex items-center gap-4 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-4 dark:border-[#253B5E] dark:bg-[#0B1526]">
            <img
              src={coverPreview || book.coverUrl}
              alt={book.title}
              referrerPolicy="no-referrer"
              className="h-24 w-[68px] shrink-0 rounded-lg border border-[#E2E8F0] object-cover dark:border-[#253B5E]"
            />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                বর্তমান কভার ছবি
              </p>
              <label className="mt-2 inline-flex min-h-[40px] cursor-pointer items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0B192C] transition-colors hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]">
                <span>{newCover ? 'নতুন কভার নির্বাচিত' : 'কভার পরিবর্তন করুন'}</span>
                <input
                  type="file"
                  accept="image/webp,image/jpeg,image/png"
                  className="sr-only"
                  onChange={(e) => handleCoverPick(e.target.files?.[0] ?? null)}
                />
              </label>
            </div>
          </div>

          {/* Current PDF Replace */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-4 dark:border-[#253B5E] dark:bg-[#0B1526]">
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">বর্তমান PDF</p>
              <p className="mt-0.5 truncate font-mono text-[13px] text-[#0B192C] dark:text-[#F1F5F9]">
                {newPdf ? newPdf.name : book.pdfKey}
              </p>
            </div>
            <label className="inline-flex min-h-[40px] shrink-0 cursor-pointer items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0B192C] transition-colors hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]">
              <span>PDF বদলান</span>
              <input
                type="file"
                accept="application/pdf,.pdf"
                className="sr-only"
                onChange={(e) => setNewPdf(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="edit-pages"
                className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
              >
                পৃষ্ঠা সংখ্যা
              </label>
              <input
                id="edit-pages"
                type="number"
                min={1}
                value={pageCount}
                onChange={(e) => setPageCount(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </div>

            <div>
              <label
                htmlFor="edit-copyright"
                className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
              >
                কপিরাইট নোট
              </label>
              <input
                id="edit-copyright"
                type="text"
                value={copyrightNote}
                onChange={(e) => setCopyrightNote(e.target.value)}
                className={inputClass}
              />
            </div>
          </div>

          {/* Chapters Editor */}
          <div>
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                সূচিপত্র / অধ্যায়
              </span>
              <button
                type="button"
                onClick={addChapter}
                className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 text-xs font-semibold text-[#102447] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:text-[#C4A46B]"
              >
                <Plus className="h-3.5 w-3.5" />
                অধ্যায় যোগ
              </button>
            </div>
            {chapters.length > 0 && (
              <div className="mt-2.5 space-y-2">
                {chapters.map((ch, idx) => (
                  <div key={idx} className="flex items-center gap-2">
                    <input
                      type="text"
                      value={ch.title}
                      onChange={(e) => updateChapter(idx, { title: e.target.value })}
                      placeholder={`অধ্যায় ${idx + 1}`}
                      className="min-h-[42px] flex-1 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3 text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
                    />
                    <input
                      type="number"
                      min={1}
                      value={ch.page}
                      onChange={(e) => updateChapter(idx, { page: Number(e.target.value) || 1 })}
                      className="min-h-[42px] w-20 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-2.5 text-center font-mono text-sm text-[#0B192C] tabular-nums dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
                    />
                    <button
                      type="button"
                      onClick={() => removeChapter(idx)}
                      aria-label="অধ্যায় সরান"
                      className="inline-flex h-[42px] w-[42px] shrink-0 items-center justify-center rounded-xl border border-[#BA1A1A]/30 text-[#BA1A1A]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div>
            <span className="mb-1.5 block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              প্রকাশনার অবস্থা
            </span>
            <LiquidTabs<PublishMode>
              ariaLabel="প্রকাশনার অবস্থা"
              value={publishMode}
              onChange={setPublishMode}
              options={[
                { value: 'publish', label: 'প্রকাশিত' },
                { value: 'draft', label: 'অপ্রকাশিত' },
              ]}
            />
          </div>

          <div className="space-y-2.5">
            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-3 dark:border-[#253B5E] dark:bg-[#0B1526]">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="h-4 w-4 accent-[#102447]"
              />
              <span className="text-sm font-medium text-[#0B192C] dark:text-[#F1F5F9]">
                হোম পেজের “নির্বাচিত বই”-এ প্রদর্শন করুন
              </span>
            </label>

            <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-3 dark:border-[#253B5E] dark:bg-[#0B1526]">
              <input
                type="checkbox"
                checked={isPopular}
                onChange={(e) => setIsPopular(e.target.checked)}
                className="h-4 w-4 accent-[#C4A46B]"
              />
              <span className="text-sm font-medium text-[#0B192C] dark:text-[#F1F5F9]">
                “জনপ্রিয় বই” তালিকায় দেখান
              </span>
            </label>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'পরিবর্তন সংরক্ষণ করুন'}</span>
          </button>
        </form>
      )}
    </div>
  );
}

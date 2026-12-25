import { ArrowLeft, Link2, Plus, Save, Trash2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LiquidTabs } from '../components/common/LiquidTabs.tsx';
import { isValidHttpsUrl } from '../lib/firebase.ts';
import { createBookInFirestore } from '../services/api.ts';
import type { BookChapter } from '../types/index.ts';

type PublishMode = 'publish' | 'draft';

export function AddBook() {
  const navigate = useNavigate();

  const [title, setTitle] = useState('');
  const [author, setAuthor] = useState('');
  const [authorBio, setAuthorBio] = useState('');
  const [description, setDescription] = useState('');
  const [copyrightNote, setCopyrightNote] = useState('');
  const [pageCount, setPageCount] = useState('');
  const [coverUrl, setCoverUrl] = useState('');
  const [pdfUrl, setPdfUrl] = useState('');
  const [publishMode, setPublishMode] = useState<PublishMode>('publish');
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPopular, setIsPopular] = useState(false);
  const [chapters, setChapters] = useState<BookChapter[]>([]);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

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
    setError('');

    if (!title.trim() || !author.trim()) {
      setError('বইয়ের শিরোনাম এবং লেখকের নাম আবশ্যক।');
      return;
    }
    if (!isValidHttpsUrl(coverUrl)) {
      setError('বৈধ HTTPS কভার ছবির লিংক দিন (https:// দিয়ে শুরু হতে হবে)।');
      return;
    }
    if (!isValidHttpsUrl(pdfUrl)) {
      setError('বৈধ HTTPS PDF ফাইলের লিংক দিন (https:// দিয়ে শুরু হতে হবে)।');
      return;
    }

    const parsedPages = Number.parseInt(pageCount.trim(), 10);
    setSubmitting(true);
    try {
      await createBookInFirestore({
        title: title.trim(),
        author: author.trim(),
        authorBio: authorBio.trim(),
        description: description.trim(),
        copyrightNote: copyrightNote.trim(),
        pageCount: Number.isFinite(parsedPages) && parsedPages > 0 ? parsedPages : null,
        coverUrl: coverUrl.trim(),
        pdfUrl: pdfUrl.trim(),
        published: publishMode === 'publish',
        isFeatured,
        isPopular,
        chapters: chapters.filter((ch) => ch.title.trim()),
      });
      navigate('/admin/books');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বই সংরক্ষণ করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 text-[15px] text-[#0B192C] placeholder:text-[#94A3B8] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15 dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9] dark:focus:border-[#C4A46B]';

  const validPreview = isValidHttpsUrl(coverUrl);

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
          নতুন বই যোগ করুন
        </h1>
      </div>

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

        <div>
          <label
            htmlFor="book-title"
            className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
          >
            বইয়ের শিরোনাম <span className="text-[#BA1A1A]">*</span>
          </label>
          <input
            id="book-title"
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="যেমন: গীতাঞ্জলি"
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="book-author"
            className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
          >
            লেখকের নাম <span className="text-[#BA1A1A]">*</span>
          </label>
          <input
            id="book-author"
            type="text"
            required
            value={author}
            onChange={(e) => setAuthor(e.target.value)}
            placeholder="যেমন: রবীন্দ্রনাথ ঠাকুর"
            className={inputClass}
          />
        </div>

        {/* HTTPS Cover URL (Spark Plan — no paid Cloud Storage) */}
        <div>
          <label
            htmlFor="book-cover-url"
            className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
          >
            কভার ছবির HTTPS লিংক <span className="text-[#BA1A1A]">*</span>
          </label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute top-[26px] left-3.5 h-4 w-4 text-[#64748B]" />
            <input
              id="book-cover-url"
              type="url"
              required
              value={coverUrl}
              onChange={(e) => setCoverUrl(e.target.value)}
              placeholder="https://example.com/covers/book.webp"
              className={`${inputClass} pl-10 font-mono text-[13px]`}
            />
          </div>
          {validPreview && (
            <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-3 dark:border-[#253B5E] dark:bg-[#0B1526]">
              <img
                src={coverUrl.trim()}
                alt="কভার প্রিভিউ"
                referrerPolicy="no-referrer"
                className="h-20 w-14 rounded-lg border border-[#E2E8F0] object-cover dark:border-[#253B5E]"
              />
              <span className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                লাইভ কভার প্রিভিউ (Spark প্ল্যানের জন্য অনুমোদিত HTTPS লিংক)
              </span>
            </div>
          )}
        </div>

        {/* HTTPS PDF URL */}
        <div>
          <label
            htmlFor="book-pdf-url"
            className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
          >
            PDF ফাইলের HTTPS লিংক <span className="text-[#BA1A1A]">*</span>
          </label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute top-[26px] left-3.5 h-4 w-4 text-[#64748B]" />
            <input
              id="book-pdf-url"
              type="url"
              required
              value={pdfUrl}
              onChange={(e) => setPdfUrl(e.target.value)}
              placeholder="https://example.com/books/book.pdf"
              className={`${inputClass} pl-10 font-mono text-[13px]`}
            />
          </div>
          <p className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
            3D ফ্লিপবুক রিডারে পড়ার জন্য PDF হোস্টে CORS অনুমতি থাকা প্রয়োজন। সরাসরি ডাউনলোডও এই লিংক থেকেই হবে।
          </p>
        </div>

        <div>
          <label
            htmlFor="book-desc"
            className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
          >
            সংক্ষিপ্ত বিবরণ (ঐচ্ছিক)
          </label>
          <textarea
            id="book-desc"
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="বই সম্পর্কে সংক্ষিপ্ত তথ্য..."
            className={`${inputClass} py-3`}
          />
        </div>

        <div>
          <label
            htmlFor="book-author-bio"
            className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
          >
            লেখক পরিচিতি (ঐচ্ছিক)
          </label>
          <textarea
            id="book-author-bio"
            rows={2}
            value={authorBio}
            onChange={(e) => setAuthorBio(e.target.value)}
            placeholder="লেখকের সংক্ষিপ্ত জীবনী বা পরিচিতি..."
            className={`${inputClass} py-3`}
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="book-pages"
              className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              পৃষ্ঠা সংখ্যা (ঐচ্ছিক)
            </label>
            <input
              id="book-pages"
              type="number"
              min={1}
              value={pageCount}
              onChange={(e) => setPageCount(e.target.value)}
              placeholder="১২৮"
              className={`${inputClass} tabular-nums`}
            />
          </div>

          <div>
            <label
              htmlFor="book-copyright"
              className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              কপিরাইট নোট (ঐচ্ছিক)
            </label>
            <input
              id="book-copyright"
              type="text"
              value={copyrightNote}
              onChange={(e) => setCopyrightNote(e.target.value)}
              placeholder="পাবলিক ডোমেইন / অনুমতিপ্রাপ্ত"
              className={inputClass}
            />
          </div>
        </div>

        {/* Chapters Editor */}
        <div>
          <div className="flex items-center justify-between">
            <span className="text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              সূচিপত্র / অধ্যায় (ঐচ্ছিক)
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
            ariaLabel="প্রকাশনার অবস্থা নির্বাচন"
            value={publishMode}
            onChange={setPublishMode}
            options={[
              { value: 'publish', label: 'এখনই প্রকাশ করুন' },
              { value: 'draft', label: 'অপ্রকাশিত রাখুন' },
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
          disabled={submitting}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{submitting ? 'সংরক্ষণ হচ্ছে...' : 'বই সংরক্ষণ করুন'}</span>
        </button>
      </form>
    </div>
  );
}

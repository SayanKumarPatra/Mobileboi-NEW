import { ArrowLeft, FileText, ImagePlus, Link2, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { CategoryMultiSelect } from '../components/admin/CategoryMultiSelect.tsx';
import { PdfUrlPreviewField } from '../components/admin/PdfUrlPreviewField.tsx';
import { LiquidTabs } from '../components/common/LiquidTabs.tsx';
import { fetchAdminBook, fetchAdminCategories, updateBookInFirestore } from '../services/api.ts';
import type { Book, BookChapter } from '../types/index.ts';
import { getBookCategoryIds } from '../utils/categories.ts';
import {
  compressImageToDataUrl,
  formatFileSizeLabel,
  isRtdbPdfPointer,
  isValidImageSource,
  isValidPdfSource,
  readPdfToDataUrl,
} from '../utils/mediaUpload.ts';

type PublishMode = 'publish' | 'draft';
type MediaMode = 'upload' | 'url';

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

  const [coverMode, setCoverMode] = useState<MediaMode>('upload');
  const [coverUrl, setCoverUrl] = useState('');
  const [coverFileName, setCoverFileName] = useState('');
  const [coverSizeBytes, setCoverSizeBytes] = useState<number | null>(null);
  const [processingCover, setProcessingCover] = useState(false);

  const [pdfMode, setPdfMode] = useState<MediaMode>('upload');
  const [pdfUrl, setPdfUrl] = useState('');
  const [pdfFileName, setPdfFileName] = useState('');
  const [pdfSizeBytes, setPdfSizeBytes] = useState<number | null>(null);
  const [processingPdf, setProcessingPdf] = useState(false);

  const [publishMode, setPublishMode] = useState<PublishMode>('publish');
  const [categoryIds, setCategoryIds] = useState<string[]>([]);
  const [isFeatured, setIsFeatured] = useState(false);
  const [isPopular, setIsPopular] = useState(false);
  const [chapters, setChapters] = useState<BookChapter[]>([]);

  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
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
        const [fetched, allCats] = await Promise.all([
          fetchAdminBook(bookId),
          fetchAdminCategories().catch(() => []),
        ]);
        if (!active) return;
        setBook(fetched);
        setTitle(fetched.title);
        setAuthor(fetched.author);
        setAuthorBio(fetched.authorBio ?? '');
        setDescription(fetched.description);
        setCopyrightNote(fetched.copyrightNote ?? '');
        setPageCount(fetched.pageCount ? String(fetched.pageCount) : '');
        setCoverUrl(fetched.coverUrl);
        setCoverMode(fetched.coverUrl.startsWith('http') ? 'url' : 'upload');
        setPdfUrl(fetched.pdfUrl);
        setPdfMode(fetched.pdfUrl.startsWith('http') ? 'url' : 'upload');
        setPdfSizeBytes(fetched.fileSizeBytes ?? null);
        setPublishMode(fetched.published ? 'publish' : 'draft');
        setCategoryIds(getBookCategoryIds(fetched, allCats));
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

  const handleCoverFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setProcessingCover(true);
    try {
      const result = await compressImageToDataUrl(file, {
        maxWidth: 640,
        maxHeight: 860,
        quality: 0.82,
      });
      setCoverUrl(result.dataUrl);
      setCoverFileName(file.name);
      setCoverSizeBytes(result.sizeBytes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'কভার ছবিটি প্রক্রিয়া করা যায়নি।');
    } finally {
      setProcessingCover(false);
    }
  };

  const handlePdfFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setProcessingPdf(true);
    try {
      const result = await readPdfToDataUrl(file);
      setPdfUrl(result.dataUrl);
      setPdfFileName(result.fileName);
      setPdfSizeBytes(result.sizeBytes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'PDF ফাইলটি প্রক্রিয়া করা যায়নি।');
    } finally {
      setProcessingPdf(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (!book || savingRef.current || processingCover || processingPdf) return;
    setError('');
    setSuccess('');

    if (!isValidImageSource(coverUrl)) {
      setError('বৈধ কভার ছবি আপলোড করুন অথবা HTTPS লিংক দিন।');
      return;
    }
    if (!isValidPdfSource(pdfUrl)) {
      setError('বৈধ PDF ফাইল আপলোড করুন (সর্বোচ্চ ৫ MB) অথবা HTTPS লিংক দিন।');
      return;
    }

    const parsedPages = Number.parseInt(pageCount.trim(), 10);
    savingRef.current = true;
    setSaving(true);
    try {
      const updated = await updateBookInFirestore(book.id, {
        title: title.trim(),
        author: author.trim(),
        authorBio: authorBio.trim(),
        description: description.trim(),
        copyrightNote: copyrightNote.trim(),
        categoryIds,
        pageCount: Number.isFinite(parsedPages) && parsedPages > 0 ? parsedPages : null,
        fileSizeBytes: pdfSizeBytes ?? undefined,
        coverUrl: coverUrl.trim(),
        pdfUrl: pdfUrl.trim(),
        published: publishMode === 'publish',
        isFeatured,
        isPopular,
        chapters: chapters.filter((ch) => ch.title.trim()),
      });
      setBook(updated);
      setPdfUrl(updated.pdfUrl);
      setPdfFileName('');
      setPdfSizeBytes(updated.fileSizeBytes ?? null);
      setSuccess('পরিবর্তনগুলো সফলভাবে সংরক্ষিত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বই আপডেট করা যায়নি।');
    } finally {
      savingRef.current = false;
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

  const hasStoredRtdbPdf = isRtdbPdfPointer(pdfUrl);
  const hasNewDataPdf = pdfUrl.startsWith('data:application/pdf;base64,');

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
            <label htmlFor="edit-title" className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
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
            <label htmlFor="edit-author" className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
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

          <CategoryMultiSelect
            selectedIds={categoryIds}
            onChange={setCategoryIds}
            legacyCategory={book.category}
          />

          {/* Cover Image */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                বইয়ের কভার ছবি
              </span>
              <LiquidTabs<MediaMode>
                ariaLabel="কভার ছবির মাধ্যম"
                value={coverMode}
                onChange={(mode) => setCoverMode(mode)}
                options={[
                  { value: 'upload', label: 'ছবি আপলোড' },
                  { value: 'url', label: 'HTTPS লিংক' },
                ]}
              />
            </div>

            {coverMode === 'upload' ? (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F7F8FA] px-4 py-5 text-center transition-colors hover:border-[#102447] dark:border-[#253B5E] dark:bg-[#0B1526] dark:hover:border-[#C4A46B]">
                <ImagePlus className="h-6 w-6 text-[#102447] dark:text-[#C4A46B]" />
                <span className="mt-1.5 text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                  {processingCover ? 'ছবি সংকুচিত হচ্ছে...' : 'নতুন কভার ছবি পরিবর্তন করুন'}
                </span>
                <span className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  JPG, PNG বা WebP (স্বয়ংক্রিয়ভাবে হালকা সাইজে সংরক্ষিত হবে)
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleCoverFileChange(e)}
                  disabled={processingCover}
                  className="sr-only"
                />
              </label>
            ) : (
              <div className="relative">
                <Link2 className="pointer-events-none absolute top-[20px] left-3.5 h-4 w-4 text-[#64748B]" />
                <input
                  id="edit-cover-url"
                  type="url"
                  value={coverUrl.startsWith('data:') ? '' : coverUrl}
                  onChange={(e) => {
                    setCoverUrl(e.target.value);
                    setCoverFileName('');
                    setCoverSizeBytes(null);
                  }}
                  placeholder="https://example.com/covers/book.webp"
                  className={`${inputClass} mt-0 pl-10 font-mono text-[13px]`}
                />
              </div>
            )}

            {isValidImageSource(coverUrl) && (
              <div className="mt-3 flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-3 dark:border-[#253B5E] dark:bg-[#0B1526]">
                <img
                  src={coverUrl.trim()}
                  alt={book.title}
                  referrerPolicy="no-referrer"
                  className="h-20 w-14 shrink-0 rounded-lg border border-[#E2E8F0] object-cover dark:border-[#253B5E]"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                    {coverFileName || 'বর্তমান কভার ছবি'}
                  </p>
                  {coverSizeBytes && (
                    <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                      নতুন সাইজ: {formatFileSizeLabel(coverSizeBytes)}
                    </p>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* PDF File */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                PDF ফাইল
              </span>
              <LiquidTabs<MediaMode>
                ariaLabel="PDF ফাইলের মাধ্যম"
                value={pdfMode}
                onChange={(mode) => setPdfMode(mode)}
                options={[
                  { value: 'upload', label: 'PDF আপলোড' },
                  { value: 'url', label: 'HTTPS লিংক' },
                ]}
              />
            </div>

            {pdfMode === 'upload' ? (
              <>
                <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F7F8FA] px-4 py-5 text-center transition-colors hover:border-[#102447] dark:border-[#253B5E] dark:bg-[#0B1526] dark:hover:border-[#C4A46B]">
                  <Upload className="h-6 w-6 text-[#102447] dark:text-[#C4A46B]" />
                  <span className="mt-1.5 text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                    {processingPdf ? 'PDF ফাইল পড়া হচ্ছে...' : 'নতুন PDF ফাইল আপলোড করুন (সর্বোচ্চ ৫ MB)'}
                  </span>
                  <span className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    আগের PDF অপরিবর্তিত রাখতে নতুন ফাইল নির্বাচন করবেন না
                  </span>
                  <input
                    type="file"
                    accept="application/pdf,.pdf"
                    onChange={(e) => void handlePdfFileChange(e)}
                    disabled={processingPdf}
                    className="sr-only"
                  />
                </label>

                {(hasStoredRtdbPdf || hasNewDataPdf) && (
                  <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-600/25 bg-emerald-50/70 p-3 dark:bg-emerald-900/20">
                    <div className="flex min-w-0 items-center gap-2.5">
                      <FileText className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                      <div className="min-w-0">
                        <p className="truncate text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                          {hasNewDataPdf
                            ? pdfFileName || 'নতুন PDF আপলোডের জন্য প্রস্তুত'
                            : 'সরাসরি আপলোডকৃত PDF সংরক্ষিত আছে'}
                        </p>
                        {pdfSizeBytes && (
                          <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
                            {formatFileSizeLabel(pdfSizeBytes)}
                          </p>
                        )}
                      </div>
                    </div>
                    {hasNewDataPdf && (
                      <button
                        type="button"
                        onClick={() => {
                          setPdfUrl(book.pdfUrl);
                          setPdfFileName('');
                          setPdfSizeBytes(book.fileSizeBytes ?? null);
                        }}
                        aria-label="নতুন PDF বাতিল করুন"
                        className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#BA1A1A]/30 text-[#BA1A1A]"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="relative">
                  <Link2 className="pointer-events-none absolute top-[20px] left-3.5 h-4 w-4 text-[#64748B]" />
                  <input
                    id="edit-pdf-url"
                    type="url"
                    value={pdfUrl.startsWith('http') ? pdfUrl : ''}
                    onChange={(e) => {
                      setPdfUrl(e.target.value);
                      setPdfFileName('');
                      setPdfSizeBytes(null);
                    }}
                    placeholder="https://example.com/books/book.pdf"
                    className={`${inputClass} mt-0 pl-10 font-mono text-[13px]`}
                  />
                </div>
                <PdfUrlPreviewField
                  pdfUrl={pdfUrl.startsWith('http') ? pdfUrl : ''}
                  bookTitle={title.trim() || book.title}
                />
              </>
            )}
          </div>

          <div>
            <label htmlFor="edit-desc" className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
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
            <label htmlFor="edit-author-bio" className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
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

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="edit-pages" className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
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
              <label htmlFor="edit-copyright" className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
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
            disabled={saving || processingCover || processingPdf}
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

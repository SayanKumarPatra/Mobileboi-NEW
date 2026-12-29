import { ArrowLeft, FileText, ImagePlus, Link2, Plus, Save, Trash2, Upload, X } from 'lucide-react';
import { useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { CategoryMultiSelect } from '../components/admin/CategoryMultiSelect.tsx';
import { PdfUrlPreviewField } from '../components/admin/PdfUrlPreviewField.tsx';
import { LiquidTabs } from '../components/common/LiquidTabs.tsx';
import { createBookInFirestore } from '../services/api.ts';
import type { BookChapter } from '../types/index.ts';
import {
  compressImageToDataUrl,
  formatFileSizeLabel,
  isValidImageSource,
  isValidPdfSource,
  readPdfToDataUrl,
} from '../utils/mediaUpload.ts';

type PublishMode = 'publish' | 'draft';
type MediaMode = 'upload' | 'url';

export function AddBook() {
  const navigate = useNavigate();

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

  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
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

  const handleClearCover = () => {
    setCoverUrl('');
    setCoverFileName('');
    setCoverSizeBytes(null);
  };

  const handleClearPdf = () => {
    setPdfUrl('');
    setPdfFileName('');
    setPdfSizeBytes(null);
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current || processingCover || processingPdf) return;
    setError('');

    if (!title.trim() || !author.trim()) {
      setError('বইয়ের শিরোনাম এবং লেখকের নাম আবশ্যক।');
      return;
    }
    if (!isValidImageSource(coverUrl)) {
      setError('কভার ছবি আপলোড করুন অথবা বৈধ HTTPS ছবির লিংক দিন।');
      return;
    }
    if (!isValidPdfSource(pdfUrl)) {
      setError('PDF ফাইল আপলোড করুন (সর্বোচ্চ ৫ MB) অথবা বৈধ HTTPS PDF লিংক দিন।');
      return;
    }

    const parsedPages = Number.parseInt(pageCount.trim(), 10);
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await createBookInFirestore({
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
      navigate('/admin/books');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বই সংরক্ষণ করা যায়নি।');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 text-[15px] text-[#0B192C] placeholder:text-[#94A3B8] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15 dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9] dark:focus:border-[#C4A46B]';

  const validPreview = isValidImageSource(coverUrl);
  const hasUploadedPdf = pdfUrl.startsWith('data:application/pdf;base64,');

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

        <CategoryMultiSelect selectedIds={categoryIds} onChange={setCategoryIds} />

        {/* Cover Image: Direct Upload or HTTPS URL */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              বইয়ের কভার ছবি <span className="text-[#BA1A1A]">*</span>
            </span>
            <LiquidTabs<MediaMode>
              ariaLabel="কভার ছবির মাধ্যম"
              value={coverMode}
              onChange={(mode) => {
                setCoverMode(mode);
                if (mode === 'url' && coverUrl.startsWith('data:')) {
                  handleClearCover();
                } else if (mode === 'upload' && coverUrl.startsWith('http')) {
                  handleClearCover();
                }
              }}
              options={[
                { value: 'upload', label: 'ছবি আপলোড' },
                { value: 'url', label: 'HTTPS লিংক' },
              ]}
            />
          </div>

          {coverMode === 'upload' ? (
            <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F7F8FA] px-4 py-6 text-center transition-colors hover:border-[#102447] hover:bg-[#E8EEF7]/40 dark:border-[#253B5E] dark:bg-[#0B1526] dark:hover:border-[#C4A46B]">
              <ImagePlus className="h-7 w-7 text-[#102447] dark:text-[#C4A46B]" />
              <span className="mt-2 text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                {processingCover ? 'ছবি সংকুচিত হচ্ছে...' : 'ফোন বা কম্পিউটার থেকে কভার ছবি বাছাই করুন'}
              </span>
              <span className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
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
              <Link2 className="pointer-events-none absolute top-[26px] left-3.5 h-4 w-4 text-[#64748B]" />
              <input
                id="book-cover-url"
                type="url"
                value={coverUrl}
                onChange={(e) => {
                  setCoverUrl(e.target.value);
                  setCoverFileName('');
                  setCoverSizeBytes(null);
                }}
                placeholder="https://example.com/covers/book.webp"
                className={`${inputClass} pl-10 font-mono text-[13px]`}
              />
            </div>
          )}

          {validPreview && (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-3 dark:border-[#253B5E] dark:bg-[#0B1526]">
              <div className="flex min-w-0 items-center gap-3">
                <img
                  src={coverUrl.trim()}
                  alt="কভার প্রিভিউ"
                  referrerPolicy="no-referrer"
                  className="h-20 w-14 shrink-0 rounded-lg border border-[#E2E8F0] object-cover dark:border-[#253B5E]"
                />
                <div className="min-w-0">
                  <p className="truncate text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                    {coverFileName || 'কভার প্রিভিউ প্রস্তুত'}
                  </p>
                  <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {coverSizeBytes
                      ? `সংরক্ষণের সাইজ: ${formatFileSizeLabel(coverSizeBytes)}`
                      : 'বৈধ HTTPS ছবির লিংক'}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleClearCover}
                aria-label="কভার ছবি সরান"
                className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#BA1A1A]/30 text-[#BA1A1A] hover:bg-[#FFDAD6]/40"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}
        </div>

        {/* PDF File: Direct Upload (<= 5 MB) or HTTPS URL */}
        <div>
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              PDF ফাইল <span className="text-[#BA1A1A]">*</span>
            </span>
            <LiquidTabs<MediaMode>
              ariaLabel="PDF ফাইলের মাধ্যম"
              value={pdfMode}
              onChange={(mode) => {
                setPdfMode(mode);
                if (mode === 'url' && pdfUrl.startsWith('data:')) {
                  handleClearPdf();
                } else if (mode === 'upload' && pdfUrl.startsWith('http')) {
                  handleClearPdf();
                }
              }}
              options={[
                { value: 'upload', label: 'PDF আপলোড' },
                { value: 'url', label: 'HTTPS লিংক' },
              ]}
            />
          </div>

          {pdfMode === 'upload' ? (
            <>
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F7F8FA] px-4 py-6 text-center transition-colors hover:border-[#102447] hover:bg-[#E8EEF7]/40 dark:border-[#253B5E] dark:bg-[#0B1526] dark:hover:border-[#C4A46B]">
                <Upload className="h-7 w-7 text-[#102447] dark:text-[#C4A46B]" />
                <span className="mt-2 text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                  {processingPdf ? 'PDF ফাইল পড়া হচ্ছে...' : 'PDF ফাইল (.pdf) নির্বাচন করুন'}
                </span>
                <span className="mt-1 text-xs text-[#64748B] dark:text-[#94A3B8]">
                  ফ্রি প্ল্যানে সরাসরি আপলোডের সীমা সর্বোচ্চ ৫ MB
                </span>
                <input
                  type="file"
                  accept="application/pdf,.pdf"
                  onChange={(e) => void handlePdfFileChange(e)}
                  disabled={processingPdf}
                  className="sr-only"
                />
              </label>

              {hasUploadedPdf && (
                <div className="mt-3 flex items-center justify-between gap-3 rounded-xl border border-emerald-600/25 bg-emerald-50/70 p-3 dark:bg-emerald-900/20">
                  <div className="flex min-w-0 items-center gap-2.5">
                    <FileText className="h-5 w-5 shrink-0 text-emerald-700 dark:text-emerald-300" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-emerald-900 dark:text-emerald-200">
                        {pdfFileName || 'নির্বাচিত PDF ফাইল'}
                      </p>
                      <p className="text-xs text-emerald-800/80 dark:text-emerald-300/80">
                        {pdfSizeBytes ? formatFileSizeLabel(pdfSizeBytes) : 'আপলোডের জন্য প্রস্তুত'}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleClearPdf}
                    aria-label="PDF ফাইল সরান"
                    className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#BA1A1A]/30 text-[#BA1A1A] hover:bg-[#FFDAD6]/40"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              )}

              <p className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                ৫ MB-এর বড় PDF ফাইল রাখতে পাশের “HTTPS লিংক” ট্যাবটি ব্যবহার করুন। সরাসরি আপলোডকৃত PDF আলাদা নোডে সংরক্ষিত হয়, তাই হোমপেজ দ্রুত লোড হবে।
              </p>
            </>
          ) : (
            <>
              <div className="relative">
                <Link2 className="pointer-events-none absolute top-[26px] left-3.5 h-4 w-4 text-[#64748B]" />
                <input
                  id="book-pdf-url"
                  type="url"
                  value={pdfUrl}
                  onChange={(e) => {
                    setPdfUrl(e.target.value);
                    setPdfFileName('');
                    setPdfSizeBytes(null);
                  }}
                  placeholder="https://example.com/books/book.pdf"
                  className={`${inputClass} pl-10 font-mono text-[13px]`}
                />
              </div>
              <PdfUrlPreviewField
                pdfUrl={pdfUrl}
                bookTitle={title.trim() || 'নতুন বইয়ের প্রিভিউ'}
              />
            </>
          )}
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
          disabled={submitting || processingCover || processingPdf}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{submitting ? 'সংরক্ষণ হচ্ছে...' : 'বই সংরক্ষণ করুন'}</span>
        </button>
      </form>
    </div>
  );
}

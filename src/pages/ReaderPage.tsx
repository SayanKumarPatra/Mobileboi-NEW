import {
  ArrowLeft,
  CheckCircle2,
  Download,
  Loader2,
  Moon,
  RotateCw,
  Sun,
  Type,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FlipbookReader } from '../components/reader/FlipbookReader.tsx';
import { GoogleDrivePdfPreview } from '../components/reader/GoogleDrivePdfPreview.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { fetchPublicBookBySlug, trackBookDownloadCount } from '../services/api.ts';
import type { Book, ReaderTheme } from '../types/index.ts';
import { getPdfDownloadUrl, parseGoogleDrivePdfUrl } from '../utils/googleDrive.ts';
import { triggerPdfDownload } from '../utils/mediaUpload.ts';

const READER_THEME_KEY = 'mobileboi_reader_theme';

export function ReaderPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const {
    theme: appTheme,
    readingHistory,
    recordReadingProgress,
    recordDownload,
  } = useAppState();

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [statusMessage, setStatusMessage] = useState('বইয়ের তথ্য সংগ্রহ করা হচ্ছে...');
  const [readerStage, setReaderStage] = useState<'loading-pdf' | 'ready' | 'error'>('loading-pdf');
  const [zoomPercent, setZoomPercent] = useState(100);
  const [readerTheme, setReaderTheme] = useState<ReaderTheme>(() => {
    try {
      const saved = localStorage.getItem(READER_THEME_KEY);
      if (saved === 'light' || saved === 'sepia' || saved === 'dark') return saved;
    } catch {
      // ignore
    }
    return appTheme === 'dark' ? 'dark' : 'light';
  });
  const [showThemeSheet, setShowThemeSheet] = useState(false);

  const savedEntry = readingHistory.find((h) => h.slug === slug);
  const initialPage = savedEntry?.currentPage ?? 1;

  const handleSelectReaderTheme = (next: ReaderTheme) => {
    setReaderTheme(next);
    setShowThemeSheet(false);
    try {
      localStorage.setItem(READER_THEME_KEY, next);
    } catch {
      // ignore
    }
  };

  const loadBook = useCallback(async () => {
    if (!slug) {
      setError('বইয়ের ঠিকানা সঠিক নয়।');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setStatusMessage('বইয়ের তথ্য সংগ্রহ করা হচ্ছে...');
    try {
      const fetched = await fetchPublicBookBySlug(slug);
      setBook(fetched);
      document.title = `${fetched.title} — MOBILE BOI`;
    } catch (err) {
      setBook(null);
      setError(err instanceof Error ? err.message : 'বইটি লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, [slug]);

  useEffect(() => {
    void loadBook();
    return () => {
      document.title = 'MOBILE BOI — জ্ঞানের জগৎ, এখন আপনার হাতে';
    };
  }, [loadBook]);

  const handleStatusChange = useCallback(
    (stage: 'loading-pdf' | 'ready' | 'error', message: string, zoom: number) => {
      setReaderStage(stage);
      setStatusMessage(message);
      setZoomPercent(zoom);
    },
    []
  );

  const handleDriveStatusChange = useCallback(
    (stage: 'loading-pdf' | 'ready' | 'error', message: string) => {
      setReaderStage(stage);
      setStatusMessage(message);
    },
    []
  );

  const handlePageChange = useCallback(
    (page: number, total: number) => {
      if (!book) return;
      recordReadingProgress({
        slug: book.slug,
        title: book.title,
        author: book.author,
        coverUrl: book.coverUrl,
        currentPage: page,
        totalPages: total,
      });
    },
    [book, recordReadingProgress]
  );

  const handleDownloadClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!book) return;
    trackBookDownloadCount(book.slug);
    recordDownload({
      slug: book.slug,
      title: book.title,
      author: book.author,
      coverUrl: book.coverUrl,
      fileSizeBytes: book.fileSizeBytes,
      status: 'completed',
    });
    if (triggerPdfDownload(book.pdfUrl, `${book.slug}.pdf`)) {
      event.preventDefault();
    }
  };

  const surfaceClass =
    readerTheme === 'sepia'
      ? 'bg-[#F3EAD7] text-[#3B2E1E]'
      : readerTheme === 'dark'
        ? 'bg-[#0B1526] text-[#F1F5F9]'
        : 'bg-[#F7F8FA] text-[#0B192C]';

  const statusBarClass =
    readerTheme === 'sepia'
      ? 'border-[#E0D4B8] bg-[#FAF4E6] text-[#5C4421]'
      : readerTheme === 'dark'
        ? 'border-[#1E3150] bg-[#0F213D] text-[#C4A46B]'
        : 'border-[#E2E8F0] bg-white text-[#102447]';

  const driveInfo = book ? parseGoogleDrivePdfUrl(book.pdfUrl) : null;
  const isGoogleDrivePdf = Boolean(driveInfo?.isGoogleDrive);
  const downloadHref = book
    ? book.pdfUrl.startsWith('data:')
      ? '#'
      : getPdfDownloadUrl(book.pdfUrl)
    : '#';
  const isExternalDownload = downloadHref.startsWith('http');

  return (
    <div ref={rootRef} className={`flex min-h-screen flex-col transition-colors ${surfaceClass}`}>
      {/* Deep Navy Reader Header (No ads allowed in reader) */}
      <header className="sticky top-0 z-30 bg-[#102447] text-white shadow-sm">
        <div className="mx-auto flex h-16 max-w-[1400px] items-center justify-between gap-2 px-3 sm:gap-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate(-1)}
              aria-label="পিছনে ফিরে যান"
              className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>

            <div className="min-w-0">
              <h1 className="truncate text-[15px] font-bold leading-tight text-white sm:text-lg">
                {book ? book.title : loading ? 'লোড হচ্ছে...' : 'বই পাওয়া যায়নি'}
              </h1>
              {book && (
                <p className="truncate text-[12px] text-white/75 sm:text-[13px]">{book.author}</p>
              )}
            </div>
          </div>

          {book && (
            <div className="flex shrink-0 items-center gap-1.5 sm:gap-2">
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setShowThemeSheet((prev) => !prev)}
                  aria-label="পড়ার থিম পরিবর্তন করুন"
                  aria-expanded={showThemeSheet}
                  className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-white/10 text-white transition-colors hover:bg-white/20"
                >
                  {readerTheme === 'dark' ? (
                    <Moon className="h-4.5 w-4.5 text-[#C4A46B]" />
                  ) : readerTheme === 'sepia' ? (
                    <Type className="h-4.5 w-4.5 text-[#E8D5B5]" />
                  ) : (
                    <Sun className="h-4.5 w-4.5" />
                  )}
                </button>

                {showThemeSheet && (
                  <>
                    <div
                      className="fixed inset-0 z-30"
                      onClick={() => setShowThemeSheet(false)}
                    />
                    <div className="absolute top-13 right-0 z-40 w-52 rounded-2xl border border-[#E2E8F0] bg-white p-2 text-[#0B192C] shadow-xl dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]">
                      <p className="px-2.5 py-1.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                        পড়ার পরিবেশ
                      </p>
                      {(
                        [
                          { id: 'light', label: 'আলো (Light)', swatch: 'bg-[#F7F8FA] border-[#CBD5E1]' },
                          { id: 'sepia', label: 'সেপিয়া (Sepia)', swatch: 'bg-[#F3EAD7] border-[#C9B796]' },
                          { id: 'dark', label: 'রাত (Dark)', swatch: 'bg-[#0B1526] border-[#334155]' },
                        ] as { id: ReaderTheme; label: string; swatch: string }[]
                      ).map((opt) => (
                        <button
                          key={opt.id}
                          type="button"
                          onClick={() => handleSelectReaderTheme(opt.id)}
                          className={`flex min-h-[42px] w-full items-center gap-3 rounded-xl px-2.5 text-sm font-medium transition-colors ${
                            readerTheme === opt.id
                              ? 'bg-[#102447]/10 font-semibold text-[#102447] dark:bg-[#C4A46B]/20 dark:text-[#E5CA97]'
                              : 'hover:bg-[#F7F8FA] dark:hover:bg-white/5'
                          }`}
                        >
                          <span className={`h-4 w-4 rounded-full border ${opt.swatch}`} />
                          <span>{opt.label}</span>
                        </button>
                      ))}
                    </div>
                  </>
                )}
              </div>

              <a
                href={downloadHref}
                target={isExternalDownload ? '_blank' : undefined}
                rel={isExternalDownload ? 'noopener noreferrer' : undefined}
                download={isGoogleDrivePdf ? undefined : `${book.slug}.pdf`}
                onClick={handleDownloadClick}
                className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-white px-3.5 py-2 text-sm font-semibold text-[#102447] whitespace-nowrap transition-colors hover:bg-[#F7F8FA] sm:px-4"
              >
                <Download className="h-4 w-4" />
                <span className="hidden sm:inline">PDF ডাউনলোড</span>
                <span className="sm:hidden">PDF</span>
              </a>
            </div>
          )}
        </div>

        {/* Status Bar */}
        <div className={`border-t transition-colors ${statusBarClass}`}>
          <div className="mx-auto flex h-9 max-w-[1400px] items-center justify-between gap-2 px-3 text-[12px] sm:px-6 sm:text-[13px]">
            <span className="inline-flex min-w-0 items-center gap-1.5 font-medium">
              {loading || readerStage === 'loading-pdf' ? (
                <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin" />
              ) : readerStage === 'ready' && !error ? (
                <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
              ) : null}
              <span className="truncate">{error ? 'বই পাওয়া যায়নি' : statusMessage}</span>
            </span>
            {!isGoogleDrivePdf && (
              <span className="shrink-0 font-mono text-[12px] tabular-nums opacity-80">
                {zoomPercent}%
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      {loading ? (
        <div className="flex flex-1 flex-col items-center justify-center px-4 py-20 text-center">
          <div className="h-10 w-10 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447]" />
          <p className="mt-4 text-sm font-semibold">বইয়ের তথ্য সংগ্রহ করা হচ্ছে...</p>
        </div>
      ) : error || !book ? (
        <div className="flex flex-1 flex-col items-center justify-center px-4 py-16 text-center">
          <div className="max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-8 text-[#0B192C] shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]">
            <h2 className="text-xl font-bold">বইটি পাওয়া যায়নি</h2>
            <p className="mt-2 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              {error || 'অনুরোধকৃত বইটি বর্তমানে প্রকাশিত নেই অথবা সরিয়ে ফেলা হয়েছে।'}
            </p>
            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              <button
                type="button"
                onClick={() => void loadBook()}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#17365D]"
              >
                <RotateCw className="h-4 w-4" />
                <span>আবার চেষ্টা করুন</span>
              </button>
              <Link
                to="/explore"
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-semibold text-[#0B192C] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
              >
                সব বই দেখুন
              </Link>
            </div>
          </div>
        </div>
      ) : isGoogleDrivePdf && driveInfo ? (
        <GoogleDrivePdfPreview
          previewUrl={driveInfo.previewUrl}
          openUrl={driveInfo.openUrl}
          title={book.title}
          readerTheme={readerTheme}
          onStatusChange={handleDriveStatusChange}
        />
      ) : (
        <FlipbookReader
          pdfUrl={book.pdfUrl}
          bookTitle={book.title}
          containerRef={rootRef}
          readerTheme={readerTheme}
          initialPage={initialPage}
          onPageChange={handlePageChange}
          onStatusChange={handleStatusChange}
        />
      )}
    </div>
  );
}

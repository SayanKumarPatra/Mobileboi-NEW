import {
  ArrowLeft,
  BookOpen,
  Download,
  ExternalLink,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCw,
  ScrollText,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FlatPdfReader } from '../components/reader/FlatPdfReader.tsx';
import { FlipbookReader } from '../components/reader/FlipbookReader.tsx';
import { GoogleDrivePdfPreview } from '../components/reader/GoogleDrivePdfPreview.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { fetchPublicBookBySlug, trackBookDownloadCount } from '../services/api.ts';
import type { Book } from '../types/index.ts';
import { getPdfDownloadUrl, parseGoogleDrivePdfUrl } from '../utils/googleDrive.ts';
import { triggerPdfDownload } from '../utils/mediaUpload.ts';

type PdfViewMode = 'scroll' | 'flip';

export function ReaderPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const { readingHistory, recordReadingProgress, recordDownload } = useAppState();

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [readerStage, setReaderStage] = useState<'loading-pdf' | 'ready' | 'error'>('loading-pdf');
  const [viewMode, setViewMode] = useState<PdfViewMode>('scroll');
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canFullscreen =
    typeof document !== 'undefined' &&
    Boolean(document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === 'function');

  const savedEntry = readingHistory.find((h) => h.slug === slug);
  const initialPage = savedEntry?.currentPage ?? 1;

  const loadBook = useCallback(async () => {
    if (!slug) {
      setError('বইয়ের ঠিকানা সঠিক নয়।');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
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

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = async () => {
    const el = rootRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted by browser/iframe permissions
    }
  };

  const handleStatusChange = useCallback(
    (stage: 'loading-pdf' | 'ready' | 'error') => {
      setReaderStage(stage);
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

  const driveInfo = book ? parseGoogleDrivePdfUrl(book.pdfUrl) : null;
  const isGoogleDrivePdf = Boolean(driveInfo?.isGoogleDrive);
  const downloadHref = book
    ? book.pdfUrl.startsWith('data:')
      ? '#'
      : getPdfDownloadUrl(book.pdfUrl)
    : '#';
  const isExternalDownload = downloadHref.startsWith('http');

  return (
    <div
      ref={rootRef}
      className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#F1F5F9] text-[#0B192C] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
    >
      {/* Compact Single Reader Toolbar — maximizes PDF reading area */}
      <header className="flex h-12 shrink-0 items-center justify-between gap-2 bg-[#102447] px-2.5 text-white sm:h-[52px] sm:px-4">
        <div className="flex min-w-0 flex-1 items-center gap-2">
          <button
            type="button"
            onClick={() => navigate(-1)}
            aria-label="পিছনে ফিরে যান"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15 active:scale-95"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>

          <h1 className="min-w-0 truncate text-[14.5px] font-semibold leading-tight text-white sm:text-[15.5px]">
            {book ? book.title : loading ? 'লোড হচ্ছে...' : 'বই পাওয়া যায়নি'}
          </h1>

          {(loading || readerStage === 'loading-pdf') && !error && (
            <Loader2
              className="h-3.5 w-3.5 shrink-0 animate-spin text-white/80"
              aria-hidden="true"
            />
          )}
        </div>

        {book && (
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {/* Scroll / Flip mode switch for direct/uploaded PDFs */}
            {!isGoogleDrivePdf && (
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'scroll' ? 'flip' : 'scroll'))}
                aria-label={viewMode === 'scroll' ? 'পেজ ফ্লিপ মোডে পড়ুন' : 'স্ক্রল মোডে পড়ুন'}
                title={viewMode === 'scroll' ? 'ফ্লিপবুক মোড' : 'স্ক্রল মোড'}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-white transition-colors hover:bg-white/15 active:scale-95"
              >
                {viewMode === 'scroll' ? (
                  <BookOpen className="h-4 w-4 shrink-0" />
                ) : (
                  <ScrollText className="h-4 w-4 shrink-0" />
                )}
                <span className="hidden md:inline">
                  {viewMode === 'scroll' ? 'ফ্লিপ' : 'স্ক্রল'}
                </span>
              </button>
            )}

            {/* Open directly in Google Drive (useful backup without stealing height) */}
            {isGoogleDrivePdf && driveInfo?.openUrl && (
              <a
                href={driveInfo.openUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Google Drive-এ খুলুন"
                title="Google Drive-এ খুলুন"
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15 active:scale-95"
              >
                <ExternalLink className="h-4 w-4" />
              </a>
            )}

            {canFullscreen && (
              <button
                type="button"
                onClick={() => void handleToggleFullscreen()}
                aria-label={isFullscreen ? 'ফুলস্ক্রিন বন্ধ করুন' : 'ফুলস্ক্রিন চালু করুন'}
                title={isFullscreen ? 'ফুলস্ক্রিন বন্ধ' : 'ফুলস্ক্রিন'}
                className="inline-flex h-9 w-9 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15 active:scale-95"
              >
                {isFullscreen ? (
                  <Minimize2 className="h-4 w-4" />
                ) : (
                  <Maximize2 className="h-4 w-4" />
                )}
              </button>
            )}

            <a
              href={downloadHref}
              target={isExternalDownload ? '_blank' : undefined}
              rel={isExternalDownload ? 'noopener noreferrer' : undefined}
              download={isGoogleDrivePdf ? undefined : `${book.slug}.pdf`}
              onClick={handleDownloadClick}
              aria-label="PDF ডাউনলোড করুন"
              title="ডাউনলোড করুন"
              className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg bg-white px-2.5 text-xs font-semibold text-[#102447] whitespace-nowrap transition-colors hover:bg-[#F1F5F9] active:scale-95 sm:px-3"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">ডাউনলোড</span>
            </a>
          </div>
        )}
      </header>

      {/* Full Remaining Viewport Height Reader Area (100dvh - toolbar) */}
      <div className="relative flex min-h-0 w-full flex-1 flex-col">
        {loading ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
            <p className="mt-3 text-sm font-medium">বইটি খোলা হচ্ছে...</p>
          </div>
        ) : error || !book ? (
          <div className="flex flex-1 items-center justify-center px-4">
            <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-6 text-center dark:border-[#253B5E] dark:bg-[#0F213D]">
              <h2 className="text-lg font-semibold">বইটি পাওয়া যায়নি</h2>
              <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                {error || 'অনুরোধকৃত বইটি বর্তমানে প্রকাশিত নেই অথবা সরিয়ে ফেলা হয়েছে।'}
              </p>
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => void loadBook()}
                  className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 text-sm font-semibold text-white hover:bg-[#17365D]"
                >
                  <RotateCw className="h-4 w-4" />
                  <span>আবার চেষ্টা করুন</span>
                </button>
                <Link
                  to="/explore"
                  className="inline-flex min-h-[42px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-medium text-[#0B192C] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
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
            onStatusChange={handleStatusChange}
          />
        ) : viewMode === 'scroll' ? (
          <FlatPdfReader
            pdfUrl={book.pdfUrl}
            bookTitle={book.title}
            initialPage={initialPage}
            onPageChange={handlePageChange}
            onStatusChange={handleStatusChange}
          />
        ) : (
          <FlipbookReader
            pdfUrl={book.pdfUrl}
            bookTitle={book.title}
            containerRef={rootRef}
            initialPage={initialPage}
            onPageChange={handlePageChange}
            onStatusChange={handleStatusChange}
          />
        )}
      </div>
    </div>
  );
}

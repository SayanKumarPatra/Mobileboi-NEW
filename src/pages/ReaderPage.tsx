import {
  AlertTriangle,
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
import { DownloadAuthModal } from '../components/books/DownloadAuthModal.tsx';
import { FlatPdfReader } from '../components/reader/FlatPdfReader.tsx';
import { FlipbookReader } from '../components/reader/FlipbookReader.tsx';
import { GoogleDrivePdfPreview } from '../components/reader/GoogleDrivePdfPreview.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { recordBookView } from '../services/analytics.ts';
import { fetchPublicBookBySlug, trackBookDownloadCount } from '../services/api.ts';
import type { Book } from '../types/index.ts';
import { toBengaliNumber } from '../utils/format.ts';
import { getPdfDownloadUrl, parseGoogleDrivePdfUrl } from '../utils/googleDrive.ts';
import { triggerPdfDownload } from '../utils/mediaUpload.ts';
import { probePdfForNativeReader, type PdfNativeProbeResult } from '../utils/pdfProbe.ts';
import { getHonestProgressPercent, getPagesReadCount } from '../utils/readingProgress.ts';

type PdfViewMode = 'flip' | 'scroll';
type DriveGateState = 'idle' | 'probing' | 'native-ready' | 'fallback-needed' | 'fallback-active';

const IDLE_TIMEOUT_MS = 60_000;
const DWELL_CONFIRM_MS = 3_000;
const FLUSH_INTERVAL_SECONDS = 15;

export function ReaderPage() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const { user, readingHistory, recordReadingProgress, flushLibrarySync, recordDownload } = useAppState();

  const [book, setBook] = useState<Book | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [readerStage, setReaderStage] = useState<'loading-pdf' | 'ready' | 'error'>('loading-pdf');
  const [viewMode, setViewMode] = useState<PdfViewMode>('flip');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showAuthGate, setShowAuthGate] = useState(false);

  // Honest Google Drive native compatibility probe state
  const [driveGate, setDriveGate] = useState<DriveGateState>('idle');
  const [driveProbe, setDriveProbe] = useState<PdfNativeProbeResult | null>(null);
  const [probeRetryNonce, setProbeRetryNonce] = useState(0);
  const [livePage, setLivePage] = useState<number>(1);
  const [liveTotalPages, setLiveTotalPages] = useState<number>(0);
  const [drivePageInput, setDrivePageInput] = useState<string>('');
  const [driveTotalInput, setDriveTotalInput] = useState<string>('');

  // Refs for accurate active reading duration & 3s dwell unique-page confirmation (zero per-second Firebase writes)
  const bookRef = useRef<Book | null>(null);
  const activePageRef = useRef<number>(1);
  const totalPagesRef = useRef<number>(0);
  const pendingDurationRef = useRef<number>(0);
  const lastActivityRef = useRef<number>(Date.now());
  const dwellTimerRef = useRef<number | null>(null);

  useEffect(() => {
    bookRef.current = book;
  }, [book]);

  const canFullscreen =
    typeof document !== 'undefined' &&
    Boolean(
      document.fullscreenEnabled && typeof document.documentElement.requestFullscreen === 'function'
    );

  const savedEntry = readingHistory.find((h) => h.slug === slug);
  const initialPage = savedEntry?.lastOpenedPage ?? savedEntry?.currentPage ?? 1;

  useEffect(() => {
    if (savedEntry) {
      setLivePage((prev) => (prev <= 1 ? savedEntry.lastOpenedPage ?? savedEntry.currentPage : prev));
      setLiveTotalPages((prev) => (prev <= 0 ? savedEntry.totalPages : prev));
    }
  }, [savedEntry]);

  useEffect(() => {
    if (!book) return;
    const savedTotal = savedEntry?.totalPages || book.pageCount || 0;
    const savedCurrent = savedEntry?.lastOpenedPage ?? savedEntry?.currentPage ?? 1;
    setDrivePageInput(String(savedCurrent));
    setDriveTotalInput(savedTotal > 0 ? String(savedTotal) : '');
  }, [book, savedEntry?.totalPages, savedEntry?.lastOpenedPage, savedEntry?.currentPage]);

  const flushReadingDuration = useCallback(() => {
    const currentBook = bookRef.current;
    const total = totalPagesRef.current;
    const delta = pendingDurationRef.current;
    if (!currentBook || total <= 0 || delta <= 0) return;
    pendingDurationRef.current = 0;
    recordReadingProgress({
      slug: currentBook.slug,
      title: currentBook.title,
      author: currentBook.author,
      coverUrl: currentBook.coverUrl,
      currentPage: activePageRef.current,
      totalPages: total,
      durationDeltaSeconds: delta,
    });
  }, [recordReadingProgress]);

  const loadBook = useCallback(async () => {
    if (!slug) {
      setError('বইয়ের ঠিকানা সঠিক নয়।');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setDriveGate('idle');
    setDriveProbe(null);
    totalPagesRef.current = 0;
    pendingDurationRef.current = 0;
    try {
      const fetched = await fetchPublicBookBySlug(slug);
      setDriveGate(
        parseGoogleDrivePdfUrl(fetched.pdfUrl).isGoogleDrive ? 'probing' : 'native-ready'
      );
      setBook(fetched);
      document.title = `${fetched.title} — MOBILE BOI`;
      void recordBookView(fetched.slug);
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

  // Probe Google Drive PDF links honestly before attempting Native Reader vs Fallback Viewer
  useEffect(() => {
    if (!book) return;
    const info = parseGoogleDrivePdfUrl(book.pdfUrl);
    if (!info.isGoogleDrive) {
      setDriveGate('native-ready');
      setDriveProbe(null);
      return;
    }

    let cancelled = false;
    setDriveGate('probing');
    setDriveProbe(null);
    probePdfForNativeReader(book.pdfUrl).then((result) => {
      if (cancelled) return;
      setDriveProbe(result);
      setDriveGate(result.nativeCompatible ? 'native-ready' : 'fallback-needed');
    });

    return () => {
      cancelled = true;
    };
  }, [book, probeRetryNonce]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Active reading duration tracker (pauses on hidden tab, screen lock, or >60s idle; never runs inside cross-origin Drive iframe)
  const isNativeReaderActive =
    Boolean(book) &&
    driveGate === 'native-ready' &&
    readerStage === 'ready';

  useEffect(() => {
    if (!isNativeReaderActive) return;

    const markActive = () => {
      lastActivityRef.current = Date.now();
    };
    markActive();

    const events: (keyof WindowEventMap)[] = ['pointerdown', 'keydown', 'wheel', 'touchstart'];
    for (const ev of events) {
      window.addEventListener(ev, markActive, { passive: true });
    }

    const interval = window.setInterval(() => {
      const visible = document.visibilityState === 'visible';
      const notIdle = Date.now() - lastActivityRef.current < IDLE_TIMEOUT_MS;
      if (visible && notIdle && totalPagesRef.current > 0) {
        pendingDurationRef.current += 1;
        if (pendingDurationRef.current >= FLUSH_INTERVAL_SECONDS) {
          flushReadingDuration();
        }
      }
    }, 1000);

    const handleVisibility = () => {
      if (document.visibilityState === 'hidden') {
        flushReadingDuration();
      } else {
        markActive();
      }
    };
    const handlePageHide = () => {
      flushReadingDuration();
    };

    document.addEventListener('visibilitychange', handleVisibility);
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      window.clearInterval(interval);
      if (dwellTimerRef.current) {
        window.clearTimeout(dwellTimerRef.current);
        dwellTimerRef.current = null;
      }
      for (const ev of events) {
        window.removeEventListener(ev, markActive);
      }
      document.removeEventListener('visibilitychange', handleVisibility);
      window.removeEventListener('pagehide', handlePageHide);
      flushReadingDuration();
      flushLibrarySync();
    };
  }, [isNativeReaderActive, flushReadingDuration, flushLibrarySync]);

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

  const handleStatusChange = useCallback((stage: 'loading-pdf' | 'ready' | 'error') => {
    setReaderStage(stage);
  }, []);

  const handlePageChange = useCallback(
    (page: number, total: number) => {
      const currentBook = bookRef.current;
      if (!currentBook || total <= 0) return;
      lastActivityRef.current = Date.now();
      activePageRef.current = page;
      totalPagesRef.current = total;
      setLivePage(page);
      setLiveTotalPages(total);

      // Save last opened page and live reading percentage immediately
      recordReadingProgress({
        slug: currentBook.slug,
        title: currentBook.title,
        author: currentBook.author,
        coverUrl: currentBook.coverUrl,
        currentPage: page,
        totalPages: total,
        visitedPageToConfirm: page,
      });

      // Keep optional dwell check so time/confirmation stays accurate
      if (dwellTimerRef.current) {
        window.clearTimeout(dwellTimerRef.current);
      }
      dwellTimerRef.current = window.setTimeout(() => {
        if (
          document.visibilityState === 'visible' &&
          activePageRef.current === page &&
          totalPagesRef.current === total
        ) {
          recordReadingProgress({
            slug: currentBook.slug,
            title: currentBook.title,
            author: currentBook.author,
            coverUrl: currentBook.coverUrl,
            currentPage: page,
            totalPages: total,
            visitedPageToConfirm: page,
            flushNow: true,
          });
        }
      }, DWELL_CONFIRM_MS);
    },
    [recordReadingProgress]
  );

  const handleSaveDriveProgress = useCallback(
    (nextPageRaw: number, nextTotalRaw?: number) => {
      if (!book) return;
      const fallbackTotal =
        (nextTotalRaw && nextTotalRaw > 0 ? nextTotalRaw : 0) ||
        liveTotalPages ||
        savedEntry?.totalPages ||
        book.pageCount ||
        0;
      if (fallbackTotal <= 0) return;
      const clampedTotal = Math.max(1, Math.floor(fallbackTotal));
      const clampedPage = Math.max(1, Math.min(clampedTotal, Math.floor(nextPageRaw || 1)));
      setLivePage(clampedPage);
      setLiveTotalPages(clampedTotal);
      setDrivePageInput(String(clampedPage));
      setDriveTotalInput(String(clampedTotal));
      recordReadingProgress({
        slug: book.slug,
        title: book.title,
        author: book.author,
        coverUrl: book.coverUrl,
        currentPage: clampedPage,
        totalPages: clampedTotal,
        visitedPageToConfirm: clampedPage,
        flushNow: true,
      });
    },
    [book, liveTotalPages, savedEntry?.totalPages, recordReadingProgress]
  );

  const handleDownloadClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!book) return;
    if (!user) {
      event.preventDefault();
      setShowAuthGate(true);
      return;
    }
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
  const effectiveNativePdfUrl =
    isGoogleDrivePdf && driveProbe?.nativeCompatible && driveProbe.candidateUrl
      ? driveProbe.candidateUrl
      : book?.pdfUrl ?? '';

  const downloadHref = book
    ? book.pdfUrl.startsWith('data:')
      ? '#'
      : getPdfDownloadUrl(book.pdfUrl)
    : '#';
  const isExternalDownload = downloadHref.startsWith('http');

  const showNativeControls = Boolean(book) && driveGate === 'native-ready';

  return (
    <div
      ref={rootRef}
      className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#EEF1F6] text-[#0B192C] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
    >
      {/* Compact Single Reader Toolbar */}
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

          <div className="min-w-0">
            <h1 className="truncate text-[14.5px] font-semibold leading-tight text-white sm:text-[15.5px]">
              {book ? book.title : loading ? 'লোড হচ্ছে...' : 'বই পাওয়া যায়নি'}
            </h1>
            {driveGate === 'fallback-active' && (
              <p className="truncate text-[10.5px] leading-tight text-amber-200/95">
                বিকল্প প্রিভিউ — নিচ থেকে আপনার সর্বশেষ পৃষ্ঠা সেভ করুন
              </p>
            )}
          </div>

          {(loading || driveGate === 'probing' || (showNativeControls && readerStage === 'loading-pdf')) &&
            !error && (
              <Loader2
                className="h-3.5 w-3.5 shrink-0 animate-spin text-white/80"
                aria-hidden="true"
              />
            )}
        </div>

        {book && (
          <div className="flex shrink-0 items-center gap-1 sm:gap-1.5">
            {showNativeControls && (
              <button
                type="button"
                onClick={() => setViewMode((m) => (m === 'flip' ? 'scroll' : 'flip'))}
                aria-label={viewMode === 'flip' ? 'স্ক্রল মোডে পড়ুন' : 'পেজ ফ্লিপ মোডে পড়ুন'}
                title={viewMode === 'flip' ? 'স্ক্রল মোড' : 'ফ্লিপবুক মোড'}
                className="inline-flex h-9 items-center justify-center gap-1.5 rounded-lg px-2 text-xs font-medium text-white transition-colors hover:bg-white/15 active:scale-95"
              >
                {viewMode === 'flip' ? (
                  <ScrollText className="h-4 w-4 shrink-0" />
                ) : (
                  <BookOpen className="h-4 w-4 shrink-0" />
                )}
                <span className="hidden md:inline">
                  {viewMode === 'flip' ? 'স্ক্রল' : 'ফ্লিপ'}
                </span>
              </button>
            )}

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

            {user ? (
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
            ) : (
              <button
                type="button"
                onClick={() => setShowAuthGate(true)}
                aria-label="ডাউনলোড করতে লগইন বা রেজিস্ট্রেশন করুন"
                title="ডাউনলোড করতে লগইন করুন"
                className="inline-flex h-9 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#64748B]/45 px-2.5 text-xs font-semibold text-[#E2E8F0] whitespace-nowrap transition-colors hover:bg-[#64748B]/60 active:scale-95 sm:px-3"
              >
                <Download className="h-4 w-4 shrink-0" />
                <span className="hidden sm:inline">ডাউনলোড</span>
              </button>
            )}
          </div>
        )}
      </header>

      {/* Real-Time Reading Progress Strip (Native Reader) */}
      {showNativeControls && readerStage === 'ready' && liveTotalPages > 0 && (() => {
        const displayTotal = liveTotalPages;
        const displayPagesRead = savedEntry
          ? Math.max(getPagesReadCount(savedEntry), Math.min(displayTotal, livePage))
          : Math.min(displayTotal, livePage);
        const displayPercent = savedEntry
          ? Math.max(
              getHonestProgressPercent(savedEntry),
              Math.round((Math.min(displayTotal, livePage) / displayTotal) * 100)
            )
          : Math.min(100, Math.round((livePage / displayTotal) * 100));
        return (
          <div className="shrink-0 border-b border-[#E2E8F0] bg-white/95 px-3 py-1.5 dark:border-[#24395A] dark:bg-[#0F213D]/95 sm:px-4">
            <div className="mx-auto flex max-w-[1000px] items-center gap-3 text-[11.5px] font-medium text-[#334155] tabular-nums dark:text-[#CBD5E1]">
              <span className="shrink-0 whitespace-nowrap">
                পড়া: {toBengaliNumber(displayPagesRead)}/{toBengaliNumber(displayTotal)} পৃষ্ঠা
              </span>
              <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#24395A]">
                <div
                  className="h-full rounded-full bg-[#102447] transition-all duration-300 dark:bg-[#C4A46B]"
                  style={{ width: `${Math.min(100, displayPercent)}%` }}
                />
              </div>
              <span className="shrink-0 whitespace-nowrap font-semibold text-[#102447] dark:text-[#C4A46B]">
                {toBengaliNumber(Math.min(100, displayPercent))}%
              </span>
            </div>
          </div>
        );
      })()}

      {/* Main Reader Stage */}
      <div className="relative flex min-h-0 w-full flex-1 flex-col">
        {loading || (!error && book && (driveGate === 'idle' || driveGate === 'probing')) ? (
          <div className="flex flex-1 flex-col items-center justify-center px-4 text-center">
            <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
            <p className="mt-3 text-sm font-medium">
              {driveGate === 'probing'
                ? 'Native Page Flip রিডারের জন্য PDF ডেটা যাচাই করা হচ্ছে...'
                : 'বইটি খোলা হচ্ছে...'}
            </p>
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
        ) : driveGate === 'fallback-needed' ? (
          <div className="flex flex-1 items-center justify-center p-4">
            <div className="w-full max-w-lg rounded-2xl border border-[#E2E8F0] bg-white p-5 text-left sm:p-6 dark:border-[#253B5E] dark:bg-[#0F213D]">
              <div className="flex items-start gap-3">
                <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800 dark:bg-amber-900/35 dark:text-amber-200">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <h2 className="text-base font-semibold text-[#0B192C] dark:text-white">
                    Native Page Flip রিডারে এই Google Drive PDF সরাসরি খোলা যায়নি
                  </h2>
                  <p className="mt-1.5 text-[13.5px] leading-[1.65] text-[#475569] dark:text-[#CBD5E1]">
                    {driveProbe?.reasonBn ||
                      'Google Drive সরাসরি ব্রাউজারে CORS অনুমতি দেয় না এবং স্ট্যাটিক Firebase Hosting-এ কোনো Backend Proxy না থাকায় PDF.js মূল ফাইলটি পড়তে পারেনি।'}
                  </p>
                </div>
              </div>

              <div className="mt-4 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-3 text-xs leading-[1.6] text-[#475569] dark:border-[#24395A] dark:bg-[#0B1526] dark:text-[#94A3B8]">
                <p className="font-semibold text-[#0B192C] dark:text-white">
                  গুরুত্বপূর্ণ তথ্য (সৎ সীমাবদ্ধতা):
                </p>
                <p className="mt-0.5">
                  বিকল্প Google Drive প্রিভিউয়ে বই পড়া যাবে, কিন্তু cross-origin iframe-এর ভেতর থেকে <strong>Page Flip অ্যানিমেশন, পাতা উল্টানোর শব্দ, বর্তমান পৃষ্ঠা বা পড়ার অগ্রগতি</strong> ট্র্যাক করা সম্ভব নয়।
                </p>
              </div>

              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row">
                <button
                  type="button"
                  onClick={() => setDriveGate('fallback-active')}
                  className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#102447] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#17365D]"
                >
                  <BookOpen className="h-4 w-4 shrink-0" />
                  <span>বিকল্প Google Drive প্রিভিউয়ে পড়ুন</span>
                </button>

                <button
                  type="button"
                  onClick={() => setProbeRetryNonce((n) => n + 1)}
                  className="inline-flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-[#CBD5E1] bg-white px-4 text-sm font-medium text-[#0B192C] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
                >
                  <RotateCw className="h-4 w-4 shrink-0" />
                  <span>আবার যাচাই</span>
                </button>
              </div>
            </div>
          </div>
        ) : driveGate === 'fallback-active' && driveInfo ? (
          <div className="flex min-h-0 flex-1 flex-col">
            <GoogleDrivePdfPreview
              previewUrl={driveInfo.previewUrl}
              openUrl={driveInfo.openUrl}
              title={book.title}
              onStatusChange={handleStatusChange}
            />
            {/* Compact Real-Time Progress Save Bar for Google Drive Preview */}
            <div className="shrink-0 border-t border-[#E2E8F0] bg-white px-3 py-2 dark:border-[#24395A] dark:bg-[#0F213D] sm:px-4">
              <div className="mx-auto flex max-w-[960px] flex-wrap items-center justify-between gap-2 text-xs text-[#334155] dark:text-[#CBD5E1]">
                <div className="flex min-w-0 items-center gap-2">
                  <span className="whitespace-nowrap font-medium">সর্বশেষ পৃষ্ঠা:</span>
                  <input
                    type="number"
                    min={1}
                    max={Number(driveTotalInput) > 0 ? Number(driveTotalInput) : undefined}
                    value={drivePageInput}
                    onChange={(e) => setDrivePageInput(e.target.value)}
                    aria-label="বর্তমান পৃষ্ঠা"
                    className="h-8 w-16 rounded-lg border border-[#CBD5E1] bg-[#F7F8FA] px-2 text-center font-mono text-xs tabular-nums text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-white"
                  />
                  <span className="text-[#64748B]">/</span>
                  <input
                    type="number"
                    min={1}
                    placeholder="মোট"
                    value={driveTotalInput}
                    onChange={(e) => setDriveTotalInput(e.target.value)}
                    aria-label="মোট পৃষ্ঠা"
                    className="h-8 w-16 rounded-lg border border-[#CBD5E1] bg-[#F7F8FA] px-2 text-center font-mono text-xs tabular-nums text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-white"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      handleSaveDriveProgress(
                        Number(drivePageInput),
                        Number(driveTotalInput) || book.pageCount || 0
                      )
                    }
                    className="inline-flex h-8 shrink-0 items-center justify-center rounded-lg bg-[#102447] px-3 text-xs font-semibold text-white hover:bg-[#17365D] dark:bg-[#C4A46B] dark:text-[#0B192C]"
                  >
                    সেভ করুন
                  </button>
                </div>

                {savedEntry && savedEntry.totalPages > 0 && (
                  <div className="flex min-w-[140px] flex-1 items-center gap-2 sm:max-w-[240px]">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#24395A]">
                      <div
                        className="h-full rounded-full bg-[#102447] transition-all duration-300 dark:bg-[#C4A46B]"
                        style={{ width: `${getHonestProgressPercent(savedEntry)}%` }}
                      />
                    </div>
                    <span className="shrink-0 whitespace-nowrap font-semibold text-[#102447] tabular-nums dark:text-[#C4A46B]">
                      {toBengaliNumber(getHonestProgressPercent(savedEntry))}%
                    </span>
                  </div>
                )}
              </div>
            </div>
          </div>
        ) : driveGate === 'native-ready' ? (
          viewMode === 'flip' ? (
            <FlipbookReader
              pdfUrl={effectiveNativePdfUrl}
              bookTitle={book.title}
              containerRef={rootRef}
              initialPage={initialPage}
              allowVerifiedDriveUrl={Boolean(isGoogleDrivePdf && driveProbe?.nativeCompatible)}
              onPageChange={handlePageChange}
              onStatusChange={handleStatusChange}
            />
          ) : (
            <FlatPdfReader
              pdfUrl={effectiveNativePdfUrl}
              bookTitle={book.title}
              initialPage={initialPage}
              allowVerifiedDriveUrl={Boolean(isGoogleDrivePdf && driveProbe?.nativeCompatible)}
              onPageChange={handlePageChange}
              onStatusChange={handleStatusChange}
            />
          )
        ) : null}
      </div>

      <DownloadAuthModal
        open={showAuthGate}
        bookTitle={book?.title}
        aboveBottomNav={false}
        onClose={() => setShowAuthGate(false)}
      />
    </div>
  );
}

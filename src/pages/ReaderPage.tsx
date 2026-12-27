import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Download,
  Loader2,
  Maximize2,
  Minimize2,
  RotateCw,
  ScrollText,
  X,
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
type DriveGateState = 'idle' | 'probing' | 'native-ready' | 'fallback-active';

const IDLE_TIMEOUT_MS = 60_000;
const DWELL_CONFIRM_MS = 3_000;
const FLUSH_INTERVAL_SECONDS = 15;
const DRIVE_TIP_DISMISSED_KEY = 'mobileboi_drive_progress_tip_dismissed';

function isDriveTipDismissed(): boolean {
  try {
    return localStorage.getItem(DRIVE_TIP_DISMISSED_KEY) === '1';
  } catch {
    return false;
  }
}

function persistDriveTipDismissed(): void {
  try {
    localStorage.setItem(DRIVE_TIP_DISMISSED_KEY, '1');
  } catch {
    // ignore storage errors
  }
}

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

  // Background native compatibility detection (never exposes technical errors to readers)
  const [driveGate, setDriveGate] = useState<DriveGateState>('idle');
  const [driveProbe, setDriveProbe] = useState<PdfNativeProbeResult | null>(null);
  const [livePage, setLivePage] = useState<number>(1);
  const [liveTotalPages, setLiveTotalPages] = useState<number>(0);
  const [drivePageInput, setDrivePageInput] = useState<string>('');
  const [driveTotalInput, setDriveTotalInput] = useState<string>('');

  // Floating Reading Progress guide popup (shown once for non-trackable Drive preview)
  const [showProgressTip, setShowProgressTip] = useState(false);
  const [toast, setToast] = useState<{ message: string; tone: 'success' | 'info' } | null>(null);

  // Refs for accurate active reading duration & 3s dwell unique-page confirmation
  const bookRef = useRef<Book | null>(null);
  const activePageRef = useRef<number>(1);
  const totalPagesRef = useRef<number>(0);
  const pendingDurationRef = useRef<number>(0);
  const lastActivityRef = useRef<number>(Date.now());
  const dwellTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  useEffect(() => {
    bookRef.current = book;
  }, [book]);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message: string, tone: 'success' | 'info' = 'success') => {
    setToast({ message, tone });
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2600);
  }, []);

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

  // Show the gentle Reading Progress tip popup once when Drive preview finishes opening
  useEffect(() => {
    if (driveGate === 'fallback-active' && readerStage === 'ready' && !isDriveTipDismissed()) {
      setShowProgressTip(true);
    }
  }, [driveGate, readerStage]);

  const handleDismissProgressTip = () => {
    persistDriveTipDismissed();
    setShowProgressTip(false);
  };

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
      setError('বইটি খুলতে সমস্যা হচ্ছে। আবার চেষ্টা করুন।');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    setReaderStage('loading-pdf');
    setDriveGate('idle');
    setDriveProbe(null);
    setShowProgressTip(false);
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
      console.error('ReaderPage book fetch failed:', err);
      setBook(null);
      setError('বইটি খুলতে সমস্যা হচ্ছে। আবার চেষ্টা করুন।');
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

  // Silently probe Google Drive PDF links in background; seamlessly switch to fallback preview if needed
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
    probePdfForNativeReader(book.pdfUrl)
      .then((result) => {
        if (cancelled) return;
        setDriveProbe(result);
        if (result.nativeCompatible) {
          setDriveGate('native-ready');
        } else {
          console.warn('Native reader unavailable for Drive PDF; switching to preview:', result.reasonBn);
          setReaderStage('loading-pdf');
          setDriveGate('fallback-active');
        }
      })
      .catch((err) => {
        if (cancelled) return;
        console.warn('PDF native probe failed; switching to preview:', err);
        setReaderStage('loading-pdf');
        setDriveGate('fallback-active');
      });

    return () => {
      cancelled = true;
    };
  }, [book]);

  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Active reading duration tracker (Native Reader only; never fakes tracking inside cross-origin iframe)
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

  const handleStatusChange = useCallback(
    (stage: 'loading-pdf' | 'ready' | 'error') => {
      // If Native Reader fails on a Google Drive PDF, switch silently to the preview reader
      if (
        stage === 'error' &&
        driveGate === 'native-ready' &&
        bookRef.current &&
        parseGoogleDrivePdfUrl(bookRef.current.pdfUrl).isGoogleDrive
      ) {
        console.warn('Native reader failed on Google Drive PDF; auto-switching to fallback preview.');
        setReaderStage('loading-pdf');
        setDriveGate('fallback-active');
        return;
      }
      setReaderStage(stage);
    },
    [driveGate]
  );

  const handlePageChange = useCallback(
    (page: number, total: number) => {
      const currentBook = bookRef.current;
      if (!currentBook || total <= 0) return;
      lastActivityRef.current = Date.now();
      activePageRef.current = page;
      totalPagesRef.current = total;
      setLivePage(page);
      setLiveTotalPages(total);

      recordReadingProgress({
        slug: currentBook.slug,
        title: currentBook.title,
        author: currentBook.author,
        coverUrl: currentBook.coverUrl,
        currentPage: page,
        totalPages: total,
        visitedPageToConfirm: page,
      });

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
      if (fallbackTotal <= 0) {
        showToast('মোট পৃষ্ঠা নম্বরটি লিখুন।', 'info');
        return;
      }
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
      showToast('আপনার পড়ার অগ্রগতি সেভ হয়েছে।', 'success');
    },
    [book, liveTotalPages, savedEntry?.totalPages, recordReadingProgress, showToast]
  );

  const handleDownloadClick = (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!book || !book.pdfUrl) {
      event.preventDefault();
      showToast('এই মুহূর্তে ডাউনলোড করা যাচ্ছে না।', 'info');
      return;
    }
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

  const handleUnavailableDownloadClick = () => {
    if (loading) {
      showToast('বইটি লোড হচ্ছে, একটু অপেক্ষা করুন।', 'info');
    } else if (book && !user) {
      setShowAuthGate(true);
    } else {
      showToast('এই মুহূর্তে ডাউনলোড করা যাচ্ছে না।', 'info');
    }
  };

  const driveInfo = book ? parseGoogleDrivePdfUrl(book.pdfUrl) : null;
  const isGoogleDrivePdf = Boolean(driveInfo?.isGoogleDrive);
  const effectiveNativePdfUrl =
    isGoogleDrivePdf && driveProbe?.nativeCompatible && driveProbe.candidateUrl
      ? driveProbe.candidateUrl
      : book?.pdfUrl ?? '';

  const downloadHref = book?.pdfUrl
    ? book.pdfUrl.startsWith('data:')
      ? '#'
      : getPdfDownloadUrl(book.pdfUrl)
    : '#';
  const isExternalDownload = downloadHref.startsWith('http');
  const isDownloadAvailable = Boolean(book && book.pdfUrl);

  const showNativeControls = Boolean(book) && driveGate === 'native-ready';

  // Honest Reading Progress computation for the sticky Drive preview bar
  const hasSavedProgress = Boolean(savedEntry && savedEntry.totalPages > 0);
  const savedPercent = hasSavedProgress && savedEntry
    ? Math.min(
        100,
        Math.max(
          0,
          Math.round(
            ((savedEntry.lastOpenedPage ?? savedEntry.currentPage) / savedEntry.totalPages) * 100
          )
        )
      )
    : 0;
  const savedPageDisplay = savedEntry
    ? savedEntry.lastOpenedPage ?? savedEntry.currentPage
    : 0;
  const savedTotalDisplay = savedEntry?.totalPages ?? 0;

  return (
    <div
      ref={rootRef}
      className="flex h-[100dvh] w-full flex-col overflow-hidden bg-[#EEF1F6] text-[#0B192C] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
    >
      {/* Compact Single Reader Toolbar — Back | Title | Fullscreen | Download (always visible) */}
      <header className="z-30 flex h-12 shrink-0 items-center justify-between gap-2 bg-[#112441] px-2.5 text-white sm:h-[52px] sm:px-4">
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
          </div>

          {(loading ||
            driveGate === 'probing' ||
            (book && !error && readerStage === 'loading-pdf')) && (
            <Loader2
              className="h-3.5 w-3.5 shrink-0 animate-spin text-white/80"
              aria-hidden="true"
            />
          )}
        </div>

        {/* Reserved right-side controls — Download button never disappears */}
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

          {canFullscreen && (
            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              aria-label={isFullscreen ? 'ফুলস্ক্রিন বন্ধ করুন' : 'ফুলস্ক্রিন চালু করুন'}
              title={isFullscreen ? 'ফুলস্ক্রিন বন্ধ' : 'ফুলস্ক্রিন'}
              className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white transition-colors hover:bg-white/15 active:scale-95"
            >
              {isFullscreen ? (
                <Minimize2 className="h-4 w-4" />
              ) : (
                <Maximize2 className="h-4 w-4" />
              )}
            </button>
          )}

          {!isDownloadAvailable ? (
            <button
              type="button"
              onClick={handleUnavailableDownloadClick}
              aria-disabled="true"
              aria-label={loading ? 'বইটি লোড হচ্ছে, ডাউনলোড অপেক্ষমাণ' : 'এই মুহূর্তে ডাউনলোড করা যাচ্ছে না'}
              title={loading ? 'লোড হচ্ছে...' : 'ডাউনলোড করা যাচ্ছে না'}
              className="inline-flex h-9 shrink-0 cursor-not-allowed items-center justify-center gap-1.5 rounded-lg bg-white/20 px-2.5 text-xs font-semibold whitespace-nowrap text-white/65 sm:px-3"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">ডাউনলোড</span>
            </button>
          ) : user ? (
            <a
              href={downloadHref}
              target={isExternalDownload ? '_blank' : undefined}
              rel={isExternalDownload ? 'noopener noreferrer' : undefined}
              download={isGoogleDrivePdf ? undefined : `${book!.slug}.pdf`}
              onClick={handleDownloadClick}
              aria-label="PDF ডাউনলোড করুন"
              title="ডাউনলোড করুন"
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-white px-2.5 text-xs font-semibold whitespace-nowrap text-[#112441] transition-colors hover:bg-[#F1F5F9] active:scale-95 sm:px-3"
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
              className="inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 rounded-lg bg-[#64748B]/45 px-2.5 text-xs font-semibold whitespace-nowrap text-[#E2E8F0] transition-colors hover:bg-[#64748B]/60 active:scale-95 sm:px-3"
            >
              <Download className="h-4 w-4 shrink-0" />
              <span className="hidden sm:inline">ডাউনলোড</span>
            </button>
          )}
        </div>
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
              <div className="h-1 flex-1 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#24395A]">
                <div
                  className="h-full rounded-full bg-[#112441] transition-all duration-300 dark:bg-[#C4A46B]"
                  style={{ width: `${Math.min(100, displayPercent)}%` }}
                />
              </div>
              <span className="shrink-0 whitespace-nowrap font-semibold text-[#112441] dark:text-[#C4A46B]">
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
            <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#112441] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
            <p className="mt-3 text-sm font-medium">বইটি খোলা হচ্ছে...</p>
          </div>
        ) : error || !book ? (
          <div className="flex flex-1 items-center justify-center px-4">
            <div className="w-full max-w-md rounded-2xl border border-[#E2E8F0] bg-white p-6 text-center dark:border-[#253B5E] dark:bg-[#0F213D]">
              <p className="text-[15px] font-semibold text-[#112441] dark:text-white">
                {error || 'বইটি খুলতে সমস্যা হচ্ছে। আবার চেষ্টা করুন।'}
              </p>
              <div className="mt-5 flex flex-col gap-2.5 sm:flex-row sm:justify-center">
                <button
                  type="button"
                  onClick={() => void loadBook()}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#112441] px-5 text-sm font-semibold text-white hover:bg-[#17365D]"
                >
                  <RotateCw className="h-4 w-4" />
                  <span>আবার চেষ্টা করুন</span>
                </button>
                <Link
                  to="/explore"
                  className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#CBD5E1] bg-white px-5 text-sm font-medium text-[#0B192C] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
                >
                  সব বই দেখুন
                </Link>
              </div>
            </div>
          </div>
        ) : driveGate === 'fallback-active' && driveInfo ? (
          <div className="relative flex min-h-0 flex-1 flex-col">
            <GoogleDrivePdfPreview
              previewUrl={driveInfo.previewUrl}
              openUrl={null}
              title={book.title}
              onStatusChange={handleStatusChange}
            />

            {/* Floating Reading Progress Guide Popup (shown once, non-blocking) */}
            {showProgressTip && (
              <div
                role="dialog"
                aria-label="পড়ার অগ্রগতি সংরক্ষণের নিয়ম"
                className="animate-fade-slide-up fixed right-4 left-4 bottom-[calc(108px+env(safe-area-inset-bottom))] z-40 mx-auto max-w-sm rounded-[16px] border border-[#E2E8F0] bg-[#FFFFFF] p-4 shadow-[0_12px_32px_rgba(17,36,65,0.16)] sm:right-6 sm:left-auto sm:mx-0"
              >
                <div className="flex items-start justify-between gap-2">
                  <h2 className="text-[16px] font-semibold leading-snug text-[#112441]">
                    যেখান থেকে শেষ, সেখান থেকেই শুরু!
                  </h2>
                  <button
                    type="button"
                    onClick={handleDismissProgressTip}
                    aria-label="বন্ধ করুন"
                    className="-mt-1 -mr-1 inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#112441]"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
                <p className="mt-1.5 text-[13.5px] leading-[1.6] text-[#475569]">
                  পড়া শেষে সর্বশেষ পৃষ্ঠা নম্বরটি নিচে লিখে সেভ করুন। পরেরবার সেই পৃষ্ঠা নম্বর দেখে সহজেই আবার পড়া শুরু করতে পারবেন।
                </p>
                <div className="mt-3.5 flex justify-end">
                  <button
                    type="button"
                    onClick={handleDismissProgressTip}
                    className="inline-flex min-h-[38px] items-center justify-center rounded-[10px] bg-[#112441] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#1A355F] active:scale-[0.98]"
                  >
                    বুঝেছি
                  </button>
                </div>
              </div>
            )}

            {/* Toast Notification (Success / Validation) */}
            {toast && (
              <div
                role="status"
                aria-live="polite"
                className="animate-fade-slide-up fixed right-4 left-4 bottom-[calc(108px+env(safe-area-inset-bottom))] z-50 mx-auto flex w-fit max-w-[calc(100%-32px)] items-center gap-2 rounded-xl bg-[#112441] px-4 py-2.5 text-[13px] font-medium text-white shadow-[0_8px_24px_rgba(17,36,65,0.24)]"
              >
                {toast.tone === 'success' && (
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                )}
                <span>{toast.message}</span>
              </div>
            )}

            {/* Compact Sticky Bottom Reading Progress & Save Bar */}
            <div className="sticky bottom-0 z-20 shrink-0 border-t border-[#E2E8F0] bg-white px-3 pt-2 pb-[max(0.625rem,env(safe-area-inset-bottom))] dark:border-[#24395A] dark:bg-[#0F213D] sm:px-4">
              <div className="mx-auto max-w-[960px] space-y-2">
                {/* Label + Thin 4px Progress Bar */}
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-[12px] text-[#475569] tabular-nums dark:text-[#CBD5E1]">
                    <span className="font-semibold text-[#112441] dark:text-white">
                      {hasSavedProgress
                        ? `পড়ার অগ্রগতি — ${toBengaliNumber(savedPercent)}%`
                        : 'পড়ার অগ্রগতি'}
                    </span>
                    {hasSavedProgress && (
                      <span className="text-[11.5px] font-medium text-[#475569] dark:text-[#94A3B8]">
                        সর্বশেষ পৃষ্ঠা: {toBengaliNumber(savedPageDisplay)} / {toBengaliNumber(savedTotalDisplay)}
                      </span>
                    )}
                  </div>
                  <div className="h-1 w-full overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#24395A]">
                    <div
                      className="h-full rounded-full bg-[#112441] transition-all duration-300 dark:bg-[#C4A46B]"
                      style={{ width: `${hasSavedProgress ? savedPercent : 0}%` }}
                    />
                  </div>
                </div>

                {/* Compact Page Input + Save Row (min 44px touch height) */}
                <div className="flex items-center gap-2">
                  <span className="hidden shrink-0 text-[12.5px] font-medium text-[#475569] sm:inline dark:text-[#CBD5E1]">
                    সর্বশেষ পৃষ্ঠা:
                  </span>
                  <div className="flex min-w-0 flex-1 items-center gap-1.5">
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      max={Number(driveTotalInput) > 0 ? Number(driveTotalInput) : undefined}
                      value={drivePageInput}
                      onChange={(e) => setDrivePageInput(e.target.value)}
                      placeholder="পৃষ্ঠা"
                      aria-label="সর্বশেষ পৃষ্ঠা"
                      className="h-11 min-h-[44px] w-full min-w-[60px] max-w-[96px] rounded-[10px] border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 text-center font-mono text-[13.5px] font-medium tabular-nums text-[#112441] focus:border-[#112441] focus:outline-none dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-white"
                    />
                    <span className="shrink-0 text-sm font-medium text-[#64748B]">/</span>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={1}
                      placeholder="মোট"
                      value={driveTotalInput}
                      onChange={(e) => setDriveTotalInput(e.target.value)}
                      aria-label="মোট পৃষ্ঠা"
                      className="h-11 min-h-[44px] w-full min-w-[60px] max-w-[96px] rounded-[10px] border border-[#CBD5E1] bg-[#F8FAFC] px-2.5 text-center font-mono text-[13.5px] font-medium tabular-nums text-[#112441] focus:border-[#112441] focus:outline-none dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-white"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      handleSaveDriveProgress(
                        Number(drivePageInput),
                        Number(driveTotalInput) || book.pageCount || 0
                      )
                    }
                    className="inline-flex h-11 min-h-[44px] shrink-0 items-center justify-center rounded-[10px] bg-[#112441] px-4 text-[13px] font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#1A355F] active:scale-[0.98] dark:bg-[#C4A46B] dark:text-[#0B192C]"
                  >
                    সেভ করুন
                  </button>
                </div>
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

      {/* Info Toast for disabled Download button during load/error */}
      {toast && driveGate !== 'fallback-active' && (
        <div
          role="status"
          aria-live="polite"
          className="animate-fade-slide-up fixed right-4 left-4 bottom-6 z-50 mx-auto flex w-fit max-w-[calc(100%-32px)] items-center gap-2 rounded-xl bg-[#112441] px-4 py-2.5 text-[13px] font-medium text-white shadow-[0_8px_24px_rgba(17,36,65,0.24)]"
        >
          {toast.tone === 'success' && (
            <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
          )}
          <span>{toast.message}</span>
        </div>
      )}

      <DownloadAuthModal
        open={showAuthGate}
        bookTitle={book?.title}
        aboveBottomNav={false}
        onClose={() => setShowAuthGate(false)}
      />
    </div>
  );
}

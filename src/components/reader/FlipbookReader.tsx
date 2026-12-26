import {
  ChevronLeft,
  ChevronRight,
  Maximize2,
  Minimize2,
  RotateCw,
  Volume2,
  VolumeX,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { PageFlip } from 'page-flip';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { useCallback, useEffect, useRef, useState } from 'react';
import type { ReaderTheme } from '../../types/index.ts';
import { parseGoogleDrivePdfUrl } from '../../utils/googleDrive.ts';
import { dataUrlToUint8Array } from '../../utils/mediaUpload.ts';
import { playPageFlipSound, unlockFlipAudio } from '../../utils/pageFlipSound.ts';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type ReaderStage = 'loading-pdf' | 'ready' | 'error';

interface FlipbookReaderProps {
  pdfUrl: string;
  bookTitle: string;
  containerRef: React.RefObject<HTMLDivElement | null>;
  readerTheme?: ReaderTheme;
  initialPage?: number;
  allowVerifiedDriveUrl?: boolean;
  onPageChange?: (page: number, total: number) => void;
  onStatusChange?: (stage: ReaderStage, message: string, zoomPercent: number) => void;
}

const CACHE_RADIUS = 3;
const RELEASE_RADIUS = 5;
const READER_SOUND_KEY = 'mobileboi_reader_sound';

export function FlipbookReader({
  pdfUrl,
  bookTitle,
  containerRef,
  readerTheme = 'light',
  initialPage = 1,
  allowVerifiedDriveUrl = false,
  onPageChange,
  onStatusChange,
}: FlipbookReaderProps) {
  const hostRef = useRef<HTMLDivElement>(null);
  const flipRef = useRef<PageFlip | null>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);
  const pageElementsRef = useRef<Map<number, HTMLElement>>(new Map());
  const renderedPagesRef = useRef<Set<number>>(new Set());
  const renderTasksRef = useRef<Map<number, pdfjsLib.RenderTask>>(new Map());
  const hasInteractedRef = useRef(false);
  const lastSoundPageRef = useRef<number | null>(null);
  const initialPageRef = useRef(initialPage);
  const onPageChangeRef = useRef(onPageChange);

  const [stage, setStage] = useState<ReaderStage>('loading-pdf');
  const [errorMessage, setErrorMessage] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(0);
  const [zoom, setZoom] = useState(1);
  const [soundEnabled, setSoundEnabled] = useState<boolean>(() => {
    try {
      const saved = localStorage.getItem(READER_SOUND_KEY);
      if (saved === '0') return false;
      if (saved === '1') return true;
    } catch {
      // ignore storage errors
    }
    return true;
  });
  const soundEnabledRef = useRef(soundEnabled);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    soundEnabledRef.current = soundEnabled;
    try {
      localStorage.setItem(READER_SOUND_KEY, soundEnabled ? '1' : '0');
    } catch {
      // ignore
    }
  }, [soundEnabled]);

  useEffect(() => {
    initialPageRef.current = initialPage;
  }, [initialPage]);

  useEffect(() => {
    onPageChangeRef.current = onPageChange;
  }, [onPageChange]);

  useEffect(() => {
    if (!onStatusChange) return;
    if (stage === 'loading-pdf') {
      onStatusChange('loading-pdf', 'PDF প্রস্তুত করা হচ্ছে...', Math.round(zoom * 100));
    } else if (stage === 'ready') {
      onStatusChange('ready', 'বই পড়ার জন্য প্রস্তুত', Math.round(zoom * 100));
    } else {
      onStatusChange('error', 'PDF লোড ব্যর্থ হয়েছে', Math.round(zoom * 100));
    }
  }, [stage, zoom, onStatusChange]);

  const releasePageCanvas = useCallback((pageNum: number) => {
    const activeTask = renderTasksRef.current.get(pageNum);
    if (activeTask) {
      try {
        activeTask.cancel();
      } catch {
        // ignore cancel errors
      }
      renderTasksRef.current.delete(pageNum);
    }

    const wrapper = pageElementsRef.current.get(pageNum);
    if (!wrapper) return;
    const canvas = wrapper.querySelector('canvas');
    if (canvas) {
      // Explicitly reclaim GPU/RAM backing store on mobile browsers
      canvas.width = 0;
      canvas.height = 0;
      canvas.remove();
    }
    const placeholder = wrapper.querySelector('.page-loading-placeholder') as HTMLElement | null;
    if (placeholder) placeholder.style.display = 'flex';
    renderedPagesRef.current.delete(pageNum);
  }, []);

  const renderPageOnDemand = useCallback(async (pageNum: number) => {
    const pdfDoc = pdfDocRef.current;
    const wrapper = pageElementsRef.current.get(pageNum);
    if (!pdfDoc || !wrapper) return;
    if (pageNum < 1 || pageNum > pdfDoc.numPages) return;
    if (renderedPagesRef.current.has(pageNum) || renderTasksRef.current.has(pageNum)) {
      return;
    }

    try {
      const page = await pdfDoc.getPage(pageNum);
      const baseViewport = page.getViewport({ scale: 1 });
      const targetWidth = Math.max(wrapper.clientWidth || 420, 320);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const scale = (targetWidth / baseViewport.width) * dpr;
      const viewport = page.getViewport({ scale });

      const canvas = document.createElement('canvas');
      canvas.width = Math.ceil(viewport.width);
      canvas.height = Math.ceil(viewport.height);
      canvas.style.width = '100%';
      canvas.style.height = '100%';
      canvas.style.display = 'block';
      canvas.style.objectFit = 'contain';
      canvas.setAttribute('aria-label', `${bookTitle} - পৃষ্ঠা ${pageNum}`);

      const ctx = canvas.getContext('2d', { alpha: false });
      if (!ctx) return;
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      const renderTask = page.render({
        canvasContext: ctx,
        viewport,
        canvas,
      });
      renderTasksRef.current.set(pageNum, renderTask);

      await renderTask.promise;
      renderTasksRef.current.delete(pageNum);

      // Remove any stale canvas and mount rendered canvas
      const oldCanvas = wrapper.querySelector('canvas');
      if (oldCanvas) {
        oldCanvas.width = 0;
        oldCanvas.height = 0;
        oldCanvas.remove();
      }
      wrapper.appendChild(canvas);
      const placeholder = wrapper.querySelector('.page-loading-placeholder') as HTMLElement | null;
      if (placeholder) placeholder.style.display = 'none';
      renderedPagesRef.current.add(pageNum);
    } catch (err) {
      renderTasksRef.current.delete(pageNum);
      // RenderingCancelledException is expected when users flip quickly
      if (err && typeof err === 'object' && 'name' in err && err.name === 'RenderingCancelledException') {
        return;
      }
    }
  }, [bookTitle]);

  const managePageWindow = useCallback(
    (centerPage: number, numPages: number) => {
      const start = Math.max(1, centerPage - CACHE_RADIUS);
      const end = Math.min(numPages, centerPage + CACHE_RADIUS);
      for (let p = start; p <= end; p++) {
        void renderPageOnDemand(p);
      }

      // Release distant canvases to keep RAM light
      for (const cachedPage of Array.from(renderedPagesRef.current)) {
        if (Math.abs(cachedPage - centerPage) > RELEASE_RADIUS) {
          releasePageCanvas(cachedPage);
        }
      }
    },
    [renderPageOnDemand, releasePageCanvas]
  );

  // Fullscreen event listener
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Main PDF.js + StPageFlip lifecycle
  useEffect(() => {
    let disposed = false;
    const host = hostRef.current;
    if (!host) return;

    const cleanup = () => {
      for (const task of renderTasksRef.current.values()) {
        try {
          task.cancel();
        } catch {
          // ignore
        }
      }
      renderTasksRef.current.clear();

      for (const pageNum of Array.from(renderedPagesRef.current)) {
        releasePageCanvas(pageNum);
      }
      renderedPagesRef.current.clear();
      pageElementsRef.current.clear();

      if (flipRef.current) {
        try {
          flipRef.current.destroy();
        } catch {
          // ignore
        }
        flipRef.current = null;
      }

      if (loadingTaskRef.current) {
        void loadingTaskRef.current.destroy().catch(() => {});
        loadingTaskRef.current = null;
      }
      pdfDocRef.current = null;

      if (hostRef.current) {
        hostRef.current.innerHTML = '';
      }
    };

    const initReader = async () => {
      cleanup();
      setStage('loading-pdf');
      setErrorMessage('');
      setCurrentPage(1);
      setTotalPages(0);

      let loadTimer: number | null = null;
      try {
        if (!allowVerifiedDriveUrl && parseGoogleDrivePdfUrl(pdfUrl).isGoogleDrive) {
          throw new Error('GOOGLE_DRIVE_URL');
        }

        const loadingTask = pdfUrl.startsWith('data:application/pdf;base64,')
          ? pdfjsLib.getDocument({
              data: dataUrlToUint8Array(pdfUrl),
            })
          : pdfjsLib.getDocument({
              url: pdfUrl,
              rangeChunkSize: 65536,
              withCredentials: false,
            });
        loadingTaskRef.current = loadingTask;

        const timeoutPromise = new Promise<never>((_, reject) => {
          loadTimer = window.setTimeout(() => {
            void loadingTask.destroy().catch(() => {});
            reject(new Error('PDF_TIMEOUT'));
          }, 20_000);
        });

        const pdfDoc = await Promise.race([loadingTask.promise, timeoutPromise]);
        if (loadTimer !== null) {
          window.clearTimeout(loadTimer);
          loadTimer = null;
        }
        if (disposed) {
          void loadingTask.destroy().catch(() => {});
          return;
        }

        pdfDocRef.current = pdfDoc;
        const numPages = pdfDoc.numPages;
        setTotalPages(numPages);

        const firstPage = await pdfDoc.getPage(1);
        const vp = firstPage.getViewport({ scale: 1 });
        const pageRatio = vp.width / vp.height;

        const isMobile = window.innerWidth < 768;
        const maxSingleHeight = Math.max(
          360,
          Math.min(window.innerHeight - 250, isMobile ? 600 : 660)
        );
        const maxSingleWidth = isMobile
          ? Math.max(240, window.innerWidth - 36)
          : Math.max(280, Math.min((window.innerWidth - 96) / 2, 480));

        let pageWidth = maxSingleWidth;
        let pageHeight = Math.round(pageWidth / pageRatio);
        if (pageHeight > maxSingleHeight) {
          pageHeight = maxSingleHeight;
          pageWidth = Math.round(pageHeight * pageRatio);
        }

        // Prepare fresh mount element for StPageFlip
        host.innerHTML = '';
        const bookEl = document.createElement('div');
        bookEl.className = 'mobileboi-flipbook mx-auto';
        host.appendChild(bookEl);

        const pageNodes: HTMLElement[] = [];
        for (let p = 1; p <= numPages; p++) {
          const pageDiv = document.createElement('div');
          pageDiv.className = 'flipbook-page relative bg-white';
          pageDiv.dataset.density = p === 1 || p === numPages ? 'soft' : 'soft';

          const placeholder = document.createElement('div');
          placeholder.className =
            'page-loading-placeholder absolute inset-0 flex flex-col items-center justify-center bg-[#F7F8FA] text-[#64748B]';
          placeholder.innerHTML = '';
          const numSpan = document.createElement('span');
          numSpan.className = 'font-mono text-xs tabular-nums';
          numSpan.textContent = String(p);
          placeholder.appendChild(numSpan);
          pageDiv.appendChild(placeholder);

          bookEl.appendChild(pageDiv);
          pageNodes.push(pageDiv);
          pageElementsRef.current.set(p, pageDiv);
        }

        const pageFlip = new PageFlip(bookEl, {
          width: pageWidth,
          height: pageHeight,
          size: 'fixed',
          minWidth: 220,
          maxWidth: 640,
          minHeight: 300,
          maxHeight: 900,
          drawShadow: true,
          maxShadowOpacity: 0.28,
          flippingTime: 560,
          usePortrait: isMobile,
          showCover: true,
          mobileScrollSupport: false,
          swipeDistance: 24,
          clickEventForward: true,
          useMouseEvents: true,
          autoSize: true,
        });

        pageFlip.loadFromHTML(pageNodes);

        pageFlip.on('flip', (event) => {
          const nextIndex = typeof event.data === 'number' ? event.data : 0;
          const nextPage = nextIndex + 1;
          setCurrentPage(nextPage);
          onPageChangeRef.current?.(nextPage, numPages);
          if (
            hasInteractedRef.current &&
            soundEnabledRef.current &&
            lastSoundPageRef.current !== nextPage
          ) {
            lastSoundPageRef.current = nextPage;
            playPageFlipSound();
          }
          managePageWindow(nextPage, numPages);
        });

        flipRef.current = pageFlip;
        setStage('ready');

        // Resume last saved page if valid, otherwise start at page 1
        const startPage = Math.max(1, Math.min(numPages, initialPageRef.current || 1));
        if (startPage > 1) {
          try {
            pageFlip.turnToPage(startPage - 1);
          } catch {
            // fallback to page 1
          }
          setCurrentPage(startPage);
        }
        lastSoundPageRef.current = startPage;
        onPageChangeRef.current?.(startPage, numPages);
        managePageWindow(startPage, numPages);
      } catch (err) {
        if (loadTimer !== null) {
          window.clearTimeout(loadTimer);
          loadTimer = null;
        }
        if (disposed) return;
        const msg = err instanceof Error ? err.message : '';
        if (msg === 'GOOGLE_DRIVE_URL') {
          setStage('error');
          setErrorMessage(
            'Google Drive PDF সরাসরি Native Page Flip রিডারে লোড করা যায় না। অনুগ্রহ করে বিকল্প Google Drive প্রিভিউ অথবা ডাউনলোড ব্যবহার করুন।'
          );
          return;
        }
        console.error('PDF loading failed:', err);
        setStage('error');
        if (msg === 'PDF_TIMEOUT') {
          setErrorMessage(
            'PDF লোড হতে বেশি সময় নিচ্ছে। অনুগ্রহ করে ইন্টারনেট সংযোগ অথবা PDF লিংকটি পরীক্ষা করে আবার চেষ্টা করুন।'
          );
        } else {
          setErrorMessage(
            'PDF ফাইলটি লোড করা যায়নি। আপনার ইন্টারনেট সংযোগ অথবা লিংকের অনুমতি পরীক্ষা করে আবার চেষ্টা করুন।'
          );
        }
      }
    };

    void initReader();

    return () => {
      disposed = true;
      cleanup();
    };
  }, [pdfUrl, allowVerifiedDriveUrl, reloadNonce, managePageWindow, releasePageCanvas]);

  const markInteracted = () => {
    if (!hasInteractedRef.current) {
      hasInteractedRef.current = true;
      unlockFlipAudio();
    }
  };

  const handlePrev = useCallback(() => {
    markInteracted();
    flipRef.current?.flipPrev('bottom');
  }, []);

  const handleNext = useCallback(() => {
    markInteracted();
    flipRef.current?.flipNext('bottom');
  }, []);

  // Keyboard navigation
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (stage !== 'ready') return;
      if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
        return;
      }
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        handleNext();
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        handlePrev();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [stage, handleNext, handlePrev]);

  const handleZoomIn = () => {
    markInteracted();
    setZoom((prev) => Math.min(1.6, Number((prev + 0.15).toFixed(2))));
  };

  const handleZoomOut = () => {
    markInteracted();
    setZoom((prev) => Math.max(0.75, Number((prev - 0.15).toFixed(2))));
  };

  const handleToggleSound = () => {
    markInteracted();
    setSoundEnabled((prev) => !prev);
  };

  const handleToggleFullscreen = async () => {
    markInteracted();
    const el = containerRef.current;
    if (!el) return;
    try {
      if (!document.fullscreenElement) {
        await el.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      // Fullscreen may be restricted by iframe permissions
    }
  };

  const themeStyles =
    readerTheme === 'sepia'
      ? {
          viewport: 'bg-[#F3EAD7]',
          overlay: 'bg-[#F3EAD7]/92',
          spinnerTrack: 'border-[#D9CCB0] border-t-[#5C4421]',
          titleText: 'text-[#3B2E1E]',
          mutedText: 'text-[#6B563A]',
          bar: 'border-[#E0D4B8] bg-[#FAF4E6]',
          btn: 'border-[#D9CCB0] bg-[#FFFBF2] text-[#3B2E1E] hover:bg-[#EFE4CB]',
          counter: 'border-[#D9CCB0] bg-[#F3EAD7] text-[#3B2E1E]',
          primaryBtn: 'bg-[#5C4421] text-white hover:bg-[#49361A]',
          activeSound: 'border-[#5C4421]/30 bg-[#E6D6B8] text-[#49361A]',
          card: 'border-[#D9CCB0] bg-[#FFFBF2]',
        }
      : readerTheme === 'dark'
        ? {
            viewport: 'bg-[#0B1526]',
            overlay: 'bg-[#0B1526]/92',
            spinnerTrack: 'border-[#253B5E] border-t-[#C4A46B]',
            titleText: 'text-[#F1F5F9]',
            mutedText: 'text-[#94A3B8]',
            bar: 'border-[#1E3150] bg-[#0F213D]',
            btn: 'border-[#253B5E] bg-[#162C4E] text-[#F1F5F9] hover:bg-[#1E3A63]',
            counter: 'border-[#253B5E] bg-[#0B1526] text-[#F1F5F9]',
            primaryBtn: 'bg-[#C4A46B] text-[#0B192C] hover:bg-[#D4B882]',
            activeSound: 'border-[#C4A46B]/40 bg-[#C4A46B]/20 text-[#E5CA97]',
            card: 'border-[#253B5E] bg-[#0F213D]',
          }
        : {
            viewport: 'bg-[#EEF1F6]',
            overlay: 'bg-[#EEF1F6]/92',
            spinnerTrack: 'border-[#CBD5E1] border-t-[#102447]',
            titleText: 'text-[#0B192C]',
            mutedText: 'text-[#64748B]',
            bar: 'border-[#E2E8F0] bg-white',
            btn: 'border-[#E2E8F0] bg-white text-[#0B192C] hover:bg-[#F7F8FA]',
            counter: 'border-[#E2E8F0] bg-[#F7F8FA] text-[#0B192C]',
            primaryBtn: 'bg-[#102447] text-white hover:bg-[#17365D]',
            activeSound: 'border-[#102447]/25 bg-[#102447]/10 text-[#102447]',
            card: 'border-[#E2E8F0] bg-white',
          };

  return (
    <div className="flex h-full min-h-0 flex-1 flex-col">
      {/* Main Flipbook Viewport */}
      <div
        className={`relative flex min-h-0 flex-1 items-center justify-center overflow-auto px-3 py-4 transition-colors sm:px-6 sm:py-6 ${themeStyles.viewport}`}
        onPointerDown={markInteracted}
      >
        {stage === 'loading-pdf' && (
          <div
            className={`pointer-events-none absolute inset-0 z-20 flex flex-col items-center justify-center px-4 text-center ${themeStyles.overlay}`}
          >
            <div className={`h-9 w-9 animate-spin rounded-full border-[3px] ${themeStyles.spinnerTrack}`} />
            <p className={`mt-4 text-sm font-semibold ${themeStyles.titleText}`}>
              PDF প্রস্তুত করা হচ্ছে...
            </p>
            <p className={`mt-1 text-xs ${themeStyles.mutedText}`}>অনুগ্রহ করে একটু অপেক্ষা করুন</p>
          </div>
        )}

        {stage === 'error' && (
          <div className={`z-20 max-w-md rounded-2xl border p-8 text-center shadow-sm ${themeStyles.card}`}>
            <h2 className={`text-lg font-bold ${themeStyles.titleText}`}>PDF লোড করা যায়নি</h2>
            <p className={`mt-2 text-sm leading-relaxed ${themeStyles.mutedText}`}>{errorMessage}</p>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className={`mt-5 inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl px-5 py-2.5 text-sm font-semibold transition-colors ${themeStyles.primaryBtn}`}
            >
              <RotateCw className="h-4 w-4" />
              <span>আবার চেষ্টা করুন</span>
            </button>
          </div>
        )}

        <div
          className="origin-center transition-transform duration-150 ease-out"
          style={{
            transform: `scale(${zoom})`,
            opacity: stage === 'error' ? 0 : 1,
            filter:
              readerTheme === 'sepia'
                ? 'sepia(0.18) contrast(0.98)'
                : readerTheme === 'dark'
                  ? 'brightness(0.92) contrast(1.03)'
                  : undefined,
          }}
        >
          <div
            ref={hostRef}
            className="flex min-h-[360px] items-center justify-center select-none"
          />
        </div>
      </div>

      {/* Bottom Controls Bar */}
      <div className={`border-t px-3 py-3 transition-colors sm:px-6 ${themeStyles.bar}`}>
        <div className="mx-auto flex max-w-[1000px] flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
          {/* Primary Page Navigation */}
          <div className="flex items-center justify-between gap-2 sm:justify-start sm:gap-3">
            <button
              type="button"
              disabled={stage !== 'ready' || currentPage <= 1}
              onClick={handlePrev}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl border px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors disabled:opacity-45 ${themeStyles.btn}`}
            >
              <ChevronLeft className="h-4 w-4" />
              <span>আগের</span>
            </button>

            <div
              className={`inline-flex min-h-[44px] min-w-[96px] items-center justify-center rounded-xl border px-3 font-mono text-[13px] font-medium tabular-nums ${themeStyles.counter}`}
              aria-live="polite"
            >
              {totalPages > 0 ? `${currentPage} / ${totalPages}` : '- / -'}
            </div>

            <button
              type="button"
              disabled={stage !== 'ready' || (totalPages > 0 && currentPage >= totalPages)}
              onClick={handleNext}
              className={`inline-flex min-h-[44px] items-center justify-center gap-1 rounded-xl px-4 py-2 text-sm font-semibold whitespace-nowrap transition-colors disabled:opacity-45 ${themeStyles.primaryBtn}`}
            >
              <span>পরের</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          {/* Utility Controls */}
          <div className="flex items-center justify-between gap-2 sm:justify-end">
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 0.75}
              aria-label="জুম কমান"
              className={`inline-flex h-11 min-w-[44px] flex-1 items-center justify-center rounded-xl border transition-colors disabled:opacity-45 sm:flex-none sm:px-3 ${themeStyles.btn}`}
            >
              <ZoomOut className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 1.6}
              aria-label="জুম বাড়ান"
              className={`inline-flex h-11 min-w-[44px] flex-1 items-center justify-center rounded-xl border transition-colors disabled:opacity-45 sm:flex-none sm:px-3 ${themeStyles.btn}`}
            >
              <ZoomIn className="h-4 w-4" />
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={soundEnabled ? 'পৃষ্ঠা উল্টানোর শব্দ বন্ধ করুন' : 'পৃষ্ঠা উল্টানোর শব্দ চালু করুন'}
              aria-pressed={soundEnabled}
              className={`inline-flex h-11 min-w-[44px] flex-1 items-center justify-center rounded-xl border transition-colors sm:flex-none sm:px-3 ${
                soundEnabled ? themeStyles.activeSound : themeStyles.btn
              }`}
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            <button
              type="button"
              onClick={() => void handleToggleFullscreen()}
              aria-label={isFullscreen ? 'ফুলস্ক্রিন বন্ধ করুন' : 'ফুলস্ক্রিন চালু করুন'}
              className={`inline-flex h-11 min-w-[44px] flex-1 items-center justify-center rounded-xl border transition-colors sm:flex-none sm:px-3 ${themeStyles.btn}`}
            >
              {isFullscreen ? <Minimize2 className="h-4 w-4" /> : <Maximize2 className="h-4 w-4" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

import { RotateCw, ZoomIn, ZoomOut } from 'lucide-react';
import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { useCallback, useEffect, useRef, useState } from 'react';
import { toBengaliNumber } from '../../utils/format.ts';
import { parseGoogleDrivePdfUrl } from '../../utils/googleDrive.ts';
import { dataUrlToUint8Array } from '../../utils/mediaUpload.ts';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

type ReaderStage = 'loading-pdf' | 'ready' | 'error';

interface FlatPdfReaderProps {
  pdfUrl: string;
  bookTitle: string;
  initialPage?: number;
  allowVerifiedDriveUrl?: boolean;
  onPageChange?: (page: number, total: number) => void;
  onStatusChange?: (stage: ReaderStage, message: string, zoomPercent: number) => void;
}

interface PageMeta {
  pageNum: number;
  ratio: number; // height / width
}

export function FlatPdfReader({
  pdfUrl,
  bookTitle,
  initialPage = 1,
  allowVerifiedDriveUrl = false,
  onPageChange,
  onStatusChange,
}: FlatPdfReaderProps) {
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const pdfDocRef = useRef<pdfjsLib.PDFDocumentProxy | null>(null);
  const loadingTaskRef = useRef<pdfjsLib.PDFDocumentLoadingTask | null>(null);
  const pageRefs = useRef<Map<number, HTMLDivElement>>(new Map());
  const renderTasksRef = useRef<Map<number, pdfjsLib.RenderTask>>(new Map());
  const renderedPagesRef = useRef<Set<number>>(new Set());
  const onPageChangeRef = useRef(onPageChange);
  const initialScrolledRef = useRef(false);

  const [stage, setStage] = useState<ReaderStage>('loading-pdf');
  const [errorMessage, setErrorMessage] = useState('');
  const [pages, setPages] = useState<PageMeta[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [zoom, setZoom] = useState(1);
  const [containerWidth, setContainerWidth] = useState(
    typeof window !== 'undefined' ? window.innerWidth : 390
  );
  const [reloadNonce, setReloadNonce] = useState(0);

  useEffect(() => {
    onPageChangeRef.current = onPageChange;
  }, [onPageChange]);

  useEffect(() => {
    if (!onStatusChange) return;
    if (stage === 'loading-pdf') {
      onStatusChange('loading-pdf', 'PDF প্রস্তুত করা হচ্ছে...', Math.round(zoom * 100));
    } else if (stage === 'ready') {
      onStatusChange('ready', 'পড়ার জন্য প্রস্তুত', Math.round(zoom * 100));
    } else {
      onStatusChange('error', 'PDF লোড ব্যর্থ হয়েছে', Math.round(zoom * 100));
    }
  }, [stage, zoom, onStatusChange]);

  // Track responsive container width
  useEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const updateWidth = () => {
      if (el.clientWidth > 0) {
        setContainerWidth(el.clientWidth);
      }
    };
    updateWidth();
    const observer = new ResizeObserver(updateWidth);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const cancelAllRenders = useCallback(() => {
    for (const task of renderTasksRef.current.values()) {
      try {
        task.cancel();
      } catch {
        // ignore
      }
    }
    renderTasksRef.current.clear();
  }, []);

  const renderPage = useCallback(
    async (pageNum: number) => {
      const pdfDoc = pdfDocRef.current;
      const wrapper = pageRefs.current.get(pageNum);
      if (!pdfDoc || !wrapper) return;
      if (renderedPagesRef.current.has(pageNum) || renderTasksRef.current.has(pageNum)) return;

      try {
        const page = await pdfDoc.getPage(pageNum);
        const baseViewport = page.getViewport({ scale: 1 });
        const targetCssWidth = Math.max(240, wrapper.clientWidth || containerWidth);
        const dpr = Math.min(window.devicePixelRatio || 1, 2);
        const scale = (targetCssWidth / baseViewport.width) * dpr;
        const viewport = page.getViewport({ scale });

        const canvas = document.createElement('canvas');
        canvas.width = Math.ceil(viewport.width);
        canvas.height = Math.ceil(viewport.height);
        canvas.className = 'block h-full w-full bg-white';
        canvas.setAttribute('aria-label', `${bookTitle} - পৃষ্ঠা ${pageNum}`);

        const ctx = canvas.getContext('2d', { alpha: false });
        if (!ctx) return;
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, canvas.width, canvas.height);

        const task = page.render({ canvasContext: ctx, viewport, canvas });
        renderTasksRef.current.set(pageNum, task);
        await task.promise;
        renderTasksRef.current.delete(pageNum);

        const existing = wrapper.querySelector('canvas');
        if (existing) {
          existing.width = 0;
          existing.height = 0;
          existing.remove();
        }
        wrapper.appendChild(canvas);
        const placeholder = wrapper.querySelector('.flat-page-loader') as HTMLElement | null;
        if (placeholder) placeholder.style.display = 'none';
        renderedPagesRef.current.add(pageNum);
      } catch (err) {
        renderTasksRef.current.delete(pageNum);
        if (err && typeof err === 'object' && 'name' in err && err.name === 'RenderingCancelledException') {
          return;
        }
      }
    },
    [bookTitle, containerWidth]
  );

  // Load PDF document
  useEffect(() => {
    let disposed = false;
    initialScrolledRef.current = false;

    const cleanup = () => {
      cancelAllRenders();
      renderedPagesRef.current.clear();
      if (loadingTaskRef.current) {
        void loadingTaskRef.current.destroy().catch(() => {});
        loadingTaskRef.current = null;
      }
      pdfDocRef.current = null;
    };

    const load = async () => {
      cleanup();
      setStage('loading-pdf');
      setErrorMessage('');
      setPages([]);
      setCurrentPage(1);

      let loadTimer: number | null = null;
      try {
        if (!allowVerifiedDriveUrl && parseGoogleDrivePdfUrl(pdfUrl).isGoogleDrive) {
          throw new Error('GOOGLE_DRIVE_URL');
        }

        const loadingTask = pdfUrl.startsWith('data:application/pdf;base64,')
          ? pdfjsLib.getDocument({ data: dataUrlToUint8Array(pdfUrl) })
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
        const firstPage = await pdfDoc.getPage(1);
        const vp = firstPage.getViewport({ scale: 1 });
        const defaultRatio = vp.height / vp.width;

        const list: PageMeta[] = Array.from({ length: pdfDoc.numPages }, (_, idx) => ({
          pageNum: idx + 1,
          ratio: defaultRatio,
        }));

        if (disposed) return;
        setPages(list);
        setStage('ready');
      } catch (err) {
        if (loadTimer !== null) window.clearTimeout(loadTimer);
        if (disposed) return;
        setStage('error');
        const msg = err instanceof Error ? err.message : '';
        if (msg === 'GOOGLE_DRIVE_URL') {
          setErrorMessage(
            'Google Drive PDF সরাসরি Native রিডারে লোড করা যায় না। অনুগ্রহ করে বিকল্প Google Drive প্রিভিউ অথবা ডাউনলোড ব্যবহার করুন।'
          );
        } else if (msg === 'PDF_TIMEOUT') {
          setErrorMessage(
            'PDF লোড হতে বেশি সময় নিচ্ছে। ইন্টারনেট সংযোগ বা লিংক যাচাই করে আবার চেষ্টা করুন।'
          );
        } else {
          setErrorMessage(
            'PDF ফাইলটি লোড করা যায়নি। আপনার ইন্টারনেট সংযোগ বা লিংকের অনুমতি পরীক্ষা করুন।'
          );
        }
      }
    };

    void load();
    return () => {
      disposed = true;
      cleanup();
    };
  }, [pdfUrl, allowVerifiedDriveUrl, reloadNonce, cancelAllRenders]);

  // Clear canvases on zoom/width change so pages re-render crisply
  useEffect(() => {
    if (stage !== 'ready') return;
    cancelAllRenders();
    renderedPagesRef.current.clear();
    for (const wrapper of pageRefs.current.values()) {
      const existing = wrapper.querySelector('canvas');
      if (existing) {
        existing.width = 0;
        existing.height = 0;
        existing.remove();
      }
      const placeholder = wrapper.querySelector('.flat-page-loader') as HTMLElement | null;
      if (placeholder) placeholder.style.display = 'flex';
    }
  }, [zoom, stage, cancelAllRenders]);

  // Lazy page rendering & current page tracking with IntersectionObserver
  useEffect(() => {
    const root = scrollContainerRef.current;
    if (stage !== 'ready' || !root || pages.length === 0) return;

    const renderObserver = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const pageNum = Number((entry.target as HTMLElement).dataset.pageNum);
          if (Number.isFinite(pageNum)) {
            void renderPage(pageNum);
          }
        }
      },
      { root, rootMargin: '650px 0px', threshold: 0.01 }
    );

    const trackObserver = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((e) => e.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);
        if (visible.length === 0) return;
        const pageNum = Number((visible[0].target as HTMLElement).dataset.pageNum);
        if (Number.isFinite(pageNum)) {
          setCurrentPage(pageNum);
          onPageChangeRef.current?.(pageNum, pages.length);
        }
      },
      { root, threshold: [0.25, 0.5, 0.75] }
    );

    for (const page of pages) {
      const el = pageRefs.current.get(page.pageNum);
      if (el) {
        renderObserver.observe(el);
        trackObserver.observe(el);
      }
    }

    // Jump to last read page once on initial load
    if (!initialScrolledRef.current && initialPage > 1 && initialPage <= pages.length) {
      initialScrolledRef.current = true;
      const target = pageRefs.current.get(initialPage);
      target?.scrollIntoView({ behavior: 'auto', block: 'start' });
    } else if (!initialScrolledRef.current) {
      initialScrolledRef.current = true;
      onPageChangeRef.current?.(1, pages.length);
    }

    return () => {
      renderObserver.disconnect();
      trackObserver.disconnect();
    };
  }, [stage, pages, zoom, initialPage, renderPage]);

  const basePageWidth = Math.max(240, Math.min(containerWidth - (containerWidth < 640 ? 0 : 32), 920));
  const renderedPageWidth = Math.round(basePageWidth * zoom);

  return (
    <div className="relative flex h-full min-h-0 w-full flex-1 flex-col bg-[#EEF1F6] dark:bg-[#0B1526]">
      {stage === 'loading-pdf' && (
        <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-[#EEF1F6] px-4 text-center dark:bg-[#0B1526]">
          <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
          <p className="mt-3 text-sm font-medium text-[#0B192C] dark:text-[#F1F5F9]">
            PDF প্রস্তুত করা হচ্ছে...
          </p>
        </div>
      )}

      {stage === 'error' ? (
        <div className="flex flex-1 items-center justify-center p-4">
          <div className="w-full max-w-md rounded-xl border border-[#E2E8F0] bg-white p-6 text-center dark:border-[#253B5E] dark:bg-[#0F213D]">
            <h2 className="text-base font-semibold text-[#0B192C] dark:text-white">
              PDF লোড করা যায়নি
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
              {errorMessage}
            </p>
            <button
              type="button"
              onClick={() => setReloadNonce((n) => n + 1)}
              className="mt-4 inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 text-sm font-semibold text-white hover:bg-[#17365D]"
            >
              <RotateCw className="h-4 w-4" />
              <span>আবার চেষ্টা করুন</span>
            </button>
          </div>
        </div>
      ) : (
        <div
          ref={scrollContainerRef}
          className="min-h-0 flex-1 overflow-auto overscroll-contain [-webkit-overflow-scrolling:touch]"
        >
          <div
            className="mx-auto flex flex-col items-center gap-2 py-1 sm:gap-3 sm:py-3"
            style={{ width: zoom > 1 ? `${renderedPageWidth}px` : '100%' }}
          >
            {pages.map((page) => (
              <div
                key={page.pageNum}
                data-page-num={page.pageNum}
                ref={(node) => {
                  if (node) pageRefs.current.set(page.pageNum, node);
                  else pageRefs.current.delete(page.pageNum);
                }}
                className="relative bg-white shadow-[0_1px_4px_rgba(16,36,71,0.1)]"
                style={{
                  width: `${renderedPageWidth}px`,
                  maxWidth: zoom <= 1 ? '100%' : undefined,
                  aspectRatio: `1 / ${page.ratio}`,
                }}
              >
                <div className="flat-page-loader absolute inset-0 flex items-center justify-center bg-white text-xs font-medium text-[#94A3B8] tabular-nums">
                  পৃষ্ঠা {toBengaliNumber(page.pageNum)}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Slim Bottom Status & Zoom Bar (no extra bulk) */}
      {stage === 'ready' && pages.length > 0 && (
        <div className="flex h-10 shrink-0 items-center justify-between border-t border-[#E2E8F0] bg-white px-3 text-xs text-[#334155] sm:px-5 dark:border-[#24395A] dark:bg-[#0F213D] dark:text-[#CBD5E1]">
          <span className="font-mono font-medium tabular-nums">
            {toBengaliNumber(currentPage)} / {toBengaliNumber(pages.length)}
          </span>
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.75, Number((z - 0.15).toFixed(2))))}
              disabled={zoom <= 0.75}
              aria-label="জুম কমান"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-[#F1F5F9] disabled:opacity-40 dark:hover:bg-white/10"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="min-w-[38px] text-center font-mono tabular-nums">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(2, Number((z + 0.15).toFixed(2))))}
              disabled={zoom >= 2}
              aria-label="জুম বাড়ান"
              className="inline-flex h-7 w-7 items-center justify-center rounded-md hover:bg-[#F1F5F9] disabled:opacity-40 dark:hover:bg-white/10"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

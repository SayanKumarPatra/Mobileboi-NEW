import { ArrowLeft, Bookmark, BookOpen, Download, FileText, Share2 } from 'lucide-react';
import { useEffect, useLayoutEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import { Book3DShowcase } from '../components/books/Book3DShowcase.tsx';
import { BookCard } from '../components/books/BookCard.tsx';
import { DownloadAuthModal, type DownloadGateMode } from '../components/books/DownloadAuthModal.tsx';
import { AdSlot } from '../components/common/AdSlot.tsx';
import { AuthorAvatar } from '../components/common/AuthorAvatar.tsx';
import { StarBorder } from '../components/common/StarBorder.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { isInsideMobileBoiApp, usePWAInstall } from '../hooks/usePWAInstall.ts';
import { recordBookView } from '../services/analytics.ts';
import {
  fetchPublicAds,
  fetchPublicBookDetail,
  getCachedAds,
  getCachedBookBySlug,
  getCachedRelatedBooks,
  trackBookDownloadCount,
} from '../services/api.ts';
import type { AdSlotConfig, Book } from '../types/index.ts';
import { requestAuthorizedDownloadUrl } from '../utils/appDownload.ts';
import { formatNumberByLang } from '../utils/format.ts';
import { getPdfDownloadUrl, parseGoogleDrivePdfUrl } from '../utils/googleDrive.ts';
import { triggerPdfDownload } from '../utils/mediaUpload.ts';

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BookDetails() {
  const { slug } = useParams<{ slug: string }>();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, savedSlugs, toggleSaved, recordDownload, showToast, language } = useAppState();
  const { isInsideApp } = usePWAInstall();
  const isEn = language === 'en';

  const initialBook = slug ? getCachedBookBySlug(slug) : null;
  const [book, setBook] = useState<Book | null>(initialBook);
  const [related, setRelated] = useState<Book[]>(() =>
    initialBook ? getCachedRelatedBooks(initialBook.slug, initialBook.author) : []
  );
  const [ads, setAds] = useState<AdSlotConfig | null>(() => getCachedAds());
  const [loading, setLoading] = useState<boolean>(() => !initialBook);
  const [error, setError] = useState('');
  const [downloadGate, setDownloadGate] = useState<'closed' | DownloadGateMode>('closed');
  const [isDark, setIsDark] = useState(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false
  );

  useEffect(() => {
    const root = document.documentElement;
    const sync = () => setIsDark(root.classList.contains('dark'));
    sync();
    const observer = new MutationObserver(sync);
    observer.observe(root, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  // Always start Book Details at the very top (scrollY = 0) before paint on every click/open
  useLayoutEffect(() => {
    const resetToTop = () => {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      document.documentElement.scrollTop = 0;
      document.body.scrollTop = 0;
    };
    resetToTop();
    const raf = window.requestAnimationFrame(resetToTop);
    return () => window.cancelAnimationFrame(raf);
  }, [slug, location.key]);

  useEffect(() => {
    if (!slug) return;
    let active = true;
    const cached = getCachedBookBySlug(slug);
    if (cached) {
      setBook(cached);
      setRelated(getCachedRelatedBooks(cached.slug, cached.author));
      setLoading(false);
      document.title = `${cached.title} — MOBILE BOI`;
    } else {
      setLoading(true);
    }
    setError('');
    Promise.all([
      fetchPublicBookDetail(slug),
      fetchPublicAds().catch(() => null),
    ])
      .then(([detail, nextAds]) => {
        if (!active) return;
        setBook(detail.book);
        setRelated(detail.related);
        if (nextAds) setAds(nextAds);
        document.title = `${detail.book.title} — MOBILE BOI`;
        void recordBookView(detail.book.slug);
      })
      .catch((err) => {
        if (active && !cached) {
          setError(
            err instanceof Error
              ? err.message
              : isEn
                ? 'Could not find book details.'
                : 'বইয়ের তথ্য পাওয়া যায়নি।'
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      document.title = isEn
        ? 'MOBILE BOI — World of Knowledge in Your Hands'
        : 'MOBILE BOI — জ্ঞানের জগৎ, এখন আপনার হাতে';
    };
  }, [slug, isEn]);

  const handleShare = async () => {
    if (!book) return;
    const url = window.location.href;
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: book.title,
          text: `${book.title} — ${book.author}`,
          url,
        });
        return;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        // Native share failed for another reason; fall through to clipboard copy
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast(isEn ? 'Book link copied' : 'বইয়ের লিংক কপি করা হয়েছে');
    } catch {
      showToast(isEn ? 'Could not copy link' : 'লিংক কপি করা যায়নি');
    }
  };

  const handleBlockedDownloadClick = () => {
    if (!isInsideMobileBoiApp()) {
      setDownloadGate('install');
      return;
    }
    setDownloadGate('auth');
  };

  const handleDownload = async (event: React.MouseEvent<HTMLAnchorElement>) => {
    if (!book) return;
    if (!isInsideMobileBoiApp()) {
      event.preventDefault();
      setDownloadGate('install');
      return;
    }
    if (!user) {
      event.preventDefault();
      setDownloadGate('auth');
      return;
    }

    const isBackendPdfEndpoint =
      !book.pdfUrl.startsWith('data:') &&
      /^\/api\/books\/[^/?#]+\/(file|drive-pdf)(?:$|[?#])/.test(downloadHref);

    if (isBackendPdfEndpoint) {
      event.preventDefault();
      const result = await requestAuthorizedDownloadUrl(book.slug);
      if (!result.ok) {
        if (result.reason === 'app_required') {
          setDownloadGate('install');
        } else if (result.reason === 'auth_required') {
          setDownloadGate('auth');
        } else {
          showToast(
            isEn
              ? 'Unable to start download. Please try again.'
              : 'ডাউনলোড শুরু করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
          );
        }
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
      const link = document.createElement('a');
      link.href = result.url;
      link.download = `${book.slug}.pdf`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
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

  if (loading) {
    return (
      <div className="mx-auto max-w-[1040px] overflow-x-clip px-4 pt-2 pb-3 sm:px-6 sm:pt-3 sm:pb-5" aria-busy="true">
        <div className="mb-skeleton h-5 w-16 rounded" />
        <div className="mt-2 flex flex-col gap-3 lg:flex-row lg:items-center lg:gap-8">
          <div className="mb-skeleton mx-auto aspect-[2/3] w-48 rounded-[14px] lg:mx-0" />
          <div className="flex-1 space-y-2">
            <div className="mb-skeleton h-7 w-3/4 rounded-[10px]" />
            <div className="mb-skeleton h-4 w-1/3 rounded" />
            <div className="mt-2 flex gap-2">
              <div className="mb-skeleton h-11 w-32 rounded-[12px]" />
              <div className="mb-skeleton h-11 w-32 rounded-[12px]" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="mx-auto max-w-md px-4 py-16 text-center">
        <h1 className="text-xl font-semibold text-[#0B192C] dark:text-white">
          {isEn ? 'Book not found' : 'বইটি পাওয়া যায়নি'}
        </h1>
        {error && (
          <p className="mt-2 text-sm leading-[1.6] text-[#64748B] dark:text-[#94A3B8]">{error}</p>
        )}
        <Link
          to="/explore"
          className="mt-5 inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#102447] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#17365D]"
        >
          {isEn ? 'View All Books' : 'সব বই দেখুন'}
        </Link>
      </div>
    );
  }

  const sizeLabel = formatFileSize(book.fileSizeBytes);
  const downloadHref = book.pdfUrl.startsWith('data:') ? '#' : getPdfDownloadUrl(book.pdfUrl);
  const driveInfo = parseGoogleDrivePdfUrl(book.pdfUrl);
  const isExternalDownload = downloadHref.startsWith('http');

  const hasDescription = Boolean(book.description?.trim());
  const hasAuthorBio = Boolean(book.authorBio?.trim());
  const hasChapters = Boolean(book.chapters && book.chapters.length > 0);
  const hasCopyright = Boolean(book.copyrightNote?.trim());

  const metadataItems: Array<{ label: string; value: string; mono?: boolean }> = [];
  if (book.pageCount && book.pageCount > 0) {
    metadataItems.push({
      label: isEn ? 'Pages' : 'পৃষ্ঠা',
      value: formatNumberByLang(book.pageCount, language),
    });
  }
  metadataItems.push({ label: isEn ? 'Format' : 'ফরম্যাট', value: book.fileFormat || 'PDF' });
  if (sizeLabel) {
    metadataItems.push({ label: isEn ? 'Size' : 'আকার', value: sizeLabel, mono: true });
  }

  return (
    <div className="mx-auto max-w-[1040px] overflow-x-clip px-4 pt-1 pb-3 sm:px-6 sm:pt-2.5 sm:pb-5">
      {/* Subtle Back Navigation directly on page background (44px touch target) */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex min-h-[44px] items-center gap-1.5 pr-2 text-[13.5px] font-medium text-[#475569] transition-colors hover:text-[#102447] dark:text-[#94A3B8] dark:hover:text-white"
      >
        <ArrowLeft className="h-4 w-4 shrink-0" />
        <span>{isEn ? 'Back' : 'পিছনে'}</span>
      </button>

      {/* Main Split directly on natural page background (zero card/box/blue backdrop) */}
      <section className="grid grid-cols-1 gap-1.5 sm:mt-1 sm:gap-3 lg:grid-cols-12 lg:items-center lg:gap-8">
        {/* 3D Hardcover Book Showcase with Elliptical Pedestal preserved intact at original size */}
        <div className="flex items-center justify-center overflow-x-clip lg:col-span-5">
          <div className="w-full max-w-[290px] sm:hidden">
            <Book3DShowcase
              coverUrl={book.coverUrl}
              title={book.title}
              author={book.author}
              size="sm"
              showStudioBackdrop={false}
            />
          </div>
          <div className="hidden w-full max-w-[330px] sm:block lg:hidden">
            <Book3DShowcase
              coverUrl={book.coverUrl}
              title={book.title}
              author={book.author}
              size="md"
              showStudioBackdrop={false}
            />
          </div>
          <div className="hidden w-full max-w-[380px] lg:block">
            <Book3DShowcase
              coverUrl={book.coverUrl}
              title={book.title}
              author={book.author}
              size="lg"
              showStudioBackdrop={false}
            />
          </div>
        </div>

        {/* Book Info & Compact Action Buttons directly on page background */}
        <div className="-mt-2 min-w-0 sm:mt-0 lg:col-span-7">
          <h1 className="text-[20px] font-semibold leading-[1.22] text-[#0B192C] sm:text-[26px] lg:text-[30px] dark:text-white">
            {book.title}
          </h1>

          <p className="mt-0.5 inline-flex max-w-full items-center gap-1.5 text-[14px] leading-[1.25] text-[#475569] sm:text-[15px] dark:text-[#94A3B8]">
            <AuthorAvatar
              name={book.author}
              imageUrl={book.authorImage}
              sizeClass="h-[20px] w-[20px]"
              pxSize={20}
              decorative
            />
            <span className="min-w-0">{book.author}</span>
          </p>

          {/* Compact Unboxed Metadata Row */}
          <dl className="mt-1 flex flex-wrap items-center gap-x-4 gap-y-0.5 border-y border-[#E2E8F0] py-1.5 text-[12.5px] leading-[1.3] tabular-nums sm:mt-2 sm:gap-x-5 sm:py-2 sm:text-[13px] dark:border-[#24395A]">
            {metadataItems.map((item) => (
              <div key={item.label} className="inline-flex items-baseline gap-1 whitespace-nowrap">
                <dt className="text-[#64748B] dark:text-[#94A3B8]">{item.label}:</dt>
                <dd
                  className={`font-semibold text-[#0B192C] dark:text-white ${
                    item.mono ? 'font-mono text-[12px]' : ''
                  }`}
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>

          {/* Action Buttons: single non-wrapping row on mobile (6px gap, 44px touch target); original layout preserved on desktop */}
          <div className="mt-1.5 flex flex-nowrap items-center gap-1.5 sm:mt-2.5 sm:flex-wrap sm:gap-2">
            <StarBorder
              as={Link}
              to={`/read/${encodeURIComponent(book.slug)}`}
              duration={2}
              direction="counterclockwise"
              stars={6}
              trailLength={0.75}
              thickness={1.5}
              glow={0.2}
              hover="reveal"
              rainbow
              sparkle={false}
              clickPulse
              theme="dark"
              className="inline-flex h-[44px] min-w-0 flex-1 items-center justify-center gap-1 rounded-[11px] bg-[#112440] px-1.5 text-[11px] font-semibold whitespace-nowrap text-white shadow-[0_2px_8px_rgba(17,36,64,0.16)] transition-all duration-150 hover:bg-[#233C5E] active:scale-[0.98] min-[360px]:px-2 min-[360px]:text-[11.5px] min-[390px]:gap-1.5 min-[390px]:px-2.5 min-[390px]:text-[12.5px] sm:h-[46px] sm:min-w-[126px] sm:flex-none sm:gap-1.5 sm:rounded-[12px] sm:px-4 sm:text-[14px]"
            >
              <BookOpen
                className="h-[14px] w-[14px] shrink-0 min-[390px]:h-[15px] min-[390px]:w-[15px] sm:h-[17px] sm:w-[17px]"
                strokeWidth={1.9}
              />
              <span className="truncate">{isEn ? 'Start Reading' : 'পড়া শুরু করুন'}</span>
            </StarBorder>

            {isInsideApp && user ? (
              <StarBorder
                as="a"
                href={downloadHref}
                target={isExternalDownload ? '_blank' : undefined}
                rel={isExternalDownload ? 'noopener noreferrer' : undefined}
                download={driveInfo.isGoogleDrive ? undefined : `${book.slug}.pdf`}
                onClick={handleDownload}
                duration={2}
                direction="counterclockwise"
                stars={6}
                trailLength={0.75}
                thickness={1.5}
                glow={0.2}
                hover="reveal"
                rainbow
                sparkle={false}
                clickPulse
                theme={isDark ? 'dark' : 'light'}
                className="inline-flex h-[44px] min-w-0 flex-1 items-center justify-center gap-1 rounded-[11px] border border-[#CBD5E1] bg-white px-1.5 text-[11px] font-semibold whitespace-nowrap text-[#101828] transition-all duration-150 hover:bg-[#F5F7FA] active:scale-[0.98] min-[360px]:px-2 min-[360px]:text-[11.5px] min-[390px]:gap-1.5 min-[390px]:px-2.5 min-[390px]:text-[12.5px] sm:h-[46px] sm:min-w-[126px] sm:flex-none sm:gap-1.5 sm:rounded-[12px] sm:px-4 sm:text-[14px] dark:border-[#334E73] dark:bg-transparent dark:text-[#F1F5F9] dark:hover:bg-white/5"
              >
                <Download
                  className="h-[14px] w-[14px] shrink-0 min-[390px]:h-[15px] min-[390px]:w-[15px] sm:h-[17px] sm:w-[17px]"
                  strokeWidth={1.9}
                />
                <span className="truncate">{isEn ? 'Download' : 'ডাউনলোড করুন'}</span>
              </StarBorder>
            ) : (
              <StarBorder
                as="button"
                type="button"
                onClick={handleBlockedDownloadClick}
                aria-label={
                  !isInsideApp
                    ? isEn
                      ? 'Install MobileBoi app to download'
                      : 'ডাউনলোড করতে MobileBoi অ্যাপ ইনস্টল করুন'
                    : isEn
                      ? 'Login or register to download'
                      : 'ডাউনলোড করতে লগইন বা রেজিস্ট্রেশন করুন'
                }
                duration={2}
                direction="counterclockwise"
                stars={6}
                trailLength={0.75}
                thickness={1.5}
                glow={0.2}
                hover="reveal"
                rainbow
                sparkle={false}
                clickPulse
                theme={isDark ? 'dark' : 'light'}
                className="inline-flex h-[44px] min-w-0 flex-1 cursor-pointer items-center justify-center gap-1 rounded-[11px] border border-[#CBD5E1] bg-white px-1.5 text-[11px] font-semibold whitespace-nowrap text-[#101828] transition-all duration-150 hover:bg-[#F5F7FA] active:scale-[0.98] min-[360px]:px-2 min-[360px]:text-[11.5px] min-[390px]:gap-1.5 min-[390px]:px-2.5 min-[390px]:text-[12.5px] sm:h-[46px] sm:min-w-[126px] sm:flex-none sm:gap-1.5 sm:rounded-[12px] sm:px-4 sm:text-[14px] dark:border-[#334E73] dark:bg-transparent dark:text-[#F1F5F9] dark:hover:bg-white/5"
              >
                <Download
                  className="h-[14px] w-[14px] shrink-0 min-[390px]:h-[15px] min-[390px]:w-[15px] sm:h-[17px] sm:w-[17px]"
                  strokeWidth={1.9}
                />
                <span className="truncate">{isEn ? 'Download' : 'ডাউনলোড করুন'}</span>
              </StarBorder>
            )}

            <button
              type="button"
              onClick={() => toggleSaved(book.slug)}
              aria-pressed={savedSlugs.includes(book.slug)}
              aria-label={
                isEn
                  ? savedSlugs.includes(book.slug)
                    ? 'Remove from saved'
                    : 'Add to saved'
                  : savedSlugs.includes(book.slug)
                    ? 'সংরক্ষিত থেকে সরান'
                    : 'সংরক্ষিত তালিকায় যোগ করুন'
              }
              title={
                isEn
                  ? savedSlugs.includes(book.slug)
                    ? 'Remove from saved'
                    : 'Save book'
                  : savedSlugs.includes(book.slug)
                    ? 'সংরক্ষিত থেকে সরান'
                    : 'সংরক্ষিত করুন'
              }
              className={`inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[11px] border transition-all duration-150 active:scale-[0.98] sm:h-[46px] sm:w-[46px] sm:rounded-[12px] ${
                savedSlugs.includes(book.slug)
                  ? 'border-[#112440] bg-[#112440] text-[#F4C542] dark:border-[#F4C542] dark:bg-[#F4C542] dark:text-[#0B192C]'
                  : 'border-[#CBD5E1] bg-white text-[#101828] hover:bg-[#F5F7FA] dark:border-[#334E73] dark:bg-transparent dark:text-[#F1F5F9] dark:hover:bg-white/5'
              }`}
            >
              <Bookmark
                className="h-[17px] w-[17px]"
                strokeWidth={1.9}
                fill={savedSlugs.includes(book.slug) ? 'currentColor' : 'none'}
              />
            </button>

            <button
              type="button"
              onClick={() => void handleShare()}
              aria-label={isEn ? 'Share this book' : 'বইটি শেয়ার করুন'}
              title={isEn ? 'Share' : 'শেয়ার করুন'}
              className="inline-flex h-[44px] w-[44px] shrink-0 items-center justify-center rounded-[11px] border border-[#CBD5E1] bg-white text-[#101828] transition-all duration-150 hover:bg-[#F5F7FA] active:scale-[0.98] sm:h-[46px] sm:w-[46px] sm:rounded-[12px] dark:border-[#334E73] dark:bg-transparent dark:text-[#F1F5F9] dark:hover:bg-white/5"
            >
              <Share2 className="h-[17px] w-[17px]" strokeWidth={1.9} />
            </button>
          </div>
        </div>
      </section>

      {/* Editorial Information Sections directly on page background (only when data exists) */}
      {(hasDescription || hasAuthorBio || hasChapters || hasCopyright) && (
        <div className="mt-2 space-y-2 border-t border-[#E2E8F0] pt-2 sm:mt-3.5 sm:space-y-3 sm:pt-3 dark:border-[#24395A]">
          {hasDescription && (
            <section aria-labelledby="book-desc-heading" className="max-w-3xl">
              <h2
                id="book-desc-heading"
                className="text-[15.5px] font-semibold leading-[1.25] text-[#0B192C] sm:text-[17px] dark:text-white"
              >
                {isEn ? 'About This Book' : 'বই সম্পর্কে'}
              </h2>
              <p className="mt-0.5 whitespace-pre-line text-[14px] leading-[1.5] text-[#334155] sm:text-[14.5px] sm:leading-[1.58] dark:text-[#CBD5E1]">
                {book.description.trim()}
              </p>
            </section>
          )}

          {hasAuthorBio && (
            <section aria-labelledby="book-author-heading" className="max-w-3xl">
              <h2
                id="book-author-heading"
                className="text-[15.5px] font-semibold leading-[1.25] text-[#0B192C] sm:text-[17px] dark:text-white"
              >
                {isEn ? 'About the Author' : 'লেখক পরিচিতি'}
              </h2>
              <p className="whitespace-pre-line text-[14px] leading-[1.48] text-[#334155] sm:text-[14.5px] sm:leading-[1.55] dark:text-[#CBD5E1]">
                {book.authorBio?.trim()}
              </p>
            </section>
          )}

          {hasChapters && (
            <section aria-labelledby="book-toc-heading" className="max-w-3xl">
              <h2
                id="book-toc-heading"
                className="text-[15.5px] font-semibold leading-[1.25] text-[#0B192C] sm:text-[17px] dark:text-white"
              >
                {isEn ? 'Table of Contents' : 'সূচিপত্র'}
              </h2>
              <ul className="mt-1 divide-y divide-[#E2E8F0] text-[13.5px] sm:text-[14px] dark:divide-[#24395A]">
                {book.chapters?.map((ch, idx) => (
                  <li
                    key={`${ch.title}-${idx}`}
                    className="flex items-start justify-between gap-3 py-1.5 text-[#334155] dark:text-[#CBD5E1]"
                  >
                    <span className="min-w-0 leading-[1.4]">{ch.title}</span>
                    <span className="shrink-0 whitespace-nowrap font-mono text-[12px] text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                      {isEn ? 'Page' : 'পৃষ্ঠা'} {formatNumberByLang(ch.page, language)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {hasCopyright && (
            <section aria-labelledby="book-copyright-heading" className="max-w-3xl">
              <h2
                id="book-copyright-heading"
                className="inline-flex items-center gap-1.5 text-[15px] font-semibold leading-[1.2] text-[#0B192C] sm:text-[16px] dark:text-white"
              >
                <FileText className="h-[15px] w-[15px] shrink-0 text-[#64748B] dark:text-[#94A3B8]" />
                <span>{isEn ? 'Copyright Info' : 'কপিরাইট তথ্য'}</span>
              </h2>
              <p className="text-[13px] leading-[1.45] text-[#475569] sm:text-[13.5px] dark:text-[#94A3B8]">
                {book.copyrightNote?.trim()}
              </p>
            </section>
          )}
        </div>
      )}

      {/* Related Books */}
      {related.length > 0 && (
        <section className="mt-4 border-t border-[#E2E8F0] pt-3.5 sm:mt-6 sm:pt-4 dark:border-[#24395A]">
          <h2 className="mb-section-title mb-2.5">
            {isEn ? 'Related Books' : 'সম্পর্কিত বই'}
          </h2>
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 sm:gap-3 lg:grid-cols-4">
            {related.map((item) => (
              <BookCard key={item.id} book={item} />
            ))}
          </div>
        </section>
      )}

      {/* Optional Ad Slot at bottom of Book Details (zero empty margin when disabled) */}
      <AdSlot ads={ads} placement="bookDetailsBottom" className="mt-3.5 sm:mt-4" />

      <DownloadAuthModal
        open={downloadGate !== 'closed'}
        mode={downloadGate === 'auth' ? 'auth' : 'install'}
        bookTitle={book.title}
        onClose={() => setDownloadGate('closed')}
      />
    </div>
  );
}

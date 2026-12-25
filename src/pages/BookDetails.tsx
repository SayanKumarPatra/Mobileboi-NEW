import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  Download,
  Heart,
  Share2,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { Book3DShowcase } from '../components/books/Book3DShowcase.tsx';
import { BookCard } from '../components/books/BookCard.tsx';
import { AdSlot } from '../components/common/AdSlot.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { fetchHomeData, fetchPublicBookDetail, trackBookDownloadCount } from '../services/api.ts';
import type { AdSlotConfig, Book } from '../types/index.ts';
import { toBengaliNumber } from '../utils/format.ts';
import { triggerPdfDownload } from '../utils/mediaUpload.ts';

function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return 'অজানা';
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function BookDetails() {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const {
    savedSlugs,
    toggleSaved,
    recordDownload,
    showToast,
  } = useAppState();

  const [book, setBook] = useState<Book | null>(null);
  const [related, setRelated] = useState<Book[]>([]);
  const [ads, setAds] = useState<AdSlotConfig | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [openSection, setOpenSection] = useState<'desc' | 'author' | 'toc' | null>('desc');

  useEffect(() => {
    if (!slug) return;
    let active = true;
    setLoading(true);
    setError('');
    Promise.all([
      fetchPublicBookDetail(slug),
      fetchHomeData().catch(() => null),
    ])
      .then(([detail, home]) => {
        if (!active) return;
        setBook(detail.book);
        setRelated(detail.related);
        if (home) setAds(home.ads);
        document.title = `${detail.book.title} — MOBILE BOI`;
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'বইয়ের তথ্য পাওয়া যায়নি।');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
      document.title = 'MOBILE BOI — জ্ঞানের জগৎ, এখন আপনার হাতে';
    };
  }, [slug]);

  const handleShare = async () => {
    if (!book) return;
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({ title: book.title, text: `${book.title} — ${book.author}`, url });
        return;
      } catch {
        // user cancelled
      }
    }
    try {
      await navigator.clipboard.writeText(url);
      showToast('বইয়ের লিংক কপি করা হয়েছে');
    } catch {
      showToast('লিংক কপি করা যায়নি');
    }
  };

  const handleDownload = (event: React.MouseEvent<HTMLAnchorElement>) => {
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

  if (loading) {
    return (
      <div className="mx-auto max-w-[1160px] px-4 py-12 sm:px-6">
        <div className="h-80 animate-pulse rounded-3xl bg-[#E2E8F0] dark:bg-[#13223A]" />
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="mx-auto max-w-lg px-4 py-20 text-center">
        <h1 className="text-2xl font-bold text-[#0B192C] dark:text-white">বইটি পাওয়া যায়নি</h1>
        <p className="mt-2 text-sm text-[#64748B]">{error}</p>
        <Link
          to="/explore"
          className="mt-6 inline-flex min-h-[46px] items-center justify-center rounded-xl bg-[#102447] px-6 py-2.5 text-sm font-semibold text-white"
        >
          সব বই দেখুন
        </Link>
      </div>
    );
  }

  const isSaved = savedSlugs.includes(book.slug);

  return (
    <div className="mx-auto max-w-[1160px] px-4 py-4 sm:px-6 sm:py-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="mb-5 inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-sm font-semibold text-[#0B192C] hover:bg-[#F1F5F9] dark:border-[#24395A] dark:bg-[#13223A] dark:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        <span>পিছনে</span>
      </button>

      {/* Main Details Split Layout */}
      <div className="grid grid-cols-1 gap-8 rounded-3xl border border-[#E2E8F0] bg-white p-5 shadow-[0_8px_28px_rgba(16,36,71,0.05)] sm:p-8 lg:grid-cols-12 dark:border-[#24395A] dark:bg-[#13223A]">
        {/* 3D Hardcover Book Showcase on Circular Pedestal */}
        <div className="flex items-stretch justify-center lg:col-span-5">
          <div className="w-full sm:hidden">
            <Book3DShowcase
              coverUrl={book.coverUrl}
              title={book.title}
              author={book.author}
              size="md"
              className="border border-[#DCECF8] shadow-[0_10px_30px_rgba(16,36,71,0.06)] dark:border-[#24395A]"
            />
          </div>
          <div className="hidden w-full sm:block">
            <Book3DShowcase
              coverUrl={book.coverUrl}
              title={book.title}
              author={book.author}
              size="lg"
              className="h-full border border-[#DCECF8] shadow-[0_10px_30px_rgba(16,36,71,0.06)] dark:border-[#24395A]"
            />
          </div>
        </div>

        {/* Info & Actions */}
        <div className="flex flex-col lg:col-span-7">
          <p className="text-xs font-semibold text-[#17365D] dark:text-[#C4A46B]">
            বিনামূল্যে উপলব্ধ · {book.fileFormat || 'PDF'}
          </p>
          <h1 className="mt-1.5 text-[28px] font-bold leading-tight text-[#0B192C] sm:text-[36px] dark:text-white">
            {book.title}
          </h1>
          <p className="mt-1 text-base font-medium text-[#64748B] dark:text-[#94A3B8]">
            {book.author}
          </p>

          {/* Clean unboxed metadata strip */}
          <div className="mt-5 flex flex-wrap items-center gap-x-5 gap-y-2 border-y border-[#E2E8F0] py-3.5 text-sm text-[#64748B] tabular-nums dark:border-[#24395A] dark:text-[#94A3B8]">
            <span>
              পৃষ্ঠা:{' '}
              <strong className="text-[#0B192C] dark:text-white">
                {book.pageCount ? toBengaliNumber(book.pageCount) : '—'}
              </strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              ফরম্যাট: <strong className="text-[#0B192C] dark:text-white">{book.fileFormat || 'PDF'}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              আকার: <strong className="font-mono text-[#0B192C] dark:text-white">{formatFileSize(book.fileSizeBytes)}</strong>
            </span>
          </div>

          {/* Primary Actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            <Link
              to={`/read/${encodeURIComponent(book.slug)}`}
              className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl bg-[#102447] px-6 py-3 text-sm font-semibold text-white shadow-[0_6px_18px_rgba(16,36,71,0.2)] transition-colors hover:bg-[#17365D] sm:flex-none"
            >
              <BookOpen className="h-4 w-4" />
              <span>পড়া শুরু করুন</span>
            </Link>

            <a
              href={book.pdfUrl.startsWith('data:') ? '#' : book.pdfUrl}
              target={book.pdfUrl.startsWith('http') ? '_blank' : undefined}
              rel={book.pdfUrl.startsWith('http') ? 'noopener noreferrer' : undefined}
              download={`${book.slug}.pdf`}
              onClick={handleDownload}
              className="inline-flex min-h-[50px] flex-1 items-center justify-center gap-2 rounded-xl border border-[#102447]/25 bg-[#E8EEF7]/70 px-5 py-3 text-sm font-semibold text-[#102447] transition-colors hover:bg-[#E8EEF7] sm:flex-none dark:border-[#3A5580] dark:bg-[#0B1526] dark:text-white"
            >
              <Download className="h-4 w-4" />
              <span>ডাউনলোড করুন</span>
            </a>

            <button
              type="button"
              onClick={() => toggleSaved(book.slug)}
              aria-pressed={isSaved}
              className={`inline-flex h-[50px] items-center justify-center gap-2 rounded-xl border px-4 text-sm font-semibold transition-colors ${
                isSaved
                  ? 'border-[#102447] bg-[#102447] text-white'
                  : 'border-[#E2E8F0] bg-white text-[#0B192C] hover:bg-[#F1F5F9] dark:border-[#24395A] dark:bg-[#0B1526] dark:text-white'
              }`}
            >
              <Heart className={`h-4 w-4 ${isSaved ? 'fill-current' : ''}`} />
              <span className="hidden sm:inline">{isSaved ? 'সংরক্ষিত' : 'লাইব্রেরি'}</span>
            </button>

            <button
              type="button"
              onClick={() => void handleShare()}
              aria-label="শেয়ার করুন"
              className="inline-flex h-[50px] w-[50px] items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0B192C] transition-colors hover:bg-[#F1F5F9] dark:border-[#24395A] dark:bg-[#0B1526] dark:text-white"
            >
              <Share2 className="h-4 w-4" />
            </button>
          </div>

          {/* Expandable Accordion Sections */}
          <div className="mt-7 divide-y divide-[#E2E8F0] rounded-2xl border border-[#E2E8F0] dark:divide-[#24395A] dark:border-[#24395A]">
            <div>
              <button
                type="button"
                onClick={() => setOpenSection(openSection === 'desc' ? null : 'desc')}
                className="flex min-h-[50px] w-full items-center justify-between px-4 text-left text-sm font-bold text-[#0B192C] dark:text-white"
              >
                <span>বইয়ের বিবরণ</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${openSection === 'desc' ? 'rotate-180' : ''}`}
                />
              </button>
              {openSection === 'desc' && (
                <div className="px-4 pb-4 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  {book.description || 'এই বইটির জন্য বিস্তারিত বিবরণ শীঘ্রই যুক্ত করা হবে।'}
                </div>
              )}
            </div>

            <div>
              <button
                type="button"
                onClick={() => setOpenSection(openSection === 'author' ? null : 'author')}
                className="flex min-h-[50px] w-full items-center justify-between px-4 text-left text-sm font-bold text-[#0B192C] dark:text-white"
              >
                <span>লেখকের তথ্য</span>
                <ChevronDown
                  className={`h-4 w-4 transition-transform ${openSection === 'author' ? 'rotate-180' : ''}`}
                />
              </button>
              {openSection === 'author' && (
                <div className="px-4 pb-4 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  {book.authorBio || `${book.author} বাংলা সাহিত্যের একজন পরিচিত লেখক।`}
                </div>
              )}
            </div>

            {book.chapters && book.chapters.length > 0 && (
              <div>
                <button
                  type="button"
                  onClick={() => setOpenSection(openSection === 'toc' ? null : 'toc')}
                  className="flex min-h-[50px] w-full items-center justify-between px-4 text-left text-sm font-bold text-[#0B192C] dark:text-white"
                >
                  <span>সূচিপত্র</span>
                  <ChevronDown
                    className={`h-4 w-4 transition-transform ${openSection === 'toc' ? 'rotate-180' : ''}`}
                  />
                </button>
                {openSection === 'toc' && (
                  <ul className="space-y-2 px-4 pb-4 text-sm">
                    {book.chapters.map((ch, idx) => (
                      <li
                        key={`${ch.title}-${idx}`}
                        className="flex items-center justify-between text-[#475569] dark:text-[#94A3B8]"
                      >
                        <span>{ch.title}</span>
                        <span className="font-mono text-xs tabular-nums">
                          পৃষ্ঠা {toBengaliNumber(ch.page)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Related Books */}
      {related.length > 0 && (
        <section className="mt-10">
          <h2 className="mb-4 text-[22px] font-bold text-[#0B192C] dark:text-white">
            সম্পর্কিত বই
          </h2>
          <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
            {related.map((item) => (
              <BookCard key={item.id} book={item} />
            ))}
          </div>
        </section>
      )}

      {/* Optional Ad Slot at bottom of Book Details */}
      <div className="mt-10">
        <AdSlot ads={ads} placement="bookDetailsBottom" />
      </div>
    </div>
  );
}

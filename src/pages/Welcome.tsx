import { ArrowRight, BookOpen, Download, Library } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { useSiteSettings } from '../hooks/useSiteSettings.tsx';
import { fetchPublicBooks } from '../services/api.ts';
import type { Book } from '../types/index.ts';

const WELCOME_FALLBACKS = [
  { title: 'পথের পাঁচালী', author: 'বিভূতিভূষণ' },
  { title: 'গীতাঞ্জলি', author: 'রবীন্দ্রনাথ' },
  { title: 'আরণ্যক', author: 'বিভূতিভূষণ' },
];

export function Welcome() {
  const navigate = useNavigate();
  const { settings } = useSiteSettings();
  const { completeOnboardingAsGuest } = useAppState();
  const [featuredCovers, setFeaturedCovers] = useState<Book[]>([]);

  useEffect(() => {
    let active = true;
    fetchPublicBooks({ page: 1, limit: 3, sort: 'popular' })
      .then((res) => {
        if (active) setFeaturedCovers(res.books.slice(0, 3));
      })
      .catch(() => {
        // Keep clean editorial fallback covers when offline or before seeding.
      });
    return () => {
      active = false;
    };
  }, []);

  const cards = [0, 1, 2].map((index) => {
    const book = featuredCovers[index];
    return {
      title: book?.title || WELCOME_FALLBACKS[index].title,
      author: book?.author || WELCOME_FALLBACKS[index].author,
      coverUrl: book?.coverUrl || '',
    };
  });

  const handleSkip = () => {
    completeOnboardingAsGuest();
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0B192C]">
      <div className="mx-auto flex min-h-screen max-w-[1160px] flex-col lg:grid lg:grid-cols-12 lg:items-center lg:gap-12 lg:px-8">
        {/* Top / Left Editorial Visual Header */}
        <div className="relative overflow-hidden bg-gradient-to-br from-[#17365D] via-[#102447] to-[#0B192C] px-6 pt-8 pb-14 text-white lg:col-span-6 lg:rounded-3xl lg:p-10 lg:shadow-[0_24px_60px_rgba(16,36,71,0.2)]">
          <div className="flex items-center justify-between">
            <Link to="/" aria-label="মোবাইল বই হোম পেজ" className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-white">
              <BrandLogo siteName={settings.siteName} logoUrl={settings.siteLogoUrl} variant="navy-bg" />
            </Link>

            <button
              type="button"
              onClick={handleSkip}
              className="min-h-[40px] rounded-full px-3.5 text-sm font-semibold text-white/85 transition-colors hover:bg-white/10 hover:text-white"
            >
              এড়িয়ে যান
            </button>
          </div>

          {/* Editorial Book Cover Stack using live Firestore covers with graceful fallback */}
          <div className="mt-10 flex items-end justify-center gap-3 sm:gap-5">
            {cards.map((card, idx) => {
              const containerClass =
                idx === 1
                  ? 'z-10 aspect-[3/4] w-28 -translate-y-3 overflow-hidden rounded-xl border-2 border-[#C4A46B]/80 bg-[#0B192C] shadow-2xl sm:w-36 lg:w-40'
                  : idx === 0
                    ? 'aspect-[3/4] w-24 -rotate-6 overflow-hidden rounded-xl border border-white/25 bg-[#0B192C] shadow-2xl sm:w-28 lg:w-32'
                    : 'aspect-[3/4] w-24 rotate-6 overflow-hidden rounded-xl border border-white/25 bg-[#0B192C] shadow-2xl sm:w-28 lg:w-32';
              return (
                <div key={idx} className={containerClass}>
                  {card.coverUrl ? (
                    <img
                      src={card.coverUrl}
                      alt={card.title}
                      referrerPolicy="no-referrer"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full flex-col justify-between bg-gradient-to-br from-[#17365D] via-[#102447] to-[#0B192C] p-3 text-left">
                      <BookOpen className="h-4 w-4 text-[#C4A46B]" />
                      <div>
                        <p className="line-clamp-2 text-xs font-bold leading-snug text-white">
                          {card.title}
                        </p>
                        <p className="mt-1 line-clamp-1 text-[10px] text-white/70">
                          {card.author}
                        </p>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Curved mobile bottom divider */}
          <svg
            aria-hidden="true"
            viewBox="0 0 1440 80"
            preserveAspectRatio="none"
            className="pointer-events-none absolute right-0 -bottom-1 left-0 h-10 w-full text-[#F7F8FA] lg:hidden"
          >
            <path
              d="M0 30C360 85 1080 -10 1440 40V80H0V30Z"
              fill="currentColor"
            />
          </svg>
        </div>

        {/* Bottom / Right Content & Features */}
        <div className="flex flex-1 flex-col justify-between px-6 pt-4 pb-8 sm:px-10 lg:col-span-6 lg:p-4">
          <div>
            <h1 className="text-balance text-[30px] font-bold leading-[1.4] tracking-[-0.015em] text-[#0B192C] sm:text-[38px] lg:text-[42px]">
              আপনার হাতে বইয়ের বিশাল জগৎ
            </h1>
            <p className="mt-3 max-w-lg text-[15px] leading-relaxed text-[#64748B] sm:text-[17px]">
              সম্পূর্ণ বিনামূল্যে আপনার পছন্দের বই পড়ুন, ডাউনলোড করুন এবং নিজের ডিজিটাল লাইব্রেরি গড়ে তুলুন।
            </p>

            {/* Three Core Features */}
            <div className="mt-7 grid grid-cols-3 gap-3 sm:gap-4">
              <div className="flex flex-col items-center rounded-2xl border border-[#E2E8F0] bg-white p-4 text-center shadow-[0_2px_10px_rgba(16,36,71,0.03)]">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102447]/8 text-[#102447]">
                  <BookOpen className="h-5 w-5" />
                </span>
                <span className="mt-2.5 text-[12px] font-semibold leading-snug text-[#0B192C] sm:text-sm">
                  বিনামূল্যে পড়ুন
                </span>
              </div>

              <div className="flex flex-col items-center rounded-2xl border border-[#E2E8F0] bg-white p-4 text-center shadow-[0_2px_10px_rgba(16,36,71,0.03)]">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102447]/8 text-[#102447]">
                  <Download className="h-5 w-5" />
                </span>
                <span className="mt-2.5 text-[12px] font-semibold leading-snug text-[#0B192C] sm:text-sm">
                  বিনামূল্যে ডাউনলোড
                </span>
              </div>

              <div className="flex flex-col items-center rounded-2xl border border-[#E2E8F0] bg-white p-4 text-center shadow-[0_2px_10px_rgba(16,36,71,0.03)]">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102447]/8 text-[#102447]">
                  <Library className="h-5 w-5" />
                </span>
                <span className="mt-2.5 text-[12px] font-semibold leading-snug text-[#0B192C] sm:text-sm">
                  নিজের লাইব্রেরি
                </span>
              </div>
            </div>
          </div>

          <div className="mt-8 space-y-3">
            <button
              type="button"
              onClick={() => navigate('/auth')}
              className="inline-flex min-h-[52px] w-full items-center justify-center gap-2 rounded-2xl bg-[#102447] px-6 py-3.5 text-[16px] font-semibold text-white shadow-[0_8px_24px_rgba(16,36,71,0.22)] transition-all hover:bg-[#17365D] active:scale-[0.99]"
            >
              <span>শুরু করুন</span>
              <ArrowRight className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={handleSkip}
              className="inline-flex min-h-[46px] w-full items-center justify-center rounded-2xl border border-[#E2E8F0] bg-white px-5 py-2.5 text-sm font-semibold text-[#102447] transition-colors hover:bg-[#F1F5F9]"
            >
              অ্যাকাউন্ট ছাড়াই ব্যবহার করুন
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

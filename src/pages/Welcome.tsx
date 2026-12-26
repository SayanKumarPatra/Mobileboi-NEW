import { ArrowRight, BookOpen } from 'lucide-react';
import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState.tsx';

const WHITE_LOGO_SRC = '/assets/aistudio/20261226_184452_9aef5504.png';
const WHITE_LOGO_WEBP = '/assets/aistudio/logo-white.webp';
const HERO_WEBP_SRC = '/assets/aistudio/welcome-hero.webp';
const HERO_PNG_SRC = '/assets/aistudio/image_0a0dca0b.png';

export function Welcome() {
  const navigate = useNavigate();
  const { completeOnboardingAsGuest } = useAppState();
  const [heroFailed, setHeroFailed] = useState(false);

  const handleSkip = () => {
    completeOnboardingAsGuest();
    navigate('/', { replace: true });
  };

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-gradient-to-b from-[#10243E] via-[#07192B] to-[#041222] text-white lg:flex-row">
      {/* Floating Header — seamlessly blended over hero image */}
      <header className="mb-welcome-header absolute inset-x-0 top-0 z-20 flex items-center justify-between px-4 pt-[max(12px,env(safe-area-inset-top))] pb-2 sm:px-6 lg:px-10">
        <Link
          to="/"
          onClick={() => completeOnboardingAsGuest()}
          aria-label="মোবাইল বই হোম পেজ"
          className="inline-flex min-h-[44px] shrink-0 items-center rounded-lg focus-visible:outline-2 focus-visible:outline-white"
        >
          <picture className="block">
            <source srcSet={WHITE_LOGO_WEBP} type="image/webp" />
            <img
              src={WHITE_LOGO_SRC}
              alt="MOBILE BOI — মোবাইল বই"
              width={640}
              height={236}
              decoding="async"
              draggable={false}
              referrerPolicy="no-referrer"
              className="h-[34px] w-auto object-contain sm:h-[38px] lg:h-[42px]"
            />
          </picture>
        </Link>

        <button
          type="button"
          onClick={handleSkip}
          className="inline-flex min-h-[44px] shrink-0 items-center rounded-full px-1 focus-visible:outline-2 focus-visible:outline-white"
        >
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/20 bg-[#041222]/45 px-3.5 py-1.5 text-[12.5px] font-medium whitespace-nowrap text-white/90 backdrop-blur-sm transition-colors duration-150 hover:border-white/35 hover:bg-[#07192B]/70 hover:text-white active:scale-[0.98] sm:text-[13px]">
            <span>এড়িয়ে যান</span>
            <ArrowRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          </span>
        </button>
      </header>

      {/* Hero Photo Section — full-width responsive with seamless navy blend */}
      <section className="relative h-[59dvh] min-h-[260px] max-h-[620px] w-full shrink-0 overflow-hidden bg-[#07192B] sm:h-[60dvh] sm:max-h-[640px] lg:h-[100dvh] lg:max-h-none lg:w-[56%]">
        {!heroFailed && (
          <picture className="block h-full w-full">
            <source srcSet={HERO_WEBP_SRC} type="image/webp" />
            <img
              src={HERO_PNG_SRC}
              alt="মোবাইলে বই পড়ছেন একজন পাঠিকা"
              fetchPriority="high"
              decoding="async"
              referrerPolicy="no-referrer"
              onError={() => setHeroFailed(true)}
              className="mb-welcome-hero h-full w-full object-cover object-[50%_18%] sm:object-[50%_20%] lg:object-[52%_22%]"
            />
          </picture>
        )}

        {/* Top header legibility scrim */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[112px] lg:h-[132px]"
          style={{
            background:
              'linear-gradient(180deg, rgba(4, 18, 34, 0.78) 0%, rgba(7, 25, 43, 0.36) 58%, rgba(7, 25, 43, 0) 100%)',
          }}
        />

        {/* Bottom seamless blend into dark navy background (mobile & tablet) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-[56%] lg:h-[26%]"
          style={{
            background:
              'linear-gradient(180deg, rgba(7, 25, 43, 0) 0%, rgba(7, 25, 43, 0.24) 34%, rgba(7, 25, 43, 0.72) 64%, rgba(7, 25, 43, 0.96) 86%, #07192B 100%)',
          }}
        />

        {/* Right edge seamless blend for desktop split */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 right-0 hidden w-[36%] lg:block"
          style={{
            background:
              'linear-gradient(90deg, rgba(7, 25, 43, 0) 0%, rgba(7, 25, 43, 0.48) 54%, rgba(7, 25, 43, 0.92) 86%, #07192B 100%)',
          }}
        />
      </section>

      {/* Main Content & Primary Actions */}
      <main className="relative z-10 -mt-14 flex flex-1 flex-col justify-center bg-gradient-to-b from-transparent via-[#07192B]/65 to-[#041222] px-4 pb-[max(24px,env(safe-area-inset-bottom))] min-[360px]:px-5 sm:-mt-16 sm:px-6 lg:mt-0 lg:w-[44%] lg:bg-none lg:px-12 lg:py-16 xl:px-16">
        <div className="mx-auto flex w-full max-w-[420px] flex-col">
          {/* Multicolor Gradient Bengali Heading */}
          <div className="mb-welcome-heading text-center">
            <h1 className="mb-welcome-heading-gradient inline-block py-[0.14em] text-[28px] font-bold leading-[1.36] tracking-[-0.01em] min-[390px]:text-[31px] sm:text-[36px] lg:text-[42px]">
              <span className="block">আপনার হাতে</span>
              <span className="block">বইয়ের বিশাল জগৎ।</span>
            </h1>
          </div>

          {/* Exact Description */}
          <p className="mb-welcome-desc mx-auto mt-[10px] max-w-[330px] text-center text-[13.5px] leading-[1.58] text-[#D1D9E6] min-[390px]:text-[14.5px] sm:mt-3 sm:max-w-[360px] sm:text-[15px]">
            পছন্দের বই পড়ুন, ডাউনলোড করুন এবং নিজের ডিজিটাল লাইব্রেরি গড়ে তুলুন।
          </p>

          {/* Action Buttons */}
          <div className="mt-5 flex flex-col gap-[10px] sm:mt-6 sm:gap-3">
            <button
              type="button"
              onClick={() => navigate('/auth')}
              className="mb-welcome-btn-1 inline-flex h-[48px] w-full items-center justify-center gap-2.5 rounded-[25px] bg-gradient-to-b from-[#FFFFFF] to-[#E6F1FF] px-6 text-[15px] font-semibold whitespace-nowrap text-[#07192B] transition-all duration-150 hover:from-[#FFFFFF] hover:to-[#DCEBFF] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#60A5FA] sm:h-[50px] sm:text-[16px]"
            >
              <BookOpen className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
              <span>শুরু করুন</span>
              <ArrowRight className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={handleSkip}
              className="mb-welcome-btn-2 inline-flex h-[46px] w-full items-center justify-center rounded-[24px] border border-white/25 bg-transparent px-4 text-[13.5px] font-medium whitespace-nowrap text-white transition-all duration-150 hover:border-white/40 hover:bg-white/[0.06] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white min-[360px]:px-5 min-[360px]:text-[14px] sm:h-[48px] sm:text-[15px]"
            >
              অ্যাকাউন্ট ছাড়াই ব্যবহার করুন
            </button>
          </div>
        </div>
      </main>
    </div>
  );
}

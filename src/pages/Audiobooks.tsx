import { ArrowLeft } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState.tsx';
import { AUDIOBOOK_ICON_SRC } from '../utils/audiobooks.ts';

export function Audiobooks() {
  const navigate = useNavigate();
  const { language } = useAppState();
  const isEn = language === 'en';
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = isEn ? 'Audiobooks — MOBILE BOI' : 'অডিওবুক — MOBILE BOI';
    const raf = window.requestAnimationFrame(() => setEntered(true));
    return () => {
      window.cancelAnimationFrame(raf);
      document.title = isEn
        ? 'MOBILE BOI — World of Knowledge in Your Hands'
        : 'MOBILE BOI — জ্ঞানের জগৎ, এখন আপনার হাতে';
    };
  }, [isEn]);

  const handleBack = () => {
    if (window.history.length > 1) {
      navigate(-1);
    } else {
      navigate('/');
    }
  };

  return (
    <div
      className={`w-full overflow-x-clip bg-[#F5F7FA] pt-0.5 pb-6 transition-opacity duration-200 ease-out dark:bg-[#0B1526] md:pb-10 ${
        entered ? 'opacity-100' : 'opacity-0'
      }`}
    >
      <div className="mx-auto w-full max-w-[680px]">
        {/* Compact page header matching Categories / Authors */}
        <div className="flex h-10 items-center gap-0.5 px-3 min-[390px]:px-3.5 sm:px-4">
          <button
            type="button"
            onClick={handleBack}
            aria-label={isEn ? 'Go back' : 'পিছনে ফিরে যান'}
            className="-ml-2 inline-flex h-10 w-10 min-h-[44px] min-w-[44px] shrink-0 items-center justify-center rounded-full text-[#12263D] transition-colors hover:bg-[#E2E8F0]/70 active:scale-95 dark:text-[#F1F5F9] dark:hover:bg-white/10"
          >
            <ArrowLeft className="h-[20px] w-[20px]" strokeWidth={2.2} />
          </button>
          <h1 className="min-w-0 truncate text-[19px] font-bold leading-[1.2] text-[#12263D] sm:text-[20px] dark:text-[#F1F5F9]">
            {isEn ? 'Audiobooks' : 'অডিওবুক'}
          </h1>
        </div>

        {/* Centered in-page Coming Soon view (no popup modal) */}
        <section className="mx-3 mt-4 flex min-h-[52vh] flex-col items-center justify-center rounded-[24px] border border-[#E2E8F0] bg-white px-6 py-10 text-center shadow-[0_6px_24px_rgba(17,36,64,0.06)] min-[390px]:mx-3.5 sm:mx-4 sm:mt-6 sm:px-10 sm:py-14 dark:border-[#24395A] dark:bg-[#13223A] dark:shadow-[0_12px_32px_rgba(0,0,0,0.3)]">
          <div className="mx-auto flex h-[104px] w-[104px] items-center justify-center rounded-full bg-[#16A34A]/10 ring-1 ring-[#16A34A]/20 sm:h-[116px] sm:w-[116px] dark:bg-[#22C55E]/12 dark:ring-[#22C55E]/25">
            <img
              src={AUDIOBOOK_ICON_SRC}
              alt={isEn ? 'Audiobooks' : 'অডিওবুক'}
              width={96}
              height={96}
              decoding="async"
              draggable={false}
              className="h-[88px] w-[88px] object-contain select-none sm:h-[98px] sm:w-[98px]"
            />
          </div>

          <h2 className="mt-5 text-[22px] font-bold leading-[1.3] text-[#112440] sm:text-[25px] dark:text-white">
            {isEn ? 'Coming Soon!' : 'শীঘ্রই আসছে!'}
          </h2>

          <p className="mt-3 max-w-[400px] text-[14.5px] leading-[1.7] text-[#475569] sm:text-[15.5px] dark:text-[#CBD5E1]">
            {isEn
              ? 'The audiobook service is currently unavailable. Very soon you will be able to listen to your favorite books on MobileBoi. Stay tuned!'
              : 'অডিওবুক পরিষেবা বর্তমানে উপলব্ধ নয়। খুব শীঘ্রই MobileBoi-তে আপনার পছন্দের বই শোনার সুযোগ আসছে। আমাদের সঙ্গে থাকুন।'}
          </p>

          <button
            type="button"
            onClick={handleBack}
            className="mt-7 inline-flex min-h-[46px] min-w-[168px] items-center justify-center rounded-[14px] bg-[#112440] px-7 py-2.5 text-[15px] font-semibold text-white shadow-[0_6px_16px_rgba(17,36,64,0.2)] transition-all duration-150 hover:bg-[#1D3557] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#112440] dark:bg-[#F4C542] dark:text-[#0B192C] dark:shadow-[0_6px_18px_rgba(244,197,66,0.24)] dark:hover:bg-[#F7CF62] dark:focus-visible:outline-[#F4C542]"
          >
            {isEn ? 'OK' : 'ঠিক আছে'}
          </button>
        </section>
      </div>
    </div>
  );
}

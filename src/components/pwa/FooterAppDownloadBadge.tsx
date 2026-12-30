import { CheckCircle2 } from 'lucide-react';
import { useState } from 'react';
import { useAppState } from '../../hooks/useAppState.tsx';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';
import { PWAInstallGuideModal } from './PWAInstallButton.tsx';

function PlayTriangleIcon({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'}
      fill="none"
    >
      <path d="M3.6 2.3C3.2 2.7 3 3.3 3 4.1v15.8c0 .8.2 1.4.6 1.8l.1.1 8.8-8.8v-.2L3.7 2.2l-.1.1Z" fill="#32BBFF" />
      <path d="M15.4 15.9 12.5 13v-.2l2.9-2.9.1.1 3.5 2c1 .6 1 1.5 0 2l-3.5 2-.1-.1Z" fill="#FFBC00" />
      <path d="M15.5 15.8 12.5 12.8 3.6 21.7c.3.3.9.4 1.5 0l10.4-5.9Z" fill="#FF3A44" />
      <path d="M15.5 9.8 5.1 3.9c-.6-.4-1.2-.3-1.5 0l8.9 8.9 3-3Z" fill="#00E676" />
    </svg>
  );
}

export function FooterAppDownloadBadge({ compact = false }: { compact?: boolean }) {
  const { isInstallable, isInstalled, isIOS, isAndroid, install } = usePWAInstall();
  const { language } = useAppState();
  const isEn = language === 'en';
  const [showGuide, setShowGuide] = useState(false);

  const handleClick = () => {
    if (isInstalled) return;
    if (isInstallable) {
      void install();
    } else {
      setShowGuide(true);
    }
  };

  if (isInstalled) {
    return (
      <span
        aria-label={isEn ? 'App installed' : 'অ্যাপ ইনস্টল করা হয়েছে'}
        className={`inline-flex w-fit shrink-0 items-center ${compact ? 'min-h-[32px]' : 'min-h-[36px]'}`}
      >
        <span
          className={`inline-flex w-fit items-center rounded-[5px] border border-emerald-400/40 bg-emerald-500/10 font-medium whitespace-nowrap text-emerald-100 ${
            compact
              ? 'h-[21px] gap-1 px-1.5 text-[9px] min-[360px]:h-[22px] min-[360px]:text-[9.5px]'
              : 'h-[26px] gap-1 px-2 text-[11px]'
          }`}
        >
          <CheckCircle2
            className={compact ? 'h-2.5 w-2.5 shrink-0 text-emerald-300' : 'h-3 w-3 shrink-0 text-emerald-300'}
          />
          <span>{isEn ? 'Installed' : 'ইনস্টল করা হয়েছে'}</span>
        </span>
      </span>
    );
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        aria-label={isEn ? 'Install app' : 'অ্যাপ ইনস্টল করুন'}
        className={`inline-flex w-fit shrink-0 items-center bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
          compact ? 'min-h-[32px]' : 'min-h-[36px]'
        }`}
      >
        <span
          className={`inline-flex w-fit items-center rounded-[5px] border border-[#64748B] bg-transparent font-medium whitespace-nowrap text-white transition-colors duration-150 hover:border-white/80 hover:bg-white/5 active:scale-[0.97] ${
            compact
              ? 'h-[21px] gap-1 px-1.5 text-[9px] min-[360px]:h-[22px] min-[360px]:text-[9.5px]'
              : 'h-[26px] gap-1 px-2 text-[11px]'
          }`}
        >
          <PlayTriangleIcon compact={compact} />
          <span>{isEn ? 'Install App' : 'ইনস্টল করুন'}</span>
        </span>
      </button>

      <PWAInstallGuideModal
        open={showGuide}
        isIOS={isIOS}
        isAndroid={isAndroid}
        onClose={() => setShowGuide(false)}
      />
    </>
  );
}

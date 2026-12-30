import { useAppState } from '../../hooks/useAppState.tsx';
import { usePWAInstall } from '../../hooks/usePWAInstall.ts';
import { PLAY_STORE_APP_URL } from '../../utils/appDownload.ts';

function PlayTriangleIcon({ compact = false }: { compact?: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className={compact ? 'h-3.5 w-3.5 shrink-0' : 'h-4 w-4 shrink-0'}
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
  const { isInstalled } = usePWAInstall();
  const { language } = useAppState();
  const isEn = language === 'en';

  if (isInstalled) {
    return null;
  }

  return (
    <a
      href={PLAY_STORE_APP_URL}
      target="_blank"
      rel="noopener noreferrer"
      title={isEn ? 'Currently available on Uptodown' : 'বর্তমানে Uptodown-এ উপলব্ধ'}
      aria-label={
        isEn
          ? 'Install app — Currently available on Uptodown'
          : 'অ্যাপ ইনস্টল করুন — বর্তমানে Uptodown-এ উপলব্ধ'
      }
      className={`inline-flex w-fit shrink-0 items-center bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
        compact ? 'min-h-[32px]' : 'min-h-[36px]'
      }`}
    >
      <span
        className={`inline-flex w-fit items-center rounded-[5px] border border-[#64748B] bg-transparent font-medium whitespace-nowrap text-white transition-colors duration-150 hover:border-white/80 hover:bg-white/5 active:scale-[0.97] ${
          compact
            ? 'h-[24px] gap-1 px-1.5 text-[9.5px] min-[360px]:h-[26px] min-[360px]:text-[10px]'
            : 'h-[29px] gap-1.5 px-2.5 text-[11.5px]'
        }`}
      >
        <PlayTriangleIcon compact={compact} />
        <span>{isEn ? 'Install App' : 'ইনস্টল করুন'}</span>
      </span>
    </a>
  );
}

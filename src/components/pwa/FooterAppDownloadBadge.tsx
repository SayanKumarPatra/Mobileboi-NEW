import { usePWAInstall } from '../../hooks/usePWAInstall.ts';

function PlayTriangleIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      className="h-4 w-4 shrink-0"
      fill="none"
    >
      <path d="M3.6 2.3C3.2 2.7 3 3.3 3 4.1v15.8c0 .8.2 1.4.6 1.8l.1.1 8.8-8.8v-.2L3.7 2.2l-.1.1Z" fill="#32BBFF" />
      <path d="M15.4 15.9 12.5 13v-.2l2.9-2.9.1.1 3.5 2c1 .6 1 1.5 0 2l-3.5 2-.1-.1Z" fill="#FFBC00" />
      <path d="M15.5 15.8 12.5 12.8 3.6 21.7c.3.3.9.4 1.5 0l10.4-5.9Z" fill="#FF3A44" />
      <path d="M15.5 9.8 5.1 3.9c-.6-.4-1.2-.3-1.5 0l8.9 8.9 3-3Z" fill="#00E676" />
    </svg>
  );
}

export function FooterAppDownloadBadge() {
  const { isInstallable, isInstalled, install } = usePWAInstall();

  // Preserve original behavior: hide when already installed or native prompt is unavailable
  if (isInstalled || !isInstallable) {
    return null;
  }

  return (
    <button
      type="button"
      onClick={() => void install()}
      aria-label="অ্যাপ ইনস্টল করুন"
      className="inline-flex min-h-[44px] w-fit shrink-0 items-center bg-transparent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
    >
      <span className="inline-flex h-[30px] w-fit items-center gap-1.5 rounded-[6px] border border-[#64748B] bg-transparent px-2.5 text-[12px] font-medium whitespace-nowrap text-white transition-colors duration-150 hover:border-white/80 hover:bg-white/5 active:scale-[0.97]">
        <PlayTriangleIcon />
        <span>ইনস্টল করুন</span>
      </span>
    </button>
  );
}

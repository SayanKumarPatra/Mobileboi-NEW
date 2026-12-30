import { CheckCircle2, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useAppState } from '../../hooks/useAppState.tsx';

interface PWAUpdateRowProps {
  isLast?: boolean;
}

type UpdateStatus = 'idle' | 'checking' | 'available' | 'latest';

export function PWAUpdateRow({ isLast = true }: PWAUpdateRowProps) {
  const { showToast, language } = useAppState();
  const isEn = language === 'en';
  const [status, setStatus] = useState<UpdateStatus>('idle');
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const reloadingRef = useRef(false);

  useEffect(() => {
    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;

    let active = true;
    let currentReg: ServiceWorkerRegistration | null = null;
    let installingWorker: ServiceWorker | null = null;

    const markAvailable = (worker: ServiceWorker | null) => {
      if (!active || !worker) return;
      waitingWorkerRef.current = worker;
      setStatus('available');
    };

    const handleStateChange = () => {
      if (!installingWorker) return;
      if (installingWorker.state === 'installed' && navigator.serviceWorker.controller) {
        markAvailable(installingWorker);
      }
    };

    const handleUpdateFound = () => {
      if (!currentReg?.installing) return;
      if (installingWorker) {
        installingWorker.removeEventListener('statechange', handleStateChange);
      }
      installingWorker = currentReg.installing;
      installingWorker.addEventListener('statechange', handleStateChange);
    };

    const handleControllerChange = () => {
      if (reloadingRef.current) return;
      reloadingRef.current = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange);

    void navigator.serviceWorker
      .getRegistration()
      .then((reg) => {
        if (!active || !reg) return;
        currentReg = reg;
        if (reg.waiting) {
          markAvailable(reg.waiting);
        }
        reg.addEventListener('updatefound', handleUpdateFound);
      })
      .catch(() => {
        // ignore safely
      });

    return () => {
      active = false;
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange);
      if (currentReg) {
        currentReg.removeEventListener('updatefound', handleUpdateFound);
      }
      if (installingWorker) {
        installingWorker.removeEventListener('statechange', handleStateChange);
      }
    };
  }, []);

  const applyWaitingUpdate = (worker: ServiceWorker) => {
    setStatus('checking');
    showToast(isEn ? 'Applying new update...' : 'নতুন আপডেট প্রয়োগ হচ্ছে...');
    worker.postMessage({ type: 'SKIP_WAITING' });
    // Safety fallback if controllerchange doesn't fire within 3s
    window.setTimeout(() => {
      if (!reloadingRef.current) {
        reloadingRef.current = true;
        window.location.reload();
      }
    }, 3000);
  };

  const handleCheckUpdate = async () => {
    if (status === 'checking') return;

    if (waitingWorkerRef.current) {
      applyWaitingUpdate(waitingWorkerRef.current);
      return;
    }

    if (typeof window === 'undefined' || !('serviceWorker' in navigator)) {
      showToast(isEn ? 'Your app is up to date' : 'আপনার অ্যাপটি সর্বশেষ সংস্করণে রয়েছে');
      setStatus('latest');
      return;
    }

    setStatus('checking');
    try {
      const reg = await navigator.serviceWorker.getRegistration();
      if (!reg) {
        setStatus('latest');
        showToast(isEn ? 'Your app is up to date' : 'আপনার অ্যাপটি সর্বশেষ সংস্করণে রয়েছে');
        return;
      }

      await reg.update();

      if (reg.waiting) {
        waitingWorkerRef.current = reg.waiting;
        setStatus('available');
        showToast(
          isEn
            ? 'New update available — tap again to update'
            : 'নতুন আপডেট পাওয়া গেছে — আপডেট করতে আবার ট্যাপ করুন'
        );
        return;
      }

      if (reg.installing) {
        const worker = reg.installing;
        await new Promise<void>((resolve) => {
          const timeout = window.setTimeout(resolve, 6000);
          worker.addEventListener('statechange', () => {
            if (worker.state === 'installed' || worker.state === 'activated' || worker.state === 'redundant') {
              window.clearTimeout(timeout);
              resolve();
            }
          });
        });

        if (reg.waiting) {
          waitingWorkerRef.current = reg.waiting;
          setStatus('available');
          showToast(
            isEn
              ? 'New update available — tap again to update'
              : 'নতুন আপডেট পাওয়া গেছে — আপডেট করতে আবার ট্যাপ করুন'
          );
          return;
        }
      }

      setStatus('latest');
      showToast(isEn ? 'Your app is up to date' : 'আপনার অ্যাপটি সর্বশেষ সংস্করণে রয়েছে');
    } catch {
      setStatus('idle');
      showToast(
        isEn
          ? 'Could not check for updates, please try again later'
          : 'আপডেট চেক করা যায়নি, পরে আবার চেষ্টা করুন'
      );
    }
  };

  return (
    <button
      type="button"
      onClick={() => void handleCheckUpdate()}
      disabled={status === 'checking'}
      className="flex w-full items-center gap-2.5 px-3 text-left transition-colors duration-150 ease-out hover:bg-[#0B192C]/[0.03] active:bg-[#0B192C]/[0.06] disabled:opacity-80 dark:hover:bg-white/[0.04] dark:active:bg-white/[0.08]"
    >
      <span className="flex h-[18px] w-[18px] shrink-0 items-center justify-center">
        {status === 'latest' ? (
          <CheckCircle2
            className="h-[18px] w-[18px] text-emerald-600 dark:text-emerald-400"
            strokeWidth={1.9}
          />
        ) : (
          <RefreshCw
            className={`h-[18px] w-[18px] text-[#2563EB] dark:text-[#60A5FA] ${
              status === 'checking' ? 'animate-spin' : ''
            }`}
            strokeWidth={1.9}
          />
        )}
      </span>

      <span
        className={`flex min-h-[40px] min-w-0 flex-1 items-center justify-between gap-2 py-1.5 sm:min-h-[42px] sm:py-2 ${
          isLast ? '' : 'border-b border-[#E5E7EB] dark:border-[#24395A]'
        }`}
      >
        <span className="truncate text-[13.5px] font-medium leading-[1.3] text-[#0B192C] sm:text-[14px] dark:text-white">
          {isEn ? 'App Update' : 'অ্যাপ আপডেট'}
        </span>

        {status === 'available' ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[#C4A56B] px-2 py-0.5 text-[11px] font-semibold text-[#102446]">
            {isEn ? 'Update Ready' : 'আপডেট আছে'}
          </span>
        ) : status === 'latest' ? (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300">
            {isEn ? 'Up to date' : 'সর্বশেষ'}
          </span>
        ) : status === 'checking' ? (
          <span className="shrink-0 text-[11.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
            {isEn ? 'Checking...' : 'চেক হচ্ছে...'}
          </span>
        ) : (
          <span className="inline-flex shrink-0 items-center rounded-md bg-[#EFF6FF] px-2 py-0.5 text-[11px] font-semibold text-[#1D4ED8] dark:bg-[#1E3A8A]/40 dark:text-[#93C5FD]">
            {isEn ? 'Check' : 'চেক করুন'}
          </span>
        )}
      </span>
    </button>
  );
}

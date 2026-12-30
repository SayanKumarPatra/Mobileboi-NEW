import { CheckCircle2, ChevronRight, RefreshCw } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppState } from '../../hooks/useAppState.tsx';
import {
  compareSemver,
  fetchAppReleases,
  getCurrentBuildVersion,
  mergeAppReleases,
  subscribeAppReleases,
} from '../../services/api.ts';

interface PWAUpdateRowProps {
  isLast?: boolean;
}

type UpdateStatus = 'idle' | 'checking' | 'available' | 'server-available' | 'latest';

export function PWAUpdateRow({ isLast = true }: PWAUpdateRowProps) {
  const { showToast, language } = useAppState();
  const navigate = useNavigate();
  const isEn = language === 'en';
  const [status, setStatus] = useState<UpdateStatus>('idle');
  const [serverVersion, setServerVersion] = useState<string | null>(null);
  const waitingWorkerRef = useRef<ServiceWorker | null>(null);
  const reloadingRef = useRef(false);
  const buildVersion = getCurrentBuildVersion();

  useEffect(() => {
    const unsubscribe = subscribeAppReleases(
      (releases) => {
        const latest = mergeAppReleases(releases)[0]?.version ?? null;
        if (latest && compareSemver(latest, buildVersion) > 0) {
          setServerVersion(latest);
          setStatus((prev) => (prev === 'idle' || prev === 'latest' ? 'server-available' : prev));
        } else {
          setServerVersion(null);
          setStatus((prev) => (prev === 'server-available' ? 'idle' : prev));
        }
      },
      () => {
        // Ignore silently when offline or restricted
      }
    );
    return () => {
      unsubscribe();
    };
  }, [buildVersion]);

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

  const checkServerRelease = async (): Promise<string | null> => {
    try {
      const releases = await fetchAppReleases();
      const latest = mergeAppReleases(releases)[0]?.version ?? null;
      if (latest && compareSemver(latest, buildVersion) > 0) {
        return latest;
      }
      return null;
    } catch {
      return null;
    }
  };

  const handleCheckUpdate = async () => {
    if (status === 'checking') return;

    if (waitingWorkerRef.current) {
      applyWaitingUpdate(waitingWorkerRef.current);
      return;
    }

    if (status === 'server-available' && serverVersion) {
      navigate('/app-version');
      return;
    }

    setStatus('checking');
    try {
      if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
        const reg = await navigator.serviceWorker.getRegistration();
        if (reg) {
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
                if (
                  worker.state === 'installed' ||
                  worker.state === 'activated' ||
                  worker.state === 'redundant'
                ) {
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
        }
      }

      const newerVersion = await checkServerRelease();
      if (newerVersion) {
        setServerVersion(newerVersion);
        setStatus('server-available');
        showToast(
          isEn
            ? `New version v${newerVersion} published — tap again to view details`
            : `নতুন ভার্সন v${newerVersion} প্রকাশিত হয়েছে — বিস্তারিত দেখতে আবার ট্যাপ করুন`
        );
        return;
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
      className="flex w-full cursor-pointer items-center gap-2.5 px-3 text-left transition-colors duration-150 ease-out hover:bg-[#0B192C]/[0.03] active:bg-[#0B192C]/[0.06] disabled:cursor-default disabled:opacity-80 dark:hover:bg-white/[0.04] dark:active:bg-white/[0.08]"
    >
      <span className="flex h-[30px] w-[30px] shrink-0 items-center justify-center rounded-[8px] bg-[#EBF3FF] dark:bg-[#3B82F6]/20">
        {status === 'latest' ? (
          <CheckCircle2
            className="h-[17px] w-[17px] text-[#059669] dark:text-[#34D399]"
            strokeWidth={1.9}
          />
        ) : (
          <RefreshCw
            className={`h-[17px] w-[17px] text-[#2563EB] dark:text-[#60A5FA] ${
              status === 'checking' ? 'animate-spin' : ''
            }`}
            strokeWidth={1.9}
          />
        )}
      </span>

      <span
        className={`flex min-h-[44px] min-w-0 flex-1 items-center justify-between gap-2 py-1 sm:min-h-[45px] ${
          isLast ? '' : 'border-b border-[#EEF2F6] dark:border-[#223552]'
        }`}
      >
        <span className="truncate text-[14.5px] font-medium leading-[1.3] text-[#0F172A] sm:text-[15px] dark:text-white">
          {isEn ? 'App Update' : 'অ্যাপ আপডেট'}
        </span>

        <span className="inline-flex shrink-0 items-center gap-1.5 text-[13px] font-medium sm:text-[13.5px]">
          {status === 'available' ? (
            <span className="mb-text-shimmer-gold font-semibold">
              {isEn ? 'Update Ready' : 'আপডেট আছে'}
            </span>
          ) : status === 'server-available' && serverVersion ? (
            <span className="mb-text-shimmer-gold font-semibold tabular-nums">
              {isEn ? `New v${serverVersion}` : `নতুন v${serverVersion}`}
            </span>
          ) : status === 'latest' ? (
            <span className="font-medium text-[#059669] dark:text-[#34D399]">
              {isEn ? 'Up to date' : 'সর্বশেষ'}
            </span>
          ) : status === 'checking' ? (
            <span className="font-medium text-[#64748B] dark:text-[#94A3B8]">
              {isEn ? 'Checking...' : 'চেক হচ্ছে...'}
            </span>
          ) : (
            <span className="mb-text-shimmer-green font-semibold">
              {isEn ? 'Check' : 'চেক করুন'}
            </span>
          )}
          <ChevronRight
            className="h-[16px] w-[16px] shrink-0 text-[#334155] dark:text-[#94A3B8]"
            strokeWidth={2}
          />
        </span>
      </span>
    </button>
  );
}

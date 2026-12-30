import { LogOut, ShieldAlert, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { useAppState } from '../../hooks/useAppState.tsx';

interface LogoutConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onLogoutCurrentDevice: () => Promise<void>;
  onLogoutAllDevices: () => Promise<void>;
}

export function LogoutConfirmModal({
  open,
  onClose,
  onLogoutCurrentDevice,
  onLogoutAllDevices,
}: LogoutConfirmModalProps) {
  const { language } = useAppState();
  const isEn = language === 'en';
  const [busyMode, setBusyMode] = useState<'none' | 'current' | 'all'>('none');
  const [errorMsg, setErrorMsg] = useState('');
  const isBusy = busyMode !== 'none';

  useEffect(() => {
    if (!open) {
      setBusyMode('none');
      setErrorMsg('');
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isBusy) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, isBusy, onClose]);

  if (!open || typeof document === 'undefined') return null;

  const handleCurrentDevice = async () => {
    if (isBusy) return;
    setErrorMsg('');
    setBusyMode('current');
    try {
      await onLogoutCurrentDevice();
      onClose();
    } catch {
      setErrorMsg(
        isEn
          ? 'Could not log out right now. Please try again.'
          : 'এই মুহূর্তে লগআউট করা যায়নি। অনুগ্রহ করে আবার চেষ্টা করুন।'
      );
    } finally {
      setBusyMode('none');
    }
  };

  const handleAllDevices = async () => {
    if (isBusy) return;
    setErrorMsg('');
    setBusyMode('all');
    try {
      await onLogoutAllDevices();
      onClose();
    } catch {
      setErrorMsg(
        isEn
          ? 'Could not sign out from all devices. Check your internet connection and try again.'
          : 'সব ডিভাইস থেকে লগআউট করা যায়নি। ইন্টারনেট সংযোগ যাচাই করে আবার চেষ্টা করুন।'
      );
    } finally {
      setBusyMode('none');
    }
  };

  return createPortal(
    <div
      className="fixed inset-0 z-[90] flex items-end justify-center bg-black/55 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-confirm-title"
      onClick={() => {
        if (!isBusy) onClose();
      }}
    >
      <div
        className="animate-sheet-up w-full max-w-[400px] rounded-t-[22px] border border-[#E2E8F0] bg-white px-4 pt-3 pb-[max(1.25rem,env(safe-area-inset-bottom))] text-[#0F172A] shadow-2xl sm:rounded-[20px] sm:p-5 dark:border-[#24395A] dark:bg-[#13223A] dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3 h-1 w-10 rounded-full bg-[#CBD5E1] sm:hidden dark:bg-[#334E73]"
        />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] bg-[#FEE2E2] text-[#DC2626] dark:bg-[#EF4444]/20 dark:text-[#F87171]">
              <LogOut className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
            <div>
              <h3 id="logout-confirm-title" className="text-[16px] font-bold leading-tight">
                {isEn ? 'Log Out' : 'লগআউট করুন'}
              </h3>
              <p className="mt-0.5 text-[12.5px] leading-[1.35] text-[#64748B] dark:text-[#94A3B8]">
                {isEn
                  ? 'Which device would you like to log out from?'
                  : 'আপনি কোন ডিভাইস থেকে লগআউট করতে চান?'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isBusy}
            aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] disabled:opacity-50 dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>

        <div className="mt-3.5 space-y-2">
          <button
            type="button"
            onClick={() => void handleCurrentDevice()}
            disabled={isBusy}
            className="flex w-full cursor-pointer items-start gap-2.5 rounded-[13px] border border-[#E2E8F0] bg-[#F8FAFC] p-3 text-left transition-colors duration-150 hover:border-[#CBD5E1] hover:bg-[#F1F5F9] active:scale-[0.99] disabled:cursor-default disabled:opacity-65 dark:border-[#2A4266] dark:bg-[#0F1E36] dark:hover:bg-[#172B49]"
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#EBF3FF] text-[#2563EB] dark:bg-[#3B82F6]/20 dark:text-[#60A5FA]">
              <Smartphone className="h-[17px] w-[17px]" strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold leading-[1.28] text-[#0F172A] dark:text-white">
                {busyMode === 'current'
                  ? isEn
                    ? 'Logging out...'
                    : 'লগআউট হচ্ছে...'
                  : isEn
                    ? 'Log out from this device'
                    : 'এই ডিভাইস থেকে লগআউট'}
              </span>
              <span className="mt-0.5 block text-[11.5px] leading-[1.4] text-[#64748B] dark:text-[#94A3B8]">
                {isEn
                  ? 'You will only be logged out of this device. Other devices will remain signed in.'
                  : 'শুধুমাত্র বর্তমানে ব্যবহৃত ডিভাইস থেকে লগআউট হবে। অন্যান্য ডিভাইসে অ্যাকাউন্ট লগইন থাকবে।'}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={() => void handleAllDevices()}
            disabled={isBusy}
            className="flex w-full cursor-pointer items-start gap-2.5 rounded-[13px] border border-[#FECACA] bg-[#FEF2F2]/70 p-3 text-left transition-colors duration-150 hover:bg-[#FEE2E2]/80 active:scale-[0.99] disabled:cursor-default disabled:opacity-65 dark:border-[#EF4444]/30 dark:bg-[#EF4444]/10 dark:hover:bg-[#EF4444]/18"
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] bg-[#FEE2E2] text-[#DC2626] dark:bg-[#EF4444]/25 dark:text-[#F87171]">
              <ShieldAlert className="h-[17px] w-[17px]" strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-semibold leading-[1.28] text-[#DC2626] dark:text-[#F87171]">
                {busyMode === 'all'
                  ? isEn
                    ? 'Logging out from all devices...'
                    : 'সব ডিভাইস থেকে লগআউট হচ্ছে...'
                  : isEn
                    ? 'Log out from all devices'
                    : 'সব ডিভাইস থেকে লগআউট'}
              </span>
              <span className="mt-0.5 block text-[11.5px] leading-[1.4] text-[#7F1D1D]/85 dark:text-[#FCA5A5]/85">
                {isEn
                  ? 'Signs out of all devices logged into this account, including this one.'
                  : 'বর্তমান ডিভাইসসহ একই অ্যাকাউন্টে লগইন থাকা সমস্ত ডিভাইস থেকে লগআউট হবে।'}
              </span>
            </span>
          </button>
        </div>

        {errorMsg && (
          <p
            role="alert"
            className="mt-2.5 rounded-[10px] border border-[#EF4444]/35 bg-[#FEF2F2] px-3 py-2 text-[12px] leading-[1.4] text-[#B91C1C] dark:border-[#EF4444]/30 dark:bg-[#EF4444]/15 dark:text-[#FCA5A5]"
          >
            {errorMsg}
          </p>
        )}

        <button
          type="button"
          onClick={onClose}
          disabled={isBusy}
          className="mt-3 min-h-[42px] w-full cursor-pointer rounded-[11px] border border-[#E2E8F0] bg-white px-4 text-[13.5px] font-semibold text-[#334155] transition-colors hover:bg-[#F8FAFC] active:bg-[#F1F5F9] disabled:opacity-50 dark:border-[#2A4266] dark:bg-[#0F1E36] dark:text-[#E2E8F0] dark:hover:bg-[#172B49]"
        >
          {isEn ? 'Cancel' : 'বাতিল করুন'}
        </button>
      </div>
    </div>,
    document.body
  );
}

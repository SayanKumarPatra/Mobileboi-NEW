import { AlertTriangle, LogOut, ShieldAlert, Smartphone, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useAppState } from '../../hooks/useAppState.tsx';

interface LogoutConfirmModalProps {
  open: boolean;
  onClose: () => void;
  onLogoutCurrentDevice: () => Promise<void>;
}

export function LogoutConfirmModal({
  open,
  onClose,
  onLogoutCurrentDevice,
}: LogoutConfirmModalProps) {
  const { language } = useAppState();
  const isEn = language === 'en';
  const [busyCurrent, setBusyCurrent] = useState(false);
  const [allDevicesNotice, setAllDevicesNotice] = useState(false);

  useEffect(() => {
    if (!open) {
      setBusyCurrent(false);
      setAllDevicesNotice(false);
      return;
    }
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busyCurrent) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, busyCurrent, onClose]);

  if (!open) return null;

  const handleCurrentDevice = async () => {
    if (busyCurrent) return;
    setBusyCurrent(true);
    try {
      await onLogoutCurrentDevice();
      onClose();
    } finally {
      setBusyCurrent(false);
    }
  };

  const handleAllDevices = () => {
    // Do NOT fake global logout by clearing localStorage alone.
    // Real revocation requires Firebase Admin SDK revokeRefreshTokens(uid) on the backend.
    setAllDevicesNotice(true);
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/50 p-0 backdrop-blur-[2px] sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="logout-confirm-title"
      onClick={() => {
        if (!busyCurrent) onClose();
      }}
    >
      <div
        className="animate-sheet-up w-full max-w-[410px] rounded-t-[24px] border border-[#E2E8F0] bg-white px-5 pt-4 pb-6 text-[#0F172A] shadow-2xl sm:rounded-[20px] sm:pt-5 dark:border-[#24395A] dark:bg-[#13223A] dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          aria-hidden="true"
          className="mx-auto mb-3.5 h-1 w-10 rounded-full bg-[#CBD5E1] sm:hidden dark:bg-[#334E73]"
        />

        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-[#FEE2E2] text-[#DC2626] dark:bg-[#EF4444]/20 dark:text-[#F87171]">
              <LogOut className="h-5 w-5" strokeWidth={2} />
            </span>
            <div>
              <h3 id="logout-confirm-title" className="text-[17px] font-bold leading-tight">
                {isEn ? 'Log Out' : 'লগআউট করুন'}
              </h3>
              <p className="mt-0.5 text-[13px] leading-[1.4] text-[#64748B] dark:text-[#94A3B8]">
                {isEn
                  ? 'Which device would you like to log out from?'
                  : 'আপনি কোন ডিভাইস থেকে লগআউট করতে চান?'}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={busyCurrent}
            aria-label={isEn ? 'Close' : 'বন্ধ করুন'}
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0F172A] disabled:opacity-50 dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={2.2} />
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          <button
            type="button"
            onClick={() => void handleCurrentDevice()}
            disabled={busyCurrent}
            className="flex w-full cursor-pointer items-start gap-3 rounded-[14px] border border-[#E2E8F0] bg-[#F8FAFC] p-3.5 text-left transition-colors duration-150 hover:border-[#CBD5E1] hover:bg-[#F1F5F9] active:scale-[0.99] disabled:cursor-default disabled:opacity-65 dark:border-[#2A4266] dark:bg-[#0F1E36] dark:hover:bg-[#172B49]"
          >
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#EBF3FF] text-[#2563EB] dark:bg-[#3B82F6]/20 dark:text-[#60A5FA]">
              <Smartphone className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14.5px] font-semibold leading-[1.3] text-[#0F172A] dark:text-white">
                {busyCurrent
                  ? isEn
                    ? 'Logging out...'
                    : 'লগআউট হচ্ছে...'
                  : isEn
                    ? 'Log out from this device'
                    : 'এই ডিভাইস থেকে লগআউট'}
              </span>
              <span className="mt-1 block text-[12px] leading-[1.45] text-[#64748B] dark:text-[#94A3B8]">
                {isEn
                  ? 'You will only be logged out of this device. Other devices will remain signed in.'
                  : 'শুধুমাত্র বর্তমানে ব্যবহৃত ডিভাইস থেকে লগআউট হবে। অন্যান্য ডিভাইসে অ্যাকাউন্ট লগইন থাকবে।'}
              </span>
            </span>
          </button>

          <button
            type="button"
            onClick={handleAllDevices}
            disabled={busyCurrent}
            className="flex w-full cursor-pointer items-start gap-3 rounded-[14px] border border-[#FECACA] bg-[#FEF2F2]/70 p-3.5 text-left transition-colors duration-150 hover:bg-[#FEE2E2]/80 active:scale-[0.99] disabled:cursor-default disabled:opacity-65 dark:border-[#EF4444]/30 dark:bg-[#EF4444]/10 dark:hover:bg-[#EF4444]/18"
          >
            <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-[10px] bg-[#FEE2E2] text-[#DC2626] dark:bg-[#EF4444]/25 dark:text-[#F87171]">
              <ShieldAlert className="h-[18px] w-[18px]" strokeWidth={2} />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[14.5px] font-semibold leading-[1.3] text-[#DC2626] dark:text-[#F87171]">
                {isEn ? 'Log out from all devices' : 'সব ডিভাইস থেকে লগআউট'}
              </span>
              <span className="mt-1 block text-[12px] leading-[1.45] text-[#7F1D1D]/85 dark:text-[#FCA5A5]/85">
                {isEn
                  ? 'Signs out of all devices logged into this account, including this one.'
                  : 'বর্তমান ডিভাইসসহ একই অ্যাকাউন্টে লগইন থাকা সমস্ত ডিভাইস থেকে লগআউট হবে।'}
              </span>
            </span>
          </button>
        </div>

        {allDevicesNotice && (
          <div
            role="status"
            aria-live="polite"
            className="mt-3 flex items-start gap-2.5 rounded-[12px] border border-[#F59E0B]/40 bg-[#FFFBEB] px-3 py-2.5 text-[12px] leading-[1.48] text-[#92400E] dark:border-[#F59E0B]/30 dark:bg-[#F59E0B]/12 dark:text-[#FDE68A]"
          >
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706] dark:text-[#FBBF24]" strokeWidth={2} />
            <p className="min-w-0 flex-1">
              {isEn
                ? 'All-device logout requires Firebase Admin SDK (revokeRefreshTokens) on a secure backend, which is not configured yet. No devices were logged out and your data is safe.'
                : 'সব ডিভাইস থেকে নিরাপদে লগআউট করার জন্য ব্যাকএন্ডে Firebase Admin SDK (revokeRefreshTokens) সেটআপ প্রয়োজন, যা এখনো কনফিগার করা হয়নি। তাই কোনো ডিভাইস থেকে লগআউট করা হয়নি এবং আপনার তথ্য সম্পূর্ণ নিরাপদ রয়েছে।'}
            </p>
          </div>
        )}

        <button
          type="button"
          onClick={onClose}
          disabled={busyCurrent}
          className="mt-4 min-h-[44px] w-full cursor-pointer rounded-[12px] border border-[#E2E8F0] bg-white px-4 text-[14px] font-semibold text-[#334155] transition-colors hover:bg-[#F8FAFC] active:bg-[#F1F5F9] disabled:opacity-50 dark:border-[#2A4266] dark:bg-[#0F1E36] dark:text-[#E2E8F0] dark:hover:bg-[#172B49]"
        >
          {isEn ? 'Cancel' : 'বাতিল করুন'}
        </button>
      </div>
    </div>
  );
}

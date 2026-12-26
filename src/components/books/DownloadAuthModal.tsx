import { Lock, LogIn, X } from 'lucide-react';
import { useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';

interface DownloadAuthModalProps {
  open: boolean;
  bookTitle?: string;
  onClose: () => void;
}

export function DownloadAuthModal({ open, bookTitle, onClose }: DownloadAuthModalProps) {
  const location = useLocation();

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const returnPath = `${location.pathname}${location.search}`;

  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-[#0B192C]/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
      role="presentation"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="download-auth-modal-title"
        aria-describedby="download-auth-modal-desc"
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-[380px] rounded-[22px] border border-[#E2E8F0] bg-white p-5 text-center shadow-[0_20px_50px_rgba(11,25,44,0.28)] sm:p-6 dark:border-[#24395A] dark:bg-[#102446]"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="বন্ধ করুন"
          className="absolute top-2.5 right-2.5 inline-flex h-11 w-11 items-center justify-center rounded-full text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#0B192C] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
        >
          <X className="h-5 w-5" />
        </button>

        <div className="mx-auto flex h-13 w-13 items-center justify-center rounded-full bg-[#F1F5F9] text-[#64748B] dark:bg-white/10 dark:text-[#C4A56B]">
          <Lock className="h-6 w-6" strokeWidth={2} />
        </div>

        <h2
          id="download-auth-modal-title"
          className="mt-3.5 text-[18px] font-semibold leading-snug text-[#0B192C] dark:text-white"
        >
          ডাউনলোড করতে লগইন করুন
        </h2>

        {bookTitle && (
          <p className="mt-1 truncate text-[12.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
            {bookTitle}
          </p>
        )}

        <p
          id="download-auth-modal-desc"
          className="mt-2.5 text-[14px] leading-[1.65] text-[#334155] dark:text-[#CBD5E1]"
        >
          আপনি আগে রেজিস্ট্রেশন বা লগইন করুন। নাহলে আপনি ডাউনলোড করতে পারবেন না।
        </p>

        <div className="mt-5 flex flex-col gap-2.5">
          <Link
            to="/auth"
            state={{ from: returnPath }}
            onClick={onClose}
            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-full bg-[#102447] px-5 text-[14px] font-semibold text-white shadow-[0_4px_14px_rgba(16,36,71,0.2)] transition-all hover:bg-[#17365D] active:scale-[0.98] dark:bg-[#C4A56B] dark:text-[#0B192C] dark:hover:bg-[#D4B67B]"
          >
            <LogIn className="h-4 w-4 shrink-0" />
            <span>লগইন / রেজিস্ট্রেশন করুন</span>
          </Link>

          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[44px] w-full items-center justify-center rounded-full border border-[#CBD5E1] bg-white px-5 text-[14px] font-medium text-[#475569] transition-colors hover:bg-[#F8FAFC] active:scale-[0.98] dark:border-[#334E73] dark:bg-transparent dark:text-[#CBD5E1] dark:hover:bg-white/5"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}

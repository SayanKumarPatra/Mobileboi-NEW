import { Check, Coffee, Copy, ExternalLink, X } from 'lucide-react';
import { useEffect, useState } from 'react';

export const DONATION_UPI_ID = 'BHARATPE2D0I0H4R5P81095@unitype';
export const DONATION_UPI_DEEP_LINK =
  'upi://pay?pa=BHARATPE2D0I0H4R5P81095%40unitype&pn=Mobile%20Boi&cu=INR&tn=Mobile%20Boi%20Donation';

interface UpiDonationModalProps {
  open: boolean;
  onClose: () => void;
}

export function UpiDonationModal({ open, onClose }: UpiDonationModalProps) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!open) {
      setCopied(false);
      return;
    }
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(DONATION_UPI_ID);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback selection copy for older/restricted browsers
      try {
        const input = document.createElement('input');
        input.value = DONATION_UPI_ID;
        input.style.position = 'fixed';
        input.style.opacity = '0';
        document.body.appendChild(input);
        input.select();
        const ok = document.execCommand('copy');
        document.body.removeChild(input);
        if (ok) {
          setCopied(true);
          window.setTimeout(() => setCopied(false), 2200);
        }
      } catch {
        setCopied(false);
      }
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/55 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="upi-donation-title"
      onClick={onClose}
    >
      <div
        className="w-full max-w-[380px] rounded-[16px] border border-[#E2E8F0] bg-white p-4 text-[#101828] shadow-2xl sm:p-5 dark:border-[#24395A] dark:bg-[#13223A] dark:text-white"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#FEF3C7] text-[#B45309] dark:bg-[#F5C563]/15 dark:text-[#F5C563]">
              <Coffee className="h-4 w-4" strokeWidth={2.1} aria-hidden="true" />
            </span>
            <h2
              id="upi-donation-title"
              className="text-[15.5px] font-bold leading-tight text-[#101828] dark:text-white"
            >
              সরাসরি UPI-তে সহযোগিতা
            </h2>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] text-[#64748B] transition-colors hover:bg-[#F1F5F9] hover:text-[#101828] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-white"
          >
            <X className="h-4 w-4" strokeWidth={2} />
          </button>
        </div>

        <p className="mt-2.5 text-[12.5px] leading-[1.55] text-[#475569] dark:text-[#CBD5E1]">
          UPI অ্যাপ সরাসরি না খুললে নিচের UPI ID কপি করে PhonePe, Google Pay, Paytm অথবা BHIM অ্যাপে নিজের ইচ্ছামতো অনুদান পাঠাতে পারেন।
        </p>

        <div className="mt-3 rounded-[10px] border border-[#E2E8F0] bg-[#F8FAFC] p-2.5 dark:border-[#24395A] dark:bg-[#0B1526]">
          <p className="text-[10.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
            অফিসিয়াল UPI ID (BharatPe)
          </p>
          <div className="mt-1 flex items-center justify-between gap-2">
            <code className="min-w-0 flex-1 break-all font-mono text-[12px] font-semibold text-[#101828] select-all dark:text-[#F8FAFC]">
              {DONATION_UPI_ID}
            </code>
            <button
              type="button"
              onClick={() => void handleCopy()}
              className="inline-flex shrink-0 items-center gap-1 rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[11.5px] font-semibold text-[#112440] transition-colors hover:bg-[#F1F5F9] active:scale-[0.97] dark:border-[#334E73] dark:bg-[#172B49] dark:text-white dark:hover:bg-[#1F375C]"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" strokeWidth={2.2} />
                  <span>কপি হয়েছে</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                  <span>কপি</span>
                </>
              )}
            </button>
          </div>
        </div>

        <p className="mt-2.5 text-[11.5px] leading-[1.45] text-[#64748B] dark:text-[#94A3B8]">
          পেমেন্ট অনুমোদনের আগে আপনার UPI অ্যাপে প্রাপকের নাম যাচাই করে নিন। অনুদানের জন্য কোনো নির্দিষ্ট পরিমাণ নির্ধারিত নেই এবং লগইনের প্রয়োজন নেই।
        </p>

        <div className="mt-3.5 flex items-center gap-2">
          <a
            href={DONATION_UPI_DEEP_LINK}
            className="inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-[9px] border border-[#F5C563]/85 bg-[#10243B] px-3 py-1.5 text-[12.5px] font-semibold text-[#FDE68A] transition-colors hover:bg-[#17304F] active:scale-[0.98]"
          >
            <ExternalLink className="h-3.5 w-3.5 shrink-0" strokeWidth={2} />
            <span>UPI অ্যাপ খুলুন</span>
          </a>
          <button
            type="button"
            onClick={onClose}
            className="inline-flex min-h-[38px] shrink-0 items-center justify-center rounded-[9px] border border-[#CBD5E1] bg-white px-3.5 text-[12.5px] font-medium text-[#475569] transition-colors hover:bg-[#F8FAFC] dark:border-[#334E73] dark:bg-transparent dark:text-[#CBD5E1] dark:hover:bg-white/5"
          >
            বন্ধ করুন
          </button>
        </div>
      </div>
    </div>
  );
}

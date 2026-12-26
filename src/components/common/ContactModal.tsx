import { AlertCircle, Check, Copy, Mail, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';

interface ContactModalProps {
  open: boolean;
  onClose: () => void;
}

const MESSAGE_TYPES = [
  'অভিযোগ',
  'মতামত ও ফিডব্যাক',
  'সমস্যা রিপোর্ট',
  'বইয়ের অনুরোধ',
  'অন্যান্য',
] as const;

const CONTACT_RECIPIENT_EMAIL = 'developerssayan@gmail.com';
const SEPARATOR_LINE = '━━━━━━━━━━━━━━━━━━━━';

function generateRefId(): string {
  const timePart = Date.now().toString(36).toUpperCase().slice(-5);
  let randNum = Math.floor(10 + Math.random() * 90);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    const arr = new Uint8Array(1);
    crypto.getRandomValues(arr);
    randNum = 10 + (arr[0] % 90);
  }
  return `MB-HELP-${timePart}${randNum}`;
}

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall back to execCommand below
  }
  try {
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function ContactModal({ open, onClose }: ContactModalProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [messageType, setMessageType] = useState<string>(MESSAGE_TYPES[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [noticeMsg, setNoticeMsg] = useState('');
  const [refId, setRefId] = useState('');
  const [preparedMailto, setPreparedMailto] = useState('');
  const [preparedFullText, setPreparedFullText] = useState('');
  const [copiedTarget, setCopiedTarget] = useState<'email' | 'message' | null>(null);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleClose = () => {
    setError('');
    setNoticeMsg('');
    setCopiedTarget(null);
    onClose();
  };

  const handleCopy = async (target: 'email' | 'message', text: string) => {
    const ok = await copyTextSafely(text);
    if (ok) {
      setCopiedTarget(target);
      window.setTimeout(() => {
        setCopiedTarget((prev) => (prev === target ? null : prev));
      }, 2200);
    }
  };

  const handleSubmit = (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setNoticeMsg('');
    setCopiedTarget(null);

    const cleanName = name.trim();
    const cleanPhone = phone.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (!cleanName) {
      setError('অনুগ্রহ করে আপনার নাম লিখুন।');
      return;
    }
    if (!cleanPhone && !cleanEmail) {
      setError('মোবাইল নম্বর অথবা ইমেইল ঠিকানার মধ্যে অন্তত একটি দিন।');
      return;
    }
    if (cleanEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('সঠিক ইমেইল ঠিকানা লিখুন।');
      return;
    }
    if (!cleanMessage) {
      setError('অনুগ্রহ করে আপনার বার্তা লিখুন।');
      return;
    }

    const newRefId = generateRefId();
    const submittedAt = new Date().toLocaleString('bn-BD', {
      dateStyle: 'medium',
      timeStyle: 'short',
    });

    const subject = `[MOBILE BOI • সাহায্য] ${messageType} | ${newRefId}`;
    const bodyLines = [
      SEPARATOR_LINE,
      'মোবাইল বই — সহায়তা ও মতামত কেন্দ্র',
      SEPARATOR_LINE,
      '',
      `রেফারেন্স নম্বর: ${newRefId}`,
      '',
      `তারিখ ও সময়: ${submittedAt}`,
      '',
      `পাঠকের নাম: ${cleanName}`,
      '',
      `মোবাইল নম্বর: ${cleanPhone || 'দেওয়া হয়নি'}`,
      '',
      `ইমেইল ঠিকানা: ${cleanEmail || 'দেওয়া হয়নি'}`,
      '',
      `বার্তার ধরন: ${messageType}`,
      '',
      'পাঠকের বার্তা:',
      '',
      cleanMessage,
      '',
      SEPARATOR_LINE,
      'মোবাইল বই',
      'জ্ঞান হোক সবার জন্য উন্মুক্ত।',
      SEPARATOR_LINE,
    ];
    const bodyText = bodyLines.join('\r\n');
    const mailtoUrl = `mailto:${CONTACT_RECIPIENT_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(bodyText)}`;

    setRefId(newRefId);
    setPreparedMailto(mailtoUrl);
    setPreparedFullText(`প্রাপক: ${CONTACT_RECIPIENT_EMAIL}\nবিষয়: ${subject}\n\n${bodyLines.join('\n')}`);
    setNoticeMsg(
      'আপনার বার্তাটি প্রস্তুত হয়েছে। ইমেইল অ্যাপে পাঠান (Send) বাটনে ক্লিক করে বার্তাটি আমাদের কাছে পাঠিয়ে দিন।'
    );

    // Launch default email app via anchor click (works across Android, iOS & Desktop)
    try {
      const link = document.createElement('a');
      link.href = mailtoUrl;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch {
      // If browser blocks programmatic trigger, user still has the direct link & copy buttons below
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#041222]/65 p-0 backdrop-blur-[2px] transition-opacity duration-200 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="footer-contact-title"
      onClick={handleClose}
    >
      <div
        className="w-full max-w-[440px] max-h-[88dvh] overflow-y-auto rounded-t-[20px] bg-[#FFFFFF] p-4 pb-[max(16px,env(safe-area-inset-bottom))] text-[#10243B] transition-all duration-200 sm:rounded-[16px] sm:p-5"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-2">
          <h2 id="footer-contact-title" className="text-[16px] font-bold text-[#10243B]">
            যোগাযোগ করুন
          </h2>
          <button
            type="button"
            onClick={handleClose}
            aria-label="বন্ধ করুন"
            className="inline-flex h-11 w-11 -mr-2 items-center justify-center rounded-full text-[#475569] transition-colors duration-150 hover:bg-[#F1F5F9] hover:text-[#10243B]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-2.5" noValidate>
          {noticeMsg && (
            <div
              role="status"
              className="rounded-[8px] border border-[#2563EB]/25 bg-[#EFF6FF] px-3 py-2.5 text-[12.5px] leading-[1.5] text-[#1E3A8A]"
            >
              <div className="flex items-start gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-[#2563EB]" aria-hidden="true" />
                <div className="min-w-0 flex-1">
                  <p className="font-medium">{noticeMsg}</p>
                  {refId && (
                    <p className="mt-1 text-[11.5px] font-semibold text-[#10243B]">
                      রেফারেন্স নম্বর: {refId}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-2.5 flex flex-wrap gap-2">
                {preparedMailto && (
                  <a
                    href={preparedMailto}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] bg-[#10243B] px-3 py-1.5 text-[12px] font-semibold text-white transition-colors hover:bg-[#193659]"
                  >
                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    <span>ইমেইল অ্যাপ খুলুন</span>
                  </a>
                )}

                <button
                  type="button"
                  onClick={() => void handleCopy('email', CONTACT_RECIPIENT_EMAIL)}
                  className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#10243B] transition-colors hover:bg-[#F8FAFC]"
                >
                  {copiedTarget === 'email' ? (
                    <Check className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
                  ) : (
                    <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  )}
                  <span>{copiedTarget === 'email' ? 'ইমেইল কপি হয়েছে' : 'ইমেইল কপি করুন'}</span>
                </button>

                {preparedFullText && (
                  <button
                    type="button"
                    onClick={() => void handleCopy('message', preparedFullText)}
                    className="inline-flex min-h-[36px] items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 py-1.5 text-[12px] font-semibold text-[#10243B] transition-colors hover:bg-[#F8FAFC]"
                  >
                    {copiedTarget === 'message' ? (
                      <Check className="h-3.5 w-3.5 shrink-0 text-[#15803D]" aria-hidden="true" />
                    ) : (
                      <Copy className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    )}
                    <span>{copiedTarget === 'message' ? 'বার্তা কপি হয়েছে' : 'বার্তা কপি করুন'}</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[8px] border border-[#DC2626]/25 bg-[#FEE2E2]/70 px-3 py-2 text-[12.5px] leading-[1.45] text-[#991B1B]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{error}</p>
            </div>
          )}

          <div>
            <label htmlFor="fc-name" className="mb-1 block text-[12.5px] font-semibold text-[#10243B]">
              আপনার নাম <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="fc-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="আপনার পূর্ণ নাম লিখুন"
              className="h-[44px] w-full rounded-[8px] border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-[14px] text-[#10243B] placeholder:text-[#64748B] focus:border-[#10243B] focus:bg-white focus:outline-none"
            />
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
            <div>
              <label htmlFor="fc-phone" className="mb-1 block text-[12.5px] font-semibold text-[#10243B]">
                মোবাইল নম্বর
              </label>
              <input
                id="fc-phone"
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="মোবাইল নম্বর"
                className="h-[44px] w-full rounded-[8px] border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-[14px] text-[#10243B] placeholder:text-[#64748B] focus:border-[#10243B] focus:bg-white focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="fc-email" className="mb-1 block text-[12.5px] font-semibold text-[#10243B]">
                ইমেইল ঠিকানা
              </label>
              <input
                id="fc-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ইমেইল ঠিকানা"
                className="h-[44px] w-full rounded-[8px] border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-[14px] text-[#10243B] placeholder:text-[#64748B] focus:border-[#10243B] focus:bg-white focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="fc-type" className="mb-1 block text-[12.5px] font-semibold text-[#10243B]">
              বার্তার ধরন
            </label>
            <select
              id="fc-type"
              value={messageType}
              onChange={(e) => setMessageType(e.target.value)}
              className="h-[44px] w-full rounded-[8px] border border-[#CBD5E1] bg-[#F8FAFC] px-3 text-[14px] text-[#10243B] focus:border-[#10243B] focus:bg-white focus:outline-none"
            >
              {MESSAGE_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="fc-message" className="mb-1 block text-[12.5px] font-semibold text-[#10243B]">
              আপনার বার্তা <span className="text-[#DC2626]">*</span>
            </label>
            <textarea
              id="fc-message"
              required
              rows={3}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="আপনার বার্তা বা মতামত বিস্তারিত লিখুন"
              className="min-h-[84px] w-full resize-y rounded-[8px] border border-[#CBD5E1] bg-[#F8FAFC] px-3 py-2.5 text-[14px] text-[#10243B] placeholder:text-[#64748B] focus:border-[#10243B] focus:bg-white focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="inline-flex h-[44px] w-full items-center justify-center rounded-[8px] bg-[#10243B] px-4 text-[14.5px] font-semibold text-white transition-all duration-150 hover:bg-[#193659] active:scale-[0.98]"
          >
            জমা দিন
          </button>
        </form>
      </div>
    </div>
  );
}

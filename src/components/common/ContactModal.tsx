import { AlertCircle, Mail, X } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { useSiteSettings } from '../../hooks/useSiteSettings.tsx';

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

export function ContactModal({ open, onClose }: ContactModalProps) {
  const { settings } = useSiteSettings();
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [messageType, setMessageType] = useState<string>(MESSAGE_TYPES[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');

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

    setSubmitting(true);
    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          phone: cleanPhone,
          email: cleanEmail,
          messageType,
          message: cleanMessage,
        }),
      });
      if (!response.ok) {
        throw new Error('BACKEND_UNAVAILABLE');
      }
    } catch {
      setError(
        'এই মুহূর্তে ফর্মের মাধ্যমে বার্তা পাঠানোর সার্ভার সংযোগ চালু নেই। তাই আপনার বার্তাটি জমা হয়নি।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[100] flex items-end justify-center bg-[#041222]/65 p-0 backdrop-blur-[2px] transition-opacity duration-200 sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="footer-contact-title"
      onClick={onClose}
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
            onClick={onClose}
            aria-label="বন্ধ করুন"
            className="inline-flex h-11 w-11 -mr-2 items-center justify-center rounded-full text-[#475569] transition-colors duration-150 hover:bg-[#F1F5F9] hover:text-[#10243B]"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={(e) => void handleSubmit(e)} className="space-y-2.5" noValidate>
          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[8px] border border-[#DC2626]/25 bg-[#FEE2E2]/70 px-3 py-2 text-[12.5px] leading-[1.45] text-[#991B1B]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div className="min-w-0">
                <p>{error}</p>
                {settings.contactEmail && (
                  <a
                    href={`mailto:${settings.contactEmail}`}
                    className="mt-1 inline-flex items-center gap-1 font-semibold text-[#10243B] underline underline-offset-2"
                  >
                    <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{settings.contactEmail}</span>
                  </a>
                )}
              </div>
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
            disabled={submitting}
            className="inline-flex h-[44px] w-full items-center justify-center rounded-[8px] bg-[#10243B] px-4 text-[14.5px] font-semibold text-white transition-all duration-150 hover:bg-[#193659] active:scale-[0.98] disabled:opacity-60"
          >
            {submitting ? 'জমা হচ্ছে...' : 'জমা দিন'}
          </button>
        </form>
      </div>
    </div>
  );
}

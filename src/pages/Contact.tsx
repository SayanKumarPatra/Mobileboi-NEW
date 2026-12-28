import { AlertCircle, Check, Copy, Mail, Send, Shield } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { InfoPageLayout } from '../components/legal/InfoPageLayout.tsx';

const CONTACT_EMAIL = 'developerssayan@gmail.com';

const CONTACT_SUBJECTS = [
  'কপিরাইট সংক্রান্ত অভিযোগ',
  'কোনো বই অপসারণের আবেদন',
  'নতুন বই যুক্ত করার অনুরোধ',
  'ভুল তথ্য সংশোধন',
  'বই পড়া বা ডাউনলোডের সমস্যা',
  'অ্যাকাউন্ট ও Login সংক্রান্ত সমস্যা',
  'ব্যক্তিগত তথ্য বা অ্যাকাউন্ট মুছে ফেলার আবেদন',
  'পরামর্শ ও অন্যান্য বিষয়',
] as const;

async function copyTextSafely(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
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

export function Contact() {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState<string>(CONTACT_SUBJECTS[0]);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [preparedMailto, setPreparedMailto] = useState('');
  const [preparedNotice, setPreparedNotice] = useState('');
  const [copiedTarget, setCopiedTarget] = useState<'email' | null>(null);

  const handleCopyEmail = async () => {
    const ok = await copyTextSafely(CONTACT_EMAIL);
    if (ok) {
      setCopiedTarget('email');
      window.setTimeout(() => setCopiedTarget(null), 2200);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setPreparedNotice('');

    const cleanName = name.trim();
    const cleanEmail = email.trim();
    const cleanMessage = message.trim();

    if (!cleanName) {
      setError('অনুগ্রহ করে আপনার নাম লিখুন।');
      return;
    }
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('অনুগ্রহ করে সঠিক ইমেইল ঠিকানা লিখুন।');
      return;
    }
    if (!cleanMessage) {
      setError('অনুগ্রহ করে আপনার বার্তা লিখুন।');
      return;
    }

    const emailSubject = `[মোবাইল বই] ${subject}`;
    const emailBody = [
      `নাম: ${cleanName}`,
      `ইমেইল: ${cleanEmail}`,
      `যোগাযোগের বিষয়: ${subject}`,
      '',
      'বার্তা:',
      cleanMessage,
    ].join('\r\n');

    const mailtoHref = `mailto:${CONTACT_EMAIL}?subject=${encodeURIComponent(emailSubject)}&body=${encodeURIComponent(emailBody)}`;
    setPreparedMailto(mailtoHref);
    setPreparedNotice(
      'আপনার বার্তাটি প্রস্তুত হয়েছে। অনুগ্রহ করে আপনার ইমেইল অ্যাপ থেকে বার্তাটি পাঠিয়ে দিন।'
    );

    try {
      const anchor = document.createElement('a');
      anchor.href = mailtoHref;
      anchor.style.display = 'none';
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
    } catch {
      // User can still tap the prepared email link below
    }
  };

  return (
    <InfoPageLayout
      icon={Mail}
      title="যোগাযোগ করুন"
      pageTitle="যোগাযোগ করুন"
      description="কোনো প্রশ্ন, অভিযোগ, প্রযুক্তিগত সমস্যা, বইয়ের অনুরোধ অথবা কপিরাইট সংক্রান্ত আপত্তি থাকলে নির্দ্বিধায় আমাদের সঙ্গে যোগাযোগ করুন।"
      footerNav={[
        { to: '/about', label: 'আমাদের সম্পর্কে' },
        { to: '/privacy-policy', label: 'গোপনীয়তা নীতি' },
        { to: '/terms-and-conditions', label: 'ব্যবহারের শর্তাবলী' },
      ]}
    >
      <section>
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          আপনার কথা আমাদের কাছে গুরুত্বপূর্ণ
        </h2>
        <p>
          কোনো প্রশ্ন, অভিযোগ, প্রযুক্তিগত সমস্যা, বইয়ের অনুরোধ অথবা কপিরাইট সংক্রান্ত আপত্তি রয়েছে? নির্দ্বিধায় আমাদের সঙ্গে যোগাযোগ করুন। আপনার মতামত আমাদের এই প্ল্যাটফর্মকে আরও উন্নত করতে সাহায্য করবে।
        </p>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          সরাসরি ইমেইল করুন
        </h2>
        <div className="flex flex-wrap items-center gap-2.5">
          <a
            href={`mailto:${CONTACT_EMAIL}`}
            className="break-all font-mono text-[15px] font-semibold text-[#10243B] underline decoration-[#CBD5E1] underline-offset-4 hover:decoration-current sm:text-[16px] dark:text-[#F4C542] dark:decoration-[#334E73]"
          >
            {CONTACT_EMAIL}
          </a>
          <button
            type="button"
            onClick={() => void handleCopyEmail()}
            className="inline-flex min-h-[34px] items-center gap-1.5 rounded-[8px] border border-[#CBD5E1] bg-white px-2.5 py-1 text-[12.5px] font-medium text-[#10243B] transition-colors hover:bg-[#F1F5F9] dark:border-[#334E73] dark:bg-[#13223A] dark:text-[#F1F5F9] dark:hover:bg-[#1C3050]"
          >
            {copiedTarget === 'email' ? (
              <>
                <Check className="h-3.5 w-3.5 text-[#059669] dark:text-[#34D399]" strokeWidth={2.2} />
                <span>কপি হয়েছে</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" strokeWidth={2} />
                <span>কপি করুন</span>
              </>
            )}
          </button>
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          কী বিষয়ে যোগাযোগ করতে পারেন?
        </h2>
        <ul className="list-disc space-y-1 pl-5">
          {CONTACT_SUBJECTS.map((item) => (
            <li key={item}>{item}।</li>
          ))}
        </ul>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-2 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          যোগাযোগের ফর্ম
        </h2>

        <form onSubmit={handleSubmit} className="max-w-[600px] space-y-3" noValidate>
          {preparedNotice && (
            <div
              role="status"
              className="rounded-[10px] border border-[#2563EB]/25 bg-[#EFF6FF] px-4 py-3 text-[14px] leading-[1.6] text-[#1E3A8A] dark:border-[#60A5FA]/30 dark:bg-[#1E3A5F]/40 dark:text-[#DBEAFE]"
            >
              <p className="font-medium">{preparedNotice}</p>
              {preparedMailto && (
                <a
                  href={preparedMailto}
                  className="mt-2 inline-flex min-h-[38px] items-center gap-1.5 rounded-[8px] bg-[#10243B] px-3.5 py-1.5 text-[13px] font-semibold text-white transition-colors hover:bg-[#1B385C] dark:bg-[#F4C542] dark:text-[#0B1526]"
                >
                  <Mail className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>ইমেইল অ্যাপ খুলুন</span>
                </a>
              )}
            </div>
          )}

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-[10px] border border-[#DC2626]/25 bg-[#FEE2E2]/70 px-3.5 py-2.5 text-[14px] leading-[1.5] text-[#991B1B] dark:border-[#F87171]/35 dark:bg-[#7F1D1D]/30 dark:text-[#FECACA]"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <p>{error}</p>
            </div>
          )}

          <div>
            <label
              htmlFor="contact-name"
              className="mb-1 block text-[14px] font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              আপনার নাম <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="contact-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="আপনার পূর্ণ নাম লিখুন"
              className="h-[46px] w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[15px] text-[#0B192C] placeholder:text-[#64748B] focus:border-[#10243B] focus:outline-none dark:border-[#334E73] dark:bg-[#13223A] dark:text-[#F1F5F9] dark:placeholder:text-[#94A3B8] dark:focus:border-[#F4C542]"
            />
          </div>

          <div>
            <label
              htmlFor="contact-email"
              className="mb-1 block text-[14px] font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              আপনার ইমেইল <span className="text-[#DC2626]">*</span>
            </label>
            <input
              id="contact-email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="example@email.com"
              className="h-[46px] w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[15px] text-[#0B192C] placeholder:text-[#64748B] focus:border-[#10243B] focus:outline-none dark:border-[#334E73] dark:bg-[#13223A] dark:text-[#F1F5F9] dark:placeholder:text-[#94A3B8] dark:focus:border-[#F4C542]"
            />
          </div>

          <div>
            <label
              htmlFor="contact-subject"
              className="mb-1 block text-[14px] font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              যোগাযোগের বিষয়
            </label>
            <select
              id="contact-subject"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              className="h-[46px] w-full rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 text-[15px] text-[#0B192C] focus:border-[#10243B] focus:outline-none dark:border-[#334E73] dark:bg-[#13223A] dark:text-[#F1F5F9] dark:focus:border-[#F4C542]"
            >
              {CONTACT_SUBJECTS.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="contact-message"
              className="mb-1 block text-[14px] font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              আপনার বার্তা <span className="text-[#DC2626]">*</span>
            </label>
            <textarea
              id="contact-message"
              required
              rows={5}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="আপনার প্রশ্ন, পরামর্শ বা অভিযোগ বিস্তারিত লিখুন..."
              className="min-h-[120px] w-full resize-y rounded-[10px] border border-[#CBD5E1] bg-white px-3.5 py-2.5 text-[15px] leading-[1.6] text-[#0B192C] placeholder:text-[#64748B] focus:border-[#10243B] focus:outline-none dark:border-[#334E73] dark:bg-[#13223A] dark:text-[#F1F5F9] dark:placeholder:text-[#94A3B8] dark:focus:border-[#F4C542]"
            />
          </div>

          <button
            type="submit"
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-[10px] bg-[#10243B] px-6 py-2.5 text-[15px] font-semibold text-white transition-colors hover:bg-[#1B385C] active:scale-[0.98] dark:bg-[#F4C542] dark:text-[#0B1526] dark:hover:bg-[#E2B330]"
          >
            <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>বার্তা পাঠান</span>
          </button>
        </form>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-1 flex items-center gap-1.5 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          <Shield
            className="h-[18px] w-[18px] shrink-0 text-[#10243B] dark:text-[#F4C542]"
            strokeWidth={2}
            aria-hidden="true"
          />
          <span>কপিরাইট সংক্রান্ত বিশেষ বার্তা</span>
        </h2>
        <div className="space-y-1.5">
          <p>
            আমাদের ওয়েবসাইটে প্রকাশিত কোনো বই নিয়ে আপনার আপত্তি থাকলে অনুগ্রহ করে বইটির নাম এবং সমস্যাটি উল্লেখ করে আমাদের জানান।
          </p>
          <p>
            আমরা আপনার অভিযোগকে যথাযথ গুরুত্ব দেব এবং প্রয়োজনীয় ব্যবস্থা যত দ্রুত সম্ভব গ্রহণ করব। আমাদের উদ্দেশ্য শিক্ষা ও জ্ঞানের প্রসার ঘটানো, কারও অধিকার ক্ষুণ্ণ করা নয়।
          </p>
        </div>
      </section>

      <section className="border-t border-[#E2E8F0] pt-4 dark:border-[#24395A]">
        <h2 className="mb-0.5 text-[17.5px] font-bold leading-[1.35] text-[#0B192C] sm:text-[19px] dark:text-[#F1F5F9]">
          আমাদের সঙ্গে থাকার জন্য ধন্যবাদ।
        </h2>
        <p className="font-semibold text-[#10243B] dark:text-[#F4C542]">
          ধন্যবাদ · Thanks · شکریہ · धन्यवाद
        </p>
      </section>
    </InfoPageLayout>
  );
}

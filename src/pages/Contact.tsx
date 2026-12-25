import { AtSign, Check, Copy, ExternalLink, Globe, Mail, PlayCircle, Send } from 'lucide-react';
import { useState } from 'react';
import { useSiteSettings } from '../hooks/useSiteSettings.tsx';
import { isSafeHttpUrl } from '../utils/format.ts';

export function Contact() {
  const { settings } = useSiteSettings();
  const [copied, setCopied] = useState(false);

  const handleCopyEmail = async () => {
    if (!settings.contactEmail) return;
    try {
      await navigator.clipboard.writeText(settings.contactEmail);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  const socialLinks = [
    { label: 'Facebook পেজ', url: settings.facebookUrl, icon: Globe },
    { label: 'YouTube চ্যানেল', url: settings.youtubeUrl, icon: PlayCircle },
    { label: 'X (Twitter)', url: settings.twitterUrl, icon: AtSign },
  ].filter((item) => isSafeHttpUrl(item.url));

  return (
    <div className="mx-auto max-w-[900px] px-4 py-8 sm:px-6 sm:py-12">
      <div className="max-w-2xl">
        <h1 className="text-[28px] font-bold tracking-[-0.015em] text-[#0B192C] dark:text-[#F1F5F9] sm:text-[36px]">
          যোগাযোগ
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
          যেকোনো প্রশ্ন, বইয়ের পরামর্শ বা কপিরাইট সংক্রান্ত তথ্যের জন্য আমাদের সাথে সরাসরি যোগাযোগ করুন।
        </p>
      </div>

      <div
        className={`mt-8 grid grid-cols-1 gap-6 ${settings.contactEmail ? 'md:grid-cols-2' : ''}`}
      >
        {/* Official Email Card (shown only when configured) */}
        {settings.contactEmail && (
          <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-7">
            <div className="flex items-start gap-4">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#102447]/10 text-[#102447] dark:bg-[#C4A46B]/20 dark:text-[#C4A46B]">
                <Mail className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">
                  অফিশিয়াল ইমেইল
                </h2>
                <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">সাধারণ জিজ্ঞাসা ও সহায়তা</p>
              </div>
            </div>

            <div className="mt-5 flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 py-2.5 dark:border-[#253B5E] dark:bg-[#0B1526]">
              <span className="truncate font-mono text-[13px] font-medium text-[#0B192C] dark:text-[#F1F5F9]">
                {settings.contactEmail}
              </span>
              <button
                type="button"
                onClick={() => void handleCopyEmail()}
                aria-label="ইমেইল কপি করুন"
                className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#64748B] transition-colors hover:bg-white hover:text-[#102447] dark:text-[#94A3B8] dark:hover:bg-white/10 dark:hover:text-[#C4A46B]"
              >
                {copied ? (
                  <Check className="h-4 w-4 text-[#102447] dark:text-[#C4A46B]" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </button>
            </div>

            <a
              href={`mailto:${settings.contactEmail}`}
              className="mt-4 inline-flex min-h-[46px] w-full items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#17365D]"
            >
              <Send className="h-4 w-4" />
              <span>ইমেইল পাঠান</span>
            </a>
          </section>
        )}

        {/* Social Media Links */}
        <section className="rounded-2xl border border-[#E2E8F0] bg-white p-6 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-7">
          <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">সোশ্যাল মিডিয়া</h2>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            নতুন বইয়ের আপডেট পেতে যুক্ত থাকুন
          </p>

          <div className="mt-5 space-y-3">
            {socialLinks.length > 0 ? (
              socialLinks.map((item) => {
                const Icon = item.icon;
                return (
                  <a
                    key={item.label}
                    href={item.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex min-h-[48px] items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-3 text-sm font-semibold text-[#0B192C] transition-colors hover:border-[#102447] hover:bg-white dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9] dark:hover:border-[#C4A46B]"
                  >
                    <span className="inline-flex items-center gap-3">
                      <Icon className="h-4 w-4 text-[#102447] dark:text-[#C4A46B]" />
                      <span>{item.label}</span>
                    </span>
                    <ExternalLink className="h-4 w-4 text-[#64748B] dark:text-[#94A3B8]" />
                  </a>
                );
              })
            ) : (
              <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
                কোনো সোশ্যাল মিডিয়া লিংক এখনো যুক্ত করা হয়নি।
              </p>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}

import { Megaphone, Save, ShieldAlert } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { AdSlot } from '../components/common/AdSlot.tsx';
import { fetchAdminAds, updateAdminAds } from '../services/api.ts';
import type { AdSlotConfig } from '../types/index.ts';

const DEFAULT_ADS: AdSlotConfig = {
  enabled: false,
  homeBelowBanner: false,
  homeMidFeed: false,
  exploreFeed: false,
  bookDetailsBottom: false,
  providerName: '',
  adLabel: 'বিজ্ঞাপন',
  adTitle: '',
  adDescription: '',
  adTargetUrl: '',
};

export function AdManagement() {
  const [ads, setAds] = useState<AdSlotConfig>(DEFAULT_ADS);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchAdminAds();
        if (active) setAds({ ...DEFAULT_ADS, ...data });
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'বিজ্ঞাপন সেটিংস লোড করা যায়নি।');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setError('');
    setSuccess('');
    try {
      const updated = await updateAdminAds(ads);
      setAds(updated);
      setSuccess('বিজ্ঞাপন কনফিগারেশন সংরক্ষিত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সংরক্ষণ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
      </div>
    );
  }

  const inputClass =
    'mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 text-sm text-[#0B192C] focus:border-[#102447] focus:bg-white focus:outline-none dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]';

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102447] text-white">
          <Megaphone className="h-5 w-5 text-[#C4A46B]" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9] sm:text-[28px]">
            বিজ্ঞাপন নিয়ন্ত্রণ
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            ডিফল্টভাবে সকল বিজ্ঞাপন বন্ধ রাখা হয়েছে
          </p>
        </div>
      </div>

      {/* Policy Guardrail */}
      <div className="mt-5 flex items-start gap-3 rounded-2xl border border-[#C4A46B]/40 bg-[#C4A46B]/10 p-4 text-sm text-[#5C4421] dark:text-[#E5CA97]">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
        <p className="leading-relaxed">
          পাঠকের অভিজ্ঞতা সুরক্ষিত রাখতে PDF রিডার, স্প্ল্যাশ স্ক্রিন, ওয়েলকাম, লগইন/সাইন-আপ, ডাউনলোড বাটন এবং বটম নেভিগেশনে কখনোই বিজ্ঞাপন দেখানো হবে না।
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-6"
      >
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-3 text-sm text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]"
          >
            {error}
          </div>
        )}
        {success && (
          <div
            role="status"
            className="rounded-xl border border-emerald-600/25 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-900/25 dark:text-emerald-300"
          >
            {success}
          </div>
        )}

        {/* Master Switch */}
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-[#102447] p-4 text-white">
          <div>
            <p className="text-sm font-bold">সিস্টেমে বিজ্ঞাপন চালু করুন</p>
            <p className="text-xs text-white/75">
              বন্ধ থাকলে সাইটের কোথাও কোনো বিজ্ঞাপন দেখাবে না
            </p>
          </div>
          <input
            type="checkbox"
            checked={ads.enabled}
            onChange={(e) => setAds((prev) => ({ ...prev, enabled: e.target.checked }))}
            className="h-5 w-5 shrink-0 accent-[#C4A46B]"
          />
        </label>

        {/* Slot Toggles */}
        <div className="space-y-2.5">
          <h2 className="text-sm font-bold text-[#0B192C] dark:text-[#F1F5F9]">
            অনুমোদিত প্লেসমেন্টসমূহ
          </h2>
          {(
            [
              { key: 'homeBelowBanner', label: 'হোম পেজ — ব্যানারের নিচে' },
              { key: 'homeMidFeed', label: 'হোম পেজ — বই তালিকার মাঝে' },
              { key: 'exploreFeed', label: 'এক্সপ্লোর ও সার্চ পেজ' },
              { key: 'bookDetailsBottom', label: 'বই বিস্তারিত পেজের নিচে' },
            ] as const
          ).map((slot) => (
            <label
              key={slot.key}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-3 dark:border-[#253B5E] dark:bg-[#0B1526]"
            >
              <span className="text-sm font-medium text-[#0B192C] dark:text-[#F1F5F9]">
                {slot.label}
              </span>
              <input
                type="checkbox"
                checked={ads[slot.key]}
                onChange={(e) => setAds((prev) => ({ ...prev, [slot.key]: e.target.checked }))}
                className="h-4 w-4 accent-[#102447]"
              />
            </label>
          ))}
        </div>

        {/* Ad Content Fields */}
        <div className="grid grid-cols-1 gap-4 border-t border-[#E2E8F0] pt-4 dark:border-[#253B5E] sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              প্রোভাইডার নাম
            </label>
            <input
              type="text"
              value={ads.providerName}
              onChange={(e) => setAds((prev) => ({ ...prev, providerName: e.target.value }))}
              placeholder="স্পনসর / অ্যাড নেটওয়ার্ক"
              className={inputClass}
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              লেবেল
            </label>
            <input
              type="text"
              value={ads.adLabel}
              onChange={(e) => setAds((prev) => ({ ...prev, adLabel: e.target.value }))}
              placeholder="বিজ্ঞাপন"
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              বিজ্ঞাপনের শিরোনাম
            </label>
            <input
              type="text"
              value={ads.adTitle}
              onChange={(e) => setAds((prev) => ({ ...prev, adTitle: e.target.value }))}
              placeholder="সংক্ষিপ্ত শিরোনাম লিখুন"
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              বিবরণ
            </label>
            <input
              type="text"
              value={ads.adDescription}
              onChange={(e) => setAds((prev) => ({ ...prev, adDescription: e.target.value }))}
              placeholder="এক লাইনে বিজ্ঞাপনের বিবরণ"
              className={inputClass}
            />
          </div>
          <div className="sm:col-span-2">
            <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              লিংক URL (https://)
            </label>
            <input
              type="url"
              value={ads.adTargetUrl}
              onChange={(e) => setAds((prev) => ({ ...prev, adTargetUrl: e.target.value }))}
              placeholder="https://example.com"
              className={`${inputClass} font-mono text-xs`}
            />
          </div>
        </div>

        {/* Live Preview */}
        {ads.enabled && ads.adTitle.trim() && (
          <div className="border-t border-[#E2E8F0] pt-4 dark:border-[#253B5E]">
            <p className="mb-2 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
              প্রিভিউ
            </p>
            <AdSlot
              ads={{ ...ads, homeBelowBanner: true }}
              placement="homeBelowBanner"
            />
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'বিজ্ঞাপন সেটিংস সংরক্ষণ করুন'}</span>
        </button>
      </form>
    </div>
  );
}

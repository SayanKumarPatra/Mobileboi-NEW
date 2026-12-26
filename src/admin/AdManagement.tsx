import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ImagePlus,
  Link2,
  Megaphone,
  Pencil,
  Save,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react';
import { ConfirmDialog } from '../components/common/ConfirmDialog.tsx';
import { fetchAdminAds, updateAdminAds } from '../services/api.ts';
import type { AdSlotConfig, AdvertisementItem } from '../types/index.ts';
import { isSafeHttpUrl, toBengaliNumber } from '../utils/format.ts';
import { compressImageToDataUrl, formatFileSizeLabel } from '../utils/mediaUpload.ts';

const DEFAULT_ADS: AdSlotConfig = {
  enabled: false,
  homeBelowBanner: true,
  homeMidFeed: false,
  exploreFeed: false,
  bookDetailsBottom: false,
  items: [],
};

const PLACEMENTS = [
  { key: 'homeBelowBanner', label: 'হোম পেজ — ব্যানারের নিচে' },
  { key: 'homeMidFeed', label: 'হোম পেজ — বই তালিকার মাঝে' },
  { key: 'exploreFeed', label: 'এক্সপ্লোর ও সার্চ পেজ' },
  { key: 'bookDetailsBottom', label: 'বই বিস্তারিত পেজের নিচে' },
] as const;

export function AdManagement() {
  const [config, setConfig] = useState<AdSlotConfig>(DEFAULT_ADS);
  const [loading, setLoading] = useState(true);
  const [savingSettings, setSavingSettings] = useState(false);
  const [savingAd, setSavingAd] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // Simple 2-field Add/Edit Form state (Image Upload + Destination URL only)
  const [editingId, setEditingId] = useState<string | null>(null);
  const [imageUrl, setImageUrl] = useState('');
  const [imageMeta, setImageMeta] = useState('');
  const [processingImage, setProcessingImage] = useState(false);
  const [uploadStage, setUploadStage] = useState('');
  const [destinationUrl, setDestinationUrl] = useState('');
  const [adToDelete, setAdToDelete] = useState<AdvertisementItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchAdminAds();
        if (active) setConfig({ ...DEFAULT_ADS, ...data });
      } catch (err) {
        if (active) {
          setError(err instanceof Error ? err.message : 'বিজ্ঞাপন তথ্য লোড করা যায়নি।');
        }
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  const resetForm = () => {
    setEditingId(null);
    setImageUrl('');
    setImageMeta('');
    setDestinationUrl('');
    setUploadStage('');
  };

  const persistConfig = async (nextConfig: AdSlotConfig, successMessage: string) => {
    setError('');
    setSuccess('');
    const saved = await updateAdminAds(nextConfig);
    setConfig(saved);
    setSuccess(successMessage);
    return saved;
  };

  const handleImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    setError('');
    setSuccess('');
    setProcessingImage(true);
    setUploadStage('ছবি প্রস্তুত হচ্ছে...');
    try {
      const result = await compressImageToDataUrl(file, {
        maxWidth: 1200,
        maxHeight: 280,
        quality: 0.86,
        onProgress: (_pct, stage) => setUploadStage(stage),
      });
      setImageUrl(result.dataUrl);
      setImageMeta(
        `${result.width}×${result.height} px · ${formatFileSizeLabel(result.sizeBytes)} · ${result.format.toUpperCase()}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ছবিটি প্রসেস করা যায়নি।');
    } finally {
      setProcessingImage(false);
      setUploadStage('');
    }
  };

  const handleSaveAd = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const cleanImg = imageUrl.trim();
    const cleanUrl = destinationUrl.trim();

    if (!cleanImg) {
      setError('অনুগ্রহ করে বিজ্ঞাপনের ইমেজ আপলোড করুন।');
      return;
    }
    if (!cleanUrl || !isSafeHttpUrl(cleanUrl)) {
      setError('বৈধ Destination URL দিন (http:// বা https:// দিয়ে শুরু হতে হবে)।');
      return;
    }

    setSavingAd(true);
    try {
      const nowIso = new Date().toISOString();
      let nextItems: AdvertisementItem[];
      if (editingId) {
        nextItems = config.items.map((item) =>
          item.id === editingId
            ? {
                ...item,
                imageUrl: cleanImg,
                destinationUrl: cleanUrl,
                updatedAt: nowIso,
              }
            : item
        );
      } else {
        const newAd: AdvertisementItem = {
          id: `ad-${Date.now()}`,
          imageUrl: cleanImg,
          destinationUrl: cleanUrl,
          active: true,
          orderIndex: config.items.length,
          createdAt: nowIso,
          updatedAt: nowIso,
        };
        nextItems = [...config.items, newAd];
      }

      const nextConfig: AdSlotConfig = {
        ...config,
        enabled: editingId ? config.enabled : true,
        homeBelowBanner:
          editingId ||
          config.homeBelowBanner ||
          config.homeMidFeed ||
          config.exploreFeed ||
          config.bookDetailsBottom
            ? config.homeBelowBanner
            : true,
        items: nextItems,
      };

      await persistConfig(
        nextConfig,
        editingId ? 'বিজ্ঞাপনটি সফলভাবে আপডেট করা হয়েছে।' : 'নতুন বিজ্ঞাপন সফলভাবে সংরক্ষিত হয়েছে।'
      );
      resetForm();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বিজ্ঞাপন সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingAd(false);
    }
  };

  const handleToggleSettings = async (patch: Partial<Omit<AdSlotConfig, 'items'>>) => {
    setSavingSettings(true);
    try {
      await persistConfig(
        { ...config, ...patch },
        'বিজ্ঞাপন প্লেসমেন্ট সেটিংস সংরক্ষিত হয়েছে।'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সেটিংস সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingSettings(false);
    }
  };

  const handleStartEdit = (ad: AdvertisementItem) => {
    setEditingId(ad.id);
    setImageUrl(ad.imageUrl);
    setImageMeta('বিদ্যমান ইমেজ সংযুক্ত');
    setDestinationUrl(ad.destinationUrl);
    setError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleToggleAdActive = async (ad: AdvertisementItem) => {
    const nowIso = new Date().toISOString();
    const nextItems = config.items.map((item) =>
      item.id === ad.id ? { ...item, active: !item.active, updatedAt: nowIso } : item
    );
    try {
      await persistConfig(
        { ...config, items: nextItems },
        !ad.active ? 'বিজ্ঞাপনটি চালু করা হয়েছে।' : 'বিজ্ঞাপনটি বন্ধ করা হয়েছে।'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'স্ট্যাটাস পরিবর্তন করা যায়নি।');
    }
  };

  const handleMoveAd = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= config.items.length) return;
    const nextItems = [...config.items];
    const [moved] = nextItems.splice(index, 1);
    nextItems.splice(target, 0, moved);
    const reindexed = nextItems.map((item, idx) => ({ ...item, orderIndex: idx }));
    try {
      await persistConfig({ ...config, items: reindexed }, 'বিজ্ঞাপনের ক্রম আপডেট হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ক্রম পরিবর্তন করা যায়নি।');
    }
  };

  const handleConfirmDelete = async () => {
    if (!adToDelete) return;
    setDeleting(true);
    try {
      const nextItems = config.items
        .filter((item) => item.id !== adToDelete.id)
        .map((item, idx) => ({ ...item, orderIndex: idx }));
      await persistConfig({ ...config, items: nextItems }, 'বিজ্ঞাপনটি মুছে ফেলা হয়েছে।');
      if (editingId === adToDelete.id) resetForm();
      setAdToDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বিজ্ঞাপনটি মুছে ফেলা যায়নি।');
    } finally {
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
      </div>
    );
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102447] text-white">
          <Megaphone className="h-5 w-5 text-[#C4A46B]" />
        </span>
        <div>
          <h1 className="text-[24px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9] sm:text-[28px]">
            বিজ্ঞাপন পরিচালনা
          </h1>
          <p className="text-xs text-[#64748B] sm:text-sm dark:text-[#94A3B8]">
            সম্পূর্ণ ইমেজভিত্তিক ক্লিকেবল বিজ্ঞাপন — স্ট্যান্ডার্ড সাইজ ১২০০ × ২৮০ px (অনুপাত ৩০:৭)
          </p>
        </div>
      </div>

      {/* Policy Guardrail */}
      <div className="flex items-start gap-3 rounded-2xl border border-[#C4A46B]/40 bg-[#C4A46B]/10 p-4 text-xs leading-relaxed text-[#5C4421] sm:text-sm dark:text-[#E5CA97]">
        <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0" />
        <p>
          কোনো পপআপ, ফ্লোটিং বা ফুলস্ক্রিন বিজ্ঞাপন দেখানো হবে না। PDF রিডারে কখনোই বিজ্ঞাপন দেখাবে না। বিজ্ঞাপন বন্ধ থাকলে পুরো সেকশনটি কোনো ফাঁকা জায়গা ছাড়াই লুকানো থাকবে।
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-3 text-sm font-medium text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]"
        >
          {error}
        </div>
      )}

      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-600/25 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-900/25 dark:text-emerald-300"
        >
          {success}
        </div>
      )}

      {/* Simple 2-Field Advertisement Form */}
      <form
        onSubmit={handleSaveAd}
        className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-6"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">
            {editingId ? 'বিজ্ঞাপন সম্পাদনা করুন' : 'নতুন বিজ্ঞাপন যোগ করুন'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex min-h-[34px] items-center gap-1 rounded-lg border border-[#E2E8F0] px-3 text-xs font-semibold text-[#475569] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:text-[#CBD5E1]"
            >
              <X className="h-3.5 w-3.5" />
              <span>বাতিল</span>
            </button>
          )}
        </div>

        {/* Input 1: Image Upload */}
        <div>
          <label className="mb-1.5 block text-xs font-semibold text-[#0B192C] sm:text-sm dark:text-[#F1F5F9]">
            বিজ্ঞাপনের ইমেজ আপলোড <span className="text-[#BA1A1A]">*</span>
          </label>
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F7F8FA] px-4 py-6 text-center transition-colors hover:border-[#102447] dark:border-[#253B5E] dark:bg-[#0B1526] dark:hover:border-[#C4A46B]">
            <ImagePlus className="h-7 w-7 text-[#102447] dark:text-[#C4A46B]" />
            <span className="mt-2 text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              {processingImage
                ? uploadStage || 'ছবি প্রসেস হচ্ছে...'
                : imageUrl
                  ? 'অন্য ইমেজ পরিবর্তন করুন'
                  : 'বিজ্ঞাপনের ইমেজ বাছাই করুন'}
            </span>
            <span className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              প্রস্তাবিত সাইজ: ১২০০ × ২৮০ px (অনুপাত ৩০:৭) · WebP ফরম্যাটে স্বয়ংক্রিয়ভাবে সংরক্ষিত হবে
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleImageUpload(e)}
              disabled={processingImage}
              className="sr-only"
            />
          </label>

          {imageUrl && (
            <div className="mt-3">
              <div className="mb-1 flex items-center justify-between gap-2 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                <span>ইমেজ প্রিভিউ (৩০:৭)</span>
                {imageMeta && <span className="font-mono tabular-nums">{imageMeta}</span>}
              </div>
              <div className="aspect-[30/7] w-full overflow-hidden rounded-lg">
                <img
                  src={imageUrl}
                  alt="বিজ্ঞাপন প্রিভিউ"
                  referrerPolicy="no-referrer"
                  className="block h-full w-full object-contain object-center"
                />
              </div>
            </div>
          )}
        </div>

        {/* Input 2: Destination URL */}
        <div>
          <label
            htmlFor="ad-destination-url"
            className="mb-1.5 block text-xs font-semibold text-[#0B192C] sm:text-sm dark:text-[#F1F5F9]"
          >
            বিজ্ঞাপনের Destination URL <span className="text-[#BA1A1A]">*</span>
          </label>
          <div className="relative">
            <Link2 className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
            <input
              id="ad-destination-url"
              type="url"
              required
              value={destinationUrl}
              onChange={(e) => setDestinationUrl(e.target.value)}
              placeholder="https://example.com"
              className="min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] pr-3.5 pl-10 font-mono text-sm text-[#0B192C] placeholder:text-[#94A3B8] focus:border-[#102447] focus:bg-white focus:outline-none dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
            />
          </div>
        </div>

        <button
          type="submit"
          disabled={savingAd || processingImage}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>
            {savingAd
              ? 'সংরক্ষণ হচ্ছে...'
              : editingId
                ? 'পরিবর্তন সংরক্ষণ করুন'
                : 'বিজ্ঞাপন সংরক্ষণ করুন'}
          </span>
        </button>
      </form>

      {/* Master Switch & Approved Placement Controls */}
      <section className="space-y-3 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-6">
        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl bg-[#102447] p-4 text-white">
          <div>
            <p className="text-sm font-bold">সিস্টেমে বিজ্ঞাপন চালু করুন</p>
            <p className="text-xs text-white/75">
              বন্ধ থাকলে সাইটের কোথাও কোনো বিজ্ঞাপন দেখাবে না
            </p>
          </div>
          <input
            type="checkbox"
            checked={config.enabled}
            disabled={savingSettings}
            onChange={(e) => void handleToggleSettings({ enabled: e.target.checked })}
            className="h-5 w-5 shrink-0 accent-[#C4A46B]"
          />
        </label>

        <div className="space-y-2 pt-1">
          <h2 className="text-sm font-bold text-[#0B192C] dark:text-[#F1F5F9]">
            অনুমোদিত প্লেসমেন্টসমূহ
          </h2>
          {PLACEMENTS.map((slot) => (
            <label
              key={slot.key}
              className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-3 dark:border-[#253B5E] dark:bg-[#0B1526]"
            >
              <span className="text-sm font-medium text-[#0B192C] dark:text-[#F1F5F9]">
                {slot.label}
              </span>
              <input
                type="checkbox"
                checked={config[slot.key]}
                disabled={savingSettings}
                onChange={(e) => void handleToggleSettings({ [slot.key]: e.target.checked })}
                className="h-4 w-4 accent-[#102447]"
              />
            </label>
          ))}
        </div>
      </section>

      {/* Saved Advertisements List */}
      <section className="space-y-3">
        <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">
          সংরক্ষিত বিজ্ঞাপন ({toBengaliNumber(config.items.length)})
        </h2>

        {config.items.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#94A3B8]">
            এখনো কোনো বিজ্ঞাপন যুক্ত করা হয়নি।
          </div>
        ) : (
          <div className="space-y-3">
            {config.items.map((ad, index) => (
              <article
                key={ad.id}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D]"
              >
                <div className="aspect-[30/7] w-full overflow-hidden rounded-lg">
                  <img
                    src={ad.imageUrl}
                    alt={`বিজ্ঞাপন ${index + 1}`}
                    referrerPolicy="no-referrer"
                    className="block h-full w-full object-contain object-center"
                  />
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-[#E2E8F0]/70 pt-3 dark:border-[#253B5E]">
                  <span
                    className={`text-xs font-semibold ${
                      ad.active
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-[#64748B] dark:text-[#94A3B8]'
                    }`}
                  >
                    {ad.active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      disabled={index === 0}
                      onClick={() => void handleMoveAd(index, -1)}
                      aria-label="উপরে নিন"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] hover:bg-[#F7F8FA] disabled:opacity-35 dark:border-[#253B5E] dark:text-[#CBD5E1]"
                    >
                      <ArrowUp className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      disabled={index === config.items.length - 1}
                      onClick={() => void handleMoveAd(index, 1)}
                      aria-label="নিচে নিন"
                      className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#475569] hover:bg-[#F7F8FA] disabled:opacity-35 dark:border-[#253B5E] dark:text-[#CBD5E1]"
                    >
                      <ArrowDown className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleToggleAdActive(ad)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 text-xs font-semibold text-[#0B192C] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:text-[#F1F5F9]"
                    >
                      {ad.active ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      <span>{ad.active ? 'বন্ধ করুন' : 'চালু করুন'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleStartEdit(ad)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#E2E8F0] px-2.5 text-xs font-semibold text-[#0B192C] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:text-[#F1F5F9]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>সম্পাদনা</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setAdToDelete(ad)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg border border-[#BA1A1A]/30 px-2.5 text-xs font-semibold text-[#BA1A1A] hover:bg-[#FFDAD6]/45 dark:text-[#FFB4AB]"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>মুছুন</span>
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>

      <ConfirmDialog
        open={Boolean(adToDelete)}
        title="বিজ্ঞাপনটি মুছে ফেলবেন?"
        description="এই বিজ্ঞাপনটি স্থায়ীভাবে মুছে ফেলা হবে।"
        confirmLabel="হ্যাঁ, মুছে ফেলুন"
        destructive
        loading={deleting}
        onCancel={() => setAdToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}

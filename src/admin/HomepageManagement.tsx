import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  Save,
  Trash2,
} from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { ConfirmDialog } from '../components/common/ConfirmDialog.tsx';
import {
  createBanner,
  deleteBanner,
  fetchAdminHomepage,
  saveHomepageSections,
  updateBanner,
} from '../services/api.ts';
import type { BannerItem, HomepageSectionConfig } from '../types/index.ts';

export function HomepageManagement() {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [sections, setSections] = useState<HomepageSectionConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingSections, setSavingSections] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  // New Banner Form
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [ctaLabel, setCtaLabel] = useState('বই দেখুন');
  const [ctaUrl, setCtaUrl] = useState('/explore');
  const [bannerFile, setBannerFile] = useState<File | null>(null);
  const [creatingBanner, setCreatingBanner] = useState(false);
  const [bannerToDelete, setBannerToDelete] = useState<BannerItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await fetchAdminHomepage();
      setBanners(data.banners.sort((a, b) => a.orderIndex - b.orderIndex));
      setSections(data.sections.sort((a, b) => a.orderIndex - b.orderIndex));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'হোমপেজ তথ্য লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleToggleSection = (id: HomepageSectionConfig['id']) => {
    setSections((prev) => prev.map((s) => (s.id === id ? { ...s, visible: !s.visible } : s)));
  };

  const handleMoveSection = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= sections.length) return;
    const next = [...sections];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    setSections(next.map((s, idx) => ({ ...s, orderIndex: idx })));
  };

  const handleSaveSections = async () => {
    setSavingSections(true);
    setError('');
    setSuccess('');
    try {
      const saved = await saveHomepageSections(
        sections.map((s, idx) => ({ ...s, orderIndex: idx }))
      );
      setSections(saved.sort((a, b) => a.orderIndex - b.orderIndex));
      setSuccess('হোমপেজ সেকশন সাজানো সংরক্ষিত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সেকশন সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingSections(false);
    }
  };

  const handleCreateBanner = async (event: FormEvent) => {
    event.preventDefault();
    if (!title.trim()) {
      setError('ব্যানারের শিরোনাম আবশ্যক।');
      return;
    }
    setCreatingBanner(true);
    setError('');
    setSuccess('');
    try {
      const fd = new FormData();
      fd.append('title', title.trim());
      fd.append('subtitle', subtitle.trim());
      fd.append('ctaLabel', ctaLabel.trim() || 'বই দেখুন');
      fd.append('ctaUrl', ctaUrl.trim() || '/explore');
      fd.append('active', 'true');
      fd.append('orderIndex', String(banners.length));
      if (bannerFile) fd.append('image', bannerFile);
      const created = await createBanner(fd);
      setBanners((prev) => [...prev, created]);
      setTitle('');
      setSubtitle('');
      setCtaLabel('বই দেখুন');
      setCtaUrl('/explore');
      setBannerFile(null);
      setSuccess('নতুন ব্যানার যুক্ত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ব্যানার যুক্ত করা যায়নি।');
    } finally {
      setCreatingBanner(false);
    }
  };

  const handleToggleBannerActive = async (banner: BannerItem) => {
    try {
      const updated = await updateBanner(banner.id, { active: !banner.active });
      setBanners((prev) => prev.map((b) => (b.id === banner.id ? updated : b)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ব্যানার আপডেট করা যায়নি।');
    }
  };

  const handleMoveBanner = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= banners.length) return;
    const next = [...banners];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    const reordered = next.map((b, idx) => ({ ...b, orderIndex: idx }));
    setBanners(reordered);
    try {
      await Promise.all([
        updateBanner(reordered[index].id, { orderIndex: reordered[index].orderIndex }),
        updateBanner(reordered[target].id, { orderIndex: reordered[target].orderIndex }),
      ]);
    } catch {
      void loadData();
    }
  };

  const handleDeleteBanner = async () => {
    if (!bannerToDelete) return;
    setDeleting(true);
    try {
      await deleteBanner(bannerToDelete.id);
      setBanners((prev) => prev.filter((b) => b.id !== bannerToDelete.id));
      setBannerToDelete(null);
      setSuccess('ব্যানার মুছে ফেলা হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ব্যানার মোছা যায়নি।');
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
    <div className="max-w-4xl">
      <h1 className="text-[26px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9] sm:text-[30px]">
        হোমপেজ ও ব্যানার পরিচালনা
      </h1>
      <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
        প্রোমোশনাল ব্যানার এবং হোমপেজ সেকশনের ক্রম ও দৃশ্যমানতা নিয়ন্ত্রণ করুন
      </p>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-3 text-sm font-medium text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]"
        >
          {error}
        </div>
      )}
      {success && (
        <div
          role="status"
          className="mt-5 rounded-xl border border-emerald-600/25 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-900/25 dark:text-emerald-300"
        >
          {success}
        </div>
      )}

      {/* Section Ordering */}
      <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">
              হোমপেজ সেকশন ক্রম
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              কোন সেকশন উপরে থাকবে এবং কোনটি লুকানো থাকবে তা নির্ধারণ করুন
            </p>
          </div>
          <button
            type="button"
            disabled={savingSections}
            onClick={() => void handleSaveSections()}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#102447] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{savingSections ? 'সংরক্ষণ হচ্ছে...' : 'ক্রম সংরক্ষণ'}</span>
          </button>
        </div>

        <div className="mt-4 space-y-2.5">
          {sections.map((section, idx) => (
            <div
              key={section.id}
              className="flex items-center justify-between gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-3 dark:border-[#253B5E] dark:bg-[#0B1526]"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                  {section.label}
                </p>
                <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {section.visible ? 'দৃশ্যমান' : 'লুকানো'}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  disabled={idx === 0}
                  onClick={() => handleMoveSection(idx, -1)}
                  aria-label="উপরে নিন"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#0B192C] disabled:opacity-35 dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
                >
                  <ArrowUp className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  disabled={idx === sections.length - 1}
                  onClick={() => handleMoveSection(idx, 1)}
                  aria-label="নিচে নিন"
                  className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white text-[#0B192C] disabled:opacity-35 dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
                >
                  <ArrowDown className="h-4 w-4" />
                </button>
                <button
                  type="button"
                  onClick={() => handleToggleSection(section.id)}
                  className={`inline-flex h-9 items-center gap-1 rounded-lg border px-3 text-xs font-semibold ${
                    section.visible
                      ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/25 dark:text-emerald-300'
                      : 'border-[#E2E8F0] bg-white text-[#64748B] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#94A3B8]'
                  }`}
                >
                  {section.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                  <span>{section.visible ? 'চালু' : 'বন্ধ'}</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Banners List */}
      <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-6">
        <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">সক্রিয় ব্যানারসমূহ</h2>
        <div className="mt-4 space-y-3">
          {banners.length === 0 ? (
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">কোনো ব্যানার নেই।</p>
          ) : (
            banners.map((banner, idx) => (
              <div
                key={banner.id}
                className="flex flex-col gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-3.5 dark:border-[#253B5E] dark:bg-[#0B1526] sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex min-w-0 items-center gap-3.5">
                  <div className="h-14 w-24 shrink-0 overflow-hidden rounded-lg bg-[#102447]">
                    {banner.imageUrl && (
                      <img
                        src={banner.imageUrl}
                        alt={banner.title}
                        className="h-full w-full object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[#0B192C] dark:text-[#F1F5F9]">
                      {banner.title}
                    </p>
                    <p className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">
                      {banner.subtitle || banner.ctaUrl}
                    </p>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-1.5">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => void handleMoveBanner(idx, -1)}
                    aria-label="উপরে নিন"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white disabled:opacity-35 dark:border-[#253B5E] dark:bg-[#162C4E]"
                  >
                    <ArrowUp className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === banners.length - 1}
                    onClick={() => void handleMoveBanner(idx, 1)}
                    aria-label="নিচে নিন"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white disabled:opacity-35 dark:border-[#253B5E] dark:bg-[#162C4E]"
                  >
                    <ArrowDown className="h-4 w-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleToggleBannerActive(banner)}
                    className={`inline-flex h-9 items-center rounded-lg border px-3 text-xs font-semibold ${
                      banner.active
                        ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/25 dark:text-emerald-300'
                        : 'border-[#E2E8F0] bg-white text-[#64748B] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#94A3B8]'
                    }`}
                  >
                    {banner.active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                  </button>
                  <button
                    type="button"
                    onClick={() => setBannerToDelete(banner)}
                    aria-label="ব্যানার মুছুন"
                    className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#BA1A1A]/30 text-[#BA1A1A]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      </section>

      {/* Add Banner Form */}
      <form
        onSubmit={handleCreateBanner}
        className="mt-6 space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-6"
      >
        <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">নতুন ব্যানার যোগ করুন</h2>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              শিরোনাম *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="বাংলা সাহিত্যের অমূল্য সংগ্রহ"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              উপশিরোনাম
            </label>
            <input
              type="text"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              placeholder="বিনামূল্যে পড়ুন ও ডাউনলোড করুন"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              বাটনের লেখা
            </label>
            <input
              type="text"
              value={ctaLabel}
              onChange={(e) => setCtaLabel(e.target.value)}
              placeholder="বই দেখুন"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              লিংক URL
            </label>
            <input
              type="text"
              value={ctaUrl}
              onChange={(e) => setCtaUrl(e.target.value)}
              placeholder="/explore"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 font-mono text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
            />
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-[#94A3B8] bg-[#F7F8FA] px-4 py-4 text-sm text-[#64748B] hover:border-[#102447] dark:border-[#334E77] dark:bg-[#0B1526] dark:text-[#94A3B8]">
          <ImagePlus className="h-5 w-5 text-[#102447] dark:text-[#C4A46B]" />
          <span>{bannerFile ? bannerFile.name : 'ব্যানার ছবি আপলোড করুন (ঐচ্ছিক)'}</span>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            className="sr-only"
            onChange={(e) => setBannerFile(e.target.files?.[0] ?? null)}
          />
        </label>

        <button
          type="submit"
          disabled={creatingBanner}
          className="inline-flex min-h-[46px] items-center gap-2 rounded-xl bg-[#102447] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          <span>{creatingBanner ? 'যুক্ত হচ্ছে...' : 'ব্যানার যোগ করুন'}</span>
        </button>
      </form>

      <ConfirmDialog
        open={Boolean(bannerToDelete)}
        title="ব্যানারটি মুছে ফেলবেন?"
        description={bannerToDelete ? `“${bannerToDelete.title}” ব্যানারটি স্থায়ীভাবে মুছে ফেলা হবে।` : ''}
        confirmLabel="হ্যাঁ, মুছে ফেলুন"
        destructive
        loading={deleting}
        onCancel={() => setBannerToDelete(null)}
        onConfirm={() => void handleDeleteBanner()}
      />
    </div>
  );
}

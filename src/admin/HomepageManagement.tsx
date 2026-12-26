import {
  AlertCircle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Eye,
  EyeOff,
  ImagePlus,
  Link2,
  Pencil,
  RefreshCw,
  Save,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ConfirmDialog } from '../components/common/ConfirmDialog.tsx';
import { LiquidTabs } from '../components/common/LiquidTabs.tsx';
import { BannerImageFrame } from '../components/home/BannerImageFrame.tsx';
import {
  createBannerFromData,
  deleteBanner,
  fetchAdminHomepage,
  saveHomepageSections,
  updateBanner,
} from '../services/api.ts';
import type { BannerItem, HomepageSectionConfig } from '../types/index.ts';
import { toBengaliNumber } from '../utils/format.ts';
import {
  compressImageToDataUrl,
  formatFileSizeLabel,
  isValidImageSource,
  isValidOptionalLinkUrl,
} from '../utils/mediaUpload.ts';

type MediaMode = 'upload' | 'url';

interface BannerPreviewProps {
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaUrl: string;
  imageUrl: string;
  imageOnly: boolean;
}

function LiveBannerPreview({
  title,
  subtitle,
  ctaLabel,
  ctaUrl,
  imageUrl,
  imageOnly,
}: BannerPreviewProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const safeImg = imageUrl.trim();
  const hasImage = Boolean(safeImg) && isValidImageSource(safeImg) && !imgFailed;

  useEffect(() => {
    setImgFailed(false);
  }, [safeImg]);

  if (imageOnly) {
    if (!hasImage) {
      return (
        <div className="flex aspect-[2.35/1] max-h-[164px] w-full flex-col items-center justify-center rounded-2xl border border-dashed border-[#CBD5E1] bg-[#F7F8FA] p-5 text-center sm:aspect-auto sm:h-[240px] sm:max-h-none sm:p-6 md:h-[270px] lg:h-[300px] dark:border-[#253B5E] dark:bg-[#0B1526]">
          <ImagePlus className="h-7 w-7 text-[#64748B] dark:text-[#94A3B8]" />
          <p className="mt-2 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            ব্যানার ছবি আপলোড করলে নির্ধারিত ফিক্সড ফ্রেমে এখানে হুবহু প্রিভিউ দেখাবে
          </p>
        </div>
      );
    }
    return (
      <BannerImageFrame
        src={safeImg}
        alt={title || 'ব্যানার প্রিভিউ'}
        onError={() => setImgFailed(true)}
        className="border border-[#E2E8F0] dark:border-[#253B5E]"
      />
    );
  }

  return (
    <div className="relative aspect-[2.35/1] max-h-[164px] w-full overflow-hidden rounded-2xl bg-[#102447] text-white sm:aspect-auto sm:h-[240px] sm:max-h-none md:h-[270px] lg:h-[300px]">
      {hasImage && (
        <img
          src={safeImg}
          alt={title || 'ব্যানার প্রিভিউ'}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-center opacity-70"
        />
      )}
      <div
        aria-hidden="true"
        className={
          hasImage
            ? 'absolute inset-0 bg-gradient-to-r from-[#0B192C]/92 via-[#102447]/72 to-[#102447]/20'
            : 'absolute inset-0 bg-gradient-to-br from-[#0B192C] via-[#102447] to-[#1D3E72]'
        }
      />
      <div className="relative z-10 flex h-full flex-col justify-center p-4 sm:p-7 lg:p-10">
        <div className="max-w-md">
          <p className="line-clamp-2 text-balance text-[19px] font-bold leading-[1.4] text-white sm:text-[24px] lg:text-[28px]">
            {title.trim() || 'ব্যানারের শিরোনাম এখানে দেখাবে'}
          </p>
          {subtitle.trim() && (
            <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-white/85 sm:text-sm">
              {subtitle.trim()}
            </p>
          )}
          {ctaUrl.trim() && isValidOptionalLinkUrl(ctaUrl) && (
            <span className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-1.5 text-xs font-semibold text-[#102447]">
              <span>{ctaLabel.trim() || 'বই দেখুন'}</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export function HomepageManagement() {
  const [banners, setBanners] = useState<BannerItem[]>([]);
  const [sections, setSections] = useState<HomepageSectionConfig[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);
  const [savingSections, setSavingSections] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [brokenThumbs, setBrokenThumbs] = useState<Record<number, true>>({});

  // Create Form State (image-only by default — zero mandatory text!)
  const [showOverlayText, setShowOverlayText] = useState(false);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [ctaLabel, setCtaLabel] = useState('');
  const [ctaUrl, setCtaUrl] = useState('');
  const [activeOnCreate, setActiveOnCreate] = useState(true);
  const [bannerImageMode, setBannerImageMode] = useState<MediaMode>('upload');
  const [bannerImageUrl, setBannerImageUrl] = useState('');
  const [bannerImageFileName, setBannerImageFileName] = useState('');
  const [bannerImageMeta, setBannerImageMeta] = useState<string>('');
  const [processingBannerImage, setProcessingBannerImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadStage, setUploadStage] = useState('');
  const [creatingBanner, setCreatingBanner] = useState(false);
  const [createRetryVisible, setCreateRetryVisible] = useState(false);

  // Sync locks to prevent duplicate writes on double-click or retry
  const creatingRef = useRef(false);
  const draftClientIdRef = useRef<number>(Date.now());
  const savingEditRef = useRef(false);

  // Edit Existing Banner State
  const [editingBannerId, setEditingBannerId] = useState<number | null>(null);
  const [editImageOnly, setEditImageOnly] = useState(true);
  const [editTitle, setEditTitle] = useState('');
  const [editSubtitle, setEditSubtitle] = useState('');
  const [editCtaLabel, setEditCtaLabel] = useState('');
  const [editCtaUrl, setEditCtaUrl] = useState('');
  const [editActive, setEditActive] = useState(true);
  const [editImageMode, setEditImageMode] = useState<MediaMode>('upload');
  const [editImageUrl, setEditImageUrl] = useState('');
  const [editImageFileName, setEditImageFileName] = useState('');
  const [editImageMeta, setEditImageMeta] = useState('');
  const [processingEditImage, setProcessingEditImage] = useState(false);
  const [editUploadProgress, setEditUploadProgress] = useState(0);
  const [editUploadStage, setEditUploadStage] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);
  const [editError, setEditError] = useState('');

  // Row Actions State
  const [busyBannerId, setBusyBannerId] = useState<number | null>(null);
  const [bannerToDelete, setBannerToDelete] = useState<BannerItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setLoadFailed(false);
    setError('');
    try {
      const data = await fetchAdminHomepage();
      setBanners(data.banners.sort((a, b) => a.orderIndex - b.orderIndex));
      setSections(data.sections.sort((a, b) => a.orderIndex - b.orderIndex));
    } catch (err) {
      setLoadFailed(true);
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
      setSuccess('হোমপেজ সেকশন ক্রম সফলভাবে সংরক্ষিত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সেকশন সংরক্ষণ করা যায়নি।');
    } finally {
      setSavingSections(false);
    }
  };

  const handleBannerImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setError('');
    setSuccess('');
    setProcessingBannerImage(true);
    setUploadProgress(5);
    setUploadStage('ছবি যাচাই করা হচ্ছে...');
    try {
      const result = await compressImageToDataUrl(file, {
        maxWidth: 1600,
        maxHeight: 720,
        quality: 0.86,
        onProgress: (percent, stage) => {
          setUploadProgress(percent);
          setUploadStage(stage);
        },
      });
      setBannerImageUrl(result.dataUrl);
      setBannerImageFileName(file.name);
      setBannerImageMeta(
        `${result.width}×${result.height}px · ${result.format.toUpperCase()} · ${formatFileSizeLabel(result.sizeBytes)}`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ব্যানার ছবিটি প্রক্রিয়া করা যায়নি।');
    } finally {
      setProcessingBannerImage(false);
    }
  };

  const handleClearBannerImage = () => {
    setBannerImageUrl('');
    setBannerImageFileName('');
    setBannerImageMeta('');
    setUploadProgress(0);
    setUploadStage('');
  };

  const submitNewBanner = async () => {
    if (creatingRef.current || processingBannerImage) return;
    setError('');
    setSuccess('');
    setCreateRetryVisible(false);

    const imageOnly = !showOverlayText;
    const cleanImg = bannerImageUrl.trim();
    if (imageOnly && !cleanImg) {
      setError('অনুগ্রহ করে প্রথমে একটি ব্যানার ছবি আপলোড করুন।');
      return;
    }
    if (!imageOnly && !title.trim()) {
      setError('ব্যানারের শিরোনাম লিখুন অথবা শুধু ইমেজ ব্যানার মোড ব্যবহার করুন।');
      return;
    }
    if (cleanImg && !isValidImageSource(cleanImg)) {
      setError('বৈধ ব্যানার ছবি আপলোড করুন অথবা https:// দিয়ে শুরু হওয়া ছবির লিংক দিন।');
      return;
    }
    const cleanCtaUrl = ctaUrl.trim();
    if (cleanCtaUrl && !isValidOptionalLinkUrl(cleanCtaUrl)) {
      setError('Redirect Link সঠিক নয়। /explore অথবা https:// দিয়ে শুরু হওয়া লিংক দিন।');
      return;
    }

    creatingRef.current = true;
    setCreatingBanner(true);
    try {
      const maxOrder = banners.reduce((max, b) => Math.max(max, b.orderIndex), -1);
      const fallbackLabel = bannerImageFileName
        ? bannerImageFileName.replace(/\.[^/.]+$/, '').trim().slice(0, 60) || 'ব্যানার'
        : 'ব্যানার';
      const created = await createBannerFromData({
        title: imageOnly ? title.trim() || fallbackLabel : title.trim(),
        subtitle: imageOnly ? '' : subtitle.trim(),
        ctaLabel: imageOnly ? '' : ctaLabel.trim(),
        ctaUrl: cleanCtaUrl,
        imageUrl: cleanImg,
        imageOnly,
        active: activeOnCreate,
        orderIndex: maxOrder + 1,
        clientId: draftClientIdRef.current,
      });

      setBanners((prev) => {
        const withoutDup = prev.filter((b) => b.id !== created.id);
        return [...withoutDup, created].sort((a, b) => a.orderIndex - b.orderIndex);
      });

      draftClientIdRef.current = Date.now() + Math.floor(Math.random() * 1000);
      setShowOverlayText(false);
      setTitle('');
      setSubtitle('');
      setCtaLabel('');
      setCtaUrl('');
      setActiveOnCreate(true);
      handleClearBannerImage();
      setSuccess(
        created.active
          ? 'ব্যানার সফলভাবে সংরক্ষিত হয়েছে — এখনই লাইভ ওয়েবসাইটে দেখাচ্ছে।'
          : 'ব্যানার নিষ্ক্রিয় হিসেবে সংরক্ষিত হয়েছে।'
      );
    } catch (err) {
      setCreateRetryVisible(true);
      setError(err instanceof Error ? err.message : 'ব্যানার সংরক্ষণ করা যায়নি।');
    } finally {
      creatingRef.current = false;
      setCreatingBanner(false);
    }
  };

  const handleCreateBanner = (event: FormEvent) => {
    event.preventDefault();
    void submitNewBanner();
  };

  const startEditingBanner = (banner: BannerItem) => {
    const isPureImage = banner.imageOnly === true || (!banner.title.trim() && Boolean(banner.imageUrl));
    setEditingBannerId(banner.id);
    setEditImageOnly(isPureImage);
    setEditTitle(banner.title);
    setEditSubtitle(banner.subtitle);
    setEditCtaLabel(banner.ctaLabel);
    setEditCtaUrl(banner.ctaUrl);
    setEditActive(banner.active);
    setEditImageUrl(banner.imageUrl);
    setEditImageMode(banner.imageUrl.startsWith('http') ? 'url' : 'upload');
    setEditImageFileName('');
    setEditImageMeta('');
    setEditUploadProgress(0);
    setEditUploadStage('');
    setEditError('');
    setSuccess('');
  };

  const cancelEditingBanner = () => {
    setEditingBannerId(null);
    setEditError('');
    setEditUploadProgress(0);
    setEditUploadStage('');
  };

  const handleEditImageUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setEditError('');
    setProcessingEditImage(true);
    setEditUploadProgress(5);
    setEditUploadStage('ছবি যাচাই করা হচ্ছে...');
    try {
      const result = await compressImageToDataUrl(file, {
        maxWidth: 1600,
        maxHeight: 720,
        quality: 0.86,
        onProgress: (percent, stage) => {
          setEditUploadProgress(percent);
          setEditUploadStage(stage);
        },
      });
      setEditImageUrl(result.dataUrl);
      setEditImageFileName(file.name);
      setEditImageMeta(
        `${result.width}×${result.height}px · ${result.format.toUpperCase()} · ${formatFileSizeLabel(result.sizeBytes)}`
      );
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'ব্যানার ছবিটি প্রক্রিয়া করা যায়নি।');
    } finally {
      setProcessingEditImage(false);
    }
  };

  const handleSaveEdit = async (event: FormEvent) => {
    event.preventDefault();
    if (editingBannerId === null || savingEditRef.current || processingEditImage) return;
    setEditError('');
    setError('');
    setSuccess('');

    const cleanImg = editImageUrl.trim();
    if (editImageOnly && !cleanImg) {
      setEditError('ইমেজ ব্যানারের জন্য একটি ছবি আপলোড করুন।');
      return;
    }
    if (!editImageOnly && !editTitle.trim()) {
      setEditError('ব্যানারের শিরোনাম লিখুন অথবা “শুধু ছবি” মোড চালু করুন।');
      return;
    }
    if (cleanImg && !isValidImageSource(cleanImg)) {
      setEditError('বৈধ ব্যানার ছবি আপলোড করুন অথবা https:// দিয়ে শুরু হওয়া লিংক দিন।');
      return;
    }
    const cleanUrl = editCtaUrl.trim();
    if (cleanUrl && !isValidOptionalLinkUrl(cleanUrl)) {
      setEditError('Redirect Link সঠিক নয়। /explore অথবা https:// দিয়ে শুরু হওয়া লিংক দিন।');
      return;
    }

    savingEditRef.current = true;
    setSavingEdit(true);
    try {
      const updated = await updateBanner(editingBannerId, {
        title: editImageOnly ? editTitle.trim() || 'ব্যানার' : editTitle.trim(),
        subtitle: editImageOnly ? '' : editSubtitle.trim(),
        ctaLabel: editImageOnly ? '' : editCtaLabel.trim(),
        ctaUrl: cleanUrl,
        imageUrl: cleanImg,
        imageOnly: editImageOnly,
        active: editActive,
      });
      setBanners((prev) =>
        prev.map((b) => (b.id === updated.id ? updated : b)).sort((a, b) => a.orderIndex - b.orderIndex)
      );
      setBrokenThumbs((prev) => {
        const next = { ...prev };
        delete next[updated.id];
        return next;
      });
      setEditingBannerId(null);
      setSuccess('ব্যানার আপডেট সংরক্ষিত হয়েছে — লাইভ ওয়েবসাইটে সাথে সাথেই দেখাবে।');
    } catch (err) {
      setEditError(err instanceof Error ? err.message : 'ব্যানার আপডেট করা যায়নি।');
    } finally {
      savingEditRef.current = false;
      setSavingEdit(false);
    }
  };

  const handleToggleBannerActive = async (banner: BannerItem) => {
    setBusyBannerId(banner.id);
    setError('');
    setSuccess('');
    try {
      const updated = await updateBanner(banner.id, { active: !banner.active });
      setBanners((prev) => prev.map((b) => (b.id === banner.id ? updated : b)));
      setSuccess(updated.active ? 'ব্যানারটি সক্রিয় করা হয়েছে।' : 'ব্যানারটি নিষ্ক্রিয় করা হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ব্যানার আপডেট করা যায়নি।');
    } finally {
      setBusyBannerId(null);
    }
  };

  const handleMoveBanner = async (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= banners.length) return;
    const prevSnapshot = banners;
    const next = [...banners];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    const reordered = next.map((b, idx) => ({ ...b, orderIndex: idx }));
    setBanners(reordered);
    setBusyBannerId(moved.id);
    setError('');
    setSuccess('');
    try {
      await Promise.all([
        updateBanner(reordered[index].id, { orderIndex: reordered[index].orderIndex }),
        updateBanner(reordered[target].id, { orderIndex: reordered[target].orderIndex }),
      ]);
      setSuccess('ব্যানারের প্রদর্শনের ক্রম সংরক্ষিত হয়েছে।');
    } catch (err) {
      setBanners(prevSnapshot);
      setError(err instanceof Error ? err.message : 'ব্যানারের ক্রম সংরক্ষণ করা যায়নি।');
    } finally {
      setBusyBannerId(null);
    }
  };

  const handleDeleteBanner = async () => {
    if (!bannerToDelete) return;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      await deleteBanner(bannerToDelete.id);
      setBanners((prev) => prev.filter((b) => b.id !== bannerToDelete.id));
      if (editingBannerId === bannerToDelete.id) {
        setEditingBannerId(null);
      }
      setBannerToDelete(null);
      setSuccess('ব্যানারটি সফলভাবে মুছে ফেলা হয়েছে।');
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

  const bannersSection = sections.find((s) => s.id === 'banners');
  const activeBannerCount = banners.filter((b) => b.active).length;

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9] sm:text-[30px]">
            হোমপেজ ও ব্যানার পরিচালনা
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            প্রোমোশনাল ব্যানার এবং হোমপেজ সেকশনের ক্রম ও দৃশ্যমানতা নিয়ন্ত্রণ করুন
          </p>
        </div>
        <button
          type="button"
          onClick={() => void loadData()}
          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#0B192C] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          <span>রিফ্রেশ</span>
        </button>
      </div>

      {bannersSection && !bannersSection.visible && (
        <div
          role="status"
          className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#C4A46B]/45 bg-[#C4A46B]/10 px-4 py-3 text-sm text-[#5C4421] dark:text-[#E5CA97]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>
            হোমপেজ সেকশন ক্রমে <strong>“হিরো ব্যানার”</strong> বর্তমানে বন্ধ রয়েছে। সক্রিয় ব্যানার হোমপেজে দেখাতে নিচ থেকে এটি চালু করে “ক্রম সংরক্ষণ” করুন।
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-3 text-sm font-medium text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]"
        >
          <span>{error}</span>
          {(loadFailed || createRetryVisible) && (
            <button
              type="button"
              onClick={() => {
                if (loadFailed) void loadData();
                else if (createRetryVisible) void submitNewBanner();
              }}
              className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-lg border border-[#BA1A1A]/35 bg-white px-3 text-xs font-semibold text-[#93000A]"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>আবার চেষ্টা করুন</span>
            </button>
          )}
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

      {/* Add New Image-Only Banner Form (Top & Instant) */}
      <form
        onSubmit={handleCreateBanner}
        className="mt-6 space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">
              নতুন ব্যানার আপলোড করুন
            </h2>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              আপনার তৈরি করা ব্যানার ছবি সরাসরি আপলোড করে সংরক্ষণ করুন — সাথে সাথেই হোমপেজে দেখাবে
            </p>
          </div>
          <LiquidTabs<MediaMode>
            ariaLabel="ব্যানার ছবির মাধ্যম"
            value={bannerImageMode}
            onChange={(mode) => {
              setBannerImageMode(mode);
              if (mode === 'url' && bannerImageUrl.startsWith('data:')) {
                handleClearBannerImage();
              } else if (mode === 'upload' && bannerImageUrl.startsWith('http')) {
                handleClearBannerImage();
              }
            }}
            options={[
              { value: 'upload', label: 'ছবি আপলোড' },
              { value: 'url', label: 'HTTPS লিংক' },
            ]}
          />
        </div>

        {bannerImageMode === 'upload' ? (
          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F7F8FA] px-4 py-6 text-center transition-colors hover:border-[#102447] dark:border-[#253B5E] dark:bg-[#0B1526] dark:hover:border-[#C4A46B]">
            <ImagePlus className="h-7 w-7 text-[#102447] dark:text-[#C4A46B]" />
            <span className="mt-2 text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              {processingBannerImage
                ? uploadStage || 'ছবি প্রস্তুত হচ্ছে...'
                : 'ব্যানার ইমেজ বাছাই করুন'}
            </span>
            <span className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              যেকোনো সাইজের ছবিই নির্ধারিত ব্যানার ফ্রেমে অটো-ফিট হবে (আদর্শ অনুপাত ২:১ বা ১৬০০×৮০০ px)
            </span>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => void handleBannerImageUpload(e)}
              disabled={processingBannerImage}
              className="sr-only"
            />
          </label>
        ) : (
          <div className="relative">
            <Link2 className="pointer-events-none absolute top-[18px] left-3.5 h-4 w-4 text-[#64748B]" />
            <input
              type="url"
              value={bannerImageUrl}
              onChange={(e) => {
                setBannerImageUrl(e.target.value);
                setBannerImageFileName('');
                setBannerImageMeta('');
              }}
              placeholder="https://example.com/banner.webp"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 pl-10 font-mono text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
            />
          </div>
        )}

        {processingBannerImage && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-xs text-[#64748B] dark:text-[#94A3B8]">
              <span>{uploadStage || 'প্রসেস হচ্ছে...'}</span>
              <span className="tabular-nums">{toBengaliNumber(uploadProgress)}%</span>
            </div>
            <div className="h-2 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#253B5E]">
              <div
                className="h-full rounded-full bg-[#102447] transition-all duration-200 dark:bg-[#C4A46B]"
                style={{ width: `${Math.max(8, uploadProgress)}%` }}
              />
            </div>
          </div>
        )}

        <div>
          <div className="mb-1.5 flex items-center justify-between gap-2">
            <p className="text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
              প্রিভিউ (হুবহু যেমন হোমপেজে দেখাবে)
            </p>
            {isValidImageSource(bannerImageUrl) && (
              <button
                type="button"
                onClick={handleClearBannerImage}
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#BA1A1A] hover:underline"
              >
                <X className="h-3.5 w-3.5" />
                <span>ছবি সরান</span>
              </button>
            )}
          </div>
          <LiveBannerPreview
            title={title}
            subtitle={subtitle}
            ctaLabel={ctaLabel}
            ctaUrl={ctaUrl}
            imageUrl={bannerImageUrl}
            imageOnly={!showOverlayText}
          />
          {bannerImageMeta && (
            <p className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
              {bannerImageFileName ? `${bannerImageFileName} · ` : ''}
              {bannerImageMeta}
            </p>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
            ব্যানারে ক্লিক করলে যে লিংক খুলবে (ঐচ্ছিক)
          </label>
          <input
            type="text"
            value={ctaUrl}
            onChange={(e) => setCtaUrl(e.target.value)}
            placeholder="প্রয়োজন না হলে ফাঁকা রাখুন (যেমন: /explore)"
            className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 font-mono text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
          />
        </div>

        <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
          <input
            type="checkbox"
            checked={showOverlayText}
            onChange={(e) => setShowOverlayText(e.target.checked)}
            className="h-4 w-4 accent-[#102447]"
          />
          <span>ঐচ্ছিক: ছবির উপর আলাদা লেখা ও বাটন দেখাতে চাই</span>
        </label>

        {showOverlayText && (
          <div className="grid grid-cols-1 gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-4 sm:grid-cols-2 dark:border-[#253B5E] dark:bg-[#0B1526]">
            <div>
              <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                শিরোনাম *
              </label>
              <input
                type="text"
                maxLength={140}
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="বাংলা সাহিত্যের অমূল্য সংগ্রহ"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                উপশিরোনাম
              </label>
              <input
                type="text"
                maxLength={260}
                value={subtitle}
                onChange={(e) => setSubtitle(e.target.value)}
                placeholder="বিনামূল্যে পড়ুন ও ডাউনলোড করুন"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]"
              />
            </div>
            <div className="sm:col-span-2">
              <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                বাটনের লেখা
              </label>
              <input
                type="text"
                maxLength={60}
                value={ctaLabel}
                onChange={(e) => setCtaLabel(e.target.value)}
                placeholder="বই দেখুন"
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]"
              />
            </div>
          </div>
        )}

        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#0B192C] dark:text-[#F1F5F9]">
            <input
              type="checkbox"
              checked={activeOnCreate}
              onChange={(e) => setActiveOnCreate(e.target.checked)}
              className="h-4 w-4 accent-[#102447]"
            />
            <span>সংরক্ষণের সাথে সাথেই হোমপেজে দেখান</span>
          </label>

          <button
            type="submit"
            disabled={creatingBanner || processingBannerImage}
            className="inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#102447] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] disabled:opacity-60"
          >
            <Save className="h-4 w-4" />
            <span>{creatingBanner ? 'সংরক্ষণ হচ্ছে...' : 'ব্যানার সংরক্ষণ করুন'}</span>
          </button>
        </div>
      </form>

      {/* Banners List (Edit, Replace Image, Active/Inactive, Reorder, Delete) */}
      <section className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">সকল ব্যানারসমূহ</h2>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            মোট {toBengaliNumber(banners.length)} · সক্রিয় {toBengaliNumber(activeBannerCount)}
          </p>
        </div>

        <div className="mt-4 space-y-3">
          {banners.length === 0 ? (
            <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
              এখনো কোনো ব্যানার নেই। উপরের ফর্ম থেকে আপনার তৈরি করা ব্যানার ছবি আপলোড করুন।
            </p>
          ) : (
            banners.map((banner, idx) => {
              const isEditing = editingBannerId === banner.id;
              const isBusy = busyBannerId === banner.id;
              const isPure = banner.imageOnly === true || !banner.title.trim();

              return (
                <div
                  key={banner.id}
                  className="rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-3.5 dark:border-[#253B5E] dark:bg-[#0B1526]"
                >
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex min-w-0 items-center gap-3.5">
                      <div className="flex h-14 w-24 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-[#102447]">
                        {banner.imageUrl && !brokenThumbs[banner.id] ? (
                          <img
                            src={banner.imageUrl}
                            alt={banner.title || 'ব্যানার'}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenThumbs((prev) => ({
                                ...prev,
                                [banner.id]: true,
                              }))
                            }
                            className="h-full w-full object-cover"
                          />
                        ) : (
                          <ImagePlus className="h-5 w-5 text-white/45" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-[#0B192C] dark:text-[#F1F5F9]">
                          {isPure ? banner.title || 'ইমেজ ব্যানার' : banner.title}
                        </p>
                        <p className="truncate text-xs text-[#64748B] dark:text-[#94A3B8]">
                          {isPure
                            ? banner.ctaUrl
                              ? `শুধু ছবি · লিংক: ${banner.ctaUrl}`
                              : 'শুধু ছবি ব্যানার'
                            : banner.subtitle || banner.ctaUrl || 'লেখাসহ ব্যানার'}
                        </p>
                      </div>
                    </div>

                    <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={idx === 0 || isBusy}
                        onClick={() => void handleMoveBanner(idx, -1)}
                        aria-label="উপরে নিন"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white disabled:opacity-35 dark:border-[#253B5E] dark:bg-[#162C4E]"
                      >
                        <ArrowUp className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === banners.length - 1 || isBusy}
                        onClick={() => void handleMoveBanner(idx, 1)}
                        aria-label="নিচে নিন"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] bg-white disabled:opacity-35 dark:border-[#253B5E] dark:bg-[#162C4E]"
                      >
                        <ArrowDown className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() =>
                          isEditing ? cancelEditingBanner() : startEditingBanner(banner)
                        }
                        aria-label="ব্যানার সম্পাদনা"
                        className="inline-flex h-9 items-center gap-1 rounded-lg border border-[#E2E8F0] bg-white px-2.5 text-xs font-semibold text-[#0B192C] disabled:opacity-45 dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                        <span>{isEditing ? 'বন্ধ' : 'সম্পাদনা'}</span>
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleToggleBannerActive(banner)}
                        className={`inline-flex h-9 items-center rounded-lg border px-3 text-xs font-semibold disabled:opacity-45 ${
                          banner.active
                            ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800 dark:bg-emerald-900/25 dark:text-emerald-300'
                            : 'border-[#E2E8F0] bg-white text-[#64748B] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#94A3B8]'
                        }`}
                      >
                        {banner.active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                      </button>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setBannerToDelete(banner)}
                        aria-label="ব্যানার মুছুন"
                        className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#BA1A1A]/30 text-[#BA1A1A] disabled:opacity-45"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {/* Inline Edit Form */}
                  {isEditing && (
                    <form
                      onSubmit={handleSaveEdit}
                      className="mt-4 space-y-4 border-t border-[#E2E8F0] pt-4 dark:border-[#253B5E]"
                    >
                      {editError && (
                        <div
                          role="alert"
                          className="rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-3.5 py-2.5 text-xs font-medium text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]"
                        >
                          {editError}
                        </div>
                      )}

                      <div>
                        <p className="mb-1.5 text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]">
                          লাইভ প্রিভিউ
                        </p>
                        <LiveBannerPreview
                          title={editTitle}
                          subtitle={editSubtitle}
                          ctaLabel={editCtaLabel}
                          ctaUrl={editCtaUrl}
                          imageUrl={editImageUrl}
                          imageOnly={editImageOnly}
                        />
                      </div>

                      <div>
                        <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                            ব্যানার ছবি পরিবর্তন / প্রতিস্থাপন
                          </span>
                          <LiquidTabs<MediaMode>
                            ariaLabel="ব্যানার ছবি পরিবর্তনের মাধ্যম"
                            value={editImageMode}
                            onChange={(mode) => setEditImageMode(mode)}
                            options={[
                              { value: 'upload', label: 'ছবি আপলোড' },
                              { value: 'url', label: 'HTTPS লিংক' },
                            ]}
                          />
                        </div>

                        {editImageMode === 'upload' ? (
                          <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-white px-4 py-4 text-center transition-colors hover:border-[#102447] dark:border-[#253B5E] dark:bg-[#0F213D] dark:hover:border-[#C4A46B]">
                            <ImagePlus className="h-5 w-5 text-[#102447] dark:text-[#C4A46B]" />
                            <span className="mt-1 text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                              {processingEditImage
                                ? editUploadStage || 'ছবি প্রস্তুত হচ্ছে...'
                                : 'নতুন ছবি নির্বাচন করে প্রতিস্থাপন করুন'}
                            </span>
                            {editImageFileName && !processingEditImage && (
                              <span className="mt-0.5 text-[11px] text-emerald-700 dark:text-emerald-300">
                                {editImageFileName} {editImageMeta ? `· ${editImageMeta}` : ''}
                              </span>
                            )}
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => void handleEditImageUpload(e)}
                              disabled={processingEditImage}
                              className="sr-only"
                            />
                          </label>
                        ) : (
                          <input
                            type="url"
                            value={editImageUrl.startsWith('data:') ? '' : editImageUrl}
                            onChange={(e) => {
                              setEditImageUrl(e.target.value);
                              setEditImageFileName('');
                              setEditImageMeta('');
                            }}
                            placeholder="https://example.com/banner.webp"
                            className="min-h-[42px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3.5 font-mono text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]"
                          />
                        )}

                        {processingEditImage && (
                          <div className="mt-2">
                            <div className="h-2 overflow-hidden rounded-full bg-[#E2E8F0] dark:bg-[#253B5E]">
                              <div
                                className="h-full rounded-full bg-[#102447] transition-all duration-200 dark:bg-[#C4A46B]"
                                style={{ width: `${Math.max(8, editUploadProgress)}%` }}
                              />
                            </div>
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                          Redirect Link (ঐচ্ছিক)
                        </label>
                        <input
                          type="text"
                          value={editCtaUrl}
                          onChange={(e) => setEditCtaUrl(e.target.value)}
                          placeholder="/explore বা https://..."
                          className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 font-mono text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]"
                        />
                      </div>

                      <label className="flex cursor-pointer items-center gap-2.5 text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
                        <input
                          type="checkbox"
                          checked={!editImageOnly}
                          onChange={(e) => setEditImageOnly(!e.target.checked)}
                          className="h-4 w-4 accent-[#102447]"
                        />
                        <span>ছবির উপর আলাদা লেখা ও বাটন দেখান</span>
                      </label>

                      {!editImageOnly && (
                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                              শিরোনাম *
                            </label>
                            <input
                              type="text"
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]"
                            />
                          </div>
                          <div>
                            <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                              উপশিরোনাম
                            </label>
                            <input
                              type="text"
                              value={editSubtitle}
                              onChange={(e) => setEditSubtitle(e.target.value)}
                              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]"
                            />
                          </div>
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                              বাটনের লেখা (ঐচ্ছিক)
                            </label>
                            <input
                              type="text"
                              value={editCtaLabel}
                              onChange={(e) => setEditCtaLabel(e.target.value)}
                              placeholder="বই দেখুন"
                              className="mt-1 min-h-[42px] w-full rounded-xl border border-[#E2E8F0] bg-white px-3 text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]"
                            />
                          </div>
                        </div>
                      )}

                      <label className="flex cursor-pointer items-center gap-2.5 text-sm font-medium text-[#0B192C] dark:text-[#F1F5F9]">
                        <input
                          type="checkbox"
                          checked={editActive}
                          onChange={(e) => setEditActive(e.target.checked)}
                          className="h-4 w-4 accent-[#102447]"
                        />
                        <span>হোমপেজে সক্রিয় রাখুন</span>
                      </label>

                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="submit"
                          disabled={savingEdit || processingEditImage}
                          className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#102447] px-4 text-xs font-semibold text-white hover:bg-[#17365D] disabled:opacity-60"
                        >
                          <Save className="h-3.5 w-3.5" />
                          <span>{savingEdit ? 'সংরক্ষণ হচ্ছে...' : 'পরিবর্তন সংরক্ষণ'}</span>
                        </button>
                        <button
                          type="button"
                          onClick={cancelEditingBanner}
                          className="inline-flex min-h-[40px] items-center rounded-xl border border-[#E2E8F0] bg-white px-4 text-xs font-semibold text-[#64748B] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#94A3B8]"
                        >
                          বাতিল
                        </button>
                      </div>
                    </form>
                  )}
                </div>
              );
            })
          )}
        </div>
      </section>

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

      <ConfirmDialog
        open={Boolean(bannerToDelete)}
        title="ব্যানারটি মুছে ফেলবেন?"
        description={
          bannerToDelete ? `“${bannerToDelete.title}” ব্যানারটি স্থায়ীভাবে মুছে ফেলা হবে।` : ''
        }
        confirmLabel="হ্যাঁ, মুছে ফেলুন"
        destructive
        loading={deleting}
        onCancel={() => setBannerToDelete(null)}
        onConfirm={() => void handleDeleteBanner()}
      />
    </div>
  );
}

import {
  ArrowDown,
  ArrowUp,
  Check,
  Eye,
  EyeOff,
  FolderPlus,
  ImagePlus,
  Link2,
  Pencil,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { ConfirmDialog } from '../components/common/ConfirmDialog.tsx';
import { LiquidTabs } from '../components/common/LiquidTabs.tsx';
import {
  createCategory,
  deleteCategory,
  fetchAdminBooks,
  fetchAdminCategories,
  importStarterCategories,
  reorderCategories,
  toggleCategoryActive,
  updateCategory,
} from '../services/api.ts';
import type { Book, Category } from '../types/index.ts';
import {
  computeDynamicCategoryBookCounts,
  filterCategoriesByQuery,
  normalizeCategoryName,
} from '../utils/categories.ts';
import {
  CATEGORY_COLOR_OPTIONS,
  CATEGORY_ICON_OPTIONS,
  getCategorySoftBg,
  normalizeCategoryColor,
  renderCategoryIcon,
} from '../utils/categoryIcons.tsx';
import { toBengaliNumber } from '../utils/format.ts';
import {
  compressImageToDataUrl,
  formatFileSizeLabel,
  isValidImageSource,
} from '../utils/mediaUpload.ts';

type StatusFilter = 'all' | 'active' | 'inactive';
type MediaMode = 'upload' | 'url';

export function CategoryManagement() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [books, setBooks] = useState<Book[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');

  // Form state (shared for create & edit)
  const [formOpen, setFormOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState('book');
  const [color, setColor] = useState('#102447');
  const [imageMode, setImageMode] = useState<MediaMode>('upload');
  const [imageUrl, setImageUrl] = useState('');
  const [imageMeta, setImageMeta] = useState('');
  const [processingImage, setProcessingImage] = useState(false);
  const [orderIndex, setOrderIndex] = useState('0');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const savingRef = useRef(false);
  const [formError, setFormError] = useState('');

  // Row actions
  const [busyId, setBusyId] = useState<string | null>(null);
  const [categoryToDelete, setCategoryToDelete] = useState<Category | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [importing, setImporting] = useState(false);

  const formRef = useRef<HTMLFormElement>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [cats, adminBooks] = await Promise.all([
        fetchAdminCategories(),
        fetchAdminBooks().catch(() => ({ books: [] as Book[], stats: null })),
      ]);
      setCategories(cats);
      setBooks(adminBooks.books);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'বিভাগের তালিকা লোড করা যায়নি।';
      setError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const totalBookCounts = useMemo(
    () => computeDynamicCategoryBookCounts(books, categories, { publishedOnly: false }),
    [books, categories]
  );

  const publishedBookCounts = useMemo(
    () => computeDynamicCategoryBookCounts(books, categories, { publishedOnly: true }),
    [books, categories]
  );

  const filteredCategories = useMemo(() => {
    const byQuery = filterCategoriesByQuery(categories, search);
    if (statusFilter === 'active') return byQuery.filter((c) => c.active);
    if (statusFilter === 'inactive') return byQuery.filter((c) => !c.active);
    return byQuery;
  }, [categories, search, statusFilter]);

  const activeCount = useMemo(() => categories.filter((c) => c.active).length, [categories]);
  const inactiveCount = categories.length - activeCount;

  const resetForm = () => {
    setEditingCategory(null);
    setName('');
    setIcon('book');
    setColor('#102447');
    setImageMode('upload');
    setImageUrl('');
    setImageMeta('');
    const nextOrder = categories.reduce((max, c) => Math.max(max, c.orderIndex), -1) + 1;
    setOrderIndex(String(nextOrder));
    setActive(true);
    setFormError('');
  };

  const openCreateForm = () => {
    resetForm();
    setFormOpen(true);
    setSuccess('');
    setError('');
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const openEditForm = (cat: Category) => {
    setEditingCategory(cat);
    setName(cat.name);
    setIcon(cat.icon || 'book');
    setColor(normalizeCategoryColor(cat.color));
    setImageUrl(cat.imageUrl || '');
    setImageMode(cat.imageUrl?.startsWith('http') ? 'url' : 'upload');
    setImageMeta('');
    setOrderIndex(String(cat.orderIndex));
    setActive(cat.active);
    setFormError('');
    setSuccess('');
    setError('');
    setFormOpen(true);
    window.requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  };

  const closeForm = () => {
    setFormOpen(false);
    setFormError('');
    setEditingCategory(null);
  };

  const handleImageFileChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    setFormError('');
    setProcessingImage(true);
    try {
      const result = await compressImageToDataUrl(file, {
        maxWidth: 320,
        maxHeight: 320,
        quality: 0.84,
      });
      setImageUrl(result.dataUrl);
      setImageMeta(`${result.width}×${result.height}px · ${formatFileSizeLabel(result.sizeBytes)}`);
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'ছবিটি প্রক্রিয়া করা যায়নি।');
    } finally {
      setProcessingImage(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (savingRef.current || processingImage) return;
    setFormError('');
    setSuccess('');
    setError('');

    const cleanName = name.trim();
    if (!cleanName) {
      setFormError('অনুগ্রহ করে বিভাগের নাম লিখুন।');
      return;
    }

    const normName = normalizeCategoryName(cleanName);
    const duplicate = categories.find(
      (c) =>
        (!editingCategory || c.id !== editingCategory.id) &&
        normalizeCategoryName(c.name) === normName
    );
    if (duplicate) {
      setFormError(`“${cleanName}” নামে একটি বিভাগ ইতিমধ্যেই রয়েছে। অনুগ্রহ করে ভিন্ন নাম দিন।`);
      return;
    }

    const cleanImg = imageUrl.trim();
    if (cleanImg && !isValidImageSource(cleanImg)) {
      setFormError('বৈধ ছবি আপলোড করুন অথবা https:// দিয়ে শুরু হওয়া ছবির লিংক দিন।');
      return;
    }

    const parsedOrder = Number.parseInt(orderIndex.trim(), 10);
    const safeOrder = Number.isFinite(parsedOrder) && parsedOrder >= 0 ? parsedOrder : 0;

    savingRef.current = true;
    setSaving(true);
    try {
      if (editingCategory) {
        const updated = await updateCategory(editingCategory.id, {
          name: cleanName,
          icon,
          color,
          imageUrl: cleanImg,
          orderIndex: safeOrder,
          active,
        });
        setCategories((prev) =>
          prev
            .map((c) => (c.id === updated.id ? updated : c))
            .sort((a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name, 'bn'))
        );
        setSuccess(`“${updated.name}” বিভাগটি সফলভাবে আপডেট করা হয়েছে।`);
        setFormOpen(false);
        setEditingCategory(null);
      } else {
        const created = await createCategory({
          name: cleanName,
          icon,
          color,
          imageUrl: cleanImg,
          orderIndex: safeOrder,
          active,
        });
        setCategories((prev) =>
          [...prev, created].sort(
            (a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name, 'bn')
          )
        );
        setSuccess(`“${created.name}” বিভাগটি সফলভাবে তৈরি হয়েছে।`);
        setFormOpen(false);
      }
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'বিভাগ সংরক্ষণ করা যায়নি।');
    } finally {
      savingRef.current = false;
      setSaving(false);
    }
  };

  const handleToggleActive = async (cat: Category) => {
    setBusyId(cat.id);
    setError('');
    setSuccess('');
    try {
      const updated = await toggleCategoryActive(cat.id, !cat.active);
      setCategories((prev) => prev.map((c) => (c.id === cat.id ? updated : c)));
      setSuccess(
        updated.active
          ? `“${updated.name}” বিভাগটি সক্রিয় করা হয়েছে।`
          : `“${updated.name}” বিভাগটি নিষ্ক্রিয় করা হয়েছে — এটি পাঠকদের কাছে দেখাবে না।`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বিভাগের অবস্থা পরিবর্তন করা যায়নি।');
    } finally {
      setBusyId(null);
    }
  };

  const handleMove = async (index: number, direction: -1 | 1) => {
    if (statusFilter !== 'all' || search.trim()) return;
    const target = index + direction;
    if (target < 0 || target >= categories.length) return;
    const prevSnapshot = categories;
    const next = [...categories];
    const [moved] = next.splice(index, 1);
    next.splice(target, 0, moved);
    const reordered = next.map((c, idx) => ({ ...c, orderIndex: idx }));
    setCategories(reordered);
    setBusyId(moved.id);
    setError('');
    setSuccess('');
    try {
      await reorderCategories(reordered.map((c) => c.id));
      setSuccess('বিভাগের প্রদর্শনের ক্রম সংরক্ষিত হয়েছে।');
    } catch (err) {
      setCategories(prevSnapshot);
      setError(err instanceof Error ? err.message : 'বিভাগের ক্রম সংরক্ষণ করা যায়নি।');
    } finally {
      setBusyId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!categoryToDelete) return;
    setDeleting(true);
    setError('');
    setSuccess('');
    try {
      const result = await deleteCategory(categoryToDelete.id);
      setCategories((prev) => prev.filter((c) => c.id !== categoryToDelete.id));
      setBooks((prev) =>
        prev.map((book) => {
          const nextIds = (book.categoryIds ?? []).filter((cid) => cid !== categoryToDelete.id);
          const nextLegacy = book.category === categoryToDelete.id ? nextIds[0] : book.category;
          return {
            ...book,
            ...(nextIds.length > 0 ? { categoryIds: nextIds } : { categoryIds: undefined }),
            category: nextLegacy,
          };
        })
      );
      if (editingCategory?.id === categoryToDelete.id) {
        closeForm();
      }
      setSuccess(
        result.updatedBooksCount > 0
          ? `“${categoryToDelete.name}” বিভাগটি মুছে ফেলা হয়েছে। কোনো বই মুছে যায়নি (${toBengaliNumber(result.updatedBooksCount)}টি বই থেকে এই বিভাগটি সরানো হয়েছে)।`
          : `“${categoryToDelete.name}” বিভাগটি সফলভাবে মুছে ফেলা হয়েছে। কোনো বই মুছে যায়নি।`
      );
      setCategoryToDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বিভাগটি মুছে ফেলা যায়নি।');
    } finally {
      setDeleting(false);
    }
  };

  const handleImportDefaults = async () => {
    if (importing) return;
    setImporting(true);
    setError('');
    setSuccess('');
    try {
      const result = await importStarterCategories();
      setCategories(result.categories);
      setSuccess(
        result.added > 0
          ? `${toBengaliNumber(result.added)}টি প্রাথমিক বিভাগ ডাটাবেসে যোগ করা হয়েছে। আপনি এখন এগুলো ইচ্ছেমতো পরিবর্তন বা মুছে ফেলতে পারবেন।`
          : 'সব প্রাথমিক বিভাগ ইতিমধ্যেই ডাটাবেসে রয়েছে।'
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'বিভাগ ইমপোর্ট করা যায়নি।');
    } finally {
      setImporting(false);
    }
  };

  const inputClass =
    'mt-1.5 min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 text-[15px] text-[#0B192C] placeholder:text-[#94A3B8] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15 dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9] dark:focus:border-[#C4A46B]';

  const canReorder = statusFilter === 'all' && !search.trim();
  const safePreviewColor = normalizeCategoryColor(color);

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9] sm:text-[30px]">
            বিভাগ পরিচালনা
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            বইয়ের বিভাগ তৈরি, সাজানো, সক্রিয়/নিষ্ক্রিয় এবং পরিবর্তন করুন
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => void loadData()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-white px-3.5 text-xs font-semibold text-[#0B192C] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#F1F5F9]"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">রিফ্রেশ</span>
          </button>
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex min-h-[42px] shrink-0 items-center justify-center gap-1.5 rounded-xl bg-[#102447] px-4 text-sm font-semibold text-white whitespace-nowrap transition-colors hover:bg-[#17365D]"
          >
            <Plus className="h-4 w-4" />
            <span>নতুন বিভাগ</span>
          </button>
        </div>
      </div>

      {/* Summary Stats */}
      <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 dark:border-[#253B5E] dark:bg-[#0F213D]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">মোট বিভাগ</p>
          <p className="mt-1 text-2xl font-bold text-[#0B192C] tabular-nums dark:text-[#F1F5F9]">
            {toBengaliNumber(categories.length)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 dark:border-[#253B5E] dark:bg-[#0F213D]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">সক্রিয় বিভাগ</p>
          <p className="mt-1 text-2xl font-bold text-emerald-700 tabular-nums dark:text-emerald-400">
            {toBengaliNumber(activeCount)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 dark:border-[#253B5E] dark:bg-[#0F213D]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">নিষ্ক্রিয় বিভাগ</p>
          <p className="mt-1 text-2xl font-bold text-[#64748B] tabular-nums dark:text-[#94A3B8]">
            {toBengaliNumber(inactiveCount)}
          </p>
        </div>
        <div className="rounded-2xl border border-[#E2E8F0] bg-white p-3.5 dark:border-[#253B5E] dark:bg-[#0F213D]">
          <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">মোট বই</p>
          <p className="mt-1 text-2xl font-bold text-[#102447] tabular-nums dark:text-[#C4A46B]">
            {toBengaliNumber(books.length)}
          </p>
        </div>
      </div>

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

      {/* Create / Edit Form */}
      {formOpen && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="mt-5 space-y-5 scroll-mt-20 rounded-2xl border border-[#102447]/20 bg-white p-5 shadow-sm dark:border-[#C4A46B]/30 dark:bg-[#0F213D] sm:p-6"
        >
          <div className="flex items-center justify-between gap-2 border-b border-[#E2E8F0] pb-3 dark:border-[#253B5E]">
            <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">
              {editingCategory ? `বিভাগ সম্পাদনা: ${editingCategory.name}` : 'নতুন বিভাগ তৈরি করুন'}
            </h2>
            <button
              type="button"
              onClick={closeForm}
              aria-label="ফর্ম বন্ধ করুন"
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-[#E2E8F0] text-[#64748B] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:text-[#94A3B8]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {formError && (
            <div
              role="alert"
              className="rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-2.5 text-sm font-medium text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]"
            >
              {formError}
            </div>
          )}

          {/* Live Preview */}
          <div className="flex items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-3.5 dark:border-[#253B5E] dark:bg-[#0B1526]">
            <span
              className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl"
              style={{
                backgroundColor: getCategorySoftBg(safePreviewColor, 0.16),
                color: safePreviewColor,
              }}
            >
              {imageUrl.trim() && isValidImageSource(imageUrl) ? (
                <img
                  src={imageUrl.trim()}
                  alt=""
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                renderCategoryIcon(icon, 'h-6 w-6')
              )}
            </span>
            <span
              className="h-8 w-[2.5px] shrink-0 rounded-full"
              style={{ backgroundColor: safePreviewColor }}
            />
            <div className="min-w-0">
              <p className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">লাইভ প্রিভিউ</p>
              <p className="truncate text-[16px] font-bold text-[#0B192C] dark:text-[#F1F5F9]">
                {name.trim() || 'বিভাগের নাম'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-[1fr_140px]">
            <div>
              <label
                htmlFor="cat-name"
                className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
              >
                বিভাগের নাম <span className="text-[#BA1A1A]">*</span>
              </label>
              <input
                id="cat-name"
                type="text"
                maxLength={80}
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="যেমন: প্রোগ্রামিং, ইতিহাস, উপন্যাস"
                className={inputClass}
              />
            </div>

            <div>
              <label
                htmlFor="cat-order"
                className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
              >
                প্রদর্শন ক্রম
              </label>
              <input
                id="cat-order"
                type="number"
                min={0}
                value={orderIndex}
                onChange={(e) => setOrderIndex(e.target.value)}
                className={`${inputClass} tabular-nums`}
              />
            </div>
          </div>

          {/* Icon Picker */}
          <div>
            <span className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              বিভাগের আইকন নির্বাচন করুন
            </span>
            <div className="mt-2 grid grid-cols-4 gap-2 sm:grid-cols-7">
              {CATEGORY_ICON_OPTIONS.map((opt) => {
                const selected = icon === opt.key;
                return (
                  <button
                    key={opt.key}
                    type="button"
                    onClick={() => setIcon(opt.key)}
                    title={opt.label}
                    className={`flex flex-col items-center justify-center gap-1 rounded-xl border px-2 py-2.5 text-[11px] font-medium transition-all ${
                      selected
                        ? 'border-[#102447] bg-[#102447]/8 text-[#102447] ring-1 ring-[#102447]/20 dark:border-[#C4A46B] dark:bg-[#C4A46B]/15 dark:text-[#E5CA97]'
                        : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#64748B] hover:border-[#CBD5E1] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#94A3B8]'
                    }`}
                  >
                    {renderCategoryIcon(opt.key, 'h-5 w-5')}
                    <span className="truncate">{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Accent Color Picker */}
          <div>
            <span className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              রঙ নির্বাচন করুন
            </span>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {CATEGORY_COLOR_OPTIONS.map((swatch) => {
                const selected = safePreviewColor === swatch.hex.toUpperCase();
                return (
                  <button
                    key={swatch.hex}
                    type="button"
                    title={swatch.label}
                    aria-label={swatch.label}
                    onClick={() => setColor(swatch.hex)}
                    className={`flex h-9 w-9 items-center justify-center rounded-xl border-2 transition-transform active:scale-95 ${
                      selected ? 'scale-105 border-[#0B192C] dark:border-white' : 'border-transparent'
                    }`}
                    style={{ backgroundColor: swatch.hex }}
                  >
                    {selected && <Check className="h-4 w-4 text-white" strokeWidth={2.6} />}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Optional Image Upload or URL */}
          <div>
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                বিভাগের ছবি (ঐচ্ছিক — দিলে আইকনের বদলে দেখাবে)
              </span>
              <LiquidTabs<MediaMode>
                ariaLabel="বিভাগের ছবির মাধ্যম"
                value={imageMode}
                onChange={(mode) => {
                  setImageMode(mode);
                  if (mode === 'url' && imageUrl.startsWith('data:')) {
                    setImageUrl('');
                    setImageMeta('');
                  } else if (mode === 'upload' && imageUrl.startsWith('http')) {
                    setImageUrl('');
                    setImageMeta('');
                  }
                }}
                options={[
                  { value: 'upload', label: 'ছবি আপলোড' },
                  { value: 'url', label: 'HTTPS লিংক' },
                ]}
              />
            </div>

            {imageMode === 'upload' ? (
              <label className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-[#CBD5E1] bg-[#F7F8FA] px-4 py-4 text-center transition-colors hover:border-[#102447] dark:border-[#253B5E] dark:bg-[#0B1526] dark:hover:border-[#C4A46B]">
                <ImagePlus className="h-5 w-5 text-[#102447] dark:text-[#C4A46B]" />
                <span className="mt-1 text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                  {processingImage ? 'ছবি সংকুচিত হচ্ছে...' : 'ছোট বর্গাকার ছবি বাছাই করুন (JPG, PNG, WebP)'}
                </span>
                <input
                  type="file"
                  accept="image/*"
                  onChange={(e) => void handleImageFileChange(e)}
                  disabled={processingImage}
                  className="sr-only"
                />
              </label>
            ) : (
              <div className="relative">
                <Link2 className="pointer-events-none absolute top-[20px] left-3.5 h-4 w-4 text-[#64748B]" />
                <input
                  type="url"
                  value={imageUrl.startsWith('data:') ? '' : imageUrl}
                  onChange={(e) => {
                    setImageUrl(e.target.value);
                    setImageMeta('');
                  }}
                  placeholder="https://example.com/category.webp"
                  className={`${inputClass} mt-0 pl-10 font-mono text-[13px]`}
                />
              </div>
            )}

            {imageUrl.trim() && (
              <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3 py-2 text-xs dark:border-[#253B5E] dark:bg-[#0B1526]">
                <span className="truncate text-[#64748B] dark:text-[#94A3B8]">
                  {imageMeta || 'কাস্টম ছবি যুক্ত আছে'}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setImageUrl('');
                    setImageMeta('');
                  }}
                  className="inline-flex items-center gap-1 font-semibold text-[#BA1A1A] hover:underline"
                >
                  <X className="h-3.5 w-3.5" />
                  <span>ছবি সরান</span>
                </button>
              </div>
            )}
          </div>

          <label className="flex cursor-pointer items-center gap-3 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-3 dark:border-[#253B5E] dark:bg-[#0B1526]">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 accent-[#102447]"
            />
            <span className="text-sm font-medium text-[#0B192C] dark:text-[#F1F5F9]">
              সক্রিয় রাখুন (পাঠকদের বিভাগ তালিকায় প্রদর্শিত হবে)
            </span>
          </label>

          <div className="flex flex-col-reverse gap-2.5 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={closeForm}
              className="min-h-[44px] rounded-xl border border-[#E2E8F0] bg-white px-5 text-sm font-semibold text-[#0B192C] hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
            >
              বাতিল করুন
            </button>
            <button
              type="submit"
              disabled={saving || processingImage}
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#102447] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>
                {saving
                  ? 'সংরক্ষণ হচ্ছে...'
                  : editingCategory
                    ? 'পরিবর্তন সংরক্ষণ করুন'
                    : 'বিভাগ তৈরি করুন'}
              </span>
            </button>
          </div>
        </form>
      )}

      {/* Search & Status Filter */}
      <div className="mt-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-1 items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-1.5 transition-colors focus-within:border-[#102447]/60 dark:border-[#253B5E] dark:bg-[#0F213D] dark:focus-within:border-[#C4A46B]/70 md:max-w-md">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="বিভাগের নাম খুঁজুন..."
            aria-label="বিভাগ খুঁজুন"
            className="min-h-[40px] flex-1 appearance-none bg-transparent px-3 text-[15px] text-[#0B192C] placeholder:text-[#94A3B8] focus:outline-none dark:text-[#F1F5F9]"
          />
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#64748B] dark:bg-[#0B1526] dark:text-[#94A3B8]">
            <Search className="h-4 w-4" />
          </span>
        </div>

        <div className="w-full md:w-[320px]">
          <LiquidTabs<StatusFilter>
            ariaLabel="বিভাগের অবস্থা ফিল্টার"
            value={statusFilter}
            onChange={setStatusFilter}
            options={[
              { value: 'all', label: `সব (${toBengaliNumber(categories.length)})` },
              { value: 'active', label: `সক্রিয় (${toBengaliNumber(activeCount)})` },
              { value: 'inactive', label: 'নিষ্ক্রিয়' },
            ]}
          />
        </div>
      </div>

      {/* Category List */}
      {loading ? (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-24 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white dark:border-[#253B5E] dark:bg-[#0F213D]"
            />
          ))}
        </div>
      ) : categories.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#102447]/8 text-[#102447] dark:bg-[#C4A46B]/15 dark:text-[#C4A46B]">
            <FolderPlus className="h-7 w-7" />
          </div>
          <h2 className="mt-3 text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">
            এখনো কোনো বিভাগ তৈরি করা হয়নি
          </h2>
          <p className="mx-auto mt-1 max-w-md text-sm text-[#64748B] dark:text-[#94A3B8]">
            আপনার প্রয়োজনমতো নতুন বিভাগ তৈরি করুন অথবা এক ক্লিকে ৬টি প্রাথমিক বিভাগ ডাটাবেসে যোগ করুন।
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={openCreateForm}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#102447] px-5 text-sm font-semibold text-white hover:bg-[#17365D]"
            >
              <Plus className="h-4 w-4" />
              <span>নতুন বিভাগ তৈরি করুন</span>
            </button>
            <button
              type="button"
              disabled={importing}
              onClick={() => void handleImportDefaults()}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-5 text-sm font-semibold text-[#102447] hover:bg-[#E8EEF7] disabled:opacity-60 dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
            >
              <Sparkles className="h-4 w-4" />
              <span>{importing ? 'যোগ হচ্ছে...' : 'প্রাথমিক বিভাগগুলো যোগ করুন'}</span>
            </button>
          </div>
        </div>
      ) : filteredCategories.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center dark:border-[#253B5E] dark:bg-[#0F213D]">
          <p className="text-[15px] text-[#64748B] dark:text-[#94A3B8]">
            অনুসন্ধান অনুযায়ী কোনো বিভাগ পাওয়া যায়নি।
          </p>
        </div>
      ) : (
        <div className="mt-5 space-y-3">
          {filteredCategories.map((cat, idx) => {
            const safeColor = normalizeCategoryColor(cat.color);
            const totalCount = totalBookCounts[cat.id] ?? 0;
            const pubCount = publishedBookCounts[cat.id] ?? 0;
            const isBusy = busyId === cat.id;

            return (
              <article
                key={cat.id}
                className="rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm transition-opacity dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-5"
              >
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex min-w-0 items-center gap-3.5">
                    <span
                      className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl"
                      style={{
                        backgroundColor: getCategorySoftBg(safeColor, 0.15),
                        color: safeColor,
                      }}
                    >
                      {cat.imageUrl ? (
                        <img
                          src={cat.imageUrl}
                          alt={cat.name}
                          referrerPolicy="no-referrer"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        renderCategoryIcon(cat.icon, 'h-6 w-6')
                      )}
                    </span>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <h2 className="truncate text-[17px] font-bold text-[#0B192C] dark:text-[#F1F5F9]">
                          {cat.name}
                        </h2>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                            cat.active
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                              : 'bg-[#F1F5F9] text-[#64748B] dark:bg-[#1E3352] dark:text-[#94A3B8]'
                          }`}
                        >
                          {cat.active ? 'সক্রিয়' : 'নিষ্ক্রিয়'}
                        </span>
                      </div>
                      <p className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[#64748B] tabular-nums dark:text-[#94A3B8]">
                        <span>ক্রম: {toBengaliNumber(cat.orderIndex + 1)}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-semibold text-[#102447] dark:text-[#C4A46B]">
                          মোট {toBengaliNumber(totalCount)}টি বই
                        </span>
                        {pubCount !== totalCount && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span>প্রকাশিত {toBengaliNumber(pubCount)}টি</span>
                          </>
                        )}
                        <span aria-hidden="true">·</span>
                        <span className="font-mono text-[11px] opacity-80">{cat.id}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                    {canReorder && (
                      <>
                        <button
                          type="button"
                          disabled={idx === 0 || isBusy}
                          onClick={() => void handleMove(idx, -1)}
                          aria-label="উপরে নিন"
                          title="উপরে নিন"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0B192C] hover:bg-[#F7F8FA] disabled:opacity-35 dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
                        >
                          <ArrowUp className="h-4 w-4" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === categories.length - 1 || isBusy}
                          onClick={() => void handleMove(idx, 1)}
                          aria-label="নিচে নিন"
                          title="নিচে নিন"
                          className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#E2E8F0] bg-white text-[#0B192C] hover:bg-[#F7F8FA] disabled:opacity-35 dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
                        >
                          <ArrowDown className="h-4 w-4" />
                        </button>
                      </>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => openEditForm(cat)}
                      className="inline-flex h-9 items-center gap-1 rounded-xl border border-[#E2E8F0] bg-white px-3 text-xs font-semibold text-[#0B192C] hover:bg-[#F7F8FA] disabled:opacity-50 dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      <span>সম্পাদনা</span>
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleToggleActive(cat)}
                      className={`inline-flex h-9 items-center gap-1 rounded-xl border px-3 text-xs font-semibold disabled:opacity-50 ${
                        cat.active
                          ? 'border-emerald-600/30 bg-emerald-50 text-emerald-800 hover:bg-emerald-100/70 dark:bg-emerald-900/25 dark:text-emerald-300'
                          : 'border-[#E2E8F0] bg-[#F7F8FA] text-[#64748B] hover:bg-[#E8EEF7] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#94A3B8]'
                      }`}
                    >
                      {cat.active ? (
                        <>
                          <EyeOff className="h-3.5 w-3.5" />
                          <span>নিষ্ক্রিয়</span>
                        </>
                      ) : (
                        <>
                          <Eye className="h-3.5 w-3.5" />
                          <span>সক্রিয়</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => setCategoryToDelete(cat)}
                      aria-label={`${cat.name} মুছে ফেলুন`}
                      title="বিভাগ মুছুন"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#BA1A1A]/30 bg-white text-[#BA1A1A] hover:bg-[#FFDAD6]/45 disabled:opacity-50 dark:bg-transparent dark:text-[#FFB4AB]"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        open={Boolean(categoryToDelete)}
        title="বিভাগটি মুছে ফেলবেন?"
        description={
          categoryToDelete
            ? `“${categoryToDelete.name}” বিভাগটি মুছে ফেলা হবে। এই বিভাগের অন্তর্ভুক্ত কোনো বই বা PDF ফাইল মুছে যাবে না (বইগুলো সম্পূর্ণ নিরাপদ থাকবে)।`
            : ''
        }
        confirmLabel="হ্যাঁ, বিভাগ মুছুন"
        destructive
        loading={deleting}
        onCancel={() => setCategoryToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}

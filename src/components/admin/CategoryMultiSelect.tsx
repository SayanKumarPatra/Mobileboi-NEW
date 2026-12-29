import { Check, FolderPlus } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { getCachedCategories, subscribeCategories } from '../../services/api.ts';
import type { Category } from '../../types/index.ts';
import {
  getCategorySoftBg,
  normalizeCategoryColor,
  renderCategoryIcon,
} from '../../utils/categoryIcons.tsx';

interface CategoryMultiSelectProps {
  selectedIds: string[];
  onChange: (nextIds: string[]) => void;
  /** When editing, legacy single category value may resolve to an existing category ID once loaded. */
  legacyCategory?: string;
}

export function CategoryMultiSelect({
  selectedIds,
  onChange,
  legacyCategory,
}: CategoryMultiSelectProps) {
  const [allCategories, setAllCategories] = useState<Category[]>(() => getCachedCategories() ?? []);
  const [loading, setLoading] = useState<boolean>(() => !getCachedCategories());
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const unsub = subscribeCategories(
      (list) => {
        if (!active) return;
        setAllCategories(list);
        setError('');
        setLoading(false);
      },
      {
        activeOnly: false,
        onError: (msg) => {
          if (!active) return;
          setError(msg);
          setLoading(false);
        },
      }
    );
    return () => {
      active = false;
      unsub();
    };
  }, []);

  // Show all active categories; also preserve already-selected inactive categories during edit
  const visibleCategories = useMemo(() => {
    const selectedSet = new Set(selectedIds);
    return allCategories.filter((cat) => cat.active || selectedSet.has(cat.id));
  }, [allCategories, selectedIds]);

  const toggleCategory = (categoryId: string) => {
    if (selectedIds.includes(categoryId)) {
      onChange(selectedIds.filter((id) => id !== categoryId));
    } else {
      onChange([...selectedIds, categoryId]);
    }
  };

  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <div>
          <span className="text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
            বিভাগ নির্বাচন করুন
          </span>
          <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
            একটি বই এক বা একাধিক বিভাগে রাখতে পারবেন (বই ডুপ্লিকেট হবে না)
          </p>
        </div>
        <Link
          to="/admin/categories"
          className="text-xs font-semibold text-[#102447] hover:underline dark:text-[#C4A46B]"
        >
          + বিভাগ পরিচালনা
        </Link>
      </div>

      {loading ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {[1, 2, 3].map((idx) => (
            <div
              key={idx}
              className="h-11 animate-pulse rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#0B1526]"
            />
          ))}
        </div>
      ) : error ? (
        <div className="rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/50 px-3.5 py-2.5 text-xs text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]">
          {error}
        </div>
      ) : visibleCategories.length === 0 ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-dashed border-[#CBD5E1] bg-[#F7F8FA] px-4 py-3.5 dark:border-[#253B5E] dark:bg-[#0B1526]">
          <div className="flex items-center gap-2 text-xs text-[#64748B] dark:text-[#94A3B8]">
            <FolderPlus className="h-4 w-4 shrink-0" />
            <span>এখনো কোনো সক্রিয় বিভাগ তৈরি করা হয়নি।</span>
          </div>
          <Link
            to="/admin/categories"
            className="rounded-lg bg-[#102447] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#17365D]"
          >
            বিভাগ তৈরি করুন
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {visibleCategories.map((cat) => {
            const selected = selectedIds.includes(cat.id);
            const safeColor = normalizeCategoryColor(cat.color);
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleCategory(cat.id)}
                className={`flex min-h-[46px] items-center justify-between gap-2.5 rounded-xl border px-3 py-2 text-left transition-all ${
                  selected
                    ? 'border-[#102447] bg-[#102447]/[0.06] ring-1 ring-[#102447]/15 dark:border-[#C4A46B] dark:bg-[#C4A46B]/15'
                    : 'border-[#E2E8F0] bg-[#F7F8FA] hover:border-[#CBD5E1] dark:border-[#253B5E] dark:bg-[#0B1526]'
                }`}
              >
                <span className="flex min-w-0 items-center gap-2.5">
                  <span
                    className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-lg"
                    style={{
                      backgroundColor: getCategorySoftBg(safeColor, 0.16),
                      color: safeColor,
                    }}
                  >
                    {cat.imageUrl ? (
                      <img
                        src={cat.imageUrl}
                        alt=""
                        referrerPolicy="no-referrer"
                        className="h-full w-full object-cover"
                      />
                    ) : (
                      renderCategoryIcon(cat.icon, 'h-4 w-4')
                    )}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
                      {cat.name}
                    </span>
                    {!cat.active && (
                      <span className="block text-[10.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                        (নিষ্ক্রিয়)
                      </span>
                    )}
                  </span>
                </span>

                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition-colors ${
                    selected
                      ? 'border-[#102447] bg-[#102447] text-white dark:border-[#C4A46B] dark:bg-[#C4A46B] dark:text-[#0B1526]'
                      : 'border-[#CBD5E1] bg-white dark:border-[#334E73] dark:bg-[#0F213D]'
                  }`}
                >
                  {selected && <Check className="h-3.5 w-3.5" strokeWidth={2.8} />}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {selectedIds.length === 0 && legacyCategory && visibleCategories.length > 0 && (
        <p className="mt-1.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
          আগের সংরক্ষিত বিভাগ: <span className="font-semibold">{legacyCategory}</span>
        </p>
      )}
    </div>
  );
}

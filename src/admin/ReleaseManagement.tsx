import { CloudUpload, History, Pencil, Plus, Save, Trash2, X } from 'lucide-react';
import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { BUNDLED_APP_RELEASES } from '../data/releaseHistory.ts';
import {
  deleteAppRelease,
  fetchAppReleases,
  publishAppRelease,
  updateAppReleaseNotes,
} from '../services/api.ts';
import type {
  AppReleaseRecord,
  LocalizedReleaseNote,
  ReleaseNotesCategories,
} from '../types/index.ts';

type CategoryKey = keyof ReleaseNotesCategories;

const CATEGORY_FIELDS: Array<{ key: CategoryKey; label: string }> = [
  { key: 'features', label: 'নতুন যুক্ত হওয়া ফিচার (New Features)' },
  { key: 'improvements', label: 'উন্নত করা ফিচার (Improvements)' },
  { key: 'bugFixes', label: 'সমাধান করা সমস্যা (Bug Fixes)' },
  { key: 'uiChanges', label: 'ডিজাইন পরিবর্তন (UI/UX Changes)' },
  { key: 'securityUpdates', label: 'নিরাপত্তা সংক্রান্ত আপডেট (Security Updates)' },
];

type DraftNotes = Record<CategoryKey, { bn: string; en: string }>;

function emptyDraft(): DraftNotes {
  return {
    features: { bn: '', en: '' },
    improvements: { bn: '', en: '' },
    bugFixes: { bn: '', en: '' },
    uiChanges: { bn: '', en: '' },
    securityUpdates: { bn: '', en: '' },
  };
}

function releaseToDraft(notes: ReleaseNotesCategories): DraftNotes {
  const draft = emptyDraft();
  for (const { key } of CATEGORY_FIELDS) {
    const items = notes[key] ?? [];
    draft[key] = {
      bn: items.map((i) => i.bn).filter(Boolean).join('\n'),
      en: items.map((i) => i.en).filter(Boolean).join('\n'),
    };
  }
  return draft;
}

function draftToNotes(draft: DraftNotes): ReleaseNotesCategories {
  const result: ReleaseNotesCategories = {};
  for (const { key } of CATEGORY_FIELDS) {
    const bnLines = draft[key].bn
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const enLines = draft[key].en
      .split('\n')
      .map((s) => s.trim())
      .filter(Boolean);
    const maxLen = Math.max(bnLines.length, enLines.length);
    const items: LocalizedReleaseNote[] = [];
    for (let i = 0; i < maxLen; i += 1) {
      const bn = bnLines[i] ?? '';
      const en = enLines[i] ?? '';
      if (bn || en) items.push({ bn, en });
    }
    if (items.length > 0) {
      result[key] = items;
    }
  }
  return result;
}

export function ReleaseManagement() {
  const pkgVersion = (
    typeof __APP_VERSION__ === 'string' && __APP_VERSION__.trim() ? __APP_VERSION__.trim() : '0.0.0'
  ).replace(/^v/i, '');

  const [releases, setReleases] = useState<AppReleaseRecord[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [editingId, setEditingId] = useState<string | null>(null);
  const [version, setVersion] = useState(pkgVersion);
  const [draft, setDraft] = useState<DraftNotes>(emptyDraft);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAppReleases();
      setReleases(list);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'রিলিজ হিস্ট্রি লোড করা যায়নি।'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const resetForm = () => {
    setEditingId(null);
    setVersion(pkgVersion);
    setDraft(emptyDraft());
  };

  const handleEdit = (rel: AppReleaseRecord) => {
    setEditingId(rel.id);
    setVersion(rel.version);
    setDraft(releaseToDraft(rel.notes));
    setError('');
    setSuccess('');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const [syncingVersion, setSyncingVersion] = useState<string | null>(null);

  const handleSyncBundled = async (rel: AppReleaseRecord) => {
    setError('');
    setSuccess('');
    setSyncingVersion(rel.version);
    try {
      const created = await publishAppRelease({ version: rel.version, notes: rel.notes });
      setReleases((prev) => [created, ...prev]);
      setSuccess(`বিল্ট-ইন ভার্সন v${created.version} সফলভাবে Firebase-এ সংরক্ষিত হয়েছে। এখন চাইলে এটি সম্পাদনা করতে পারবেন।`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Firebase-এ সংরক্ষণ করা যায়নি।');
    } finally {
      setSyncingVersion(null);
    }
  };

  const handleDelete = async (rel: AppReleaseRecord) => {
    setError('');
    setSuccess('');
    try {
      await deleteAppRelease(rel.id);
      setReleases((prev) => prev.filter((item) => item.id !== rel.id));
      if (editingId === rel.id) resetForm();
      setSuccess(`ভার্সন v${rel.version} মুছে ফেলা হয়েছে।`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'রিলিজ মুছে ফেলা যায়নি।');
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    setSaving(true);
    try {
      const notes = draftToNotes(draft);
      if (editingId) {
        const updated = await updateAppReleaseNotes(editingId, notes);
        setReleases((prev) => prev.map((r) => (r.id === editingId ? updated : r)));
        setSuccess(`ভার্সন v${updated.version}-এর বিবরণ আপডেট হয়েছে (মূল প্রকাশের সময় অপরিবর্তিত)।`);
        resetForm();
      } else {
        const created = await publishAppRelease({ version, notes });
        setReleases((prev) => [created, ...prev]);
        setSuccess(`নতুন রিলিজ v${created.version} সার্ভার টাইমস্ট্যাম্পসহ প্রকাশিত হয়েছে।`);
        resetForm();
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'রিলিজ সংরক্ষণ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1 min-h-[42px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3 py-2 text-[14px] text-[#0B192C] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15 dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9] dark:focus:border-[#C4A46B]';

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="flex items-center gap-2 text-[24px] font-bold text-[#0B192C] sm:text-[28px] dark:text-white">
          <History className="h-6 w-6 text-[#102447] dark:text-[#C4A46B]" />
          <span>অ্যাপ রিলিজ ও আপডেট হিস্ট্রি</span>
        </h1>
        <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
          সফল প্রোডাকশন ডিপ্লয়মেন্টের প্রকৃত ভার্সন ও বাংলা/ইংরেজি রিলিজ নোট সংরক্ষণ করুন। তারিখ ও সময়
          Firebase সার্ভার টাইমস্ট্যাম্প থেকে স্বয়ংক্রিয়ভাবে নেওয়া হয়। বর্তমান প্রজেক্ট ভার্সন:{' '}
          <strong className="font-mono text-[#0B192C] dark:text-white">v{pkgVersion}</strong>
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm sm:p-6 dark:border-[#253B5E] dark:bg-[#0F213D]"
      >
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-[16px] font-bold text-[#0B192C] dark:text-white">
            {editingId ? `ভার্সন v${version} সম্পাদনা` : 'নতুন ভার্সন প্রকাশ করুন'}
          </h2>
          {editingId && (
            <button
              type="button"
              onClick={resetForm}
              className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-[#CBD5E1] px-2.5 py-1 text-xs font-medium text-[#475569] hover:bg-[#F8FAFC] dark:border-[#334E73] dark:text-[#CBD5E1]"
            >
              <X className="h-3.5 w-3.5" />
              <span>বাতিল</span>
            </button>
          )}
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#DC2626]/25 bg-[#FEE2E2]/70 px-3.5 py-2.5 text-sm font-medium text-[#991B1B] dark:bg-[#991B1B]/25 dark:text-[#FCA5A5]"
          >
            {error}
          </div>
        )}
        {success && (
          <div
            role="status"
            className="rounded-xl border border-emerald-600/25 bg-emerald-50 px-3.5 py-2.5 text-sm font-medium text-emerald-800 dark:bg-emerald-900/25 dark:text-emerald-300"
          >
            {success}
          </div>
        )}

        <div>
          <label
            htmlFor="release-version"
            className="block text-sm font-semibold text-[#0B192C] dark:text-white"
          >
            ভার্সন নম্বর (যেমন: 1.0.0)
          </label>
          <input
            id="release-version"
            type="text"
            required
            disabled={Boolean(editingId)}
            value={version}
            onChange={(e) => setVersion(e.target.value)}
            placeholder="1.0.0"
            className={`${inputClass} max-w-[220px] font-mono disabled:opacity-60`}
          />
        </div>

        <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
          প্রতি লাইনে একটি করে শুধুমাত্র বাস্তবে সম্পন্ন হওয়া পরিবর্তন লিখুন। যে বিভাগে পরিবর্তন নেই তা ফাঁকা রাখুন।
        </p>

        <div className="space-y-4">
          {CATEGORY_FIELDS.map(({ key, label }) => (
            <div key={key} className="rounded-xl border border-[#E2E8F0] p-3.5 dark:border-[#253B5E]">
              <p className="text-[13.5px] font-semibold text-[#0B192C] dark:text-white">{label}</p>
              <div className="mt-2 grid gap-2.5 sm:grid-cols-2">
                <div>
                  <label className="text-[11.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                    বাংলা (প্রতি লাইনে একটি)
                  </label>
                  <textarea
                    rows={2}
                    value={draft[key].bn}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        [key]: { ...prev[key], bn: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label className="text-[11.5px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                    English (one per line)
                  </label>
                  <textarea
                    rows={2}
                    value={draft[key].en}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        [key]: { ...prev[key], en: e.target.value },
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>
            </div>
          ))}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl bg-[#102447] px-5 text-sm font-semibold text-white transition-colors hover:bg-[#1C3A63] disabled:opacity-60 dark:bg-[#2563EB]"
        >
          {editingId ? <Save className="h-4 w-4" /> : <Plus className="h-4 w-4" />}
          <span>
            {saving
              ? 'সংরক্ষণ হচ্ছে...'
              : editingId
                ? 'বিবরণ আপডেট করুন'
                : 'রিলিজ প্রকাশ করুন'}
          </span>
        </button>
      </form>

      <section className="space-y-3">
        <h2 className="text-[16px] font-bold text-[#0B192C] dark:text-white">
          প্রকাশিত রিলিজ তালিকা ({releases.length})
        </h2>

        {loading ? (
          <div className="mb-skeleton h-24 rounded-2xl" />
        ) : releases.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-5 text-sm text-[#64748B] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#94A3B8]">
            এখনো কোনো রিলিজ হিস্ট্রি যুক্ত করা হয়নি।
          </div>
        ) : (
          <div className="space-y-2.5">
            {releases.map((rel) => (
              <div
                key={rel.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#E2E8F0] bg-white px-4 py-3.5 dark:border-[#253B5E] dark:bg-[#0F213D]"
              >
                <div>
                  <p className="font-mono text-[15px] font-bold text-[#0B192C] dark:text-white">
                    v{rel.version}
                  </p>
                  <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                    {new Date(rel.releasedAt).toLocaleString('bn-BD')}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleEdit(rel)}
                    className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-[#CBD5E1] px-3 text-xs font-medium text-[#334155] hover:bg-[#F8FAFC] dark:border-[#334E73] dark:text-[#E2E8F0]"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>সম্পাদনা</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void handleDelete(rel)}
                    className="inline-flex h-9 cursor-pointer items-center gap-1 rounded-lg border border-[#FECACA] px-3 text-xs font-medium text-[#DC2626] hover:bg-[#FEF2F2] dark:border-[#EF4444]/30 dark:text-[#F87171]"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>মুছুন</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {(() => {
        const remoteVersions = new Set(
          releases.map((r) => r.version.trim().replace(/^v/i, '').toLowerCase())
        );
        const unsyncedBundled = BUNDLED_APP_RELEASES.filter(
          (r) => !remoteVersions.has(r.version.trim().replace(/^v/i, '').toLowerCase())
        );
        if (unsyncedBundled.length === 0) return null;
        return (
          <section className="space-y-3">
            <div>
              <h2 className="text-[16px] font-bold text-[#0B192C] dark:text-white">
                অ্যাপে স্বয়ংক্রিয়ভাবে যুক্ত রিলিজ নোট ({unsyncedBundled.length})
              </h2>
              <p className="mt-0.5 text-xs text-[#64748B] dark:text-[#94A3B8]">
                এই ভার্সনগুলোর বিস্তারিত আপডেট বিবরণ ব্যবহারকারীদের ‘অ্যাপ ভার্সন’ পেজে ইতিমধ্যেই স্বয়ংক্রিয়ভাবে
                দেখানো হচ্ছে। চাইলে এক ক্লিকে Firebase-এ সংরক্ষণ করে নিজের মতো সম্পাদনা করতে পারেন।
              </p>
            </div>
            <div className="space-y-2.5">
              {unsyncedBundled.map((rel) => {
                const noteCount = CATEGORY_FIELDS.reduce(
                  (sum, f) => sum + (rel.notes[f.key]?.length ?? 0),
                  0
                );
                return (
                  <div
                    key={rel.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#CBD5E1]/80 bg-[#F8FAFC] px-4 py-3.5 dark:border-[#2B4368] dark:bg-[#0F213D]/70"
                  >
                    <div>
                      <p className="font-mono text-[15px] font-bold text-[#0B192C] dark:text-white">
                        v{rel.version}
                      </p>
                      <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
                        মোট {noteCount}টি আপডেট বিবরণ স্বয়ংক্রিয়ভাবে যুক্ত ·{' '}
                        {new Date(rel.releasedAt).toLocaleDateString('bn-BD')}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={syncingVersion === rel.version}
                      onClick={() => void handleSyncBundled(rel)}
                      className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-lg bg-[#102447] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#1C3A63] disabled:opacity-60 dark:bg-[#2563EB]"
                    >
                      <CloudUpload className="h-3.5 w-3.5" />
                      <span>
                        {syncingVersion === rel.version
                          ? 'সংরক্ষণ হচ্ছে...'
                          : 'Firebase-এ সংরক্ষণ করুন'}
                      </span>
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        );
      })()}
    </div>
  );
}

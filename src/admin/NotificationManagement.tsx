import { Bell, Plus, Trash2 } from 'lucide-react';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { ConfirmDialog } from '../components/common/ConfirmDialog.tsx';
import {
  createNotification,
  deleteNotification,
  fetchAdminNotifications,
} from '../services/api.ts';
import type { AppNotification } from '../types/index.ts';
import { formatBengaliDate } from '../utils/format.ts';

export function NotificationManagement() {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const submittingRef = useRef(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [toDelete, setToDelete] = useState<AppNotification | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadList = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminNotifications();
      setNotifications(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'নোটিফিকেশন লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadList();
  }, [loadList]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (submittingRef.current) return;
    if (!title.trim() || !message.trim()) {
      setError('শিরোনাম ও বার্তা দুটিই আবশ্যক।');
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    setError('');
    setSuccess('');
    try {
      const created = await createNotification(title.trim(), message.trim());
      setNotifications((prev) => [created, ...prev]);
      setTitle('');
      setMessage('');
      setSuccess('নতুন নোটিফিকেশন প্রকাশিত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'নোটিফিকেশন তৈরি করা যায়নি।');
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!toDelete) return;
    setDeleting(true);
    try {
      await deleteNotification(toDelete.id);
      setNotifications((prev) => prev.filter((n) => n.id !== toDelete.id));
      setToDelete(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'নোটিফিকেশন মোছা যায়নি।');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="max-w-3xl">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#102447] text-white">
          <Bell className="h-5 w-5 text-[#C4A46B]" />
        </span>
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9] sm:text-[28px]">
            নোটিফিকেশন ও ঘোষণা
          </h1>
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            পাঠকদের হেডার বেল আইকনে প্রদর্শিত বার্তা পাঠান
          </p>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="mt-5 rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-3 text-sm text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]"
        >
          {error}
        </div>
      )}
      {success && (
        <div
          role="status"
          className="mt-5 rounded-xl border border-emerald-600/25 bg-emerald-50 px-4 py-3 text-sm text-emerald-800 dark:bg-emerald-900/25 dark:text-emerald-300"
        >
          {success}
        </div>
      )}

      {/* Create Form */}
      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-4 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-6"
      >
        <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">
          নতুন ঘোষণা প্রকাশ করুন
        </h2>
        <div>
          <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
            শিরোনাম *
          </label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="যেমন: নতুন বই যুক্ত হয়েছে!"
            className="mt-1 min-h-[44px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
          />
        </div>
        <div>
          <label className="block text-xs font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
            বার্তা *
          </label>
          <textarea
            rows={3}
            required
            value={message}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="পাঠকদের জন্য বিস্তারিত বার্তা লিখুন..."
            className="mt-1 w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 py-2.5 text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
          />
        </div>
        <button
          type="submit"
          disabled={submitting}
          className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#102447] px-5 text-sm font-semibold text-white hover:bg-[#17365D] disabled:opacity-60"
        >
          <Plus className="h-4 w-4" />
          <span>{submitting ? 'প্রকাশ হচ্ছে...' : 'প্রকাশ করুন'}</span>
        </button>
      </form>

      {/* Active List */}
      <section className="mt-6 space-y-3">
        <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">
          প্রকাশিত ঘোষণাসমূহ
        </h2>
        {loading ? (
          <div className="h-24 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white dark:border-[#253B5E] dark:bg-[#0F213D]" />
        ) : notifications.length === 0 ? (
          <div className="rounded-2xl border border-[#E2E8F0] bg-white p-8 text-center text-sm text-[#64748B] dark:border-[#253B5E] dark:bg-[#0F213D] dark:text-[#94A3B8]">
            কোনো নোটিফিকেশন প্রকাশিত হয়নি।
          </div>
        ) : (
          notifications.map((item) => (
            <article
              key={item.id}
              className="flex items-start justify-between gap-4 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D]"
            >
              <div className="min-w-0">
                <h3 className="text-base font-bold text-[#0B192C] dark:text-[#F1F5F9]">
                  {item.title}
                </h3>
                <p className="mt-1 text-sm leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
                  {item.message}
                </p>
                <p className="mt-2 font-mono text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  {formatBengaliDate(item.createdAt)}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setToDelete(item)}
                aria-label="নোটিফিকেশন মুছুন"
                className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#BA1A1A]/30 text-[#BA1A1A] hover:bg-[#FFDAD6]/40 dark:text-[#FFB4AB]"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </article>
          ))
        )}
      </section>

      <ConfirmDialog
        open={Boolean(toDelete)}
        title="ঘোষণাটি মুছে ফেলবেন?"
        description={toDelete ? `“${toDelete.title}” নোটিফিকেশনটি স্থায়ীভাবে মুছে ফেলা হবে।` : ''}
        confirmLabel="হ্যাঁ, মুছে ফেলুন"
        destructive
        loading={deleting}
        onCancel={() => setToDelete(null)}
        onConfirm={() => void handleConfirmDelete()}
      />
    </div>
  );
}

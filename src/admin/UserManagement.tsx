import { Search, Shield, UserCheck, UserX } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  fetchAdminUsers,
  updateAdminUserStatus,
  type AdminUserRow,
} from '../services/api.ts';
import { formatBengaliDate, toBengaliNumber } from '../utils/format.ts';

export function UserManagement() {
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [busyId, setBusyId] = useState<number | null>(null);
  const [error, setError] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const list = await fetchAdminUsers();
      setUsers(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ইউজার তালিকা লোড করা যায়নি।');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadUsers();
  }, [loadUsers]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return users;
    return users.filter(
      (u) => u.name.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  }, [users, search]);

  const handleUpdate = async (
    user: AdminUserRow,
    patch: { status?: 'active' | 'blocked'; role?: 'reader' | 'admin' }
  ) => {
    setBusyId(user.id);
    setError('');
    try {
      const updated = await updateAdminUserStatus(user.id, patch);
      setUsers((prev) =>
        prev.map((u) => (u.id === user.id ? { ...u, status: updated.status, role: updated.role } : u))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'ইউজারের তথ্য আপডেট করা যায়নি।');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="max-w-4xl">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-[26px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9] sm:text-[30px]">
            ইউজার পরিচালনা
          </h1>
          <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
            মোট নিবন্ধিত ইউজার: {toBengaliNumber(users.length)} জন
          </p>
        </div>

        <div className="flex w-full items-center gap-2 rounded-2xl border border-[#E2E8F0] bg-white p-1.5 transition-colors focus-within:border-[#102447]/60 dark:border-[#253B5E] dark:bg-[#0F213D] dark:focus-within:border-[#C4A46B]/70 sm:w-80">
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="নাম বা ইমেইল খুঁজুন..."
            aria-label="ইউজার খুঁজুন"
            className="min-h-[38px] flex-1 appearance-none bg-transparent px-3 text-sm text-[#0B192C] placeholder:text-[#94A3B8] focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0 dark:text-[#F1F5F9]"
          />
          <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-[#F7F8FA] text-[#64748B] dark:bg-[#0B1526]">
            <Search className="h-4 w-4" />
          </span>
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

      {loading ? (
        <div className="mt-6 space-y-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-24 animate-pulse rounded-2xl border border-[#E2E8F0] bg-white dark:border-[#253B5E] dark:bg-[#0F213D]"
            />
          ))}
        </div>
      ) : filtered.length === 0 ? (
        <div className="mt-6 rounded-2xl border border-[#E2E8F0] bg-white p-10 text-center dark:border-[#253B5E] dark:bg-[#0F213D]">
          <p className="text-sm text-[#64748B] dark:text-[#94A3B8]">
            কোনো নিবন্ধিত ইউজার পাওয়া যায়নি।
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-3">
          {filtered.map((user) => (
            <article
              key={user.id}
              className="flex flex-col gap-3 rounded-2xl border border-[#E2E8F0] bg-white p-4 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:flex-row sm:items-center sm:justify-between sm:p-5"
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="truncate text-base font-bold text-[#0B192C] dark:text-[#F1F5F9]">
                    {user.name}
                  </h2>
                  <span
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                      user.status === 'active'
                        ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-300'
                        : 'bg-[#FFDAD6] text-[#93000A] dark:bg-[#93000A]/30 dark:text-[#FFB4AB]'
                    }`}
                  >
                    {user.status === 'active' ? 'সক্রিয়' : 'ব্লকড'}
                  </span>
                  <span className="rounded-md bg-[#102447]/10 px-2 py-0.5 text-[11px] font-semibold text-[#102447] dark:bg-[#C4A46B]/20 dark:text-[#E5CA97]">
                    {user.role === 'admin' ? 'অ্যাডমিন' : 'পাঠক'}
                  </span>
                </div>
                <p className="mt-0.5 truncate font-mono text-xs text-[#64748B] dark:text-[#94A3B8]">
                  {user.email}
                </p>
                <p className="mt-1 text-[11px] text-[#64748B] dark:text-[#94A3B8]">
                  যোগদান: {formatBengaliDate(user.createdAt)} · সর্বশেষ সক্রিয়:{' '}
                  {formatBengaliDate(user.lastActiveAt || user.createdAt)}
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={busyId === user.id}
                  onClick={() =>
                    void handleUpdate(user, {
                      role: user.role === 'admin' ? 'reader' : 'admin',
                    })
                  }
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3 text-xs font-semibold text-[#0B192C] hover:border-[#102447] disabled:opacity-50 dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
                >
                  <Shield className="h-3.5 w-3.5" />
                  <span>{user.role === 'admin' ? 'পাঠক করুন' : 'অ্যাডমিন করুন'}</span>
                </button>

                <button
                  type="button"
                  disabled={busyId === user.id}
                  onClick={() =>
                    void handleUpdate(user, {
                      status: user.status === 'active' ? 'blocked' : 'active',
                    })
                  }
                  className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold disabled:opacity-50 ${
                    user.status === 'active'
                      ? 'border-[#BA1A1A]/30 text-[#BA1A1A] hover:bg-[#FFDAD6]/40 dark:text-[#FFB4AB]'
                      : 'border-emerald-600/30 text-emerald-700 hover:bg-emerald-50 dark:text-emerald-300'
                  }`}
                >
                  {user.status === 'active' ? (
                    <>
                      <UserX className="h-3.5 w-3.5" />
                      <span>ব্লক করুন</span>
                    </>
                  ) : (
                    <>
                      <UserCheck className="h-3.5 w-3.5" />
                      <span>আনব্লক করুন</span>
                    </>
                  )}
                </button>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

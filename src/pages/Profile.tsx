import {
  ChevronRight,
  HelpCircle,
  LogOut,
  Moon,
  Shield,
  ShieldCheck,
  Sun,
  User,
  UserPlus,
} from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { PWAInstallButton } from '../components/pwa/PWAInstallButton.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { useSiteSettings } from '../hooks/useSiteSettings.tsx';
import { toBengaliNumber } from '../utils/format.ts';

export function Profile() {
  const { settings } = useSiteSettings();
  const {
    user,
    theme,
    toggleTheme,
    logout,
    updateName,
    savedSlugs,
    downloads,
  } = useAppState();

  const [editing, setEditing] = useState(false);
  const [nameInput, setNameInput] = useState(user?.name ?? '');
  const [saving, setSaving] = useState(false);

  const handleSaveName = async (e: FormEvent) => {
    e.preventDefault();
    if (!nameInput.trim()) return;
    setSaving(true);
    try {
      await updateName(nameInput.trim());
      setEditing(false);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[820px] px-4 py-4 sm:px-6 sm:py-8">
      <h1 className="text-[26px] font-bold tracking-[-0.015em] text-[#0B192C] sm:text-[32px] dark:text-white">
        প্রোফাইল ও সেটিংস
      </h1>

      {/* Profile Header Card */}
      <section className="mt-5 rounded-3xl border border-[#E2E8F0] bg-gradient-to-br from-[#17365D] via-[#102447] to-[#0B192C] p-6 text-white shadow-[0_12px_32px_rgba(16,36,71,0.16)]">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-4">
            <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-white/15 text-white">
              <User className="h-8 w-8" />
            </div>
            <div>
              <h2 className="text-xl font-bold">{user ? user.name : 'গেস্ট পাঠক'}</h2>
              <p className="mt-0.5 text-sm text-white/75">
                {user ? user.email : 'অ্যাকাউন্ট ছাড়াই ব্রাউজ করছেন'}
              </p>
            </div>
          </div>

          {!user ? (
            <Link
              to="/auth"
              className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-white px-5 py-2.5 text-sm font-semibold text-[#102447] hover:bg-[#F1F5F9]"
            >
              <UserPlus className="h-4 w-4" />
              <span>অ্যাকাউন্ট তৈরি / লগইন</span>
            </Link>
          ) : (
            <button
              type="button"
              onClick={() => {
                setNameInput(user.name);
                setEditing((prev) => !prev);
              }}
              className="inline-flex min-h-[42px] items-center justify-center rounded-xl bg-white/15 px-4 py-2 text-sm font-semibold text-white hover:bg-white/25"
            >
              {editing ? 'বাতিল করুন' : 'নাম পরিবর্তন'}
            </button>
          )}
        </div>

        {user && editing && (
          <form onSubmit={handleSaveName} className="mt-5 flex gap-2 border-t border-white/15 pt-4">
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              className="min-h-[44px] flex-1 rounded-xl bg-white/15 px-3.5 text-sm text-white placeholder:text-white/60 focus:outline-none focus:ring-2 focus:ring-white/40"
            />
            <button
              type="submit"
              disabled={saving}
              className="min-h-[44px] rounded-xl bg-white px-5 text-sm font-semibold text-[#102447]"
            >
              {saving ? '...' : 'সংরক্ষণ'}
            </button>
          </form>
        )}

        <div className="mt-6 grid grid-cols-2 gap-3 border-t border-white/15 pt-4 text-center">
          <div>
            <p className="text-xl font-bold tabular-nums">{toBengaliNumber(savedSlugs.length)}</p>
            <p className="text-xs text-white/75">সংরক্ষিত</p>
          </div>
          <div>
            <p className="text-xl font-bold tabular-nums">{toBengaliNumber(downloads.length)}</p>
            <p className="text-xs text-white/75">ডাউনলোড</p>
          </div>
        </div>
      </section>

      {/* Settings List */}
      <div className="mt-6 divide-y divide-[#E2E8F0] overflow-hidden rounded-2xl border border-[#E2E8F0] bg-white dark:divide-[#24395A] dark:border-[#24395A] dark:bg-[#13223A]">
        <PWAInstallButton variant="row" />
        <button
          type="button"
          onClick={toggleTheme}
          className="flex min-h-[58px] w-full items-center justify-between px-5 text-left hover:bg-[#F7F8FA] dark:hover:bg-white/5"
        >
          <span className="inline-flex items-center gap-3 text-sm font-semibold text-[#0B192C] dark:text-white">
            {theme === 'dark' ? (
              <Sun className="h-5 w-5 text-[#C4A46B]" />
            ) : (
              <Moon className="h-5 w-5 text-[#102447]" />
            )}
            <span>থিম পরিবর্তন</span>
          </span>
          <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            {theme === 'dark' ? 'ডার্ক মোড' : 'লাইট মোড'}
          </span>
        </button>

        <Link
          to="/about"
          className="flex min-h-[58px] items-center justify-between px-5 hover:bg-[#F7F8FA] dark:hover:bg-white/5"
        >
          <span className="inline-flex items-center gap-3 text-sm font-semibold text-[#0B192C] dark:text-white">
            <Shield className="h-5 w-5 text-[#102447] dark:text-[#C4A46B]" />
            <span>গোপনীয়তা ও কপিরাইট নীতিমালা</span>
          </span>
          <ChevronRight className="h-4 w-4 text-[#64748B]" />
        </Link>

        <Link
          to="/contact"
          className="flex min-h-[58px] items-center justify-between px-5 hover:bg-[#F7F8FA] dark:hover:bg-white/5"
        >
          <span className="inline-flex items-center gap-3 text-sm font-semibold text-[#0B192C] dark:text-white">
            <HelpCircle className="h-5 w-5 text-[#102447] dark:text-[#C4A46B]" />
            <span>সহায়তা ও যোগাযোগ</span>
          </span>
          <ChevronRight className="h-4 w-4 text-[#64748B]" />
        </Link>

        <Link
          to="/admin/login"
          className="flex min-h-[58px] items-center justify-between px-5 hover:bg-[#F7F8FA] dark:hover:bg-white/5"
        >
          <span className="inline-flex items-center gap-3 text-sm font-semibold text-[#0B192C] dark:text-white">
            <ShieldCheck className="h-5 w-5 text-[#102447] dark:text-[#C4A46B]" />
            <span>অ্যাডমিন প্যানেল</span>
          </span>
          <ChevronRight className="h-4 w-4 text-[#64748B]" />
        </Link>

        <div className="flex min-h-[58px] items-center justify-between px-5 text-sm">
          <span className="font-semibold text-[#0B192C] dark:text-white">ভাষা</span>
          <span className="text-xs font-medium text-[#64748B] dark:text-[#94A3B8]">
            বাংলা ({settings.siteName})
          </span>
        </div>
      </div>

      {user && (
        <button
          type="button"
          onClick={() => void logout()}
          className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#BA1A1A]/30 bg-white px-5 py-3 text-sm font-semibold text-[#BA1A1A] transition-colors hover:bg-[#FFDAD6]/40 dark:bg-[#13223A]"
        >
          <LogOut className="h-4 w-4" />
          <span>লগআউট করুন</span>
        </button>
      )}
    </div>
  );
}

import { ArrowLeft, Eye, EyeOff, LogIn, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo.tsx';
import { useSiteSettings } from '../hooks/useSiteSettings.tsx';
import { fetchAdminMe, loginAdmin } from '../services/api.ts';

export function AdminLogin() {
  const { settings } = useSiteSettings();
  const navigate = useNavigate();

  const [checking, setChecking] = useState(true);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    const check = async () => {
      const status = await fetchAdminMe();
      if (!active) return;
      if (status.authenticated) {
        navigate('/admin/dashboard', { replace: true });
        return;
      }
      setChecking(false);
    };
    void check();
    return () => {
      active = false;
    };
  }, [navigate]);

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await loginAdmin(email, password);
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'লগইন সম্পন্ন করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#F7F8FA] dark:bg-[#0B1526]">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#F7F8FA] px-4 py-12 dark:bg-[#0B1526]">
      <div className="w-full max-w-md">
        <div className="flex flex-col items-center text-center">
          <Link
            to="/"
            aria-label="মোবাইল বই হোম পেজ"
            className="flex h-16 items-center justify-center rounded-2xl bg-[#102447] px-5"
          >
            <BrandLogo siteName={settings.siteName} logoUrl={settings.siteLogoUrl} />
          </Link>
          <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#102447] dark:text-[#C4A46B]">
            <ShieldCheck className="h-4 w-4" />
            <span>সংরক্ষিত প্রবেশদ্বার</span>
          </div>
          <h1 className="mt-2 text-[28px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9]">
            পরিচালনা প্যানেল
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#94A3B8]">
            শুধুমাত্র অনুমোদিত ইমেইল ও পাসওয়ার্ড দিয়ে প্রবেশ করুন
          </p>
        </div>

        <form
          onSubmit={handleSubmit}
          className="mt-7 rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-7"
        >
          {error && (
            <div
              role="alert"
              className="mb-5 break-words rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-3 text-sm font-medium text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]"
            >
              {error}
            </div>
          )}

          <div>
            <label
              htmlFor="admin-email"
              className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              ইমেইল
            </label>
            <input
              id="admin-email"
              type="email"
              required
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@example.com"
              className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 text-[15px] text-[#0B192C] placeholder:text-[#94A3B8] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15 dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9] dark:focus:border-[#C4A46B]"
            />
          </div>

          <div className="mt-4">
            <label
              htmlFor="admin-password"
              className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              পাসওয়ার্ড
            </label>
            <div className="relative mt-1.5">
              <input
                id="admin-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] py-2 pr-12 pl-3.5 text-[15px] text-[#0B192C] placeholder:text-[#94A3B8] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15 dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9] dark:focus:border-[#C4A46B]"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                className="absolute top-1/2 right-1.5 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#E2E8F0]/60 dark:text-[#94A3B8] dark:hover:bg-white/10"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-6 inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" />
            <span>{submitting ? 'যাচাই হচ্ছে...' : 'লগইন করুন'}</span>
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[#64748B] transition-colors hover:text-[#102447] dark:text-[#94A3B8] dark:hover:text-[#C4A46B]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>ওয়েবসাইটে ফিরে যান</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

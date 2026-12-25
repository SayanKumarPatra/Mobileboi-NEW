import { ArrowLeft, Eye, EyeOff, LogIn, ShieldCheck } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo.tsx';
import { useSiteSettings } from '../hooks/useSiteSettings.tsx';
import { fetchAdminMe, loginAdmin, loginAdminWithGoogle } from '../services/api.ts';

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

  const handleGoogleAdminLogin = async () => {
    setError('');
    setSubmitting(true);
    try {
      await loginAdminWithGoogle();
      navigate('/admin/dashboard', { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google অ্যাডমিন লগইন ব্যর্থ হয়েছে।');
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
          <div className="flex h-16 items-center justify-center rounded-2xl bg-[#102447] px-5 shadow-md">
            <BrandLogo siteName={settings.siteName} logoUrl={settings.siteLogoUrl} />
          </div>
          <div className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold tracking-wide text-[#102447] dark:text-[#C4A46B]">
            <ShieldCheck className="h-4 w-4" />
            <span>সুরক্ষিত পরিচালনা প্যানেল</span>
          </div>
          <h1 className="mt-2 text-[28px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9]">
            অ্যাডমিন লগইন
          </h1>
          <p className="mt-1.5 text-sm text-[#64748B] dark:text-[#94A3B8]">
            {settings.siteName} লাইব্রেরি পরিচালনা প্যানেল (Firebase Auth)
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
              placeholder="admin@mobileboi.org"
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

          <button
            type="button"
            disabled={submitting}
            onClick={() => void handleGoogleAdminLogin()}
            className="mt-3 inline-flex min-h-[46px] w-full items-center justify-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-2.5 text-sm font-semibold text-[#0B192C] transition-colors hover:bg-[#F7F8FA] disabled:opacity-60 dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-white"
          >
            <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
              <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
              <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
              <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
              <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
            </svg>
            <span>Google দিয়ে অ্যাডমিন লগইন</span>
          </button>
        </form>

        <div className="mt-6 text-center">
          <Link
            to="/"
            className="inline-flex min-h-[40px] items-center gap-2 text-sm font-medium text-[#64748B] transition-colors hover:text-[#102447] dark:text-[#94A3B8] dark:hover:text-[#C4A46B]"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>পাবলিক ওয়েবসাইটে ফিরে যান</span>
          </Link>
        </div>
      </div>
    </div>
  );
}

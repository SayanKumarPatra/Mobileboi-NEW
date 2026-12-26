import { ArrowLeft, Eye, EyeOff, Lock, Mail, User, UserCircle2 } from 'lucide-react';
import { useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { BrandLogo } from '../components/common/BrandLogo.tsx';
import { LiquidTabs } from '../components/common/LiquidTabs.tsx';
import { useAppState } from '../hooks/useAppState.tsx';
import { useSiteSettings } from '../hooks/useSiteSettings.tsx';
import { requestPasswordHelp } from '../services/api.ts';

type AuthMode = 'login' | 'register' | 'forgot';

export function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { settings } = useSiteSettings();
  const { login, loginWithGoogle, register, completeOnboardingAsGuest } = useAppState();

  const rawFrom = (location.state as { from?: unknown } | null)?.from;
  const redirectTo =
    typeof rawFrom === 'string' && rawFrom.startsWith('/') && !rawFrom.startsWith('//')
      ? rawFrom
      : '/';

  const [mode, setMode] = useState<AuthMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setInfoMessage('');
  };

  const handleGuestContinue = () => {
    completeOnboardingAsGuest();
    navigate('/', { replace: true });
  };

  const handleForgotSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setInfoMessage('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('সঠিক নিবন্ধিত ইমেইল ঠিকানা লিখুন।');
      return;
    }
    setSubmitting(true);
    try {
      const msg = await requestPasswordHelp(cleanEmail);
      setInfoMessage(msg);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'রিসেট লিংক পাঠানো যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      await loginWithGoogle();
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Google সাইন-ইন সম্পন্ন করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setInfoMessage('');

    if (mode === 'register') {
      if (!name.trim()) {
        setError('আপনার নাম লিখুন।');
        return;
      }
      if (password.length < 6) {
        setError('পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।');
        return;
      }
      if (password !== confirmPassword) {
        setError('পাসওয়ার্ড দুটি মিলছে না।');
        return;
      }
    }

    setSubmitting(true);
    try {
      if (mode === 'login') {
        await login(email.trim(), password);
      } else {
        await register(name.trim(), email.trim(), password);
      }
      if (rememberMe) {
        try {
          localStorage.setItem('mobileboi_onboarding_done', '1');
        } catch {
          // ignore
        }
      }
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'প্রবেশ সম্পন্ন করা যায়নি।');
    } finally {
      setSubmitting(false);
    }
  };

  const headerLabel =
    mode === 'forgot'
      ? 'পাসওয়ার্ড রিসেট'
      : mode === 'login'
        ? 'অ্যাকাউন্টে প্রবেশ'
        : 'নতুন অ্যাকাউন্ট';

  return (
    <div className="min-h-screen bg-[#F7F8FA] text-[#0B192C]">
      {/* Curved Deep Navy Header */}
      <div className="relative overflow-hidden bg-gradient-to-b from-[#17365D] via-[#102447] to-[#0B192C] px-5 pt-6 pb-14 text-white">
        <div className="mx-auto flex max-w-md items-center justify-between">
          <button
            type="button"
            onClick={() => (mode === 'forgot' ? switchMode('login') : navigate(-1))}
            aria-label={mode === 'forgot' ? 'লগইনে ফিরে যান' : 'পিছনে ফিরে যান'}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
          <span className="text-xs font-medium text-white/75">{headerLabel}</span>
          <span className="w-10" />
        </div>

        <div className="mt-5 flex justify-center">
          <Link
            to="/"
            aria-label="মোবাইল বই হোম পেজ"
            className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-white"
          >
            <BrandLogo siteName={settings.siteName} logoUrl={settings.siteLogoUrl} variant="navy-bg" />
          </Link>
        </div>

        <svg
          aria-hidden="true"
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="pointer-events-none absolute right-0 -bottom-1 left-0 h-10 w-full text-[#F7F8FA]"
        >
          <path d="M0 30C420 85 1020 -10 1440 35V80H0V30Z" fill="currentColor" />
        </svg>
      </div>

      {/* Main Card */}
      <div className="mx-auto -mt-4 max-w-md px-5 pb-12">
        <div className="rounded-3xl border border-[#E2E8F0] bg-white p-6 shadow-[0_12px_32px_rgba(16,36,71,0.06)]">
          {mode === 'forgot' ? (
            <div>
              <h1 className="text-center text-[20px] font-bold leading-[1.35] text-[#0B192C]">
                পাসওয়ার্ড ভুলে গেছেন?
              </h1>
              <p className="mt-2 text-center text-[13.5px] leading-[1.65] text-[#475569]">
                আপনার নিবন্ধিত ইমেইল ঠিকানা লিখুন। পাসওয়ার্ড পুনরায় সেট করার জন্য আপনার ইমেইলে একটি লিংক পাঠানো হবে।
              </p>

              <form onSubmit={handleForgotSubmit} className="mt-5 space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-3 text-sm font-medium text-[#93000A]"
                  >
                    {error}
                  </div>
                )}

                {infoMessage && (
                  <div
                    role="status"
                    className="rounded-xl border border-[#102447]/20 bg-[#E8EEF7] px-4 py-3 text-sm font-medium text-[#102447]"
                  >
                    {infoMessage}
                  </div>
                )}

                <div>
                  <label
                    htmlFor="forgot-email"
                    className="mb-1.5 block text-xs font-semibold text-[#334155]"
                  >
                    ইমেইল ঠিকানা
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    <input
                      id="forgot-email"
                      type="email"
                      required
                      autoComplete="email"
                      autoFocus
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="আপনার নিবন্ধিত ইমেইল লিখুন"
                      className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] pr-4 pl-10 text-[15px] text-[#0B192C] placeholder:text-[#64748B] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex min-h-[50px] w-full items-center justify-center rounded-xl bg-[#102447] px-5 py-3 text-[15px] font-semibold text-white shadow-[0_6px_18px_rgba(16,36,71,0.18)] transition-colors hover:bg-[#17365D] disabled:opacity-60"
                >
                  {submitting ? 'লিংক পাঠানো হচ্ছে...' : 'পাসওয়ার্ড রিসেট লিংক পাঠান'}
                </button>
              </form>

              <button
                type="button"
                onClick={() => switchMode('login')}
                className="mt-4 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-2.5 text-sm font-semibold text-[#17365D] transition-colors hover:bg-[#E8EEF7]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>লগইনে ফিরে যান</span>
              </button>
            </div>
          ) : (
            <>
              <LiquidTabs<Exclude<AuthMode, 'forgot'>>
                ariaLabel="লগইন বা নতুন অ্যাকাউন্ট নির্বাচন"
                value={mode}
                onChange={switchMode}
                options={[
                  { value: 'login', label: 'লগইন' },
                  { value: 'register', label: 'নতুন অ্যাকাউন্ট' },
                ]}
              />

              <form onSubmit={handleSubmit} className="mt-6 space-y-4">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-3 text-sm font-medium text-[#93000A]"
                  >
                    {error}
                  </div>
                )}

                {infoMessage && (
                  <div
                    role="status"
                    className="rounded-xl border border-[#102447]/20 bg-[#E8EEF7] px-4 py-3 text-sm font-medium text-[#102447]"
                  >
                    {infoMessage}
                  </div>
                )}

                {mode === 'register' && (
                  <div>
                    <label htmlFor="auth-name" className="sr-only">
                      আপনার নাম
                    </label>
                    <div className="relative">
                      <User className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="auth-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="আপনার নাম"
                        className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] pr-4 pl-10 text-[15px] text-[#0B192C] placeholder:text-[#64748B] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label htmlFor="auth-email" className="sr-only">
                    ইমেইল ঠিকানা
                  </label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    <input
                      id="auth-email"
                      type="email"
                      required
                      autoComplete="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="ইমেইল ঠিকানা"
                      className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] pr-4 pl-10 text-[15px] text-[#0B192C] placeholder:text-[#64748B] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="auth-password" className="sr-only">
                    পাসওয়ার্ড
                  </label>
                  <div className="relative">
                    <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                    <input
                      id="auth-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={mode === 'register' ? 6 : 1}
                      autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="পাসওয়ার্ড"
                      className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] pr-11 pl-10 text-[15px] text-[#0B192C] placeholder:text-[#64748B] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'পাসওয়ার্ড লুকান' : 'পাসওয়ার্ড দেখুন'}
                      className="absolute top-1/2 right-1.5 inline-flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-lg text-[#64748B] hover:bg-[#E2E8F0]/60"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {mode === 'register' && (
                  <div>
                    <label htmlFor="auth-confirm" className="sr-only">
                      পাসওয়ার্ড নিশ্চিত করুন
                    </label>
                    <div className="relative">
                      <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#64748B]" />
                      <input
                        id="auth-confirm"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={6}
                        autoComplete="new-password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="পাসওয়ার্ড নিশ্চিত করুন"
                        className="min-h-[48px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] pr-4 pl-10 text-[15px] text-[#0B192C] placeholder:text-[#64748B] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15"
                      />
                    </div>
                  </div>
                )}

                {mode === 'login' && (
                  <div className="flex items-center justify-between text-xs sm:text-sm">
                    <label className="inline-flex cursor-pointer items-center gap-2 text-[#475569]">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="h-4 w-4 rounded accent-[#102447]"
                      />
                      <span>আমাকে মনে রাখুন</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="font-semibold text-[#17365D] hover:underline"
                    >
                      পাসওয়ার্ড ভুলে গেছেন?
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-2 inline-flex min-h-[50px] w-full items-center justify-center rounded-xl bg-[#102447] px-5 py-3 text-[15px] font-semibold text-white shadow-[0_6px_18px_rgba(16,36,71,0.18)] transition-colors hover:bg-[#17365D] disabled:opacity-60"
                >
                  {submitting
                    ? 'অপেক্ষা করুন...'
                    : mode === 'login'
                      ? 'লগইন করুন'
                      : 'অ্যাকাউন্ট তৈরি করুন'}
                </button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <span className="h-[1px] flex-1 bg-[#E2E8F0]" />
                <span className="text-xs font-medium text-[#64748B]">অথবা</span>
                <span className="h-[1px] flex-1 bg-[#E2E8F0]" />
              </div>

              <div className="space-y-3">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleGoogleSignIn()}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white px-4 py-3 text-sm font-semibold text-[#0B192C] transition-colors hover:bg-[#F7F8FA] disabled:opacity-60"
                >
                  <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
                    <path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z" />
                    <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z" />
                    <path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z" />
                    <path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z" />
                  </svg>
                  <span>Google দিয়ে চালিয়ে যান</span>
                </button>

                <button
                  type="button"
                  onClick={handleGuestContinue}
                  className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#CBD5E1] bg-[#E8EEF7]/75 px-4 py-3 text-sm font-semibold text-[#102447] transition-colors hover:bg-[#E8EEF7]"
                >
                  <UserCircle2 className="h-4 w-4" />
                  <span>অ্যাকাউন্ট ছাড়াই ব্যবহার করুন</span>
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

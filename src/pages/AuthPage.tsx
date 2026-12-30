import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  EyeOff,
  Loader2,
  Lock,
  Mail,
  RefreshCw,
  Send,
  User,
  UserPlus,
} from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState.tsx';
import { requestPasswordHelp } from '../services/api.ts';
import { formatNumberByLang } from '../utils/format.ts';

type AuthMode = 'login' | 'register' | 'forgot';

const WHITE_LOGO_SRC = '/assets/aistudio/20261226_184452_9aef5504.png';
const WHITE_LOGO_WEBP = '/assets/aistudio/logo-white.webp';
const AUTH_HERO_WEBP_SRC = '/assets/aistudio/auth-hero.webp';
const AUTH_HERO_PNG_SRC = '/assets/aistudio/image_dcb6019c.png';

export function AuthPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { language, login, loginWithGoogle, register, completeOnboardingAsGuest } = useAppState();
  const isEn = language === 'en';

  const rawFrom = (location.state as { from?: unknown; mode?: unknown } | null)?.from;
  const rawMode = (location.state as { from?: unknown; mode?: unknown } | null)?.mode;
  const redirectTo =
    typeof rawFrom === 'string' && rawFrom.startsWith('/') && !rawFrom.startsWith('//')
      ? rawFrom
      : '/';

  const [mode, setMode] = useState<AuthMode>(rawMode === 'register' ? 'register' : 'login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(true);
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [infoMessage, setInfoMessage] = useState('');
  const [forgotSuccess, setForgotSuccess] = useState(false);
  const [resendCooldown, setResendCooldown] = useState(0);
  const [heroFailed, setHeroFailed] = useState(false);

  useEffect(() => {
    if (resendCooldown <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [resendCooldown]);

  const switchMode = (next: AuthMode) => {
    setMode(next);
    setError('');
    setInfoMessage('');
    if (next !== 'forgot') {
      setForgotSuccess(false);
    }
  };

  const handleGuestContinue = () => {
    completeOnboardingAsGuest();
    navigate('/', { replace: true });
  };

  const sendResetLink = async () => {
    if (submitting || resendCooldown > 0) return;
    setError('');
    setInfoMessage('');
    const cleanEmail = email.trim();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError(
        isEn ? 'Please enter a valid registered email address.' : 'সঠিক নিবন্ধিত ইমেইল ঠিকানা লিখুন।'
      );
      return;
    }
    setSubmitting(true);
    try {
      const msg = await requestPasswordHelp(cleanEmail);
      setInfoMessage(msg);
      setForgotSuccess(true);
      setResendCooldown(60);
    } catch (err) {
      setForgotSuccess(false);
      setError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Could not send reset link.'
            : 'রিসেট লিংক পাঠানো যায়নি।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotSubmit = async (event: FormEvent) => {
    event.preventDefault();
    await sendResetLink();
  };

  const handleGoogleSignIn = async () => {
    setError('');
    setInfoMessage('');
    setSubmitting(true);
    try {
      await loginWithGoogle();
      navigate(redirectTo, { replace: true });
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Could not complete Google sign-in.'
            : 'Google সাইন-ইন সম্পন্ন করা যায়নি।'
      );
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
        setError(isEn ? 'Please enter your name.' : 'আপনার নাম লিখুন।');
        return;
      }
      if (password.length < 6) {
        setError(
          isEn
            ? 'Password must be at least 6 characters.'
            : 'পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।'
        );
        return;
      }
      if (password !== confirmPassword) {
        setError(isEn ? 'Passwords do not match.' : 'পাসওয়ার্ড দুটি মিলছে না।');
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
      setError(
        err instanceof Error
          ? err.message
          : isEn
            ? 'Could not sign in.'
            : 'প্রবেশ সম্পন্ন করা যায়নি।'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const headerLabel =
    mode === 'forgot'
      ? isEn
        ? 'Reset Password'
        : 'পাসওয়ার্ড রিসেট'
      : mode === 'login'
        ? isEn
          ? 'Sign In'
          : 'অ্যাকাউন্টে প্রবেশ'
        : isEn
          ? 'Create Account'
          : 'নতুন অ্যাকাউন্ট';

  return (
    <div className="relative flex min-h-[100dvh] w-full flex-col overflow-x-clip bg-gradient-to-b from-[#102B50] via-[#071C36] to-[#06172D] text-white">
      {/* Upper Header + Original Logo + Open Book Navy Library Background */}
      <header className="relative mx-auto w-full max-w-[520px] shrink-0 overflow-hidden">
        {!heroFailed && (
          <div aria-hidden="true" className="mb-auth-bg pointer-events-none absolute inset-0 overflow-hidden">
            <picture className="block h-full w-full">
              <source srcSet={AUTH_HERO_WEBP_SRC} type="image/webp" />
              <img
                src={AUTH_HERO_PNG_SRC}
                alt=""
                fetchPriority="high"
                decoding="async"
                referrerPolicy="no-referrer"
                onError={() => setHeroFailed(true)}
                className="h-full w-full object-cover object-[50%_38%] sm:object-[50%_36%]"
              />
            </picture>
            {/* Seamless edge fades into deep navy canvas */}
            <div
              className="absolute inset-0"
              style={{
                background:
                  'linear-gradient(180deg, rgba(7, 28, 54, 0.56) 0%, rgba(7, 28, 54, 0.08) 32%, rgba(7, 28, 54, 0) 68%, rgba(7, 28, 54, 0.65) 89%, #071C36 100%)',
              }}
            />
            <div
              className="absolute inset-y-0 left-0 hidden w-16 sm:block"
              style={{
                background: 'linear-gradient(90deg, #071C36 0%, rgba(7, 28, 54, 0) 100%)',
              }}
            />
            <div
              className="absolute inset-y-0 right-0 hidden w-16 sm:block"
              style={{
                background: 'linear-gradient(270deg, #071C36 0%, rgba(7, 28, 54, 0) 100%)',
              }}
            />
          </div>
        )}

        <div className="relative z-10 flex h-[238px] flex-col px-4 pt-[max(12px,env(safe-area-inset-top))] min-[390px]:h-[258px] sm:h-[272px]">
          {/* Top Bar */}
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => (mode === 'forgot' ? switchMode('login') : navigate(-1))}
              aria-label={
                mode === 'forgot'
                  ? isEn
                    ? 'Back to login'
                    : 'লগইনে ফিরে যান'
                  : isEn
                    ? 'Go back'
                    : 'পিছনে ফিরে যান'
              }
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/10 text-white backdrop-blur-sm transition-all duration-150 hover:bg-white/20 active:scale-[0.95] focus-visible:outline-2 focus-visible:outline-white"
            >
              <ArrowLeft className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
            <span className="truncate px-2 text-[15.5px] font-semibold tracking-[-0.01em] text-white sm:text-[16px]">
              {headerLabel}
            </span>
            <span className="w-10 shrink-0" aria-hidden="true" />
          </div>

          {/* Original Mobile Boi Logo */}
          <div className="mb-auth-logo mt-2.5 flex justify-center min-[390px]:mt-3 sm:mt-4">
            <Link
              to="/"
              aria-label={isEn ? 'Mobile Boi Home Page' : 'মোবাইল বই হোম পেজ'}
              className="inline-flex items-center rounded-lg focus-visible:outline-2 focus-visible:outline-white"
            >
              <picture className="block">
                <source srcSet={WHITE_LOGO_WEBP} type="image/webp" />
                <img
                  src={WHITE_LOGO_SRC}
                  alt="MOBILE BOI — মোবাইল বই"
                  width={640}
                  height={236}
                  decoding="async"
                  draggable={false}
                  referrerPolicy="no-referrer"
                  className="h-[38px] w-auto object-contain min-[390px]:h-[42px] sm:h-[46px]"
                />
              </picture>
            </Link>
          </div>
          {/* Open-book glow zone breathes naturally below the logo */}
        </div>
      </header>

      {/* Main Clean White Form Container */}
      <main className="relative z-10 mx-auto -mt-3 w-full max-w-[432px] px-4 pb-[max(22px,env(safe-area-inset-bottom))]">
        <div className="mb-auth-card rounded-[26px] bg-[#FFFFFF] p-[18px] text-[#10243E] shadow-[0_14px_38px_rgba(4,14,28,0.28)] min-[360px]:p-5">
          {mode === 'forgot' ? (
            <div>
              {forgotSuccess ? (
                <div className="text-center">
                  <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-[#DCFCE7] text-[#15803D]">
                    <CheckCircle2 className="h-7 w-7" strokeWidth={2.2} aria-hidden="true" />
                  </div>
                  <h1 className="mt-3 text-[21px] font-bold leading-[1.35] text-[#10243E] min-[390px]:text-[23px]">
                    {isEn ? 'Request Sent!' : 'অনুরোধ সম্পন্ন হয়েছে!'}
                  </h1>
                  <p className="mx-auto mt-2 max-w-[340px] text-[13.5px] leading-[1.6] text-[#475569]">
                    {infoMessage ||
                      (isEn
                        ? 'If an account is registered with this email address, a password reset link will be sent to your inbox.'
                        : 'যদি এই ইমেইল ঠিকানায় আপনার অ্যাকাউন্ট নিবন্ধিত থাকে, তাহলে পাসওয়ার্ড পুনরায় সেট করার লিংক পাঠানো হবে।')}
                  </p>

                  {error && (
                    <div
                      role="alert"
                      className="mt-3 rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-3.5 py-2.5 text-left text-[13px] font-medium text-[#93000A]"
                    >
                      {error}
                    </div>
                  )}

                  {/* Highlighted Spam Folder Check Notice */}
                  <div
                    role="note"
                    className="my-4 rounded-[12px] border border-[#FECDD3] bg-[#FFF1F2] p-[14px] text-left"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle
                        className="mt-0.5 h-[19px] w-[19px] shrink-0 text-[#B91C1C]"
                        strokeWidth={2.1}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <h2 className="text-[15px] font-bold leading-[1.35] text-[#B91C1C]">
                          {isEn ? "Can't find the email?" : 'ইমেইল খুঁজে পাচ্ছেন না?'}
                        </h2>
                        <p className="mt-1 text-[14px] leading-[1.6] text-[#7F1D1D]">
                          {isEn ? (
                            <>
                              Please check your Inbox,{' '}
                              <span className="inline-block rounded-md bg-[#DC2626] px-1.5 py-0.5 text-[12.5px] font-bold leading-none text-white">
                                Spam
                              </span>{' '}
                              and Junk folders.
                            </>
                          ) : (
                            <>
                              আপনার Inbox,{' '}
                              <span className="inline-block rounded-md bg-[#DC2626] px-1.5 py-0.5 text-[12.5px] font-bold leading-none text-white">
                                Spam (স্প্যাম)
                              </span>{' '}
                              এবং Junk ফোল্ডার চেক করুন।
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={submitting || resendCooldown > 0}
                    onClick={() => void sendResetLink()}
                    className="inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#10243E] px-4 text-[14px] font-semibold whitespace-nowrap text-white transition-all duration-150 hover:bg-[#16335A] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10243E]"
                  >
                    {submitting ? (
                      <Loader2 className="h-[17px] w-[17px] shrink-0 animate-spin" aria-hidden="true" />
                    ) : (
                      <RefreshCw className="h-[16px] w-[16px] shrink-0" aria-hidden="true" />
                    )}
                    <span>
                      {submitting
                        ? isEn
                          ? 'Sending link...'
                          : 'লিংক পাঠানো হচ্ছে...'
                        : resendCooldown > 0
                          ? isEn
                            ? `Resend link (${formatNumberByLang(resendCooldown, language)}s)`
                            : `পুনরায় লিংক পাঠান (${formatNumberByLang(resendCooldown, language)} সেকেন্ড)`
                          : isEn
                            ? 'Resend link'
                            : 'পুনরায় লিংক পাঠান'}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="mt-2.5 inline-flex h-[44px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#E8EEF7] px-4 text-[14px] font-semibold whitespace-nowrap text-[#10243E] transition-all duration-150 hover:bg-[#DCE6F5] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10243E] sm:h-[46px]"
                  >
                    <ArrowLeft className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                    <span>{isEn ? 'Back to Login' : 'লগইনে ফিরে যান'}</span>
                  </button>
                </div>
              ) : (
                <>
                  <h1 className="text-center text-[22px] font-bold leading-[1.35] min-[390px]:text-[24px]">
                    <span className="text-[#10243E]">{isEn ? 'Forgot' : 'পাসওয়ার্ড'}</span>{' '}
                    <span className="text-[#2563EB]">{isEn ? 'Password?' : 'ভুলে গেছেন?'}</span>
                  </h1>
                  <p className="mx-auto mt-2 max-w-[330px] text-center text-[13px] leading-[1.58] text-[#64748B] min-[390px]:text-[13.5px] sm:mt-2.5 sm:max-w-[360px]">
                    {isEn
                      ? 'Enter your registered email address. We will send you a secure link to reset your password.'
                      : 'আপনার নিবন্ধিত ইমেইল ঠিকানা লিখুন। পাসওয়ার্ড পুনরায় সেট করার জন্য আপনার ইমেইলে একটি নিরাপদ লিংক পাঠানো হবে।'}
                  </p>

                  <form onSubmit={handleForgotSubmit} className="mt-4">
                    {error && (
                      <div
                        role="alert"
                        className="mb-3 rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-3.5 py-2.5 text-[13px] font-medium text-[#93000A]"
                      >
                        {error}
                      </div>
                    )}

                    <div>
                      <label
                        htmlFor="forgot-email"
                        className="mb-1.5 block text-[13.5px] font-semibold text-[#10243E]"
                      >
                        {isEn ? 'Email Address' : 'ইমেইল ঠিকানা'}
                      </label>
                      <div className="relative flex h-[46px] items-center rounded-[11px] border border-[#D8E0EB] bg-[#F5F7FA] transition-all duration-[190ms] focus-within:border-[#2563EB] focus-within:bg-white focus-within:ring-2 focus-within:ring-[#2563EB]/15 sm:h-[48px]">
                        <span className="pointer-events-none flex shrink-0 items-center pl-3.5">
                          <Mail className="h-[18px] w-[18px] text-[#10243E]" aria-hidden="true" />
                        </span>
                        <span
                          aria-hidden="true"
                          className="mx-2.5 h-5 w-px shrink-0 bg-[#CBD5E1]"
                        />
                        <input
                          id="forgot-email"
                          type="email"
                          required
                          autoComplete="email"
                          autoFocus
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder={
                            isEn ? 'Enter your registered email' : 'আপনার নিবন্ধিত ইমেইল লিখুন'
                          }
                          className="h-full w-full min-w-0 bg-transparent pr-3.5 text-[14px] text-[#10243E] placeholder:text-[#64748B] focus:outline-none"
                        />
                      </div>
                    </div>

                    <button
                      type="submit"
                      disabled={submitting || resendCooldown > 0}
                      className="mt-[13px] inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#10243E] px-4 text-[14.5px] font-semibold whitespace-nowrap text-white transition-all duration-150 hover:bg-[#16335A] active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10243E] sm:h-[48px] sm:text-[15px]"
                    >
                      {submitting ? (
                        <Loader2 className="h-[17px] w-[17px] shrink-0 animate-spin" aria-hidden="true" />
                      ) : (
                        <Send className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                      )}
                      <span>
                        {submitting
                          ? isEn
                            ? 'Sending link...'
                            : 'লিংক পাঠানো হচ্ছে...'
                          : resendCooldown > 0
                            ? isEn
                              ? `Try again (${formatNumberByLang(resendCooldown, language)}s)`
                              : `আবার চেষ্টা করুন (${formatNumberByLang(resendCooldown, language)} সেকেন্ড)`
                            : isEn
                              ? 'Send Password Reset Link'
                              : 'পাসওয়ার্ড রিসেট লিংক পাঠান'}
                      </span>
                    </button>
                  </form>

                  {/* Important Spam Notice Alert Box */}
                  <div
                    role="note"
                    className="my-4 rounded-[12px] border border-[#FECDD3] bg-[#FFF1F2] p-[14px]"
                  >
                    <div className="flex items-start gap-2.5">
                      <AlertCircle
                        className="mt-0.5 h-[19px] w-[19px] shrink-0 text-[#B91C1C]"
                        strokeWidth={2.1}
                        aria-hidden="true"
                      />
                      <div className="min-w-0 flex-1">
                        <h2 className="text-[15px] font-bold leading-[1.35] text-[#B91C1C]">
                          {isEn ? 'Important Note' : 'গুরুত্বপূর্ণ নির্দেশনা'}
                        </h2>
                        <p className="mt-1 text-[14px] leading-[1.6] text-[#7F1D1D]">
                          {isEn ? (
                            <>
                              The reset email may sometimes land in your{' '}
                              <span className="inline-block rounded-md bg-[#DC2626] px-1.5 py-0.5 text-[12.5px] font-bold leading-none text-white">
                                Spam
                              </span>{' '}
                              or Junk folder. If you do not see it in your inbox, please check Spam.
                            </>
                          ) : (
                            <>
                              রিসেট লিংকসহ ইমেইলটি কখনও কখনও আপনার ইমেইলের{' '}
                              <span className="inline-block rounded-md bg-[#DC2626] px-1.5 py-0.5 text-[12.5px] font-bold leading-none text-white">
                                Spam (স্প্যাম)
                              </span>{' '}
                              বা Junk ফোল্ডারে চলে যেতে পারে। ইনবক্সে ইমেইল না পেলে অনুগ্রহ করে Spam ফোল্ডারটি অবশ্যই চেক করুন।
                            </>
                          )}
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => switchMode('login')}
                    className="inline-flex h-[44px] w-full items-center justify-center gap-2 rounded-[12px] bg-[#E8EEF7] px-4 text-[14px] font-semibold whitespace-nowrap text-[#10243E] transition-all duration-150 hover:bg-[#DCE6F5] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10243E] sm:h-[46px]"
                  >
                    <ArrowLeft className="h-[17px] w-[17px] shrink-0" aria-hidden="true" />
                    <span>{isEn ? 'Back to Login' : 'লগইনে ফিরে যান'}</span>
                  </button>
                </>
              )}
            </div>
          ) : (
            <>
              {/* Smooth Sliding Segmented Tab */}
              <div
                role="tablist"
                aria-label={
                  isEn ? 'Choose login or new account' : 'লগইন বা নতুন অ্যাকাউন্ট নির্বাচন'
                }
                className="relative grid h-[44px] grid-cols-2 rounded-[14px] bg-[#E8EEF7] p-1"
              >
                <span
                  aria-hidden="true"
                  className={`pointer-events-none absolute top-1 bottom-1 left-1 w-[calc(50%-4px)] rounded-[11px] bg-[#10243E] transition-transform duration-[250ms] ease-out ${
                    mode === 'register' ? 'translate-x-full' : 'translate-x-0'
                  }`}
                />

                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'login'}
                  onClick={() => switchMode('login')}
                  className={`relative z-10 inline-flex items-center justify-center gap-1 min-[360px]:gap-1.5 rounded-[11px] px-1.5 text-[13px] min-[360px]:text-[14px] sm:text-[14.5px] font-semibold whitespace-nowrap transition-colors duration-[250ms] ${
                    mode === 'login' ? 'text-white' : 'text-[#475569] hover:text-[#10243E]'
                  }`}
                >
                  <User className="h-3.5 w-3.5 shrink-0 min-[360px]:h-4 min-[360px]:w-4" aria-hidden="true" />
                  <span>{isEn ? 'Login' : 'লগইন'}</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={mode === 'register'}
                  onClick={() => switchMode('register')}
                  className={`relative z-10 inline-flex items-center justify-center gap-1 min-[360px]:gap-1.5 rounded-[11px] px-1.5 text-[13px] min-[360px]:text-[14px] sm:text-[14.5px] font-semibold whitespace-nowrap transition-colors duration-[250ms] ${
                    mode === 'register' ? 'text-white' : 'text-[#475569] hover:text-[#10243E]'
                  }`}
                >
                  <UserPlus className="h-3.5 w-3.5 shrink-0 min-[360px]:h-4 min-[360px]:w-4" aria-hidden="true" />
                  <span>{isEn ? 'Register' : 'নতুন অ্যাকাউন্ট'}</span>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="mt-4 space-y-[11px]">
                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-3.5 py-2.5 text-[13px] font-medium text-[#93000A]"
                  >
                    {error}
                  </div>
                )}

                {infoMessage && (
                  <div
                    role="status"
                    className="rounded-xl border border-[#10243E]/20 bg-[#E8EEF7] px-3.5 py-2.5 text-[13px] font-medium text-[#10243E]"
                  >
                    {infoMessage}
                  </div>
                )}

                {mode === 'register' && (
                  <div className="relative">
                    <input
                      id="auth-name"
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder=" "
                      className="peer h-[46px] w-full rounded-[11px] border border-[#D8E0EB] bg-[#F5F7FA] pr-3.5 pl-[40px] text-[14.5px] text-[#10243E] transition-colors duration-[190ms] focus:border-[#10243E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10243E]/12 sm:h-[48px] sm:text-[15px]"
                    />
                    <User
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 h-[18px] w-[18px] -translate-y-1/2 text-[#64748B] transition-colors duration-[190ms] peer-focus:text-[#10243E]"
                    />
                    <label
                      htmlFor="auth-name"
                      className="pointer-events-none absolute top-1/2 left-[38px] -translate-y-1/2 rounded px-1 text-[14px] text-[#64748B] transition-all duration-[190ms] ease-out peer-focus:top-0 peer-focus:left-3 peer-focus:bg-white peer-focus:text-[11px] peer-focus:font-medium peer-focus:text-[#10243E] peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:left-3 peer-[:not(:placeholder-shown)]:bg-white peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-medium peer-[:not(:placeholder-shown)]:text-[#475569] peer-[:-webkit-autofill]:top-0 peer-[:-webkit-autofill]:left-3 peer-[:-webkit-autofill]:bg-white peer-[:-webkit-autofill]:text-[11px]"
                    >
                      {isEn ? 'Your Name' : 'আপনার নাম'}
                    </label>
                  </div>
                )}

                <div className="relative">
                  <input
                    id="auth-email"
                    type="email"
                    required
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder=" "
                    className="peer h-[46px] w-full rounded-[11px] border border-[#D8E0EB] bg-[#F5F7FA] pr-3.5 pl-[40px] text-[14.5px] text-[#10243E] transition-colors duration-[190ms] focus:border-[#10243E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10243E]/12 sm:h-[48px] sm:text-[15px]"
                  />
                  <Mail
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 h-[18px] w-[18px] -translate-y-1/2 text-[#64748B] transition-colors duration-[190ms] peer-focus:text-[#10243E]"
                  />
                  <label
                    htmlFor="auth-email"
                    className="pointer-events-none absolute top-1/2 left-[38px] -translate-y-1/2 rounded px-1 text-[14px] text-[#64748B] transition-all duration-[190ms] ease-out peer-focus:top-0 peer-focus:left-3 peer-focus:bg-white peer-focus:text-[11px] peer-focus:font-medium peer-focus:text-[#10243E] peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:left-3 peer-[:not(:placeholder-shown)]:bg-white peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-medium peer-[:not(:placeholder-shown)]:text-[#475569] peer-[:-webkit-autofill]:top-0 peer-[:-webkit-autofill]:left-3 peer-[:-webkit-autofill]:bg-white peer-[:-webkit-autofill]:text-[11px]"
                  >
                    {isEn ? 'Email Address' : 'ইমেইল ঠিকানা'}
                  </label>
                </div>

                <div className="relative">
                  <input
                    id="auth-password"
                    type={showPassword ? 'text' : 'password'}
                    required
                    minLength={mode === 'register' ? 6 : 1}
                    autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder=" "
                    className="peer h-[46px] w-full rounded-[11px] border border-[#D8E0EB] bg-[#F5F7FA] pr-[44px] pl-[40px] text-[14.5px] text-[#10243E] transition-colors duration-[190ms] focus:border-[#10243E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10243E]/12 sm:h-[48px] sm:text-[15px]"
                  />
                  <Lock
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 h-[18px] w-[18px] -translate-y-1/2 text-[#64748B] transition-colors duration-[190ms] peer-focus:text-[#10243E]"
                  />
                  <label
                    htmlFor="auth-password"
                    className="pointer-events-none absolute top-1/2 left-[38px] -translate-y-1/2 rounded px-1 text-[14px] text-[#64748B] transition-all duration-[190ms] ease-out peer-focus:top-0 peer-focus:left-3 peer-focus:bg-white peer-focus:text-[11px] peer-focus:font-medium peer-focus:text-[#10243E] peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:left-3 peer-[:not(:placeholder-shown)]:bg-white peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-medium peer-[:not(:placeholder-shown)]:text-[#475569] peer-[:-webkit-autofill]:top-0 peer-[:-webkit-autofill]:left-3 peer-[:-webkit-autofill]:bg-white peer-[:-webkit-autofill]:text-[11px]"
                  >
                    {isEn ? 'Password' : 'পাসওয়ার্ড'}
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={
                      showPassword
                        ? isEn
                          ? 'Hide password'
                          : 'পাসওয়ার্ড লুকান'
                        : isEn
                          ? 'Show password'
                          : 'পাসওয়ার্ড দেখুন'
                    }
                    className="absolute top-1/2 right-1 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-lg text-[#475569] transition-colors duration-150 hover:bg-[#E2E8F0]/60 hover:text-[#10243E] active:scale-[0.94]"
                  >
                    {showPassword ? <EyeOff className="h-[18px] w-[18px]" /> : <Eye className="h-[18px] w-[18px]" />}
                  </button>
                </div>

                {mode === 'register' && (
                  <div className="relative">
                    <input
                      id="auth-confirm"
                      type={showPassword ? 'text' : 'password'}
                      required
                      minLength={6}
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder=" "
                      className="peer h-[46px] w-full rounded-[11px] border border-[#D8E0EB] bg-[#F5F7FA] pr-3.5 pl-[40px] text-[14.5px] text-[#10243E] transition-colors duration-[190ms] focus:border-[#10243E] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#10243E]/12 sm:h-[48px] sm:text-[15px]"
                    />
                    <Lock
                      aria-hidden="true"
                      className="pointer-events-none absolute top-1/2 left-3 h-[18px] w-[18px] -translate-y-1/2 text-[#64748B] transition-colors duration-[190ms] peer-focus:text-[#10243E]"
                    />
                    <label
                      htmlFor="auth-confirm"
                      className="pointer-events-none absolute top-1/2 left-[38px] -translate-y-1/2 rounded px-1 text-[14px] text-[#64748B] transition-all duration-[190ms] ease-out peer-focus:top-0 peer-focus:left-3 peer-focus:bg-white peer-focus:text-[11px] peer-focus:font-medium peer-focus:text-[#10243E] peer-[:not(:placeholder-shown)]:top-0 peer-[:not(:placeholder-shown)]:left-3 peer-[:not(:placeholder-shown)]:bg-white peer-[:not(:placeholder-shown)]:text-[11px] peer-[:not(:placeholder-shown)]:font-medium peer-[:not(:placeholder-shown)]:text-[#475569] peer-[:-webkit-autofill]:top-0 peer-[:-webkit-autofill]:left-3 peer-[:-webkit-autofill]:bg-white peer-[:-webkit-autofill]:text-[11px]"
                    >
                      {isEn ? 'Confirm Password' : 'পাসওয়ার্ড নিশ্চিত করুন'}
                    </label>
                  </div>
                )}

                {mode === 'login' && (
                  <div className="flex items-center justify-between gap-2 pt-0.5 text-[11.5px] min-[360px]:text-[12.5px] sm:text-[13px]">
                    <label className="inline-flex min-h-[34px] cursor-pointer items-center gap-1.5 min-[360px]:gap-2 whitespace-nowrap text-[#1E293B] select-none">
                      <input
                        type="checkbox"
                        checked={rememberMe}
                        onChange={(e) => setRememberMe(e.target.checked)}
                        className="peer sr-only"
                      />
                      <span
                        aria-hidden="true"
                        className={`inline-flex h-[17px] w-[17px] shrink-0 items-center justify-center rounded-[5px] border transition-colors duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-[#10243E] ${
                          rememberMe
                            ? 'border-[#10243E] bg-[#10243E] text-white'
                            : 'border-[#94A3B8] bg-[#F5F7FA] text-transparent'
                        }`}
                      >
                        <Check className="h-3 w-3 stroke-[3]" />
                      </span>
                      <span>{isEn ? 'Remember me' : 'আমাকে মনে রাখুন'}</span>
                    </label>
                    <button
                      type="button"
                      onClick={() => switchMode('forgot')}
                      className="min-h-[34px] whitespace-nowrap font-semibold text-[#10243E] underline decoration-[#10243E]/45 underline-offset-4 transition-colors duration-150 hover:decoration-[#10243E]"
                    >
                      {isEn ? 'Forgot password?' : 'পাসওয়ার্ড ভুলে গেছেন?'}
                    </button>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="mt-3! inline-flex h-[46px] w-full items-center justify-center gap-2 rounded-[13px] bg-[#10243E] px-5 text-[15px] font-semibold whitespace-nowrap text-white transition-all duration-150 hover:bg-[#16335A] active:scale-[0.98] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#10243E] sm:h-[48px] sm:text-[16px]"
                >
                  <span>
                    {submitting
                      ? isEn
                        ? 'Please wait...'
                        : 'অপেক্ষা করুন...'
                      : mode === 'login'
                        ? isEn
                          ? 'Sign In'
                          : 'লগইন করুন'
                        : isEn
                          ? 'Create Account'
                          : 'অ্যাকাউন্ট তৈরি করুন'}
                  </span>
                  {!submitting && <ArrowRight className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />}
                </button>
              </form>

              {/* Divider */}
              <div className="my-3.5 flex items-center gap-3">
                <span className="h-[1px] flex-1 bg-[#D8E0EB]" />
                <span className="text-[12.5px] font-medium text-[#64748B]">
                  {isEn ? 'OR' : 'অথবা'}
                </span>
                <span className="h-[1px] flex-1 bg-[#D8E0EB]" />
              </div>

              {/* Google & Guest Mode Buttons */}
              <div className="space-y-[9px]">
                <button
                  type="button"
                  disabled={submitting}
                  onClick={() => void handleGoogleSignIn()}
                  className="inline-flex h-[46px] w-full items-center justify-center gap-2.5 rounded-[12px] border border-[#D8E0EB] bg-white px-4 text-[14px] font-semibold whitespace-nowrap text-[#10243E] transition-all duration-150 hover:bg-[#F5F7FA] active:scale-[0.98] disabled:opacity-60 sm:h-[48px] sm:text-[15px]"
                >
                  <svg className="h-5 w-5 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                    <path
                      fill="#4285F4"
                      d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
                    />
                  </svg>
                  <span>{isEn ? 'Continue with Google' : 'Google দিয়ে চালিয়ে যান'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleGuestContinue}
                  className="inline-flex h-[44px] w-full items-center justify-center gap-2 rounded-[12px] border border-[#D8E0EB] bg-[#E8EEF7] px-4 text-[14px] font-semibold whitespace-nowrap text-[#10243E] transition-all duration-150 hover:bg-[#DCE6F5] active:scale-[0.98] sm:h-[46px]"
                >
                  <User className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                  <span>{isEn ? 'Continue as Guest' : 'অ্যাকাউন্ট ছাড়াই ব্যবহার করুন'}</span>
                </button>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

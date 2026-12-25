import { Save } from 'lucide-react';
import { useEffect, useState, type FormEvent } from 'react';
import { BrandLogo } from '../components/common/BrandLogo.tsx';
import { useSiteSettings } from '../hooks/useSiteSettings.tsx';
import { fetchAdminSettings, updateAdminSettings } from '../services/api.ts';

export function Settings() {
  const { setSettings } = useSiteSettings();

  const [siteName, setSiteName] = useState('MOBILE BOI');
  const [contactEmail, setContactEmail] = useState('');
  const [footerTagline, setFooterTagline] = useState('');
  const [facebookUrl, setFacebookUrl] = useState('');
  const [youtubeUrl, setYoutubeUrl] = useState('');
  const [twitterUrl, setTwitterUrl] = useState('');
  const [primaryColor, setPrimaryColor] = useState('#102447');
  const [seoDescription, setSeoDescription] = useState('');
  const [privacyPolicy, setPrivacyPolicy] = useState('');
  const [termsText, setTermsText] = useState('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);

  const [logoUrl, setLogoUrl] = useState('');
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [logoPreview, setLogoPreview] = useState('');

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    let active = true;
    const load = async () => {
      try {
        const data = await fetchAdminSettings();
        if (!active) return;
        setSiteName(data.siteName);
        setContactEmail(data.contactEmail);
        setFooterTagline(data.footerTagline);
        setFacebookUrl(data.facebookUrl);
        setYoutubeUrl(data.youtubeUrl);
        setTwitterUrl(data.twitterUrl);
        setPrimaryColor(data.primaryColor || '#102447');
        setSeoDescription(data.seoDescription || '');
        setPrivacyPolicy(data.privacyPolicy || '');
        setTermsText(data.termsText || '');
        setMaintenanceMode(Boolean(data.maintenanceMode));
        setLogoUrl(data.siteLogoUrl);
      } catch (err) {
        if (active) setError(err instanceof Error ? err.message : 'সেটিংস লোড করা যায়নি।');
      } finally {
        if (active) setLoading(false);
      }
    };
    void load();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    return () => {
      if (logoPreview) URL.revokeObjectURL(logoPreview);
    };
  }, [logoPreview]);

  const handleLogoPick = (file: File | null) => {
    if (logoPreview) URL.revokeObjectURL(logoPreview);
    setLogoFile(file);
    setLogoPreview(file ? URL.createObjectURL(file) : '');
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    setError('');
    setSuccess('');

    const formData = new FormData();
    formData.append('siteName', siteName.trim());
    formData.append('contactEmail', contactEmail.trim());
    formData.append('footerTagline', footerTagline.trim());
    formData.append('facebookUrl', facebookUrl.trim());
    formData.append('youtubeUrl', youtubeUrl.trim());
    formData.append('twitterUrl', twitterUrl.trim());
    formData.append('primaryColor', primaryColor);
    formData.append('seoDescription', seoDescription.trim());
    formData.append('privacyPolicy', privacyPolicy.trim());
    formData.append('termsText', termsText.trim());
    formData.append('maintenanceMode', maintenanceMode ? 'true' : 'false');
    if (logoFile) formData.append('logo', logoFile);

    setSaving(true);
    try {
      const updated = await updateAdminSettings(formData);
      setSettings(updated);
      setLogoUrl(updated.siteLogoUrl);
      setLogoFile(null);
      setLogoPreview('');
      setSuccess('ওয়েবসাইট ও ব্র্যান্ডিং সেটিংস সফলভাবে সংরক্ষিত হয়েছে।');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'সেটিংস সংরক্ষণ করা যায়নি।');
    } finally {
      setSaving(false);
    }
  };

  const inputClass =
    'mt-1.5 min-h-[46px] w-full rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 text-[15px] text-[#0B192C] focus:border-[#102447] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#102447]/15 dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9] dark:focus:border-[#C4A46B]';

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <div className="h-9 w-9 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
      </div>
    );
  }

  const displayLogo = logoPreview || logoUrl;

  return (
    <div className="max-w-2xl">
      <h1 className="text-[26px] font-bold tracking-tight text-[#0B192C] dark:text-[#F1F5F9] sm:text-[30px]">
        সিস্টেম ও ব্র্যান্ডিং সেটিংস
      </h1>
      <p className="mt-1 text-sm text-[#64748B] dark:text-[#94A3B8]">
        লোগো, সাইটের নাম, SEO বিবরণ, যোগাযোগ এবং নীতিমালা পরিচালনা করুন
      </p>

      <form
        onSubmit={handleSubmit}
        className="mt-6 space-y-5 rounded-2xl border border-[#E2E8F0] bg-white p-5 shadow-sm dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-7"
      >
        {error && (
          <div
            role="alert"
            className="rounded-xl border border-[#BA1A1A]/25 bg-[#FFDAD6]/60 px-4 py-3 text-sm font-medium text-[#93000A] dark:bg-[#93000A]/25 dark:text-[#FFB4AB]"
          >
            {error}
          </div>
        )}
        {success && (
          <div
            role="status"
            className="rounded-xl border border-emerald-600/25 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800 dark:bg-emerald-900/25 dark:text-emerald-300"
          >
            {success}
          </div>
        )}

        <div>
          <label
            htmlFor="site-name"
            className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
          >
            ওয়েবসাইটের নাম
          </label>
          <input
            id="site-name"
            type="text"
            required
            value={siteName}
            onChange={(e) => setSiteName(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <span className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
            অফিশিয়াল লোগো
          </span>
          <div className="mt-1.5 flex items-center gap-4 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-3.5 dark:border-[#253B5E] dark:bg-[#0B1526]">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#102447]">
              {displayLogo ? (
                <img
                  src={displayLogo}
                  alt={siteName}
                  referrerPolicy="no-referrer"
                  className="h-full w-full object-cover"
                />
              ) : (
                <BrandLogo compact hideText siteName={siteName} />
              )}
            </div>
            <label className="inline-flex min-h-[42px] cursor-pointer items-center justify-center rounded-xl border border-[#E2E8F0] bg-white px-4 py-2 text-sm font-semibold text-[#0B192C] transition-colors hover:bg-[#F7F8FA] dark:border-[#253B5E] dark:bg-[#162C4E] dark:text-[#F1F5F9]">
              <span>নতুন লোগো আপলোড</span>
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(e) => handleLogoPick(e.target.files?.[0] ?? null)}
              />
            </label>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="contact-email"
              className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              যোগাযোগের ইমেইল
            </label>
            <input
              id="contact-email"
              type="email"
              value={contactEmail}
              onChange={(e) => setContactEmail(e.target.value)}
              placeholder="contact@mobileboi.org"
              className={`${inputClass} font-mono text-[14px]`}
            />
          </div>

          <div>
            <label
              htmlFor="primary-color"
              className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
            >
              মূল ব্র্যান্ড কালার
            </label>
            <div className="mt-1.5 flex items-center gap-2.5">
              <input
                id="primary-color"
                type="color"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="h-[46px] w-14 cursor-pointer rounded-xl border border-[#E2E8F0] bg-white p-1 dark:border-[#253B5E] dark:bg-[#0B1526]"
              />
              <input
                type="text"
                value={primaryColor}
                onChange={(e) => setPrimaryColor(e.target.value)}
                className="min-h-[46px] flex-1 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-3.5 font-mono text-sm text-[#0B192C] dark:border-[#253B5E] dark:bg-[#0B1526] dark:text-[#F1F5F9]"
              />
            </div>
          </div>
        </div>

        <div>
          <label
            htmlFor="footer-tagline"
            className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
          >
            ফুটার পরিচিতি / ট্যাগলাইন
          </label>
          <input
            id="footer-tagline"
            type="text"
            value={footerTagline}
            onChange={(e) => setFooterTagline(e.target.value)}
            className={inputClass}
          />
        </div>

        <div>
          <label
            htmlFor="seo-desc"
            className="block text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]"
          >
            SEO বিবরণ
          </label>
          <textarea
            id="seo-desc"
            rows={2}
            value={seoDescription}
            onChange={(e) => setSeoDescription(e.target.value)}
            placeholder="সার্চ ইঞ্জিনের জন্য সাইটের সংক্ষিপ্ত বিবরণ..."
            className={`${inputClass} py-2.5`}
          />
        </div>

        <div className="border-t border-[#E2E8F0] pt-5 dark:border-[#253B5E]">
          <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">নীতিমালা</h2>
          <div className="mt-3 space-y-4">
            <div>
              <label
                htmlFor="privacy-policy"
                className="block text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]"
              >
                গোপনীয়তা নীতি (Privacy Policy)
              </label>
              <textarea
                id="privacy-policy"
                rows={3}
                value={privacyPolicy}
                onChange={(e) => setPrivacyPolicy(e.target.value)}
                className={`${inputClass} py-2.5`}
              />
            </div>
            <div>
              <label
                htmlFor="terms-text"
                className="block text-xs font-semibold text-[#64748B] dark:text-[#94A3B8]"
              >
                কপিরাইট ও ব্যবহারের শর্তাবলি
              </label>
              <textarea
                id="terms-text"
                rows={3}
                value={termsText}
                onChange={(e) => setTermsText(e.target.value)}
                className={`${inputClass} py-2.5`}
              />
            </div>
          </div>
        </div>

        <div className="border-t border-[#E2E8F0] pt-5 dark:border-[#253B5E]">
          <h2 className="text-lg font-bold text-[#0B192C] dark:text-[#F1F5F9]">
            সোশ্যাল মিডিয়া লিংক
          </h2>
          <div className="mt-4 space-y-4">
            <div>
              <label
                htmlFor="fb-url"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8]"
              >
                Facebook URL
              </label>
              <input
                id="fb-url"
                type="url"
                value={facebookUrl}
                onChange={(e) => setFacebookUrl(e.target.value)}
                placeholder="https://facebook.com/mobileboi"
                className={`${inputClass} font-mono text-[13px]`}
              />
            </div>

            <div>
              <label
                htmlFor="yt-url"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8]"
              >
                YouTube URL
              </label>
              <input
                id="yt-url"
                type="url"
                value={youtubeUrl}
                onChange={(e) => setYoutubeUrl(e.target.value)}
                placeholder="https://youtube.com/@mobileboi"
                className={`${inputClass} font-mono text-[13px]`}
              />
            </div>

            <div>
              <label
                htmlFor="tw-url"
                className="block text-xs font-medium text-[#64748B] dark:text-[#94A3B8]"
              >
                X (Twitter) URL
              </label>
              <input
                id="tw-url"
                type="url"
                value={twitterUrl}
                onChange={(e) => setTwitterUrl(e.target.value)}
                placeholder="https://x.com/mobileboi"
                className={`${inputClass} font-mono text-[13px]`}
              />
            </div>
          </div>
        </div>

        <label className="flex cursor-pointer items-center justify-between gap-4 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] px-4 py-3.5 dark:border-[#253B5E] dark:bg-[#0B1526]">
          <div>
            <p className="text-sm font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              রক্ষণাবেক্ষণ মোড (Maintenance Mode)
            </p>
            <p className="text-xs text-[#64748B] dark:text-[#94A3B8]">
              চালু থাকলে রক্ষণাবেক্ষণের নোটিশ প্রদর্শনের জন্য চিহ্নিত থাকবে
            </p>
          </div>
          <input
            type="checkbox"
            checked={maintenanceMode}
            onChange={(e) => setMaintenanceMode(e.target.checked)}
            className="h-5 w-5 shrink-0 accent-[#102447]"
          />
        </label>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#102447] px-5 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          <span>{saving ? 'সংরক্ষণ হচ্ছে...' : 'সেটিংস সংরক্ষণ করুন'}</span>
        </button>
      </form>
    </div>
  );
}

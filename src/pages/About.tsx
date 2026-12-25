import { BookCheck, Compass, Library, Scale, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useSiteSettings } from '../hooks/useSiteSettings.tsx';

export function About() {
  const { settings } = useSiteSettings();

  return (
    <div className="mx-auto max-w-[900px] px-4 py-5 sm:px-6 sm:py-8">
      <div className="max-w-2xl">
        <h1 className="text-[22px] font-semibold tracking-[-0.01em] text-[#0B192C] sm:text-[28px] dark:text-[#F1F5F9]">
          আমাদের সম্পর্কে
        </h1>
        <p className="mt-1.5 text-[14.5px] leading-[1.65] text-[#64748B] sm:text-[15px] dark:text-[#94A3B8]">
          {settings.siteName} হলো বাংলা ভাষাভাষী পাঠকদের জন্য একটি সম্পূর্ণ বিনামূল্যে ব্যবহারযোগ্য ডিজিটাল ই-বুক পাঠাগার।
        </p>
      </div>

      <div className="mt-6 space-y-4">
        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-7">
          <div className="flex items-center gap-2.5">
            <Compass className="h-5 w-5 shrink-0 text-[#102447] dark:text-[#C4A46B]" />
            <h2 className="text-[18px] font-semibold text-[#0B192C] dark:text-[#F1F5F9]">আমাদের উদ্দেশ্য</h2>
          </div>
          <p className="mt-2.5 text-[14.5px] leading-[1.7] text-[#64748B] dark:text-[#94A3B8]">
            জ্ঞান ও বাংলা সাহিত্যের চিরায়ত সৃষ্টিগুলো যেন যেকোনো প্রান্ত থেকে, কোনো আর্থিক প্রতিবন্ধকতা ছাড়াই মোবাইল বা কম্পিউটারে পড়া যায়—এটিই {settings.siteName}-এর মূল লক্ষ্য।
          </p>
        </section>

        <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-7">
          <div className="flex items-center gap-2.5">
            <BookCheck className="h-5 w-5 shrink-0 text-[#102447] dark:text-[#C4A46B]" />
            <h2 className="text-[18px] font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              বিনামূল্যে পঠন ও PDF সুবিধা
            </h2>
          </div>
          <p className="mt-2.5 text-[14.5px] leading-[1.7] text-[#64748B] dark:text-[#94A3B8]">
            প্রতিটি বই কোনো অ্যাকাউন্ট তৈরি না করেই সরাসরি অনলাইন ৩ডি ফ্লিপবুকে পড়া যায় এবং অফলাইনে পড়ার জন্য মূল PDF ফাইল ডাউনলোড করা যায়। পৃষ্ঠা উল্টানোর বাস্তবসম্মত অনুভূতি, জুম, সেপিয়া/ডার্ক মোড এবং ফুলস্ক্রিন সুবিধাসহ রিডারটি মোবাইল ও ডেস্কটপ—দুই মাধ্যমেই দ্রুত কাজ করে।
          </p>
        </section>

        <section
          id="copyright"
          className="scroll-mt-24 rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-7"
        >
          <div className="flex items-center gap-2.5">
            <Scale className="h-5 w-5 shrink-0 text-[#102447] dark:text-[#C4A46B]" />
            <h2 className="text-[18px] font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              কপিরাইট নীতিমালা
            </h2>
          </div>
          <p className="mt-2.5 text-[14.5px] leading-[1.7] text-[#64748B] dark:text-[#94A3B8]">
            {settings.termsText ||
              `${settings.siteName} কেবল পাবলিক ডোমেইন অথবা বৈধ অনুমতিপ্রাপ্ত বাংলা ই-বুক প্রকাশ করে এবং কোনো বইয়ের মূল কনটেন্ট, ভাষা বা ফরম্যাট পরিবর্তন করে না। কপিরাইট সংক্রান্ত কোনো অভিযোগ বা অনুরোধ থাকলে আমাদের অফিশিয়াল ইমেইলে জানালে দ্রুত প্রয়োজনীয় ব্যবস্থা নেওয়া হয়।`}
          </p>
        </section>

        <section
          id="privacy"
          className="scroll-mt-24 rounded-xl border border-[#E2E8F0] bg-white p-5 dark:border-[#253B5E] dark:bg-[#0F213D] sm:p-7"
        >
          <div className="flex items-center gap-2.5">
            <ShieldCheck className="h-5 w-5 shrink-0 text-[#102447] dark:text-[#C4A46B]" />
            <h2 className="text-[18px] font-semibold text-[#0B192C] dark:text-[#F1F5F9]">
              গোপনীয়তা নীতি
            </h2>
          </div>
          <p className="mt-2.5 whitespace-pre-line text-[14.5px] leading-[1.7] text-[#64748B] dark:text-[#94A3B8]">
            {settings.privacyPolicy ||
              `গেস্ট পাঠকদের সংরক্ষিত বই, পড়ার অগ্রগতি, ডাউনলোড ইতিহাস ও সাম্প্রতিক অনুসন্ধান কেবল আপনার নিজের ব্রাউজারে (localStorage) সংরক্ষিত থাকে। অ্যাকাউন্ট তৈরি করলে নাম ও ইমেইল কেবল লগইন ও প্রোফাইল ব্যবস্থাপনার জন্য Firebase Authentication-এ নিরাপদে সংরক্ষিত হয়।`}
          </p>
        </section>
      </div>

      <div className="mt-8">
        <Link
          to="/explore"
          className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#102447] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#17365D] sm:w-auto"
        >
          <Library className="h-4 w-4" />
          <span>সকল বই দেখুন</span>
        </Link>
      </div>
    </div>
  );
}

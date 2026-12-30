import { BookOpen, Home } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAppState } from '../hooks/useAppState.tsx';

export function NotFound() {
  const { language } = useAppState();
  const isEn = language === 'en';

  return (
    <div className="mx-auto flex max-w-lg flex-col items-center justify-center px-4 py-20 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#102447]/10 text-[#102447] dark:bg-[#C4A46B]/20 dark:text-[#C4A46B]">
        <BookOpen className="h-8 w-8" />
      </div>
      <p className="mt-6 font-mono text-sm font-medium text-[#64748B] dark:text-[#94A3B8]">404</p>
      <h1 className="mt-2 text-2xl font-bold text-[#0B192C] dark:text-[#F1F5F9] sm:text-3xl">
        {isEn ? 'Page Not Found' : 'পৃষ্ঠাটি পাওয়া যায়নি'}
      </h1>
      <p className="mt-2 text-[15px] leading-relaxed text-[#64748B] dark:text-[#94A3B8]">
        {isEn
          ? 'The page you are looking for has been removed or the link is incorrect.'
          : 'আপনি যে পৃষ্ঠাটি খুঁজছেন সেটি সরিয়ে ফেলা হয়েছে অথবা লিংকটি সঠিক নয়।'}
      </p>
      <Link
        to="/"
        className="mt-7 inline-flex min-h-[46px] items-center justify-center gap-2 rounded-xl bg-[#102447] px-6 py-3 text-sm font-semibold text-white transition-colors hover:bg-[#17365D]"
      >
        <Home className="h-4 w-4" />
        <span>{isEn ? 'Back to Home' : 'হোম পেজে ফিরে যান'}</span>
      </Link>
    </div>
  );
}

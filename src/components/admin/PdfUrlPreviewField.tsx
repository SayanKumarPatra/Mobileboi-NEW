import { AlertTriangle, CheckCircle2, Eye, EyeOff } from 'lucide-react';
import { useEffect, useState } from 'react';
import { parseGoogleDrivePdfUrl } from '../../utils/googleDrive.ts';
import { GoogleDrivePdfPreview } from '../reader/GoogleDrivePdfPreview.tsx';

interface PdfUrlPreviewFieldProps {
  pdfUrl: string;
  bookTitle?: string;
}

export function PdfUrlPreviewField({ pdfUrl, bookTitle = 'বইয়ের প্রিভিউ' }: PdfUrlPreviewFieldProps) {
  const [showPreview, setShowPreview] = useState(false);
  const driveInfo = parseGoogleDrivePdfUrl(pdfUrl);

  // Close preview when URL changes significantly so admin explicitly re-checks
  useEffect(() => {
    setShowPreview(false);
  }, [driveInfo.fileId, driveInfo.resourceKey]);

  if (!driveInfo.isGoogleDrive) {
    return (
      <p className="mt-1.5 text-xs leading-[1.55] text-[#64748B] dark:text-[#94A3B8]">
        সরাসরি HTTPS PDF লিংক অথবা Google Drive শেয়ারিং লিংক (যেমন: /file/d/FILE_ID/view, /open?id=FILE_ID, /uc?id=FILE_ID) দিতে পারেন।
      </p>
    );
  }

  if (!driveInfo.fileId) {
    return (
      <div
        role="status"
        className="mt-2.5 flex items-start gap-2 rounded-xl border border-amber-500/35 bg-amber-50/80 px-3 py-2.5 text-xs leading-[1.55] text-amber-900 dark:bg-amber-900/20 dark:text-amber-200"
      >
        <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
        <span>
          Google Drive লিংক শনাক্ত হয়েছে, কিন্তু সঠিক File ID পাওয়া যায়নি। সম্পূর্ণ লিংক দিন (যেমন:{' '}
          <span className="font-mono">https://drive.google.com/file/d/FILE_ID/view</span>)।
        </span>
      </div>
    );
  }

  return (
    <div className="mt-2.5 space-y-2.5">
      <div className="flex flex-col gap-2 rounded-xl border border-emerald-600/25 bg-emerald-50/70 p-3 sm:flex-row sm:items-center sm:justify-between dark:bg-emerald-900/20">
        <div className="flex min-w-0 items-start gap-2 text-xs text-emerald-900 dark:text-emerald-200">
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
          <div className="min-w-0">
            <p className="font-semibold">Google Drive লিংকের ফরম্যাট সঠিক</p>
            <p className="mt-0.5 truncate font-mono text-[11px] opacity-85">
              ID: {driveInfo.fileId}
              {driveInfo.resourceKey ? ` · key: ${driveInfo.resourceKey}` : ''}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => setShowPreview((prev) => !prev)}
          className="inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-lg bg-[#102447] px-3 py-1.5 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#17365D]"
        >
          {showPreview ? (
            <>
              <EyeOff className="h-3.5 w-3.5" />
              <span>প্রিভিউ বন্ধ করুন</span>
            </>
          ) : (
            <>
              <Eye className="h-3.5 w-3.5" />
              <span>প্রিভিউ দেখুন</span>
            </>
          )}
        </button>
      </div>

      <p className="text-[11.5px] leading-[1.55] text-[#64748B] dark:text-[#94A3B8]">
        লিংক ফরম্যাট বৈধ হলেও ফাইলটির শেয়ারিং অনুমতি (“Anyone with the link → Viewer”) স্বয়ংক্রিয়ভাবে যাচাই করা যায় না। “প্রিভিউ দেখুন” চেপে নিজে দেখে নিশ্চিত হোন।
      </p>

      {showPreview && (
        <GoogleDrivePdfPreview
          previewUrl={driveInfo.previewUrl}
          openUrl={driveInfo.openUrl}
          title={bookTitle}
          compact
        />
      )}
    </div>
  );
}

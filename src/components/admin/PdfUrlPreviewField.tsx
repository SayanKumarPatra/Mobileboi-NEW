import { AlertTriangle, CheckCircle2, Eye, EyeOff, Loader2, ShieldAlert } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toBengaliNumber } from '../../utils/format.ts';
import { parseGoogleDrivePdfUrl } from '../../utils/googleDrive.ts';
import { probePdfForNativeReader, type PdfNativeProbeResult } from '../../utils/pdfProbe.ts';
import { GoogleDrivePdfPreview } from '../reader/GoogleDrivePdfPreview.tsx';

interface PdfUrlPreviewFieldProps {
  pdfUrl: string;
  bookTitle?: string;
}

export function PdfUrlPreviewField({ pdfUrl, bookTitle = 'বইয়ের প্রিভিউ' }: PdfUrlPreviewFieldProps) {
  const [showIframePreview, setShowIframePreview] = useState(false);
  const [probing, setProbing] = useState(false);
  const [probeResult, setProbeResult] = useState<PdfNativeProbeResult | null>(null);
  const driveInfo = parseGoogleDrivePdfUrl(pdfUrl);
  const trimmed = pdfUrl.trim();

  // Reset verification results when URL changes
  useEffect(() => {
    setShowIframePreview(false);
    setProbeResult(null);
  }, [trimmed]);

  const handleRunProbe = async () => {
    if (!trimmed) return;
    setProbing(true);
    try {
      const result = await probePdfForNativeReader(trimmed);
      setProbeResult(result);
    } finally {
      setProbing(false);
    }
  };

  if (!trimmed) {
    return (
      <p className="mt-1.5 text-xs leading-[1.55] text-[#64748B] dark:text-[#94A3B8]">
        সরাসরি HTTPS PDF লিংক (CORS-সমর্থিত হলে Native Page Flip রিডারে চলবে) অথবা Google Drive শেয়ারিং লিংক দিন।
      </p>
    );
  }

  if (driveInfo.isGoogleDrive && !driveInfo.fileId) {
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
      <div className="flex flex-col gap-2 rounded-xl border border-[#E2E8F0] bg-[#F7F8FA] p-3 sm:flex-row sm:items-center sm:justify-between dark:border-[#253B5E] dark:bg-[#0B1526]">
        <div className="min-w-0 text-xs text-[#334155] dark:text-[#CBD5E1]">
          {driveInfo.isGoogleDrive ? (
            <>
              <p className="font-semibold text-[#0B192C] dark:text-white">
                Google Drive লিংক শনাক্ত হয়েছে
              </p>
              <p className="mt-0.5 truncate font-mono text-[11px] opacity-80">
                ID: {driveInfo.fileId}
                {driveInfo.resourceKey ? ` · key: ${driveInfo.resourceKey}` : ''}
              </p>
            </>
          ) : (
            <p className="font-medium">
              সরাসরি HTTPS PDF লিংক — Native Page Flip যাচাই করুন
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={probing}
            onClick={() => void handleRunProbe()}
            className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg bg-[#102447] px-3 text-xs font-semibold whitespace-nowrap text-white transition-colors hover:bg-[#17365D] disabled:opacity-60"
          >
            {probing ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <CheckCircle2 className="h-3.5 w-3.5" />
            )}
            <span>{probing ? 'যাচাই হচ্ছে...' : 'Native রিডার যাচাই করুন'}</span>
          </button>

          {driveInfo.isGoogleDrive && (
            <button
              type="button"
              onClick={() => setShowIframePreview((prev) => !prev)}
              className="inline-flex min-h-[34px] items-center justify-center gap-1.5 rounded-lg border border-[#CBD5E1] bg-white px-2.5 text-xs font-medium whitespace-nowrap text-[#0B192C] hover:bg-[#F1F5F9] dark:border-[#334E73] dark:bg-[#13223A] dark:text-[#F1F5F9]"
            >
              {showIframePreview ? (
                <>
                  <EyeOff className="h-3.5 w-3.5" />
                  <span>প্রিভিউ বন্ধ</span>
                </>
              ) : (
                <>
                  <Eye className="h-3.5 w-3.5" />
                  <span>বিকল্প প্রিভিউ</span>
                </>
              )}
            </button>
          )}
        </div>
      </div>

      {/* Honest Native Reader Probe Report */}
      {probeResult && (
        <div
          role="status"
          className={`rounded-xl border p-3 text-xs leading-[1.6] ${
            probeResult.nativeCompatible
              ? 'border-emerald-600/30 bg-emerald-50/80 text-emerald-950 dark:bg-emerald-900/20 dark:text-emerald-100'
              : 'border-amber-500/40 bg-amber-50/90 text-amber-950 dark:bg-amber-900/25 dark:text-amber-100'
          }`}
        >
          <div className="flex items-start gap-2">
            {probeResult.nativeCompatible ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-700 dark:text-emerald-300" />
            ) : (
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-700 dark:text-amber-300" />
            )}
            <div className="min-w-0 space-y-1">
              <p className="font-semibold">
                {probeResult.nativeCompatible
                  ? 'Native Page Flip রিডারে সমর্থিত'
                  : 'Native Page Flip রিডারে সরাসরি সমর্থিত নয়'}
              </p>
              <p>{probeResult.reasonBn}</p>
              <dl className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[11px] opacity-90">
                <div>
                  <dt className="inline font-semibold">Page Flip: </dt>
                  <dd className="inline">{probeResult.nativeCompatible ? 'হ্যাঁ' : 'না'}</dd>
                </div>
                <div>
                  <dt className="inline font-semibold">PDF হেডার: </dt>
                  <dd className="inline">{probeResult.hasPdfHeader ? 'বৈধ (%PDF-)' : 'পাওয়া যায়নি'}</dd>
                </div>
                {probeResult.pageCount !== null && (
                  <div>
                    <dt className="inline font-semibold">প্রকৃত পৃষ্ঠা সংখ্যা: </dt>
                    <dd className="inline tabular-nums">{toBengaliNumber(probeResult.pageCount)}</dd>
                  </div>
                )}
                <div>
                  <dt className="inline font-semibold">ডাউনলোড: </dt>
                  <dd className="inline">
                    {driveInfo.isGoogleDrive ? 'অফিসিয়াল Drive লিংক (অনুমতি সাপেক্ষে)' : 'সরাসরি লিংক'}
                  </dd>
                </div>
              </dl>
            </div>
          </div>
        </div>
      )}

      {driveInfo.isGoogleDrive && showIframePreview && (
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
            নোট: এটি শুধু বিকল্প Google Drive প্রিভিউ। এখানে প্রিভিউ দেখা গেলেও তা Native Page Flip-এ সমর্থিত হওয়ার প্রমাণ নয়।
          </p>
          <GoogleDrivePdfPreview
            previewUrl={driveInfo.previewUrl}
            openUrl={driveInfo.openUrl}
            title={bookTitle}
            compact
          />
        </div>
      )}
    </div>
  );
}

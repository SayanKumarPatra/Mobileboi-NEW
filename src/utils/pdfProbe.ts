import * as pdfjsLib from 'pdfjs-dist';
import pdfWorkerUrl from 'pdfjs-dist/build/pdf.worker.min.mjs?url';
import { parseGoogleDrivePdfUrl } from './googleDrive.ts';
import { dataUrlToUint8Array } from './mediaUpload.ts';

pdfjsLib.GlobalWorkerOptions.workerSrc = pdfWorkerUrl;

export type PdfProbeStatus =
  | 'native-compatible'
  | 'cors-or-network-blocked'
  | 'not-a-pdf'
  | 'invalid-url';

export interface PdfNativeProbeResult {
  status: PdfProbeStatus;
  isGoogleDrive: boolean;
  fileId: string | null;
  resourceKey: string | null;
  candidateUrl: string | null;
  nativeCompatible: boolean;
  mimeType: string | null;
  hasPdfHeader: boolean;
  pageCount: number | null;
  reasonBn: string;
}

const PROBE_TIMEOUT_MS = 10_000;

function hasPdfMagicBytes(bytes: Uint8Array): boolean {
  if (bytes.length < 5) return false;
  return (
    bytes[0] === 0x25 && // %
    bytes[1] === 0x50 && // P
    bytes[2] === 0x44 && // D
    bytes[3] === 0x46 && // F
    bytes[4] === 0x2d    // -
  );
}

/**
 * Honestly probes whether a PDF URL (direct HTTPS, uploaded Data URL, or Google Drive share URL)
 * can be fetched directly by the browser with CORS permission, returns real %PDF- bytes,
 * and opens inside pdfjs-dist (Native Mobile Boi Page Flip Reader).
 *
 * Never bypasses Google Drive permissions, never uses public CORS proxies, and never claims
 * compatibility merely because an iframe preview opens.
 */
export async function probePdfForNativeReader(rawUrl: string): Promise<PdfNativeProbeResult> {
  const trimmed = rawUrl.trim();
  const drive = parseGoogleDrivePdfUrl(trimmed);

  if (!trimmed) {
    return {
      status: 'invalid-url',
      isGoogleDrive: false,
      fileId: null,
      resourceKey: null,
      candidateUrl: null,
      nativeCompatible: false,
      mimeType: null,
      hasPdfHeader: false,
      pageCount: null,
      reasonBn: 'কোনো PDF লিংক দেওয়া হয়নি।',
    };
  }

  // Case 1: Uploaded Base64 PDF stored in RTDB
  if (trimmed.startsWith('data:application/pdf;base64,')) {
    try {
      const data = dataUrlToUint8Array(trimmed);
      const validHeader = hasPdfMagicBytes(data);
      if (!validHeader) {
        return {
          status: 'not-a-pdf',
          isGoogleDrive: false,
          fileId: null,
          resourceKey: null,
          candidateUrl: trimmed,
          nativeCompatible: false,
          mimeType: 'application/pdf',
          hasPdfHeader: false,
          pageCount: null,
          reasonBn: 'আপলোড করা ফাইলে বৈধ %PDF- হেডার পাওয়া যায়নি।',
        };
      }
      const task = pdfjsLib.getDocument({ data });
      const doc = await task.promise;
      const pageCount = doc.numPages;
      void task.destroy().catch(() => {});
      return {
        status: 'native-compatible',
        isGoogleDrive: false,
        fileId: null,
        resourceKey: null,
        candidateUrl: trimmed,
        nativeCompatible: true,
        mimeType: 'application/pdf',
        hasPdfHeader: true,
        pageCount,
        reasonBn: 'Native Page Flip রিডারে সম্পূর্ণ সমর্থিত।',
      };
    } catch {
      return {
        status: 'not-a-pdf',
        isGoogleDrive: false,
        fileId: null,
        resourceKey: null,
        candidateUrl: trimmed,
        nativeCompatible: false,
        mimeType: 'application/pdf',
        hasPdfHeader: false,
        pageCount: null,
        reasonBn: 'PDF.js এই ফাইলটি পড়তে পারেনি।',
      };
    }
  }

  const candidateUrl =
    drive.isGoogleDrive && drive.downloadUrl ? drive.downloadUrl : trimmed;

  if (drive.isGoogleDrive && !drive.fileId) {
    return {
      status: 'invalid-url',
      isGoogleDrive: true,
      fileId: null,
      resourceKey: drive.resourceKey,
      candidateUrl: null,
      nativeCompatible: false,
      mimeType: null,
      hasPdfHeader: false,
      pageCount: null,
      reasonBn: 'Google Drive লিংক থেকে সঠিক File ID পাওয়া যায়নি।',
    };
  }

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

  try {
    // Request just the first 1024 bytes first to check CORS, MIME type, and %PDF- signature cleanly
    const response = await fetch(candidateUrl, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      headers: { Range: 'bytes=0-1023' },
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (!response.ok) {
      return {
        status: 'cors-or-network-blocked',
        isGoogleDrive: drive.isGoogleDrive,
        fileId: drive.fileId,
        resourceKey: drive.resourceKey,
        candidateUrl,
        nativeCompatible: false,
        mimeType: response.headers.get('content-type'),
        hasPdfHeader: false,
        pageCount: null,
        reasonBn: `সার্ভার থেকে HTTP ${response.status} পাওয়া গেছে। ফাইলটি শেয়ারিং অনুমতিপ্রাপ্ত বা প্রকাশ্য কিনা যাচাই করুন।`,
      };
    }

    const mimeType = response.headers.get('content-type');
    const chunk = new Uint8Array(await response.arrayBuffer());
    const validHeader = hasPdfMagicBytes(chunk);

    if (!validHeader) {
      const isHtml = mimeType?.toLowerCase().includes('text/html');
      return {
        status: 'not-a-pdf',
        isGoogleDrive: drive.isGoogleDrive,
        fileId: drive.fileId,
        resourceKey: drive.resourceKey,
        candidateUrl,
        nativeCompatible: false,
        mimeType,
        hasPdfHeader: false,
        pageCount: null,
        reasonBn: isHtml
          ? 'Google Drive/সার্ভার সরাসরি PDF-এর বদলে HTML পেজ (প্রিভিউ, লগইন বা ভাইরাস-স্ক্যান নিশ্চিতকরণ) পাঠাচ্ছে। এটি PDF.js Native রিডারে লোড করা যাবে না।'
          : 'প্রাপ্ত ফাইলে বৈধ %PDF- হেডার পাওয়া যায়নি।',
      };
    }

    // Confirm real PDF.js parsing and exact page count
    const task = pdfjsLib.getDocument({
      url: candidateUrl,
      rangeChunkSize: 65536,
      withCredentials: false,
    });
    const doc = await task.promise;
    const pageCount = doc.numPages;
    void task.destroy().catch(() => {});

    return {
      status: 'native-compatible',
      isGoogleDrive: drive.isGoogleDrive,
      fileId: drive.fileId,
      resourceKey: drive.resourceKey,
      candidateUrl,
      nativeCompatible: true,
      mimeType,
      hasPdfHeader: true,
      pageCount,
      reasonBn: 'সরাসরি PDF ডেটা, CORS ও PDF.js সবই যাচাই হয়েছে — Native Page Flip রিডারে চলবে।',
    };
  } catch (err) {
    window.clearTimeout(timer);
    const aborted = err instanceof DOMException && err.name === 'AbortError';
    return {
      status: 'cors-or-network-blocked',
      isGoogleDrive: drive.isGoogleDrive,
      fileId: drive.fileId,
      resourceKey: drive.resourceKey,
      candidateUrl,
      nativeCompatible: false,
      mimeType: null,
      hasPdfHeader: false,
      pageCount: null,
      reasonBn: aborted
        ? 'লিংক যাচাই করতে সময় শেষ হয়েছে (টাইমআউট)।'
        : drive.isGoogleDrive
          ? 'Google Drive সরাসরি ব্রাউজার থেকে CORS অনুমতি দেয় না। তাই স্ট্যাটিক Firebase Hosting-এ Native Page Flip রিডারের জন্য সরাসরি PDF ডেটা সংগ্রহ করা যাচ্ছে না (নিরাপদ Backend/Proxy অথবা CORS-সমর্থিত PDF হোস্টিং প্রয়োজন)।'
          : 'CORS অথবা নেটওয়ার্ক সীমাবদ্ধতার কারণে ব্রাউজার থেকে সরাসরি PDF ডেটা পড়া যায়নি।',
    };
  }
}

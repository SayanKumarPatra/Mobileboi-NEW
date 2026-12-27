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

const PROBE_TIMEOUT_MS = 6_000;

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

function getDriveProxyCandidates(bookSlug?: string): string[] {
  const slug = bookSlug?.trim();
  if (!slug || !/^[a-zA-Z0-9._-]{1,160}$/.test(slug)) return [];

  const path = `/api/books/${encodeURIComponent(slug)}/drive-pdf`;
  const candidates: string[] = [];

  const configuredBase = (import.meta.env.VITE_PDF_PROXY_BASE_URL as string | undefined)?.trim();
  if (configuredBase) {
    const cleanBase = configuredBase.replace(/\/+$/, '');
    if (cleanBase.startsWith('https://') || cleanBase.startsWith('http://') || cleanBase.startsWith('/')) {
      candidates.push(`${cleanBase}${path}`);
    }
  }

  candidates.push(path);
  return candidates;
}

async function readInitialBytes(response: Response, maxBytes = 1024): Promise<Uint8Array> {
  if (!response.body) {
    const buf = new Uint8Array(await response.arrayBuffer());
    return buf.slice(0, maxBytes);
  }
  const reader = response.body.getReader();
  try {
    const { value, done } = await reader.read();
    void reader.cancel().catch(() => {});
    if (done || !value) return new Uint8Array(0);
    return value.slice(0, maxBytes);
  } catch {
    void reader.cancel().catch(() => {});
    return new Uint8Array(0);
  }
}

async function tryVerifyPdfUrl(
  candidateUrl: string,
  drive: ReturnType<typeof parseGoogleDrivePdfUrl>,
  isProxy: boolean
): Promise<PdfNativeProbeResult> {
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), PROBE_TIMEOUT_MS);

  try {
    // Request just the first 1024 bytes first to check availability, MIME type, and %PDF- signature cleanly
    const response = await fetch(candidateUrl, {
      method: 'GET',
      mode: 'cors',
      credentials: 'omit',
      headers: { Range: 'bytes=0-1023' },
      signal: controller.signal,
    });
    window.clearTimeout(timer);

    if (!response.ok && response.status !== 206) {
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
        reasonBn: isProxy
          ? `PDF প্রক্সি থেকে HTTP ${response.status} পাওয়া গেছে।`
          : `সার্ভার থেকে HTTP ${response.status} পাওয়া গেছে। ফাইলটি শেয়ারিং অনুমতিপ্রাপ্ত বা প্রকাশ্য কিনা যাচাই করুন।`,
      };
    }

    const mimeType = response.headers.get('content-type');
    const chunk = await readInitialBytes(response, 1024);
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
          ? isProxy
            ? 'এই হোস্টিং পরিবেশে PDF প্রক্সি সক্রিয় নেই অথবা Google Drive HTML পেজ পাঠাচ্ছে।'
            : 'Google Drive/সার্ভার সরাসরি PDF-এর বদলে HTML পেজ (প্রিভিউ, লগইন বা ভাইরাস-স্ক্যান নিশ্চিতকরণ) পাঠাচ্ছে। এটি PDF.js Native রিডারে লোড করা যাবে না।'
          : 'প্রাপ্ত ফাইলে বৈধ %PDF- হেডার পাওয়া যায়নি।',
      };
    }

    // Confirm real PDF.js parsing and exact page count with a bounded timeout
    const task = pdfjsLib.getDocument({
      url: candidateUrl,
      rangeChunkSize: 65536,
      withCredentials: false,
    });
    let docTimer: number | null = null;
    try {
      const doc = await Promise.race([
        task.promise,
        new Promise<never>((_, reject) => {
          docTimer = window.setTimeout(() => {
            void task.destroy().catch(() => {});
            reject(new Error('PDF_PROBE_TIMEOUT'));
          }, PROBE_TIMEOUT_MS + 4_000);
        }),
      ]);
      const pageCount = doc.numPages;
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
        reasonBn: isProxy
          ? 'নিরাপদ PDF প্রক্সির মাধ্যমে সরাসরি PDF ডেটা ও PDF.js যাচাই হয়েছে — Native রিডারে স্বয়ংক্রিয় পৃষ্ঠা শনাক্তকরণ চলবে।'
          : 'সরাসরি PDF ডেটা, CORS ও PDF.js সবই যাচাই হয়েছে — Native Page Flip রিডারে চলবে।',
      };
    } finally {
      if (docTimer !== null) window.clearTimeout(docTimer);
      void task.destroy().catch(() => {});
    }
  } catch (err) {
    window.clearTimeout(timer);
    const aborted =
      (err instanceof DOMException && err.name === 'AbortError') ||
      (err instanceof Error && err.message === 'PDF_PROBE_TIMEOUT');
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
          ? 'Google Drive সরাসরি ব্রাউজার থেকে CORS অনুমতি দেয় না। স্ট্যাটিক হোস্টিংয়ে নিরাপদ PDF Proxy সক্রিয় না থাকলে প্রিভিউ মোডে খোলা হবে।'
          : 'CORS অথবা নেটওয়ার্ক সীমাবদ্ধতার কারণে ব্রাউজার থেকে সরাসরি PDF ডেটা পড়া যায়নি।',
    };
  }
}

/**
 * Honestly probes whether a PDF URL (direct HTTPS, uploaded Data URL, or Google Drive share URL)
 * can be read via our allowlisted delivery proxy (for published Google Drive books) or directly
 * by the browser with CORS permission, returns real %PDF- bytes, and opens inside pdfjs-dist.
 *
 * Never uses open/public CORS proxies and never claims compatibility without valid %PDF- bytes.
 */
export async function probePdfForNativeReader(
  rawUrl: string,
  bookSlug?: string
): Promise<PdfNativeProbeResult> {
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

  // Case 2: Published Google Drive PDFs — try our safe allowlisted delivery proxy first
  if (drive.isGoogleDrive && drive.fileId && bookSlug) {
    const proxyCandidates = getDriveProxyCandidates(bookSlug);
    let lastProxyResult: PdfNativeProbeResult | null = null;
    for (const proxyUrl of proxyCandidates) {
      const result = await tryVerifyPdfUrl(proxyUrl, drive, true);
      if (result.nativeCompatible) {
        return result;
      }
      lastProxyResult = result;
    }

    // If proxy is not deployed on static hosting or failed, return gracefully without wasting a doomed CORS call
    if (lastProxyResult) {
      return lastProxyResult;
    }
  }

  // Case 3: Direct HTTPS PDFs (or Admin preview without bookSlug)
  const candidateUrl =
    drive.isGoogleDrive && drive.downloadUrl ? drive.downloadUrl : trimmed;
  return tryVerifyPdfUrl(candidateUrl, drive, false);
}

export const MAX_IMAGE_DATA_URL_LENGTH = 480_000;
export const MAX_PDF_DIRECT_BYTES = 5 * 1024 * 1024; // 5 MB Spark-plan safe cap
export const MAX_PDF_DATA_URL_LENGTH = 7_200_000; // ~5 MB binary after base64 + data URL prefix
export const RTDB_PDF_POINTER_PREFIX = 'rtdb://bookFiles/';

export function isValidImageSource(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('data:image/')) {
    return trimmed.length <= 500_000;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' && trimmed.length <= 2048;
  } catch {
    return false;
  }
}

export function isValidOptionalLinkUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isValidPdfSource(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith(RTDB_PDF_POINTER_PREFIX)) return true;
  if (trimmed.startsWith('data:application/pdf;base64,')) {
    return trimmed.length <= MAX_PDF_DATA_URL_LENGTH;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function isRtdbPdfPointer(raw: string): boolean {
  return raw.trim().startsWith(RTDB_PDF_POINTER_PREFIX);
}

export function formatFileSizeLabel(bytes: number): string {
  if (!Number.isFinite(bytes) || bytes <= 0) return '0 KB';
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

function loadImageElement(file: File): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      reject(new Error('ছবিটি পড়া যায়নি। অন্য একটি JPG, PNG বা WebP ছবি নির্বাচন করুন।'));
    };
    img.src = objectUrl;
  });
}

export async function compressImageToDataUrl(
  file: File,
  opts: {
    maxWidth?: number;
    maxHeight?: number;
    quality?: number;
    onProgress?: (percent: number, stage: string) => void;
  } = {}
): Promise<{ dataUrl: string; sizeBytes: number; width: number; height: number; format: 'webp' | 'jpeg' }> {
  if (!file.type.startsWith('image/')) {
    throw new Error('শুধুমাত্র ছবির ফাইল (JPG, PNG, WebP) আপলোড করা যাবে।');
  }
  if (file.size > 12 * 1024 * 1024) {
    throw new Error('ছবির ফাইলটি অনেক বড় (সর্বোচ্চ 12 MB নির্বাচন করুন)।');
  }

  opts.onProgress?.(15, 'ছবি পড়া হচ্ছে...');
  const maxWidth = opts.maxWidth ?? 720;
  const maxHeight = opts.maxHeight ?? 960;
  const img = await loadImageElement(file);

  const scale = Math.min(1, maxWidth / Math.max(1, img.width), maxHeight / Math.max(1, img.height));
  let targetWidth = Math.max(1, Math.round(img.width * scale));
  let targetHeight = Math.max(1, Math.round(img.height * scale));

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('ব্রাউজারে ছবি প্রসেস করা যায়নি।');
  }

  opts.onProgress?.(45, 'রিসাইজ ও WebP কম্প্রেশন চলছে...');
  let quality = opts.quality ?? 0.82;
  let dataUrl = '';
  let format: 'webp' | 'jpeg' = 'webp';

  // Iteratively shrink quality / dimensions so output fits cleanly in RTDB Spark plan
  for (let attempt = 0; attempt < 5; attempt += 1) {
    canvas.width = targetWidth;
    canvas.height = targetHeight;
    ctx.clearRect(0, 0, targetWidth, targetHeight);
    ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

    dataUrl = canvas.toDataURL('image/webp', quality);
    if (dataUrl.startsWith('data:image/webp')) {
      format = 'webp';
    } else {
      ctx.fillStyle = '#102447';
      ctx.fillRect(0, 0, targetWidth, targetHeight);
      ctx.drawImage(img, 0, 0, targetWidth, targetHeight);
      dataUrl = canvas.toDataURL('image/jpeg', quality);
      format = 'jpeg';
    }

    if (dataUrl.length <= MAX_IMAGE_DATA_URL_LENGTH) {
      break;
    }

    opts.onProgress?.(Math.min(90, 55 + attempt * 8), 'ফাইলের সাইজ কমানো হচ্ছে...');
    quality = Math.max(0.45, quality - 0.12);
    targetWidth = Math.max(240, Math.round(targetWidth * 0.8));
    targetHeight = Math.max(240, Math.round(targetHeight * 0.8));
  }

  if (!dataUrl || dataUrl.length > MAX_IMAGE_DATA_URL_LENGTH) {
    throw new Error('ছবিটি সংকুচিত করার পরও বড় রয়ে গেছে। অপেক্ষাকৃত ছোট ছবি বাছাই করুন।');
  }

  opts.onProgress?.(100, 'ছবি প্রস্তুত');
  const approxBytes = Math.round((dataUrl.length * 3) / 4);
  return { dataUrl, sizeBytes: approxBytes, width: targetWidth, height: targetHeight, format };
}

export function readPdfToDataUrl(
  file: File
): Promise<{ dataUrl: string; sizeBytes: number; fileName: string }> {
  return new Promise((resolve, reject) => {
    const isPdfMime = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdfMime) {
      reject(new Error('শুধুমাত্র PDF (.pdf) ফাইল আপলোড করা যাবে।'));
      return;
    }
    if (file.size > MAX_PDF_DIRECT_BYTES) {
      reject(
        new Error(
          `সরাসরি আপলোডের সর্বোচ্চ সীমা ৫ MB (আপনার ফাইল: ${formatFileSizeLabel(file.size)})। ফ্রি Spark Plan-এ বড় PDF রাখতে Google Drive / GitHub Release / Cloudinary-তে রেখে HTTPS লিংক ট্যাবটি ব্যবহার করুন।`
        )
      );
      return;
    }

    const headerReader = new FileReader();
    headerReader.onerror = () => reject(new Error('PDF ফাইলটি পড়া যায়নি।'));
    headerReader.onload = () => {
      const headerBytes = new Uint8Array(headerReader.result as ArrayBuffer);
      const magic = String.fromCharCode(...headerBytes.slice(0, 5));
      if (magic !== '%PDF-') {
        reject(new Error('ফাইলটি সঠিক PDF ফরম্যাটে নেই।'));
        return;
      }

      const fullReader = new FileReader();
      fullReader.onerror = () => reject(new Error('PDF ফাইলটি প্রক্রিয়া করা যায়নি।'));
      fullReader.onload = () => {
        const result = String(fullReader.result || '');
        if (
          !result.startsWith('data:application/pdf;base64,') ||
          result.length > MAX_PDF_DATA_URL_LENGTH
        ) {
          reject(new Error('PDF ফাইলটি সরাসরি সংরক্ষণের জন্য বড়। দয়া করে HTTPS লিংক ব্যবহার করুন।'));
          return;
        }
        resolve({
          dataUrl: result,
          sizeBytes: file.size,
          fileName: file.name,
        });
      };
      fullReader.readAsDataURL(file);
    };
    headerReader.readAsArrayBuffer(file.slice(0, 8));
  });
}

export function dataUrlToUint8Array(dataUrl: string): Uint8Array {
  const base64 = dataUrl.split(',')[1] || '';
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export function triggerPdfDownload(pdfUrl: string, fileName: string): boolean {
  if (!pdfUrl.startsWith('data:application/pdf;base64,')) {
    return false;
  }
  const bytes = dataUrlToUint8Array(pdfUrl);
  const blob = new Blob([bytes.buffer as ArrayBuffer], { type: 'application/pdf' });
  const blobUrl = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = fileName;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  window.setTimeout(() => URL.revokeObjectURL(blobUrl), 5000);
  return true;
}

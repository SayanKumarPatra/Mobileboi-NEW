export interface GoogleDrivePdfInfo {
  isGoogleDrive: boolean;
  fileId: string | null;
  resourceKey: string | null;
  previewUrl: string | null;
  downloadUrl: string | null;
  openUrl: string | null;
}

const DRIVE_FILE_ID_REGEX = /^[A-Za-z0-9_-]{10,120}$/;

function isDriveHost(hostname: string): boolean {
  const h = hostname.toLowerCase();
  return (
    h === 'drive.google.com' ||
    h === 'www.drive.google.com' ||
    h === 'drive.usercontent.google.com' ||
    h === 'docs.google.com'
  );
}

/**
 * Parses common Google Drive PDF sharing/download/preview links safely.
 * Never bypasses Google Drive permissions or security checks.
 */
export function parseGoogleDrivePdfUrl(raw: string): GoogleDrivePdfInfo {
  const empty: GoogleDrivePdfInfo = {
    isGoogleDrive: false,
    fileId: null,
    resourceKey: null,
    previewUrl: null,
    downloadUrl: null,
    openUrl: null,
  };

  const trimmed = raw.trim();
  if (!trimmed) return empty;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return empty;
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return empty;
  if (!isDriveHost(parsed.hostname)) return empty;

  let fileId: string | null = null;

  // Pattern 1: /file/d/{FILE_ID}/... (view, preview, edit, etc.)
  const filePathMatch = parsed.pathname.match(/\/file\/d\/([^/?#]+)/i);
  if (filePathMatch?.[1]) {
    fileId = filePathMatch[1].trim();
  }

  // Pattern 2: /d/{FILE_ID}/...
  if (!fileId) {
    const shortPathMatch = parsed.pathname.match(/^\/d\/([^/?#]+)/i);
    if (shortPathMatch?.[1]) {
      fileId = shortPathMatch[1].trim();
    }
  }

  // Pattern 3: ?id={FILE_ID} (/open?id=..., /uc?id=..., /download?id=...)
  if (!fileId) {
    const queryId = parsed.searchParams.get('id');
    if (queryId) {
      fileId = queryId.trim();
    }
  }

  // Extract optional resourceKey (case-insensitive)
  let resourceKey: string | null = null;
  for (const [key, value] of parsed.searchParams.entries()) {
    if (key.toLowerCase() === 'resourcekey' && value.trim()) {
      resourceKey = value.trim();
      break;
    }
  }

  if (!fileId || !DRIVE_FILE_ID_REGEX.test(fileId)) {
    return {
      isGoogleDrive: true,
      fileId: null,
      resourceKey,
      previewUrl: null,
      downloadUrl: null,
      openUrl: null,
    };
  }

  const encodedId = encodeURIComponent(fileId);
  const rkQuery = resourceKey ? `?resourcekey=${encodeURIComponent(resourceKey)}` : '';
  const rkAmp = resourceKey ? `&resourcekey=${encodeURIComponent(resourceKey)}` : '';

  return {
    isGoogleDrive: true,
    fileId,
    resourceKey,
    previewUrl: `https://drive.google.com/file/d/${encodedId}/preview${rkQuery}`,
    downloadUrl: `https://drive.google.com/uc?export=download&id=${encodedId}${rkAmp}`,
    openUrl: `https://drive.google.com/file/d/${encodedId}/view${rkQuery}`,
  };
}

/**
 * Returns the best safe download URL while respecting Google Drive permissions.
 */
export function getPdfDownloadUrl(pdfUrl: string): string {
  const drive = parseGoogleDrivePdfUrl(pdfUrl);
  if (drive.isGoogleDrive && drive.downloadUrl) {
    return drive.downloadUrl;
  }
  return pdfUrl;
}

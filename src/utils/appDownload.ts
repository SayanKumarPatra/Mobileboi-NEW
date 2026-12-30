import { isInsideMobileBoiApp } from '../hooks/usePWAInstall.ts';
import { auth } from '../lib/firebase.ts';

export const UPTODOWN_APP_URL = 'https://mobileboi.en.uptodown.com/android';
// ভবিষ্যতে Google Play Store-এ অ্যাপ প্রকাশিত হলে শুধুমাত্র নিচের লিংকটি পরিবর্তন করুন।
export const PLAY_STORE_APP_URL = UPTODOWN_APP_URL;
export const UPTODOWN_BADGE_SRC = 'https://stc.utdstc.com/img/mediakit/download-gio-small-b.png';
export const MOBILEBOI_APP_SIZE_LABEL = '7.78 MB';

export type DownloadAuthResult =
  | { ok: true; url: string }
  | { ok: false; reason: 'app_required' | 'auth_required' | 'error' };

/**
 * Requests a short-lived signed download URL from the backend after verifying
 * the active MobileBoi app session and genuine Firebase Auth ID token.
 */
export async function requestAuthorizedDownloadUrl(slug: string): Promise<DownloadAuthResult> {
  if (!isInsideMobileBoiApp()) {
    return { ok: false, reason: 'app_required' };
  }

  if (typeof auth.authStateReady === 'function') {
    await auth.authStateReady().catch(() => undefined);
  }

  const currentUser = auth.currentUser;
  if (!currentUser) {
    return { ok: false, reason: 'auth_required' };
  }

  let idToken: string;
  try {
    idToken = await currentUser.getIdToken();
  } catch {
    return { ok: false, reason: 'auth_required' };
  }

  try {
    const resp = await fetch(`/api/books/${encodeURIComponent(slug)}/download-token`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${idToken}`,
        'X-Requested-With': 'MobileBoi',
        'X-MobileBoi-Client': 'app',
      },
    });

    if (resp.status === 401) {
      return { ok: false, reason: 'auth_required' };
    }
    if (resp.status === 403) {
      const errBody = (await resp.json().catch(() => null)) as { code?: string } | null;
      if (errBody?.code === 'APP_REQUIRED') {
        return { ok: false, reason: 'app_required' };
      }
      return { ok: false, reason: 'error' };
    }
    if (!resp.ok) {
      return { ok: false, reason: 'error' };
    }

    const data = (await resp.json()) as { url?: string };
    if (!data.url || !data.url.startsWith('/api/books/')) {
      return { ok: false, reason: 'error' };
    }
    return { ok: true, url: data.url };
  } catch {
    return { ok: false, reason: 'error' };
  }
}

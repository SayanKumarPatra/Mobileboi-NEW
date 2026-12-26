import { ref, runTransaction } from 'firebase/database';
import { rtdb } from '../lib/firebase.ts';

const VIEWED_BOOKS_SESSION_KEY = 'mb_viewed_books_v1';
const DOWNLOAD_COOLDOWN_SESSION_KEY = 'mb_dl_cooldown_v1';
const DOWNLOAD_COOLDOWN_MS = 15_000;

const viewedInMemory = new Set<string>();
const lastDownloadAtMemory = new Map<string, number>();

function sanitizeKey(raw: string): string {
  return raw.trim().replace(/[.#$[\]/]/g, '-');
}

function readJsonMap<T>(key: string): Record<string, T> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = window.sessionStorage.getItem(key);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, T>) : {};
  } catch {
    return {};
  }
}

function writeJsonMap(key: string, map: Record<string, unknown>): void {
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(key, JSON.stringify(map));
  } catch {
    // ignore storage quota or privacy restrictions
  }
}

async function incrementAtomicCounter(path: string): Promise<boolean> {
  try {
    await runTransaction(ref(rtdb, path), (current) => {
      if (typeof current === 'number' && Number.isFinite(current) && current >= 0) {
        return Math.floor(current) + 1;
      }
      return 1;
    });
    return true;
  } catch {
    return false;
  }
}

/**
 * Records a unique book view per browser session across Book Details and Reader.
 * Guards against React StrictMode double-mounts, back/forward navigation, and rapid refreshes.
 */
export async function recordBookView(slug: string): Promise<void> {
  const safeSlug = sanitizeKey(slug);
  if (!safeSlug) return;
  if (viewedInMemory.has(safeSlug)) return;

  const sessionMap = readJsonMap<true>(VIEWED_BOOKS_SESSION_KEY);
  if (sessionMap[safeSlug]) {
    viewedInMemory.add(safeSlug);
    return;
  }

  viewedInMemory.add(safeSlug);
  sessionMap[safeSlug] = true;
  writeJsonMap(VIEWED_BOOKS_SESSION_KEY, sessionMap);

  const [bookOk, totalOk] = await Promise.all([
    incrementAtomicCounter(`bookStats/${safeSlug}/views`),
    incrementAtomicCounter('siteStats/totalViews'),
  ]);

  if (!bookOk && !totalOk) {
    // Keep in-memory guard for this load so we never spam retries on unpublished rules
  }
}

/**
 * Records a book download with a 15-second per-slug cooldown so accidental double-taps
 * never inflate the download counter.
 */
export async function recordBookDownload(slug: string): Promise<void> {
  const safeSlug = sanitizeKey(slug);
  if (!safeSlug) return;

  const now = Date.now();
  const prevMem = lastDownloadAtMemory.get(safeSlug) ?? 0;
  if (now - prevMem < DOWNLOAD_COOLDOWN_MS) return;

  const sessionMap = readJsonMap<number>(DOWNLOAD_COOLDOWN_SESSION_KEY);
  const prevSession = typeof sessionMap[safeSlug] === 'number' ? sessionMap[safeSlug] : 0;
  if (now - prevSession < DOWNLOAD_COOLDOWN_MS) {
    lastDownloadAtMemory.set(safeSlug, prevSession);
    return;
  }

  lastDownloadAtMemory.set(safeSlug, now);
  sessionMap[safeSlug] = now;
  writeJsonMap(DOWNLOAD_COOLDOWN_SESSION_KEY, sessionMap);

  await Promise.all([
    incrementAtomicCounter(`bookStats/${safeSlug}/downloads`),
    incrementAtomicCounter('siteStats/totalDownloads'),
  ]);
}

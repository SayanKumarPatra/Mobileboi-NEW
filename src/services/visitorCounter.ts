import { onValue, ref, runTransaction } from 'firebase/database';
import { rtdb } from '../lib/firebase.ts';

const VISIT_SESSION_KEY = 'mb_visit_counted_v1';
const TOTAL_VISITS_PATH = 'siteStats/totalVisits';

// Guards against React StrictMode double-mounting in the same browser session
let visitAttemptedThisLoad = false;

export function hasCountedVisitInSession(): boolean {
  if (visitAttemptedThisLoad) return true;
  if (typeof window === 'undefined') return false;
  try {
    return window.sessionStorage.getItem(VISIT_SESSION_KEY) === '1';
  } catch {
    return false;
  }
}

function markVisitCountedInSession(): void {
  visitAttemptedThisLoad = true;
  if (typeof window === 'undefined') return;
  try {
    window.sessionStorage.setItem(VISIT_SESSION_KEY, '1');
  } catch {
    // Ignore restricted sessionStorage errors
  }
}

/**
 * Safely increments the global visit counter by +1 using an atomic Firebase RTDB transaction.
 * Stores no personal information, IP addresses, or user identifiers.
 * Fails silently if rules haven't been published yet or the user is offline.
 */
export async function recordVisitSession(): Promise<void> {
  if (hasCountedVisitInSession()) return;
  markVisitCountedInSession();

  try {
    const counterRef = ref(rtdb, TOTAL_VISITS_PATH);
    await runTransaction(counterRef, (current) => {
      if (typeof current === 'number' && Number.isFinite(current) && current >= 0) {
        return Math.floor(current) + 1;
      }
      return 1;
    });
  } catch (err) {
    // If write failed due to network error or unpublished rules, keep session marker
    // only for this page load so we never spam retries on every route change.
    const msg = err instanceof Error ? err.message : String(err);
    if (!msg.toLowerCase().includes('permission')) {
      try {
        window.sessionStorage.removeItem(VISIT_SESSION_KEY);
      } catch {
        // ignore
      }
    }
  }
}

let cachedTotalVisits: number | null = null;
const visitListeners = new Set<(count: number | null) => void>();
let visitUnsub: (() => void) | null = null;

export function getCachedTotalVisits(): number | null {
  return cachedTotalVisits;
}

/**
 * Subscribes to realtime updates of siteStats/totalVisits via a single shared listener.
 * Calls onValueChange(null) if unavailable or restricted by database rules.
 */
export function subscribeTotalVisits(
  onValueChange: (count: number | null) => void
): () => void {
  if (cachedTotalVisits !== null) {
    onValueChange(cachedTotalVisits);
  }
  visitListeners.add(onValueChange);

  if (!visitUnsub) {
    try {
      const counterRef = ref(rtdb, TOTAL_VISITS_PATH);
      visitUnsub = onValue(
        counterRef,
        (snapshot) => {
          const val = snapshot.val();
          const next =
            typeof val === 'number' && Number.isFinite(val) && val >= 0
              ? Math.floor(val)
              : null;
          cachedTotalVisits = next;
          for (const listener of visitListeners) {
            listener(next);
          }
        },
        () => {
          for (const listener of visitListeners) {
            listener(cachedTotalVisits);
          }
        }
      );
    } catch {
      onValueChange(cachedTotalVisits);
    }
  }

  return () => {
    visitListeners.delete(onValueChange);
  };
}

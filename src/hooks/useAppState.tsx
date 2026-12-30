import { onAuthStateChanged } from 'firebase/auth';
import { CircleAlert, CircleCheck } from 'lucide-react';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { auth } from '../lib/firebase.ts';
import {
  ensureReaderProfile,
  loginReader,
  loginReaderWithGoogle,
  logoutReader,
  markAllDevicesLoggedOut,
  registerReader,
  subscribeReaderLibrary,
  syncReaderLibrary,
  updateReaderProfile,
} from '../services/api.ts';
import type { DownloadRecord, ReaderUser, ReadingProgressItem } from '../types/index.ts';
import { mergeVisitedPages } from '../utils/readingProgress.ts';

const ONBOARDING_KEY = 'mobileboi_onboarding_done';
const GUEST_KEY = 'mobileboi_guest_mode';
const THEME_KEY = 'mobileboi_theme';
const LANGUAGE_KEY = 'mobileboi_language';
const LIBRARY_KEY = 'mobileboi_library_v1';
const SESSION_LOGIN_KEY = 'mobileboi_session_login_v1';

function recordSessionLoginTimestamp(uid: string): void {
  try {
    localStorage.setItem(SESSION_LOGIN_KEY, JSON.stringify({ uid, at: Date.now() }));
  } catch {
    // ignore storage errors
  }
}

function getStoredSessionLoginTimestamp(uid: string): number {
  try {
    const raw = localStorage.getItem(SESSION_LOGIN_KEY);
    if (!raw) return 0;
    const parsed = JSON.parse(raw) as { uid?: unknown; at?: unknown };
    return parsed.uid === uid && typeof parsed.at === 'number' && Number.isFinite(parsed.at)
      ? parsed.at
      : 0;
  } catch {
    return 0;
  }
}

function clearSessionLoginTimestamp(): void {
  try {
    localStorage.removeItem(SESSION_LOGIN_KEY);
  } catch {
    // ignore storage errors
  }
}

export type AppLanguage = 'bn' | 'en';

interface LocalLibraryState {
  savedSlugs: string[];
  readingHistory: ReadingProgressItem[];
  downloads: DownloadRecord[];
}

const EMPTY_LIBRARY: LocalLibraryState = {
  savedSlugs: [],
  readingHistory: [],
  downloads: [],
};

function readLocalLibrary(): LocalLibraryState {
  try {
    const raw = localStorage.getItem(LIBRARY_KEY);
    if (!raw) return EMPTY_LIBRARY;
    const parsed = JSON.parse(raw) as Partial<LocalLibraryState>;
    return {
      savedSlugs: Array.isArray(parsed.savedSlugs) ? parsed.savedSlugs : [],
      readingHistory: Array.isArray(parsed.readingHistory) ? parsed.readingHistory : [],
      downloads: Array.isArray(parsed.downloads) ? parsed.downloads : [],
    };
  } catch {
    return EMPTY_LIBRARY;
  }
}

function mergeReadingHistories(
  local: ReadingProgressItem[],
  remote: ReadingProgressItem[]
): ReadingProgressItem[] {
  const bySlug = new Map<string, ReadingProgressItem>();

  const consider = (item: ReadingProgressItem) => {
    if (!item || !item.slug) return;
    const existing = bySlug.get(item.slug);
    if (!existing) {
      bySlug.set(item.slug, item);
      return;
    }
    const existingTs = new Date(existing.updatedAt || 0).getTime();
    const nextTs = new Date(item.updatedAt || 0).getTime();
    const newer = nextTs >= existingTs ? item : existing;
    const older = nextTs >= existingTs ? existing : item;
    const totalPages = Math.max(1, newer.totalPages || older.totalPages || 1);
    const visitedPages = mergeVisitedPages(older.visitedPages, newer.visitedPages ?? [], totalPages);
    const uniqueVisitedCount = Math.max(
      visitedPages.length,
      older.uniqueVisitedCount ?? 0,
      newer.uniqueVisitedCount ?? 0
    );
    const currentPage = Math.max(1, Math.min(totalPages, newer.currentPage || 1));
    const maxPct = Math.max(
      newer.progressPercent ?? 0,
      older.progressPercent ?? 0,
      Math.round((Math.max(uniqueVisitedCount, currentPage) / totalPages) * 100)
    );
    bySlug.set(item.slug, {
      ...older,
      ...newer,
      totalPages,
      currentPage,
      lastOpenedPage: newer.lastOpenedPage ?? currentPage,
      visitedPages,
      uniqueVisitedCount,
      progressPercent: Math.min(100, Math.max(0, maxPct)),
      activeDurationSeconds: Math.max(
        older.activeDurationSeconds ?? 0,
        newer.activeDurationSeconds ?? 0
      ),
    });
  };

  for (const item of remote) consider(item);
  for (const item of local) consider(item);

  return Array.from(bySlug.values())
    .sort((a, b) => new Date(b.updatedAt || 0).getTime() - new Date(a.updatedAt || 0).getTime())
    .slice(0, 60);
}

function mergeDownloads(local: DownloadRecord[], remote: DownloadRecord[]): DownloadRecord[] {
  const bySlug = new Map<string, DownloadRecord>();
  const consider = (item: DownloadRecord) => {
    if (!item || !item.slug) return;
    const existing = bySlug.get(item.slug);
    if (!existing) {
      bySlug.set(item.slug, item);
      return;
    }
    const existingTs = new Date(existing.downloadedAt || 0).getTime();
    const nextTs = new Date(item.downloadedAt || 0).getTime();
    if (nextTs >= existingTs) {
      bySlug.set(item.slug, item);
    }
  };
  for (const d of remote) consider(d);
  for (const d of local) consider(d);
  return Array.from(bySlug.values())
    .sort((a, b) => new Date(b.downloadedAt || 0).getTime() - new Date(a.downloadedAt || 0).getTime())
    .slice(0, 60);
}

interface AppContextValue {
  // Onboarding & Mode
  hasCompletedOnboarding: boolean;
  isGuest: boolean;
  completeOnboardingAsGuest: () => void;
  markOnboardingDone: () => void;

  // Theme
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  setTheme: (next: 'light' | 'dark') => void;

  // Language
  language: AppLanguage;
  setLanguage: (next: AppLanguage) => void;

  // Reader User Auth
  user: ReaderUser | null;
  authChecked: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  logoutAllDevices: () => Promise<void>;
  updateName: (name: string) => Promise<void>;

  // Personal Library & Downloads (works in both Guest Mode & Registered Account)
  savedSlugs: string[];
  readingHistory: ReadingProgressItem[];
  downloads: DownloadRecord[];
  toggleSaved: (slug: string) => void;
  recordReadingProgress: (item: {
    slug: string;
    title: string;
    author: string;
    coverUrl: string;
    currentPage: number;
    totalPages: number;
    visitedPageToConfirm?: number;
    durationDeltaSeconds?: number;
    flushNow?: boolean;
  }) => void;
  flushLibrarySync: () => void;
  recordDownload: (item: Omit<DownloadRecord, 'downloadedAt'>) => void;
  removeDownloadRecord: (slug: string) => void;

  // Toast
  toastMessage: string;
  showToast: (message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [hasCompletedOnboarding, setHasCompletedOnboarding] = useState<boolean>(() => {
    try {
      return localStorage.getItem(ONBOARDING_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [isGuest, setIsGuest] = useState<boolean>(() => {
    try {
      return localStorage.getItem(GUEST_KEY) === '1';
    } catch {
      return false;
    }
  });

  const [theme, setThemeState] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem(THEME_KEY) === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  const [language, setLanguageState] = useState<AppLanguage>(() => {
    try {
      return localStorage.getItem(LANGUAGE_KEY) === 'en' ? 'en' : 'bn';
    } catch {
      return 'bn';
    }
  });

  const [user, setUser] = useState<ReaderUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [library, setLibrary] = useState<LocalLibraryState>(readLocalLibrary);
  const [toastMessage, setToastMessage] = useState('');
  const syncTimerRef = useRef<number | null>(null);
  const libraryRef = useRef<LocalLibraryState>(library);
  const initialHydrationDoneRef = useRef(false);
  const skipNextRemoteSyncRef = useRef(false);
  const activeUidRef = useRef<string | null>(null);

  useEffect(() => {
    libraryRef.current = library;
  }, [library]);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? '' : current));
    }, 2600);
  }, []);

  const flushLibrarySync = useCallback(() => {
    if (!activeUidRef.current) return;
    if (syncTimerRef.current) {
      window.clearTimeout(syncTimerRef.current);
      syncTimerRef.current = null;
    }
    void syncReaderLibrary(libraryRef.current);
  }, []);

  // Apply dark mode class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {
      // ignore
    }
  }, [theme]);

  // Apply active language on <html lang="...">
  useEffect(() => {
    document.documentElement.lang = language;
    try {
      localStorage.setItem(LANGUAGE_KEY, language);
    } catch {
      // ignore
    }
  }, [language]);

  // Persist local library for Guest Mode & fast debounced RTDB sync for signed-in users
  useEffect(() => {
    try {
      localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));
    } catch {
      // ignore
    }
    if (!user || !initialHydrationDoneRef.current) return;
    if (skipNextRemoteSyncRef.current) {
      skipNextRemoteSyncRef.current = false;
      return;
    }
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      syncTimerRef.current = null;
      void syncReaderLibrary(libraryRef.current);
    }, 450);
    return () => {
      if (syncTimerRef.current) {
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = null;
      }
    };
  }, [library, user]);

  // Flush pending sync cleanly if user closes tab/switches app
  useEffect(() => {
    const onPageHide = () => flushLibrarySync();
    window.addEventListener('pagehide', onPageHide);
    return () => window.removeEventListener('pagehide', onPageHide);
  }, [flushLibrarySync]);

  // Subscribe to Firebase Auth session persistence + live RTDB userLibraries/{uid}
  useEffect(() => {
    let active = true;
    let unsubLibrary: (() => void) | null = null;

    const unsubscribeAuth = onAuthStateChanged(auth, async (fbUser) => {
      if (unsubLibrary) {
        unsubLibrary();
        unsubLibrary = null;
      }
      if (!active) return;

      if (!fbUser) {
        activeUidRef.current = null;
        setUser(null);
        setAuthChecked(true);
        initialHydrationDoneRef.current = true;
        return;
      }

      activeUidRef.current = fbUser.uid;

      try {
        // Attach live RTDB listener immediately (single initial + live read of userLibraries/{uid})
        unsubLibrary = subscribeReaderLibrary(fbUser.uid, (remoteLib) => {
          if (!active) return;

          if (remoteLib.sessionRevokedAt && remoteLib.sessionRevokedAt > 0) {
            const fbSignInMs = fbUser.metadata.lastSignInTime
              ? Date.parse(fbUser.metadata.lastSignInTime) || 0
              : 0;
            const localLoginMs = getStoredSessionLoginTimestamp(fbUser.uid);
            const effectiveSessionMs = Math.max(fbSignInMs, localLoginMs);
            if (
              effectiveSessionMs > 0 &&
              remoteLib.sessionRevokedAt > effectiveSessionMs + 1000
            ) {
              clearSessionLoginTimestamp();
              activeUidRef.current = null;
              setUser(null);
              setIsGuest(true);
              try {
                localStorage.setItem(GUEST_KEY, '1');
              } catch {
                // ignore
              }
              void logoutReader();
              showToast('অন্য ডিভাইস থেকে সব সেশন লগআউট করা হয়েছে');
              return;
            }
          }

          skipNextRemoteSyncRef.current = true;
          setLibrary((prev) => ({
            savedSlugs: Array.from(new Set([...remoteLib.savedSlugs, ...prev.savedSlugs])),
            readingHistory: mergeReadingHistories(prev.readingHistory, remoteLib.readingHistory),
            downloads: mergeDownloads(prev.downloads, remoteLib.downloads),
          }));
        });

        const profile = await ensureReaderProfile();
        if (!active) return;
        if (profile) {
          setUser(profile);
          setIsGuest(false);
          setHasCompletedOnboarding(true);
          try {
            localStorage.setItem(ONBOARDING_KEY, '1');
            localStorage.removeItem(GUEST_KEY);
          } catch {
            // ignore
          }
        }
      } catch {
        // stay offline-safe
      } finally {
        if (active) {
          setAuthChecked(true);
          initialHydrationDoneRef.current = true;
        }
      }
    });

    return () => {
      active = false;
      if (unsubLibrary) unsubLibrary();
      unsubscribeAuth();
    };
  }, []);

  const markOnboardingDone = useCallback(() => {
    setHasCompletedOnboarding(true);
    try {
      localStorage.setItem(ONBOARDING_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  const completeOnboardingAsGuest = useCallback(() => {
    setHasCompletedOnboarding(true);
    setIsGuest(true);
    try {
      localStorage.setItem(ONBOARDING_KEY, '1');
      localStorage.setItem(GUEST_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const logged = await loginReader(email, password);
    if (auth.currentUser?.uid) {
      recordSessionLoginTimestamp(auth.currentUser.uid);
    }
    setUser(logged);
    setIsGuest(false);
    setHasCompletedOnboarding(true);
    try {
      localStorage.setItem(ONBOARDING_KEY, '1');
      localStorage.removeItem(GUEST_KEY);
    } catch {
      // ignore
    }
    showToast(`স্বাগতম, ${logged.name}`);
  }, [showToast]);

  const loginWithGoogle = useCallback(async () => {
    const logged = await loginReaderWithGoogle();
    if (auth.currentUser?.uid) {
      recordSessionLoginTimestamp(auth.currentUser.uid);
    }
    setUser(logged);
    setIsGuest(false);
    setHasCompletedOnboarding(true);
    try {
      localStorage.setItem(ONBOARDING_KEY, '1');
      localStorage.removeItem(GUEST_KEY);
    } catch {
      // ignore
    }
    showToast(`স্বাগতম, ${logged.name}`);
  }, [showToast]);

  const register = useCallback(async (name: string, email: string, password: string) => {
    const created = await registerReader(name, email, password);
    if (auth.currentUser?.uid) {
      recordSessionLoginTimestamp(auth.currentUser.uid);
    }
    setUser(created);
    setIsGuest(false);
    setHasCompletedOnboarding(true);
    try {
      localStorage.setItem(ONBOARDING_KEY, '1');
      localStorage.removeItem(GUEST_KEY);
    } catch {
      // ignore
    }
    showToast('আপনার অ্যাকাউন্ট সফলভাবে তৈরি হয়েছে');
  }, [showToast]);

  const logout = useCallback(async () => {
    flushLibrarySync();
    clearSessionLoginTimestamp();
    await logoutReader();
    activeUidRef.current = null;
    setUser(null);
    setIsGuest(true);
    try {
      localStorage.setItem(GUEST_KEY, '1');
    } catch {
      // ignore
    }
    showToast('সফলভাবে লগআউট হয়েছে');
  }, [flushLibrarySync, showToast]);

  const logoutAllDevices = useCallback(async () => {
    flushLibrarySync();
    const uid = activeUidRef.current || auth.currentUser?.uid;
    if (uid) {
      await markAllDevicesLoggedOut(uid);
    }
    clearSessionLoginTimestamp();
    await logoutReader();
    activeUidRef.current = null;
    setUser(null);
    setIsGuest(true);
    try {
      localStorage.setItem(GUEST_KEY, '1');
    } catch {
      // ignore
    }
    showToast('সব ডিভাইস থেকে লগআউট করা হয়েছে');
  }, [flushLibrarySync, showToast]);

  const updateName = useCallback(async (name: string) => {
    const updated = await updateReaderProfile(name);
    setUser(updated);
    showToast('প্রোফাইল আপডেট করা হয়েছে');
  }, [showToast]);

  const toggleSaved = useCallback((slug: string) => {
    setLibrary((prev) => {
      const exists = prev.savedSlugs.includes(slug);
      showToast(exists ? 'লাইব্রেরি থেকে সরানো হয়েছে' : 'লাইব্রেরিতে সংরক্ষণ করা হয়েছে');
      return {
        ...prev,
        savedSlugs: exists
          ? prev.savedSlugs.filter((s) => s !== slug)
          : [slug, ...prev.savedSlugs],
      };
    });
  }, [showToast]);

  const recordReadingProgress = useCallback(
    (item: {
      slug: string;
      title: string;
      author: string;
      coverUrl: string;
      currentPage: number;
      totalPages: number;
      visitedPageToConfirm?: number;
      durationDeltaSeconds?: number;
      flushNow?: boolean;
    }) => {
      const now = new Date().toISOString();
      setLibrary((prev) => {
        const existing = prev.readingHistory.find((h) => h.slug === item.slug);
        const totalPages = Math.max(1, item.totalPages || existing?.totalPages || 1);
        const currentPage = Math.max(1, Math.min(totalPages, item.currentPage));
        const incomingVisited =
          item.visitedPageToConfirm && item.visitedPageToConfirm >= 1
            ? [item.visitedPageToConfirm]
            : [currentPage];
        const visitedPages = mergeVisitedPages(existing?.visitedPages, incomingVisited, totalPages);
        const uniqueVisitedCount = visitedPages.length;
        const maxSeenPage = Math.max(uniqueVisitedCount, currentPage);
        const progressPercent = Math.min(
          100,
          Math.max(
            existing?.progressPercent ?? 0,
            Math.round((maxSeenPage / totalPages) * 100)
          )
        );
        const delta = Math.max(0, Math.floor(item.durationDeltaSeconds ?? 0));
        const activeDurationSeconds = (existing?.activeDurationSeconds ?? 0) + delta;

        const nextEntry: ReadingProgressItem = {
          slug: item.slug,
          title: item.title,
          author: item.author,
          coverUrl: item.coverUrl,
          currentPage,
          lastOpenedPage: currentPage,
          totalPages,
          visitedPages,
          uniqueVisitedCount,
          progressPercent,
          activeDurationSeconds,
          updatedAt: now,
        };

        const filtered = prev.readingHistory.filter((h) => h.slug !== item.slug);
        const nextState: LocalLibraryState = {
          ...prev,
          readingHistory: [nextEntry, ...filtered].slice(0, 60),
        };
        libraryRef.current = nextState;
        return nextState;
      });

      if (item.flushNow && activeUidRef.current) {
        if (syncTimerRef.current) {
          window.clearTimeout(syncTimerRef.current);
          syncTimerRef.current = null;
        }
        window.setTimeout(() => {
          void syncReaderLibrary(libraryRef.current);
        }, 0);
      }
    },
    []
  );

  const recordDownload = useCallback((item: Omit<DownloadRecord, 'downloadedAt'>) => {
    const now = new Date().toISOString();
    setLibrary((prev) => {
      const filtered = prev.downloads.filter((d) => d.slug !== item.slug);
      return {
        ...prev,
        downloads: [{ ...item, downloadedAt: now }, ...filtered].slice(0, 60),
      };
    });
    showToast(`“${item.title}” ডাউনলোড শুরু হয়েছে`);
  }, [showToast]);

  const removeDownloadRecord = useCallback((slug: string) => {
    setLibrary((prev) => ({
      ...prev,
      downloads: prev.downloads.filter((d) => d.slug !== slug),
    }));
  }, []);

  const setTheme = useCallback((next: 'light' | 'dark') => {
    setThemeState(next);
  }, []);

  const toggleTheme = useCallback(() => {
    setThemeState((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const setLanguage = useCallback((next: AppLanguage) => {
    setLanguageState(next);
  }, []);

  const contextValue = useMemo<AppContextValue>(
    () => ({
      hasCompletedOnboarding,
      isGuest,
      completeOnboardingAsGuest,
      markOnboardingDone,
      theme,
      toggleTheme,
      setTheme,
      language,
      setLanguage,
      user,
      authChecked,
      login,
      loginWithGoogle,
      register,
      logout,
      logoutAllDevices,
      updateName,
      savedSlugs: library.savedSlugs,
      readingHistory: library.readingHistory,
      downloads: library.downloads,
      toggleSaved,
      recordReadingProgress,
      flushLibrarySync,
      recordDownload,
      removeDownloadRecord,
      toastMessage,
      showToast,
    }),
    [
      hasCompletedOnboarding,
      isGuest,
      completeOnboardingAsGuest,
      markOnboardingDone,
      theme,
      toggleTheme,
      setTheme,
      language,
      setLanguage,
      user,
      authChecked,
      login,
      loginWithGoogle,
      register,
      logout,
      logoutAllDevices,
      updateName,
      library.savedSlugs,
      library.readingHistory,
      library.downloads,
      toggleSaved,
      recordReadingProgress,
      flushLibrarySync,
      recordDownload,
      removeDownloadRecord,
      toastMessage,
      showToast,
    ]
  );

  return (
    <AppContext.Provider value={contextValue}>
      {children}
      {toastMessage && (() => {
        const isErrorToast =
          /যায়নি|ব্যর্থ|ত্রুটি|সমস্যা|ভুল|নেই/.test(toastMessage);
        return (
          <div
            role="status"
            aria-live="polite"
            className={`animate-toast-in fixed bottom-[calc(96px+env(safe-area-inset-bottom))] left-1/2 z-[60] flex max-w-[calc(100vw-32px)] items-center gap-2 rounded-[12px] px-4 py-2.5 text-[13.5px] font-medium text-white shadow-[0_8px_24px_rgba(11,25,44,0.24)] md:bottom-6 ${
              isErrorToast ? 'bg-[#DC2626]' : 'bg-[#112440]'
            }`}
          >
            {isErrorToast ? (
              <CircleAlert className="h-[18px] w-[18px] shrink-0 text-white" strokeWidth={2} />
            ) : (
              <CircleCheck className="h-[18px] w-[18px] shrink-0 text-[#F4C542]" strokeWidth={2} />
            )}
            <span className="truncate">{toastMessage}</span>
          </div>
        );
      })()}
    </AppContext.Provider>
  );
}

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}

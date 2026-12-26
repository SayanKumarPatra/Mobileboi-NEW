import { onAuthStateChanged } from 'firebase/auth';
import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import { auth } from '../lib/firebase.ts';
import {
  fetchReaderMe,
  loginReader,
  loginReaderWithGoogle,
  logoutReader,
  registerReader,
  syncReaderLibrary,
  updateReaderProfile,
} from '../services/api.ts';
import type { DownloadRecord, ReaderUser, ReadingProgressItem } from '../types/index.ts';
import { mergeVisitedPages } from '../utils/readingProgress.ts';

const ONBOARDING_KEY = 'mobileboi_onboarding_done';
const GUEST_KEY = 'mobileboi_guest_mode';
const THEME_KEY = 'mobileboi_theme';
const LIBRARY_KEY = 'mobileboi_library_v1';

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

  // Reader User Auth
  user: ReaderUser | null;
  authChecked: boolean;
  login: (email: string, password: string) => Promise<void>;
  loginWithGoogle: () => Promise<void>;
  register: (name: string, email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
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
  }) => void;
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

  const [user, setUser] = useState<ReaderUser | null>(null);
  const [authChecked, setAuthChecked] = useState(false);
  const [library, setLibrary] = useState<LocalLibraryState>(readLocalLibrary);
  const [toastMessage, setToastMessage] = useState('');
  const syncTimerRef = useRef<number | null>(null);
  const initialHydrationDoneRef = useRef(false);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    window.setTimeout(() => {
      setToastMessage((current) => (current === message ? '' : current));
    }, 2600);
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

  // Persist local library for Guest Mode & debounced Firestore sync for signed-in users (Spark-plan friendly)
  useEffect(() => {
    try {
      localStorage.setItem(LIBRARY_KEY, JSON.stringify(library));
    } catch {
      // ignore
    }
    if (!user || !initialHydrationDoneRef.current) return;
    if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    syncTimerRef.current = window.setTimeout(() => {
      void syncReaderLibrary(library);
    }, 1200);
    return () => {
      if (syncTimerRef.current) window.clearTimeout(syncTimerRef.current);
    };
  }, [library, user]);

  // Subscribe to Firebase Auth session persistence
  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (fbUser) => {
      if (!active) return;
      if (!fbUser) {
        setUser(null);
        setAuthChecked(true);
        initialHydrationDoneRef.current = true;
        return;
      }
      try {
        const res = await fetchReaderMe();
        if (!active) return;
        if (res.authenticated && res.user) {
          setUser(res.user);
          setIsGuest(false);
          setHasCompletedOnboarding(true);
          try {
            localStorage.setItem(ONBOARDING_KEY, '1');
            localStorage.removeItem(GUEST_KEY);
          } catch {
            // ignore
          }
          setLibrary((prev) => ({
            savedSlugs: Array.from(new Set([...(res.savedSlugs ?? []), ...prev.savedSlugs])),
            readingHistory:
              (res.readingHistory?.length ?? 0) >= prev.readingHistory.length
                ? (res.readingHistory ?? [])
                : prev.readingHistory,
            downloads:
              (res.downloads?.length ?? 0) >= prev.downloads.length
                ? (res.downloads ?? [])
                : prev.downloads,
          }));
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
      unsubscribe();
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
    await logoutReader();
    setUser(null);
    setIsGuest(true);
    try {
      localStorage.setItem(GUEST_KEY, '1');
    } catch {
      // ignore
    }
    showToast('সফলভাবে লগআউট হয়েছে');
  }, [showToast]);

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
    }) => {
      const now = new Date().toISOString();
      setLibrary((prev) => {
        const existing = prev.readingHistory.find((h) => h.slug === item.slug);
        const totalPages = Math.max(1, item.totalPages || existing?.totalPages || 1);
        const currentPage = Math.max(1, Math.min(totalPages, item.currentPage));
        const incomingVisited =
          item.visitedPageToConfirm && item.visitedPageToConfirm >= 1
            ? [item.visitedPageToConfirm]
            : [];
        const visitedPages = mergeVisitedPages(existing?.visitedPages, incomingVisited, totalPages);
        const uniqueVisitedCount = visitedPages.length;
        const progressPercent =
          uniqueVisitedCount > 0
            ? Math.min(100, Math.max(0, Math.round((uniqueVisitedCount / totalPages) * 100)))
            : Math.min(100, Math.max(0, Math.round((currentPage / totalPages) * 100)));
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
        return {
          ...prev,
          readingHistory: [nextEntry, ...filtered].slice(0, 60),
        };
      });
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

  return (
    <AppContext.Provider
      value={{
        hasCompletedOnboarding,
        isGuest,
        completeOnboardingAsGuest,
        markOnboardingDone,
        theme,
        toggleTheme,
        setTheme,
        user,
        authChecked,
        login,
        loginWithGoogle,
        register,
        logout,
        updateName,
        savedSlugs: library.savedSlugs,
        readingHistory: library.readingHistory,
        downloads: library.downloads,
        toggleSaved,
        recordReadingProgress,
        recordDownload,
        removeDownloadRecord,
        toastMessage,
        showToast,
      }}
    >
      {children}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-[calc(78px+env(safe-area-inset-bottom))] left-1/2 z-[60] -translate-x-1/2 rounded-full bg-[#0B192C] px-5 py-2.5 text-sm font-medium text-white shadow-lg md:bottom-6"
        >
          {toastMessage}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useAppState(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}

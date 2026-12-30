import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const TWA_REFERRER_PREFIX = 'android-app://com.app.mobileboi';
const TWA_SESSION_KEY = 'mb_twa_session_active_v1';

// Module-level singleton state so navigating across pages never drops beforeinstallprompt
let cachedPrompt: BeforeInstallPromptEvent | null = null;
let cachedInstalled = false;
let listenersAttached = false;
const subscribers = new Set<() => void>();

function detectTwaReferrer(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    if (document.referrer && document.referrer.startsWith(TWA_REFERRER_PREFIX)) {
      window.sessionStorage.setItem(TWA_SESSION_KEY, '1');
      return true;
    }
    return window.sessionStorage.getItem(TWA_SESSION_KEY) === '1';
  } catch {
    return Boolean(document.referrer && document.referrer.startsWith(TWA_REFERRER_PREFIX));
  }
}

export function isInsideMobileBoiApp(): boolean {
  if (typeof window === 'undefined') return false;
  const isStandalone =
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return isStandalone || detectTwaReferrer();
}

function detectPlatform(): { isIOS: boolean; isAndroid: boolean } {
  if (typeof window === 'undefined') return { isIOS: false, isAndroid: false };
  const ua = window.navigator.userAgent.toLowerCase();
  const isIOS =
    /iphone|ipad|ipod/.test(ua) ||
    (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
  const isAndroid = /android/.test(ua);
  return { isIOS, isAndroid };
}

function notifySubscribers() {
  for (const fn of subscribers) {
    fn();
  }
}

function ensureGlobalListeners() {
  if (typeof window === 'undefined' || listenersAttached) return;
  listenersAttached = true;
  cachedInstalled = isInsideMobileBoiApp();

  const mediaQuery = window.matchMedia('(display-mode: standalone)');
  mediaQuery.addEventListener?.('change', () => {
    cachedInstalled = isInsideMobileBoiApp();
    notifySubscribers();
  });

  window.addEventListener('beforeinstallprompt', (e: Event) => {
    e.preventDefault();
    cachedPrompt = e as BeforeInstallPromptEvent;
    notifySubscribers();
  });

  window.addEventListener('appinstalled', () => {
    cachedInstalled = true;
    cachedPrompt = null;
    notifySubscribers();
  });
}

// Attach immediately at module load so an early beforeinstallprompt event is never missed
if (typeof window !== 'undefined') {
  ensureGlobalListeners();
}

export function usePWAInstall() {
  const [, setVersion] = useState(0);
  const { isIOS, isAndroid } = detectPlatform();

  useEffect(() => {
    ensureGlobalListeners();
    const forceUpdate = () => setVersion((v) => v + 1);
    subscribers.add(forceUpdate);
    const currentAppState = isInsideMobileBoiApp();
    if (currentAppState !== cachedInstalled) {
      cachedInstalled = currentAppState;
      forceUpdate();
    }
    return () => {
      subscribers.delete(forceUpdate);
    };
  }, []);

  const install = async (): Promise<boolean> => {
    if (!cachedPrompt) return false;
    try {
      await cachedPrompt.prompt();
      const { outcome } = await cachedPrompt.userChoice;
      if (outcome === 'accepted') {
        cachedInstalled = true;
        cachedPrompt = null;
        notifySubscribers();
        return true;
      }
      return false;
    } catch {
      return false;
    }
  };

  return {
    isInstallable: Boolean(cachedPrompt),
    isInstalled: cachedInstalled,
    isInsideApp: cachedInstalled,
    isIOS,
    isAndroid,
    install,
  };
}

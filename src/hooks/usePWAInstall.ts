import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

const TWA_REFERRER_PREFIXES = [
  'android-app://com.app.mobileboi',
  'android-app://com.mobileboi',
];
const APP_SESSION_KEY = 'mb_twa_session_active_v1';

// Regular browsers and social media in-app browsers that must NEVER count as the MobileBoi app
const EXCLUDED_BROWSER_UA_RE =
  /FBAN|FBAV|FB_IAB|FB_FW|FBIOS|Instagram|WhatsApp|Telegram|Twitter|Line\/|TikTok|BytedanceWebview|musical_ly|Snapchat|LinkedIn|Pinterest|MicroMessenger|WeChat|GSA\/|SamsungBrowser|DuckDuckGo|YaBrowser|UCBrowser|MiuiBrowser|OPR\/|Opera|EdgA\/|CriOS|FxiOS|Firefox/i;

// Module-level singleton state so navigating across pages never drops beforeinstallprompt
let cachedPrompt: BeforeInstallPromptEvent | null = null;
let cachedInstalled = false;
let listenersAttached = false;
const subscribers = new Set<() => void>();

function matchesAppDisplayMode(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    window.matchMedia('(display-mode: fullscreen)').matches ||
    window.matchMedia('(display-mode: minimal-ui)').matches ||
    window.matchMedia('(display-mode: window-controls-overlay)').matches
  );
}

function hasAndroidAppReferrer(referrer: string): boolean {
  if (!referrer) return false;
  const lower = referrer.toLowerCase();
  return TWA_REFERRER_PREFIXES.some((prefix) => lower.startsWith(prefix));
}

function detectTwaReferrer(): boolean {
  if (typeof window === 'undefined' || typeof document === 'undefined') return false;
  try {
    if (hasAndroidAppReferrer(document.referrer || '')) {
      window.sessionStorage.setItem(APP_SESSION_KEY, '1');
      return true;
    }
    return window.sessionStorage.getItem(APP_SESSION_KEY) === '1';
  } catch {
    return hasAndroidAppReferrer(document.referrer || '');
  }
}

function detectAndroidWebViewApp(): boolean {
  if (typeof window === 'undefined' || typeof window.navigator === 'undefined') return false;
  const ua = window.navigator.userAgent || '';
  if (!/android/i.test(ua)) return false;

  // Custom wrapper UA explicitly identifying MobileBoi
  if (/\bmobileboi\b/i.test(ua)) {
    return true;
  }

  // Never treat social media in-app browsers or third-party mobile browsers as the MobileBoi app
  if (EXCLUDED_BROWSER_UA_RE.test(ua)) {
    return false;
  }

  // Standard Android System WebView indicators (used by Uptodown/Android APK wrappers)
  return /(?:^|[;\s(])wv(?:[;\s)]|$)/i.test(ua) || /Version\/\d+\.\d+.*Chrome\/\d+/i.test(ua);
}

export function isInsideMobileBoiApp(): boolean {
  if (typeof window === 'undefined') return false;
  const isIOSStandalone =
    (window.navigator as unknown as { standalone?: boolean }).standalone === true;
  return (
    matchesAppDisplayMode() ||
    isIOSStandalone ||
    detectTwaReferrer() ||
    detectAndroidWebViewApp()
  );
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

  const onDisplayModeChange = () => {
    cachedInstalled = isInsideMobileBoiApp();
    notifySubscribers();
  };

  if (typeof window.matchMedia === 'function') {
    for (const mode of ['standalone', 'fullscreen', 'minimal-ui']) {
      window.matchMedia(`(display-mode: ${mode})`).addEventListener?.('change', onDisplayModeChange);
    }
  }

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

// Attach immediately at module load so an early TWA referrer or beforeinstallprompt event is never missed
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

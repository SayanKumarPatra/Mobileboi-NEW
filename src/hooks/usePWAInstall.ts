import { useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>;
}

// Module-level singleton state so navigating across pages never drops beforeinstallprompt
let cachedPrompt: BeforeInstallPromptEvent | null = null;
let cachedInstalled = false;
let listenersAttached = false;
const subscribers = new Set<() => void>();

function detectStandalone(): boolean {
  if (typeof window === 'undefined') return false;
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (window.navigator as unknown as { standalone?: boolean }).standalone === true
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
  cachedInstalled = detectStandalone();

  const mediaQuery = window.matchMedia('(display-mode: standalone)');
  mediaQuery.addEventListener?.('change', () => {
    cachedInstalled = detectStandalone();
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
    // Sync standalone state on mount
    const currentStandalone = detectStandalone();
    if (currentStandalone !== cachedInstalled) {
      cachedInstalled = currentStandalone;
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
      // Browser consumes the event after one prompt; clear only when dismissed if re-fired later
      return false;
    } catch {
      return false;
    }
  };

  return {
    isInstallable: Boolean(cachedPrompt),
    isInstalled: cachedInstalled,
    isIOS,
    isAndroid,
    install,
  };
}

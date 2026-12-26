import React, { createContext, useContext, useEffect, useState } from 'react';
import { fetchSiteSettings, subscribeSiteSettings } from '../services/api.ts';
import type { SiteSettings } from '../types/index.ts';

const FALLBACK_SETTINGS: SiteSettings = {
  siteName: 'MOBILE BOI',
  siteLogoUrl: '',
  contactEmail: '',
  facebookUrl: 'https://facebook.com/mobileboi',
  youtubeUrl: 'https://youtube.com/@mobileboi',
  twitterUrl: 'https://x.com/mobileboi',
  footerTagline: 'বিনামূল্যে বাংলা ই-বুক পড়া ও PDF ডাউনলোডের ডিজিটাল পাঠাগার।',
};

interface SiteSettingsContextValue {
  settings: SiteSettings;
  refreshSettings: () => Promise<void>;
  setSettings: (next: SiteSettings) => void;
}

const SiteSettingsContext = createContext<SiteSettingsContextValue>({
  settings: FALLBACK_SETTINGS,
  refreshSettings: async () => {},
  setSettings: () => {},
});

export function SiteSettingsProvider({ children }: { children: React.ReactNode }) {
  const [settings, setSettings] = useState<SiteSettings>(FALLBACK_SETTINGS);

  const refreshSettings = async () => {
    try {
      const data = await fetchSiteSettings();
      setSettings(data);
    } catch {
      // Keep calm fallback settings when offline or loading
    }
  };

  useEffect(() => {
    const unsubscribe = subscribeSiteSettings((next) => {
      setSettings(next);
    });
    return unsubscribe;
  }, []);

  return (
    <SiteSettingsContext.Provider value={{ settings, refreshSettings, setSettings }}>
      {children}
    </SiteSettingsContext.Provider>
  );
}

export function useSiteSettings(): SiteSettingsContextValue {
  return useContext(SiteSettingsContext);
}

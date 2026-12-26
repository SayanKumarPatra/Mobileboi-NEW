import fs from 'node:fs';
import path from 'node:path';
import type {
  AdSlotConfig,
  AppNotification,
  BannerItem,
  BookChapter,
  HomepageSectionConfig,
  SiteSettings,
} from '../src/types/index.ts';

export interface DbBookRow {
  id: number;
  slug: string;
  title: string;
  author: string;
  author_bio?: string;
  description: string;
  cover_key: string;
  pdf_key: string;
  page_count: number | null;
  copyright_note?: string;
  chapters?: BookChapter[];
  views_count?: number;
  downloads_count?: number;
  published: 0 | 1;
  is_featured: 0 | 1;
  is_popular?: 0 | 1;
  created_at: string;
  updated_at: string;
}

export interface DbAdminRow {
  id: number;
  email: string;
  password_hash: string;
  created_at: string;
}

export interface DbUserRow {
  id: number;
  name: string;
  email: string;
  password_hash: string;
  role: 'reader' | 'admin';
  status: 'active' | 'blocked';
  saved_slugs: string[];
  bookmarked_slugs: string[];
  reading_history: Array<{
    slug: string;
    title: string;
    author: string;
    coverUrl: string;
    currentPage: number;
    totalPages: number;
    updatedAt: string;
  }>;
  downloads: Array<{
    slug: string;
    title: string;
    author: string;
    coverUrl: string;
    fileSizeBytes?: number;
    status: 'completed' | 'failed';
    downloadedAt: string;
  }>;
  created_at: string;
  last_active_at: string;
}

export interface DbSettingRow {
  id: number;
  setting_key: string;
  setting_value: string;
  updated_at: string;
}

export interface DatabaseSchema {
  books: DbBookRow[];
  admins: DbAdminRow[];
  users: DbUserRow[];
  banners: BannerItem[];
  notifications: AppNotification[];
  homepage_sections: HomepageSectionConfig[];
  ads_config: AdSlotConfig;
  site_settings: DbSettingRow[];
  counters: {
    books: number;
    admins: number;
    users: number;
    banners: number;
    notifications: number;
    site_settings: number;
  };
}

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const STORAGE_ROOT = path.join(DATA_DIR, 'storage');
export const COVERS_DIR = path.join(STORAGE_ROOT, 'covers');
export const BOOKS_DIR = path.join(STORAGE_ROOT, 'books');
export const LOGOS_DIR = path.join(STORAGE_ROOT, 'logos');
export const BANNERS_DIR = path.join(STORAGE_ROOT, 'banners');
export const DB_FILE = path.join(DATA_DIR, 'mobileboi.json');

export function ensureStorageDirectories(): void {
  for (const dir of [DATA_DIR, STORAGE_ROOT, COVERS_DIR, BOOKS_DIR, LOGOS_DIR, BANNERS_DIR]) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }
  }
}

export function resolveStoragePath(key: string): string | null {
  if (!key || typeof key !== 'string' || key.includes('\0')) {
    return null;
  }
  const normalizedKey = key.replace(/\\/g, '/').replace(/^\/+/, '');
  const resolved = path.resolve(STORAGE_ROOT, normalizedKey);
  if (!resolved.startsWith(STORAGE_ROOT + path.sep)) {
    return null;
  }
  return resolved;
}

const DEFAULT_SETTINGS: Record<string, string> = {
  siteName: 'MOBILE BOI',
  siteLogoKey: '',
  contactEmail: 'contact@mobileboi.org',
  facebookUrl: 'https://facebook.com/mobileboi',
  youtubeUrl: 'https://youtube.com/@mobileboi',
  twitterUrl: 'https://x.com/mobileboi',
  footerTagline: 'জ্ঞানের জগৎ, এখন আপনার হাতে — বিনামূল্যে বাংলা ই-বুক পড়া ও PDF ডাউনলোডের ডিজিটাল পাঠাগার।',
  primaryColor: '#102447',
  seoDescription: 'সম্পূর্ণ বিনামূল্যে আপনার পছন্দের বাংলা বই পড়ুন, ডাউনলোড করুন এবং নিজের ডিজিটাল লাইব্রেরি গড়ে তুলুন।',
  privacyPolicy: 'MOBILE BOI ব্যবহারকারীর গোপনীয়তাকে সর্বোচ্চ সম্মান করে। গেস্ট মোডের পড়ার ইতিহাস আপনার ব্রাউজারেই সংরক্ষিত থাকে। নিবন্ধিত অ্যাকাউন্টের পাসওয়ার্ড এনক্রিপ্টেড হ্যাশ হিসেবে সংরক্ষণ করা হয়।',
  termsText: 'MOBILE BOI শুধুমাত্র পাবলিক ডোমেইন অথবা অনুমোদিত ডিজিটাল বই সরবরাহ করে। কোনো বই সম্পর্কে কপিরাইট সংক্রান্ত আপত্তি থাকলে আমাদের অফিশিয়াল ইমেইলে জানান, আমরা দ্রুত ব্যবস্থা গ্রহণ করব।',
  maintenanceMode: 'false',
};

const DEFAULT_SECTIONS: HomepageSectionConfig[] = [
  { id: 'banners', label: 'স্লাইডিং ব্যানার', visible: true, orderIndex: 0 },
  { id: 'continueReading', label: 'পড়া চালিয়ে যান', visible: true, orderIndex: 1 },
  { id: 'popular', label: 'জনপ্রিয় বই', visible: true, orderIndex: 2 },
  { id: 'newBooks', label: 'নতুন সংযোজন', visible: true, orderIndex: 3 },
  { id: 'featured', label: 'নির্বাচিত বই', visible: true, orderIndex: 4 },
  { id: 'adSlot', label: 'বিজ্ঞাপন স্লট', visible: false, orderIndex: 5 },
];

const DEFAULT_ADS: AdSlotConfig = {
  enabled: false,
  homeBelowBanner: false,
  homeMidFeed: false,
  exploreFeed: false,
  bookDetailsBottom: false,
  items: [],
  providerName: '',
  adLabel: 'বিজ্ঞাপন',
  adTitle: '',
  adDescription: '',
  adTargetUrl: '',
};

const DEFAULT_BANNERS: BannerItem[] = [
  {
    id: 1,
    title: 'বাংলা সাহিত্যের অমূল্য সংগ্রহ',
    subtitle: 'সম্পূর্ণ বিনামূল্যে পড়ুন ও মূল PDF ডাউনলোড করুন।',
    ctaLabel: 'বই দেখুন',
    ctaUrl: '/explore',
    imageUrl: '/api/books/gitanjali/cover',
    active: true,
    orderIndex: 0,
  },
  {
    id: 2,
    title: 'ক্লাসিক উপন্যাসের নতুন অভিজ্ঞতা',
    subtitle: '৩ডি ফ্লিপবুক রিডারে স্বাচ্ছন্দ্যে পাতা উল্টে পড়ুন।',
    ctaLabel: 'পড়া শুরু করুন',
    ctaUrl: '/book/pather-panchali',
    imageUrl: '/api/books/pather-panchali/cover',
    active: true,
    orderIndex: 1,
  },
  {
    id: 3,
    title: 'নিজের ডিজিটাল পাঠাগার গড়ুন',
    subtitle: 'পছন্দের বই সংরক্ষণ করুন এবং যেখানে থেমেছিলেন সেখান থেকে পড়ুন।',
    ctaLabel: 'লাইব্রেরি দেখুন',
    ctaUrl: '/library',
    imageUrl: '/api/books/aranyak/cover',
    active: true,
    orderIndex: 2,
  },
];

const DEFAULT_NOTIFICATIONS: AppNotification[] = [
  {
    id: 1,
    title: 'MOBILE BOI-তে স্বাগতম',
    message: 'এখন গেস্ট মোডেও সংরক্ষিত বই ও পড়ার অগ্রগতি স্বয়ংক্রিয়ভাবে সংরক্ষণ করতে পারবেন।',
    createdAt: '2026-12-20T09:00:00.000Z',
    active: true,
  },
];

function createEmptyDb(): DatabaseSchema {
  const now = new Date().toISOString();
  const settingsEntries = Object.entries(DEFAULT_SETTINGS);
  return {
    books: [],
    admins: [],
    users: [],
    banners: [...DEFAULT_BANNERS],
    notifications: [...DEFAULT_NOTIFICATIONS],
    homepage_sections: DEFAULT_SECTIONS.map((s) => ({ ...s })),
    ads_config: { ...DEFAULT_ADS },
    site_settings: settingsEntries.map(([setting_key, setting_value], index) => ({
      id: index + 1,
      setting_key,
      setting_value,
      updated_at: now,
    })),
    counters: {
      books: 0,
      admins: 0,
      users: 0,
      banners: DEFAULT_BANNERS.length,
      notifications: DEFAULT_NOTIFICATIONS.length,
      site_settings: settingsEntries.length,
    },
  };
}

let cachedDb: DatabaseSchema | null = null;

export function loadDb(): DatabaseSchema {
  ensureStorageDirectories();
  if (cachedDb) {
    return cachedDb;
  }
  if (!fs.existsSync(DB_FILE)) {
    cachedDb = createEmptyDb();
    saveDb(cachedDb);
    return cachedDb;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as Partial<DatabaseSchema>;
    const fallback = createEmptyDb();

    // Non-destructive migration: preserve ALL existing books, admins, and settings
    let needsSave = false;
    const users = Array.isArray(parsed.users) ? parsed.users : (needsSave = true, []);
    const banners = Array.isArray(parsed.banners) ? parsed.banners : (needsSave = true, [...DEFAULT_BANNERS]);
    const notifications = Array.isArray(parsed.notifications)
      ? parsed.notifications
      : (needsSave = true, [...DEFAULT_NOTIFICATIONS]);
    const homepage_sections =
      Array.isArray(parsed.homepage_sections) && parsed.homepage_sections.length > 0
        ? parsed.homepage_sections
        : (needsSave = true, DEFAULT_SECTIONS.map((s) => ({ ...s })));
    const ads_config: AdSlotConfig = parsed.ads_config
      ? {
          ...DEFAULT_ADS,
          ...parsed.ads_config,
          items: Array.isArray(parsed.ads_config.items) ? parsed.ads_config.items : [],
        }
      : (needsSave = true, { ...DEFAULT_ADS, items: [] });

    const books = Array.isArray(parsed.books) ? parsed.books : fallback.books;
    // Update legacy MobileBoi siteName only if unchanged from old default? Preserve user edits!
    cachedDb = {
      books,
      admins: Array.isArray(parsed.admins) ? parsed.admins : fallback.admins,
      users,
      banners,
      notifications,
      homepage_sections,
      ads_config,
      site_settings: Array.isArray(parsed.site_settings)
        ? parsed.site_settings
        : fallback.site_settings,
      counters: {
        books: parsed.counters?.books ?? books.length,
        admins: parsed.counters?.admins ?? (parsed.admins?.length ?? 0),
        users: parsed.counters?.users ?? users.length,
        banners: parsed.counters?.banners ?? banners.length,
        notifications: parsed.counters?.notifications ?? notifications.length,
        site_settings:
          parsed.counters?.site_settings ??
          (parsed.site_settings?.length ?? fallback.site_settings.length),
      },
    };
    if (needsSave) {
      saveDb(cachedDb);
    }
    return cachedDb;
  } catch {
    cachedDb = createEmptyDb();
    saveDb(cachedDb);
    return cachedDb;
  }
}

export function saveDb(db: DatabaseSchema): void {
  ensureStorageDirectories();
  const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(db, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
  cachedDb = db;
}

export function getSettingsMap(db: DatabaseSchema): Record<string, string> {
  const map: Record<string, string> = { ...DEFAULT_SETTINGS };
  for (const row of db.site_settings) {
    map[row.setting_key] = row.setting_value;
  }
  return map;
}

export function toSiteSettings(db: DatabaseSchema): SiteSettings {
  const map = getSettingsMap(db);
  return {
    siteName: map.siteName || 'MOBILE BOI',
    siteLogoUrl: map.siteLogoKey ? '/api/site-logo' : '',
    contactEmail: map.contactEmail || 'contact@mobileboi.org',
    facebookUrl: map.facebookUrl || '',
    youtubeUrl: map.youtubeUrl || '',
    twitterUrl: map.twitterUrl || '',
    footerTagline: map.footerTagline || DEFAULT_SETTINGS.footerTagline,
    primaryColor: map.primaryColor || '#102447',
    seoDescription: map.seoDescription || DEFAULT_SETTINGS.seoDescription,
    privacyPolicy: map.privacyPolicy || DEFAULT_SETTINGS.privacyPolicy,
    termsText: map.termsText || DEFAULT_SETTINGS.termsText,
    maintenanceMode: map.maintenanceMode === 'true',
  };
}

export function upsertSetting(db: DatabaseSchema, key: string, value: string): void {
  const now = new Date().toISOString();
  const existing = db.site_settings.find((item) => item.setting_key === key);
  if (existing) {
    existing.setting_value = value;
    existing.updated_at = now;
  } else {
    db.counters.site_settings += 1;
    db.site_settings.push({
      id: db.counters.site_settings,
      setting_key: key,
      setting_value: value,
      updated_at: now,
    });
  }
}

export function slugifyTitle(title: string, existingSlugs: Set<string>): string {
  const cleaned = title
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');

  let base = cleaned;
  if (!base) {
    let index = 1;
    while (existingSlugs.has(`book-${String(index).padStart(3, '0')}`)) {
      index += 1;
    }
    base = `book-${String(index).padStart(3, '0')}`;
  }

  let candidate = base;
  let suffix = 2;
  while (existingSlugs.has(candidate)) {
    candidate = `${base}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}

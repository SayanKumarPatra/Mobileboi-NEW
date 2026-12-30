import {
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  equalTo,
  get,
  onValue,
  orderByChild,
  query,
  ref,
  remove,
  serverTimestamp,
  set,
  update,
} from 'firebase/database';
import {
  auth,
  formatFirebaseAuthError,
  googleProvider,
  handleDatabaseError,
  OperationType,
  rtdb,
  sanitizeLinkUrl,
} from '../lib/firebase.ts';
import { isSafeHttpUrl } from '../utils/format.ts';
import { BUNDLED_APP_RELEASES } from '../data/releaseHistory.ts';
import {
  isRtdbPdfPointer,
  isValidImageSource,
  isValidOptionalLinkUrl,
  isValidPdfSource,
  RTDB_PDF_POINTER_PREFIX,
} from '../utils/mediaUpload.ts';
import { bookMatchesAuthor } from '../utils/authors.ts';
import {
  bookBelongsToCategory,
  deduplicateCategoryIds,
  generateUniqueCategoryId,
  makeCategorySlug,
  normalizeCategoryName,
  resolveCategoryByIdOrSlug,
  STARTER_CATEGORY_TEMPLATES,
} from '../utils/categories.ts';
import { getHonestProgressPercent, getPagesReadCount } from '../utils/readingProgress.ts';
import { recordBookDownload } from './analytics.ts';
import type {
  AdSlotConfig,
  AdminAuthStatus,
  AdminBooksResponse,
  AdminStats,
  AdminUser,
  AdvertisementItem,
  AppNotification,
  AppReleaseRecord,
  BannerItem,
  Book,
  BookChapter,
  BooksListResponse,
  Category,
  DownloadRecord,
  HomeDataResponse,
  HomepageSectionConfig,
  LocalizedReleaseNote,
  ReaderUser,
  ReadingProgressItem,
  ReleaseNotesCategories,
  SiteSettings,
  SortOrder,
  UserReadingProgressSummary,
} from '../types/index.ts';

// ---------------- Defaults ----------------

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'MOBILE BOI',
  siteLogoUrl: '',
  contactEmail: '',
  facebookUrl: 'https://facebook.com/mobileboi',
  youtubeUrl: 'https://youtube.com/@mobileboi',
  twitterUrl: 'https://x.com/mobileboi',
  footerTagline: 'বিনামূল্যে বাংলা ই-বুক পড়া ও PDF ডাউনলোডের ডিজিটাল পাঠাগার।',
  primaryColor: '#102447',
  seoDescription: 'সম্পূর্ণ বিনামূল্যে আপনার পছন্দের বাংলা বই পড়ুন ও PDF ডাউনলোড করুন।',
  privacyPolicy: '',
  termsText: '',
  maintenanceMode: false,
};

export const DEFAULT_HOMEPAGE_SECTIONS: HomepageSectionConfig[] = [
  { id: 'banners', label: 'হিরো ব্যানার', visible: true, orderIndex: 0 },
  { id: 'continueReading', label: 'পড়া চালিয়ে যান', visible: true, orderIndex: 1 },
  { id: 'popular', label: 'জনপ্রিয় বই', visible: true, orderIndex: 2 },
  { id: 'newBooks', label: 'নতুন বই', visible: true, orderIndex: 3 },
  { id: 'featured', label: 'নির্বাচিত বই', visible: true, orderIndex: 4 },
  { id: 'adSlot', label: 'বিজ্ঞাপন স্লট', visible: false, orderIndex: 5 },
];

export const DEFAULT_ADS_CONFIG: AdSlotConfig = {
  enabled: false,
  homeBelowBanner: false,
  homeMidFeed: false,
  exploreFeed: false,
  bookDetailsBottom: false,
  items: [],
};

function normalizeAdvertisementItems(raw: unknown): AdvertisementItem[] {
  const list = toArray<Record<string, unknown>>(raw);
  const nowIso = new Date().toISOString();
  return list
    .filter((entry) => entry && typeof entry === 'object')
    .map((entry, idx) => {
      const id =
        typeof entry.id === 'string' && entry.id.trim()
          ? entry.id.trim()
          : `ad-${Date.now()}-${idx}`;
      const imageUrl = typeof entry.imageUrl === 'string' ? entry.imageUrl.trim() : '';
      const destinationUrl =
        typeof entry.destinationUrl === 'string' ? entry.destinationUrl.trim() : '';
      return {
        id,
        imageUrl,
        destinationUrl,
        active: entry.active !== false,
        orderIndex:
          typeof entry.orderIndex === 'number' && Number.isFinite(entry.orderIndex)
            ? Math.max(0, Math.floor(entry.orderIndex))
            : idx,
        createdAt: typeof entry.createdAt === 'string' ? entry.createdAt : toIsoString(entry.createdAt || nowIso),
        updatedAt: typeof entry.updatedAt === 'string' ? entry.updatedAt : toIsoString(entry.updatedAt || nowIso),
      };
    })
    .filter((item) => Boolean(item.imageUrl))
    .sort((a, b) => a.orderIndex - b.orderIndex);
}

function normalizeAdsConfig(raw: unknown): AdSlotConfig {
  if (!raw || typeof raw !== 'object') return DEFAULT_ADS_CONFIG;
  const data = raw as Partial<AdSlotConfig>;
  return {
    enabled: data.enabled === true,
    homeBelowBanner: data.homeBelowBanner === true,
    homeMidFeed: data.homeMidFeed === true,
    exploreFeed: data.exploreFeed === true,
    bookDetailsBottom: data.bookDetailsBottom === true,
    items: normalizeAdvertisementItems(data.items),
  };
}

// ---------------- Helpers ----------------

function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'number' && Number.isFinite(val)) {
    return new Date(val).toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

function makeSlug(raw: string): string {
  const ascii = raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  return ascii || `book-${Date.now()}`;
}

function sanitizeKey(raw: string): string {
  return raw.replace(/[.#$[\]/]/g, '-');
}

function numericIdFromUid(uid: string): number {
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash * 31 + uid.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) || 1;
}

function toArray<T>(val: unknown): T[] {
  if (!val) return [];
  if (Array.isArray(val)) return val.filter((item): item is T => item != null);
  if (typeof val === 'object') {
    return Object.values(val as Record<string, T>).filter((item): item is T => item != null);
  }
  return [];
}

function toEntries(val: unknown): Array<[string, Record<string, unknown>]> {
  if (!val || typeof val !== 'object') return [];
  return Object.entries(val as Record<string, unknown>).filter(
    (entry): entry is [string, Record<string, unknown>] =>
      !!entry[1] && typeof entry[1] === 'object'
  );
}

function normalizeBook(key: string, data: Record<string, unknown>): Book {
  const chaptersRaw = toArray<unknown>(data.chapters);
  const chapters: BookChapter[] = chaptersRaw
    .filter(
      (c): c is Record<string, unknown> =>
        !!c && typeof c === 'object' && typeof (c as Record<string, unknown>).title === 'string'
    )
    .map((c) => ({
      title: String(c.title).trim().slice(0, 120),
      page: Math.max(1, Number(c.page) || 1),
    }));

  const slug = typeof data.slug === 'string' && data.slug.trim() ? data.slug.trim() : key;
  const coverUrl = typeof data.coverUrl === 'string' ? data.coverUrl : '';
  const pdfUrl = typeof data.pdfUrl === 'string' ? data.pdfUrl : '';

  return {
    id: typeof data.id === 'number' && Number.isFinite(data.id) ? data.id : numericIdFromUid(key),
    slug,
    title: typeof data.title === 'string' ? data.title : 'শিরোনামহীন বই',
    author: typeof data.author === 'string' ? data.author : 'অজ্ঞাত লেখক',
    ...(typeof data.authorId === 'string' && data.authorId.trim()
      ? { authorId: data.authorId.trim() }
      : {}),
    ...(() => {
      const candidate =
        (typeof data.authorImage === 'string' && data.authorImage.trim()) ||
        (typeof data.authorPhoto === 'string' && data.authorPhoto.trim()) ||
        (typeof data.authorAvatar === 'string' && data.authorAvatar.trim()) ||
        '';
      return candidate ? { authorImage: candidate } : {};
    })(),
    authorBio: typeof data.authorBio === 'string' ? data.authorBio : '',
    ...(Array.isArray(data.authorAliases)
      ? {
          authorAliases: data.authorAliases.filter(
            (a): a is string => typeof a === 'string' && Boolean(a.trim())
          ),
        }
      : {}),
    description: typeof data.description === 'string' ? data.description : '',
    ...(typeof data.category === 'string' && data.category.trim()
      ? { category: data.category.trim() }
      : {}),
    ...(() => {
      const rawIds = Array.isArray(data.categoryIds)
        ? data.categoryIds
        : data.categoryIds && typeof data.categoryIds === 'object'
          ? Object.values(data.categoryIds as Record<string, unknown>)
          : [];
      const ids = deduplicateCategoryIds(rawIds);
      return ids.length > 0 ? { categoryIds: ids } : {};
    })(),
    coverKey: typeof data.coverKey === 'string' ? data.coverKey : coverUrl,
    coverUrl,
    pdfKey: typeof data.pdfKey === 'string' ? data.pdfKey : pdfUrl,
    pdfUrl,
    pageCount: typeof data.pageCount === 'number' && data.pageCount > 0 ? data.pageCount : null,
    fileSizeBytes: typeof data.fileSizeBytes === 'number' ? data.fileSizeBytes : undefined,
    fileFormat: typeof data.fileFormat === 'string' ? data.fileFormat : 'PDF',
    copyrightNote: typeof data.copyrightNote === 'string' ? data.copyrightNote : '',
    chapters,
    viewsCount: typeof data.viewsCount === 'number' ? data.viewsCount : 0,
    downloadsCount: typeof data.downloadsCount === 'number' ? data.downloadsCount : 0,
    published: data.published === true,
    isFeatured: data.isFeatured === true,
    isPopular: data.isPopular === true,
    ...((typeof data.publishedAt === 'number' && Number.isFinite(data.publishedAt) && data.publishedAt > 0) ||
    (typeof data.publishedAt === 'string' && data.publishedAt.trim())
      ? { publishedAt: toIsoString(data.publishedAt) }
      : {}),
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function normalizeBanner(key: string, data: Record<string, unknown>, fallbackIdx = 0): BannerItem {
  const rawCtaUrl = typeof data.ctaUrl === 'string' ? data.ctaUrl.trim() : '';
  return {
    id: typeof data.id === 'number' && Number.isFinite(data.id) ? data.id : numericIdFromUid(key),
    title: typeof data.title === 'string' ? data.title : '',
    subtitle: typeof data.subtitle === 'string' ? data.subtitle : '',
    ctaLabel: typeof data.ctaLabel === 'string' ? data.ctaLabel : '',
    ctaUrl: rawCtaUrl ? sanitizeLinkUrl(rawCtaUrl) : '',
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    imageOnly: data.imageOnly === true,
    active: data.active !== false,
    orderIndex: typeof data.orderIndex === 'number' && Number.isFinite(data.orderIndex) ? data.orderIndex : fallbackIdx,
  };
}

function normalizeNotification(key: string, data: Record<string, unknown>): AppNotification {
  return {
    id: typeof data.id === 'number' ? data.id : numericIdFromUid(key),
    title: typeof data.title === 'string' ? data.title : '',
    message: typeof data.message === 'string' ? data.message : '',
    createdAt: toIsoString(data.createdAt),
    active: data.active !== false,
  };
}

function normalizeCategory(key: string, data: Record<string, unknown>, fallbackIdx = 0): Category {
  const id = typeof data.id === 'string' && data.id.trim() ? data.id.trim() : key;
  const name = typeof data.name === 'string' ? data.name.trim() : key;
  const slug =
    typeof data.slug === 'string' && data.slug.trim() ? data.slug.trim() : makeCategorySlug(name || key);
  const icon = typeof data.icon === 'string' && data.icon.trim() ? data.icon.trim() : 'book';
  const imageUrl = typeof data.imageUrl === 'string' ? data.imageUrl.trim() : '';
  const color = typeof data.color === 'string' && data.color.trim() ? data.color.trim() : '#102447';
  return {
    id,
    name,
    slug,
    icon,
    ...(imageUrl ? { imageUrl } : {}),
    color,
    orderIndex:
      typeof data.orderIndex === 'number' && Number.isFinite(data.orderIndex)
        ? Math.max(0, Math.floor(data.orderIndex))
        : fallbackIdx,
    active: data.active !== false,
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function sortCategories(list: Category[]): Category[] {
  return [...list].sort(
    (a, b) => a.orderIndex - b.orderIndex || a.name.localeCompare(b.name, 'bn')
  );
}

async function ensureUserDocument(fbUser: FirebaseUser, displayName?: string): Promise<ReaderUser> {
  const userRef = ref(rtdb, `users/${fbUser.uid}`);
  const nowIso = new Date().toISOString();
  try {
    const snap = await get(userRef);
    if (snap.exists()) {
      const data = snap.val() as Record<string, unknown>;
      const name =
        displayName?.trim() ||
        (typeof data.name === 'string' && data.name.trim()) ||
        fbUser.displayName ||
        fbUser.email?.split('@')[0] ||
        'পাঠক';
      void set(ref(rtdb, `users/${fbUser.uid}/lastActiveAt`), serverTimestamp()).catch(() => {});
      return {
        id: numericIdFromUid(fbUser.uid),
        name,
        email: fbUser.email || (typeof data.email === 'string' ? data.email : ''),
        role: data.role === 'admin' ? 'admin' : 'reader',
        status: data.status === 'blocked' ? 'blocked' : 'active',
        createdAt: toIsoString(data.createdAt),
      };
    }

    const name =
      displayName?.trim() ||
      fbUser.displayName ||
      fbUser.email?.split('@')[0] ||
      'পাঠক';

    await set(userRef, {
      uid: fbUser.uid,
      name: name.slice(0, 100),
      email: (fbUser.email || '').slice(0, 200),
      role: 'reader',
      status: 'active',
      createdAt: serverTimestamp(),
      lastActiveAt: serverTimestamp(),
    });

    return {
      id: numericIdFromUid(fbUser.uid),
      name,
      email: fbUser.email || '',
      role: 'reader',
      status: 'active',
      createdAt: nowIso,
    };
  } catch (err) {
    console.warn('Could not sync user profile node:', err);
    return {
      id: numericIdFromUid(fbUser.uid),
      name: displayName?.trim() || fbUser.displayName || fbUser.email?.split('@')[0] || 'পাঠক',
      email: fbUser.email || '',
      role: 'reader',
      status: 'active',
      createdAt: nowIso,
    };
  }
}

export async function checkIsAdminUid(uid: string): Promise<boolean> {
  try {
    const snap = await get(ref(rtdb, `admins/${uid}`));
    if (!snap.exists()) return false;
    const val = snap.val();
    return val === true || (!!val && typeof val === 'object' && (val as Record<string, unknown>).active === true);
  } catch {
    return false;
  }
}

function getFriendlyDbError(error: unknown, fallback: string): string {
  const raw = (error instanceof Error ? error.message : String(error)).toLowerCase();
  if (raw.includes('permission_denied') || raw.includes('permission-denied') || raw.includes('permission denied')) {
    return 'প্রকাশিত বইগুলো এই মুহূর্তে লোড করা যায়নি (Database Security Rules যাচাই প্রয়োজন)।';
  }
  if (raw.includes('disconnected') || raw.includes('network') || raw.includes('offline')) {
    return 'ইন্টারনেট সংযোগ বিচ্ছিন্ন থাকায় বইয়ের তালিকা লোড করা যায়নি।';
  }
  return fallback;
}

export async function ensureReaderProfile(): Promise<ReaderUser | null> {
  const current = auth.currentUser;
  if (!current) return null;
  return ensureUserDocument(current);
}

// ---------------- Public Reads & Singleton Shared Cache ----------------
// Strictly stores PUBLIC catalog data only (never private user profiles or userLibraries).

const PUBLIC_CACHE_TTL_MS = 120_000;
const LISTENER_GRACE_MS = 30_000;

let cachedNotifications: { data: AppNotification[]; expiresAt: number } | null = null;
let pendingNotificationsFetch: Promise<AppNotification[]> | null = null;

let cachedPublishedBooks: { data: Book[]; expiresAt: number } | null = null;
let pendingPublishedBooksFetch: Promise<Book[]> | null = null;

let cachedCategories: { data: Category[]; expiresAt: number } | null = null;
let pendingCategoriesFetch: Promise<Category[]> | null = null;

let cachedBanners: { data: BannerItem[]; expiresAt: number } | null = null;
let cachedSections: { data: HomepageSectionConfig[]; expiresAt: number } | null = null;
let cachedAds: { data: AdSlotConfig; expiresAt: number } | null = null;
let pendingAdsFetch: Promise<AdSlotConfig> | null = null;

let cachedHomeData: { data: HomeDataResponse; expiresAt: number } | null = null;
let pendingHomeDataFetch: Promise<HomeDataResponse> | null = null;

// Small bounded memory cache for resolved RTDB base64 PDF pointers (never persisted globally)
const MAX_PDF_MEMORY_CACHE = 3;
const pdfPointerCache = new Map<string, { dataUrl: string; sizeBytes?: number }>();

function setPdfPointerCache(key: string, entry: { dataUrl: string; sizeBytes?: number }): void {
  if (pdfPointerCache.has(key)) pdfPointerCache.delete(key);
  pdfPointerCache.set(key, entry);
  if (pdfPointerCache.size > MAX_PDF_MEMORY_CACHE) {
    const oldest = pdfPointerCache.keys().next().value;
    if (oldest) pdfPointerCache.delete(oldest);
  }
}

function buildHomeDataFromSlices(params: {
  publishedBooks: Book[];
  categories: Category[];
  banners: BannerItem[];
  sections: HomepageSectionConfig[];
  ads: AdSlotConfig;
  notifications: AppNotification[];
  booksError?: string;
  bannersError?: string;
}): HomeDataResponse {
  const newBooks = [...params.publishedBooks]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);

  const popularBooks = [...params.publishedBooks]
    .sort((a, b) => {
      const scoreA = (a.isPopular ? 1000 : 0) + (a.downloadsCount ?? 0) * 5 + (a.viewsCount ?? 0);
      const scoreB = (b.isPopular ? 1000 : 0) + (b.downloadsCount ?? 0) * 5 + (b.viewsCount ?? 0);
      return scoreB - scoreA;
    })
    .slice(0, 8);

  const featuredBooks = params.publishedBooks.filter((b) => b.isFeatured).slice(0, 6);

  return {
    banners: params.banners,
    categories: params.categories.filter((c) => c.active),
    popularBooks,
    newBooks,
    featuredBooks,
    sections: params.sections,
    ads: params.ads,
    notifications: params.notifications.slice(0, 10),
    ...(params.booksError ? { booksError: params.booksError } : {}),
    ...(params.bannersError ? { bannersError: params.bannersError } : {}),
  };
}

function invalidateHomeSnapshot(): void {
  cachedHomeData = null;
}

export function getCachedPublishedBooks(): Book[] | null {
  return cachedPublishedBooks ? cachedPublishedBooks.data : null;
}

export function getCachedCategories(): Category[] | null {
  return cachedCategories ? cachedCategories.data : null;
}

export function getCachedActiveCategories(): Category[] | null {
  return cachedCategories ? cachedCategories.data.filter((c) => c.active) : null;
}

export function getCachedHomeData(): HomeDataResponse | null {
  return cachedHomeData ? cachedHomeData.data : null;
}

export function getCachedAds(): AdSlotConfig | null {
  return cachedAds ? cachedAds.data : null;
}

export function getCachedNotifications(): AppNotification[] | null {
  return cachedNotifications ? cachedNotifications.data : null;
}

export function getCachedBookBySlug(slug: string): Book | null {
  if (!cachedPublishedBooks) return null;
  const safeSlug = sanitizeKey(slug);
  return (
    cachedPublishedBooks.data.find((b) => b.slug === slug || sanitizeKey(b.slug) === safeSlug) ??
    null
  );
}

export function getCachedRelatedBooks(slug: string, author: string): Book[] {
  if (!cachedPublishedBooks) return [];
  return cachedPublishedBooks.data
    .filter((item) => item.slug !== slug)
    .sort((a, b) => (a.author === author ? -1 : b.author === author ? 1 : 0))
    .slice(0, 4);
}

let cachedSiteSettings: SiteSettings | null = null;

export async function fetchSiteSettings(): Promise<SiteSettings> {
  if (cachedSiteSettings) return cachedSiteSettings;
  try {
    const snap = await get(ref(rtdb, 'settings/site'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    cachedSiteSettings = {
      ...DEFAULT_SITE_SETTINGS,
      ...(snap.val() as Partial<SiteSettings>),
    };
    return cachedSiteSettings;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export function subscribeSiteSettings(
  onUpdate: (settings: SiteSettings) => void
): () => void {
  if (cachedSiteSettings) {
    onUpdate(cachedSiteSettings);
  }
  const settingsRef = ref(rtdb, 'settings/site');
  return onValue(
    settingsRef,
    (snap) => {
      if (!snap.exists()) {
        cachedSiteSettings = DEFAULT_SITE_SETTINGS;
        onUpdate(DEFAULT_SITE_SETTINGS);
        return;
      }
      cachedSiteSettings = {
        ...DEFAULT_SITE_SETTINGS,
        ...(snap.val() as Partial<SiteSettings>),
      };
      onUpdate(cachedSiteSettings);
    },
    () => {
      onUpdate(cachedSiteSettings ?? DEFAULT_SITE_SETTINGS);
    }
  );
}

export async function fetchNotifications(): Promise<AppNotification[]> {
  if (cachedNotifications && Date.now() < cachedNotifications.expiresAt) {
    return cachedNotifications.data;
  }
  if (pendingNotificationsFetch) return pendingNotificationsFetch;

  pendingNotificationsFetch = (async () => {
    try {
      const q = query(ref(rtdb, 'notifications'), orderByChild('active'), equalTo(true));
      const snap = await get(q);
      const list = snap.exists()
        ? toEntries(snap.val())
            .map(([k, v]) => normalizeNotification(k, v))
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        : [];
      cachedNotifications = { data: list, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
      return list;
    } catch {
      return cachedNotifications?.data ?? [];
    } finally {
      pendingNotificationsFetch = null;
    }
  })();

  return pendingNotificationsFetch;
}

export async function fetchPublicAds(): Promise<AdSlotConfig> {
  if (cachedAds && Date.now() < cachedAds.expiresAt) {
    return cachedAds.data;
  }
  if (pendingAdsFetch) return pendingAdsFetch;

  pendingAdsFetch = (async () => {
    try {
      const snap = await get(ref(rtdb, 'settings/ads'));
      const ads = snap.exists() ? normalizeAdsConfig(snap.val()) : DEFAULT_ADS_CONFIG;
      cachedAds = { data: ads, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
      return ads;
    } catch {
      return cachedAds?.data ?? DEFAULT_ADS_CONFIG;
    } finally {
      pendingAdsFetch = null;
    }
  })();

  return pendingAdsFetch;
}

async function fetchPublishedBooksList(): Promise<{ books: Book[]; error: string }> {
  if (cachedPublishedBooks && Date.now() < cachedPublishedBooks.expiresAt) {
    return { books: cachedPublishedBooks.data, error: '' };
  }
  if (pendingPublishedBooksFetch) {
    try {
      const books = await pendingPublishedBooksFetch;
      return { books, error: '' };
    } catch (err) {
      return {
        books: cachedPublishedBooks?.data ?? [],
        error: getFriendlyDbError(err, 'প্রকাশিত বইয়ের তালিকা লোড করা যায়নি।'),
      };
    }
  }

  pendingPublishedBooksFetch = (async () => {
    const snap = await get(query(ref(rtdb, 'books'), orderByChild('published'), equalTo(true)));
    const items = snap.exists() ? toEntries(snap.val()).map(([k, v]) => normalizeBook(k, v)) : [];
    cachedPublishedBooks = { data: items, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
    return items;
  })();

  try {
    const books = await pendingPublishedBooksFetch;
    return { books, error: '' };
  } catch (err) {
    return {
      books: cachedPublishedBooks?.data ?? [],
      error: getFriendlyDbError(err, 'প্রকাশিত বইয়ের তালিকা লোড করা যায়নি।'),
    };
  } finally {
    pendingPublishedBooksFetch = null;
  }
}

export async function fetchPublicCategories(options: { activeOnly?: boolean } = {}): Promise<Category[]> {
  const activeOnly = options.activeOnly !== false;
  if (cachedCategories && Date.now() < cachedCategories.expiresAt) {
    return activeOnly ? cachedCategories.data.filter((c) => c.active) : cachedCategories.data;
  }
  if (pendingCategoriesFetch) {
    const list = await pendingCategoriesFetch;
    return activeOnly ? list.filter((c) => c.active) : list;
  }

  pendingCategoriesFetch = (async () => {
    try {
      const snap = await get(ref(rtdb, 'categories'));
      const items = snap.exists()
        ? sortCategories(
            toEntries(snap.val()).map(([k, v], i) => normalizeCategory(k, v, i))
          )
        : [];
      cachedCategories = { data: items, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
      return items;
    } catch {
      return cachedCategories?.data ?? [];
    } finally {
      pendingCategoriesFetch = null;
    }
  })();

  const all = await pendingCategoriesFetch;
  return activeOnly ? all.filter((c) => c.active) : all;
}

export async function fetchHomeData(): Promise<HomeDataResponse> {
  if (cachedHomeData && Date.now() < cachedHomeData.expiresAt) {
    return cachedHomeData.data;
  }
  if (pendingHomeDataFetch) return pendingHomeDataFetch;

  pendingHomeDataFetch = (async () => {
    let bannersError = '';

    const [booksRes, categoriesList, bannersSnap, sectionsSnap, adsConfig, notifList] = await Promise.all([
      fetchPublishedBooksList(),
      fetchPublicCategories({ activeOnly: false }),
      cachedBanners && Date.now() < cachedBanners.expiresAt
        ? Promise.resolve(null)
        : get(query(ref(rtdb, 'banners'), orderByChild('active'), equalTo(true))).catch((err) => {
            bannersError = getFriendlyDbError(err, 'ব্যানার তথ্য লোড করা যায়নি।');
            return null;
          }),
      cachedSections && Date.now() < cachedSections.expiresAt
        ? Promise.resolve(null)
        : get(ref(rtdb, 'settings/homepage')).catch(() => null),
      fetchPublicAds(),
      fetchNotifications(),
    ]);

    const publishedBooks = booksRes.books;
    const booksError = booksRes.error;

    const banners: BannerItem[] =
      bannersSnap !== null
        ? bannersSnap.exists()
          ? toEntries(bannersSnap.val())
              .map(([k, v], i) => normalizeBanner(k, v, i))
              .sort((a, b) => a.orderIndex - b.orderIndex)
          : []
        : cachedBanners?.data ?? [];
    if (bannersSnap !== null && !bannersError) {
      cachedBanners = { data: banners, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
    }

    const sections: HomepageSectionConfig[] =
      sectionsSnap !== null
        ? sectionsSnap.exists()
          ? mergeHomepageSections(sectionsSnap.val())
          : DEFAULT_HOMEPAGE_SECTIONS
        : cachedSections?.data ?? DEFAULT_HOMEPAGE_SECTIONS;
    if (sectionsSnap !== null) {
      cachedSections = { data: sections, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
    }

    const data = buildHomeDataFromSlices({
      publishedBooks,
      categories: categoriesList,
      banners,
      sections,
      ads: adsConfig,
      notifications: notifList,
      ...(booksError ? { booksError } : {}),
      ...(bannersError ? { bannersError } : {}),
    });

    if (!booksError && !bannersError) {
      cachedHomeData = { data, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
    }
    return data;
  })();

  try {
    return await pendingHomeDataFetch;
  } finally {
    pendingHomeDataFetch = null;
  }
}

function mergeHomepageSections(raw: unknown): HomepageSectionConfig[] {
  const rawSections = toArray<HomepageSectionConfig>(
    (raw as Record<string, unknown> | null | undefined)?.sections
  );
  if (rawSections.length === 0) return DEFAULT_HOMEPAGE_SECTIONS;
  const valid = rawSections.filter((s) => s && typeof s.id === 'string');
  const seen = new Set(valid.map((s) => s.id));
  const merged = [...valid];
  for (const def of DEFAULT_HOMEPAGE_SECTIONS) {
    if (!seen.has(def.id)) merged.push(def);
  }
  return merged.sort((a, b) => a.orderIndex - b.orderIndex);
}

// ---------------- Singleton Ref-Counted Public Subscriptions ----------------

type BooksListener = { onUpdate: (books: Book[]) => void; onError?: (message: string) => void };
const booksListeners = new Set<BooksListener>();
let booksUnsub: (() => void) | null = null;
let booksTeardownTimer: number | null = null;
let booksLastError = '';

function ensureBooksSingleton(): void {
  if (booksTeardownTimer !== null) {
    window.clearTimeout(booksTeardownTimer);
    booksTeardownTimer = null;
  }
  if (booksUnsub) return;

  booksUnsub = onValue(
    query(ref(rtdb, 'books'), orderByChild('published'), equalTo(true)),
    (snap) => {
      booksLastError = '';
      const items = snap.exists()
        ? toEntries(snap.val()).map(([k, v]) => normalizeBook(k, v))
        : [];
      cachedPublishedBooks = { data: items, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
      for (const listener of booksListeners) {
        listener.onUpdate(items);
      }
      // Also notify home listeners whenever books change
      if (homeListeners.size > 0) {
        homeSettled.add('books');
        emitHomeSingleton();
      }
    },
    (err) => {
      booksLastError = getFriendlyDbError(err, 'বইয়ের তথ্য লোড করা যায়নি।');
      for (const listener of booksListeners) {
        listener.onError?.(booksLastError);
      }
      if (homeListeners.size > 0) {
        homeSettled.add('books');
        emitHomeSingleton();
      }
    }
  );
}

function releaseBooksSingletonSoon(): void {
  if (booksListeners.size > 0 || homeListeners.size > 0) return;
  if (booksTeardownTimer !== null) window.clearTimeout(booksTeardownTimer);
  booksTeardownTimer = window.setTimeout(() => {
    booksTeardownTimer = null;
    if (booksListeners.size === 0 && homeListeners.size === 0 && booksUnsub) {
      booksUnsub();
      booksUnsub = null;
    }
  }, LISTENER_GRACE_MS);
}

/**
 * Shared singleton RTDB subscription for published books metadata.
 * Reuses a single live listener across Home, Categories, and Authors so navigating
 * between pages never tears down or re-downloads the catalog.
 */
export function subscribePublishedBooks(
  onUpdate: (books: Book[]) => void,
  onError?: (message: string) => void
): () => void {
  if (cachedPublishedBooks) {
    onUpdate(cachedPublishedBooks.data);
  }
  const entry: BooksListener = { onUpdate, onError };
  booksListeners.add(entry);
  ensureBooksSingleton();

  return () => {
    booksListeners.delete(entry);
    releaseBooksSingletonSoon();
  };
}

type CategoriesListener = {
  onUpdate: (categories: Category[]) => void;
  onError?: (message: string) => void;
  activeOnly: boolean;
};
const categoriesListeners = new Set<CategoriesListener>();
let categoriesUnsub: (() => void) | null = null;
let categoriesTeardownTimer: number | null = null;

function ensureCategoriesSingleton(): void {
  if (categoriesTeardownTimer !== null) {
    window.clearTimeout(categoriesTeardownTimer);
    categoriesTeardownTimer = null;
  }
  if (categoriesUnsub) return;

  categoriesUnsub = onValue(
    ref(rtdb, 'categories'),
    (snap) => {
      const items = snap.exists()
        ? sortCategories(
            toEntries(snap.val()).map(([k, v], i) => normalizeCategory(k, v, i))
          )
        : [];
      cachedCategories = { data: items, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
      for (const listener of categoriesListeners) {
        listener.onUpdate(listener.activeOnly ? items.filter((c) => c.active) : items);
      }
      if (homeListeners.size > 0) {
        homeSettled.add('categories');
        emitHomeSingleton();
      }
    },
    (err) => {
      const message = getFriendlyDbError(err, 'বিভাগের তালিকা লোড করা যায়নি।');
      for (const listener of categoriesListeners) {
        listener.onError?.(message);
      }
      if (homeListeners.size > 0) {
        homeSettled.add('categories');
        emitHomeSingleton();
      }
    }
  );
}

function releaseCategoriesSingletonSoon(): void {
  if (categoriesListeners.size > 0 || homeListeners.size > 0) return;
  if (categoriesTeardownTimer !== null) window.clearTimeout(categoriesTeardownTimer);
  categoriesTeardownTimer = window.setTimeout(() => {
    categoriesTeardownTimer = null;
    if (categoriesListeners.size === 0 && homeListeners.size === 0 && categoriesUnsub) {
      categoriesUnsub();
      categoriesUnsub = null;
    }
  }, LISTENER_GRACE_MS);
}

/**
 * Shared singleton RTDB subscription for dynamic categories.
 * Reuses one live listener across Home, Categories, Explore, Authors, and Admin.
 */
export function subscribeCategories(
  onUpdate: (categories: Category[]) => void,
  options: { activeOnly?: boolean; onError?: (message: string) => void } = {}
): () => void {
  const activeOnly = options.activeOnly !== false;
  if (cachedCategories) {
    onUpdate(activeOnly ? cachedCategories.data.filter((c) => c.active) : cachedCategories.data);
  }
  const entry: CategoriesListener = { onUpdate, onError: options.onError, activeOnly };
  categoriesListeners.add(entry);
  ensureCategoriesSingleton();

  return () => {
    categoriesListeners.delete(entry);
    releaseCategoriesSingletonSoon();
  };
}

const homeListeners = new Set<(data: HomeDataResponse) => void>();
const homeSettled = new Set<string>();
let homeExtraUnsubs: Array<() => void> = [];
let homeTeardownTimer: number | null = null;
let homeBannersError = '';

function emitHomeSingleton(): void {
  if (
    !cachedPublishedBooks &&
    !cachedBanners &&
    !homeSettled.has('books') &&
    !homeSettled.has('banners')
  ) {
    return;
  }

  const snapshot = buildHomeDataFromSlices({
    publishedBooks: cachedPublishedBooks?.data ?? [],
    categories: cachedCategories?.data ?? [],
    banners: cachedBanners?.data ?? [],
    sections: cachedSections?.data ?? DEFAULT_HOMEPAGE_SECTIONS,
    ads: cachedAds?.data ?? DEFAULT_ADS_CONFIG,
    notifications: cachedNotifications?.data ?? [],
    ...(booksLastError ? { booksError: booksLastError } : {}),
    ...(homeBannersError ? { bannersError: homeBannersError } : {}),
  });

  if (!booksLastError && !homeBannersError) {
    cachedHomeData = { data: snapshot, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
  }
  for (const listener of homeListeners) {
    listener(snapshot);
  }
}

function ensureHomeSingleton(): void {
  if (homeTeardownTimer !== null) {
    window.clearTimeout(homeTeardownTimer);
    homeTeardownTimer = null;
  }
  ensureBooksSingleton();
  ensureCategoriesSingleton();
  if (homeExtraUnsubs.length > 0) return;

  const unsubBanners = onValue(
    query(ref(rtdb, 'banners'), orderByChild('active'), equalTo(true)),
    (snap) => {
      homeBannersError = '';
      const list = snap.exists()
        ? toEntries(snap.val())
            .map(([k, v], i) => normalizeBanner(k, v, i))
            .sort((a, b) => a.orderIndex - b.orderIndex)
        : [];
      cachedBanners = { data: list, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
      homeSettled.add('banners');
      emitHomeSingleton();
    },
    (err) => {
      homeBannersError = getFriendlyDbError(err, 'ব্যানার তথ্য লোড করা যায়নি।');
      homeSettled.add('banners');
      emitHomeSingleton();
    }
  );

  const unsubSections = onValue(
    ref(rtdb, 'settings/homepage'),
    (snap) => {
      const list = snap.exists() ? mergeHomepageSections(snap.val()) : DEFAULT_HOMEPAGE_SECTIONS;
      cachedSections = { data: list, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
      homeSettled.add('sections');
      emitHomeSingleton();
    },
    () => {
      homeSettled.add('sections');
      emitHomeSingleton();
    }
  );

  const unsubAds = onValue(
    ref(rtdb, 'settings/ads'),
    (snap) => {
      const next = snap.exists() ? normalizeAdsConfig(snap.val()) : DEFAULT_ADS_CONFIG;
      cachedAds = { data: next, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
      homeSettled.add('ads');
      emitHomeSingleton();
    },
    () => {
      homeSettled.add('ads');
      emitHomeSingleton();
    }
  );

  const unsubNotifs = onValue(
    query(ref(rtdb, 'notifications'), orderByChild('active'), equalTo(true)),
    (snap) => {
      const list = snap.exists()
        ? toEntries(snap.val())
            .map(([k, v]) => normalizeNotification(k, v))
            .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
        : [];
      cachedNotifications = { data: list, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
      homeSettled.add('notifications');
      emitHomeSingleton();
    },
    () => {
      homeSettled.add('notifications');
      emitHomeSingleton();
    }
  );

  homeExtraUnsubs = [unsubBanners, unsubSections, unsubAds, unsubNotifs];
}

function releaseHomeSingletonSoon(): void {
  if (homeListeners.size > 0) return;
  if (homeTeardownTimer !== null) window.clearTimeout(homeTeardownTimer);
  homeTeardownTimer = window.setTimeout(() => {
    homeTeardownTimer = null;
    if (homeListeners.size === 0) {
      for (const unsub of homeExtraUnsubs) unsub();
      homeExtraUnsubs = [];
      releaseBooksSingletonSoon();
      releaseCategoriesSingletonSoon();
    }
  }, LISTENER_GRACE_MS);
}

/**
 * Live ref-counted RTDB subscription for the homepage so banners, sections, books,
 * ads, and notifications stay live while never tearing down/re-downloading on quick route changes.
 */
export function subscribeHomeData(onUpdate: (data: HomeDataResponse) => void): () => void {
  if (cachedHomeData) {
    onUpdate(cachedHomeData.data);
  }
  homeListeners.add(onUpdate);
  ensureHomeSingleton();

  return () => {
    homeListeners.delete(onUpdate);
    releaseHomeSingletonSoon();
  };
}

export async function fetchPublicBooks(params: {
  q?: string;
  category?: string;
  author?: string;
  authorId?: string;
  sort?: SortOrder;
  featured?: boolean;
  popular?: boolean;
  page?: number;
  limit?: number;
} = {}): Promise<BooksListResponse> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.limit ?? 12));
  const search = (params.q ?? '').trim().toLowerCase();
  const authorName = (params.author ?? '').trim();
  const authorId = (params.authorId ?? '').trim() || undefined;
  const rawCategory = (params.category ?? '').trim();
  const sort = params.sort ?? 'latest';

  const [booksRes, allCategories] = await Promise.all([
    cachedPublishedBooks && Date.now() < cachedPublishedBooks.expiresAt
      ? Promise.resolve({ books: cachedPublishedBooks.data, error: '' })
      : fetchPublishedBooksList(),
    rawCategory ? fetchPublicCategories({ activeOnly: false }) : Promise.resolve<Category[]>([]),
  ]);

  if (booksRes.error && booksRes.books.length === 0) {
    throw new Error(booksRes.error);
  }
  let items = [...booksRes.books];

  if (params.featured) items = items.filter((b) => b.isFeatured);
  if (params.popular) items = items.filter((b) => b.isPopular || b.isFeatured);
  if (rawCategory) {
    const targetCategory = resolveCategoryByIdOrSlug(allCategories, rawCategory);
    if (!targetCategory || !targetCategory.active) {
      // Inactive or deleted categories must never display books to readers
      items = [];
    } else {
      items = items.filter((b) => bookBelongsToCategory(b, targetCategory.id, allCategories));
    }
  }
  if (authorName || authorId) {
    items = items.filter((b) => bookMatchesAuthor(b, authorName, authorId));
  }

  if (search) {
    items = items.filter(
      (b) =>
        b.title.toLowerCase().includes(search) ||
        b.author.toLowerCase().includes(search) ||
        b.description.toLowerCase().includes(search)
    );
  }

  items.sort((a, b) => {
    if (sort === 'popular') {
      const sA = (a.isPopular ? 1000 : 0) + (a.downloadsCount ?? 0) * 5 + (a.viewsCount ?? 0);
      const sB = (b.isPopular ? 1000 : 0) + (b.downloadsCount ?? 0) * 5 + (b.viewsCount ?? 0);
      return sB - sA;
    }
    const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
    return sort === 'oldest' ? diff : -diff;
  });

  const total = items.length;
  const startIdx = (page - 1) * pageSize;
  const paged = items.slice(startIdx, startIdx + pageSize);

  return {
    books: paged,
    total,
    page,
    limit: pageSize,
    hasMore: startIdx + paged.length < total,
  };
}

const pendingBookDetails = new Map<string, Promise<{ book: Book; related: Book[] }>>();

export async function fetchPublicBookDetail(
  slug: string
): Promise<{ book: Book; related: Book[] }> {
  const safeSlug = sanitizeKey(slug);
  const existing = pendingBookDetails.get(safeSlug);
  if (existing) return existing;

  const task = (async () => {
    // Reuse fresh cached book metadata whenever available to avoid redundant DB reads
    let book: Book | null = null;
    if (cachedPublishedBooks && Date.now() < cachedPublishedBooks.expiresAt) {
      const cached = getCachedBookBySlug(slug);
      if (cached) {
        book = { ...cached };
      }
    }

    if (!book) {
      let bookSnap;
      try {
        bookSnap = await get(ref(rtdb, `books/${safeSlug}`));
      } catch (err) {
        handleDatabaseError(err, OperationType.GET, `books/${safeSlug}`);
      }

      if (!bookSnap.exists()) {
        throw new Error('বইটি পাওয়া যায়নি অথবা বর্তমানে অপ্রকাশিত রয়েছে।');
      }
      const raw = bookSnap.val() as Record<string, unknown>;
      if (raw.published !== true) {
        throw new Error('বইটি পাওয়া যায়নি অথবা বর্তমানে অপ্রকাশিত রয়েছে।');
      }
      book = normalizeBook(safeSlug, raw);
    }

    if (isRtdbPdfPointer(book.pdfUrl)) {
      const fileKey = sanitizeKey(book.pdfUrl.slice(RTDB_PDF_POINTER_PREFIX.length) || safeSlug);
      const cachedFile = pdfPointerCache.get(fileKey);
      if (cachedFile) {
        book.pdfUrl = cachedFile.dataUrl;
        if (cachedFile.sizeBytes && cachedFile.sizeBytes > 0) {
          book.fileSizeBytes = cachedFile.sizeBytes;
        }
      } else {
        let fileSnap;
        try {
          fileSnap = await get(ref(rtdb, `bookFiles/${fileKey}`));
        } catch (err) {
          handleDatabaseError(err, OperationType.GET, `bookFiles/${fileKey}`);
        }
        if (!fileSnap.exists()) {
          throw new Error('বইটির PDF ফাইলটি পাওয়া যায়নি।');
        }
        const fileData = fileSnap.val() as Record<string, unknown>;
        const dataUrl = typeof fileData.dataUrl === 'string' ? fileData.dataUrl : '';
        if (!dataUrl.startsWith('data:application/pdf;base64,')) {
          throw new Error('বইটির PDF ফাইলটি সঠিক ফরম্যাটে নেই।');
        }
        const sizeBytes =
          typeof fileData.sizeBytes === 'number' && fileData.sizeBytes > 0
            ? fileData.sizeBytes
            : undefined;
        setPdfPointerCache(fileKey, { dataUrl, sizeBytes });
        book.pdfUrl = dataUrl;
        if (sizeBytes) book.fileSizeBytes = sizeBytes;
      }
    }

    // Compute related books from shared cache (no redundant full-catalog query!)
    let pool: Book[];
    if (cachedPublishedBooks && Date.now() < cachedPublishedBooks.expiresAt) {
      pool = cachedPublishedBooks.data;
    } else {
      const res = await fetchPublishedBooksList();
      pool = res.books;
    }

    const related = pool
      .filter((item) => item.slug !== book.slug)
      .sort((a, b) => (a.author === book.author ? -1 : b.author === book.author ? 1 : 0))
      .slice(0, 4);

    return { book, related };
  })();

  pendingBookDetails.set(safeSlug, task);
  try {
    return await task;
  } finally {
    pendingBookDetails.delete(safeSlug);
  }
}

export async function fetchPublicBookBySlug(slug: string): Promise<Book> {
  const { book } = await fetchPublicBookDetail(slug);
  return book;
}

export function trackBookDownloadCount(slug: string): void {
  void recordBookDownload(slug);
}

// ---------------- Reader Auth & Library Sync (RTDB userLibraries/{uid}) ----------------

export interface ReaderMeResponse {
  authenticated: boolean;
  user: ReaderUser | null;
  savedSlugs?: string[];
  readingHistory?: ReadingProgressItem[];
  downloads?: DownloadRecord[];
}

export async function fetchReaderLibrary(uid: string): Promise<{
  savedSlugs: string[];
  readingHistory: ReadingProgressItem[];
  downloads: DownloadRecord[];
}> {
  try {
    const snap = await get(ref(rtdb, `userLibraries/${uid}`));
    if (!snap.exists()) {
      return { savedSlugs: [], readingHistory: [], downloads: [] };
    }
    const data = snap.val() as Record<string, unknown>;
    return {
      savedSlugs: toArray<string>(data.savedSlugs),
      readingHistory: toArray<ReadingProgressItem>(data.readingHistory),
      downloads: toArray<DownloadRecord>(data.downloads),
    };
  } catch {
    return { savedSlugs: [], readingHistory: [], downloads: [] };
  }
}

export function subscribeReaderLibrary(
  uid: string,
  onUpdate: (lib: {
    savedSlugs: string[];
    readingHistory: ReadingProgressItem[];
    downloads: DownloadRecord[];
    sessionRevokedAt?: number;
  }) => void
): () => void {
  const libRef = ref(rtdb, `userLibraries/${uid}`);
  return onValue(
    libRef,
    (snap) => {
      if (!snap.exists()) {
        onUpdate({ savedSlugs: [], readingHistory: [], downloads: [] });
        return;
      }
      const data = snap.val() as Record<string, unknown>;
      const revokedAt =
        typeof data.sessionRevokedAt === 'number' && Number.isFinite(data.sessionRevokedAt)
          ? data.sessionRevokedAt
          : undefined;
      onUpdate({
        savedSlugs: toArray<string>(data.savedSlugs),
        readingHistory: toArray<ReadingProgressItem>(data.readingHistory),
        downloads: toArray<DownloadRecord>(data.downloads),
        sessionRevokedAt: revokedAt,
      });
    },
    () => {
      // ignore offline/transient errors
    }
  );
}

export async function fetchReaderMe(): Promise<ReaderMeResponse> {
  const current = auth.currentUser;
  if (!current) return { authenticated: false, user: null };
  const [user, lib] = await Promise.all([
    ensureUserDocument(current),
    fetchReaderLibrary(current.uid),
  ]);
  return {
    authenticated: true,
    user,
    savedSlugs: lib.savedSlugs,
    readingHistory: lib.readingHistory,
    downloads: lib.downloads,
  };
}

export async function registerReader(
  name: string,
  email: string,
  password: string
): Promise<ReaderUser> {
  try {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (name.trim()) {
      await updateProfile(cred.user, { displayName: name.trim() });
    }
    return await ensureUserDocument(cred.user, name.trim());
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function loginReader(email: string, password: string): Promise<ReaderUser> {
  try {
    const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
    const profile = await ensureUserDocument(cred.user);
    if (profile.status === 'blocked') {
      await signOut(auth);
      throw new Error('আপনার অ্যাকাউন্টটি সাময়িকভাবে স্থগিত করা হয়েছে।');
    }
    return profile;
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function loginReaderWithGoogle(): Promise<ReaderUser> {
  try {
    const cred = await signInWithPopup(auth, googleProvider);
    const profile = await ensureUserDocument(cred.user);
    if (profile.status === 'blocked') {
      await signOut(auth);
      throw new Error('আপনার অ্যাকাউন্টটি সাময়িকভাবে স্থগিত করা হয়েছে।');
    }
    return profile;
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function logoutReader(): Promise<void> {
  await signOut(auth);
}

export async function requestPasswordHelp(email: string): Promise<string> {
  const cleanEmail = email.trim();
  if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error('সঠিক নিবন্ধিত ইমেইল ঠিকানা লিখুন।');
  }
  const neutralSuccess =
    'যদি এই ইমেইল ঠিকানায় আপনার অ্যাকাউন্ট নিবন্ধিত থাকে, তাহলে পাসওয়ার্ড পুনরায় সেট করার লিংক পাঠানো হবে।';
  try {
    await sendPasswordResetEmail(auth, cleanEmail);
    return neutralSuccess;
  } catch (err) {
    const code =
      typeof err === 'object' && err !== null && 'code' in err
        ? String((err as { code?: string }).code || '')
        : '';
    // Anti-account-enumeration: never reveal whether an email exists in Firebase Auth
    if (code === 'auth/user-not-found') {
      return neutralSuccess;
    }
    throw new Error(formatFirebaseAuthError(err));
  }
}

export async function updateReaderProfile(name: string): Promise<ReaderUser> {
  const current = auth.currentUser;
  if (!current) throw new Error('প্রথমে লগইন করুন।');
  const trimmed = name.trim();
  if (!trimmed || trimmed.length > 100) {
    throw new Error('সঠিক নাম লিখুন।');
  }
  await updateProfile(current, { displayName: trimmed });
  await Promise.all([
    set(ref(rtdb, `users/${current.uid}/name`), trimmed),
    set(ref(rtdb, `users/${current.uid}/lastActiveAt`), serverTimestamp()),
  ]).catch(() => {});
  return ensureUserDocument(current, trimmed);
}

export async function markAllDevicesLoggedOut(uid: string): Promise<void> {
  await update(ref(rtdb, `userLibraries/${uid}`), {
    sessionRevokedAt: serverTimestamp(),
  });
}

export async function syncReaderLibrary(payload: {
  savedSlugs: string[];
  readingHistory: ReadingProgressItem[];
  downloads: DownloadRecord[];
}): Promise<void> {
  const current = auth.currentUser;
  if (!current) return;
  try {
    await update(ref(rtdb, `userLibraries/${current.uid}`), {
      savedSlugs: payload.savedSlugs.slice(0, 150),
      readingHistory: payload.readingHistory.slice(0, 60),
      downloads: payload.downloads.slice(0, 60),
      updatedAt: serverTimestamp(),
    });
  } catch {
    // Non-fatal offline/quota guard
  }
}

// ---------------- Admin Auth (Firebase Auth + admins/{uid}) ----------------

function waitForAuthReady(): Promise<FirebaseUser | null> {
  if (auth.currentUser) return Promise.resolve(auth.currentUser);
  return new Promise((resolve) => {
    const unsubscribe = onAuthStateChanged(auth, (fbUser) => {
      unsubscribe();
      resolve(fbUser);
    });
  });
}

export async function fetchAdminMe(): Promise<AdminAuthStatus> {
  const current = await waitForAuthReady();
  if (!current) {
    return { authenticated: false, needsSetup: false, user: null };
  }
  const isAdmin = await checkIsAdminUid(current.uid);
  if (!isAdmin) {
    return { authenticated: false, needsSetup: false, user: null };
  }
  return {
    authenticated: true,
    needsSetup: false,
    user: {
      id: numericIdFromUid(current.uid),
      email: current.email || '',
      createdAt: current.metadata.creationTime || new Date().toISOString(),
    },
  };
}

export async function loginAdmin(email: string, password: string): Promise<AdminUser> {
  let cred;
  try {
    cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }

  let snap;
  try {
    snap = await get(ref(rtdb, `admins/${cred.user.uid}`));
  } catch (err) {
    await signOut(auth).catch(() => {});
    const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
    if (msg.includes('permission_denied') || msg.includes('permission denied')) {
      throw new Error(
        'ডেটাবেস Rules এখনো Publish হয়নি। Firebase Console → Realtime Database → Rules-এ database.rules.json পেস্ট করে Publish করুন।'
      );
    }
    throw new Error('ডেটাবেস যাচাই করা যায়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।');
  }

  const val = snap.exists() ? snap.val() : null;
  const isAdmin =
    val === true || (!!val && typeof val === 'object' && (val as Record<string, unknown>).active === true);
  if (!isAdmin) {
    await signOut(auth).catch(() => {});
    throw new Error('প্রবেশের অনুমতি নেই। অনুমোদিত ইমেইল ও পাসওয়ার্ড ব্যবহার করুন।');
  }
  return {
    id: numericIdFromUid(cred.user.uid),
    email: cred.user.email || '',
    createdAt: cred.user.metadata.creationTime || new Date().toISOString(),
  };
}

export async function logoutAdmin(): Promise<void> {
  await signOut(auth);
}

// ---------------- Admin Books (HTTPS URLs — Spark Plan Compatible) ----------------

function computeAdminAnalytics(params: {
  rawBooks: Array<[string, Record<string, unknown>]>;
  rawUsers: Array<[string, Record<string, unknown>]>;
  rawSiteStats: Record<string, unknown> | null;
  rawBookStats: Record<string, unknown> | null;
  rawUserLibraries: Record<string, unknown> | null;
}): {
  books: Book[];
  stats: AdminStats;
  userProgress: UserReadingProgressSummary[];
} {
  const bookStatsMap =
    params.rawBookStats && typeof params.rawBookStats === 'object' ? params.rawBookStats : {};

  const books = params.rawBooks
    .map(([k, v]) => {
      const base = normalizeBook(k, v);
      const statNode = bookStatsMap[base.slug] ?? bookStatsMap[k];
      const statsObj =
        statNode && typeof statNode === 'object' ? (statNode as Record<string, unknown>) : null;
      const liveViews = typeof statsObj?.views === 'number' ? Math.max(0, Math.floor(statsObj.views)) : 0;
      const liveDownloads =
        typeof statsObj?.downloads === 'number' ? Math.max(0, Math.floor(statsObj.downloads)) : 0;
      return {
        ...base,
        viewsCount: (base.viewsCount ?? 0) + liveViews,
        downloadsCount: (base.downloadsCount ?? 0) + liveDownloads,
      };
    })
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const publishedBooks = books.filter((b) => b.published).length;
  const sumBookDownloads = books.reduce((sum, b) => sum + (b.downloadsCount ?? 0), 0);
  const sumBookViews = books.reduce((sum, b) => sum + (b.viewsCount ?? 0), 0);

  const siteVisits =
    typeof params.rawSiteStats?.totalVisits === 'number'
      ? Math.max(0, Math.floor(params.rawSiteStats.totalVisits))
      : 0;
  const siteViews =
    typeof params.rawSiteStats?.totalViews === 'number'
      ? Math.max(0, Math.floor(params.rawSiteStats.totalViews))
      : 0;
  const siteDownloads =
    typeof params.rawSiteStats?.totalDownloads === 'number'
      ? Math.max(0, Math.floor(params.rawSiteStats.totalDownloads))
      : 0;

  const userMap = new Map<string, Record<string, unknown>>(params.rawUsers);
  const libEntries = toEntries(params.rawUserLibraries);
  const activeWithProgressUids = new Set<string>();

  let totalPagesRead = 0;
  let booksInProgress = 0;
  let booksCompleted = 0;
  const userProgress: UserReadingProgressSummary[] = [];

  for (const [uid, libVal] of libEntries) {
    const history = toArray<ReadingProgressItem>(libVal.readingHistory);
    const dls = toArray<DownloadRecord>(libVal.downloads);
    if (history.length === 0 && dls.length === 0) continue;

    if (history.length > 0) activeWithProgressUids.add(uid);

    let userPages = 0;
    let userInProgress = 0;
    let userCompleted = 0;
    let progressSum = 0;
    let latest: ReadingProgressItem | undefined;

    for (const item of history) {
      if (!item || !item.slug) continue;
      const pct = getHonestProgressPercent(item);
      const pages = getPagesReadCount(item);
      userPages += pages;
      progressSum += pct;
      if (pct >= 100) userCompleted += 1;
      else userInProgress += 1;
      if (
        !latest ||
        new Date(item.updatedAt || 0).getTime() >= new Date(latest.updatedAt || 0).getTime()
      ) {
        latest = item;
      }
    }

    totalPagesRead += userPages;
    booksInProgress += userInProgress;
    booksCompleted += userCompleted;

    const uData = userMap.get(uid);
    const name =
      (uData && typeof uData.name === 'string' && uData.name.trim()) ||
      'নিবন্ধিত পাঠক';
    const email = (uData && typeof uData.email === 'string' ? uData.email : '') || '';

    userProgress.push({
      uid,
      name,
      email,
      booksStarted: history.length,
      booksInProgress: userInProgress,
      booksCompleted: userCompleted,
      totalPagesRead: userPages,
      avgProgressPercent: history.length > 0 ? Math.round(progressSum / history.length) : 0,
      totalDownloads: dls.length,
      latestBookTitle: latest?.title,
      latestPage: latest?.currentPage,
      latestTotalPages: latest?.totalPages,
      latestProgressPercent: latest ? getHonestProgressPercent(latest) : undefined,
      updatedAt: toIsoString(libVal.updatedAt || latest?.updatedAt),
    });
  }

  userProgress.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

  const totalUsers = params.rawUsers.length;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const activeReaders = params.rawUsers.filter(([uid, data]) => {
    if (data.status === 'blocked') return false;
    const recent = new Date(toIsoString(data.lastActiveAt)).getTime() >= weekAgo;
    return recent || activeWithProgressUids.has(uid);
  }).length;

  return {
    books,
    stats: {
      totalBooks: books.length,
      publishedBooks,
      unpublishedBooks: books.length - publishedBooks,
      totalUsers,
      activeReaders,
      totalDownloads: Math.max(siteDownloads, sumBookDownloads),
      totalViews: Math.max(siteViews, sumBookViews),
      totalVisits: siteVisits,
      totalPagesRead,
      booksInProgress,
      booksCompleted,
    },
    userProgress,
  };
}

export async function fetchAdminBooks(): Promise<AdminBooksResponse> {
  let booksSnap;
  try {
    booksSnap = await get(ref(rtdb, 'books'));
  } catch (err) {
    handleDatabaseError(err, OperationType.LIST, 'books');
  }

  const [usersSnap, siteStatsSnap, bookStatsSnap, userLibsSnap] = await Promise.all([
    get(ref(rtdb, 'users')).catch(() => null),
    get(ref(rtdb, 'siteStats')).catch(() => null),
    get(ref(rtdb, 'bookStats')).catch(() => null),
    get(ref(rtdb, 'userLibraries')).catch(() => null),
  ]);

  const computed = computeAdminAnalytics({
    rawBooks: booksSnap.exists() ? toEntries(booksSnap.val()) : [],
    rawUsers: usersSnap?.exists() ? toEntries(usersSnap.val()) : [],
    rawSiteStats: siteStatsSnap?.exists() ? (siteStatsSnap.val() as Record<string, unknown>) : null,
    rawBookStats: bookStatsSnap?.exists() ? (bookStatsSnap.val() as Record<string, unknown>) : null,
    rawUserLibraries: userLibsSnap?.exists()
      ? (userLibsSnap.val() as Record<string, unknown>)
      : null,
  });

  return {
    books: computed.books,
    stats: computed.stats,
  };
}

export interface AdminAnalyticsPayload {
  books: Book[];
  stats: AdminStats;
  userProgress: UserReadingProgressSummary[];
  rulesUpdateNeeded: boolean;
  error?: string;
}

/**
 * Live real-time RTDB subscription powering the Admin Dashboard analytics.
 * Automatically updates total views, visits, downloads, readers, book-wise stats,
 * and per-user reading progress without any page refresh.
 */
export function subscribeAdminAnalytics(
  onUpdate: (payload: AdminAnalyticsPayload) => void
): () => void {
  let rawBooks: Array<[string, Record<string, unknown>]> = [];
  let rawUsers: Array<[string, Record<string, unknown>]> = [];
  let rawSiteStats: Record<string, unknown> | null = null;
  let rawBookStats: Record<string, unknown> | null = null;
  let rawUserLibraries: Record<string, unknown> | null = null;
  let booksError = '';
  let rulesUpdateNeeded = false;
  let hasBooksEmitted = false;

  const emit = () => {
    if (!hasBooksEmitted) return;
    const computed = computeAdminAnalytics({
      rawBooks,
      rawUsers,
      rawSiteStats,
      rawBookStats,
      rawUserLibraries,
    });
    onUpdate({
      books: computed.books,
      stats: computed.stats,
      userProgress: computed.userProgress,
      rulesUpdateNeeded,
      ...(booksError ? { error: booksError } : {}),
    });
  };

  const unsubBooks = onValue(
    ref(rtdb, 'books'),
    (snap) => {
      booksError = '';
      rawBooks = snap.exists() ? toEntries(snap.val()) : [];
      hasBooksEmitted = true;
      emit();
    },
    (err) => {
      booksError = getFriendlyDbError(err, 'বইয়ের পরিসংখ্যান লোড করা যায়নি।');
      hasBooksEmitted = true;
      emit();
    }
  );

  const unsubUsers = onValue(
    ref(rtdb, 'users'),
    (snap) => {
      rawUsers = snap.exists() ? toEntries(snap.val()) : [];
      emit();
    },
    () => {
      rawUsers = [];
      emit();
    }
  );

  const unsubSiteStats = onValue(
    ref(rtdb, 'siteStats'),
    (snap) => {
      rawSiteStats = snap.exists() ? (snap.val() as Record<string, unknown>) : null;
      emit();
    },
    (err) => {
      if (String(err?.message || '').toLowerCase().includes('permission')) {
        rulesUpdateNeeded = true;
      }
      emit();
    }
  );

  const unsubBookStats = onValue(
    ref(rtdb, 'bookStats'),
    (snap) => {
      rawBookStats = snap.exists() ? (snap.val() as Record<string, unknown>) : null;
      emit();
    },
    (err) => {
      if (String(err?.message || '').toLowerCase().includes('permission')) {
        rulesUpdateNeeded = true;
      }
      emit();
    }
  );

  const unsubUserLibs = onValue(
    ref(rtdb, 'userLibraries'),
    (snap) => {
      rawUserLibraries = snap.exists() ? (snap.val() as Record<string, unknown>) : null;
      emit();
    },
    (err) => {
      if (String(err?.message || '').toLowerCase().includes('permission')) {
        rulesUpdateNeeded = true;
      }
      emit();
    }
  );

  return () => {
    unsubBooks();
    unsubUsers();
    unsubSiteStats();
    unsubBookStats();
    unsubUserLibs();
  };
}

async function findBookById(id: number): Promise<{ key: string; book: Book } | null> {
  const q = query(ref(rtdb, 'books'), orderByChild('id'), equalTo(id));
  const snap = await get(q);
  if (!snap.exists()) return null;
  const first = toEntries(snap.val())[0];
  if (!first) return null;
  return { key: first[0], book: normalizeBook(first[0], first[1]) };
}

export async function fetchAdminBook(id: number): Promise<Book> {
  try {
    const found = await findBookById(id);
    if (!found) throw new Error('বইটি খুঁজে পাওয়া যায়নি।');
    return found.book;
  } catch (err) {
    handleDatabaseError(err, OperationType.GET, `books?id=${id}`);
  }
}

export interface BookInputPayload {
  title: string;
  author: string;
  authorBio?: string;
  description?: string;
  copyrightNote?: string;
  categoryIds?: string[];
  pageCount?: number | null;
  fileSizeBytes?: number;
  coverUrl: string;
  pdfUrl: string;
  published: boolean;
  isFeatured: boolean;
  isPopular: boolean;
  chapters: BookChapter[];
}

export async function createBookInFirestore(payload: BookInputPayload): Promise<Book> {
  if (!payload.title.trim() || !payload.author.trim()) {
    throw new Error('বইয়ের শিরোনাম এবং লেখকের নাম আবশ্যক।');
  }
  if (!isValidImageSource(payload.coverUrl)) {
    throw new Error('কভার ছবি আপলোড করুন অথবা বৈধ HTTPS ছবির লিংক দিন।');
  }
  if (!isValidPdfSource(payload.pdfUrl)) {
    throw new Error('PDF ফাইল আপলোড করুন (সর্বোচ্চ ৫ MB) অথবা বৈধ HTTPS PDF লিংক দিন।');
  }

  const baseSlug = makeSlug(payload.title);
  let slug = baseSlug;
  const existing = await get(ref(rtdb, `books/${slug}`)).catch(() => null);
  if (existing?.exists()) {
    slug = `${baseSlug}-${Date.now().toString().slice(-5)}`;
  }

  const rawPdf = payload.pdfUrl.trim();
  let storedPdfUrl = rawPdf;
  let storedFileSizeBytes = payload.fileSizeBytes;

  if (rawPdf.startsWith('data:application/pdf;base64,')) {
    const approxBytes =
      payload.fileSizeBytes && payload.fileSizeBytes > 0
        ? payload.fileSizeBytes
        : Math.round(((rawPdf.split(',')[1] || '').length * 3) / 4);
    try {
      await set(ref(rtdb, `bookFiles/${slug}`), {
        dataUrl: rawPdf,
        sizeBytes: approxBytes,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleDatabaseError(err, OperationType.WRITE, `bookFiles/${slug}`);
    }
    storedPdfUrl = `${RTDB_PDF_POINTER_PREFIX}${slug}`;
    storedFileSizeBytes = approxBytes;
  }

  const numericId = Date.now();
  const docData: Record<string, unknown> = {
    id: numericId,
    slug,
    title: payload.title.trim().slice(0, 200),
    author: payload.author.trim().slice(0, 160),
    authorBio: (payload.authorBio ?? '').trim().slice(0, 2000),
    description: (payload.description ?? '').trim().slice(0, 4000),
    copyrightNote: (payload.copyrightNote ?? '').trim().slice(0, 500),
    coverKey: payload.coverUrl.trim().startsWith('data:image/') ? `rtdb-cover:${slug}` : payload.coverUrl.trim(),
    coverUrl: payload.coverUrl.trim(),
    pdfKey: storedPdfUrl,
    pdfUrl: storedPdfUrl,
    pageCount: payload.pageCount && payload.pageCount > 0 ? payload.pageCount : null,
    fileFormat: 'PDF',
    chapters: payload.chapters.filter((c) => c.title.trim()).slice(0, 100),
    viewsCount: 0,
    downloadsCount: 0,
    published: payload.published,
    isFeatured: payload.isFeatured,
    isPopular: payload.isPopular,
    ...(payload.published ? { publishedAt: serverTimestamp() } : {}),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  const cleanCategoryIds = deduplicateCategoryIds(payload.categoryIds);
  if (cleanCategoryIds.length > 0) {
    docData.categoryIds = cleanCategoryIds;
    docData.category = cleanCategoryIds[0];
  }

  if (storedFileSizeBytes && storedFileSizeBytes > 0) {
    docData.fileSizeBytes = storedFileSizeBytes;
  }

  try {
    await set(ref(rtdb, `books/${slug}`), docData);
    cachedPublishedBooks = null;
    invalidateHomeSnapshot();
    return normalizeBook(slug, {
      ...docData,
      ...(payload.published ? { publishedAt: Date.now() } : {}),
      createdAt: Date.now(),
      updatedAt: Date.now(),
    });
  } catch (err) {
    if (rawPdf.startsWith('data:application/pdf;base64,')) {
      await remove(ref(rtdb, `bookFiles/${slug}`)).catch(() => {});
    }
    handleDatabaseError(err, OperationType.CREATE, `books/${slug}`);
  }
}

export async function updateBookInFirestore(
  id: number,
  payload: Partial<BookInputPayload>
): Promise<Book> {
  let found;
  try {
    found = await findBookById(id);
  } catch (err) {
    handleDatabaseError(err, OperationType.GET, `books?id=${id}`);
  }
  if (!found) throw new Error('বইটি খুঁজে পাওয়া যায়নি।');

  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (payload.title !== undefined) updates.title = payload.title.trim().slice(0, 200);
  if (payload.author !== undefined) updates.author = payload.author.trim().slice(0, 160);
  if (payload.authorBio !== undefined) updates.authorBio = payload.authorBio.trim().slice(0, 2000);
  if (payload.description !== undefined) updates.description = payload.description.trim().slice(0, 4000);
  if (payload.copyrightNote !== undefined)
    updates.copyrightNote = payload.copyrightNote.trim().slice(0, 500);
  if (payload.pageCount !== undefined) updates.pageCount = payload.pageCount || null;
  const wasPublished = found.book.published === true;
  if (payload.published !== undefined) {
    updates.published = payload.published;
    if (payload.published === true && !wasPublished) {
      // Transition draft/unpublished -> published: assign real server timestamp
      updates.publishedAt = serverTimestamp();
    } else if (payload.published === false && wasPublished) {
      // Transition published -> unpublished: clear publishedAt
      updates.publishedAt = null;
    }
  }
  if (payload.isFeatured !== undefined) updates.isFeatured = payload.isFeatured;
  if (payload.isPopular !== undefined) updates.isPopular = payload.isPopular;
  if (payload.chapters !== undefined)
    updates.chapters = payload.chapters.filter((c) => c.title.trim()).slice(0, 100);
  if (payload.categoryIds !== undefined) {
    const cleanCategoryIds = deduplicateCategoryIds(payload.categoryIds);
    updates.categoryIds = cleanCategoryIds.length > 0 ? cleanCategoryIds : null;
    updates.category = cleanCategoryIds.length > 0 ? cleanCategoryIds[0] : null;
  }

  if (payload.coverUrl !== undefined && payload.coverUrl.trim()) {
    if (!isValidImageSource(payload.coverUrl)) {
      throw new Error('বৈধ কভার ছবি আপলোড করুন অথবা HTTPS লিংক দিন।');
    }
    const cleanCover = payload.coverUrl.trim();
    updates.coverUrl = cleanCover;
    updates.coverKey = cleanCover.startsWith('data:image/') ? `rtdb-cover:${found.key}` : cleanCover;
  }

  let shouldDeleteOldBookFile = false;
  if (payload.pdfUrl !== undefined && payload.pdfUrl.trim()) {
    const cleanPdf = payload.pdfUrl.trim();
    if (!isValidPdfSource(cleanPdf)) {
      throw new Error('বৈধ PDF ফাইল আপলোড করুন (সর্বোচ্চ ৫ MB) অথবা HTTPS লিংক দিন।');
    }
    if (cleanPdf.startsWith('data:application/pdf;base64,')) {
      const approxBytes =
        payload.fileSizeBytes && payload.fileSizeBytes > 0
          ? payload.fileSizeBytes
          : Math.round(((cleanPdf.split(',')[1] || '').length * 3) / 4);
      try {
        await set(ref(rtdb, `bookFiles/${found.key}`), {
          dataUrl: cleanPdf,
          sizeBytes: approxBytes,
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleDatabaseError(err, OperationType.WRITE, `bookFiles/${found.key}`);
      }
      const pointer = `${RTDB_PDF_POINTER_PREFIX}${found.key}`;
      updates.pdfUrl = pointer;
      updates.pdfKey = pointer;
      updates.fileSizeBytes = approxBytes;
    } else {
      updates.pdfUrl = cleanPdf;
      updates.pdfKey = cleanPdf;
      if (!isRtdbPdfPointer(cleanPdf) && isRtdbPdfPointer(found.book.pdfUrl)) {
        shouldDeleteOldBookFile = true;
        updates.fileSizeBytes = null;
      }
    }
  }

  try {
    await update(ref(rtdb, `books/${found.key}`), updates);
    if (shouldDeleteOldBookFile) {
      await remove(ref(rtdb, `bookFiles/${found.key}`)).catch(() => {});
    }
    pdfPointerCache.delete(found.key);
    cachedPublishedBooks = null;
    invalidateHomeSnapshot();
    const updatedSnap = await get(ref(rtdb, `books/${found.key}`));
    return normalizeBook(found.key, (updatedSnap.val() as Record<string, unknown>) || {});
  } catch (err) {
    handleDatabaseError(err, OperationType.UPDATE, `books/${found.key}`);
  }
}

export async function updateBookStatus(
  id: number,
  payload: { published?: boolean; isFeatured?: boolean; isPopular?: boolean }
): Promise<Book> {
  return updateBookInFirestore(id, payload);
}

export async function deleteBook(id: number): Promise<void> {
  let found;
  try {
    found = await findBookById(id);
  } catch (err) {
    handleDatabaseError(err, OperationType.GET, `books?id=${id}`);
  }
  if (!found) throw new Error('বইটি খুঁজে পাওয়া যায়নি।');
  try {
    await remove(ref(rtdb, `bookFiles/${found.key}`)).catch(() => {});
    await remove(ref(rtdb, `books/${found.key}`));
    pdfPointerCache.delete(found.key);
    cachedPublishedBooks = null;
    invalidateHomeSnapshot();
  } catch (err) {
    handleDatabaseError(err, OperationType.DELETE, `books/${found.key}`);
  }
}

// ---------------- Admin Categories (Dynamic Database Management) ----------------

export interface CategoryInputPayload {
  name: string;
  icon?: string;
  imageUrl?: string;
  color?: string;
  orderIndex?: number;
  active?: boolean;
}

function invalidateCategoryCaches(): void {
  cachedCategories = null;
  invalidateHomeSnapshot();
}

export async function fetchAdminCategories(): Promise<Category[]> {
  try {
    const snap = await get(ref(rtdb, 'categories'));
    if (!snap.exists()) return [];
    const items = sortCategories(
      toEntries(snap.val()).map(([k, v], i) => normalizeCategory(k, v, i))
    );
    cachedCategories = { data: items, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
    return items;
  } catch (err) {
    handleDatabaseError(err, OperationType.LIST, 'categories');
  }
}

export async function createCategory(payload: CategoryInputPayload): Promise<Category> {
  const cleanName = payload.name.trim().slice(0, 80);
  if (!cleanName) {
    throw new Error('বিভাগের নাম আবশ্যক।');
  }
  const cleanImage = (payload.imageUrl ?? '').trim();
  if (cleanImage && !isValidImageSource(cleanImage)) {
    throw new Error('বৈধ ছবি আপলোড করুন অথবা https:// দিয়ে শুরু হওয়া ছবির লিংক দিন।');
  }

  const existing = await fetchAdminCategories();
  const normalizedName = normalizeCategoryName(cleanName);
  if (existing.some((c) => normalizeCategoryName(c.name) === normalizedName)) {
    throw new Error(`“${cleanName}” নামে একটি বিভাগ ইতিমধ্যেই রয়েছে।`);
  }

  const existingIds = new Set(existing.map((c) => c.id));
  const id = sanitizeKey(generateUniqueCategoryId(cleanName, existingIds));
  const slug = id;
  const maxOrder = existing.reduce((max, c) => Math.max(max, c.orderIndex), -1);
  const orderIndex =
    typeof payload.orderIndex === 'number' && Number.isFinite(payload.orderIndex)
      ? Math.max(0, Math.floor(payload.orderIndex))
      : maxOrder + 1;

  const nowIso = new Date().toISOString();
  const record: Record<string, unknown> = {
    id,
    name: cleanName,
    slug,
    icon: (payload.icon ?? 'book').trim().slice(0, 40) || 'book',
    color: (payload.color ?? '#102447').trim().slice(0, 20) || '#102447',
    orderIndex,
    active: payload.active !== false,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (cleanImage) {
    record.imageUrl = cleanImage;
  }

  try {
    await set(ref(rtdb, `categories/${id}`), record);
    invalidateCategoryCaches();
    return {
      id,
      name: cleanName,
      slug,
      icon: String(record.icon),
      ...(cleanImage ? { imageUrl: cleanImage } : {}),
      color: String(record.color),
      orderIndex,
      active: Boolean(record.active),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
  } catch (err) {
    handleDatabaseError(err, OperationType.CREATE, `categories/${id}`);
  }
}

export async function updateCategory(
  id: string,
  payload: Partial<CategoryInputPayload>
): Promise<Category> {
  const safeId = sanitizeKey(id.trim());
  if (!safeId) throw new Error('বিভাগের আইডি সঠিক নয়।');

  const existing = await fetchAdminCategories();
  const current = existing.find((c) => c.id === safeId);
  if (!current) {
    throw new Error('বিভাগটি ডাটাবেসে পাওয়া যায়নি।');
  }

  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  if (payload.name !== undefined) {
    const cleanName = payload.name.trim().slice(0, 80);
    if (!cleanName) throw new Error('বিভাগের নাম খালি রাখা যাবে না।');
    const normalizedName = normalizeCategoryName(cleanName);
    const duplicate = existing.find(
      (c) => c.id !== safeId && normalizeCategoryName(c.name) === normalizedName
    );
    if (duplicate) {
      throw new Error(`“${cleanName}” নামে অন্য একটি বিভাগ ইতিমধ্যেই রয়েছে।`);
    }
    updates.name = cleanName;
  }

  if (payload.icon !== undefined) {
    updates.icon = payload.icon.trim().slice(0, 40) || 'book';
  }
  if (payload.color !== undefined) {
    updates.color = payload.color.trim().slice(0, 20) || '#102447';
  }
  if (payload.imageUrl !== undefined) {
    const cleanImg = payload.imageUrl.trim();
    if (cleanImg && !isValidImageSource(cleanImg)) {
      throw new Error('বৈধ ছবি আপলোড করুন অথবা https:// দিয়ে শুরু হওয়া ছবির লিংক দিন।');
    }
    updates.imageUrl = cleanImg || null;
  }
  if (payload.orderIndex !== undefined && Number.isFinite(payload.orderIndex)) {
    updates.orderIndex = Math.max(0, Math.floor(payload.orderIndex));
  }
  if (payload.active !== undefined) {
    updates.active = Boolean(payload.active);
  }

  try {
    await update(ref(rtdb, `categories/${safeId}`), updates);
    invalidateCategoryCaches();
    const fresh = await get(ref(rtdb, `categories/${safeId}`));
    return normalizeCategory(
      safeId,
      (fresh.val() as Record<string, unknown>) || { ...current, ...updates }
    );
  } catch (err) {
    handleDatabaseError(err, OperationType.UPDATE, `categories/${safeId}`);
  }
}

export async function toggleCategoryActive(id: string, active: boolean): Promise<Category> {
  return updateCategory(id, { active });
}

export async function reorderCategories(orderedIds: string[]): Promise<void> {
  const multiUpdate: Record<string, unknown> = {};
  orderedIds.forEach((id, idx) => {
    const safeId = sanitizeKey(id.trim());
    if (!safeId) return;
    multiUpdate[`categories/${safeId}/orderIndex`] = idx;
    multiUpdate[`categories/${safeId}/updatedAt`] = serverTimestamp();
  });
  if (Object.keys(multiUpdate).length === 0) return;
  try {
    await update(ref(rtdb), multiUpdate);
    invalidateCategoryCaches();
  } catch (err) {
    handleDatabaseError(err, OperationType.UPDATE, 'categories');
  }
}

/**
 * Safely deletes a category WITHOUT ever deleting any books or bookFiles.
 * Strips the deleted category ID from affected books' `categoryIds` (and matching legacy `category`).
 */
export async function deleteCategory(id: string): Promise<{ updatedBooksCount: number }> {
  const safeId = sanitizeKey(id.trim());
  if (!safeId) throw new Error('বিভাগের আইডি সঠিক নয়।');

  let updatedBooksCount = 0;
  try {
    // 1. Delete the category node itself
    await remove(ref(rtdb, `categories/${safeId}`));

    // 2. Cleanly detach this category ID from books (NEVER deleting any book or bookFile)
    const booksSnap = await get(ref(rtdb, 'books')).catch(() => null);
    if (booksSnap?.exists()) {
      const patch: Record<string, unknown> = {};
      for (const [bookKey, rawBook] of toEntries(booksSnap.val())) {
        const rawIds = Array.isArray(rawBook.categoryIds)
          ? rawBook.categoryIds
          : rawBook.categoryIds && typeof rawBook.categoryIds === 'object'
            ? Object.values(rawBook.categoryIds as Record<string, unknown>)
            : [];
        const currentIds = deduplicateCategoryIds(rawIds);
        const hadInArray = currentIds.includes(safeId);
        const legacyMatches =
          typeof rawBook.category === 'string' && rawBook.category.trim() === safeId;

        if (hadInArray || legacyMatches) {
          const nextIds = currentIds.filter((cid) => cid !== safeId);
          patch[`books/${bookKey}/categoryIds`] = nextIds.length > 0 ? nextIds : null;
          if (legacyMatches) {
            patch[`books/${bookKey}/category`] = nextIds.length > 0 ? nextIds[0] : null;
          }
          patch[`books/${bookKey}/updatedAt`] = serverTimestamp();
          updatedBooksCount += 1;
        }
      }
      if (Object.keys(patch).length > 0) {
        await update(ref(rtdb), patch);
        cachedPublishedBooks = null;
      }
    }

    invalidateCategoryCaches();
    return { updatedBooksCount };
  } catch (err) {
    handleDatabaseError(err, OperationType.DELETE, `categories/${safeId}`);
  }
}

/**
 * Optional one-click non-destructive starter import for Admin Panel when starting fresh.
 * Skips any category whose normalized name or ID already exists.
 */
export async function importStarterCategories(): Promise<{ added: number; categories: Category[] }> {
  const existing = await fetchAdminCategories();
  const existingNames = new Set(existing.map((c) => normalizeCategoryName(c.name)));
  const existingIds = new Set(existing.map((c) => c.id));
  let nextOrder = existing.reduce((max, c) => Math.max(max, c.orderIndex), -1) + 1;

  const multiUpdate: Record<string, unknown> = {};
  let added = 0;

  for (const tpl of STARTER_CATEGORY_TEMPLATES) {
    if (existingNames.has(normalizeCategoryName(tpl.name)) || existingIds.has(tpl.id)) {
      continue;
    }
    multiUpdate[`categories/${tpl.id}`] = {
      id: tpl.id,
      name: tpl.name,
      slug: tpl.slug,
      icon: tpl.icon,
      color: tpl.color,
      orderIndex: nextOrder,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    nextOrder += 1;
    added += 1;
  }

  if (added > 0) {
    try {
      await update(ref(rtdb), multiUpdate);
      invalidateCategoryCaches();
    } catch (err) {
      handleDatabaseError(err, OperationType.WRITE, 'categories');
    }
  }

  const fresh = await fetchAdminCategories();
  return { added, categories: fresh };
}

// ---------------- Admin Homepage & Banners ----------------

export async function fetchAdminHomepage(): Promise<{
  banners: BannerItem[];
  sections: HomepageSectionConfig[];
}> {
  try {
    const [bannersSnap, sectionsSnap] = await Promise.all([
      get(ref(rtdb, 'banners')),
      get(ref(rtdb, 'settings/homepage')),
    ]);

    const banners = bannersSnap.exists()
      ? toEntries(bannersSnap.val())
          .map(([k, v], idx) => normalizeBanner(k, v, idx))
          .sort((a, b) => a.orderIndex - b.orderIndex)
      : [];

    const rawSections = sectionsSnap.exists()
      ? toArray<HomepageSectionConfig>((sectionsSnap.val() as Record<string, unknown>)?.sections)
      : [];
    const sections: HomepageSectionConfig[] =
      rawSections.length > 0
        ? (() => {
            const valid = rawSections.filter((s) => s && typeof s.id === 'string');
            const seen = new Set(valid.map((s) => s.id));
            const merged = [...valid];
            for (const def of DEFAULT_HOMEPAGE_SECTIONS) {
              if (!seen.has(def.id)) merged.push(def);
            }
            return merged.sort((a, b) => a.orderIndex - b.orderIndex);
          })()
        : DEFAULT_HOMEPAGE_SECTIONS;

    return { banners, sections };
  } catch (err) {
    handleDatabaseError(err, OperationType.LIST, 'banners');
  }
}

export async function saveHomepageSections(
  sections: HomepageSectionConfig[]
): Promise<HomepageSectionConfig[]> {
  try {
    const cleaned = sections.map((s, idx) => ({
      id: s.id,
      label: s.label,
      visible: Boolean(s.visible),
      orderIndex: idx,
    }));
    await set(ref(rtdb, 'settings/homepage'), {
      sections: cleaned,
      updatedAt: serverTimestamp(),
    });
    cachedSections = { data: cleaned, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
    invalidateHomeSnapshot();
    return cleaned;
  } catch (err) {
    handleDatabaseError(err, OperationType.WRITE, 'settings/homepage');
  }
}

async function findBannerEntryById(id: number): Promise<{ key: string; data: Record<string, unknown> } | null> {
  const q = query(ref(rtdb, 'banners'), orderByChild('id'), equalTo(id));
  const snap = await get(q);
  if (snap.exists()) {
    const first = toEntries(snap.val())[0];
    if (first) return { key: first[0], data: first[1] };
  }
  const directSnap = await get(ref(rtdb, `banners/banner-${id}`));
  if (directSnap.exists() && typeof directSnap.val() === 'object' && directSnap.val() !== null) {
    return { key: `banner-${id}`, data: directSnap.val() as Record<string, unknown> };
  }
  return null;
}

export async function createBannerFromData(payload: {
  title?: string;
  subtitle?: string;
  ctaLabel?: string;
  ctaUrl?: string;
  imageUrl?: string;
  imageOnly?: boolean;
  active?: boolean;
  orderIndex: number;
  clientId?: number;
}): Promise<BannerItem> {
  const imageOnly = payload.imageOnly === true;
  const safeImg = (payload.imageUrl ?? '').trim();
  if (imageOnly && !safeImg) {
    throw new Error('অনুগ্রহ করে একটি ব্যানার ছবি আপলোড করুন অথবা ছবির লিংক দিন।');
  }
  if (safeImg && !isValidImageSource(safeImg)) {
    throw new Error('ব্যানার ছবি আপলোড করুন অথবা বৈধ HTTPS ছবির লিংক দিন।');
  }

  // Always persist a non-empty title string so existing Firebase RTDB validation rules pass cleanly
  const rawTitle = (payload.title ?? '').trim().slice(0, 140);
  const cleanTitle = imageOnly ? rawTitle || 'ব্যানার' : rawTitle;
  if (!cleanTitle) throw new Error('ব্যানারের শিরোনাম আবশ্যক।');

  const rawCtaUrl = (payload.ctaUrl ?? '').trim();
  if (rawCtaUrl && !isValidOptionalLinkUrl(rawCtaUrl)) {
    throw new Error('Redirect Link সঠিক নয়। /explore অথবা https:// দিয়ে শুরু হওয়া লিংক দিন।');
  }
  const cleanCtaUrl = rawCtaUrl ? sanitizeLinkUrl(rawCtaUrl) : '';

  const id =
    typeof payload.clientId === 'number' && Number.isFinite(payload.clientId) && payload.clientId > 0
      ? payload.clientId
      : Date.now();
  const docId = `banner-${id}`;
  const banner: BannerItem = {
    id,
    title: cleanTitle,
    subtitle: imageOnly ? '' : (payload.subtitle ?? '').trim().slice(0, 260),
    ctaLabel: imageOnly
      ? ''
      : cleanCtaUrl
        ? (payload.ctaLabel ?? '').trim().slice(0, 60) || 'বই দেখুন'
        : (payload.ctaLabel ?? '').trim().slice(0, 60),
    ctaUrl: cleanCtaUrl,
    imageUrl: safeImg,
    imageOnly,
    active: payload.active !== false,
    orderIndex: Number.isFinite(payload.orderIndex) ? Math.max(0, Math.floor(payload.orderIndex)) : 0,
  };
  try {
    await set(ref(rtdb, `banners/${docId}`), {
      ...banner,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    cachedBanners = null;
    invalidateHomeSnapshot();
    return banner;
  } catch (err) {
    handleDatabaseError(err, OperationType.CREATE, `banners/${docId}`);
  }
}

export async function updateBanner(
  id: number,
  payload: Partial<BannerItem>
): Promise<BannerItem> {
  let found;
  try {
    found = await findBannerEntryById(id);
  } catch (err) {
    handleDatabaseError(err, OperationType.GET, `banners?id=${id}`);
  }
  if (!found) throw new Error('ব্যানারটি ডাটাবেসে পাওয়া যায়নি। পেজ রিফ্রেশ করে আবার চেষ্টা করুন।');

  const updates: Record<string, unknown> = {
    updatedAt: serverTimestamp(),
  };

  const nextImageOnly =
    payload.imageOnly !== undefined ? Boolean(payload.imageOnly) : found.data.imageOnly === true;

  if (payload.imageOnly !== undefined) {
    updates.imageOnly = nextImageOnly;
  }
  if (payload.title !== undefined) {
    const rawTitle = payload.title.trim().slice(0, 140);
    const cleanTitle = nextImageOnly ? rawTitle || 'ব্যানার' : rawTitle;
    if (!cleanTitle) throw new Error('ব্যানারের শিরোনাম খালি রাখা যাবে না।');
    updates.title = cleanTitle;
  } else if (nextImageOnly && (!found.data.title || !String(found.data.title).trim())) {
    updates.title = 'ব্যানার';
  }
  if (payload.subtitle !== undefined) {
    updates.subtitle = nextImageOnly ? '' : payload.subtitle.trim().slice(0, 260);
  }
  if (payload.ctaLabel !== undefined) {
    updates.ctaLabel = nextImageOnly ? '' : payload.ctaLabel.trim().slice(0, 60);
  }
  if (payload.ctaUrl !== undefined) {
    const rawCtaUrl = payload.ctaUrl.trim();
    if (rawCtaUrl && !isValidOptionalLinkUrl(rawCtaUrl)) {
      throw new Error('Redirect Link সঠিক নয়। /explore অথবা https:// দিয়ে শুরু হওয়া লিংক দিন।');
    }
    updates.ctaUrl = rawCtaUrl ? sanitizeLinkUrl(rawCtaUrl) : '';
  }
  if (payload.imageUrl !== undefined) {
    const safeImg = payload.imageUrl.trim();
    if (nextImageOnly && !safeImg) {
      throw new Error('ইমেজ ব্যানারের জন্য ছবি আবশ্যক।');
    }
    if (safeImg && !isValidImageSource(safeImg)) {
      throw new Error('ব্যানার ছবি আপলোড করুন অথবা বৈধ HTTPS ছবির লিংক দিন।');
    }
    updates.imageUrl = safeImg;
  }
  if (payload.active !== undefined) {
    updates.active = Boolean(payload.active);
  }
  if (payload.orderIndex !== undefined && Number.isFinite(payload.orderIndex)) {
    updates.orderIndex = Math.max(0, Math.floor(payload.orderIndex));
  }

  try {
    await update(ref(rtdb, `banners/${found.key}`), updates);
    cachedBanners = null;
    invalidateHomeSnapshot();
    const fresh = await get(ref(rtdb, `banners/${found.key}`));
    return normalizeBanner(found.key, (fresh.val() as Record<string, unknown>) || { ...found.data, ...updates });
  } catch (err) {
    handleDatabaseError(err, OperationType.UPDATE, `banners/${found.key}`);
  }
}

export async function deleteBanner(id: number): Promise<void> {
  let found;
  try {
    found = await findBannerEntryById(id);
  } catch (err) {
    handleDatabaseError(err, OperationType.GET, `banners?id=${id}`);
  }
  if (!found) throw new Error('ব্যানারটি ডাটাবেসে পাওয়া যায়নি।');
  try {
    await remove(ref(rtdb, `banners/${found.key}`));
    cachedBanners = null;
    invalidateHomeSnapshot();
  } catch (err) {
    handleDatabaseError(err, OperationType.DELETE, `banners/${found.key}`);
  }
}

// ---------------- Admin Users ----------------

export interface AdminUserRow extends ReaderUser {
  lastActiveAt: string;
  uid?: string;
}

export async function fetchAdminUsers(): Promise<AdminUserRow[]> {
  try {
    const snap = await get(ref(rtdb, 'users'));
    if (!snap.exists()) return [];
    return toEntries(snap.val())
      .map(([uid, data]) => ({
        uid,
        id: numericIdFromUid(uid),
        name: typeof data.name === 'string' ? data.name : 'পাঠক',
        email: typeof data.email === 'string' ? data.email : '',
        role: (data.role === 'admin' ? 'admin' : 'reader') as 'reader' | 'admin',
        status: (data.status === 'blocked' ? 'blocked' : 'active') as 'active' | 'blocked',
        createdAt: toIsoString(data.createdAt),
        lastActiveAt: toIsoString(data.lastActiveAt || data.createdAt),
      }))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    handleDatabaseError(err, OperationType.LIST, 'users');
  }
}

export async function updateAdminUserStatus(
  id: number,
  payload: { status?: 'active' | 'blocked'; role?: 'reader' | 'admin' }
): Promise<ReaderUser> {
  try {
    const snap = await get(ref(rtdb, 'users'));
    const match = snap.exists()
      ? toEntries(snap.val()).find(([uid]) => numericIdFromUid(uid) === id)
      : undefined;
    if (!match) throw new Error('ব্যবহারকারী পাওয়া যায়নি।');
    const [uid] = match;
    await update(ref(rtdb, `users/${uid}`), {
      ...(payload.status ? { status: payload.status } : {}),
      ...(payload.role ? { role: payload.role } : {}),
      updatedAt: serverTimestamp(),
    });
    const fresh = await get(ref(rtdb, `users/${uid}`));
    const data = (fresh.val() as Record<string, unknown>) || {};
    return {
      id: numericIdFromUid(uid),
      name: typeof data.name === 'string' ? data.name : 'পাঠক',
      email: typeof data.email === 'string' ? data.email : '',
      role: data.role === 'admin' ? 'admin' : 'reader',
      status: data.status === 'blocked' ? 'blocked' : 'active',
      createdAt: toIsoString(data.createdAt),
    };
  } catch (err) {
    handleDatabaseError(err, OperationType.UPDATE, 'users');
  }
}

// ---------------- Admin Ads & Notifications ----------------

export async function fetchAdminAds(): Promise<AdSlotConfig> {
  try {
    const snap = await get(ref(rtdb, 'settings/ads'));
    if (!snap.exists()) return DEFAULT_ADS_CONFIG;
    return normalizeAdsConfig(snap.val());
  } catch (err) {
    handleDatabaseError(err, OperationType.GET, 'settings/ads');
  }
}

export async function updateAdminAds(ads: AdSlotConfig): Promise<AdSlotConfig> {
  const nowIso = new Date().toISOString();
  const sanitizedItems: AdvertisementItem[] = (ads.items ?? []).map((item, idx) => {
    const cleanImg = (item.imageUrl ?? '').trim();
    const cleanUrl = (item.destinationUrl ?? '').trim();
    if (!isValidImageSource(cleanImg)) {
      throw new Error('বিজ্ঞাপনের বৈধ ইমেজ আপলোড করুন।');
    }
    if (!isSafeHttpUrl(cleanUrl)) {
      throw new Error('বিজ্ঞাপনের Destination URL অবশ্যই http:// বা https:// দিয়ে শুরু হতে হবে।');
    }
    return {
      id: item.id?.trim() || `ad-${Date.now()}-${idx}`,
      imageUrl: cleanImg,
      destinationUrl: cleanUrl,
      active: item.active !== false,
      orderIndex: idx,
      createdAt: item.createdAt || nowIso,
      updatedAt: item.updatedAt || nowIso,
    };
  });

  const payload: AdSlotConfig = {
    enabled: Boolean(ads.enabled),
    homeBelowBanner: Boolean(ads.homeBelowBanner),
    homeMidFeed: Boolean(ads.homeMidFeed),
    exploreFeed: Boolean(ads.exploreFeed),
    bookDetailsBottom: Boolean(ads.bookDetailsBottom),
    items: sanitizedItems,
  };

  try {
    await set(ref(rtdb, 'settings/ads'), {
      ...payload,
      updatedAt: serverTimestamp(),
    });
    cachedAds = { data: payload, expiresAt: Date.now() + PUBLIC_CACHE_TTL_MS };
    invalidateHomeSnapshot();
    return payload;
  } catch (err) {
    handleDatabaseError(err, OperationType.WRITE, 'settings/ads');
  }
}

export async function fetchAdminNotifications(): Promise<AppNotification[]> {
  try {
    const snap = await get(ref(rtdb, 'notifications'));
    if (!snap.exists()) return [];
    return toEntries(snap.val())
      .map(([k, v]) => normalizeNotification(k, v))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    handleDatabaseError(err, OperationType.LIST, 'notifications');
  }
}

export async function createNotification(
  title: string,
  message: string
): Promise<AppNotification> {
  const id = Date.now();
  const docId = `notif-${id}`;
  const item: AppNotification = {
    id,
    title: title.trim().slice(0, 140),
    message: message.trim().slice(0, 600),
    active: true,
    createdAt: new Date().toISOString(),
  };
  try {
    await set(ref(rtdb, `notifications/${docId}`), {
      ...item,
      createdAt: serverTimestamp(),
    });
    cachedNotifications = null;
    invalidateHomeSnapshot();
    return item;
  } catch (err) {
    handleDatabaseError(err, OperationType.CREATE, `notifications/${docId}`);
  }
}

export async function deleteNotification(id: number): Promise<void> {
  let first;
  try {
    const q = query(ref(rtdb, 'notifications'), orderByChild('id'), equalTo(id));
    const snap = await get(q);
    first = snap.exists() ? toEntries(snap.val())[0] : null;
  } catch (err) {
    handleDatabaseError(err, OperationType.GET, `notifications?id=${id}`);
  }
  if (!first) throw new Error('নোটিফিকেশন পাওয়া যায়নি।');
  try {
    await remove(ref(rtdb, `notifications/${first[0]}`));
    cachedNotifications = null;
    invalidateHomeSnapshot();
  } catch (err) {
    handleDatabaseError(err, OperationType.DELETE, `notifications/${first[0]}`);
  }
}

// ---------------- Admin Settings ----------------

export async function fetchAdminSettings(): Promise<SiteSettings> {
  return fetchSiteSettings();
}

export async function updateAdminSettingsData(data: Partial<SiteSettings>): Promise<SiteSettings> {
  if (data.siteLogoUrl && data.siteLogoUrl.trim() && !isValidImageSource(data.siteLogoUrl)) {
    throw new Error('লোগো ছবি আপলোড করুন অথবা বৈধ HTTPS ছবির লিংক দিন।');
  }
  const merged: SiteSettings = {
    siteName: (data.siteName ?? DEFAULT_SITE_SETTINGS.siteName).trim() || DEFAULT_SITE_SETTINGS.siteName,
    siteLogoUrl: (data.siteLogoUrl ?? DEFAULT_SITE_SETTINGS.siteLogoUrl).trim(),
    contactEmail: (data.contactEmail ?? DEFAULT_SITE_SETTINGS.contactEmail).trim(),
    facebookUrl: sanitizeLinkUrl(data.facebookUrl ?? DEFAULT_SITE_SETTINGS.facebookUrl),
    youtubeUrl: sanitizeLinkUrl(data.youtubeUrl ?? DEFAULT_SITE_SETTINGS.youtubeUrl),
    twitterUrl: sanitizeLinkUrl(data.twitterUrl ?? DEFAULT_SITE_SETTINGS.twitterUrl),
    footerTagline: (data.footerTagline ?? DEFAULT_SITE_SETTINGS.footerTagline).trim(),
    primaryColor: data.primaryColor || DEFAULT_SITE_SETTINGS.primaryColor,
    seoDescription: (data.seoDescription ?? DEFAULT_SITE_SETTINGS.seoDescription ?? '').trim(),
    privacyPolicy: (data.privacyPolicy ?? DEFAULT_SITE_SETTINGS.privacyPolicy ?? '').trim(),
    termsText: (data.termsText ?? DEFAULT_SITE_SETTINGS.termsText ?? '').trim(),
    maintenanceMode: Boolean(data.maintenanceMode),
  };
  try {
    await set(ref(rtdb, 'settings/site'), {
      ...merged,
      updatedAt: serverTimestamp(),
    });
    cachedSiteSettings = merged;
    return merged;
  } catch (err) {
    handleDatabaseError(err, OperationType.WRITE, 'settings/site');
  }
}

// ---------------- App Version & Release History ----------------

const RELEASE_NOTE_KEYS: Array<keyof ReleaseNotesCategories> = [
  'features',
  'improvements',
  'bugFixes',
  'uiChanges',
  'securityUpdates',
];

function normalizeReleaseNotesList(raw: unknown): LocalizedReleaseNote[] {
  const arr = toArray<unknown>(raw);
  const out: LocalizedReleaseNote[] = [];
  for (const entry of arr) {
    if (!entry || typeof entry !== 'object') continue;
    const rec = entry as Record<string, unknown>;
    const bn = typeof rec.bn === 'string' ? rec.bn.trim().slice(0, 400) : '';
    const en = typeof rec.en === 'string' ? rec.en.trim().slice(0, 400) : '';
    if (!bn && !en) continue;
    out.push({ bn, en });
  }
  return out;
}

function normalizeReleaseNotes(raw: unknown): ReleaseNotesCategories {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const cleaned: ReleaseNotesCategories = {};
  for (const key of RELEASE_NOTE_KEYS) {
    const items = normalizeReleaseNotesList(obj[key]);
    if (items.length > 0) {
      cleaned[key] = items;
    }
  }
  return cleaned;
}

function sanitizeReleaseNotesForWrite(notes: ReleaseNotesCategories): ReleaseNotesCategories {
  return normalizeReleaseNotes(notes);
}

function normalizeAppRelease(id: string, data: Record<string, unknown>): AppReleaseRecord | null {
  const version = typeof data.version === 'string' ? data.version.trim().replace(/^v/i, '') : '';
  const rawReleasedAt = data.releasedAt;
  const releasedMs =
    typeof rawReleasedAt === 'number' && Number.isFinite(rawReleasedAt) && rawReleasedAt > 0
      ? rawReleasedAt
      : typeof rawReleasedAt === 'string'
        ? new Date(rawReleasedAt).getTime()
        : 0;
  if (!version || !Number.isFinite(releasedMs) || releasedMs <= 0) return null;

  const updatedRaw = data.updatedAt;
  const updatedAt =
    typeof updatedRaw === 'number' && Number.isFinite(updatedRaw) && updatedRaw > 0
      ? new Date(updatedRaw).toISOString()
      : undefined;

  return {
    id,
    version,
    releasedAt: new Date(releasedMs).toISOString(),
    notes: normalizeReleaseNotes(data.notes),
    ...(updatedAt ? { updatedAt } : {}),
  };
}

export function getCurrentBuildVersion(): string {
  const raw =
    typeof __APP_VERSION__ === 'string' && __APP_VERSION__.trim() ? __APP_VERSION__.trim() : '1.0.0';
  return raw.replace(/^v/i, '');
}

export function getCurrentBuildTime(): string {
  return typeof __APP_BUILD_TIME__ === 'string' && __APP_BUILD_TIME__.trim()
    ? __APP_BUILD_TIME__.trim()
    : new Date().toISOString();
}

export function getCurrentBuildId(): string {
  return typeof __APP_BUILD_ID__ === 'string' && __APP_BUILD_ID__.trim()
    ? __APP_BUILD_ID__.trim()
    : '';
}

function getAutoBuildNotes(): string[] {
  return Array.isArray(__APP_AUTO_NOTES__)
    ? __APP_AUTO_NOTES__.filter((n): n is string => typeof n === 'string' && n.trim().length > 0)
    : [];
}

export function compareSemver(a: string, b: string): number {
  const cleanA = a
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  const cleanB = b
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((n) => parseInt(n, 10) || 0);
  const len = Math.max(cleanA.length, cleanB.length, 3);
  for (let i = 0; i < len; i += 1) {
    const va = cleanA[i] ?? 0;
    const vb = cleanB[i] ?? 0;
    if (va !== vb) return va - vb;
  }
  return 0;
}

function normalizeAndSortReleases(rawVal: unknown): AppReleaseRecord[] {
  const entries = toEntries(rawVal);
  const releases: AppReleaseRecord[] = [];
  for (const [id, raw] of entries) {
    const normalized = normalizeAppRelease(id, raw);
    if (normalized) releases.push(normalized);
  }
  return releases.sort((a, b) => {
    const cmp = compareSemver(b.version, a.version);
    if (cmp !== 0) return cmp;
    return new Date(b.releasedAt).getTime() - new Date(a.releasedAt).getTime();
  });
}

/**
 * Merges live Firebase RTDB releases with bundled changelog entries.
 * Automatically updates build date/time on every deploy and synthesizes an entry
 * for any new build version that does not yet have manual notes in code or Firebase.
 */
export function mergeAppReleases(remote: AppReleaseRecord[]): AppReleaseRecord[] {
  const byVersion = new Map<string, AppReleaseRecord>();
  const currentVersion = getCurrentBuildVersion();
  const currentKey = currentVersion.toLowerCase();
  const buildTime = getCurrentBuildTime();
  const buildMs = new Date(buildTime).getTime();

  for (const rel of BUNDLED_APP_RELEASES) {
    const key = rel.version.trim().replace(/^v/i, '').toLowerCase();
    const relMs = new Date(rel.releasedAt).getTime();
    const autoRefreshed =
      key === currentKey && Number.isFinite(buildMs) && buildMs > relMs
        ? { ...rel, releasedAt: buildTime }
        : rel;
    byVersion.set(key, autoRefreshed);
  }
  for (const rel of remote) {
    const key = rel.version.trim().replace(/^v/i, '').toLowerCase();
    byVersion.set(key, rel);
  }

  if (!byVersion.has(currentKey)) {
    const autoNotes = getAutoBuildNotes();
    byVersion.set(currentKey, {
      id: `auto-v${currentVersion}`,
      version: currentVersion,
      releasedAt: buildTime,
      notes: {
        improvements:
          autoNotes.length > 0
            ? autoNotes.map((line) => ({ bn: line, en: line }))
            : [
                {
                  bn: 'সর্বশেষ আপডেট, পারফরম্যান্স ও নিরাপত্তা উন্নতি স্বয়ংক্রিয়ভাবে যুক্ত করা হয়েছে।',
                  en: 'Latest updates, performance, and stability improvements applied automatically.',
                },
              ],
      },
    });
  }

  return Array.from(byVersion.values()).sort((a, b) => {
    const cmp = compareSemver(b.version, a.version);
    if (cmp !== 0) return cmp;
    return new Date(b.releasedAt).getTime() - new Date(a.releasedAt).getTime();
  });
}

export async function fetchAppReleases(): Promise<AppReleaseRecord[]> {
  const snap = await get(ref(rtdb, 'appReleases'));
  if (!snap.exists()) return [];
  return normalizeAndSortReleases(snap.val());
}

export function subscribeAppReleases(
  onData: (releases: AppReleaseRecord[]) => void,
  onError?: (err: unknown) => void
): () => void {
  const releasesRef = ref(rtdb, 'appReleases');
  return onValue(
    releasesRef,
    (snap) => {
      onData(snap.exists() ? normalizeAndSortReleases(snap.val()) : []);
    },
    (err) => {
      if (onError) onError(err);
    }
  );
}

export async function publishAppRelease(payload: {
  version: string;
  notes: ReleaseNotesCategories;
}): Promise<AppReleaseRecord> {
  const cleanVersion = payload.version.trim().replace(/^v/i, '');
  if (!/^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$/.test(cleanVersion)) {
    throw new Error('সঠিক ভার্সন নম্বর লিখুন (যেমন: 1.0.0 অথবা 1.2.0)।');
  }
  const cleanNotes = sanitizeReleaseNotesForWrite(payload.notes);
  const key = sanitizeKey(`v-${cleanVersion}-${Date.now()}`);
  const record: Record<string, unknown> = {
    version: cleanVersion.slice(0, 40),
    releasedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (Object.keys(cleanNotes).length > 0) {
    record.notes = cleanNotes;
  }

  try {
    await set(ref(rtdb, `appReleases/${key}`), record);
    const saved = await get(ref(rtdb, `appReleases/${key}`));
    const normalized = saved.exists()
      ? normalizeAppRelease(key, (saved.val() as Record<string, unknown>) || {})
      : null;
    if (!normalized) {
      throw new Error('রিলিজ রেকর্ড সংরক্ষণ যাচাই করা যায়নি।');
    }
    return normalized;
  } catch (err) {
    handleDatabaseError(err, OperationType.CREATE, `appReleases/${key}`);
  }
}

export async function updateAppReleaseNotes(
  releaseId: string,
  notes: ReleaseNotesCategories
): Promise<AppReleaseRecord> {
  const cleanNotes = sanitizeReleaseNotesForWrite(notes);
  const updates: Record<string, unknown> = {
    notes: Object.keys(cleanNotes).length > 0 ? cleanNotes : null,
    updatedAt: serverTimestamp(),
  };
  try {
    await update(ref(rtdb, `appReleases/${releaseId}`), updates);
    const saved = await get(ref(rtdb, `appReleases/${releaseId}`));
    const normalized = saved.exists()
      ? normalizeAppRelease(releaseId, (saved.val() as Record<string, unknown>) || {})
      : null;
    if (!normalized) {
      throw new Error('রিলিজ রেকর্ড খুঁজে পাওয়া যায়নি।');
    }
    return normalized;
  } catch (err) {
    handleDatabaseError(err, OperationType.UPDATE, `appReleases/${releaseId}`);
  }
}

export async function deleteAppRelease(releaseId: string): Promise<void> {
  try {
    await remove(ref(rtdb, `appReleases/${releaseId}`));
  } catch (err) {
    handleDatabaseError(err, OperationType.DELETE, `appReleases/${releaseId}`);
  }
}

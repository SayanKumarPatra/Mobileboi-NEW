import type {
  AdSlotConfig,
  AdminAuthStatus,
  AdminBooksResponse,
  AdminUser,
  AppNotification,
  BannerItem,
  Book,
  BooksListResponse,
  DownloadRecord,
  HomeDataResponse,
  HomepageSectionConfig,
  ReaderUser,
  ReadingProgressItem,
  SiteSettings,
  SortOrder,
} from '../types/index.ts';

const NON_JSON_ERROR =
  'এই হোস্টিংয়ে ব্যাকএন্ড API (/api) সংযুক্ত নেই। দয়া করে সার্ভার বা ব্যাকএন্ড কনফিগার করুন।';

async function safeJson<T>(res: Response): Promise<T> {
  const contentType = res.headers.get('content-type') || '';
  const text = await res.text();
  const trimmed = text.trimStart();
  if (
    contentType.includes('text/html') ||
    trimmed.startsWith('<!doctype') ||
    trimmed.startsWith('<!DOCTYPE') ||
    trimmed.startsWith('<html')
  ) {
    throw new Error(NON_JSON_ERROR);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new Error('সার্ভারের উত্তর সঠিকভাবে পড়া যায়নি। আবার চেষ্টা করুন।');
  }
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = await safeJson<{ error?: string }>(res);
    if (data?.error) return data.error;
  } catch (err) {
    if (err instanceof Error && err.message === NON_JSON_ERROR) {
      return err.message;
    }
  }
  return 'অনুরোধটি সম্পন্ন করা যায়নি। আবার চেষ্টা করুন।';
}

const DEFAULT_HEADERS = {
  'X-Requested-With': 'MobileBoi',
};

// ---------------- Public ----------------

export async function fetchSiteSettings(): Promise<SiteSettings> {
  const res = await fetch('/api/settings', { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  return safeJson<SiteSettings>(res);
}

export async function fetchHomeData(): Promise<HomeDataResponse> {
  const res = await fetch('/api/home', { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  return safeJson<HomeDataResponse>(res);
}

export async function fetchPublicBooks(params: {
  q?: string;
  sort?: SortOrder;
  featured?: boolean;
  popular?: boolean;
  page?: number;
  limit?: number;
} = {}): Promise<BooksListResponse> {
  const search = new URLSearchParams();
  if (params.q) search.set('q', params.q);
  if (params.sort) search.set('sort', params.sort);
  if (params.featured) search.set('featured', 'true');
  if (params.popular) search.set('popular', 'true');
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));
  const qs = search.toString();
  const res = await fetch(`/api/books${qs ? `?${qs}` : ''}`, { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  return safeJson<BooksListResponse>(res);
}

export async function fetchPublicBookDetail(
  slug: string
): Promise<{ book: Book; related: Book[] }> {
  const res = await fetch(`/api/books/${encodeURIComponent(slug)}`, { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  return safeJson<{ book: Book; related: Book[] }>(res);
}

export async function fetchPublicBookBySlug(slug: string): Promise<Book> {
  const { book } = await fetchPublicBookDetail(slug);
  return book;
}

export async function fetchNotifications(): Promise<AppNotification[]> {
  try {
    const res = await fetch('/api/notifications', { credentials: 'include' });
    if (!res.ok) return [];
    const data = await safeJson<{ notifications: AppNotification[] }>(res);
    return data.notifications;
  } catch {
    return [];
  }
}

// ---------------- Reader Auth & Library Sync ----------------

export interface ReaderMeResponse {
  authenticated: boolean;
  user: ReaderUser | null;
  savedSlugs?: string[];
  readingHistory?: ReadingProgressItem[];
  downloads?: DownloadRecord[];
}

export async function fetchReaderMe(): Promise<ReaderMeResponse> {
  try {
    const res = await fetch('/api/auth/me', { credentials: 'include' });
    if (!res.ok) return { authenticated: false, user: null };
    return await safeJson<ReaderMeResponse>(res);
  } catch {
    return { authenticated: false, user: null };
  }
}

export async function registerReader(
  name: string,
  email: string,
  password: string
): Promise<ReaderUser> {
  const res = await fetch('/api/auth/register', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify({ name, email, password }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ user: ReaderUser }>(res);
  return data.user;
}

export async function loginReader(email: string, password: string): Promise<ReaderUser> {
  const res = await fetch('/api/auth/login', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ user: ReaderUser }>(res);
  return data.user;
}

export async function logoutReader(): Promise<void> {
  await fetch('/api/auth/logout', {
    method: 'POST',
    credentials: 'include',
    headers: DEFAULT_HEADERS,
  });
}

export async function requestPasswordHelp(email: string): Promise<string> {
  const res = await fetch('/api/auth/forgot', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify({ email }),
  });
  const data = await safeJson<{ message?: string }>(res);
  return data.message || 'সাপোর্ট ইমেইলে যোগাযোগ করুন।';
}

export async function updateReaderProfile(name: string): Promise<ReaderUser> {
  const res = await fetch('/api/auth/profile', {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify({ name }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ user: ReaderUser }>(res);
  return data.user;
}

export async function syncReaderLibrary(payload: {
  savedSlugs: string[];
  readingHistory: ReadingProgressItem[];
  downloads: DownloadRecord[];
}): Promise<void> {
  await fetch('/api/user/library/sync', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify(payload),
  }).catch(() => {});
}

// ---------------- Admin Auth ----------------

export async function fetchAdminMe(): Promise<AdminAuthStatus> {
  try {
    const res = await fetch('/api/admin/me', { credentials: 'include' });
    if (!res.ok) return { authenticated: false, needsSetup: false, user: null };
    return await safeJson<AdminAuthStatus>(res);
  } catch {
    return { authenticated: false, needsSetup: false, user: null };
  }
}

export async function setupFirstAdmin(email: string, password: string): Promise<AdminUser> {
  const res = await fetch('/api/admin/setup', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ user: AdminUser }>(res);
  return data.user;
}

export async function loginAdmin(email: string, password: string): Promise<AdminUser> {
  const res = await fetch('/api/admin/login', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify({ email, password }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ user: AdminUser }>(res);
  return data.user;
}

export async function logoutAdmin(): Promise<void> {
  await fetch('/api/admin/logout', {
    method: 'POST',
    credentials: 'include',
    headers: DEFAULT_HEADERS,
  });
}

// ---------------- Admin Books ----------------

export async function fetchAdminBooks(): Promise<AdminBooksResponse> {
  const res = await fetch('/api/admin/books', { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  return safeJson<AdminBooksResponse>(res);
}

export async function fetchAdminBook(id: number): Promise<Book> {
  const res = await fetch(`/api/admin/books/${id}`, { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ book: Book }>(res);
  return data.book;
}

export function uploadNewBookWithProgress(
  formData: FormData,
  onProgress: (percent: number) => void
): Promise<Book> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open('POST', '/api/admin/books');
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-Requested-With', 'MobileBoi');

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable) {
        const pct = Math.min(99, Math.round((event.loaded / event.total) * 100));
        onProgress(pct);
      }
    };

    xhr.onload = () => {
      try {
        const parsed = JSON.parse(xhr.responseText || '{}') as { book?: Book; error?: string };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.book) {
          onProgress(100);
          resolve(parsed.book);
          return;
        }
        reject(new Error(parsed.error || 'বই আপলোড করা যায়নি।'));
      } catch {
        reject(new Error('সার্ভারের উত্তর পড়া যায়নি।'));
      }
    };

    xhr.onerror = () => reject(new Error('নেটওয়ার্ক ত্রুটির কারণে আপলোড ব্যর্থ হয়েছে।'));
    xhr.send(formData);
  });
}

export async function updateBook(id: number, formData: FormData): Promise<Book> {
  const res = await fetch(`/api/admin/books/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: DEFAULT_HEADERS,
    body: formData,
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ book: Book }>(res);
  return data.book;
}

export async function updateBookStatus(
  id: number,
  payload: { published?: boolean; isFeatured?: boolean; isPopular?: boolean }
): Promise<Book> {
  const res = await fetch(`/api/admin/books/${id}/status`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ book: Book }>(res);
  return data.book;
}

export async function deleteBook(id: number): Promise<void> {
  const res = await fetch(`/api/admin/books/${id}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: DEFAULT_HEADERS,
  });
  if (!res.ok) throw new Error(await parseError(res));
}

// ---------------- Admin Homepage & Banners ----------------

export async function fetchAdminHomepage(): Promise<{
  banners: BannerItem[];
  sections: HomepageSectionConfig[];
}> {
  const res = await fetch('/api/admin/homepage', { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  return safeJson<{ banners: BannerItem[]; sections: HomepageSectionConfig[] }>(res);
}

export async function saveHomepageSections(
  sections: HomepageSectionConfig[]
): Promise<HomepageSectionConfig[]> {
  const res = await fetch('/api/admin/homepage/sections', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify({ sections }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ sections: HomepageSectionConfig[] }>(res);
  return data.sections;
}

export async function createBanner(formData: FormData): Promise<BannerItem> {
  const res = await fetch('/api/admin/banners', {
    method: 'POST',
    credentials: 'include',
    headers: DEFAULT_HEADERS,
    body: formData,
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ banner: BannerItem }>(res);
  return data.banner;
}

export async function updateBanner(
  id: number,
  payload: Partial<BannerItem>
): Promise<BannerItem> {
  const res = await fetch(`/api/admin/banners/${id}`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ banner: BannerItem }>(res);
  return data.banner;
}

export async function deleteBanner(id: number): Promise<void> {
  const res = await fetch(`/api/admin/banners/${id}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: DEFAULT_HEADERS,
  });
  if (!res.ok) throw new Error(await parseError(res));
}

// ---------------- Admin Users ----------------

export interface AdminUserRow extends ReaderUser {
  lastActiveAt: string;
}

export async function fetchAdminUsers(): Promise<AdminUserRow[]> {
  const res = await fetch('/api/admin/users', { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ users: AdminUserRow[] }>(res);
  return data.users;
}

export async function updateAdminUserStatus(
  id: number,
  payload: { status?: 'active' | 'blocked'; role?: 'reader' | 'admin' }
): Promise<ReaderUser> {
  const res = await fetch(`/api/admin/users/${id}/status`, {
    method: 'PATCH',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ user: ReaderUser }>(res);
  return data.user;
}

// ---------------- Admin Ads & Notifications ----------------

export async function fetchAdminAds(): Promise<AdSlotConfig> {
  const res = await fetch('/api/admin/ads', { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ ads: AdSlotConfig }>(res);
  return data.ads;
}

export async function updateAdminAds(ads: AdSlotConfig): Promise<AdSlotConfig> {
  const res = await fetch('/api/admin/ads', {
    method: 'PUT',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify(ads),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ ads: AdSlotConfig }>(res);
  return data.ads;
}

export async function fetchAdminNotifications(): Promise<AppNotification[]> {
  const res = await fetch('/api/admin/notifications', { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ notifications: AppNotification[] }>(res);
  return data.notifications;
}

export async function createNotification(
  title: string,
  message: string
): Promise<AppNotification> {
  const res = await fetch('/api/admin/notifications', {
    method: 'POST',
    credentials: 'include',
    headers: { 'Content-Type': 'application/json', ...DEFAULT_HEADERS },
    body: JSON.stringify({ title, message }),
  });
  if (!res.ok) throw new Error(await parseError(res));
  const data = await safeJson<{ notification: AppNotification }>(res);
  return data.notification;
}

export async function deleteNotification(id: number): Promise<void> {
  const res = await fetch(`/api/admin/notifications/${id}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: DEFAULT_HEADERS,
  });
  if (!res.ok) throw new Error(await parseError(res));
}

// ---------------- Admin Settings ----------------

export async function fetchAdminSettings(): Promise<SiteSettings> {
  const res = await fetch('/api/admin/settings', { credentials: 'include' });
  if (!res.ok) throw new Error(await parseError(res));
  return safeJson<SiteSettings>(res);
}

export async function updateAdminSettings(formData: FormData): Promise<SiteSettings> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    credentials: 'include',
    headers: DEFAULT_HEADERS,
    body: formData,
  });
  if (!res.ok) throw new Error(await parseError(res));
  return safeJson<SiteSettings>(res);
}

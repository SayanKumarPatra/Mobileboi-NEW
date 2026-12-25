import {
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User as FirebaseUser,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  increment,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  auth,
  db,
  formatFirebaseAuthError,
  googleProvider,
  handleFirestoreError,
  isValidHttpsUrl,
  OperationType,
  sanitizeLinkUrl,
} from '../lib/firebase.ts';
import type {
  AdSlotConfig,
  AdminAuthStatus,
  AdminBooksResponse,
  AdminUser,
  AppNotification,
  BannerItem,
  Book,
  BookChapter,
  BooksListResponse,
  DownloadRecord,
  HomeDataResponse,
  HomepageSectionConfig,
  ReaderUser,
  ReadingProgressItem,
  SiteSettings,
  SortOrder,
} from '../types/index.ts';

// ---------------- Defaults ----------------

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  siteName: 'MOBILE BOI',
  siteLogoUrl: '',
  contactEmail: 'contact@mobileboi.org',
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
  providerName: '',
  adLabel: 'বিজ্ঞাপন',
  adTitle: '',
  adDescription: '',
  adTargetUrl: '',
};

// ---------------- Helpers ----------------

function toIsoString(val: unknown): string {
  if (!val) return new Date().toISOString();
  if (typeof val === 'string') return val;
  if (typeof val === 'object' && val !== null && 'toDate' in val) {
    try {
      return (val as { toDate: () => Date }).toDate().toISOString();
    } catch {
      return new Date().toISOString();
    }
  }
  return new Date().toISOString();
}

function makeSlug(raw: string): string {
  const cleaned = raw
    .trim()
    .toLowerCase()
    .replace(/[\u0980-\u09FF]+/g, (m) => m)
    .replace(/[^a-z0-9\u0980-\u09FF-]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
  // Firestore document IDs stay clean & URL-safe
  const ascii = cleaned.replace(/[^\x20-\x7E]/g, '').replace(/-+/g, '-').replace(/^-|-$/g, '');
  return ascii || `book-${Date.now()}`;
}

function numericIdFromUid(uid: string): number {
  let hash = 0;
  for (let i = 0; i < uid.length; i += 1) {
    hash = (hash * 31 + uid.charCodeAt(i)) | 0;
  }
  return Math.abs(hash) || 1;
}

function normalizeBook(docId: string, data: Record<string, unknown>): Book {
  const chaptersRaw = Array.isArray(data.chapters) ? data.chapters : [];
  const chapters: BookChapter[] = chaptersRaw
    .filter((c): c is Record<string, unknown> => !!c && typeof c === 'object' && typeof c.title === 'string')
    .map((c) => ({
      title: String(c.title).trim().slice(0, 120),
      page: Math.max(1, Number(c.page) || 1),
    }));

  const slug = typeof data.slug === 'string' && data.slug.trim() ? data.slug.trim() : docId;
  const coverUrl = typeof data.coverUrl === 'string' ? data.coverUrl : '';
  const pdfUrl = typeof data.pdfUrl === 'string' ? data.pdfUrl : '';

  return {
    id: typeof data.id === 'number' && Number.isFinite(data.id) ? data.id : numericIdFromUid(docId),
    slug,
    title: typeof data.title === 'string' ? data.title : 'শিরোনামহীন বই',
    author: typeof data.author === 'string' ? data.author : 'অজ্ঞাত লেখক',
    authorBio: typeof data.authorBio === 'string' ? data.authorBio : '',
    description: typeof data.description === 'string' ? data.description : '',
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
    createdAt: toIsoString(data.createdAt),
    updatedAt: toIsoString(data.updatedAt),
  };
}

function normalizeBanner(docId: string, data: Record<string, unknown>, fallbackIdx = 0): BannerItem {
  return {
    id: typeof data.id === 'number' ? data.id : numericIdFromUid(docId),
    title: typeof data.title === 'string' ? data.title : '',
    subtitle: typeof data.subtitle === 'string' ? data.subtitle : '',
    ctaLabel: typeof data.ctaLabel === 'string' ? data.ctaLabel : 'বই দেখুন',
    ctaUrl: typeof data.ctaUrl === 'string' ? data.ctaUrl : '/explore',
    imageUrl: typeof data.imageUrl === 'string' ? data.imageUrl : '',
    active: data.active !== false,
    orderIndex: typeof data.orderIndex === 'number' ? data.orderIndex : fallbackIdx,
  };
}

function normalizeNotification(docId: string, data: Record<string, unknown>): AppNotification {
  return {
    id: typeof data.id === 'number' ? data.id : numericIdFromUid(docId),
    title: typeof data.title === 'string' ? data.title : '',
    message: typeof data.message === 'string' ? data.message : '',
    createdAt: toIsoString(data.createdAt),
    active: data.active !== false,
  };
}

async function ensureUserDocument(fbUser: FirebaseUser, displayName?: string): Promise<ReaderUser> {
  const userRef = doc(db, 'users', fbUser.uid);
  const nowIso = new Date().toISOString();
  try {
    const snap = await getDoc(userRef);
    if (snap.exists()) {
      const data = snap.data();
      const name =
        displayName?.trim() ||
        (typeof data.name === 'string' && data.name.trim()) ||
        fbUser.displayName ||
        fbUser.email?.split('@')[0] ||
        'পাঠক';
      void updateDoc(userRef, { lastActiveAt: serverTimestamp() }).catch(() => {});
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

    await setDoc(userRef, {
      uid: fbUser.uid,
      name,
      email: fbUser.email || '',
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
    // Allow auth login to still succeed gracefully even if Firestore rules block initial profile doc
    console.warn('Could not sync user profile document:', err);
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
    const snap = await getDoc(doc(db, 'admins', uid));
    return snap.exists();
  } catch {
    return false;
  }
}

// ---------------- Public Reads (Spark-Quota Optimized) ----------------

export async function fetchSiteSettings(): Promise<SiteSettings> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'site'));
    if (!snap.exists()) return DEFAULT_SITE_SETTINGS;
    const data = snap.data();
    return {
      ...DEFAULT_SITE_SETTINGS,
      ...data,
    } as SiteSettings;
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export async function fetchNotifications(): Promise<AppNotification[]> {
  try {
    const q = query(collection(db, 'notifications'), where('active', '==', true), limit(20));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => normalizeNotification(d.id, d.data()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch {
    return [];
  }
}

export async function fetchHomeData(): Promise<HomeDataResponse> {
  const [booksSnap, bannersSnap, sectionsSnap, adsSnap, notifList] = await Promise.all([
    getDocs(query(collection(db, 'books'), where('published', '==', true), limit(40))).catch(() => null),
    getDocs(query(collection(db, 'banners'), where('active', '==', true), limit(15))).catch(() => null),
    getDoc(doc(db, 'settings', 'homepage')).catch(() => null),
    getDoc(doc(db, 'settings', 'ads')).catch(() => null),
    fetchNotifications(),
  ]);

  const publishedBooks: Book[] = booksSnap
    ? booksSnap.docs.map((d) => normalizeBook(d.id, d.data()))
    : [];

  const newBooks = [...publishedBooks]
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
    .slice(0, 8);

  const popularBooks = [...publishedBooks]
    .sort((a, b) => {
      const scoreA = (a.isPopular ? 1000 : 0) + (a.downloadsCount ?? 0) * 5 + (a.viewsCount ?? 0);
      const scoreB = (b.isPopular ? 1000 : 0) + (b.downloadsCount ?? 0) * 5 + (b.viewsCount ?? 0);
      return scoreB - scoreA;
    })
    .slice(0, 8);

  const featuredBooks = publishedBooks.filter((b) => b.isFeatured).slice(0, 6);

  const banners: BannerItem[] = bannersSnap
    ? bannersSnap.docs
        .map((d, i) => normalizeBanner(d.id, d.data(), i))
        .sort((a, b) => a.orderIndex - b.orderIndex)
    : [];

  const rawSections = sectionsSnap?.exists() ? sectionsSnap.data()?.sections : null;
  const sections: HomepageSectionConfig[] = Array.isArray(rawSections) && rawSections.length > 0
    ? (rawSections as HomepageSectionConfig[]).sort((a, b) => a.orderIndex - b.orderIndex)
    : DEFAULT_HOMEPAGE_SECTIONS;

  const ads: AdSlotConfig = adsSnap?.exists()
    ? { ...DEFAULT_ADS_CONFIG, ...(adsSnap.data() as Partial<AdSlotConfig>) }
    : DEFAULT_ADS_CONFIG;

  return {
    banners,
    popularBooks,
    newBooks,
    featuredBooks,
    sections,
    ads,
    notifications: notifList.slice(0, 10),
  };
}

export async function fetchPublicBooks(params: {
  q?: string;
  sort?: SortOrder;
  featured?: boolean;
  popular?: boolean;
  page?: number;
  limit?: number;
} = {}): Promise<BooksListResponse> {
  const page = Math.max(1, params.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params.limit ?? 12));
  const search = (params.q ?? '').trim().toLowerCase();
  const sort = params.sort ?? 'latest';

  let snap;
  try {
    snap = await getDocs(query(collection(db, 'books'), where('published', '==', true), limit(100)));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'books');
  }

  let items = snap.docs.map((d) => normalizeBook(d.id, d.data()));

  if (params.featured) items = items.filter((b) => b.isFeatured);
  if (params.popular) items = items.filter((b) => b.isPopular || b.isFeatured);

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

export async function fetchPublicBookDetail(
  slug: string
): Promise<{ book: Book; related: Book[] }> {
  let bookSnap;
  try {
    bookSnap = await getDoc(doc(db, 'books', slug));
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `books/${slug}`);
  }

  if (!bookSnap.exists() || bookSnap.data().published !== true) {
    throw new Error('বইটি পাওয়া যায়নি অথবা বর্তমানে অপ্রকাশিত রয়েছে।');
  }

  const book = normalizeBook(bookSnap.id, bookSnap.data());

  // Increment view count only when allowed by Firestore rules
  void updateDoc(doc(db, 'books', slug), { viewsCount: increment(1) }).catch(() => {});

  const relatedSnap = await getDocs(
    query(collection(db, 'books'), where('published', '==', true), limit(12))
  ).catch(() => null);

  const related = relatedSnap
    ? relatedSnap.docs
        .map((d) => normalizeBook(d.id, d.data()))
        .filter((item) => item.slug !== book.slug)
        .sort((a, b) => (a.author === book.author ? -1 : b.author === book.author ? 1 : 0))
        .slice(0, 4)
    : [];

  return { book, related };
}

export async function fetchPublicBookBySlug(slug: string): Promise<Book> {
  const { book } = await fetchPublicBookDetail(slug);
  return book;
}

export function trackBookDownloadCount(slug: string): void {
  void updateDoc(doc(db, 'books', slug), { downloadsCount: increment(1) }).catch(() => {});
}

// ---------------- Reader Auth & Library Sync (Firebase Auth + Firestore) ----------------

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
    const snap = await getDoc(doc(db, 'users', uid, 'library', 'state'));
    if (!snap.exists()) {
      return { savedSlugs: [], readingHistory: [], downloads: [] };
    }
    const data = snap.data();
    return {
      savedSlugs: Array.isArray(data.savedSlugs) ? data.savedSlugs : [],
      readingHistory: Array.isArray(data.readingHistory) ? data.readingHistory : [],
      downloads: Array.isArray(data.downloads) ? data.downloads : [],
    };
  } catch {
    return { savedSlugs: [], readingHistory: [], downloads: [] };
  }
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
  if (!cleanEmail) {
    return 'পাসওয়ার্ড রিসেট লিংক পেতে আগে উপরের ঘরে আপনার ইমেইল ঠিকানা লিখুন।';
  }
  try {
    await sendPasswordResetEmail(auth, cleanEmail);
    return `“${cleanEmail}” ঠিকানায় পাসওয়ার্ড রিসেট লিংক পাঠানো হয়েছে। ইনবক্স ও স্প্যাম ফোল্ডার চেক করুন।`;
  } catch (err) {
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
  await setDoc(
    doc(db, 'users', current.uid),
    { name: trimmed, lastActiveAt: serverTimestamp() },
    { merge: true }
  ).catch(() => {});
  return ensureUserDocument(current, trimmed);
}

export async function syncReaderLibrary(payload: {
  savedSlugs: string[];
  readingHistory: ReadingProgressItem[];
  downloads: DownloadRecord[];
}): Promise<void> {
  const current = auth.currentUser;
  if (!current) return;
  try {
    await setDoc(
      doc(db, 'users', current.uid, 'library', 'state'),
      {
        savedSlugs: payload.savedSlugs.slice(0, 150),
        readingHistory: payload.readingHistory.slice(0, 60),
        downloads: payload.downloads.slice(0, 60),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch {
    // Non-fatal offline/quota guard
  }
}

// ---------------- Admin Auth (Firebase Auth + admins/{uid}) ----------------

export async function fetchAdminMe(): Promise<AdminAuthStatus> {
  const current = auth.currentUser;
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
  const isAdmin = await checkIsAdminUid(cred.user.uid);
  if (!isAdmin) {
    throw new Error(
      `এই অ্যাকাউন্টটি অ্যাডমিন হিসেবে অনুমোদিত নয়। Firebase Console → Firestore → admins কালেকশনে আপনার UID (${cred.user.uid}) যোগ করুন।`
    );
  }
  return {
    id: numericIdFromUid(cred.user.uid),
    email: cred.user.email || '',
    createdAt: cred.user.metadata.creationTime || new Date().toISOString(),
  };
}

export async function loginAdminWithGoogle(): Promise<AdminUser> {
  let cred;
  try {
    cred = await signInWithPopup(auth, googleProvider);
  } catch (err) {
    throw new Error(formatFirebaseAuthError(err));
  }
  const isAdmin = await checkIsAdminUid(cred.user.uid);
  if (!isAdmin) {
    throw new Error(
      `এই Google অ্যাকাউন্টটি অ্যাডমিন হিসেবে অনুমোদিত নয়। Firebase Console → Firestore → admins কালেকশনে আপনার UID (${cred.user.uid}) যোগ করুন।`
    );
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

export async function fetchAdminBooks(): Promise<AdminBooksResponse> {
  let booksSnap;
  try {
    booksSnap = await getDocs(query(collection(db, 'books'), limit(200)));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'books');
  }

  const usersSnap = await getDocs(query(collection(db, 'users'), limit(200))).catch(() => null);

  const books = booksSnap.docs
    .map((d) => normalizeBook(d.id, d.data()))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const publishedBooks = books.filter((b) => b.published).length;
  const totalDownloads = books.reduce((sum, b) => sum + (b.downloadsCount ?? 0), 0);
  const totalViews = books.reduce((sum, b) => sum + (b.viewsCount ?? 0), 0);
  const totalUsers = usersSnap ? usersSnap.size : 0;
  const weekAgo = Date.now() - 7 * 24 * 60 * 60 * 1000;
  const activeReaders = usersSnap
    ? usersSnap.docs.filter((d) => {
        const data = d.data();
        return (
          data.status !== 'blocked' &&
          new Date(toIsoString(data.lastActiveAt)).getTime() >= weekAgo
        );
      }).length
    : 0;

  return {
    books,
    stats: {
      totalBooks: books.length,
      publishedBooks,
      unpublishedBooks: books.length - publishedBooks,
      totalUsers,
      activeReaders,
      totalDownloads,
      totalViews,
    },
  };
}

async function findBookDocById(id: number): Promise<{ slug: string; book: Book } | null> {
  const q = query(collection(db, 'books'), where('id', '==', id), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) return null;
  const d = snap.docs[0];
  return { slug: d.id, book: normalizeBook(d.id, d.data()) };
}

export async function fetchAdminBook(id: number): Promise<Book> {
  try {
    const found = await findBookDocById(id);
    if (!found) throw new Error('বইটি খুঁজে পাওয়া যায়নি।');
    return found.book;
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `books?id=${id}`);
  }
}

export interface BookInputPayload {
  title: string;
  author: string;
  authorBio?: string;
  description?: string;
  copyrightNote?: string;
  pageCount?: number | null;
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
  if (!isValidHttpsUrl(payload.coverUrl)) {
    throw new Error('বৈধ HTTPS কভার ইমেজ URL দিন (https:// দিয়ে শুরু হতে হবে)।');
  }
  if (!isValidHttpsUrl(payload.pdfUrl)) {
    throw new Error('বৈধ HTTPS PDF URL দিন (https:// দিয়ে শুরু হতে হবে)।');
  }

  const baseSlug = makeSlug(payload.title);
  let slug = baseSlug;
  const existing = await getDoc(doc(db, 'books', slug)).catch(() => null);
  if (existing?.exists()) {
    slug = `${baseSlug}-${Date.now().toString().slice(-5)}`;
  }

  const numericId = Date.now();
  const docData = {
    id: numericId,
    slug,
    title: payload.title.trim().slice(0, 200),
    author: payload.author.trim().slice(0, 160),
    authorBio: (payload.authorBio ?? '').trim().slice(0, 2000),
    description: (payload.description ?? '').trim().slice(0, 4000),
    copyrightNote: (payload.copyrightNote ?? '').trim().slice(0, 500),
    coverKey: payload.coverUrl.trim(),
    coverUrl: payload.coverUrl.trim(),
    pdfKey: payload.pdfUrl.trim(),
    pdfUrl: payload.pdfUrl.trim(),
    pageCount: payload.pageCount && payload.pageCount > 0 ? payload.pageCount : null,
    fileFormat: 'PDF',
    chapters: payload.chapters.filter((c) => c.title.trim()).slice(0, 100),
    viewsCount: 0,
    downloadsCount: 0,
    published: payload.published,
    isFeatured: payload.isFeatured,
    isPopular: payload.isPopular,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'books', slug), docData);
    return normalizeBook(slug, {
      ...docData,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `books/${slug}`);
  }
}

export async function updateBookInFirestore(
  id: number,
  payload: Partial<BookInputPayload>
): Promise<Book> {
  const found = await findBookDocById(id);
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
  if (payload.published !== undefined) updates.published = payload.published;
  if (payload.isFeatured !== undefined) updates.isFeatured = payload.isFeatured;
  if (payload.isPopular !== undefined) updates.isPopular = payload.isPopular;
  if (payload.chapters !== undefined)
    updates.chapters = payload.chapters.filter((c) => c.title.trim()).slice(0, 100);

  if (payload.coverUrl !== undefined && payload.coverUrl.trim()) {
    if (!isValidHttpsUrl(payload.coverUrl)) {
      throw new Error('বৈধ HTTPS কভার ইমেজ URL দিন।');
    }
    updates.coverUrl = payload.coverUrl.trim();
    updates.coverKey = payload.coverUrl.trim();
  }
  if (payload.pdfUrl !== undefined && payload.pdfUrl.trim()) {
    if (!isValidHttpsUrl(payload.pdfUrl)) {
      throw new Error('বৈধ HTTPS PDF URL দিন।');
    }
    updates.pdfUrl = payload.pdfUrl.trim();
    updates.pdfKey = payload.pdfUrl.trim();
  }

  try {
    await updateDoc(doc(db, 'books', found.slug), updates);
    const updatedSnap = await getDoc(doc(db, 'books', found.slug));
    return normalizeBook(found.slug, updatedSnap.data() || {});
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `books/${found.slug}`);
  }
}

export async function updateBookStatus(
  id: number,
  payload: { published?: boolean; isFeatured?: boolean; isPopular?: boolean }
): Promise<Book> {
  return updateBookInFirestore(id, payload);
}

export async function deleteBook(id: number): Promise<void> {
  const found = await findBookDocById(id);
  if (!found) throw new Error('বইটি খুঁজে পাওয়া যায়নি।');
  try {
    await deleteDoc(doc(db, 'books', found.slug));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `books/${found.slug}`);
  }
}

// ---------------- Admin Homepage & Banners ----------------

export async function fetchAdminHomepage(): Promise<{
  banners: BannerItem[];
  sections: HomepageSectionConfig[];
}> {
  try {
    const [bannersSnap, sectionsSnap] = await Promise.all([
      getDocs(query(collection(db, 'banners'), limit(50))),
      getDoc(doc(db, 'settings', 'homepage')),
    ]);

    const banners = bannersSnap.docs
      .map((d, idx) => normalizeBanner(d.id, d.data(), idx))
      .sort((a, b) => a.orderIndex - b.orderIndex);

    const rawSections = sectionsSnap.exists() ? sectionsSnap.data()?.sections : null;
    const sections: HomepageSectionConfig[] = Array.isArray(rawSections) && rawSections.length > 0
      ? (rawSections as HomepageSectionConfig[]).sort((a, b) => a.orderIndex - b.orderIndex)
      : DEFAULT_HOMEPAGE_SECTIONS;

    return { banners, sections };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'banners');
  }
}

export async function saveHomepageSections(
  sections: HomepageSectionConfig[]
): Promise<HomepageSectionConfig[]> {
  try {
    const cleaned = sections.map((s, idx) => ({ ...s, orderIndex: idx }));
    await setDoc(doc(db, 'settings', 'homepage'), {
      sections: cleaned,
      updatedAt: serverTimestamp(),
    });
    return cleaned;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/homepage');
  }
}

export async function createBannerFromData(payload: {
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaUrl: string;
  imageUrl: string;
  orderIndex: number;
}): Promise<BannerItem> {
  if (!payload.title.trim()) throw new Error('ব্যানারের শিরোনাম আবশ্যক।');
  const safeImg = payload.imageUrl.trim();
  if (safeImg && !isValidHttpsUrl(safeImg)) {
    throw new Error('ব্যানার ছবির জন্য বৈধ HTTPS URL দিন।');
  }
  const id = Date.now();
  const docId = `banner-${id}`;
  const banner: BannerItem = {
    id,
    title: payload.title.trim().slice(0, 140),
    subtitle: payload.subtitle.trim().slice(0, 260),
    ctaLabel: payload.ctaLabel.trim().slice(0, 60) || 'বই দেখুন',
    ctaUrl: sanitizeLinkUrl(payload.ctaUrl) || '/explore',
    imageUrl: safeImg,
    active: true,
    orderIndex: payload.orderIndex,
  };
  try {
    await setDoc(doc(db, 'banners', docId), {
      ...banner,
      createdAt: serverTimestamp(),
    });
    return banner;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `banners/${docId}`);
  }
}

export async function updateBanner(
  id: number,
  payload: Partial<BannerItem>
): Promise<BannerItem> {
  const q = query(collection(db, 'banners'), where('id', '==', id), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) throw new Error('ব্যানার পাওয়া যায়নি।');
  const ref = snap.docs[0].ref;
  try {
    await updateDoc(ref, { ...payload, updatedAt: serverTimestamp() });
    const fresh = await getDoc(ref);
    return normalizeBanner(fresh.id, fresh.data() || {});
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, ref.path);
  }
}

export async function deleteBanner(id: number): Promise<void> {
  const q = query(collection(db, 'banners'), where('id', '==', id), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) throw new Error('ব্যানার পাওয়া যায়নি।');
  try {
    await deleteDoc(snap.docs[0].ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, snap.docs[0].ref.path);
  }
}

// ---------------- Admin Users ----------------

export interface AdminUserRow extends ReaderUser {
  lastActiveAt: string;
  uid?: string;
}

export async function fetchAdminUsers(): Promise<AdminUserRow[]> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: d.id,
          id: numericIdFromUid(d.id),
          name: typeof data.name === 'string' ? data.name : 'পাঠক',
          email: typeof data.email === 'string' ? data.email : '',
          role: (data.role === 'admin' ? 'admin' : 'reader') as 'reader' | 'admin',
          status: (data.status === 'blocked' ? 'blocked' : 'active') as 'active' | 'blocked',
          createdAt: toIsoString(data.createdAt),
          lastActiveAt: toIsoString(data.lastActiveAt || data.createdAt),
        };
      })
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'users');
  }
}

export async function updateAdminUserStatus(
  id: number,
  payload: { status?: 'active' | 'blocked'; role?: 'reader' | 'admin' }
): Promise<ReaderUser> {
  try {
    const snap = await getDocs(query(collection(db, 'users'), limit(100)));
    const match = snap.docs.find((d) => numericIdFromUid(d.id) === id);
    if (!match) throw new Error('ব্যবহারকারী পাওয়া যায়নি।');
    await updateDoc(match.ref, {
      ...(payload.status ? { status: payload.status } : {}),
      ...(payload.role ? { role: payload.role } : {}),
      updatedAt: serverTimestamp(),
    });
    const data = (await getDoc(match.ref)).data() || {};
    return {
      id: numericIdFromUid(match.id),
      name: typeof data.name === 'string' ? data.name : 'পাঠক',
      email: typeof data.email === 'string' ? data.email : '',
      role: data.role === 'admin' ? 'admin' : 'reader',
      status: data.status === 'blocked' ? 'blocked' : 'active',
      createdAt: toIsoString(data.createdAt),
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, 'users');
  }
}

// ---------------- Admin Ads & Notifications ----------------

export async function fetchAdminAds(): Promise<AdSlotConfig> {
  try {
    const snap = await getDoc(doc(db, 'settings', 'ads'));
    if (!snap.exists()) return DEFAULT_ADS_CONFIG;
    return { ...DEFAULT_ADS_CONFIG, ...(snap.data() as Partial<AdSlotConfig>) };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'settings/ads');
  }
}

export async function updateAdminAds(ads: AdSlotConfig): Promise<AdSlotConfig> {
  try {
    await setDoc(doc(db, 'settings', 'ads'), {
      ...ads,
      updatedAt: serverTimestamp(),
    });
    return ads;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/ads');
  }
}

export async function fetchAdminNotifications(): Promise<AppNotification[]> {
  try {
    const snap = await getDocs(query(collection(db, 'notifications'), limit(50)));
    return snap.docs
      .map((d) => normalizeNotification(d.id, d.data()))
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'notifications');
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
    await setDoc(doc(db, 'notifications', docId), {
      ...item,
      createdAt: serverTimestamp(),
    });
    return item;
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `notifications/${docId}`);
  }
}

export async function deleteNotification(id: number): Promise<void> {
  const q = query(collection(db, 'notifications'), where('id', '==', id), limit(1));
  const snap = await getDocs(q);
  if (snap.empty) throw new Error('নোটিফিকেশন পাওয়া যায়নি।');
  try {
    await deleteDoc(snap.docs[0].ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, snap.docs[0].ref.path);
  }
}

// ---------------- Admin Settings ----------------

export async function fetchAdminSettings(): Promise<SiteSettings> {
  return fetchSiteSettings();
}

export async function updateAdminSettingsData(data: Partial<SiteSettings>): Promise<SiteSettings> {
  if (data.siteLogoUrl && data.siteLogoUrl.trim() && !isValidHttpsUrl(data.siteLogoUrl)) {
    throw new Error('লোগোর জন্য বৈধ HTTPS URL দিন।');
  }
  const merged: SiteSettings = {
    ...DEFAULT_SITE_SETTINGS,
    ...data,
  };
  try {
    await setDoc(doc(db, 'settings', 'site'), {
      ...merged,
      updatedAt: serverTimestamp(),
    });
    return merged;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/site');
  }
}

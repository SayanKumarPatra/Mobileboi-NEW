export interface BookChapter {
  title: string;
  page: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  icon?: string;
  imageUrl?: string;
  color?: string;
  orderIndex: number;
  active: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Book {
  id: number;
  slug: string;
  title: string;
  author: string;
  authorId?: string;
  authorImage?: string;
  authorBio?: string;
  authorAliases?: string[];
  description: string;
  /** Legacy single category string retained for backward compatibility. */
  category?: string;
  /** Dynamic database category IDs assigned to this book (one or multiple). */
  categoryIds?: string[];
  coverKey: string;
  coverUrl: string;
  pdfKey: string;
  pdfUrl: string;
  pageCount: number | null;
  fileSizeBytes?: number;
  fileFormat?: string;
  copyrightNote?: string;
  chapters?: BookChapter[];
  viewsCount?: number;
  downloadsCount?: number;
  published: boolean;
  isFeatured: boolean;
  isPopular?: boolean;
  publishedAt?: string;
  createdAt: string;
  updatedAt: string;
}

export interface BooksListResponse {
  books: Book[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface BannerItem {
  id: number;
  title: string;
  subtitle: string;
  ctaLabel: string;
  ctaUrl: string;
  imageUrl: string;
  imageOnly?: boolean;
  active: boolean;
  orderIndex: number;
}

export interface HomepageSectionConfig {
  id: 'banners' | 'continueReading' | 'popular' | 'newBooks' | 'featured' | 'adSlot';
  label: string;
  visible: boolean;
  orderIndex: number;
}

export interface AdvertisementItem {
  id: string;
  imageUrl: string;
  destinationUrl: string;
  active: boolean;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdSlotConfig {
  enabled: boolean;
  homeBelowBanner: boolean;
  homeMidFeed: boolean;
  exploreFeed: boolean;
  bookDetailsBottom: boolean;
  items: AdvertisementItem[];
  // Legacy optional fields kept purely so older RTDB records load without errors
  providerName?: string;
  adLabel?: string;
  adTitle?: string;
  adDescription?: string;
  adTargetUrl?: string;
}

export interface AppNotification {
  id: number;
  title: string;
  message: string;
  createdAt: string;
  active: boolean;
}

export interface AdminStats {
  totalBooks: number;
  publishedBooks: number;
  unpublishedBooks: number;
  totalUsers: number;
  activeReaders: number;
  totalDownloads: number;
  totalViews: number;
  totalVisits: number;
  totalPagesRead: number;
  booksInProgress: number;
  booksCompleted: number;
}

export interface UserReadingProgressSummary {
  uid: string;
  name: string;
  email: string;
  booksStarted: number;
  booksInProgress: number;
  booksCompleted: number;
  totalPagesRead: number;
  avgProgressPercent: number;
  totalDownloads: number;
  latestBookTitle?: string;
  latestPage?: number;
  latestTotalPages?: number;
  latestProgressPercent?: number;
  updatedAt: string;
}

export interface AdminBooksResponse {
  books: Book[];
  stats: AdminStats;
}

export interface SiteSettings {
  siteName: string;
  siteLogoUrl: string;
  contactEmail: string;
  facebookUrl: string;
  youtubeUrl: string;
  twitterUrl: string;
  footerTagline: string;
  primaryColor?: string;
  seoDescription?: string;
  privacyPolicy?: string;
  termsText?: string;
  maintenanceMode?: boolean;
}

export interface AdminUser {
  id: number;
  email: string;
  createdAt: string;
}

export interface ReaderUser {
  id: number;
  name: string;
  email: string;
  role: 'reader' | 'admin';
  status: 'active' | 'blocked';
  createdAt: string;
}

export interface AdminAuthStatus {
  authenticated: boolean;
  needsSetup: boolean;
  user: AdminUser | null;
}

export interface ReadingProgressItem {
  slug: string;
  title: string;
  author: string;
  coverUrl: string;
  currentPage: number;
  lastOpenedPage?: number;
  totalPages: number;
  visitedPages?: number[];
  uniqueVisitedCount?: number;
  progressPercent?: number;
  activeDurationSeconds?: number;
  updatedAt: string;
}

export interface DownloadRecord {
  slug: string;
  title: string;
  author: string;
  coverUrl: string;
  fileSizeBytes?: number;
  status: 'completed' | 'failed';
  downloadedAt: string;
}

export interface HomeDataResponse {
  banners: BannerItem[];
  categories?: Category[];
  popularBooks: Book[];
  newBooks: Book[];
  featuredBooks: Book[];
  sections: HomepageSectionConfig[];
  ads: AdSlotConfig;
  notifications: AppNotification[];
  booksError?: string;
  bannersError?: string;
}

export type SortOrder = 'latest' | 'oldest' | 'popular';
export type ReaderTheme = 'light' | 'sepia' | 'dark';

export interface LocalizedReleaseNote {
  bn: string;
  en: string;
}

export interface ReleaseNotesCategories {
  features?: LocalizedReleaseNote[];
  improvements?: LocalizedReleaseNote[];
  bugFixes?: LocalizedReleaseNote[];
  uiChanges?: LocalizedReleaseNote[];
  securityUpdates?: LocalizedReleaseNote[];
}

export interface AppReleaseRecord {
  id: string;
  version: string;
  releasedAt: string;
  notes: ReleaseNotesCategories;
  updatedAt?: string;
}

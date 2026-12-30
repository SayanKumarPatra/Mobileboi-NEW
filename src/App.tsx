import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { ContentProtection } from './components/common/ContentProtection.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import { PublicLayout } from './components/common/PublicLayout.tsx';
import { SplashScreen } from './components/onboarding/SplashScreen.tsx';
import { OfflineBanner } from './components/pwa/OfflineBanner.tsx';
import { PWAUpdateBanner } from './components/pwa/PWAUpdateBanner.tsx';
import { AppStateProvider, useAppState } from './hooks/useAppState.tsx';
import { SiteSettingsProvider } from './hooks/useSiteSettings.tsx';
import { Home } from './pages/Home.tsx';

// Route-level code splitting: heavy PDF reader, secondary pages, and Admin load on demand
const loadAllBooks = () => import('./pages/AllBooks.tsx').then((m) => ({ default: m.AllBooks }));
const loadCategories = () =>
  import('./pages/Categories.tsx').then((m) => ({ default: m.Categories }));
const loadAuthors = () => import('./pages/Authors.tsx').then((m) => ({ default: m.Authors }));
const loadAudiobooks = () =>
  import('./pages/Audiobooks.tsx').then((m) => ({ default: m.Audiobooks }));
const loadBookDetails = () =>
  import('./pages/BookDetails.tsx').then((m) => ({ default: m.BookDetails }));
const loadLibrary = () => import('./pages/Library.tsx').then((m) => ({ default: m.Library }));
const loadDownloads = () =>
  import('./pages/Downloads.tsx').then((m) => ({ default: m.Downloads }));
const loadProfile = () => import('./pages/Profile.tsx').then((m) => ({ default: m.Profile }));

const Welcome = lazy(() => import('./pages/Welcome.tsx').then((m) => ({ default: m.Welcome })));
const AuthPage = lazy(() => import('./pages/AuthPage.tsx').then((m) => ({ default: m.AuthPage })));
const AllBooks = lazy(loadAllBooks);
const Categories = lazy(loadCategories);
const Authors = lazy(loadAuthors);
const Audiobooks = lazy(loadAudiobooks);
const BookDetails = lazy(loadBookDetails);
const Library = lazy(loadLibrary);
const Downloads = lazy(loadDownloads);
const Profile = lazy(loadProfile);
const About = lazy(() => import('./pages/About.tsx').then((m) => ({ default: m.About })));
const PrivacyPolicy = lazy(() =>
  import('./pages/PrivacyPolicy.tsx').then((m) => ({ default: m.PrivacyPolicy }))
);
const TermsAndConditions = lazy(() =>
  import('./pages/TermsAndConditions.tsx').then((m) => ({ default: m.TermsAndConditions }))
);
const Contact = lazy(() => import('./pages/Contact.tsx').then((m) => ({ default: m.Contact })));
const AppVersionHistory = lazy(() =>
  import('./pages/AppVersionHistory.tsx').then((m) => ({ default: m.AppVersionHistory }))
);
const NotFound = lazy(() => import('./pages/NotFound.tsx').then((m) => ({ default: m.NotFound })));
const ReaderPage = lazy(() =>
  import('./pages/ReaderPage.tsx').then((m) => ({ default: m.ReaderPage }))
);

let publicRoutesPrefetched = false;
function prefetchPublicRoutes() {
  if (publicRoutesPrefetched) return;
  publicRoutesPrefetched = true;
  // Avoid heavy prefetching when user is on Data Saver or very slow 2G connection
  const conn = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  if (conn?.saveData || conn?.effectiveType === '2g' || conn?.effectiveType === 'slow-2g') {
    return;
  }
  const loaders = [
    loadAllBooks,
    loadBookDetails,
    loadLibrary,
    loadDownloads,
    loadProfile,
    loadCategories,
    loadAuthors,
  ];
  for (const loader of loaders) {
    void loader().catch(() => {
      // ignore prefetch errors
    });
  }
}

const AdminLayout = lazy(() =>
  import('./admin/AdminLayout.tsx').then((m) => ({ default: m.AdminLayout }))
);
const AdminLogin = lazy(() =>
  import('./admin/AdminLogin.tsx').then((m) => ({ default: m.AdminLogin }))
);
const Dashboard = lazy(() =>
  import('./admin/Dashboard.tsx').then((m) => ({ default: m.Dashboard }))
);
const BookManagement = lazy(() =>
  import('./admin/BookManagement.tsx').then((m) => ({ default: m.BookManagement }))
);
const AddBook = lazy(() => import('./admin/AddBook.tsx').then((m) => ({ default: m.AddBook })));
const EditBook = lazy(() => import('./admin/EditBook.tsx').then((m) => ({ default: m.EditBook })));
const CategoryManagement = lazy(() =>
  import('./admin/CategoryManagement.tsx').then((m) => ({ default: m.CategoryManagement }))
);
const HomepageManagement = lazy(() =>
  import('./admin/HomepageManagement.tsx').then((m) => ({ default: m.HomepageManagement }))
);
const UserManagement = lazy(() =>
  import('./admin/UserManagement.tsx').then((m) => ({ default: m.UserManagement }))
);
const AdManagement = lazy(() =>
  import('./admin/AdManagement.tsx').then((m) => ({ default: m.AdManagement }))
);
const NotificationManagement = lazy(() =>
  import('./admin/NotificationManagement.tsx').then((m) => ({ default: m.NotificationManagement }))
);
const ReleaseManagement = lazy(() =>
  import('./admin/ReleaseManagement.tsx').then((m) => ({ default: m.ReleaseManagement }))
);
const Settings = lazy(() => import('./admin/Settings.tsx').then((m) => ({ default: m.Settings })));

const SPLASH_SESSION_KEY = 'mobileboi_splash_shown';

function RouteFallback() {
  return (
    <div className="flex min-h-[45vh] items-center justify-center" aria-busy="true">
      <div className="h-7 w-7 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
    </div>
  );
}

function HomeEntry() {
  const { hasCompletedOnboarding, user, isGuest, authChecked } = useAppState();
  // Returning/guest users already confirmed locally can paint Home immediately
  if (hasCompletedOnboarding || user || isGuest) {
    return <Home />;
  }
  if (!authChecked) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
      </div>
    );
  }
  return <Navigate to="/welcome" replace />;
}

function AppRouter() {
  const { authChecked, hasCompletedOnboarding, isGuest } = useAppState();
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const handleSplashFinish = useCallback(() => {
    setShowSplash(false);
    try {
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (typeof window === 'undefined') return;
    const win = window as Window & {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
      cancelIdleCallback?: (id: number) => void;
    };
    if (typeof win.requestIdleCallback === 'function') {
      const id = win.requestIdleCallback(prefetchPublicRoutes, { timeout: 2500 });
      return () => win.cancelIdleCallback?.(id);
    }
    const timer = window.setTimeout(prefetchPublicRoutes, 1200);
    return () => window.clearTimeout(timer);
  }, []);

  // Returning/guest users shouldn't be stalled waiting on remote auth verification during splash
  const splashReady = authChecked || hasCompletedOnboarding || isGuest;

  return (
    <>
      <OfflineBanner />
      <PWAUpdateBanner />
      {showSplash && <SplashScreen onFinish={handleSplashFinish} isReady={splashReady} />}
      <BrowserRouter>
        <ContentProtection />
        <Suspense fallback={<RouteFallback />}>
          <Routes>
            {/* Onboarding & Unified Reader Auth */}
            <Route path="/welcome" element={<Welcome />} />
            <Route path="/auth" element={<AuthPage />} />

            {/* Public / User Panel Routes */}
            <Route element={<PublicLayout />}>
              <Route path="/" element={<HomeEntry />} />
              <Route path="/explore" element={<AllBooks />} />
              <Route path="/categories" element={<Categories />} />
              <Route path="/authors" element={<Authors />} />
              <Route path="/audiobooks" element={<Audiobooks />} />
              <Route path="/books" element={<AllBooks />} />
              <Route path="/book/:slug" element={<BookDetails />} />
              <Route path="/library" element={<Library />} />
              <Route path="/downloads" element={<Downloads />} />
              <Route path="/profile" element={<Profile />} />
              <Route path="/about" element={<About />} />
              <Route path="/privacy-policy" element={<PrivacyPolicy />} />
              <Route path="/terms-and-conditions" element={<TermsAndConditions />} />
              <Route path="/contact" element={<Contact />} />
              <Route path="/app-version" element={<AppVersionHistory />} />
              <Route path="*" element={<NotFound />} />
            </Route>

            {/* Dedicated Dynamic 3D Flipbook Reader Route (PDF.js + StPageFlip) */}
            <Route path="/read/:slug" element={<ReaderPage />} />

            {/* Admin Auth Route */}
            <Route path="/admin/login" element={<AdminLogin />} />

            {/* Protected Admin Panel Routes */}
            <Route path="/admin" element={<AdminLayout />}>
              <Route index element={<Navigate to="/admin/dashboard" replace />} />
              <Route path="dashboard" element={<Dashboard />} />
              <Route path="books" element={<BookManagement />} />
              <Route path="books/add" element={<AddBook />} />
              <Route path="books/:id/edit" element={<EditBook />} />
              <Route path="categories" element={<CategoryManagement />} />
              <Route path="homepage" element={<HomepageManagement />} />
              <Route path="users" element={<UserManagement />} />
              <Route path="ads" element={<AdManagement />} />
              <Route path="notifications" element={<NotificationManagement />} />
              <Route path="releases" element={<ReleaseManagement />} />
              <Route path="settings" element={<Settings />} />
            </Route>
          </Routes>
        </Suspense>
      </BrowserRouter>
    </>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <SiteSettingsProvider>
        <AppStateProvider>
          <AppRouter />
        </AppStateProvider>
      </SiteSettingsProvider>
    </ErrorBoundary>
  );
}

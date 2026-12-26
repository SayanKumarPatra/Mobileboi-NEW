import { useState } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AddBook } from './admin/AddBook.tsx';
import { AdminLayout } from './admin/AdminLayout.tsx';
import { AdminLogin } from './admin/AdminLogin.tsx';
import { AdManagement } from './admin/AdManagement.tsx';
import { BookManagement } from './admin/BookManagement.tsx';
import { Dashboard } from './admin/Dashboard.tsx';
import { EditBook } from './admin/EditBook.tsx';
import { HomepageManagement } from './admin/HomepageManagement.tsx';
import { NotificationManagement } from './admin/NotificationManagement.tsx';
import { Settings } from './admin/Settings.tsx';
import { UserManagement } from './admin/UserManagement.tsx';
import { ErrorBoundary } from './components/common/ErrorBoundary.tsx';
import { PublicLayout } from './components/common/PublicLayout.tsx';
import { SplashScreen } from './components/onboarding/SplashScreen.tsx';
import { OfflineBanner } from './components/pwa/OfflineBanner.tsx';
import { PWAUpdateBanner } from './components/pwa/PWAUpdateBanner.tsx';
import { AppStateProvider, useAppState } from './hooks/useAppState.tsx';
import { SiteSettingsProvider } from './hooks/useSiteSettings.tsx';
import { About } from './pages/About.tsx';
import { AllBooks } from './pages/AllBooks.tsx';
import { AuthPage } from './pages/AuthPage.tsx';
import { BookDetails } from './pages/BookDetails.tsx';
import { Contact } from './pages/Contact.tsx';
import { Downloads } from './pages/Downloads.tsx';
import { Home } from './pages/Home.tsx';
import { Library } from './pages/Library.tsx';
import { NotFound } from './pages/NotFound.tsx';
import { Profile } from './pages/Profile.tsx';
import { ReaderPage } from './pages/ReaderPage.tsx';
import { Welcome } from './pages/Welcome.tsx';

const SPLASH_SESSION_KEY = 'mobileboi_splash_shown';

function HomeEntry() {
  const { hasCompletedOnboarding, user, isGuest, authChecked } = useAppState();
  if (!authChecked) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-[#CBD5E1] border-t-[#102447] dark:border-[#253B5E] dark:border-t-[#C4A46B]" />
      </div>
    );
  }
  if (!hasCompletedOnboarding && !user && !isGuest) {
    return <Navigate to="/welcome" replace />;
  }
  return <Home />;
}

function AppRouter() {
  const { authChecked } = useAppState();
  const [showSplash, setShowSplash] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });

  const handleSplashFinish = () => {
    setShowSplash(false);
    try {
      sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // ignore
    }
  };

  return (
    <>
      <OfflineBanner />
      <PWAUpdateBanner />
      {showSplash && <SplashScreen onFinish={handleSplashFinish} isReady={authChecked} />}
      <BrowserRouter>
        <Routes>
          {/* Onboarding & Unified Reader Auth */}
          <Route path="/welcome" element={<Welcome />} />
          <Route path="/auth" element={<AuthPage />} />

          {/* Public / User Panel Routes */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomeEntry />} />
            <Route path="/explore" element={<AllBooks />} />
            <Route path="/books" element={<AllBooks />} />
            <Route path="/book/:slug" element={<BookDetails />} />
            <Route path="/library" element={<Library />} />
            <Route path="/downloads" element={<Downloads />} />
            <Route path="/profile" element={<Profile />} />
            <Route path="/about" element={<About />} />
            <Route path="/contact" element={<Contact />} />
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
            <Route path="homepage" element={<HomepageManagement />} />
            <Route path="users" element={<UserManagement />} />
            <Route path="ads" element={<AdManagement />} />
            <Route path="notifications" element={<NotificationManagement />} />
            <Route path="settings" element={<Settings />} />
          </Route>
        </Routes>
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

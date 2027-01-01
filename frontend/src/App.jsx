import { lazy, Suspense } from 'react';
import { AnimatePresence, MotionConfig } from 'framer-motion';
import { Route, Routes, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { PortfolioProvider } from './context/PortfolioContext.jsx';
import { ThemeProvider, useTheme } from './context/ThemeContext.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ScrollProgress from './components/ScrollProgress.jsx';
import BackToTop from './components/BackToTop.jsx';
import BrandLogo from './components/BrandLogo.jsx';
import HomePage from './pages/HomePage.jsx';

// Lazy-load secondary routes & keep private Admin bundle out of public initial load
const WorksPage = lazy(() => import('./pages/WorksPage.jsx'));
const WorkDetailPage = lazy(() => import('./pages/WorkDetailPage.jsx'));
const ContactPage = lazy(() => import('./pages/ContactPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));
const AdminPage = lazy(() => import('./admin/AdminPage.jsx'));

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-tint border-t-primary" />
    </div>
  );
}

function PublicLayout({ children }) {
  return (
    <div id="top" className="flex min-h-[100dvh] flex-col bg-white transition-colors duration-200 dark:bg-night">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-lg focus:bg-dark focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Skip to content
      </a>
      <ScrollProgress />
      <Navbar />
      <main id="main-content" tabIndex={-1} className="flex-1 focus:outline-none">
        {children}
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}

function AppRoutes() {
  const location = useLocation();
  const { isDark } = useTheme();
  const isAdminRoute = location.pathname.startsWith('/admin');

  return (
    <>
      {isAdminRoute ? (
        <Suspense
          fallback={
            <div className="flex min-h-[100dvh] flex-col items-center justify-center gap-4 bg-[#F4F6F9]">
              <BrandLogo size="lg" tone="dark" />
              <div className="h-8 w-8 animate-spin rounded-full border-[3px] border-slate-200 border-t-[#008CA8]" />
            </div>
          }
        >
          <Routes location={location}>
            <Route path="/admin/*" element={<AdminPage />} />
          </Routes>
        </Suspense>
      ) : (
        <PublicLayout>
          <AnimatePresence mode="wait">
            <Suspense fallback={<RouteFallback />}>
              <Routes location={location} key={location.pathname}>
                <Route path="/" element={<HomePage />} />
                <Route path="/works" element={<WorksPage />} />
                <Route path="/works/:id" element={<WorkDetailPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
          </AnimatePresence>
        </PublicLayout>
      )}

      <ToastContainer
        position="top-right"
        autoClose={3200}
        hideProgressBar={false}
        newestOnTop
        closeOnClick
        pauseOnHover
        theme={isDark ? 'dark' : 'light'}
      />
    </>
  );
}

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <ErrorBoundary>
        <ThemeProvider>
          <PortfolioProvider>
            <AppRoutes />
          </PortfolioProvider>
        </ThemeProvider>
      </ErrorBoundary>
    </MotionConfig>
  );
}

import { lazy, Suspense } from 'react';
import { AnimatePresence } from 'framer-motion';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { ToastContainer } from 'react-toastify';
import 'react-toastify/dist/ReactToastify.css';
import { PortfolioProvider } from './context/PortfolioContext.jsx';
import { ThemeProvider, useTheme } from './context/ThemeContext.jsx';
import ErrorBoundary from './components/ErrorBoundary.jsx';
import Navbar from './components/Navbar.jsx';
import Footer from './components/Footer.jsx';
import ScrollProgress from './components/ScrollProgress.jsx';
import BackToTop from './components/BackToTop.jsx';
import HomePage from './pages/HomePage.jsx';

// Lazy-load secondary routes & keep private Admin bundle out of public initial load
const WorksPage = lazy(() => import('./pages/WorksPage.jsx'));
const WorkDetailPage = lazy(() => import('./pages/WorkDetailPage.jsx'));
const ContactPage = lazy(() => import('./pages/ContactPage.jsx'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage.jsx'));
const AdminPage = lazy(() => import('./admin/AdminPage.jsx'));

function RouteFallback() {
  return (
    <div className="flex min-h-[60vh] items-center justify-center">
      <div className="h-9 w-9 animate-spin rounded-full border-4 border-tint border-t-primary" />
    </div>
  );
}

function PublicLayout({ children }) {
  return (
    <div id="top" className="flex min-h-screen flex-col bg-white transition-colors duration-300 dark:bg-night">
      <ScrollProgress />
      <Navbar />
      <main className="flex-1">{children}</main>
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
            <div className="flex min-h-screen items-center justify-center bg-dark">
              <div className="h-10 w-10 animate-spin rounded-full border-4 border-white/20 border-t-primary" />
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
                <Route path="/blog" element={<Navigate to="/" replace />} />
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
    <ErrorBoundary>
      <ThemeProvider>
        <PortfolioProvider>
          <AppRoutes />
        </PortfolioProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

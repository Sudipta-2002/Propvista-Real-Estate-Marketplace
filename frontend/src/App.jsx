import { Suspense, lazy, useEffect, useRef } from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import toast, { ToastBar, Toaster } from 'react-hot-toast';
import { X } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { CompareProvider } from './context/CompareContext';
import { RealtimeProvider } from './context/RealtimeContext';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import CompareBar from './components/CompareBar';
import ProtectedRoute from './components/ProtectedRoute';
import PublicOnlyRoute from './components/PublicOnlyRoute';
import Home from './pages/Home';

const AboutUs = lazy(() => import('./pages/AboutUs'));
const Services = lazy(() => import('./pages/Services'));
const ContactUs = lazy(() => import('./pages/ContactUs'));
const PropertyDetail = lazy(() => import('./pages/PropertyDetail'));
const CompareProperties = lazy(() => import('./pages/CompareProperties'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const ForgotPassword = lazy(() => import('./pages/ForgotPassword'));
const Dashboard = lazy(() => import('./pages/Dashboard'));
const Profile = lazy(() => import('./pages/Profile'));
const AdminPanel = lazy(() => import('./pages/AdminPanel'));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <div
        className="w-9 h-9 rounded-full border-4 border-teal-700 border-t-transparent animate-spin"
        role="status"
        aria-label="Loading page"
      />
    </div>
  );
}

const HIDE_FOOTER_PATHS = ['/login', '/register', '/forgot-password', '/dashboard', '/profile', '/admin'];

function AppShell() {
  const { pathname } = useLocation();
  const prevPathRef = useRef(pathname);
  const showFooter = !HIDE_FOOTER_PATHS.includes(pathname);

  useEffect(() => {
    const returningFromProperty =
      pathname === '/' &&
      (prevPathRef.current.startsWith('/properties/') ||
        prevPathRef.current.startsWith('/property/') ||
        sessionStorage.getItem('home_should_restore') === '1');

    if (!returningFromProperty) {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
    prevPathRef.current = pathname;
  }, [pathname]);

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar />
      <div className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/about" element={<AboutUs />} />
            <Route path="/services" element={<Services />} />
            <Route path="/contact" element={<ContactUs />} />
            <Route path="/properties/:id" element={<PropertyDetail />} />
            <Route path="/property/:id" element={<PropertyDetail />} />
            <Route path="/compare" element={<CompareProperties />} />
            <Route
              path="/login"
              element={
                <PublicOnlyRoute>
                  <Login />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/register"
              element={
                <PublicOnlyRoute>
                  <Register />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/forgot-password"
              element={
                <PublicOnlyRoute>
                  <ForgotPassword />
                </PublicOnlyRoute>
              }
            />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <Dashboard />
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <Profile />
                </ProtectedRoute>
              }
            />
            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['Admin', 'Super Admin']}>
                  <AdminPanel />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </div>
      <CompareBar />
      {showFooter && <Footer />}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <RealtimeProvider>
        <CompareProvider>
          <BrowserRouter>
            <AppShell />
            <Toaster position="top-right" toastOptions={{ duration: 4000 }}>
              {(t) => (
                <ToastBar toast={t}>
                  {({ icon, message }) => (
                    <>
                      {icon}
                      {message}
                      {t.type !== 'loading' && (
                        <button
                          type="button"
                          onClick={() => toast.dismiss(t.id)}
                          aria-label="Close notification"
                          className="ml-1.5 p-1 rounded-full text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors shrink-0"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </>
                  )}
                </ToastBar>
              )}
            </Toaster>
          </BrowserRouter>
        </CompareProvider>
      </RealtimeProvider>
    </AuthProvider>
  );
}

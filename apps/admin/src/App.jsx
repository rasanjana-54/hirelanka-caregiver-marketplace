import React, { useEffect, lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { LanguageProvider } from './context/LanguageContext';
import { DataProvider } from './context/DataContext';
import { AuthProvider, useAuth } from './context/AuthContext';
import { Navbar } from './components/layout/Navbar';
import { Footer } from './components/layout/Footer';
import { ErrorBoundary } from './components/common/ErrorBoundary';
// Pages
import { HomePage } from './pages/HomePage';
const FindCaregiversPage = lazy(() => import('./pages/FindCaregiversPage').then((m) => ({ default: m.FindCaregiversPage })));
const CaregiverProfilePage = lazy(() => import('./pages/CaregiverProfilePage').then((m) => ({ default: m.CaregiverProfilePage })));
const AgenciesPage = lazy(() => import('./pages/AgenciesPage').then((m) => ({ default: m.AgenciesPage })));
const AgencyProfilePage = lazy(() => import('./pages/AgencyProfilePage').then((m) => ({ default: m.AgencyProfilePage })));
import { LoginPage } from './pages/LoginPage';
const RegisterPage = lazy(() => import('./pages/RegisterPage').then((m) => ({ default: m.RegisterPage })));
const ForgotPasswordPage = lazy(() => import('./pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage })));
const CaregiverDashboardPage = lazy(() => import('./pages/CaregiverDashboardPage').then((m) => ({ default: m.CaregiverDashboardPage })));
const AgencyDashboardPage = lazy(() => import('./pages/AgencyDashboardPage').then((m) => ({ default: m.AgencyDashboardPage })));
const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage })));
const HowItWorksPage = lazy(() => import('./pages/HowItWorksPage').then((m) => ({ default: m.HowItWorksPage })));
const FamilyDashboardPage = lazy(() => import('./pages/FamilyDashboardPage').then((m) => ({ default: m.FamilyDashboardPage })));
function ScrollToTop() {
    const { pathname } = useLocation();
    useEffect(() => {
        window.scrollTo(0, 0);
    }, [pathname]);
    return null;
}
// Generic Role Guard
function RequireRole({ role, children }) {
    const { currentUser, isLoading } = useAuth();
    const location = useLocation();
    if (isLoading) {
        return <div className="max-w-md mx-auto my-16 p-6 text-center text-sm text-[#526059]">Checking your session...</div>;
    }
    if (!currentUser) {
        return <Navigate to="/login" replace state={{ from: location.pathname }}/>;
    }
    if (currentUser.userType !== role && currentUser.userType !== 'admin') {
        return (<div className="max-w-md mx-auto my-16 p-6 bg-white border border-[#b1f2ff] rounded-2xl shadow-sm text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto text-xl font-bold">
          ⚠️
        </div>
        <h2 className="text-lg font-bold text-[#172B25]">Access Restricted</h2>
        <p className="text-xs text-[#526059]">
          Your account ({currentUser.userType}) does not have permission to access the {role} dashboard portal.
        </p>
        <Link to="/" className="inline-block px-5 py-2.5 text-sm font-semibold bg-[#3dcfff] hover:bg-[#1eb5df] text-[#062B38] rounded-xl transition-colors">Back to home</Link>
      </div>);
    }
    return <>{children}</>;
}
function NotFound() {
    return (<div className="max-w-md mx-auto my-20 p-8 bg-white border border-[#b1f2ff] rounded-2xl shadow-sm text-center space-y-4">
      <p className="text-5xl font-extrabold text-[#0a7a9e]">404</p>
      <h1 className="text-xl font-bold text-[#172B25]">Page not found</h1>
      <p className="text-sm text-[#526059]">The page you are looking for does not exist or has moved.</p>
      <div className="flex gap-3 justify-center">
        <Link to="/" className="px-5 py-2.5 text-sm font-semibold bg-[#3dcfff] hover:bg-[#1eb5df] text-[#062B38] rounded-xl transition-colors">Go home</Link>
        <Link to="/caregivers" className="px-5 py-2.5 text-sm font-semibold border border-[#b1f2ff] text-[#172B25] hover:bg-[#d8f9ff] rounded-xl transition-colors">Find caregivers</Link>
      </div>
    </div>);
}
export default function App() {
    return (<LanguageProvider>
      <AuthProvider>
        <DataProvider>
          <BrowserRouter>
            <ScrollToTop />
            <div className="min-h-screen flex flex-col bg-[#d8f9ff] text-[#172B25]">
              <a href="#main-content" className="skip-link">Skip to main content</a>
              <Navbar />
              <main id="main-content" className="flex-1">
                <ErrorBoundary>
                <Suspense fallback={<div className="max-w-md mx-auto my-24 text-center text-sm text-[#526059]" role="status">Loading…</div>}>
                <Routes>
                  <Route path="/" element={<HomePage />}/>
                  <Route path="/caregivers" element={<FindCaregiversPage />}/>
                  <Route path="/caregivers/:id" element={<CaregiverProfilePage />}/>
                  <Route path="/agencies" element={<AgenciesPage />}/>
                  <Route path="/agencies/:id" element={<AgencyProfilePage />}/>
                  <Route path="/how-it-works" element={<HowItWorksPage />}/>
                  <Route path="/login" element={<LoginPage />}/>
                  <Route path="/register" element={<RegisterPage />}/>
                  <Route path="/forgot-password" element={<ForgotPasswordPage />}/>
                  <Route path="/dashboard" element={<RequireRole role="family"><FamilyDashboardPage /></RequireRole>}/>
                  <Route path="/dashboard/family" element={<RequireRole role="family"><FamilyDashboardPage /></RequireRole>}/>
                  <Route path="/dashboard/caregiver" element={<RequireRole role="individual"><CaregiverDashboardPage /></RequireRole>}/>
                  <Route path="/dashboard/agency" element={<RequireRole role="agency"><AgencyDashboardPage /></RequireRole>}/>
                  <Route path="/admin" element={<RequireRole role="admin"><AdminDashboardPage /></RequireRole>}/>
                  <Route path="*" element={<NotFound />}/>
                </Routes>
                </Suspense>
                </ErrorBoundary>
              </main>
              <Footer />
            </div>
          </BrowserRouter>
        </DataProvider>
      </AuthProvider>
    </LanguageProvider>);
}

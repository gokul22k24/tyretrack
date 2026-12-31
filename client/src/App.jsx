import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import AppLayout from './components/Layout.jsx';
import { ProtectedRoute, PublicOnlyRoute } from './components/ProtectedRoute.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import VehiclesPage from './pages/VehiclesPage.jsx';
import VehicleDetailPage from './pages/VehicleDetailPage.jsx';
import TyresPage from './pages/TyresPage.jsx';
import PressureHistoryPage from './pages/PressureHistoryPage.jsx';
import TreadWearPage from './pages/TreadWearPage.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import AlertsPage from './pages/AlertsPage.jsx';
import CalculatorPage from './pages/CalculatorPage.jsx';
import GuidePage from './pages/GuidePage.jsx';
import ProfilePage from './pages/ProfilePage.jsx';
import LoginPage from './pages/LoginPage.jsx';
import RegisterPage from './pages/RegisterPage.jsx';
import ForgotPasswordPage from './pages/ForgotPasswordPage.jsx';
import NotFoundPage from './pages/NotFoundPage.jsx';

// Reset scroll position on navigation.
function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
  }, [pathname]);
  return null;
}

export default function App() {
  return (
    <>
      <ScrollToTop />
      <Routes>
        {/* Public-only auth routes */}
        <Route element={<PublicOnlyRoute />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* Protected fleet workspace */}
        <Route element={<ProtectedRoute />}>
          <Route element={<AppLayout />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/vehicles" element={<VehiclesPage />} />
            <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
            <Route path="/tyres" element={<TyresPage />} />
            <Route path="/pressure" element={<PressureHistoryPage />} />
            <Route path="/tread-wear" element={<TreadWearPage />} />
            <Route path="/services" element={<ServicesPage />} />
            <Route path="/alerts" element={<AlertsPage />} />
            <Route path="/calculator" element={<CalculatorPage />} />
            <Route path="/guide" element={<GuidePage />} />
            <Route path="/profile" element={<ProfilePage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Route>
        </Route>
      </Routes>
    </>
  );
}

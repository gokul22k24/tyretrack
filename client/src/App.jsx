import { useEffect } from 'react';
import { Routes, Route, useLocation } from 'react-router-dom';
import AppLayout from './components/Layout.jsx';
import DashboardPage from './pages/DashboardPage.jsx';
import VehiclesPage from './pages/VehiclesPage.jsx';
import VehicleDetailPage from './pages/VehicleDetailPage.jsx';
import TyresPage from './pages/TyresPage.jsx';
import ServicesPage from './pages/ServicesPage.jsx';
import AlertsPage from './pages/AlertsPage.jsx';
import CalculatorPage from './pages/CalculatorPage.jsx';
import GuidePage from './pages/GuidePage.jsx';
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
        <Route element={<AppLayout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/vehicles" element={<VehiclesPage />} />
          <Route path="/vehicles/:id" element={<VehicleDetailPage />} />
          <Route path="/tyres" element={<TyresPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/alerts" element={<AlertsPage />} />
          <Route path="/calculator" element={<CalculatorPage />} />
          <Route path="/guide" element={<GuidePage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </>
  );
}

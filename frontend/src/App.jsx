import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import LandingPage from './pages/LandingPage';
import VehicleLayout from './pages/VehicleLayout';
import OverviewTab from './pages/OverviewTab';
import FuelTrackerTab from './pages/FuelTrackerTab';
import ServiceTrackerTab from './pages/ServiceTrackerTab';
import ChallanTab from './pages/ChallanTab';

export default function App() {
  return (
    <AppProvider>
      <div className="aurora-bg" aria-hidden="true">
        <div className="aurora-orb aurora-orb-1" />
        <div className="aurora-orb aurora-orb-2" />
        <div className="aurora-orb aurora-orb-3" />
      </div>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/vehicles/:id" element={<VehicleLayout />}>
            <Route index element={<OverviewTab />} />
            <Route path="fuel" element={<FuelTrackerTab />} />
            <Route path="services" element={<ServiceTrackerTab />} />
            <Route path="challans" element={<ChallanTab />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
}

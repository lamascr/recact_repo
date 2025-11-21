import React from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import DashboardIndustrial from './components/DashboardIndustrial';
import AlertsPanel from './components/AlertsPanel';
import ProtocolsPage from './components/ProtocolsPage';
import GatewayManagement from './components/gateways/GatewayManagement';
import EdgeComputingDashboard from './components/edge-computing/EdgeComputingDashboard';
import PreventiveMaintenance from './components/maintenance/PreventiveMaintenance';
import Navigation from './components/Navigation';
import { IoTProvider } from './contexts/IoTContext';
import './index.css';

function App() {
  return (
    <IoTProvider>
      <Router>
        <div className="min-h-screen bg-gray-50">
          <Navigation />
          <main className="container mx-auto px-4 py-8">
            <Routes>
              <Route path="/" element={<Navigate to="/dashboard" replace />} />
              <Route path="/dashboard" element={<DashboardIndustrial />} />
              <Route path="/sensors" element={<DashboardIndustrial />} />
              <Route path="/gateways" element={<GatewayManagement />} />
              <Route path="/protocols" element={<ProtocolsPage />} />
              <Route path="/edge-computing" element={<EdgeComputingDashboard />} />
              <Route path="/maintenance" element={<PreventiveMaintenance />} />
              <Route path="/alerts" element={<AlertsPanel />} />
              <Route path="*" element={<Navigate to="/dashboard" replace />} />
            </Routes>
          </main>
          <Toaster 
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                background: '#363636',
                color: '#fff',
              },
            }}
          />
        </div>
      </Router>
    </IoTProvider>
  );
}

export default App;
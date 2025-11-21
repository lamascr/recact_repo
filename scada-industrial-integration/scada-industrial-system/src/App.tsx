import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { createClient } from '@supabase/supabase-js';
import Sidebar from './components/Sidebar';
import Dashboard from './components/Dashboard';
import DeviceManagement from './components/DeviceManagement';
import TagManagement from './components/TagManagement';
import AlarmCenter from './components/AlarmCenter';
import Reports from './components/Reports';
import Configuration from './components/Configuration';
import UserProfile from './components/UserProfile';
import Login from './components/Login';
import { SCADAProvider } from './context/SCADAContext';
import './App.css';

const supabaseUrl = 'https://acrbnuaggpldadqbrlzm.supabase.co';
const supabaseAnonKey = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4';

const supabase = createClient(supabaseUrl, supabaseAnonKey);

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    // Simular autenticación inicial
    const timer = setTimeout(() => {
      setIsAuthenticated(true);
      setIsLoading(false);
    }, 1000);

    return () => clearTimeout(timer);
  }, []);

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin rounded-full h-32 w-32 border-b-2 border-blue-500 mx-auto"></div>
          <p className="text-white mt-4 text-lg">Inicializando Sistema SCADA...</p>
          <p className="text-gray-400 mt-2">Cargando protocolos industriales...</p>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Login onLogin={() => setIsAuthenticated(true)} />;
  }

  return (
    <SCADAProvider supabase={supabase}>
      <Router>
        <div className="flex h-screen bg-gray-900">
          <Sidebar />
          <main className="flex-1 overflow-hidden">
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/devices" element={<DeviceManagement />} />
              <Route path="/tags" element={<TagManagement />} />
              <Route path="/alarms" element={<AlarmCenter />} />
              <Route path="/reports" element={<Reports />} />
              <Route path="/configuration" element={<Configuration />} />
              <Route path="/profile" element={<UserProfile />} />
            </Routes>
          </main>
        </div>
        <Toaster position="top-right" />
      </Router>
    </SCADAProvider>
  );
}

export default App;
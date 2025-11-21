import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { Suspense, lazy } from 'react';
import { AuthProvider } from '@/contexts/AuthContext';
import { ThemeProvider } from '@/contexts/ThemeContext';
import { DirectionProvider } from '@/contexts/DirectionContext';
import { ProtectedRoute } from '@/components/ProtectedRoute';
import { DashboardSkeleton } from '@/components/SkeletonLoader';

// Importar configuración de i18n
import '@/i18n/config';

// Importación normal para LoginPage (se carga inmediatamente)
import { LoginPage } from '@/pages/LoginPage';

// Lazy loading para páginas que no se necesitan inmediatamente
const DashboardPage = lazy(() => import('@/pages/DashboardPage').then(m => ({ default: m.DashboardPage })));
const InventoryPage = lazy(() => import('@/pages/InventoryPage').then(m => ({ default: m.InventoryPage })));
const ReportsPage = lazy(() => import('@/pages/ReportsPage').then(m => ({ default: m.ReportsPage })));
const LicensesPage = lazy(() => import('@/pages/LicensesPage').then(m => ({ default: m.LicensesPage })));
const SettingsPage = lazy(() => import('@/pages/SettingsPage').then(m => ({ default: m.SettingsPage })));
const MobileCountPage = lazy(() => import('@/pages/MobileCountPage').then(m => ({ default: m.MobileCountPage })));

// Componente de carga para Suspense
const PageLoader = () => (
  <div className="min-h-screen bg-bg-page">
    <div className="container mx-auto px-8 py-16">
      <DashboardSkeleton />
    </div>
  </div>
);

function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <DirectionProvider>
          <AuthProvider>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                
                <Route path="/dashboard" element={
                  <ProtectedRoute>
                    <DashboardPage />
                  </ProtectedRoute>
                } />
                
                <Route path="/inventory" element={
                  <ProtectedRoute>
                    <InventoryPage />
                  </ProtectedRoute>
                } />
                
                <Route path="/reports" element={
                  <ProtectedRoute>
                    <ReportsPage />
                  </ProtectedRoute>
                } />
                
                <Route path="/licenses" element={
                  <ProtectedRoute>
                    <LicensesPage />
                  </ProtectedRoute>
                } />
                
                <Route path="/settings" element={
                  <ProtectedRoute>
                    <SettingsPage />
                  </ProtectedRoute>
                } />

                <Route path="/mobile-count" element={
                  <ProtectedRoute>
                    <MobileCountPage />
                  </ProtectedRoute>
                } />
                
                <Route path="/" element={<Navigate to="/dashboard" replace />} />
                <Route path="*" element={<Navigate to="/dashboard" replace />} />
              </Routes>
            </Suspense>
          </AuthProvider>
        </DirectionProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}

export default App;
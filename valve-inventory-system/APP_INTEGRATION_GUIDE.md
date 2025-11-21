/**
 * Modificaciones para integrar el sistema offline-first en App.tsx
 * 
 * Este archivo muestra cómo modificar App.tsx para incluir el sistema offline
 */

// ====================
// APP.TSX MODIFICADO CON SOPORTE OFFLINE
// ====================

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState, Suspense, lazy } from 'react';
import { supabase } from './lib/supabase';
import { User } from '@supabase/supabase-js';

// Layout
import MainLayout from './components/layout/MainLayout';

// Componente principal
import LoginPage from './pages/LoginPage';

// NUEVO: Importar sistema offline
import { OfflineInventoryIntegration } from './components/offline-sync';

// Lazy loading para optimizar bundle size y rendimiento
const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const InventoryPage = lazy(() => import('./pages/InventoryPage'));
const CategoriesPage = lazy(() => import('./pages/CategoriesPage'));
const WarehouseMapPage = lazy(() => import('./pages/WarehouseMapPage'));
const QRCodesPage = lazy(() => import('./pages/QRCodesPage'));
const ReportsPage = lazy(() => import('./pages/ReportsPage'));
const NavisionPage = lazy(() => import('./pages/NavisionPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

// Lazy loading para páginas avanzadas
const AlertsPage = lazy(() => import('./pages/AlertsPage'));
const AuditPage = lazy(() => import('./pages/AuditPage'));
const AnalyticsPage = lazy(() => import('./pages/AnalyticsPage'));
const APIIntegrationPage = lazy(() => import('./pages/APIIntegrationPage'));
const AdvancedSearchPage = lazy(() => import('./pages/AdvancedSearchPage'));

// Lazy loading para páginas Enterprise V5
const EnterpriseAPIsPage = lazy(() => import('./pages/EnterpriseAPIsPage'));
const MLPredictionsPage = lazy(() => import('./pages/MLPredictionsPage'));
const IoTMonitoringPage = lazy(() => import('./pages/IoTMonitoringPage'));
const WorkflowsPage = lazy(() => import('./pages/WorkflowsPage'));

// Componente de loading mejorado para lazy loading
function LoadingSpinner() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="text-center">
        <div className="relative">
          <div className="w-16 h-16 border-4 border-blue-200 border-t-blue-600 rounded-full animate-spin mx-auto mb-4"></div>
          <div className="absolute top-0 left-0 w-16 h-16 border-4 border-transparent border-t-blue-400 rounded-full animate-pulse"></div>
        </div>
        <p className="text-gray-700 font-semibold">Cargando página...</p>
        <p className="text-gray-500 text-sm mt-1">Optimizando rendimiento</p>
      </div>
    </div>
  );
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [offlineMode, setOfflineMode] = useState(false);

  useEffect(() => {
    // Verificar sesión actual
    supabase.auth.getSession().then(({ data: { session } }) => {
      setUser(session?.user ?? null);
      setLoading(false);
    });

    // Escuchar cambios de autenticación
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
    });

    // NUEVO: Detectar modo offline y inicializar sistema offline
    const handleOnline = () => {
      setOfflineMode(false);
      console.log('🟢 Conexión recuperada - Activando modo online');
    };

    const handleOffline = () => {
      setOfflineMode(true);
      console.log('🔴 Conexión perdida - Activando modo offline');
    };

    // Event listeners para cambios de conectividad
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    // Verificar estado inicial
    setOfflineMode(!navigator.onLine);

    return () => {
      subscription.unsubscribe();
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  // NUEVO: Componente de página offline
  function OfflinePage() {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md">
          <div className="mb-6">
            <div className="w-16 h-16 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <svg className="w-8 h-8 text-orange-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L4.082 16.5c-.77.833.192 2.5 1.732 2.5z" />
              </svg>
            </div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Modo Offline</h2>
            <p className="text-gray-600">
              No hay conexión a internet. Algunas funcionalidades pueden estar limitadas.
            </p>
          </div>
          
          <div className="space-y-4">
            <button
              onClick={() => window.location.reload()}
              className="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors"
            >
              Reintentar Conexión
            </button>
            
            <button
              onClick={() => window.location.href = '/offline-dashboard'}
              className="w-full bg-gray-600 text-white py-2 px-4 rounded-md hover:bg-gray-700 transition-colors"
            >
              Ir al Dashboard Offline
            </button>
          </div>
          
          <div className="mt-6 text-sm text-gray-500">
            <p>Los cambios se sincronizarán automáticamente al reconectar</p>
          </div>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="inline-block animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600 mb-4"></div>
          <p className="text-gray-600">Cargando...</p>
        </div>
      </div>
    );
  }

  return (
    <Router>
      {/* NUEVO: Ruta especial para modo offline completo */}
      {offlineMode && (
        <Routes>
          <Route path="/offline-dashboard" element={<OfflineInventoryIntegration />} />
          <Route path="/offline" element={<OfflinePage />} />
          <Route path="*" element={<OfflinePage />} />
        </Routes>
      )}

      {/* Rutas normales cuando hay conexión */}
      {!offlineMode && (
        <Routes>
          {/* Ruta pública: Login */}
          <Route path="/login" element={!user ? <LoginPage /> : <Navigate to="/dashboard" />} />

          {/* Rutas protegidas con Layout y Suspense para lazy loading */}
          <Route
            path="/"
            element={
              user ? (
                <MainLayout user={user} />
              ) : (
                <Navigate to="/login" />
              )
            }
          >
            <Route index element={<Navigate to="/dashboard" />} />
            
            {/* NUEVO: Ruta para sistema offline integrado */}
            <Route path="offline-dashboard" element={
              <Suspense fallback={<LoadingSpinner />}>
                <OfflineInventoryIntegration />
              </Suspense>
            } />
            
            {/* Componentes con lazy loading - envueltos en Suspense */}
            <Route path="dashboard" element={
              <Suspense fallback={<LoadingSpinner />}>
                <DashboardPage />
              </Suspense>
            } />
            <Route path="inventory" element={
              <Suspense fallback={<LoadingSpinner />}>
                <InventoryPage />
              </Suspense>
            } />
            <Route path="categories" element={
              <Suspense fallback={<LoadingSpinner />}>
                <CategoriesPage />
              </Suspense>
            } />
            <Route path="warehouse-map" element={
              <Suspense fallback={<LoadingSpinner />}>
                <WarehouseMapPage />
              </Suspense>
            } />
            <Route path="qr-codes" element={
              <Suspense fallback={<LoadingSpinner />}>
                <QRCodesPage />
              </Suspense>
            } />
            <Route path="advanced-search" element={
              <Suspense fallback={<LoadingSpinner />}>
                <AdvancedSearchPage />
              </Suspense>
            } />
            <Route path="alerts" element={
              <Suspense fallback={<LoadingSpinner />}>
                <AlertsPage />
              </Suspense>
            } />
            <Route path="analytics" element={
              <Suspense fallback={<LoadingSpinner />}>
                <AnalyticsPage />
              </Suspense>
            } />
            <Route path="audit" element={
              <Suspense fallback={<LoadingSpinner />}>
                <AuditPage />
              </Suspense>
            } />
            <Route path="api-integration" element={
              <Suspense fallback={<LoadingSpinner />}>
                <APIIntegrationPage />
              </Suspense>
            } />
            
            {/* Enterprise V5 Routes */}
            <Route path="enterprise-apis" element={
              <Suspense fallback={<LoadingSpinner />}>
                <EnterpriseAPIsPage />
              </Suspense>
            } />
            <Route path="ml-predictions" element={
              <Suspense fallback={<LoadingSpinner />}>
                <MLPredictionsPage />
              </Suspense>
            } />
            <Route path="iot-monitoring" element={
              <Suspense fallback={<LoadingSpinner />}>
                <IoTMonitoringPage />
              </Suspense>
            } />
            <Route path="workflows" element={
              <Suspense fallback={<LoadingSpinner />}>
                <WorkflowsPage />
              </Suspense>
            } />
            <Route path="reports" element={
              <Suspense fallback={<LoadingSpinner />}>
                <ReportsPage />
              </Suspense>
            } />
            <Route path="navision" element={
              <Suspense fallback={<LoadingSpinner />}>
                <NavisionPage />
              </Suspense>
            } />
            <Route path="settings" element={
              <Suspense fallback={<LoadingSpinner />}>
                <SettingsPage />
              </Suspense>
            } />
          </Route>

          {/* Ruta 404 */}
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      )}
    </Router>
  );
}

export default App;

// ====================
// INSTRUCCIONES DE INTEGRACIÓN
// ====================

/**
 * Para integrar completamente el sistema offline-first:
 * 
 * 1. COPIAR ESTE CONTENIDO A src/App.tsx
 * 
 * 2. AGREGAR RUTA EN NAVEGACIÓN (src/components/layout/MainLayout.tsx):
 * 
 * const navigation = [
 *   // ... otras rutas
 *   {
 *     name: 'Dashboard Offline',
 *     href: '/offline-dashboard',
 *     icon: Cloud,
 *     current: false
 *   }
 * ];
 * 
 * 3. ACTUALIZAR PACKAGE.JSON (agregar dependencias si faltan):
 * 
 * "dependencies": {
 *   "idb": "^8.0.0",
 *   // ... otras dependencias
 * }
 * 
 * 4. CREAR MANIFIEST PWA (public/manifest.json):
 * 
 * {
 *   "name": "Sistema de Inventario de Válvulas",
 *   "short_name": "InventarioV",
 *   "start_url": "/",
 *   "display": "standalone",
 *   "background_color": "#ffffff",
 *   "theme_color": "#2563eb",
 *   "icons": [
 *     {
 *       "src": "/icon-192x192.png",
 *       "sizes": "192x192",
 *       "type": "image/png"
 *     }
 *   ]
 * }
 * 
 * 5. AGREGAR AL INDEX.HTML:
 * 
 * <link rel="manifest" href="/manifest.json" />
 * <link rel="icon" type="image/png" href="/icon-192x192.png" />
 * 
 * 6. CONFIGURAR VITE (vite.config.ts):
 * 
 * import { defineConfig } from 'vite'
 * import react from '@vitejs/plugin-react'
 * 
 * export default defineConfig({
 *   plugins: [react()],
 *   server: {
 *     https: true // Recomendado para PWA
 *   }
 * })
 * 
 * 7. INSTALAR DEPENDENCIAS:
 * 
 * npm install idb
 * 
 * 8. VERIFICAR QUE EXISTEN LOS ARCHIVOS:
 * 
 * - src/lib/offline-sync-advanced.ts
 * - src/hooks/useOfflineSyncAdvanced.ts
 * - src/components/offline-sync/
 * - src/utils/offlineSyncUtils.ts
 * - src/types/offlineSync.ts
 * - public/sw-offline-sync.js
 * 
 * 9. INICIALIZAR SISTEMA (en src/main.tsx):
 * 
 * import { offlineSyncManager } from './lib/offline-sync-advanced';
 * 
 * // Inicializar cuando la app esté lista
 * offlineSyncManager.init().catch(console.error);
 * 
 * 10. PROBAR FUNCIONALIDAD:
 * 
 * - Abrir DevTools > Application > Service Workers
 * - Verificar que sw-offline-sync.js está registrado
 * - Probar en modo offline (Network > Offline)
 * - Verificar que los datos se guardan localmente
 * - Probar reconexión automática
 * 
 * ¡LISTO! El sistema offline-first está completamente integrado.
 */

import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { useEffect, useState, Suspense, lazy } from 'react';
import { supabase } from './lib/supabase';
import { User } from '@supabase/supabase-js';

// Layout
import MainLayout from './components/layout/MainLayout';

// Componente principal
import LoginPage from './pages/LoginPage';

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

// Componente de ejemplo del sistema i18n
import I18nExample from './components/I18nExample';

// Componentes SEO Multiidioma
import AutoLanguageRedirect from './components/seo/AutoLanguageRedirect';
import SitemapGenerator from './components/seo/SitemapGenerator';
import SEOAnalyzerPage from './pages/SEOAnalyzerPage';

// Hook de SEO
import { useSEO } from './hooks/useSEO';

// Configuración SEO
import { SEO_CONFIG } from './config/seo-config';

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

// Componente principal con SEO multiidioma integrado
function AppWithSEO() {
  const { updateSEO, currentLanguage } = useSEO();

  useEffect(() => {
    // Aplicar SEO inicial
    updateSEO();
  }, []);

  return <App />;
}

function App() {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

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

    return () => subscription.unsubscribe();
  }, []);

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
    <AutoLanguageRedirect 
      enabled={SEO_CONFIG.AUTO_REDIRECT.enabled}
      showNotification={SEO_CONFIG.AUTO_REDIRECT.showNotification}
      fallbackRoute="/dashboard"
    >
      <Router>
        <Routes>
          {/* Ruta pública: Login con SEO */}
          <Route 
            path="/login" 
            element={!user ? <LoginPage /> : <Navigate to="/dashboard" />} 
          />
          <Route 
            path="/:lang/login" 
            element={!user ? <LoginPage /> : <Navigate to="/dashboard" />} 
          />

          {/* Rutas protegidas con Layout y Suspense para lazy loading - Multiidioma */}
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
            
            {/* Ejemplo del sistema i18n */}
            <Route path="i18n-example" element={<I18nExample />} />
            <Route path=":lang/i18n-example" element={<I18nExample />} />
            
            {/* Componentes con lazy loading - Multiidioma */}
            <Route path="dashboard" element={
              <Suspense fallback={<LoadingSpinner />}>
                <DashboardPage />
              </Suspense>
            } />
            <Route path=":lang/dashboard" element={
              <Suspense fallback={<LoadingSpinner />}>
                <DashboardPage />
              </Suspense>
            } />
            
            <Route path="inventory" element={
              <Suspense fallback={<LoadingSpinner />}>
                <InventoryPage />
              </Suspense>
            } />
            <Route path=":lang/inventory" element={
              <Suspense fallback={<LoadingSpinner />}>
                <InventoryPage />
              </Suspense>
            } />
            
            <Route path="categories" element={
              <Suspense fallback={<LoadingSpinner />}>
                <CategoriesPage />
              </Suspense>
            } />
            <Route path=":lang/categories" element={
              <Suspense fallback={<LoadingSpinner />}>
                <CategoriesPage />
              </Suspense>
            } />
            
            <Route path="warehouse-map" element={
              <Suspense fallback={<LoadingSpinner />}>
                <WarehouseMapPage />
              </Suspense>
            } />
            <Route path=":lang/warehouse-map" element={
              <Suspense fallback={<LoadingSpinner />}>
                <WarehouseMapPage />
              </Suspense>
            } />
            
            <Route path="qr-codes" element={
              <Suspense fallback={<LoadingSpinner />}>
                <QRCodesPage />
              </Suspense>
            } />
            <Route path=":lang/qr-codes" element={
              <Suspense fallback={<LoadingSpinner />}>
                <QRCodesPage />
              </Suspense>
            } />
            
            <Route path="advanced-search" element={
              <Suspense fallback={<LoadingSpinner />}>
                <AdvancedSearchPage />
              </Suspense>
            } />
            <Route path=":lang/advanced-search" element={
              <Suspense fallback={<LoadingSpinner />}>
                <AdvancedSearchPage />
              </Suspense>
            } />
            
            <Route path="alerts" element={
              <Suspense fallback={<LoadingSpinner />}>
                <AlertsPage />
              </Suspense>
            } />
            <Route path=":lang/alerts" element={
              <Suspense fallback={<LoadingSpinner />}>
                <AlertsPage />
              </Suspense>
            } />
            
            <Route path="analytics" element={
              <Suspense fallback={<LoadingSpinner />}>
                <AnalyticsPage />
              </Suspense>
            } />
            <Route path=":lang/analytics" element={
              <Suspense fallback={<LoadingSpinner />}>
                <AnalyticsPage />
              </Suspense>
            } />
            
            <Route path="audit" element={
              <Suspense fallback={<LoadingSpinner />}>
                <AuditPage />
              </Suspense>
            } />
            <Route path=":lang/audit" element={
              <Suspense fallback={<LoadingSpinner />}>
                <AuditPage />
              </Suspense>
            } />
            
            <Route path="api-integration" element={
              <Suspense fallback={<LoadingSpinner />}>
                <APIIntegrationPage />
              </Suspense>
            } />
            <Route path=":lang/api-integration" element={
              <Suspense fallback={<LoadingSpinner />}>
                <APIIntegrationPage />
              </Suspense>
            } />
            
            {/* Enterprise V5 Routes - Multiidioma */}
            <Route path="enterprise-apis" element={
              <Suspense fallback={<LoadingSpinner />}>
                <EnterpriseAPIsPage />
              </Suspense>
            } />
            <Route path=":lang/enterprise-apis" element={
              <Suspense fallback={<LoadingSpinner />}>
                <EnterpriseAPIsPage />
              </Suspense>
            } />
            
            <Route path="ml-predictions" element={
              <Suspense fallback={<LoadingSpinner />}>
                <MLPredictionsPage />
              </Suspense>
            } />
            <Route path=":lang/ml-predictions" element={
              <Suspense fallback={<LoadingSpinner />}>
                <MLPredictionsPage />
              </Suspense>
            } />
            
            <Route path="iot-monitoring" element={
              <Suspense fallback={<LoadingSpinner />}>
                <IoTMonitoringPage />
              </Suspense>
            } />
            <Route path=":lang/iot-monitoring" element={
              <Suspense fallback={<LoadingSpinner />}>
                <IoTMonitoringPage />
              </Suspense>
            } />
            
            <Route path="workflows" element={
              <Suspense fallback={<LoadingSpinner />}>
                <WorkflowsPage />
              </Suspense>
            } />
            <Route path=":lang/workflows" element={
              <Suspense fallback={<LoadingSpinner />}>
                <WorkflowsPage />
              </Suspense>
            } />
            
            <Route path="reports" element={
              <Suspense fallback={<LoadingSpinner />}>
                <ReportsPage />
              </Suspense>
            } />
            <Route path=":lang/reports" element={
              <Suspense fallback={<LoadingSpinner />}>
                <ReportsPage />
              </Suspense>
            } />
            
            <Route path="navision" element={
              <Suspense fallback={<LoadingSpinner />}>
                <NavisionPage />
              </Suspense>
            } />
            <Route path=":lang/navision" element={
              <Suspense fallback={<LoadingSpinner />}>
                <NavisionPage />
              </Suspense>
            } />
            
            <Route path="settings" element={
              <Suspense fallback={<LoadingSpinner />}>
                <SettingsPage />
              </Suspense>
            } />
            <Route path=":lang/settings" element={
              <Suspense fallback={<LoadingSpinner />}>
                <SettingsPage />
              </Suspense>
            } />
          </Route>

          {/* Rutas SEO especiales */}
          <Route path="sitemap.xml" element={<SitemapGenerator />} />
          <Route path=":lang/sitemap.xml" element={<SitemapGenerator />} />
          
          <Route path="seo-analyzer" element={<SEOAnalyzerPage />} />
          <Route path=":lang/seo-analyzer" element={<SEOAnalyzerPage />} />

          {/* Ruta 404 */}
          <Route path="*" element={<Navigate to="/dashboard" />} />
        </Routes>
      </Router>
    </AutoLanguageRedirect>
  );
}


// Aplicar SEO multiidioma al componente App
export default AppWithSEO;
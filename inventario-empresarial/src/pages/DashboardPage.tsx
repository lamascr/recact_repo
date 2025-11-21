import { useEffect, useState, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { NavigationBar } from '@/components/NavigationBar';
import { KPICard, DataCard } from '@/components/DataCard';
import { Button } from '@/components/Button';
import { ModernChart } from '@/components/EChartsComponent';
import { DashboardSkeleton } from '@/components/SkeletonLoader';
import { CurrencyDisplay, DateDisplay, NumberDisplay, PhoneDisplay, AddressDisplay } from '@/components/RegionalComponents';
import { useRegional, useFormatters } from '@/hooks/useRegional';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useKeyboardShortcuts } from '@/hooks/useKeyboardShortcuts';
import { supabase } from '@/lib/supabase';
import { 
  Package, 
  DollarSign, 
  AlertTriangle, 
  TrendingUp, 
  Plus, 
  BarChart3, 
  QrCode, 
  Settings, 
  Smartphone, 
  Globe,
  Users,
  ShoppingCart,
  Clock,
  CheckCircle,
  XCircle,
  Eye,
  Download,
  Upload,
  Search,
  Filter,
  RefreshCw
} from 'lucide-react';

export function DashboardPage() {
  const navigate = useNavigate();
  const { currentRegion, formatCurrency, formatDate, formatNumber } = useRegional();
  const [stats, setStats] = useState({
    totalProducts: 0,
    inventoryValue: 0,
    activeAlerts: 0,
    criticalProducts: 0,
    totalOrders: 0,
    pendingOrders: 0,
    completedOrders: 0,
    lowStockProducts: 0,
  });
  const [alerts, setAlerts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [cachedStats, setCachedStats] = useLocalStorage('dashboard-stats-cache', null);
  const [lastRefresh, setLastRefresh] = useLocalStorage('dashboard-last-refresh', 0);

  // Atajos de teclado mejorados
  useKeyboardShortcuts([
    {
      key: 'r',
      ctrlKey: true,
      description: 'Actualizar datos',
      callback: () => handleRefresh(),
    },
    {
      key: 'n',
      ctrlKey: true,
      description: 'Ir a Nuevo Producto',
      callback: () => navigate('/inventory'),
    },
    {
      key: 'm',
      ctrlKey: true,
      description: 'Ir a App Móvil',
      callback: () => navigate('/mobile-count'),
    },
  ]);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const hasFreshCache = useCallback(() => {
    if (!cachedStats || !lastRefresh) return false;
    const fiveMinutes = 5 * 60 * 1000;
    return Date.now() - lastRefresh < fiveMinutes;
  }, [cachedStats, lastRefresh]);

  const handleRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
  };

  async function loadDashboardData() {
    try {
      if (hasFreshCache() && cachedStats) {
        setStats(cachedStats);
        setLoading(false);
        fetchFreshData();
        return;
      }
      await fetchFreshData();
    } finally {
      setLoading(false);
    }
  }

  async function fetchFreshData() {
    try {
      const { data, error } = await supabase.functions.invoke('calculate-stats', {
        body: { includeAlerts: true }
      });

      if (error) {
        console.error('Error en Edge Function, fallback a cálculo local:', error);
        await fetchDataLocally();
        return;
      }

      if (data?.data) {
        const result = data.data;
        setStats(result.stats);
        setAlerts(result.alerts || []);
        setCachedStats(result.stats);
        setLastRefresh(Date.now());
      }
    } catch (error) {
      console.error('Error loading dashboard data:', error);
      await fetchDataLocally();
    }
  }

  async function fetchDataLocally() {
    try {
      const { data: products } = await supabase
        .from('products')
        .select('*')
        .eq('is_active', true);

      const { data: orders } = await supabase
        .from('orders')
        .select('*');

      const { data: alertsData } = await supabase
        .from('alerts')
        .select('*')
        .eq('is_resolved', false)
        .order('created_at', { ascending: false })
        .limit(5);

      if (products) {
        const totalValue = products.reduce((sum, p) => sum + (p.unit_price * p.stock_current), 0);
        const critical = products.filter(p => p.stock_current <= p.stock_minimum).length;
        const lowStock = products.filter(p => p.stock_current <= (p.stock_minimum * 1.5)).length;

        const newStats = {
          totalProducts: products.length,
          inventoryValue: totalValue,
          activeAlerts: alertsData?.length || 0,
          criticalProducts: critical,
          totalOrders: orders?.length || 0,
          pendingOrders: orders?.filter(o => o.status === 'pending').length || 0,
          completedOrders: orders?.filter(o => o.status === 'completed').length || 0,
          lowStockProducts: lowStock,
        };

        setStats(newStats);
        setCachedStats(newStats);
        setLastRefresh(Date.now());
      }

      setAlerts(alertsData || []);
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  }

  // Datos para gráficos modernos
  const chartData = useMemo(() => ({
    inventoryTrends: {
      dates: ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'],
      entries: [120, 200, 150, 80, 70, 110, 130],
      exits: [80, 120, 110, 60, 90, 100, 85],
      current: [420, 500, 540, 560, 540, 550, 595],
    },
    productCategories: {
      categories: [
        { value: 45, name: 'Válvulas Hidráulicas' },
        { value: 25, name: 'Componentes Mecánicos' },
        { value: 15, name: 'Accesorios' },
        { value: 10, name: 'Herramientas' },
        { value: 5, name: 'Otros' },
      ],
    },
    stockLevels: {
      products: ['Válvula A', 'Válvula B', 'Válvula C', 'Componente X', 'Componente Y', 'Accesorio Z'],
      current: [120, 200, 150, 80, 70, 45],
      minimum: [50, 100, 80, 40, 30, 20],
    },
    performanceMetrics: {
      indicators: [
        { name: 'Ventas', max: 100 },
        { name: 'Calidad', max: 100 },
        { name: 'Eficiencia', max: 100 },
        { name: 'Satisfacción', max: 100 },
        { name: 'Innovación', max: 100 },
      ],
      values: [85, 92, 88, 95, 82],
    },
  }), []);

  const quickActions = [
    { 
      name: 'Nuevo Producto', 
      icon: Plus, 
      action: () => {},
      color: 'primary',
      description: 'Agregar producto al inventario'
    },
    { 
      name: 'App Móvil', 
      icon: Smartphone, 
      action: () => navigate('/mobile-count'),
      color: 'info',
      description: 'Abrir aplicación móvil'
    },
    { 
      name: 'Generar Reporte', 
      icon: BarChart3, 
      action: () => {},
      color: 'success',
      description: 'Crear nuevo reporte'
    },
    { 
      name: 'Escanear Código', 
      icon: QrCode, 
      action: () => {},
      color: 'warning',
      description: 'Escanear código QR/Barcode'
    },
  ];

  if (loading && !cachedStats) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
        <NavigationBar />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <DashboardSkeleton />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900 transition-colors duration-300">
      <NavigationBar />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        
        {/* === HEADER CON TÍTULO Y ACCIONES === */}
        <div className="mb-8">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 dark:text-white mb-2">
                Panel de Control
              </h1>
              <p className="text-gray-600 dark:text-gray-400">
                Resumen general del sistema de inventario - Última actualización: {formatDate(new Date(), 'short')}
              </p>
            </div>
            <div className="flex items-center gap-3">
              <Button
                variant="secondary"
                icon={<RefreshCw className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} />}
                onClick={handleRefresh}
                disabled={refreshing}
                className="whitespace-nowrap"
              >
                {refreshing ? 'Actualizando...' : 'Actualizar'}
              </Button>
              <Button
                variant="secondary"
                icon={<Settings className="w-4 h-4" />}
                onClick={() => navigate('/settings')}
                className="whitespace-nowrap"
              >
                Configuración
              </Button>
            </div>
          </div>
        </div>

        {/* === MÉTRICAS KPI PRINCIPALES === */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <KPICard
            icon={Package}
            title="Total de Productos"
            value={stats.totalProducts}
            change={{
              value: '+5.2%',
              type: 'increase'
            }}
          />
          <KPICard
            icon={DollarSign}
            title="Valor del Inventario"
            value={formatCurrency(stats.inventoryValue)}
            change={{
              value: '+12.1%',
              type: 'increase'
            }}
          />
          <KPICard
            icon={AlertTriangle}
            title="Alertas Activas"
            value={stats.activeAlerts}
            change={{
              value: stats.activeAlerts > 0 ? 'Requieren atención' : 'Todo correcto',
              type: stats.activeAlerts > 0 ? 'decrease' : 'neutral'
            }}
          />
          <KPICard
            icon={TrendingUp}
            title="Productos Críticos"
            value={stats.criticalProducts}
            change={{
              value: `${stats.lowStockProducts} bajo stock`,
              type: stats.criticalProducts > 0 ? 'decrease' : 'neutral'
            }}
          />
        </div>

        {/* === SEGUNDA FILA DE MÉTRICAS === */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <DataCard
            icon={ShoppingCart}
            label="Órdenes Totales"
            value={stats.totalOrders}
            color="info"
            variant="minimal"
          />
          <DataCard
            icon={Clock}
            label="Órdenes Pendientes"
            value={stats.pendingOrders}
            color="warning"
            variant="minimal"
          />
          <DataCard
            icon={CheckCircle}
            label="Órdenes Completadas"
            value={stats.completedOrders}
            color="success"
            variant="minimal"
          />
          <DataCard
            icon={Users}
            label="Productos Bajo Stock"
            value={stats.lowStockProducts}
            color="error"
            variant="minimal"
          />
        </div>

        {/* === GRÁFICOS PRINCIPALES === */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-8">
          
          {/* Gráfico de Tendencias */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700 animate-fade-in-up">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Tendencias de Inventario
              </h3>
              <div className="flex items-center gap-2 text-sm text-gray-500 dark:text-gray-400">
                <div className="w-3 h-3 bg-primary-600 rounded-full"></div>
                <span>Últimos 7 días</span>
              </div>
            </div>
            <ModernChart
              type="inventory-trends"
              data={chartData.inventoryTrends}
              height={300}
            />
          </div>

          {/* Gráfico de Categorías */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700 animate-fade-in-up" style={{ animationDelay: '100ms' }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Distribución por Categorías
              </h3>
              <Button variant="ghost" size="sm" icon={<Eye className="w-4 h-4" />}>
                Ver detalles
              </Button>
            </div>
            <ModernChart
              type="product-categories"
              data={chartData.productCategories}
              height={300}
            />
          </div>
        </div>

        {/* === TERCERA FILA: STOCK Y RENDIMIENTO === */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
          
          {/* Niveles de Stock */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700 animate-fade-in-up" style={{ animationDelay: '200ms' }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Niveles de Stock por Producto
              </h3>
              <div className="flex items-center gap-2">
                <Button variant="ghost" size="sm" icon={<Filter className="w-4 h-4" />}>
                  Filtrar
                </Button>
                <Button variant="ghost" size="sm" icon={<Download className="w-4 h-4" />}>
                  Exportar
                </Button>
              </div>
            </div>
            <ModernChart
              type="stock-levels"
              data={chartData.stockLevels}
              height={280}
            />
          </div>

          {/* Métricas de Rendimiento */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700 animate-fade-in-up" style={{ animationDelay: '300ms' }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Métricas de Rendimiento
              </h3>
            </div>
            <ModernChart
              type="performance-metrics"
              data={chartData.performanceMetrics}
              height={280}
            />
          </div>
        </div>

        {/* === SECCIÓN DE DEMOSTRACIÓN DE LOCALIZACIÓN (SIMPLIFICADA) === */}
        <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700 mb-8 animate-fade-in-up" style={{ animationDelay: '400ms' }}>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 bg-primary-100 dark:bg-primary-900/30 rounded-xl flex items-center justify-center">
              <Globe className="w-5 h-5 text-primary-600 dark:text-primary-400" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Formateo Regional - {currentRegion}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                Ejemplos de adaptación automática de formatos
              </p>
            </div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 dark:text-white mb-2">💰 Monedas</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Precio:</span>
                  <span className="font-medium">{formatCurrency(1234.56)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Total:</span>
                  <span className="font-medium">{formatCurrency(stats.inventoryValue)}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 dark:text-white mb-2">📅 Fechas</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Hoy:</span>
                  <span className="font-medium">{formatDate(new Date(), 'short')}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Ayer:</span>
                  <span className="font-medium">{formatDate(new Date(Date.now() - 86400000), 'relative')}</span>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 dark:text-white mb-2">🔢 Números</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Productos:</span>
                  <span className="font-medium">{formatNumber(stats.totalProducts)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Porcentaje:</span>
                  <span className="font-medium">{formatNumber(0.85, { decimalPlaces: 0 })}%</span>
                </div>
              </div>
            </div>

            <div className="bg-primary-50 dark:bg-primary-900/20 rounded-lg p-4">
              <h4 className="font-medium text-gray-900 dark:text-white mb-2">🌍 Región</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Código:</span>
                  <span className="font-medium">{currentRegion}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600 dark:text-gray-400">Estado:</span>
                  <span className="text-green-600 dark:text-green-400 font-medium">Activo</span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* === ALERTAS Y ACCIONES RÁPIDAS === */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* Alertas Recientes */}
          <div className="lg:col-span-2 bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700 animate-fade-in-up" style={{ animationDelay: '500ms' }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Alertas Recientes
              </h3>
              <Button variant="ghost" size="sm" onClick={() => {}}>
                Ver todas
              </Button>
            </div>
            
            <div className="space-y-4">
              {alerts.length > 0 ? (
                alerts.slice(0, 3).map((alert, index) => (
                  <div
                    key={alert.id || index}
                    className="flex items-start gap-4 p-4 bg-gray-50 dark:bg-gray-700/50 rounded-xl border border-gray-200 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors duration-200"
                  >
                    <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                      alert.priority === 'critical' 
                        ? 'bg-red-100 dark:bg-red-900/30' 
                        : alert.priority === 'high'
                        ? 'bg-orange-100 dark:bg-orange-900/30'
                        : 'bg-blue-100 dark:bg-blue-900/30'
                    }`}>
                      <AlertTriangle className={`w-4 h-4 ${
                        alert.priority === 'critical' 
                          ? 'text-red-600 dark:text-red-400'
                          : alert.priority === 'high'
                          ? 'text-orange-600 dark:text-orange-400'
                          : 'text-blue-600 dark:text-blue-400'
                      }`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="text-sm font-medium text-gray-900 dark:text-white truncate">
                        {alert.title || 'Alerta del sistema'}
                      </h4>
                      <p className="text-sm text-gray-600 dark:text-gray-400 mt-1">
                        {alert.message || 'Descripción de la alerta'}
                      </p>
                      <p className="text-xs text-gray-500 dark:text-gray-500 mt-2">
                        {formatDate(new Date(alert.created_at || Date.now()), 'relative')}
                      </p>
                    </div>
                    <Button variant="ghost" size="sm" className="opacity-0 group-hover:opacity-100 transition-opacity">
                      <Eye className="w-4 h-4" />
                    </Button>
                  </div>
                ))
              ) : (
                <div className="text-center py-8">
                  <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-3" />
                  <p className="text-gray-500 dark:text-gray-400">No hay alertas pendientes</p>
                  <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">
                    Todos los sistemas funcionando correctamente
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Accesos Rápidos */}
          <div className="bg-white dark:bg-gray-800 rounded-2xl p-6 shadow-lg border border-gray-200 dark:border-gray-700 animate-fade-in-up" style={{ animationDelay: '600ms' }}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
                Accesos Rápidos
              </h3>
              <Button variant="ghost" size="sm" icon={<Search className="w-4 h-4" />}>
                Buscar
              </Button>
            </div>
            
            <div className="space-y-3">
              {quickActions.map((action, index) => {
                const IconComponent = action.icon;
                return (
                  <button
                    key={action.name}
                    onClick={action.action}
                    className={`w-full flex items-center gap-3 p-4 rounded-xl text-left transition-all duration-300 hover:scale-[1.02] group ${
                      action.color === 'primary' 
                        ? 'bg-primary-50 dark:bg-primary-900/20 hover:bg-primary-100 dark:hover:bg-primary-900/30'
                        : action.color === 'success'
                        ? 'bg-green-50 dark:bg-green-900/20 hover:bg-green-100 dark:hover:bg-green-900/30'
                        : action.color === 'warning'
                        ? 'bg-orange-50 dark:bg-orange-900/20 hover:bg-orange-100 dark:hover:bg-orange-900/30'
                        : 'bg-blue-50 dark:bg-blue-900/20 hover:bg-blue-100 dark:hover:bg-blue-900/30'
                    }`}
                  >
                    <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                      action.color === 'primary'
                        ? 'bg-primary-100 dark:bg-primary-800'
                        : action.color === 'success'
                        ? 'bg-green-100 dark:bg-green-800'
                        : action.color === 'warning'
                        ? 'bg-orange-100 dark:bg-orange-800'
                        : 'bg-blue-100 dark:bg-blue-800'
                    }`}>
                      <IconComponent className={`w-5 h-5 ${
                        action.color === 'primary'
                          ? 'text-primary-600 dark:text-primary-400'
                          : action.color === 'success'
                          ? 'text-green-600 dark:text-green-400'
                          : action.color === 'warning'
                          ? 'text-orange-600 dark:text-orange-400'
                          : 'text-blue-600 dark:text-blue-400'
                      }`} />
                    </div>
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900 dark:text-white group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                        {action.name}
                      </h4>
                      <p className="text-sm text-gray-500 dark:text-gray-400 mt-0.5">
                        {action.description}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Estado del Sistema */}
            <div className="mt-6 pt-6 border-t border-gray-200 dark:border-gray-700">
              <h4 className="text-sm font-medium text-gray-900 dark:text-white mb-3">
                Estado del Sistema
              </h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Base de Datos</span>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm text-green-600 dark:text-green-400">Online</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">API</span>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm text-green-600 dark:text-green-400">Online</span>
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Sync</span>
                  <div className="flex items-center gap-2">
                    <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                    <span className="text-sm text-blue-600 dark:text-blue-400">Sincronizado</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

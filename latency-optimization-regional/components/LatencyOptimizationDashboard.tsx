import React, { useState, useEffect } from 'react';
import { 
  useLatencyMonitoring, 
  useRegionalOptimization, 
  usePerformanceMetrics,
  useLatencyOptimizationDashboard 
} from '../hooks/useLatencyMonitoring';
import { 
  useEdgeFunctions, 
  useLatencyOptimization,
  useLatencyOptimizationDashboard as useLatencyDashboard
} from '../hooks/useRegionalOptimization';
import { NetworkCondition, PerformanceAlert, PerformanceMetrics } from '../types';

// Componente de tarjeta de métricas
interface MetricCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  status?: 'success' | 'warning' | 'error' | 'info';
  icon?: string;
}

function MetricCard({ title, value, subtitle, status = 'info', icon }: MetricCardProps) {
  const statusColors = {
    success: 'bg-green-100 text-green-800 border-green-200',
    warning: 'bg-yellow-100 text-yellow-800 border-yellow-200',
    error: 'bg-red-100 text-red-800 border-red-200',
    info: 'bg-blue-100 text-blue-800 border-blue-200'
  };

  return (
    <div className={`rounded-lg border p-4 ${statusColors[status]}`}>
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm font-medium">{title}</p>
          <p className="text-2xl font-bold">{value}</p>
          {subtitle && <p className="text-xs mt-1 opacity-75">{subtitle}</p>}
        </div>
        {icon && (
          <div className="text-2xl opacity-60">
            {icon}
          </div>
        )}
      </div>
    </div>
  );
}

// Componente de lista de alertas
function AlertsList({ alerts }: { alerts: PerformanceAlert[] }) {
  if (alerts.length === 0) {
    return (
      <div className="text-center py-4 text-gray-500">
        No hay alertas activas
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {alerts.slice(0, 5).map((alert) => (
        <div
          key={alert.id}
          className={`p-3 rounded border-l-4 ${
            alert.severity === 'critical' ? 'border-red-500 bg-red-50' :
            alert.severity === 'error' ? 'border-orange-500 bg-orange-50' :
            alert.severity === 'warning' ? 'border-yellow-500 bg-yellow-50' :
            'border-blue-500 bg-blue-50'
          }`}
        >
          <div className="flex justify-between items-start">
            <div>
              <p className="font-medium text-sm">{alert.type.toUpperCase()}</p>
              <p className="text-sm">{alert.message}</p>
              <p className="text-xs text-gray-600 mt-1">
                Región: {alert.regionId} | Valor: {alert.actualValue}
              </p>
            </div>
            <span className={`text-xs px-2 py-1 rounded ${
              alert.severity === 'critical' ? 'bg-red-200 text-red-800' :
              alert.severity === 'error' ? 'bg-orange-200 text-orange-800' :
              alert.severity === 'warning' ? 'bg-yellow-200 text-yellow-800' :
              'bg-blue-200 text-blue-800'
            }`}>
              {alert.severity}
            </span>
          </div>
        </div>
      ))}
    </div>
  );
}

// Componente de gráfico de tendencias
function TrendChart({ 
  data, 
  title 
}: { 
  data: { timestamp: string; value: number }[]; 
  title: string;
}) {
  if (!data || data.length === 0) {
    return (
      <div className="flex items-center justify-center h-32 text-gray-500">
        No hay datos disponibles
      </div>
    );
  }

  const maxValue = Math.max(...data.map(d => d.value));
  const minValue = Math.min(...data.map(d => d.value));

  return (
    <div className="space-y-2">
      <h4 className="font-medium text-sm">{title}</h4>
      <div className="h-32 relative bg-gray-50 rounded">
        <svg className="w-full h-full" viewBox="0 0 200 100">
          {data.map((point, index) => {
            const x = (index / (data.length - 1)) * 180 + 10;
            const y = 90 - ((point.value - minValue) / (maxValue - minValue)) * 80;
            
            return (
              <g key={index}>
                <circle
                  cx={x}
                  cy={y}
                  r="2"
                  fill="#3B82F6"
                  opacity={0.7}
                />
                {index > 0 && (
                  <line
                    x1={x - (200 / (data.length - 1))}
                    y1={90 - ((data[index - 1].value - minValue) / (maxValue - minValue)) * 80}
                    x2={x}
                    y2={y}
                    stroke="#3B82F6"
                    strokeWidth="1"
                    opacity={0.7}
                  />
                )}
              </g>
            );
          })}
        </svg>
        <div className="absolute bottom-1 left-1 text-xs text-gray-500">
          {minValue.toFixed(0)}
        </div>
        <div className="absolute top-1 left-1 text-xs text-gray-500">
          {maxValue.toFixed(0)}
        </div>
      </div>
    </div>
  );
}

// Componente principal del dashboard
export function LatencyOptimizationDashboard() {
  const [selectedRegion, setSelectedRegion] = useState<string>('us-east');
  const [viewMode, setViewMode] = useState<'overview' | 'detailed'>('overview');

  // Hooks
  const { 
    metrics, 
    networkConditions, 
    loading: latencyLoading, 
    isAnalyzing,
    startMonitoring,
    stopMonitoring,
    getLatencyTrend 
  } = useLatencyMonitoring(selectedRegion);

  const {
    optimizationResults,
    loading: optimizationLoading,
    optimizeForRequest,
    getOptimalRoute,
    getCacheStatus,
    getCDNStatus
  } = useRegionalOptimization();

  const {
    metrics: performanceMetrics,
    alerts,
    getTrends,
    resolveAlert,
    generateReport
  } = usePerformanceMetrics(selectedRegion);

  const {
    dashboardData,
    loading: dashboardLoading,
    refreshDashboard
  } = useLatencyDashboard();

  const {
    functionStatus,
    deployFunction,
    executeFunction,
    loading: edgeLoading
  } = useEdgeFunctions(selectedRegion);

  const {
    optimizationReport,
    overallScore,
    optimizeForRequest: optimizeLatency,
    getPerformanceSummary
  } = useLatencyOptimization();

  // Estados locales
  const [showAlerts, setShowAlerts] = useState(false);
  const [showOptimization, setShowOptimization] = useState(false);

  // Efectos
  useEffect(() => {
    if (!isAnalyzing) {
      startMonitoring();
    }
  }, [selectedRegion, isAnalyzing, startMonitoring]);

  // Funciones de utilidad
  const handleOptimize = async () => {
    if (!selectedRegion) return;

    const request = {
      id: 'optimize-' + Date.now(),
      userId: 'dashboard',
      regionId: selectedRegion,
      endpoint: '/api/optimize',
      timestamp: new Date(),
      priority: 'normal' as const,
      requirements: {
        maxLatency: 300,
        minBandwidth: 10,
        maxPacketLoss: 2
      },
      routingPreference: {}
    };

    try {
      await optimizeForRequest(request);
      await optimizeLatency(request);
      setShowOptimization(true);
    } catch (error) {
      console.error('Optimization failed:', error);
    }
  };

  const handleGenerateReport = async () => {
    const period = {
      start: new Date(Date.now() - 24 * 60 * 60 * 1000), // 24 horas atrás
      end: new Date()
    };

    try {
      await generateReport(period);
      await refreshDashboard();
    } catch (error) {
      console.error('Report generation failed:', error);
    }
  };

  const getStatusColor = (metric?: PerformanceMetrics) => {
    if (!metric) return 'info';
    if (metric.averageLatency > 500 || metric.errorRate > 10) return 'error';
    if (metric.averageLatency > 200 || metric.errorRate > 5) return 'warning';
    return 'success';
  };

  const regions = [
    { id: 'us-east', name: 'US East' },
    { id: 'us-west', name: 'US West' },
    { id: 'europe-west', name: 'Europe West' },
    { id: 'asia-pacific', name: 'Asia Pacific' },
    { id: 'south-america', name: 'South America' },
    { id: 'africa', name: 'Africa' }
  ];

  // Loading state
  if (latencyLoading || dashboardLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2">Cargando dashboard...</span>
      </div>
    );
  }

  return (
    <div className="space-y-6 p-6 bg-gray-50 min-h-screen">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">
            Sistema de Optimización de Latencia Regional
          </h1>
          <p className="text-gray-600 mt-1">
            Monitoreo y optimización en tiempo real
          </p>
        </div>
        
        <div className="flex space-x-3">
          <button
            onClick={() => setShowAlerts(!showAlerts)}
            className={`px-4 py-2 rounded-lg font-medium ${
              alerts.length > 0 
                ? 'bg-red-100 text-red-800 hover:bg-red-200' 
                : 'bg-green-100 text-green-800 hover:bg-green-200'
            }`}
          >
            {alerts.length > 0 ? `${alerts.length} Alertas` : 'Sin Alertas'}
          </button>
          
          <button
            onClick={handleGenerateReport}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
          >
            Generar Reporte
          </button>
          
          <button
            onClick={handleOptimize}
            disabled={optimizationLoading}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
          >
            {optimizationLoading ? 'Optimizando...' : 'Optimizar'}
          </button>
        </div>
      </div>

      {/* Overview Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <MetricCard
          title="Latencia Promedio"
          value={metrics?.averageLatency ? `${metrics.averageLatency}ms` : 'N/A'}
          subtitle={selectedRegion}
          status={getStatusColor(metrics)}
          icon="⚡"
        />
        
        <MetricCard
          title="Tasa de Éxito"
          value={metrics?.successRate ? `${metrics.successRate.toFixed(1)}%` : 'N/A'}
          subtitle="Últimos 5 min"
          status={metrics && metrics.successRate > 95 ? 'success' : 'warning'}
          icon="✅"
        />
        
        <MetricCard
          title="Cache Hit Rate"
          value={metrics?.cacheHitRate ? `${metrics.cacheHitRate.toFixed(1)}%` : 'N/A'}
          subtitle="Eficiencia de cache"
          status={metrics && metrics.cacheHitRate > 70 ? 'success' : 'warning'}
          icon="📦"
        />
        
        <MetricCard
          title="Score General"
          value={overallScore ? `${overallScore}/100` : 'N/A'}
          subtitle="Optimización completa"
          status={overallScore > 80 ? 'success' : overallScore > 60 ? 'warning' : 'error'}
          icon="🎯"
        />
      </div>

      {/* Controls */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex flex-wrap gap-4 items-center">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Región
            </label>
            <select
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              {regions.map(region => (
                <option key={region.id} value={region.id}>
                  {region.name}
                </option>
              ))}
            </select>
          </div>
          
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Vista
            </label>
            <div className="flex space-x-2">
              <button
                onClick={() => setViewMode('overview')}
                className={`px-4 py-2 rounded-lg ${
                  viewMode === 'overview' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                Resumen
              </button>
              <button
                onClick={() => setViewMode('detailed')}
                className={`px-4 py-2 rounded-lg ${
                  viewMode === 'detailed' 
                    ? 'bg-blue-600 text-white' 
                    : 'bg-gray-200 text-gray-700'
                }`}
              >
                Detallada
              </button>
            </div>
          </div>

          <div className="flex-1" />
          
          <div className="flex space-x-2">
            <span className={`px-3 py-1 rounded-full text-sm ${
              isAnalyzing ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
            }`}>
              {isAnalyzing ? '🟢 Monitoreando' : '⚫ Detenido'}
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Performance Metrics */}
        <div className="lg:col-span-2 space-y-6">
          {/* Network Conditions */}
          <div className="bg-white rounded-lg shadow p-6">
            <h3 className="text-lg font-semibold mb-4">Condiciones de Red</h3>
            
            {networkConditions.has(selectedRegion) ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center">
                  <p className="text-sm text-gray-600">Latencia</p>
                  <p className="text-2xl font-bold">
                    {networkConditions.get(selectedRegion)?.latency}ms
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Ancho de Banda</p>
                  <p className="text-2xl font-bold">
                    {networkConditions.get(selectedRegion)?.bandwidth.download}Mbps
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Pérdida de Paquetes</p>
                  <p className="text-2xl font-bold">
                    {networkConditions.get(selectedRegion)?.packetLoss.toFixed(1)}%
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-gray-500">No hay datos de red disponibles</p>
            )}
          </div>

          {/* Optimization Results */}
          {showOptimization && optimizationResults && (
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold mb-4">Resultados de Optimización</h3>
              
              <div className="space-y-4">
                {optimizationResults.routing && (
                  <div className="border rounded p-4">
                    <h4 className="font-medium mb-2">Routing Inteligente</h4>
                    <p className="text-sm text-gray-600">
                      Latencia estimada: {optimizationResults.routing.currentRoute?.latency}ms
                    </p>
                    <p className="text-sm text-gray-600">
                      Confiabilidad: {optimizationResults.routing.currentRoute?.reliability}%
                    </p>
                  </div>
                )}
                
                {optimizationResults.caching && (
                  <div className="border rounded p-4">
                    <h4 className="font-medium mb-2">Caching Regional</h4>
                    <p className="text-sm text-gray-600">
                      Cache hit rate: {Object.values(optimizationResults.caching)[0]?.hitRate || 0}%
                    </p>
                  </div>
                )}
                
                {optimizationResults.compression && (
                  <div className="border rounded p-4">
                    <h4 className="font-medium mb-2">Compresión Adaptativa</h4>
                    <p className="text-sm text-gray-600">
                      Ratio de compresión: {optimizationResults.compression.compressionRatio}%
                    </p>
                    <p className="text-sm text-gray-600">
                      Algoritmo: {optimizationResults.compression.algorithm}
                    </p>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Performance Summary */}
          {getPerformanceSummary() && (
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold mb-4">Resumen de Performance</h3>
              
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center">
                  <p className="text-sm text-gray-600">Score Routing</p>
                  <p className="text-xl font-bold text-blue-600">
                    {getPerformanceSummary()?.routingScore}/100
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Score CDN</p>
                  <p className="text-xl font-bold text-green-600">
                    {getPerformanceSummary()?.cdnScore.toFixed(0)}/100
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Score Compresión</p>
                  <p className="text-xl font-bold text-purple-600">
                    {getPerformanceSummary()?.compressionScore}/100
                  </p>
                </div>
                <div className="text-center">
                  <p className="text-sm text-gray-600">Score General</p>
                  <p className="text-xl font-bold text-orange-600">
                    {getPerformanceSummary()?.overallScore}/100
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Sidebar */}
        <div className="space-y-6">
          {/* Active Alerts */}
          {showAlerts && (
            <div className="bg-white rounded-lg shadow p-6">
              <div className="flex justify-between items-center mb-4">
                <h3 className="text-lg font-semibold">Alertas Activas</h3>
                <button
                  onClick={() => setShowAlerts(false)}
                  className="text-gray-500 hover:text-gray-700"
                >
                  ✕
                </button>
              </div>
              <AlertsList alerts={alerts} />
            </div>
          )}

          {/* Edge Functions Status */}
          {functionStatus && functionStatus.length > 0 && (
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold mb-4">Edge Functions</h3>
              
              <div className="space-y-3">
                {functionStatus.slice(0, 3).map((func: any) => (
                  <div key={func.id} className="border rounded p-3">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-medium text-sm">{func.name}</p>
                        <p className="text-xs text-gray-600">
                          {func.responseTime}ms • {func.memory}MB
                        </p>
                      </div>
                      <span className={`text-xs px-2 py-1 rounded ${
                        func.status === 'active' ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                      }`}>
                        {func.status}
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Dashboard Overview */}
          {dashboardData && (
            <div className="bg-white rounded-lg shadow p-6">
              <h3 className="text-lg font-semibold mb-4">Resumen General</h3>
              
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Regiones Monitoreadas</span>
                  <span className="font-medium">{dashboardData.overview.totalRegions}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Optimizaciones Activas</span>
                  <span className="font-medium">{dashboardData.overview.activeOptimizations}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Latencia Promedio</span>
                  <span className="font-medium">
                    {dashboardData.overview.averageLatency.toFixed(0)}ms
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-gray-600">Score General</span>
                  <span className="font-medium">
                    {dashboardData.overview.overallScore.toFixed(0)}/100
                  </span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export default LatencyOptimizationDashboard;
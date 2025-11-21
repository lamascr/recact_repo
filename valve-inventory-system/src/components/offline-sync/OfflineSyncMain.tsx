/**
 * Componente principal de sincronización offline
 * Integra todos los componentes y funcionalidades del sistema avanzado
 */

import React, { useState, useEffect } from 'react';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui';
import { 
  Activity, 
  Settings, 
  AlertTriangle, 
  BarChart3, 
  Cloud, 
  CloudOff,
  RefreshCw,
  Shield,
  Database,
  TrendingUp,
  Wifi,
  WifiOff
} from 'lucide-react';
import { Button } from '@/components/ui';
import { 
  AdvancedOfflineStatusIndicator,
  OfflineSyncDashboard,
  OfflineSyncSettings,
  ConflictManager
} from './AdvancedOfflineComponents';
import { useOfflineSync, usePerformanceMetrics } from '@/hooks/useOfflineSyncAdvanced';
import { offlineSyncManager } from '@/lib/offline-sync-advanced';

// ====================
// COMPONENTE PRINCIPAL
// ====================

export function OfflineSyncMain() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [isVisible, setIsVisible] = useState(true);
  
  const { 
    isOnline, 
    networkQuality, 
    pendingOperations, 
    conflicts, 
    isSyncing,
    error,
    clearError,
    sync,
    forceSync
  } = useOfflineSync();

  const { metrics, isGoodPerformance } = usePerformanceMetrics();

  // Auto-sync cuando vuelve la conexión
  useEffect(() => {
    if (isOnline && pendingOperations > 0 && !isSyncing) {
      const timer = setTimeout(() => {
        sync().catch(console.error);
      }, 2000);

      return () => clearTimeout(timer);
    }
  }, [isOnline, pendingOperations, isSyncing, sync]);

  // Registrar Service Worker para sincronización en background
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw-offline-sync.js')
        .then((registration) => {
          console.log('Service Worker registrado:', registration);
        })
        .catch((error) => {
          console.warn('No se pudo registrar Service Worker:', error);
        });
    }
  }, []);

  const handleQuickSync = async () => {
    try {
      await forceSync();
    } catch (error) {
      console.error('Error en sincronización rápida:', error);
    }
  };

  // Indicador flotante compacto
  if (!isVisible) {
    return (
      <div className="fixed bottom-4 right-4 z-50">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setIsVisible(true)}
          className="rounded-full h-12 w-12 p-0 shadow-lg"
        >
          <Cloud className="h-5 w-5" />
        </Button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      {/* Header con indicadores de estado */}
      <div className="bg-white dark:bg-gray-800 border-b border-gray-200 dark:border-gray-700">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Logo y título */}
            <div className="flex items-center gap-3">
              <div className="flex items-center gap-2">
                {isOnline ? (
                  <Cloud className="h-6 w-6 text-blue-500" />
                ) : (
                  <CloudOff className="h-6 w-6 text-orange-500" />
                )}
                <h1 className="text-xl font-bold text-gray-900 dark:text-white">
                  Sistema Offline
                </h1>
              </div>
              
              {/* Indicador de calidad de red */}
              <div className="flex items-center gap-1 px-2 py-1 bg-gray-100 dark:bg-gray-700 rounded-full">
                {isOnline ? (
                  <Wifi className="h-3 w-3 text-green-500" />
                ) : (
                  <WifiOff className="h-3 w-3 text-red-500" />
                )}
                <span className="text-xs font-medium capitalize text-gray-700 dark:text-gray-300">
                  {networkQuality}
                </span>
              </div>
            </div>

            {/* Indicadores de estado */}
            <div className="flex items-center gap-4">
              {/* Métricas rápidas */}
              {metrics && (
                <div className="hidden md:flex items-center gap-4 text-sm">
                  <div className="flex items-center gap-1">
                    <Database className="h-4 w-4 text-gray-500" />
                    <span className="text-gray-600 dark:text-gray-400">
                      {metrics.databaseSize} reg.
                    </span>
                  </div>
                  
                  <div className="flex items-center gap-1">
                    <Activity className="h-4 w-4 text-blue-500" />
                    <span className="text-gray-600 dark:text-gray-400">
                      {pendingOperations} pend.
                    </span>
                  </div>
                  
                  {conflicts > 0 && (
                    <div className="flex items-center gap-1">
                      <AlertTriangle className="h-4 w-4 text-red-500" />
                      <span className="text-gray-600 dark:text-gray-400">
                        {conflicts} conflict.
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Indicador avanzado */}
              <AdvancedOfflineStatusIndicator />

              {/* Botón de sincronización rápida */}
              <Button
                size="sm"
                onClick={handleQuickSync}
                disabled={!isOnline || isSyncing}
                className="gap-2"
              >
                <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
                <span className="hidden sm:inline">Sync</span>
              </Button>

              {/* Botón minimizar */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setIsVisible(false)}
                className="h-8 w-8 p-0"
              >
                ×
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Alerta de error */}
      {error && (
        <div className="bg-red-50 dark:bg-red-900/20 border-b border-red-200 dark:border-red-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between py-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-red-500" />
                <span className="text-sm text-red-700 dark:text-red-300">{error}</span>
              </div>
              <Button variant="ghost" size="sm" onClick={clearError}>
                ×
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Alerta de conflictos */}
      {conflicts > 0 && (
        <div className="bg-orange-50 dark:bg-orange-900/20 border-b border-orange-200 dark:border-orange-800">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="flex items-center justify-between py-3">
              <div className="flex items-center gap-2">
                <AlertTriangle className="h-4 w-4 text-orange-500" />
                <span className="text-sm text-orange-700 dark:text-orange-300">
                  Tienes {conflicts} conflicto{conflicts !== 1 ? 's' : ''} que requiere{conflicts !== 1 ? 'n' : ''} atención
                </span>
              </div>
              <Button 
                variant="outline" 
                size="sm"
                onClick={() => setActiveTab('conflicts')}
              >
                Resolver
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Contenido principal */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          {/* Navegación de pestañas */}
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="dashboard" className="gap-2">
              <BarChart3 className="h-4 w-4" />
              Dashboard
            </TabsTrigger>
            
            <TabsTrigger value="conflicts" className="gap-2">
              <AlertTriangle className="h-4 w-4" />
              Conflictos
              {conflicts > 0 && (
                <span className="ml-1 px-1.5 py-0.5 text-xs bg-red-500 text-white rounded-full">
                  {conflicts}
                </span>
              )}
            </TabsTrigger>
            
            <TabsTrigger value="settings" className="gap-2">
              <Settings className="h-4 w-4" />
              Configuración
            </TabsTrigger>
            
            <TabsTrigger value="performance" className="gap-2">
              <TrendingUp className="h-4 w-4" />
              Rendimiento
            </TabsTrigger>
          </TabsList>

          {/* Dashboard */}
          <TabsContent value="dashboard" className="space-y-6">
            {/* Estadísticas rápidas */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Estado de conexión */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Estado</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {isOnline ? 'En línea' : 'Offline'}
                    </p>
                  </div>
                  {isOnline ? (
                    <Cloud className="h-8 w-8 text-green-500" />
                  ) : (
                    <CloudOff className="h-8 w-8 text-orange-500" />
                  )}
                </div>
              </div>

              {/* Rendimiento */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Rendimiento</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {isGoodPerformance ? 'Óptimo' : 'Mejorable'}
                    </p>
                  </div>
                  {isGoodPerformance ? (
                    <TrendingUp className="h-8 w-8 text-green-500" />
                  ) : (
                    <TrendingDown className="h-8 w-8 text-orange-500" />
                  )}
                </div>
              </div>

              {/* Sincronización */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Pending</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {pendingOperations}
                    </p>
                  </div>
                  <Activity className="h-8 w-8 text-blue-500" />
                </div>
              </div>

              {/* Conflictos */}
              <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm text-gray-600 dark:text-gray-400">Conflictos</p>
                    <p className="text-lg font-semibold text-gray-900 dark:text-white">
                      {conflicts}
                    </p>
                  </div>
                  <AlertTriangle className="h-8 w-8 text-red-500" />
                </div>
              </div>
            </div>

            {/* Dashboard completo */}
            <OfflineSyncDashboard />
          </TabsContent>

          {/* Gestión de conflictos */}
          <TabsContent value="conflicts" className="space-y-6">
            <ConflictManager />
          </TabsContent>

          {/* Configuración */}
          <TabsContent value="settings" className="space-y-6">
            <OfflineSyncSettings />
          </TabsContent>

          {/* Rendimiento */}
          <TabsContent value="performance" className="space-y-6">
            <PerformanceMetricsView />
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
}

// ====================
// COMPONENTE DE MÉTRICAS DE RENDIMIENTO
// ====================

function PerformanceMetricsView() {
  const { metrics, loading, error, refresh, isGoodPerformance } = usePerformanceMetrics();
  const { networkQuality, isOnline } = useOfflineSync();

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="text-center py-12">
        <AlertTriangle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          Error cargando métricas
        </h3>
        <p className="text-gray-600 dark:text-gray-400 mb-4">{error}</p>
        <Button onClick={refresh}>Reintentar</Button>
      </div>
    );
  }

  if (!metrics) {
    return null;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Métricas de Rendimiento</h2>
          <p className="text-gray-600 dark:text-gray-400">
            Monitorea el rendimiento y la eficiencia del sistema offline
          </p>
        </div>
        <Button onClick={refresh} variant="outline" className="gap-2">
          <RefreshCw className="h-4 w-4" />
          Actualizar
        </Button>
      </div>

      {/* Resumen general */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Resumen General</h3>
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${
            isGoodPerformance 
              ? 'bg-green-100 text-green-700' 
              : 'bg-yellow-100 text-yellow-700'
          }`}>
            {isGoodPerformance ? 'Rendimiento Óptimo' : 'Rendimiento Mejorable'}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
              {metrics.successRate.toFixed(1)}%
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Tasa de Éxito</div>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
              <div 
                className={`h-2 rounded-full ${
                  metrics.successRate >= 90 ? 'bg-green-500' : 'bg-yellow-500'
                }`}
                style={{ width: `${Math.min(metrics.successRate, 100)}%` }}
              />
            </div>
          </div>

          <div className="text-center">
            <div className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
              {metrics.averageSyncTime.toFixed(1)}s
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Tiempo Promedio</div>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
              <div 
                className={`h-2 rounded-full ${
                  metrics.averageSyncTime <= 5 ? 'bg-green-500' : 
                  metrics.averageSyncTime <= 15 ? 'bg-yellow-500' : 'bg-red-500'
                }`}
                style={{ width: `${Math.min((20 - metrics.averageSyncTime) / 20 * 100, 100)}%` }}
              />
            </div>
          </div>

          <div className="text-center">
            <div className="text-3xl font-bold text-gray-900 dark:text-white mb-1">
              {metrics.syncHistory.length}
            </div>
            <div className="text-sm text-gray-600 dark:text-gray-400">Sincronizaciones</div>
            <div className="w-full bg-gray-200 rounded-full h-2 mt-2">
              <div 
                className="bg-blue-500 h-2 rounded-full"
                style={{ width: `${Math.min(metrics.syncHistory.length / 50 * 100, 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Métricas detalladas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Almacenamiento */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Database className="h-5 w-5" />
            Almacenamiento Local
          </h3>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Registros almacenados</span>
              <span className="font-semibold">{metrics.databaseSize}</span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Tamaño de cola</span>
              <span className="font-semibold">{metrics.queueSize}</span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Conflictos pendientes</span>
              <span className="font-semibold">{metrics.conflictCount}</span>
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Uso estimado de almacenamiento</span>
                <span>~{Math.round(metrics.databaseSize * 0.5)}MB</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full"
                  style={{ width: `${Math.min((metrics.databaseSize / 10000) * 100, 100)}%` }}
                />
              </div>
            </div>
          </div>
        </div>

        {/* Conectividad */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Wifi className="h-5 w-5" />
            Conectividad
          </h3>
          
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Estado de conexión</span>
              <div className="flex items-center gap-2">
                {isOnline ? (
                  <>
                    <div className="h-2 w-2 bg-green-500 rounded-full"></div>
                    <span className="text-sm font-semibold text-green-600">En línea</span>
                  </>
                ) : (
                  <>
                    <div className="h-2 w-2 bg-red-500 rounded-full"></div>
                    <span className="text-sm font-semibold text-red-600">Sin conexión</span>
                  </>
                )}
              </div>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Calidad de red</span>
              <span className="font-semibold capitalize">{networkQuality}</span>
            </div>
            
            <div className="flex justify-between items-center">
              <span className="text-sm text-gray-600 dark:text-gray-400">Ancho de banda</span>
              <span className="font-semibold">
                {metrics.networkBandwidth > 0 
                  ? `${(metrics.networkBandwidth / 1024 / 1024).toFixed(1)} Mbps`
                  : 'Calculando...'
                }
              </span>
            </div>

            <div className="pt-3 border-t border-gray-200 dark:border-gray-700">
              <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                Recomendaciones de red:
              </div>
              <ul className="text-xs text-gray-500 space-y-1">
                <li>• Usa WiFi para sincronizaciones grandes</li>
                <li>• Activa compresión en conexiones lentas</li>
                <li>• Las operaciones críticas se sincronizan primero</li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      {/* Historial de sincronizaciones */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
          Historial de Sincronizaciones
        </h3>
        
        {metrics.syncHistory.length === 0 ? (
          <div className="text-center py-8">
            <Activity className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600 dark:text-gray-400">
              No hay historial de sincronizaciones disponible
            </p>
          </div>
        ) : (
          <div className="space-y-3 max-h-64 overflow-y-auto">
            {metrics.syncHistory.slice(-10).reverse().map((sync: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 dark:bg-gray-700 rounded-lg">
                <div className="flex items-center gap-3">
                  {sync.success ? (
                    <Shield className="h-4 w-4 text-green-500" />
                  ) : (
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                  )}
                  <div>
                    <div className="text-sm font-medium text-gray-900 dark:text-white">
                      {sync.success ? 'Sincronización exitosa' : 'Sincronización fallida'}
                    </div>
                    <div className="text-xs text-gray-500">
                      {new Date(sync.timestamp).toLocaleString()}
                    </div>
                  </div>
                </div>
                
                <div className="text-right text-sm text-gray-600 dark:text-gray-400">
                  <div>{sync.recordsProcessed || 0} registros</div>
                  <div>{sync.duration ? `${sync.duration.toFixed(1)}s` : 'N/A'}</div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default OfflineSyncMain;

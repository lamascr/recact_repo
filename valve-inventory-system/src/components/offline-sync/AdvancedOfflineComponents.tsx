/**
 * Componentes avanzados de interfaz para el sistema de sincronización offline
 * 
 * Incluye:
 * - Dashboard de estado de sincronización
 * - Panel de configuración avanzada
 * - Visualización de conflictos
 * - Métricas de rendimiento
 * - Indicadores visuales en tiempo real
 */

import React, { useState } from 'react';
import { 
  Cloud, 
  CloudOff, 
  RefreshCw, 
  AlertTriangle, 
  CheckCircle2, 
  XCircle, 
  Wifi, 
  WifiOff,
  Settings,
  BarChart3,
  Conflict,
  Clock,
  Database,
  Network,
  Zap,
  TrendingUp,
  TrendingDown,
  Activity,
  AlertCircle,
  Download,
  Upload,
  Sync,
  Shield,
  Server,
  Smartphone,
  Monitor
} from 'lucide-react';

import { Button } from '@/components/ui';
import { useOfflineSync, usePerformanceMetrics, useOfflineConfig } from '@/hooks/useOfflineSyncAdvanced';

// ====================
// INDICADOR DE ESTADO PRINCIPAL
// ====================

export function AdvancedOfflineStatusIndicator() {
  const { 
    isOnline, 
    networkQuality, 
    pendingOperations, 
    conflicts, 
    lastSync, 
    isSyncing,
    syncProgress,
    sync,
    error,
    clearError
  } = useOfflineSync();

  const [showDetails, setShowDetails] = useState(false);

  const getStatusColor = () => {
    if (!isOnline) return 'bg-orange-500';
    if (conflicts > 0) return 'bg-red-500';
    if (pendingOperations > 0) return 'bg-yellow-500';
    if (isSyncing) return 'bg-blue-500';
    return 'bg-green-500';
  };

  const getStatusIcon = () => {
    if (!isOnline) return <CloudOff className="h-4 w-4" />;
    if (conflicts > 0) return <Conflict className="h-4 w-4" />;
    if (isSyncing) return <RefreshCw className="h-4 w-4 animate-spin" />;
    if (pendingOperations > 0) return <Cloud className="h-4 w-4" />;
    return <CheckCircle2 className="h-4 w-4" />;
  };

  const getStatusText = () => {
    if (!isOnline) return 'Sin conexión';
    if (conflicts > 0) return `${conflicts} conflicto${conflicts !== 1 ? 's' : ''}`;
    if (isSyncing) return 'Sincronizando...';
    if (pendingOperations > 0) return `${pendingOperations} pendiente${pendingOperations !== 1 ? 's' : ''}`;
    return 'Sincronizado';
  };

  const getNetworkQualityIcon = (quality: string) => {
    switch (quality) {
      case 'excellent': return <Zap className="h-3 w-3 text-green-500" />;
      case 'good': return <Wifi className="h-3 w-3 text-blue-500" />;
      case 'poor': return <WifiOff className="h-3 w-3 text-orange-500" />;
      case 'slow': return <AlertCircle className="h-3 w-3 text-red-500" />;
      default: return <Network className="h-3 w-3 text-gray-500" />;
    }
  };

  return (
    <div className="relative">
      {/* Indicador principal */}
      <div 
        className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium cursor-pointer transition-all hover:shadow-md ${getStatusColor()} text-white`}
        onClick={() => setShowDetails(!showDetails)}
      >
        {getStatusIcon()}
        <span className="hidden sm:inline">{getStatusText()}</span>
        {getNetworkQualityIcon(networkQuality)}
        
        {/* Barra de progreso para sincronización */}
        {isSyncing && (
          <div className="absolute top-0 left-0 right-0 h-1 bg-black/20 rounded-full overflow-hidden">
            <div 
              className="h-full bg-white transition-all duration-300"
              style={{ width: `${syncProgress}%` }}
            />
          </div>
        )}
      </div>

      {/* Panel de detalles desplegable */}
      {showDetails && (
        <div className="absolute top-full left-0 mt-2 w-80 bg-white dark:bg-gray-800 rounded-lg shadow-xl border border-gray-200 dark:border-gray-700 p-4 z-50">
          <div className="space-y-3">
            {/* Estado de conexión */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">Conexión</span>
              <div className="flex items-center gap-2">
                {isOnline ? (
                  <>
                    <Wifi className="h-4 w-4 text-green-500" />
                    <span className="text-sm font-medium text-green-700 dark:text-green-400">En línea</span>
                  </>
                ) : (
                  <>
                    <WifiOff className="h-4 w-4 text-red-500" />
                    <span className="text-sm font-medium text-red-700 dark:text-red-400">Sin conexión</span>
                  </>
                )}
              </div>
            </div>

            {/* Calidad de red */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">Calidad de red</span>
              <div className="flex items-center gap-2">
                {getNetworkQualityIcon(networkQuality)}
                <span className="text-sm font-medium capitalize">{networkQuality}</span>
              </div>
            </div>

            {/* Operaciones pendientes */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">Operaciones pendientes</span>
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-blue-500" />
                <span className="text-sm font-medium text-blue-700 dark:text-blue-400">{pendingOperations}</span>
              </div>
            </div>

            {/* Conflictos */}
            {conflicts > 0 && (
              <div className="flex items-center justify-between">
                <span className="text-sm text-gray-600 dark:text-gray-400">Conflictos</span>
                <div className="flex items-center gap-2">
                  <AlertTriangle className="h-4 w-4 text-red-500" />
                  <span className="text-sm font-medium text-red-700 dark:text-red-400">{conflicts}</span>
                </div>
              </div>
            )}

            {/* Última sincronización */}
            <div className="flex items-center justify-between">
              <span className="text-sm text-gray-600 dark:text-gray-400">Última sync</span>
              <span className="text-sm font-medium">
                {lastSync ? lastSync.toLocaleTimeString() : 'Nunca'}
              </span>
            </div>

            {/* Error actual */}
            {error && (
              <div className="bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg p-2">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <XCircle className="h-4 w-4 text-red-500" />
                    <span className="text-sm text-red-700 dark:text-red-400 truncate">{error}</span>
                  </div>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={clearError}
                    className="h-6 w-6 p-0 text-red-500 hover:text-red-700"
                  >
                    ×
                  </Button>
                </div>
              </div>
            )}

            {/* Acciones */}
            <div className="flex gap-2 pt-2 border-t border-gray-200 dark:border-gray-700">
              <Button
                size="sm"
                onClick={sync}
                disabled={!isOnline || isSyncing}
                className="flex-1 gap-2"
              >
                <RefreshCw className={`h-3 w-3 ${isSyncing ? 'animate-spin' : ''}`} />
                Sincronizar
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ====================
// DASHBOARD DE SINCRONIZACIÓN
// ====================

export function OfflineSyncDashboard() {
  const { 
    isOnline, 
    networkQuality, 
    pendingOperations, 
    conflicts, 
    lastSync, 
    isSyncing,
    sync,
    syncProgress
  } = useOfflineSync();

  const { metrics, loading: metricsLoading } = usePerformanceMetrics();

  const getNetworkQualityColor = (quality: string) => {
    switch (quality) {
      case 'excellent': return 'text-green-600 bg-green-100';
      case 'good': return 'text-blue-600 bg-blue-100';
      case 'poor': return 'text-orange-600 bg-orange-100';
      case 'slow': return 'text-red-600 bg-red-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getSyncStatusIcon = () => {
    if (isSyncing) return <RefreshCw className="h-5 w-5 animate-spin text-blue-500" />;
    if (!isOnline) return <WifiOff className="h-5 w-5 text-orange-500" />;
    if (conflicts > 0) return <AlertTriangle className="h-5 w-5 text-red-500" />;
    if (pendingOperations > 0) return <Clock className="h-5 w-5 text-yellow-500" />;
    return <CheckCircle2 className="h-5 w-5 text-green-500" />;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Sincronización Offline</h2>
          <p className="text-gray-600 dark:text-gray-400">
            Gestiona el modo offline y la sincronización de datos
          </p>
        </div>
        <Button 
          onClick={sync}
          disabled={!isOnline || isSyncing}
          className="gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${isSyncing ? 'animate-spin' : ''}`} />
          {isSyncing ? 'Sincronizando...' : 'Sincronizar Ahora'}
        </Button>
      </div>

      {/* Estadísticas principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Estado de conexión */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Estado</p>
              <p className="text-lg font-semibold text-gray-900 dark:text-white">
                {isOnline ? 'En línea' : 'Sin conexión'}
              </p>
            </div>
            {getSyncStatusIcon()}
          </div>
          
          {/* Barra de progreso para sincronización */}
          {isSyncing && (
            <div className="mt-3">
              <div className="flex justify-between text-xs text-gray-500 mb-1">
                <span>Progreso</span>
                <span>{syncProgress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div 
                  className="bg-blue-500 h-2 rounded-full transition-all duration-300"
                  style={{ width: `${syncProgress}%` }}
                />
              </div>
            </div>
          )}
        </div>

        {/* Calidad de red */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Calidad de Red</p>
              <p className="text-lg font-semibold capitalize text-gray-900 dark:text-white">
                {networkQuality}
              </p>
            </div>
            <div className={`px-2 py-1 rounded-full text-xs font-medium ${getNetworkQualityColor(networkQuality)}`}>
              {networkQuality === 'excellent' && 'Excelente'}
              {networkQuality === 'good' && 'Buena'}
              {networkQuality === 'poor' && 'Pobre'}
              {networkQuality === 'slow' && 'Lenta'}
              {networkQuality === 'unknown' && 'Desconocida'}
            </div>
          </div>
        </div>

        {/* Operaciones pendientes */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Operaciones Pendientes</p>
              <p className="text-2xl font-bold text-blue-600">{pendingOperations}</p>
            </div>
            <Clock className="h-8 w-8 text-blue-500" />
          </div>
          <p className="text-xs text-gray-500 mt-1">
            Se sincronizarán automáticamente al reconectar
          </p>
        </div>

        {/* Conflictos */}
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600 dark:text-gray-400">Conflictos</p>
              <p className="text-2xl font-bold text-red-600">{conflicts}</p>
            </div>
            <Conflict className="h-8 w-8 text-red-500" />
          </div>
          {conflicts > 0 && (
            <p className="text-xs text-red-500 mt-1">
              Requieren resolución manual
            </p>
          )}
        </div>
      </div>

      {/* Métricas detalladas */}
      {!metricsLoading && metrics && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Almacenamiento */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <Database className="h-5 w-5" />
              Almacenamiento Local
            </h3>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">Registros en caché</span>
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

              {/* Barra de uso de almacenamiento */}
              <div>
                <div className="flex justify-between text-xs text-gray-500 mb-1">
                  <span>Uso estimado</span>
                  <span>~{Math.round(metrics.databaseSize * 0.5)}MB</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div 
                    className="bg-green-500 h-2 rounded-full"
                    style={{ width: `${Math.min((metrics.databaseSize / 10000) * 100, 100)}%` }}
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Rendimiento */}
          <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Rendimiento
            </h3>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">Tasa de éxito</span>
                <div className="flex items-center gap-2">
                  <span className="font-semibold">{metrics.successRate.toFixed(1)}%</span>
                  {metrics.successRate >= 90 ? (
                    <TrendingUp className="h-4 w-4 text-green-500" />
                  ) : (
                    <TrendingDown className="h-4 w-4 text-red-500" />
                  )}
                </div>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">Tiempo promedio de sync</span>
                <span className="font-semibold">{metrics.averageSyncTime.toFixed(1)}s</span>
              </div>
              
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-600 dark:text-gray-400">Historial de sincronizaciones</span>
                <span className="font-semibold">{metrics.syncHistory.length}</span>
              </div>

              {/* Indicador de rendimiento */}
              <div className="pt-2 border-t border-gray-200 dark:border-gray-700">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm text-gray-600 dark:text-gray-400">Estado de rendimiento</span>
                  <span className={`px-2 py-1 rounded-full text-xs font-medium ${
                    metrics.successRate >= 90 ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'
                  }`}>
                    {metrics.successRate >= 90 ? 'Óptimo' : 'Mejorable'}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Últimas sincronizaciones */}
      {lastSync && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
            <Activity className="h-5 w-5" />
            Actividad Reciente
          </h3>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="h-5 w-5 text-green-500" />
              <div>
                <p className="font-medium text-gray-900 dark:text-white">Última sincronización exitosa</p>
                <p className="text-sm text-gray-600 dark:text-gray-400">
                  {lastSync.toLocaleString()}
                </p>
              </div>
            </div>
            <div className="text-right">
              <p className="text-sm font-medium text-gray-900 dark:text-white">
                Oper. procesadas
              </p>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Completadas
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// ====================
// CONFIGURACIÓN AVANZADA
// ====================

export function OfflineSyncSettings() {
  const { config, updateConfig, resetConfig, isModified } = useOfflineConfig();
  const { sync } = useOfflineSync();
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    setSaving(true);
    try {
      // La configuración se guarda automáticamente en el hook
      await new Promise(resolve => setTimeout(resolve, 500));
    } finally {
      setSaving(false);
    }
  };

  const handleForceSync = async () => {
    await sync();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Configuración Offline</h2>
        <p className="text-gray-600 dark:text-gray-400">
          Personaliza el comportamiento del sistema de sincronización offline
        </p>
      </div>

      {/* Sincronización automática */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Sync className="h-5 w-5" />
          Sincronización Automática
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-900 dark:text-white">
                Sincronización automática
              </label>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Permite sincronizar automáticamente cuando hay cambios
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.autoSync}
              onChange={(e) => updateConfig({ autoSync: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
          </div>

          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-900 dark:text-white">
                Sincronizar al conectar
              </label>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Sincroniza automáticamente cuando se recupera la conexión
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.syncOnConnect}
              onChange={(e) => updateConfig({ syncOnConnect: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-900 dark:text-white block mb-2">
              Intervalo de sincronización
            </label>
            <select
              value={config.syncInterval}
              onChange={(e) => updateConfig({ syncInterval: parseInt(e.target.value) })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value={15000}>15 segundos</option>
              <option value={30000}>30 segundos</option>
              <option value={60000}>1 minuto</option>
              <option value={300000}>5 minutos</option>
              <option value={600000}>10 minutos</option>
            </select>
          </div>
        </div>
      </div>

      {/* Configuración de red */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <Network className="h-5 w-5" />
          Optimización de Red
        </h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <label className="text-sm font-medium text-gray-900 dark:text-white">
                Compresión de datos
              </label>
              <p className="text-xs text-gray-600 dark:text-gray-400">
                Reduce el uso de ancho de banda comprimiendo datos
              </p>
            </div>
            <input
              type="checkbox"
              checked={config.compressionEnabled}
              onChange={(e) => updateConfig({ compressionEnabled: e.target.checked })}
              className="h-4 w-4 text-blue-600 rounded border-gray-300"
            />
          </div>

          <div>
            <label className="text-sm font-medium text-gray-900 dark:text-white block mb-2">
              Tamaño de lote
            </label>
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
              Número de registros a procesar por lote
            </p>
            <input
              type="range"
              min="1"
              max="50"
              value={config.batchSize}
              onChange={(e) => updateConfig({ batchSize: parseInt(e.target.value) })}
              className="w-full"
            />
            <div className="flex justify-between text-xs text-gray-500">
              <span>1</span>
              <span className="font-medium">{config.batchSize}</span>
              <span>50</span>
            </div>
          </div>
        </div>
      </div>

      {/* Configuración de reintentos */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
        <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
          <RefreshCw className="h-5 w-5" />
          Reintentos y Recuperación
        </h3>
        
        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-gray-900 dark:text-white block mb-2">
              Máximo número de reintentos
            </label>
            <p className="text-xs text-gray-600 dark:text-gray-400 mb-2">
              Número máximo de veces que se reintentará una operación fallida
            </p>
            <input
              type="number"
              min="1"
              max="10"
              value={config.maxRetries}
              onChange={(e) => updateConfig({ maxRetries: parseInt(e.target.value) })}
              className="w-24 px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>
        </div>
      </div>

      {/* Acciones */}
      <div className="flex gap-4">
        <Button 
          onClick={handleSave}
          disabled={!isModified || saving}
          className="gap-2"
        >
          <Shield className="h-4 w-4" />
          {saving ? 'Guardando...' : 'Guardar Configuración'}
        </Button>

        <Button 
          variant="secondary"
          onClick={resetConfig}
          disabled={!isModified}
        >
          Restaurar Predeterminados
        </Button>

        <Button 
          variant="outline"
          onClick={handleForceSync}
          className="gap-2"
        >
          <Download className="h-4 w-4" />
          Forzar Sincronización
        </Button>
      </div>

      {/* Información */}
      <div className="bg-blue-50 dark:bg-blue-900/20 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-800 dark:text-blue-300">
            <p className="font-medium mb-1">Consejos de configuración</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Activa la sincronización automática para mayor productividad</li>
              <li>Usa compresión en redes lentas o con límite de datos</li>
              <li>Aumenta los reintentos para conexiones inestables</li>
              <li>Los cambios se aplican inmediatamente localmente</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

// ====================
// GESTOR DE CONFLICTOS
// ====================

export function ConflictManager() {
  const [selectedConflict, setSelectedConflict] = useState<any>(null);
  const [resolution, setResolution] = useState<'keep_local' | 'keep_remote' | 'merge'>('merge');
  const [resolving, setResolving] = useState(false);

  // Mock conflicts - en implementación real vendrían del hook useConflictDetection
  const conflicts = [
    {
      id: '1',
      table: 'products',
      record_id: 'prod-123',
      local_data: { name: 'Válvula Modelo A', stock: 10, updated_at: '2024-01-15T10:30:00Z' },
      remote_data: { name: 'Válvula Modelo B', stock: 15, updated_at: '2024-01-15T10:25:00Z' },
      conflicts: ['name', 'stock'],
      created_at: '2024-01-15T10:30:00Z'
    },
    {
      id: '2',
      table: 'products',
      record_id: 'prod-456',
      local_data: { name: 'Válvula Modelo C', location: 'Almacén 1', updated_at: '2024-01-15T11:00:00Z' },
      remote_data: { name: 'Válvula Modelo C', location: 'Almacén 2', updated_at: '2024-01-15T10:55:00Z' },
      conflicts: ['location'],
      created_at: '2024-01-15T11:00:00Z'
    }
  ];

  const handleResolveConflict = async () => {
    setResolving(true);
    try {
      // Simular resolución
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // En implementación real, usaríamos offlineSyncManager para resolver
      console.log('Resolviendo conflicto:', { selectedConflict, resolution });
      
      setSelectedConflict(null);
      setResolution('merge');
    } finally {
      setResolving(false);
    }
  };

  if (conflicts.length === 0) {
    return (
      <div className="text-center py-12">
        <CheckCircle2 className="h-12 w-12 text-green-500 mx-auto mb-4" />
        <h3 className="text-lg font-medium text-gray-900 dark:text-white mb-2">
          No hay conflictos pendientes
        </h3>
        <p className="text-gray-600 dark:text-gray-400">
          Todos los datos están sincronizados correctamente
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Resolución de Conflictos</h2>
        <p className="text-gray-600 dark:text-gray-400">
          Resuelve conflictos entre datos locales y remotos
        </p>
      </div>

      {/* Lista de conflictos */}
      <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700">
        <div className="p-6 border-b border-gray-200 dark:border-gray-700">
          <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
            Conflictos Pendientes ({conflicts.length})
          </h3>
        </div>
        
        <div className="divide-y divide-gray-200 dark:divide-gray-700">
          {conflicts.map((conflict) => (
            <div 
              key={conflict.id} 
              className="p-6 hover:bg-gray-50 dark:hover:bg-gray-700/50 cursor-pointer"
              onClick={() => setSelectedConflict(conflict)}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center gap-2 mb-2">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    <span className="font-medium text-gray-900 dark:text-white">
                      {conflict.table} - {conflict.record_id}
                    </span>
                  </div>
                  
                  <div className="text-sm text-gray-600 dark:text-gray-400 mb-2">
                    Campos en conflicto: {conflict.conflicts.join(', ')}
                  </div>
                  
                  <div className="text-xs text-gray-500">
                    Detectado: {new Date(conflict.created_at).toLocaleString()}
                  </div>
                </div>
                
                <div className="flex items-center gap-2">
                  <span className="px-2 py-1 bg-red-100 text-red-700 rounded-full text-xs font-medium">
                    {conflict.conflicts.length} campo{conflict.conflicts.length !== 1 ? 's' : ''}
                  </span>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedConflict(conflict);
                    }}
                  >
                    Resolver
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Panel de resolución */}
      {selectedConflict && (
        <div className="bg-white dark:bg-gray-800 rounded-lg border border-gray-200 dark:border-gray-700 p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
              Resolver Conflicto
            </h3>
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => setSelectedConflict(null)}
            >
              ×
            </Button>
          </div>

          {/* Comparación de datos */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            {/* Datos locales */}
            <div>
              <h4 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <Smartphone className="h-4 w-4" />
                Datos Locales
              </h4>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-2">
                {Object.entries(selectedConflict.local_data).map(([key, value]) => (
                  <div key={key} className="flex justify-between">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{key}:</span>
                    <span className="text-sm text-gray-900 dark:text-white">{String(value)}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Datos remotos */}
            <div>
              <h4 className="font-medium text-gray-900 dark:text-white mb-3 flex items-center gap-2">
                <Server className="h-4 w-4" />
                Datos Remotos
              </h4>
              <div className="bg-gray-50 dark:bg-gray-700 rounded-lg p-4 space-y-2">
                {Object.entries(selectedConflict.remote_data).map(([key, value]) => (
                  <div key={key} className="flex justify-between">
                    <span className="text-sm font-medium text-gray-700 dark:text-gray-300">{key}:</span>
                    <span className="text-sm text-gray-900 dark:text-white">{String(value)}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Campos en conflicto */}
          <div className="mb-6">
            <h4 className="font-medium text-gray-900 dark:text-white mb-3">Campos en Conflicto</h4>
            <div className="space-y-2">
              {selectedConflict.conflicts.map((field: string) => (
                <div key={field} className="flex items-center justify-between p-3 bg-red-50 dark:bg-red-900/20 border border-red-200 dark:border-red-800 rounded-lg">
                  <span className="font-medium text-red-900 dark:text-red-100">{field}</span>
                  <div className="flex items-center gap-4 text-sm">
                    <span className="text-red-700 dark:text-red-300">
                      Local: {String(selectedConflict.local_data[field])}
                    </span>
                    <span className="text-red-700 dark:text-red-300">
                      Remoto: {String(selectedConflict.remote_data[field])}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Opciones de resolución */}
          <div className="mb-6">
            <h4 className="font-medium text-gray-900 dark:text-white mb-3">Estrategia de Resolución</h4>
            <div className="space-y-2">
              <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <input
                  type="radio"
                  value="keep_local"
                  checked={resolution === 'keep_local'}
                  onChange={(e) => setResolution(e.target.value as any)}
                  className="text-blue-600"
                />
                <div>
                  <div className="font-medium text-gray-900 dark:text-white">Mantener datos locales</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Usar los valores del dispositivo local
                  </div>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <input
                  type="radio"
                  value="keep_remote"
                  checked={resolution === 'keep_remote'}
                  onChange={(e) => setResolution(e.target.value as any)}
                  className="text-blue-600"
                />
                <div>
                  <div className="font-medium text-gray-900 dark:text-white">Mantener datos remotos</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Usar los valores del servidor
                  </div>
                </div>
              </label>

              <label className="flex items-center gap-3 p-3 border rounded-lg cursor-pointer hover:bg-gray-50 dark:hover:bg-gray-700/50">
                <input
                  type="radio"
                  value="merge"
                  checked={resolution === 'merge'}
                  onChange={(e) => setResolution(e.target.value as any)}
                  className="text-blue-600"
                />
                <div>
                  <div className="font-medium text-gray-900 dark:text-white">Combinar datos</div>
                  <div className="text-sm text-gray-600 dark:text-gray-400">
                    Mantener el más reciente de cada campo
                  </div>
                </div>
              </label>
            </div>
          </div>

          {/* Acciones */}
          <div className="flex gap-3">
            <Button 
              onClick={handleResolveConflict}
              disabled={resolving}
              className="gap-2"
            >
              <Shield className="h-4 w-4" />
              {resolving ? 'Resolviendo...' : 'Aplicar Resolución'}
            </Button>
            
            <Button 
              variant="secondary"
              onClick={() => setSelectedConflict(null)}
              disabled={resolving}
            >
              Cancelar
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

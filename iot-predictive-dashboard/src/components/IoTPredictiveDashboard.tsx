import React, { useState, useEffect } from 'react'
import { motion } from 'framer-motion'
import { 
  Activity, 
  AlertTriangle, 
  Cpu, 
  TrendingUp, 
  Settings, 
  RefreshCw,
  Bell,
  Zap,
  Thermometer,
  Gauge,
  Wind
} from 'lucide-react'
import { 
  useDashboardData,
  useDeviceStatus,
  useAlertsSummary,
  useSystemHealth,
  useRealTimeMetrics
} from '@/hooks/useIotData'
import { cn } from '@/lib/utils'

// Importar componentes del dashboard
import { KPICards } from './KPICards'
import { DeviceStatusGrid } from './DeviceStatusGrid'
import { AlertsPanel } from './AlertsPanel'
import { PredictionChart } from './PredictionChart'
import { SensorMetricsChart } from './SensorMetricsChart'
import { MaintenanceSchedule } from './MaintenanceSchedule'
import { SystemHealthGauge } from './SystemHealthGauge'
import { LoadingSpinner } from './LoadingSpinner'
import { ErrorMessage } from './ErrorMessage'

interface DashboardProps {
  className?: string
}

export function IoTPredictiveDashboard({ className }: DashboardProps) {
  const [selectedTimeRange, setSelectedTimeRange] = useState('24h')
  const [autoRefresh, setAutoRefresh] = useState(true)
  const [lastUpdate, setLastUpdate] = useState(new Date())

  // Hooks para datos del dashboard
  const { data: dashboardData, isLoading: dashboardLoading, error: dashboardError } = useDashboardData()
  const { data: deviceStatus, isLoading: deviceLoading } = useDeviceStatus()
  const { data: alertsData, isLoading: alertsLoading } = useAlertsSummary()
  const { data: systemHealth, isLoading: healthLoading } = useSystemHealth()

  // Métricas en tiempo real para dispositivos activos
  const activeDeviceIds = deviceStatus?.active_devices > 0 ? 
    deviceStatus?.active_devices > 10 ? 
    [] : // Para rendimiento, solo mostrar métricas en tiempo real para pocos dispositivos
    deviceStatus?.active_devices : []
  const { data: realTimeMetrics } = useRealTimeMetrics(activeDeviceIds)

  // Actualizar timestamp de última actualización
  useEffect(() => {
    if (autoRefresh) {
      const interval = setInterval(() => {
        setLastUpdate(new Date())
      }, 5000) // Cada 5 segundos
      
      return () => clearInterval(interval)
    }
  }, [autoRefresh])

  // Renderizar estado de carga
  if (dashboardLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 flex items-center justify-center">
        <LoadingSpinner size="lg" text="Cargando dashboard predictivo..." />
      </div>
    )
  }

  // Renderizar error
  if (dashboardError) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-red-900 to-slate-900 flex items-center justify-center">
        <ErrorMessage 
          title="Error al cargar dashboard"
          message={dashboardError.message}
          onRetry={() => window.location.reload()}
        />
      </div>
    )
  }

  return (
    <div className={cn(
      "min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900 text-white",
      className
    )}>
      {/* Header */}
      <header className="bg-slate-800/50 backdrop-blur-sm border-b border-slate-700/50 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <motion.div
              initial={{ scale: 0.8, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              className="flex items-center space-x-2"
            >
              <Zap className="h-8 w-8 text-blue-400" />
              <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-cyan-400 bg-clip-text text-transparent">
                IoT Predictive Dashboard
              </h1>
            </motion.div>
            
            <div className="flex items-center space-x-2 text-sm text-slate-300">
              <Activity className="h-4 w-4" />
              <span>Monitoreo Inteligente con ML</span>
            </div>
          </div>

          <div className="flex items-center space-x-4">
            {/* Indicador de última actualización */}
            <div className="text-xs text-slate-400">
              Última actualización: {lastUpdate.toLocaleTimeString()}
            </div>

            {/* Controles de tiempo */}
            <div className="flex bg-slate-700/50 rounded-lg p-1">
              {['1h', '24h', '7d', '30d'].map((range) => (
                <button
                  key={range}
                  onClick={() => setSelectedTimeRange(range)}
                  className={cn(
                    "px-3 py-1 text-xs rounded-md transition-all",
                    selectedTimeRange === range
                      ? "bg-blue-500 text-white"
                      : "text-slate-300 hover:text-white hover:bg-slate-600"
                  )}
                >
                  {range}
                </button>
              ))}
            </div>

            {/* Toggle auto-refresh */}
            <button
              onClick={() => setAutoRefresh(!autoRefresh)}
              className={cn(
                "flex items-center space-x-2 px-3 py-2 rounded-lg text-sm transition-all",
                autoRefresh
                  ? "bg-green-500/20 text-green-400 border border-green-500/30"
                  : "bg-slate-700/50 text-slate-300 hover:bg-slate-600"
              )}
            >
              <RefreshCw className={cn("h-4 w-4", autoRefresh && "animate-spin")} />
              <span>Auto-refresh</span>
            </button>

            {/* Notificaciones */}
            <button className="relative p-2 text-slate-300 hover:text-white transition-colors">
              <Bell className="h-5 w-5" />
              {alertsData?.critical_alerts > 0 && (
                <span className="absolute -top-1 -right-1 h-4 w-4 bg-red-500 rounded-full flex items-center justify-center text-xs text-white">
                  {alertsData.critical_alerts}
                </span>
              )}
            </button>

            {/* Configuración */}
            <button className="p-2 text-slate-300 hover:text-white transition-colors">
              <Settings className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-6 space-y-6">
        {/* KPIs Section */}
        <section>
          <KPICards 
            dashboardData={dashboardData}
            deviceStatus={deviceStatus}
            alertsData={alertsData}
            systemHealth={systemHealth}
          />
        </section>

        {/* Status and Alerts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Device Status */}
          <div className="lg:col-span-2">
            <DeviceStatusGrid 
              deviceStatus={deviceStatus}
              realTimeMetrics={realTimeMetrics}
              loading={deviceLoading}
            />
          </div>

          {/* Alerts Panel */}
          <div>
            <AlertsPanel 
              alertsData={alertsData}
              loading={alertsLoading}
            />
          </div>
        </div>

        {/* Charts Row */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Prediction Chart */}
          <PredictionChart 
            dashboardData={dashboardData}
            timeRange={selectedTimeRange}
          />

          {/* Sensor Metrics Chart */}
          <SensorMetricsChart 
            dashboardData={dashboardData}
            timeRange={selectedTimeRange}
          />
        </div>

        {/* Maintenance and Health Row */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Maintenance Schedule */}
          <div className="lg:col-span-2">
            <MaintenanceSchedule 
              dashboardData={dashboardData}
            />
          </div>

          {/* System Health Gauge */}
          <div>
            <SystemHealthGauge 
              systemHealth={systemHealth}
              loading={healthLoading}
            />
          </div>
        </div>

        {/* Real-time Sensors Panel */}
        {realTimeMetrics && realTimeMetrics.length > 0 && (
          <section>
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6"
            >
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-xl font-semibold flex items-center space-x-2">
                  <Activity className="h-5 w-5 text-green-400" />
                  <span>Sensores en Tiempo Real</span>
                </h2>
                <div className="text-sm text-slate-400">
                  {realTimeMetrics.length} dispositivos activos
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {realTimeMetrics.map((metric, index) => (
                  <motion.div
                    key={metric.deviceId}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: index * 0.1 }}
                    className="bg-slate-700/30 rounded-lg p-4 border border-slate-600/30"
                  >
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center space-x-2">
                        {metric.sensorType === 'temperature' && <Thermometer className="h-4 w-4 text-orange-400" />}
                        {metric.sensorType === 'vibration' && <Activity className="h-4 w-4 text-blue-400" />}
                        {metric.sensorType === 'pressure' && <Gauge className="h-4 w-4 text-green-400" />}
                        {metric.sensorType === 'flow' && <Wind className="h-4 w-4 text-cyan-400" />}
                        <span className="text-sm font-medium">{metric.deviceName}</span>
                      </div>
                      <div className={cn(
                        "h-2 w-2 rounded-full",
                        metric.quality === 'good' ? 'bg-green-400' :
                        metric.quality === 'warning' ? 'bg-yellow-400' : 'bg-red-400'
                      )} />
                    </div>

                    <div className="space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-bold">
                          {metric.latestValue.toFixed(2)}
                        </span>
                        <span className="text-xs text-slate-400">{metric.unit}</span>
                      </div>
                      
                      <div className="flex items-center justify-between text-xs text-slate-400">
                        <span>Promedio: {metric.avgValue.toFixed(2)}</span>
                        <div className="flex items-center space-x-1">
                          <TrendingUp className={cn(
                            "h-3 w-3",
                            metric.trend === 'up' ? 'text-red-400 rotate-180' :
                            metric.trend === 'down' ? 'text-red-400' : 'text-slate-400'
                          )} />
                          <span>{metric.trend}</span>
                        </div>
                      </div>
                    </div>

                    <div className="mt-3 text-xs text-slate-500">
                      Última lectura: {new Date(metric.timestamp).toLocaleTimeString()}
                    </div>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </section>
        )}
      </main>

      {/* Footer */}
      <footer className="mt-12 p-6 border-t border-slate-700/50 bg-slate-800/30">
        <div className="flex items-center justify-between text-sm text-slate-400">
          <div className="flex items-center space-x-4">
            <span>Sistema de Predicción de Fallos IoT</span>
            <span>•</span>
            <span>Monitoreo inteligente con Machine Learning</span>
            <span>•</span>
            <span>LSTM Neural Networks</span>
          </div>
          <div className="text-xs">
            Última sincronización: {new Date().toLocaleString()}
          </div>
        </div>
      </footer>
    </div>
  )
}
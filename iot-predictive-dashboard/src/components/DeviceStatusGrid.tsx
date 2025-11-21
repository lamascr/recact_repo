import React from 'react'
import { motion } from 'framer-motion'
import { 
  Cpu, 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  Clock,
  Thermometer,
  Gauge,
  Wind,
  Zap
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface DeviceStatusGridProps {
  deviceStatus?: any
  realTimeMetrics?: any[]
  loading?: boolean
}

export function DeviceStatusGrid({ deviceStatus, realTimeMetrics, loading }: DeviceStatusGridProps) {
  if (loading) {
    return (
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-slate-700 rounded w-1/3"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[...Array(6)].map((_, i) => (
              <div key={i} className="h-32 bg-slate-700 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  const deviceTypes = [
    {
      type: 'temperature',
      label: 'Sensores de Temperatura',
      icon: Thermometer,
      count: deviceStatus?.devices_by_sensor_type?.temperature || 0,
      color: 'orange'
    },
    {
      type: 'vibration',
      label: 'Sensores de Vibración',
      icon: Activity,
      count: deviceStatus?.devices_by_sensor_type?.vibration || 0,
      color: 'blue'
    },
    {
      type: 'pressure',
      label: 'Sensores de Presión',
      icon: Gauge,
      count: deviceStatus?.devices_by_sensor_type?.pressure || 0,
      color: 'green'
    },
    {
      type: 'flow',
      label: 'Sensores de Flujo',
      icon: Wind,
      count: deviceStatus?.devices_by_sensor_type?.flow || 0,
      color: 'cyan'
    }
  ]

  const statusDistribution = [
    {
      status: 'healthy',
      label: 'Saludables',
      count: deviceStatus?.healthy_devices || 0,
      color: 'green',
      icon: CheckCircle
    },
    {
      status: 'warning',
      label: 'Advertencia',
      count: deviceStatus?.warning_devices || 0,
      color: 'yellow',
      icon: AlertTriangle
    },
    {
      status: 'critical',
      label: 'Críticos',
      count: deviceStatus?.critical_devices || 0,
      color: 'red',
      icon: AlertTriangle
    },
    {
      status: 'maintenance',
      label: 'Mantenimiento',
      count: deviceStatus?.maintenance_devices || 0,
      color: 'blue',
      icon: Clock
    }
  ]

  const getColorClasses = (color: string, variant: 'bg' | 'text' | 'border' = 'bg') => {
    const colors = {
      green: {
        bg: 'bg-green-500/20 border-green-500/30',
        text: 'text-green-400',
        border: 'border-green-500/30'
      },
      yellow: {
        bg: 'bg-yellow-500/20 border-yellow-500/30',
        text: 'text-yellow-400',
        border: 'border-yellow-500/30'
      },
      red: {
        bg: 'bg-red-500/20 border-red-500/30',
        text: 'text-red-400',
        border: 'border-red-500/30'
      },
      blue: {
        bg: 'bg-blue-500/20 border-blue-500/30',
        text: 'text-blue-400',
        border: 'border-blue-500/30'
      },
      orange: {
        bg: 'bg-orange-500/20 border-orange-500/30',
        text: 'text-orange-400',
        border: 'border-orange-500/30'
      },
      cyan: {
        bg: 'bg-cyan-500/20 border-cyan-500/30',
        text: 'text-cyan-400',
        border: 'border-cyan-500/30'
      }
    }
    return colors[color as keyof typeof colors]?.[variant] || colors.blue[variant]
  }

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Cpu className="h-5 w-5 text-blue-400" />
          <h2 className="text-xl font-semibold">Estado de Dispositivos IoT</h2>
        </div>
        <div className="text-sm text-slate-400">
          {deviceStatus?.total_devices || 0} dispositivos totales
        </div>
      </div>

      {/* Device Types Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {deviceTypes.map((deviceType, index) => {
          const Icon = deviceType.icon
          return (
            <motion.div
              key={deviceType.type}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                "bg-gradient-to-br rounded-lg border p-4 relative overflow-hidden group hover:scale-105 transition-transform duration-300",
                getColorClasses(deviceType.color, 'bg')
              )}
            >
              <div className="flex items-center justify-between mb-3">
                <Icon className={cn("h-6 w-6", getColorClasses(deviceType.color, 'text'))} />
                <span className={cn("text-2xl font-bold", getColorClasses(deviceType.color, 'text'))}>
                  {deviceType.count}
                </span>
              </div>
              <h3 className="text-sm font-medium text-slate-300">{deviceType.label}</h3>
            </motion.div>
          )
        })}
      </div>

      {/* Status Distribution */}
      <div className="mb-6">
        <h3 className="text-lg font-medium mb-4 text-slate-200">Distribución por Estado</h3>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {statusDistribution.map((status, index) => {
            const Icon = status.icon
            return (
              <motion.div
                key={status.status}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.5 + index * 0.1 }}
                className="flex items-center space-x-3 bg-slate-700/30 rounded-lg p-4 border border-slate-600/30"
              >
                <div className={cn(
                  "p-2 rounded-lg",
                  getColorClasses(status.color, 'bg')
                )}>
                  <Icon className={cn("h-4 w-4", getColorClasses(status.color, 'text'))} />
                </div>
                <div>
                  <div className="text-xl font-bold text-white">{status.count}</div>
                  <div className="text-sm text-slate-400">{status.label}</div>
                </div>
              </motion.div>
            )
          })}
        </div>
      </div>

      {/* Real-time Metrics Section */}
      {realTimeMetrics && realTimeMetrics.length > 0 && (
        <div>
          <h3 className="text-lg font-medium mb-4 text-slate-200">Monitoreo en Tiempo Real</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {realTimeMetrics.map((metric, index) => (
              <motion.div
                key={metric.deviceId}
                initial={{ opacity: 0, x: -20 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: index * 0.1 }}
                className="bg-slate-700/30 rounded-lg p-4 border border-slate-600/30"
              >
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-white truncate">{metric.deviceName}</h4>
                  <div className={cn(
                    "h-3 w-3 rounded-full animate-pulse",
                    metric.quality === 'good' ? 'bg-green-400' :
                    metric.quality === 'warning' ? 'bg-yellow-400' : 'bg-red-400'
                  )} />
                </div>
                
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-2xl font-bold text-white">
                      {metric.latestValue.toFixed(2)}
                    </span>
                    <span className="text-sm text-slate-400">{metric.unit}</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-slate-400">Tendencia:</span>
                    <span className={cn(
                      "font-medium",
                      metric.trend === 'up' ? 'text-green-400' :
                      metric.trend === 'down' ? 'text-red-400' : 'text-slate-400'
                    )}>
                      {metric.trend === 'up' ? '↗' : metric.trend === 'down' ? '↘' : '→'} {metric.trend}
                    </span>
                  </div>
                  
                  <div className="text-xs text-slate-500">
                    Actualizado: {new Date(metric.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      )}

      {/* Recent Activity */}
      <div className="mt-6 pt-6 border-t border-slate-700/50">
        <h3 className="text-lg font-medium mb-4 text-slate-200">Actividad Reciente</h3>
        <div className="space-y-3">
          {[
            {
              action: 'Mantenimiento completado',
              device: 'Motor Principal 1',
              time: 'Hace 5 minutos',
              status: 'success'
            },
            {
              action: 'Anomalía detectada',
              device: 'Compresor 1',
              time: 'Hace 12 minutos',
              status: 'warning'
            },
            {
              action: 'Predicción de fallo generada',
              device: 'Ventilador 1',
              time: 'Hace 18 minutos',
              status: 'critical'
            },
            {
              action: 'Calibración requerida',
              device: 'Bomba Hidráulica 1',
              time: 'Hace 25 minutos',
              status: 'info'
            }
          ].map((activity, index) => (
            <motion.div
              key={index}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.8 + index * 0.1 }}
              className="flex items-center space-x-3 p-3 bg-slate-700/20 rounded-lg"
            >
              <div className={cn(
                "h-2 w-2 rounded-full",
                activity.status === 'success' ? 'bg-green-400' :
                activity.status === 'warning' ? 'bg-yellow-400' :
                activity.status === 'critical' ? 'bg-red-400' : 'bg-blue-400'
              )} />
              <div className="flex-1">
                <div className="text-sm text-white">{activity.action}</div>
                <div className="text-xs text-slate-400">{activity.device}</div>
              </div>
              <div className="text-xs text-slate-500">{activity.time}</div>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  )
}
import React, { useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { 
  AlertTriangle, 
  AlertCircle, 
  Info, 
  CheckCircle, 
  Clock,
  Zap,
  X,
  Filter,
  SortAsc
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface AlertsPanelProps {
  alertsData?: any
  loading?: boolean
}

export function AlertsPanel({ alertsData, loading }: AlertsPanelProps) {
  const [filter, setFilter] = useState<'all' | 'critical' | 'high' | 'medium' | 'low'>('all')
  const [sortBy, setSortBy] = useState<'priority' | 'time'>('priority')

  if (loading) {
    return (
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-slate-700 rounded w-1/2"></div>
          <div className="space-y-3">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-20 bg-slate-700 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Datos de ejemplo para mostrar cuando no hay datos reales
  const sampleAlerts = [
    {
      id: '1',
      type: 'predictive_failure',
      priority: 'critical',
      title: 'Predicción de Fallo Crítico',
      message: 'Motor Principal 1 - Probabilidad de fallo: 94% (LSTM)',
      time: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
      device: 'MTR-001',
      acknowledged: false,
      resolved: false
    },
    {
      id: '2',
      type: 'anomaly_detected',
      priority: 'high',
      title: 'Anomalía de Temperatura',
      message: 'Compresor 1 - Temperatura: 85°C (Normal: <75°C)',
      time: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
      device: 'COMP-001',
      acknowledged: true,
      resolved: false
    },
    {
      id: '3',
      type: 'maintenance_due',
      priority: 'medium',
      title: 'Mantenimiento Programado',
      message: 'Bomba Hidráulica 1 - Mantenimiento preventivo vencido',
      time: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
      device: 'PUMP-001',
      acknowledged: false,
      resolved: false
    },
    {
      id: '4',
      type: 'performance_degradation',
      priority: 'high',
      title: 'Degradación de Performance',
      message: 'Ventilador 1 - Eficiencia reducida 15%',
      time: new Date(Date.now() - 30 * 60 * 1000).toISOString(),
      device: 'FAN-001',
      acknowledged: false,
      resolved: false
    },
    {
      id: '5',
      type: 'data_quality_issue',
      priority: 'low',
      title: 'Problema de Calidad de Datos',
      message: 'Intercambiador 1 - Lecturas inconsistentes detectadas',
      time: new Date(Date.now() - 60 * 60 * 1000).toISOString(),
      device: 'HEAT-001',
      acknowledged: true,
      resolved: true
    }
  ]

  const alerts = sampleAlerts // En producción usar alertsData.recent_critical_alerts

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'critical':
        return <AlertTriangle className="h-4 w-4 text-red-400" />
      case 'high':
        return <AlertCircle className="h-4 w-4 text-orange-400" />
      case 'medium':
        return <Info className="h-4 w-4 text-yellow-400" />
      case 'low':
        return <Info className="h-4 w-4 text-blue-400" />
      default:
        return <Info className="h-4 w-4 text-slate-400" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical':
        return 'border-red-500/30 bg-red-500/10'
      case 'high':
        return 'border-orange-500/30 bg-orange-500/10'
      case 'medium':
        return 'border-yellow-500/30 bg-yellow-500/10'
      case 'low':
        return 'border-blue-500/30 bg-blue-500/10'
      default:
        return 'border-slate-500/30 bg-slate-500/10'
    }
  }

  const getAlertTypeColor = (type: string) => {
    switch (type) {
      case 'predictive_failure':
        return 'text-red-400'
      case 'anomaly_detected':
        return 'text-orange-400'
      case 'maintenance_due':
        return 'text-blue-400'
      case 'performance_degradation':
        return 'text-purple-400'
      case 'data_quality_issue':
        return 'text-yellow-400'
      default:
        return 'text-slate-400'
    }
  }

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date()
    const time = new Date(timestamp)
    const diffMinutes = Math.floor((now.getTime() - time.getTime()) / (1000 * 60))
    
    if (diffMinutes < 1) return 'Hace un momento'
    if (diffMinutes < 60) return `Hace ${diffMinutes} min`
    if (diffMinutes < 1440) return `Hace ${Math.floor(diffMinutes / 60)} h`
    return `Hace ${Math.floor(diffMinutes / 1440)} d`
  }

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'all') return true
    return alert.priority === filter
  })

  const sortedAlerts = [...filteredAlerts].sort((a, b) => {
    if (sortBy === 'priority') {
      const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 }
      return priorityOrder[b.priority as keyof typeof priorityOrder] - priorityOrder[a.priority as keyof typeof priorityOrder]
    } else {
      return new Date(b.time).getTime() - new Date(a.time).getTime()
    }
  })

  return (
    <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6 h-full">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <AlertTriangle className="h-5 w-5 text-red-400" />
          <h2 className="text-xl font-semibold">Alertas Predictivas</h2>
        </div>
        <div className="text-sm text-slate-400">
          {alerts?.length || 0} alertas activas
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-2 gap-3 mb-6">
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-red-400">
            {alertsData?.critical_alerts || 1}
          </div>
          <div className="text-xs text-red-300">Críticas</div>
        </div>
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-orange-400">
            {alertsData?.high_alerts || 1}
          </div>
          <div className="text-xs text-orange-300">Altas</div>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-2">
          <Filter className="h-4 w-4 text-slate-400" />
          <select 
            value={filter} 
            onChange={(e) => setFilter(e.target.value as any)}
            className="bg-slate-700 text-white text-sm rounded border border-slate-600 px-2 py-1"
          >
            <option value="all">Todas</option>
            <option value="critical">Críticas</option>
            <option value="high">Altas</option>
            <option value="medium">Medias</option>
            <option value="low">Bajas</option>
          </select>
        </div>
        
        <div className="flex items-center space-x-2">
          <SortAsc className="h-4 w-4 text-slate-400" />
          <select 
            value={sortBy} 
            onChange={(e) => setSortBy(e.target.value as any)}
            className="bg-slate-700 text-white text-sm rounded border border-slate-600 px-2 py-1"
          >
            <option value="priority">Prioridad</option>
            <option value="time">Tiempo</option>
          </select>
        </div>
      </div>

      {/* Alerts List */}
      <div className="space-y-3 max-h-96 overflow-y-auto">
        <AnimatePresence>
          {sortedAlerts.map((alert, index) => (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: 20 }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                "border rounded-lg p-4 relative overflow-hidden group hover:shadow-lg transition-all duration-300",
                getPriorityColor(alert.priority)
              )}
            >
              {/* Background Pattern */}
              <div className="absolute top-0 right-0 w-16 h-16 bg-gradient-to-br from-white/5 to-transparent rounded-full -translate-y-8 translate-x-8" />
              
              {/* Header */}
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center space-x-2">
                  {getPriorityIcon(alert.priority)}
                  <span className={cn("text-xs font-medium uppercase", getPriorityColor(alert.priority).split(' ')[2])}>
                    {alert.priority}
                  </span>
                  {!alert.acknowledged && !alert.resolved && (
                    <div className="h-2 w-2 bg-red-400 rounded-full animate-pulse" />
                  )}
                </div>
                <div className="flex items-center space-x-1">
                  {alert.acknowledged && !alert.resolved && (
                    <Clock className="h-3 w-3 text-slate-400" />
                  )}
                  {alert.resolved && (
                    <CheckCircle className="h-3 w-3 text-green-400" />
                  )}
                  <span className="text-xs text-slate-400">
                    {formatTimeAgo(alert.time)}
                  </span>
                </div>
              </div>

              {/* Content */}
              <div className="mb-3">
                <h3 className="text-sm font-medium text-white mb-1">{alert.title}</h3>
                <p className="text-sm text-slate-300 mb-2">{alert.message}</p>
                <div className="flex items-center space-x-4 text-xs text-slate-400">
                  <span className={getAlertTypeColor(alert.type)}>
                    {alert.type.replace('_', ' ')}
                  </span>
                  <span>Dispositivo: {alert.device}</span>
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2">
                  {!alert.acknowledged && (
                    <button className="px-2 py-1 bg-blue-500/20 text-blue-400 text-xs rounded border border-blue-500/30 hover:bg-blue-500/30 transition-colors">
                      Reconocer
                    </button>
                  )}
                  {!alert.resolved && (
                    <button className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded border border-green-500/30 hover:bg-green-500/30 transition-colors">
                      Resolver
                    </button>
                  )}
                  {alert.resolved && (
                    <span className="px-2 py-1 bg-green-500/20 text-green-400 text-xs rounded border border-green-500/30">
                      Resuelto
                    </span>
                  )}
                </div>

                <button className="p-1 text-slate-400 hover:text-white transition-colors">
                  <X className="h-3 w-3" />
                </button>
              </div>

              {/* Hover Effect */}
              <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            </motion.div>
          ))}
        </AnimatePresence>

        {sortedAlerts.length === 0 && (
          <div className="text-center py-8 text-slate-400">
            <AlertTriangle className="h-8 w-8 mx-auto mb-2 opacity-50" />
            <p>No hay alertas para mostrar</p>
          </div>
        )}
      </div>

      {/* Footer */}
      <div className="mt-4 pt-4 border-t border-slate-700/50">
        <div className="flex items-center justify-between text-xs text-slate-400">
          <div className="flex items-center space-x-2">
            <Zap className="h-3 w-3" />
            <span>Alertas generadas por IA</span>
          </div>
          <span>Actualizado hace 30s</span>
        </div>
      </div>
    </div>
  )
}
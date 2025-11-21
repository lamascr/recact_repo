import React from 'react'
import { motion } from 'framer-motion'
import { 
  Cpu, 
  AlertTriangle, 
  TrendingUp, 
  Activity, 
  Shield, 
  Zap,
  Clock,
  Target
} from 'lucide-react'
import { cn } from '@/lib/utils'

interface KPICardsProps {
  dashboardData?: any
  deviceStatus?: any
  alertsData?: any
  systemHealth?: any
}

export function KPICards({ dashboardData, deviceStatus, alertsData, systemHealth }: KPICardsProps) {
  const kpis = [
    {
      id: 'total_devices',
      label: 'Dispositivos Totales',
      value: deviceStatus?.total_devices || 0,
      icon: Cpu,
      color: 'blue',
      trend: '+5%',
      description: 'Dispositivos IoT registrados',
      details: {
        active: deviceStatus?.active_devices || 0,
        inactive: deviceStatus?.inactive_devices || 0,
        maintenance: deviceStatus?.maintenance_devices || 0
      }
    },
    {
      id: 'devices_at_risk',
      label: 'Dispositivos en Riesgo',
      value: deviceStatus?.devices_at_risk || 0,
      icon: AlertTriangle,
      color: 'red',
      trend: '-12%',
      description: 'Requieren atención inmediata',
      details: {
        critical: deviceStatus?.critical_devices || 0,
        warning: deviceStatus?.warning_devices || 0,
        healthy: deviceStatus?.healthy_devices || 0
      }
    },
    {
      id: 'system_health',
      label: 'Salud del Sistema',
      value: `${systemHealth?.overall_score?.toFixed(1) || 0}%`,
      icon: Shield,
      color: 'green',
      trend: '+3.2%',
      description: 'Puntuación general de salud',
      details: {
        availability: systemHealth?.availability?.toFixed(1) || 0,
        reliability: systemHealth?.reliability?.toFixed(1) || 0,
        performance: systemHealth?.performance?.toFixed(1) || 0
      }
    },
    {
      id: 'critical_alerts',
      label: 'Alertas Críticas',
      value: alertsData?.critical_alerts || 0,
      icon: AlertTriangle,
      color: 'red',
      trend: '-8%',
      description: 'Alertas activas de alta prioridad',
      details: {
        high: alertsData?.high_alerts || 0,
        medium: alertsData?.medium_alerts || 0,
        low: alertsData?.low_alerts || 0
      }
    },
    {
      id: 'prediction_accuracy',
      label: 'Precisión de Predicciones',
      value: `${dashboardData?.predictions_overview?.accuracy_metrics?.overall_accuracy?.toFixed(1) || 0}%`,
      icon: Target,
      color: 'purple',
      trend: '+1.5%',
      description: 'Precisión de modelos ML',
      details: {
        precision: dashboardData?.predictions_overview?.accuracy_metrics?.precision_score?.toFixed(1) || 0,
        recall: dashboardData?.predictions_overview?.accuracy_metrics?.recall_score?.toFixed(1) || 0,
        f1: dashboardData?.predictions_overview?.accuracy_metrics?.f1_score?.toFixed(1) || 0
      }
    },
    {
      id: 'uptime',
      label: 'Tiempo de Actividad',
      value: `${systemHealth?.availability?.toFixed(1) || 0}%`,
      icon: Clock,
      color: 'cyan',
      trend: '+0.8%',
      description: 'Disponibilidad del sistema',
      details: {
        today: '99.8%',
        week: '99.5%',
        month: '99.2%'
      }
    },
    {
      id: 'maintenance_pending',
      label: 'Mantenimiento Pendiente',
      value: dashboardData?.maintenance_schedule?.pending_count || 0,
      icon: Activity,
      color: 'orange',
      trend: '+4%',
      description: 'Tareas de mantenimiento programadas',
      details: {
        overdue: dashboardData?.maintenance_schedule?.overdue_count || 0,
        thisWeek: dashboardData?.maintenance_schedule?.due_this_week || 0,
        scheduled: dashboardData?.maintenance_schedule?.scheduled_by_priority?.high || 0
      }
    },
    {
      id: 'data_quality',
      label: 'Calidad de Datos',
      value: `${systemHealth?.data_integrity?.toFixed(1) || 0}%`,
      icon: Zap,
      color: 'emerald',
      trend: '+2.1%',
      description: 'Integridad de datos de sensores',
      details: {
        completeness: '98.5%',
        consistency: '96.8%',
        timeliness: '97.2%'
      }
    }
  ]

  const getColorClasses = (color: string) => {
    const colors = {
      blue: 'from-blue-500/20 to-blue-600/10 border-blue-500/30 text-blue-400',
      red: 'from-red-500/20 to-red-600/10 border-red-500/30 text-red-400',
      green: 'from-green-500/20 to-green-600/10 border-green-500/30 text-green-400',
      purple: 'from-purple-500/20 to-purple-600/10 border-purple-500/30 text-purple-400',
      cyan: 'from-cyan-500/20 to-cyan-600/10 border-cyan-500/30 text-cyan-400',
      orange: 'from-orange-500/20 to-orange-600/10 border-orange-500/30 text-orange-400',
      emerald: 'from-emerald-500/20 to-emerald-600/10 border-emerald-500/30 text-emerald-400'
    }
    return colors[color as keyof typeof colors] || colors.blue
  }

  const getTrendColor = (trend: string) => {
    return trend.startsWith('+') ? 'text-green-400' : 'text-red-400'
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {kpis.map((kpi, index) => {
        const Icon = kpi.icon
        return (
          <motion.div
            key={kpi.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className={cn(
              "bg-gradient-to-br backdrop-blur-sm rounded-xl border p-6 relative overflow-hidden group hover:scale-105 transition-transform duration-300",
              getColorClasses(kpi.color)
            )}
          >
            {/* Background Pattern */}
            <div className="absolute top-0 right-0 w-20 h-20 bg-gradient-to-br from-white/5 to-transparent rounded-full -translate-y-10 translate-x-10" />
            
            {/* Header */}
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-white/10 rounded-lg">
                  <Icon className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-sm font-medium text-slate-300">{kpi.label}</h3>
                </div>
              </div>
              
              <div className="flex items-center space-x-1">
                <TrendingUp className={cn("h-3 w-3", getTrendColor(kpi.trend))} />
                <span className={cn("text-xs font-medium", getTrendColor(kpi.trend))}>
                  {kpi.trend}
                </span>
              </div>
            </div>

            {/* Value */}
            <div className="mb-3">
              <div className="text-3xl font-bold text-white mb-1">
                {typeof kpi.value === 'number' ? kpi.value.toLocaleString() : kpi.value}
              </div>
              <div className="text-sm text-slate-400">
                {kpi.description}
              </div>
            </div>

            {/* Details */}
            <div className="space-y-1">
              {Object.entries(kpi.details).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between text-xs">
                  <span className="text-slate-500 capitalize">
                    {key.replace('_', ' ')}:
                  </span>
                  <span className="text-slate-300 font-medium">
                    {typeof value === 'number' ? value.toLocaleString() : value}
                  </span>
                </div>
              ))}
            </div>

            {/* Hover Effect */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/5 to-transparent -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
          </motion.div>
        )
      })}
    </div>
  )
}
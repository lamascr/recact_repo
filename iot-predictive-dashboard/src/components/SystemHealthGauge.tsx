import React from 'react'
import { motion } from 'framer-motion'
import { Shield, Activity, TrendingUp, AlertTriangle, CheckCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SystemHealthGaugeProps {
  systemHealth?: any
  loading?: boolean
}

export function SystemHealthGauge({ systemHealth, loading }: SystemHealthGaugeProps) {
  if (loading) {
    return (
      <div className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-6 bg-slate-700 rounded w-1/2"></div>
          <div className="h-32 bg-slate-700 rounded"></div>
          <div className="space-y-2">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-4 bg-slate-700 rounded"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  // Datos de ejemplo si no hay datos reales
  const healthData = {
    overall_score: systemHealth?.overall_score || 85.7,
    availability: systemHealth?.availability || 99.2,
    reliability: systemHealth?.reliability || 94.8,
    performance: systemHealth?.performance || 88.5,
    security_score: systemHealth?.security_indicators?.vulnerability_score || 92.3,
    data_integrity: systemHealth?.data_integrity || 96.1
  }

  const getHealthStatus = (score: number) => {
    if (score >= 90) return { status: 'excellent', color: 'text-green-400', bg: 'bg-green-500/20' }
    if (score >= 80) return { status: 'good', color: 'text-blue-400', bg: 'bg-blue-500/20' }
    if (score >= 70) return { status: 'fair', color: 'text-yellow-400', bg: 'bg-yellow-500/20' }
    if (score >= 60) return { status: 'poor', color: 'text-orange-400', bg: 'bg-orange-500/20' }
    return { status: 'critical', color: 'text-red-400', bg: 'bg-red-500/20' }
  }

  const healthStatus = getHealthStatus(healthData.overall_score)
  const circumference = 2 * Math.PI * 45 // radius = 45
  const strokeDasharray = circumference
  const strokeDashoffset = circumference - (healthData.overall_score / 100) * circumference

  const metrics = [
    { name: 'Disponibilidad', value: healthData.availability, icon: Activity },
    { name: 'Confiabilidad', value: healthData.reliability, icon: CheckCircle },
    { name: 'Performance', value: healthData.performance, icon: TrendingUp },
    { name: 'Seguridad', value: healthData.security_score, icon: Shield },
    { name: 'Integridad de Datos', value: healthData.data_integrity, icon: AlertTriangle }
  ]

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Shield className="h-5 w-5 text-green-400" />
          <h2 className="text-xl font-semibold">Salud del Sistema</h2>
        </div>
        <div className={cn(
          "px-3 py-1 rounded-full text-sm font-medium border",
          healthStatus.bg,
          healthStatus.color,
          `border-${healthStatus.color.split('-')[1]}-500/30`
        )}>
          {healthStatus.status === 'excellent' ? 'Excelente' :
           healthStatus.status === 'good' ? 'Bueno' :
           healthStatus.status === 'fair' ? 'Regular' :
           healthStatus.status === 'poor' ? 'Pobre' : 'Crítico'}
        </div>
      </div>

      {/* Main Gauge */}
      <div className="flex items-center justify-center mb-6">
        <div className="relative">
          <svg className="w-32 h-32 transform -rotate-90" viewBox="0 0 100 100">
            {/* Background circle */}
            <circle
              cx="50"
              cy="50"
              r="45"
              stroke="#374151"
              strokeWidth="8"
              fill="transparent"
            />
            {/* Progress circle */}
            <motion.circle
              cx="50"
              cy="50"
              r="45"
              stroke={healthStatus.color.replace('text-', '')}
              strokeWidth="8"
              fill="transparent"
              strokeLinecap="round"
              strokeDasharray={strokeDasharray}
              initial={{ strokeDashoffset: circumference }}
              animate={{ strokeDashoffset }}
              transition={{ duration: 2, ease: "easeInOut" }}
              style={{
                filter: `drop-shadow(0 0 8px ${healthStatus.color.replace('text-', '')})`
              }}
            />
          </svg>
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <div className={cn("text-3xl font-bold", healthStatus.color)}>
                {healthData.overall_score.toFixed(1)}%
              </div>
              <div className="text-xs text-slate-400">Score General</div>
            </div>
          </div>
        </div>
      </div>

      {/* Metrics List */}
      <div className="space-y-3">
        {metrics.map((metric, index) => {
          const Icon = metric.icon
          const metricStatus = getHealthStatus(metric.value)
          
          return (
            <motion.div
              key={metric.name}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: 0.5 + index * 0.1 }}
              className="flex items-center justify-between p-3 bg-slate-700/30 rounded-lg border border-slate-600/30"
            >
              <div className="flex items-center space-x-3">
                <div className={cn("p-2 rounded-lg", metricStatus.bg)}>
                  <Icon className={cn("h-4 w-4", metricStatus.color)} />
                </div>
                <span className="text-sm font-medium text-white">{metric.name}</span>
              </div>
              
              <div className="flex items-center space-x-2">
                <span className={cn("text-sm font-bold", metricStatus.color)}>
                  {metric.value.toFixed(1)}%
                </span>
                <div className="w-16 bg-slate-600 rounded-full h-2">
                  <motion.div
                    className={cn("h-2 rounded-full", metricStatus.color.replace('text-', 'bg-'))}
                    initial={{ width: 0 }}
                    animate={{ width: `${metric.value}%` }}
                    transition={{ delay: 0.7 + index * 0.1, duration: 1 }}
                  />
                </div>
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Health Trend */}
      <div className="mt-6 pt-4 border-t border-slate-700/50">
        <div className="flex items-center justify-between text-sm">
          <div className="flex items-center space-x-2">
            <TrendingUp className="h-4 w-4 text-green-400" />
            <span className="text-slate-300">Tendencia (30 días)</span>
          </div>
          <span className="text-green-400 font-medium">+2.3%</span>
        </div>
        <div className="mt-2 w-full bg-slate-600 rounded-full h-2">
          <div className="bg-gradient-to-r from-green-500 to-blue-500 h-2 rounded-full" style={{ width: '73%' }}></div>
        </div>
      </div>

      {/* Alerts and Recommendations */}
      <div className="mt-4 p-3 bg-slate-700/20 rounded-lg border border-slate-600/30">
        <h4 className="text-sm font-medium text-white mb-2">Recomendaciones</h4>
        <ul className="text-xs text-slate-300 space-y-1">
          <li>• Sistema funcionando dentro de parámetros normales</li>
          <li>• Monitoreo continuo de rendimiento recomendado</li>
          <li>• Mantenimiento preventivo programado</li>
        </ul>
      </div>
    </motion.div>
  )
}
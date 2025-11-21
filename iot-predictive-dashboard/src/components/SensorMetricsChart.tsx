import React from 'react'
import { motion } from 'framer-motion'
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { Activity, Thermometer, Gauge, Wind, Zap } from 'lucide-react'
import { cn } from '@/lib/utils'

interface SensorMetricsChartProps {
  dashboardData?: any
  timeRange?: string
}

export function SensorMetricsChart({ dashboardData, timeRange }: SensorMetricsChartProps) {
  // Datos de ejemplo para métricas de sensores
  const sensorData = [
    { name: 'Temp', value: 75, target: 70, unit: '°C', status: 'warning', icon: Thermometer },
    { name: 'Vib', value: 8.2, target: 5.0, unit: 'mm/s', status: 'critical', icon: Activity },
    { name: 'Pres', value: 145, target: 150, unit: 'bar', status: 'good', icon: Gauge },
    { name: 'Flu', value: 85, target: 90, unit: 'L/min', status: 'warning', icon: Wind },
    { name: 'Pow', value: 92, target: 95, unit: '%', status: 'good', icon: Zap }
  ]

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good': return '#10B981'
      case 'warning': return '#F59E0B'
      case 'critical': return '#EF4444'
      default: return '#6B7280'
    }
  }

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case 'good': return 'bg-green-500/20 border-green-500/30'
      case 'warning': return 'bg-yellow-500/20 border-yellow-500/30'
      case 'critical': return 'bg-red-500/20 border-red-500/30'
      default: return 'bg-slate-500/20 border-slate-500/30'
    }
  }

  const customTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const data = sensorData.find(s => s.name === label)
      return (
        <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-lg">
          <p className="text-slate-300 text-sm">{`${label} (${data?.unit})`}</p>
          <p className="text-white font-medium">
            Actual: {payload[0].value}
          </p>
          <p className="text-slate-400 text-sm">
            Objetivo: {data?.target}
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Activity className="h-5 w-5 text-blue-400" />
          <h2 className="text-xl font-semibold">Métricas de Sensores</h2>
        </div>
        <div className="text-sm text-slate-400">
          Valores actuales vs objetivos
        </div>
      </div>

      {/* Sensors Overview */}
      <div className="grid grid-cols-5 gap-3 mb-6">
        {sensorData.map((sensor, index) => {
          const Icon = sensor.icon
          const isOverTarget = sensor.value > sensor.target
          
          return (
            <motion.div
              key={sensor.name}
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: index * 0.1 }}
              className={cn(
                "border rounded-lg p-3 text-center relative overflow-hidden group hover:scale-105 transition-transform duration-300",
                getStatusBgColor(sensor.status)
              )}
            >
              {/* Background Pattern */}
              <div className="absolute top-0 right-0 w-8 h-8 bg-gradient-to-br from-white/5 to-transparent rounded-full -translate-y-4 translate-x-4" />
              
              <Icon className="h-6 w-6 mx-auto mb-2" style={{ color: getStatusColor(sensor.status) }} />
              <div className="text-lg font-bold text-white">
                {sensor.value}
              </div>
              <div className="text-xs text-slate-400 mb-1">{sensor.unit}</div>
              <div className={cn(
                "text-xs font-medium",
                isOverTarget ? "text-red-400" : "text-green-400"
              )}>
                {isOverTarget ? `+${(sensor.value - sensor.target).toFixed(1)}` : 
                 `${(sensor.target - sensor.value).toFixed(1)} bajo`}
              </div>
            </motion.div>
          )
        })}
      </div>

      {/* Chart */}
      <div className="h-64">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={sensorData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="name" 
              stroke="#9CA3AF"
              fontSize={12}
              tick={{ fill: '#9CA3AF' }}
            />
            <YAxis 
              stroke="#9CA3AF"
              fontSize={12}
              tick={{ fill: '#9CA3AF' }}
            />
            <Tooltip content={customTooltip} />
            <Bar
              dataKey="value"
              fill="#3B82F6"
              radius={[4, 4, 0, 0]}
              name="Valor Actual"
            />
            <Bar
              dataKey="target"
              fill="#10B981"
              radius={[4, 4, 0, 0]}
              opacity={0.7}
              name="Objetivo"
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center space-x-6 mt-4 text-sm">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-blue-500 rounded"></div>
          <span className="text-slate-300">Valor Actual</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-green-500 rounded opacity-70"></div>
          <span className="text-slate-300">Objetivo</span>
        </div>
      </div>

      {/* Status Summary */}
      <div className="mt-4 grid grid-cols-3 gap-3 text-center">
        <div className="bg-green-500/10 border border-green-500/30 rounded-lg p-3">
          <div className="text-green-400 font-bold">
            {sensorData.filter(s => s.status === 'good').length}
          </div>
          <div className="text-xs text-green-300">Óptimos</div>
        </div>
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3">
          <div className="text-yellow-400 font-bold">
            {sensorData.filter(s => s.status === 'warning').length}
          </div>
          <div className="text-xs text-yellow-300">Advertencia</div>
        </div>
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3">
          <div className="text-red-400 font-bold">
            {sensorData.filter(s => s.status === 'critical').length}
          </div>
          <div className="text-xs text-red-300">Críticos</div>
        </div>
      </div>
    </motion.div>
  )
}
import React from 'react'
import { motion } from 'framer-motion'
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts'
import { TrendingUp, Brain, Target } from 'lucide-react'
import { cn } from '@/lib/utils'

interface PredictionChartProps {
  dashboardData?: any
  timeRange?: string
}

export function PredictionChart({ dashboardData, timeRange }: PredictionChartProps) {
  // Datos de ejemplo para la predicción
  const predictionData = [
    { time: '00:00', actual: 75, predicted: 73 },
    { time: '04:00', actual: 78, predicted: 76 },
    { time: '08:00', actual: 82, predicted: 81 },
    { time: '12:00', actual: 85, predicted: 87 },
    { time: '16:00', actual: 88, predicted: 89 },
    { time: '20:00', actual: 86, predicted: 88 },
    { time: '24:00', actual: null, predicted: 91 },
    { time: '04:00+1', actual: null, predicted: 94 },
    { time: '08:00+1', actual: null, predicted: 96 },
    { time: '12:00+1', actual: null, predicted: 98 },
    { time: '16:00+1', actual: null, predicted: 99 },
    { time: '20:00+1', actual: null, predicted: 97 }
  ]

  const customTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      return (
        <div className="bg-slate-800 border border-slate-600 rounded-lg p-3 shadow-lg">
          <p className="text-slate-300 text-sm">{`Tiempo: ${label}`}</p>
          {payload.map((entry: any, index: number) => (
            <p key={index} className="text-sm" style={{ color: entry.color }}>
              {`${entry.name}: ${entry.value}${entry.value ? entry.dataKey === 'actual' ? '°C' : '%' : 'N/A'}`}
            </p>
          ))}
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
          <Brain className="h-5 w-5 text-purple-400" />
          <h2 className="text-xl font-semibold">Predicciones LSTM</h2>
        </div>
        <div className="flex items-center space-x-2 text-sm text-slate-400">
          <Target className="h-4 w-4" />
          <span>Modelo v1.0 - Precisión: 94.2%</span>
        </div>
      </div>

      {/* Prediction Summary */}
      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="bg-purple-500/10 border border-purple-500/30 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-2">
            <TrendingUp className="h-4 w-4 text-purple-400" />
            <span className="text-sm text-purple-300">Confianza Media</span>
          </div>
          <div className="text-2xl font-bold text-white">87.5%</div>
        </div>
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-2">
            <Target className="h-4 w-4 text-orange-400" />
            <span className="text-sm text-orange-300">Horizonte</span>
          </div>
          <div className="text-2xl font-bold text-white">24h</div>
        </div>
        <div className="bg-cyan-500/10 border border-cyan-500/30 rounded-lg p-4">
          <div className="flex items-center space-x-2 mb-2">
            <Brain className="h-4 w-4 text-cyan-400" />
            <span className="text-sm text-cyan-300">Próximo Riesgo</span>
          </div>
          <div className="text-2xl font-bold text-white">4h</div>
        </div>
      </div>

      {/* Chart */}
      <div className="h-80">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={predictionData} margin={{ top: 5, right: 30, left: 20, bottom: 5 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
            <XAxis 
              dataKey="time" 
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
            <Line
              type="monotone"
              dataKey="actual"
              stroke="#10B981"
              strokeWidth={2}
              dot={{ fill: '#10B981', strokeWidth: 2, r: 4 }}
              name="Valores Reales"
            />
            <Line
              type="monotone"
              dataKey="predicted"
              stroke="#8B5CF6"
              strokeWidth={2}
              strokeDasharray="5 5"
              dot={{ fill: '#8B5CF6', strokeWidth: 2, r: 4 }}
              name="Predicción LSTM"
            />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* Legend */}
      <div className="flex items-center justify-center space-x-6 mt-4 text-sm">
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 bg-green-500 rounded"></div>
          <span className="text-slate-300">Valores Reales</span>
        </div>
        <div className="flex items-center space-x-2">
          <div className="w-3 h-3 border-2 border-purple-500 rounded border-dashed"></div>
          <span className="text-slate-300">Predicción LSTM</span>
        </div>
      </div>

      {/* Insights */}
      <div className="mt-4 p-3 bg-slate-700/30 rounded-lg border border-slate-600/30">
        <h4 className="text-sm font-medium text-white mb-2">Insights de Predicción</h4>
        <ul className="text-xs text-slate-300 space-y-1">
          <li>• Se detecta tendencia ascendente en temperatura</li>
          <li>• Probabilidad de sobrepasar umbral crítico en 4 horas</li>
          <li>• Recomendación: Programar mantenimiento preventivo</li>
        </ul>
      </div>
    </motion.div>
  )
}
import React from 'react'
import { motion } from 'framer-motion'
import { Calendar, Clock, Wrench, AlertCircle, CheckCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

interface MaintenanceScheduleProps {
  dashboardData?: any
}

export function MaintenanceSchedule({ dashboardData }: MaintenanceScheduleProps) {
  // Datos de ejemplo para mantenimiento
  const maintenanceData = [
    {
      id: '1',
      device: 'Motor Principal 1',
      type: 'Preventivo',
      scheduledDate: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000), // En 2 días
      priority: 'high',
      status: 'scheduled',
      technician: 'Juan Pérez',
      estimatedDuration: '2h',
      description: 'Revisión de rodamientos y lubricación'
    },
    {
      id: '2',
      device: 'Compresor 1',
      type: 'Correctivo',
      scheduledDate: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000), // Mañana
      priority: 'critical',
      status: 'overdue',
      technician: 'María García',
      estimatedDuration: '4h',
      description: 'Reparación de fuga en sistema hidráulico'
    },
    {
      id: '3',
      device: 'Bomba Hidráulica 1',
      type: 'Predictivo',
      scheduledDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // En 5 días
      priority: 'medium',
      status: 'scheduled',
      technician: 'Carlos López',
      estimatedDuration: '1h',
      description: 'Análisis predictivo basado en vibración'
    },
    {
      id: '4',
      device: 'Ventilador 1',
      type: 'Emergencia',
      scheduledDate: new Date(Date.now() + 3 * 60 * 60 * 1000), // En 3 horas
      priority: 'critical',
      status: 'in_progress',
      technician: 'Ana Martín',
      estimatedDuration: '6h',
      description: 'Reemplazo de motor por fallo crítico'
    },
    {
      id: '5',
      device: 'Intercambiador 1',
      type: 'Preventivo',
      scheduledDate: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), // En 7 días
      priority: 'low',
      status: 'scheduled',
      technician: 'Luis Rodríguez',
      estimatedDuration: '30min',
      description: 'Limpieza de intercambiador de calor'
    }
  ]

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'border-red-500/50 bg-red-500/10 text-red-400'
      case 'high': return 'border-orange-500/50 bg-orange-500/10 text-orange-400'
      case 'medium': return 'border-yellow-500/50 bg-yellow-500/10 text-yellow-400'
      case 'low': return 'border-blue-500/50 bg-blue-500/10 text-blue-400'
      default: return 'border-slate-500/50 bg-slate-500/10 text-slate-400'
    }
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'scheduled': return <Calendar className="h-4 w-4 text-blue-400" />
      case 'in_progress': return <Clock className="h-4 w-4 text-orange-400" />
      case 'completed': return <CheckCircle className="h-4 w-4 text-green-400" />
      case 'overdue': return <AlertCircle className="h-4 w-4 text-red-400" />
      default: return <Calendar className="h-4 w-4 text-slate-400" />
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'scheduled': return 'text-blue-400'
      case 'in_progress': return 'text-orange-400'
      case 'completed': return 'text-green-400'
      case 'overdue': return 'text-red-400'
      default: return 'text-slate-400'
    }
  }

  const formatDate = (date: Date) => {
    const now = new Date()
    const diffMs = date.getTime() - now.getTime()
    const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
    const diffHours = Math.floor(diffMs / (1000 * 60 * 60))
    
    if (diffDays > 0) {
      return `En ${diffDays} día${diffDays > 1 ? 's' : ''}`
    } else if (diffHours > 0) {
      return `En ${diffHours} hora${diffHours > 1 ? 's' : ''}`
    } else if (diffHours < 0) {
      return `Vencido hace ${Math.abs(diffHours)} hora${Math.abs(diffHours) > 1 ? 's' : ''}`
    } else {
      return 'Ahora'
    }
  }

  const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 }
  const sortedMaintenance = [...maintenanceData].sort((a, b) => 
    priorityOrder[b.priority as keyof typeof priorityOrder] - priorityOrder[a.priority as keyof typeof priorityOrder]
  )

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      className="bg-slate-800/50 backdrop-blur-sm rounded-xl border border-slate-700/50 p-6"
    >
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center space-x-2">
          <Wrench className="h-5 w-5 text-orange-400" />
          <h2 className="text-xl font-semibold">Programación de Mantenimiento</h2>
        </div>
        <div className="text-sm text-slate-400">
          {maintenanceData.length} tareas programadas
        </div>
      </div>

      {/* Summary Stats */}
      <div className="grid grid-cols-4 gap-3 mb-6">
        <div className="bg-red-500/10 border border-red-500/30 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-red-400">
            {maintenanceData.filter(m => m.priority === 'critical').length}
          </div>
          <div className="text-xs text-red-300">Críticas</div>
        </div>
        <div className="bg-orange-500/10 border border-orange-500/30 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-orange-400">
            {maintenanceData.filter(m => m.status === 'in_progress').length}
          </div>
          <div className="text-xs text-orange-300">En Progreso</div>
        </div>
        <div className="bg-yellow-500/10 border border-yellow-500/30 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-yellow-400">
            {maintenanceData.filter(m => m.status === 'overdue').length}
          </div>
          <div className="text-xs text-yellow-300">Vencidas</div>
        </div>
        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 text-center">
          <div className="text-2xl font-bold text-blue-400">
            {maintenanceData.filter(m => m.status === 'scheduled').length}
          </div>
          <div className="text-xs text-blue-300">Programadas</div>
        </div>
      </div>

      {/* Maintenance List */}
      <div className="space-y-3 max-h-80 overflow-y-auto">
        {sortedMaintenance.map((item, index) => (
          <motion.div
            key={item.id}
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-slate-700/30 rounded-lg p-4 border border-slate-600/30 hover:bg-slate-700/50 transition-colors"
          >
            <div className="flex items-start justify-between mb-3">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-1">
                  <h3 className="font-medium text-white">{item.device}</h3>
                  <span className={cn("px-2 py-1 text-xs rounded border", getPriorityColor(item.priority))}>
                    {item.priority}
                  </span>
                </div>
                <p className="text-sm text-slate-300 mb-2">{item.description}</p>
                <div className="flex items-center space-x-4 text-xs text-slate-400">
                  <span>Tipo: {item.type}</span>
                  <span>Técnico: {item.technician}</span>
                  <span>Duración: {item.estimatedDuration}</span>
                </div>
              </div>
              
              <div className="text-right">
                <div className="flex items-center space-x-1 mb-1">
                  {getStatusIcon(item.status)}
                  <span className={cn("text-xs font-medium", getStatusColor(item.status))}>
                    {item.status === 'in_progress' ? 'En Progreso' :
                     item.status === 'scheduled' ? 'Programado' :
                     item.status === 'overdue' ? 'Vencido' : 'Completado'}
                  </span>
                </div>
                <div className="text-xs text-slate-400">
                  {formatDate(item.scheduledDate)}
                </div>
              </div>
            </div>

            {/* Progress bar for in-progress items */}
            {item.status === 'in_progress' && (
              <div className="mt-3">
                <div className="flex justify-between text-xs text-slate-400 mb-1">
                  <span>Progreso</span>
                  <span>65%</span>
                </div>
                <div className="w-full bg-slate-600 rounded-full h-2">
                  <div className="bg-orange-400 h-2 rounded-full" style={{ width: '65%' }}></div>
                </div>
              </div>
            )}
          </motion.div>
        ))}
      </div>

      {/* Action Buttons */}
      <div className="mt-6 flex justify-between">
        <button className="px-4 py-2 bg-blue-500/20 text-blue-400 rounded-lg border border-blue-500/30 hover:bg-blue-500/30 transition-colors">
          Agregar Tarea
        </button>
        <button className="px-4 py-2 bg-green-500/20 text-green-400 rounded-lg border border-green-500/30 hover:bg-green-500/30 transition-colors">
          Ver Completo
        </button>
      </div>
    </motion.div>
  )
}
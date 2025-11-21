import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { iotApi } from '@/lib/supabase'
import { toast } from 'react-hot-toast'

// Hook para datos del dashboard
export function useDashboardData() {
  return useQuery({
    queryKey: ['dashboard', 'data'],
    queryFn: iotApi.getDashboardData,
    refetchInterval: 30000, // Refrescar cada 30 segundos
    staleTime: 10000, // Los datos son obsoletos después de 10 segundos
    gcTime: 300000, // Mantener en cache por 5 minutos
  })
}

// Hook para estado de dispositivos
export function useDeviceStatus() {
  return useQuery({
    queryKey: ['dashboard', 'device-status'],
    queryFn: iotApi.getDeviceStatus,
    refetchInterval: 15000, // Refrescar cada 15 segundos
  })
}

// Hook para resumen de predicciones
export function usePredictionsOverview() {
  return useQuery({
    queryKey: ['dashboard', 'predictions'],
    queryFn: iotApi.getPredictionsOverview,
    refetchInterval: 60000, // Refrescar cada minuto
  })
}

// Hook para resumen de alertas
export function useAlertsSummary() {
  return useQuery({
    queryKey: ['dashboard', 'alerts'],
    queryFn: iotApi.getAlertsSummary,
    refetchInterval: 10000, // Refrescar cada 10 segundos (crítico)
  })
}

// Hook para métricas de sensores
export function useSensorMetrics() {
  return useQuery({
    queryKey: ['dashboard', 'sensor-metrics'],
    queryFn: iotApi.getSensorMetrics,
    refetchInterval: 30000,
  })
}

// Hook para programación de mantenimiento
export function useMaintenanceSchedule() {
  return useQuery({
    queryKey: ['dashboard', 'maintenance'],
    queryFn: iotApi.getMaintenanceSchedule,
    refetchInterval: 60000,
  })
}

// Hook para análisis de tendencias
export function useTrendAnalysis() {
  return useQuery({
    queryKey: ['dashboard', 'trends'],
    queryFn: iotApi.getTrendAnalysis,
    refetchInterval: 300000, // Refrescar cada 5 minutos
  })
}

// Hook para métricas de salud del sistema
export function useSystemHealth() {
  return useQuery({
    queryKey: ['dashboard', 'system-health'],
    queryFn: iotApi.getSystemHealth,
    refetchInterval: 60000,
  })
}

// Hook para lista de dispositivos
export function useDevices() {
  return useQuery({
    queryKey: ['devices'],
    queryFn: iotApi.getDevices,
    refetchInterval: 30000,
  })
}

// Hook para datos de sensores específicos
export function useSensorData(deviceId: string, hoursBack: number = 24) {
  return useQuery({
    queryKey: ['sensor-data', deviceId, hoursBack],
    queryFn: () => iotApi.getSensorData(deviceId, hoursBack),
    enabled: !!deviceId,
    refetchInterval: 5000, // Refrescar cada 5 segundos para datos en tiempo real
  })
}

// Hook para predicciones de fallos
export function useFailurePredictions(deviceId?: string, limit: number = 50) {
  return useQuery({
    queryKey: ['failure-predictions', deviceId, limit],
    queryFn: () => iotApi.getFailurePredictions(deviceId, limit),
    refetchInterval: 60000,
  })
}

// Hook para alertas
export function useAlerts(limit: number = 50) {
  return useQuery({
    queryKey: ['alerts', limit],
    queryFn: () => iotApi.getAlerts(limit),
    refetchInterval: 10000, // Refrescar cada 10 segundos
  })
}

// Hook para registros de mantenimiento
export function useMaintenanceRecords(deviceId?: string) {
  return useQuery({
    queryKey: ['maintenance-records', deviceId],
    queryFn: () => iotApi.getMaintenanceRecords(deviceId),
    refetchInterval: 60000,
  })
}

// Hook para realizar predicción LSTM
export function useLSTMPrediction() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ deviceId, sensorType, predictionHours }: {
      deviceId: string
      sensorType: string
      predictionHours?: number
    }) => iotApi.performLSTMPrediction(deviceId, sensorType, predictionHours),
    onSuccess: (data, variables) => {
      toast.success(`Predicción LSTM generada para ${variables.sensorType}`)
      
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['failure-predictions'] })
      queryClient.invalidateQueries({ queryKey: ['sensor-data'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (error) => {
      toast.error(`Error al generar predicción LSTM: ${error.message}`)
    },
  })
}

// Hook para análisis completo
export function useComprehensiveAnalysis() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ deviceId, sensorType }: {
      deviceId: string
      sensorType: string
    }) => iotApi.performComprehensiveAnalysis(deviceId, sensorType),
    onSuccess: (data, variables) => {
      toast.success(`Análisis completo realizado para ${variables.sensorType}`)
      
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['failure-predictions'] })
      queryClient.invalidateQueries({ queryKey: ['sensor-data'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (error) => {
      toast.error(`Error al realizar análisis completo: ${error.message}`)
    },
  })
}

// Hook para análisis de series temporales
export function useTimeSeriesAnalysis() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ deviceId, sensorType, timeRange }: {
      deviceId: string
      sensorType: string
      timeRange?: number
    }) => iotApi.analyzeTimeSeries(deviceId, sensorType, timeRange),
    onSuccess: (data, variables) => {
      toast.success(`Análisis de series temporales completado para ${variables.sensorType}`)
      
      // Invalidar queries relacionadas
      queryClient.invalidateQueries({ queryKey: ['sensor-data'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard'] })
    },
    onError: (error) => {
      toast.error(`Error al analizar series temporales: ${error.message}`)
    },
  })
}

// Hook para reconocer alertas
export function useAcknowledgeAlert() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: ({ alertId, acknowledgedBy }: {
      alertId: string
      acknowledgedBy: string
    }) => iotApi.acknowledgeAlert(alertId, acknowledgedBy),
    onSuccess: () => {
      toast.success('Alerta reconocida')
      
      // Invalidar queries de alertas
      queryClient.invalidateQueries({ queryKey: ['alerts'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'alerts'] })
    },
    onError: (error) => {
      toast.error(`Error al reconocer alerta: ${error.message}`)
    },
  })
}

// Hook para resolver alertas
export function useResolveAlert() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (alertId: string) => iotApi.resolveAlert(alertId),
    onSuccess: () => {
      toast.success('Alerta resuelta')
      
      // Invalidar queries de alertas
      queryClient.invalidateQueries({ queryKey: ['alerts'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'alerts'] })
    },
    onError: (error) => {
      toast.error(`Error al resolver alerta: ${error.message}`)
    },
  })
}

// Hook para crear registros de mantenimiento
export function useCreateMaintenanceRecord() {
  const queryClient = useQueryClient()

  return useMutation({
    mutationFn: (record: Parameters<typeof iotApi.createMaintenanceRecord>[0]) => 
      iotApi.createMaintenanceRecord(record),
    onSuccess: () => {
      toast.success('Registro de mantenimiento creado')
      
      // Invalidar queries de mantenimiento
      queryClient.invalidateQueries({ queryKey: ['maintenance-records'] })
      queryClient.invalidateQueries({ queryKey: ['dashboard', 'maintenance'] })
    },
    onError: (error) => {
      toast.error(`Error al crear registro de mantenimiento: ${error.message}`)
    },
  })
}

// Hook personalizado para métricas en tiempo real
export function useRealTimeMetrics(deviceIds?: string[]) {
  return useQuery({
    queryKey: ['realtime-metrics', deviceIds],
    queryFn: async () => {
      if (!deviceIds || deviceIds.length === 0) return []
      
      const metrics = await Promise.all(
        deviceIds.map(async (deviceId) => {
          const data = await iotApi.getSensorData(deviceId, 1) // Última hora
          const device = await iotApi.getDevices()
          const deviceInfo = device.find(d => d.id === deviceId)
          
          if (!data || data.length === 0 || !deviceInfo) return null
          
          const latestReading = data[data.length - 1]
          const values = data.map(d => d.value)
          const avgValue = values.reduce((sum, val) => sum + val, 0) / values.length
          const maxValue = Math.max(...values)
          const minValue = Math.min(...values)
          
          return {
            deviceId,
            deviceName: deviceInfo.device_name,
            sensorType: deviceInfo.sensor_type,
            latestValue: latestReading.value,
            unit: latestReading.unit,
            avgValue,
            maxValue,
            minValue,
            quality: latestReading.quality_flag,
            timestamp: latestReading.timestamp,
            trend: values[values.length - 1] > values[0] ? 'up' : 
                   values[values.length - 1] < values[0] ? 'down' : 'stable'
          }
        })
      )
      
      return metrics.filter(m => m !== null)
    },
    enabled: !!deviceIds && deviceIds.length > 0,
    refetchInterval: 5000, // Refrescar cada 5 segundos
  })
}

// Hook para estadísticas de sistema
export function useSystemStats() {
  return useQuery({
    queryKey: ['system-stats'],
    queryFn: async () => {
      const [dashboardData, deviceStatus, alerts] = await Promise.all([
        iotApi.getDashboardData(),
        iotApi.getDeviceStatus(),
        iotApi.getAlertsSummary()
      ])
      
      return {
        totalDevices: deviceStatus?.total_devices || 0,
        activeDevices: deviceStatus?.active_devices || 0,
        criticalAlerts: alerts?.critical_alerts || 0,
        systemHealth: dashboardData?.system_health?.overall_score || 0,
        uptime: dashboardData?.system_health?.availability || 0,
        avgConfidence: dashboardData?.predictions_overview?.accuracy_metrics?.overall_accuracy || 0,
      }
    },
    refetchInterval: 30000,
  })
}
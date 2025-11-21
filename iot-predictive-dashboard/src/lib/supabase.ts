import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co'
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key'

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

// Tipos de base de datos para TypeScript
export interface IoTDevice {
  id: string
  device_name: string
  device_id: string
  sensor_type: 'temperature' | 'vibration' | 'pressure' | 'humidity' | 'flow' | 'power' | 'ph' | 'conductivity' | 'rpm' | 'torque'
  location?: string
  installation_date?: string
  last_maintenance?: string
  status: 'active' | 'inactive' | 'maintenance' | 'fault'
  health_status: 'healthy' | 'warning' | 'critical' | 'unknown'
  operational_hours?: number
  age_in_months?: number
  manufacturer?: string
  model?: string
  firmware_version?: string
  calibration_date?: string
  metadata?: Record<string, any>
  created_at: string
  updated_at: string
}

export interface SensorReading {
  id: string
  device_id: string
  sensor_type: string
  value: number
  unit?: string
  timestamp: string
  quality_flag: 'good' | 'warning' | 'bad' | 'unknown'
  anomaly_flag: boolean
  processed_data?: Record<string, any>
  location_data?: Record<string, any>
  created_at: string
}

export interface FailurePrediction {
  id: string
  device_id: string
  sensor_type: string
  prediction_type: 'lstm' | 'statistical' | 'rule_based' | 'ml_ensemble'
  predicted_value?: Record<string, any>
  confidence: number
  prediction_horizon?: number
  model_version?: string
  created_at: string
  valid_until?: string
  actual_value?: Record<string, any>
  prediction_accuracy?: number
  input_data?: Record<string, any>
  result_data?: Record<string, any>
}

export interface PredictiveAlert {
  id: string
  device_id: string
  alert_type: 'predictive_failure' | 'anomaly_detected' | 'maintenance_due' | 'performance_degradation' | 'data_quality_issue'
  priority: 'low' | 'medium' | 'high' | 'critical'
  title: string
  message: string
  predicted_failure_time?: string
  confidence_level?: number
  recommended_actions?: string[]
  auto_generated: boolean
  acknowledged: boolean
  acknowledged_by?: string
  acknowledged_at?: string
  resolved: boolean
  resolved_at?: string
  metadata?: Record<string, any>
  created_at: string
}

export interface MaintenanceRecord {
  id: string
  device_id: string
  maintenance_type: 'preventive' | 'corrective' | 'predictive' | 'emergency'
  scheduled_date?: string
  completed_date?: string
  status: 'scheduled' | 'in_progress' | 'completed' | 'cancelled' | 'overdue'
  priority: 'low' | 'medium' | 'high' | 'critical'
  assigned_technician?: string
  description?: string
  estimated_duration?: number
  actual_duration?: number
  cost?: number
  parts_used?: string[]
  effectiveness_score?: number
  notes?: string
  created_at: string
  updated_at: string
}

// Funciones de API para el dashboard
export const iotApi = {
  // Obtener datos del dashboard
  async getDashboardData() {
    const { data, error } = await supabase.functions.invoke('iot-predictive-dashboard', {
      body: { action: 'dashboard_data' }
    })
    
    if (error) throw error
    return data
  },

  // Obtener estado de dispositivos
  async getDeviceStatus() {
    const { data, error } = await supabase.functions.invoke('iot-predictive-dashboard', {
      body: { action: 'device_status' }
    })
    
    if (error) throw error
    return data
  },

  // Obtener resumen de predicciones
  async getPredictionsOverview() {
    const { data, error } = await supabase.functions.invoke('iot-predictive-dashboard', {
      body: { action: 'predictions_overview' }
    })
    
    if (error) throw error
    return data
  },

  // Obtener resumen de alertas
  async getAlertsSummary() {
    const { data, error } = await supabase.functions.invoke('iot-predictive-dashboard', {
      body: { action: 'alerts_summary' }
    })
    
    if (error) throw error
    return data
  },

  // Obtener métricas de sensores
  async getSensorMetrics() {
    const { data, error } = await supabase.functions.invoke('iot-predictive-dashboard', {
      body: { action: 'sensor_metrics' }
    })
    
    if (error) throw error
    return data
  },

  // Obtener programación de mantenimiento
  async getMaintenanceSchedule() {
    const { data, error } = await supabase.functions.invoke('iot-predictive-dashboard', {
      body: { action: 'maintenance_schedule' }
    })
    
    if (error) throw error
    return data
  },

  // Obtener análisis de tendencias
  async getTrendAnalysis() {
    const { data, error } = await supabase.functions.invoke('iot-predictive-dashboard', {
      body: { action: 'trend_analysis' }
    })
    
    if (error) throw error
    return data
  },

  // Obtener métricas de salud del sistema
  async getSystemHealth() {
    const { data, error } = await supabase.functions.invoke('iot-predictive-dashboard', {
      body: { action: 'system_health' }
    })
    
    if (error) throw error
    return data
  },

  // Realizar predicción LSTM
  async performLSTMPrediction(deviceId: string, sensorType: string, predictionHours: number = 24) {
    const { data, error } = await supabase.functions.invoke('iot-lstm-predictor', {
      body: {
        device_id: deviceId,
        sensor_type: sensorType,
        prediction_hours: predictionHours,
        analysis_type: 'lstm_prediction'
      }
    })
    
    if (error) throw error
    return data
  },

  // Realizar análisis completo
  async performComprehensiveAnalysis(deviceId: string, sensorType: string) {
    const { data, error } = await supabase.functions.invoke('iot-lstm-predictor', {
      body: {
        device_id: deviceId,
        sensor_type: sensorType,
        analysis_type: 'comprehensive_analysis'
      }
    })
    
    if (error) throw error
    return data
  },

  // Análisis de series temporales
  async analyzeTimeSeries(deviceId: string, sensorType: string, timeRange: number = 24) {
    const { data, error } = await supabase.functions.invoke('iot-sensor-time-series-analyzer', {
      body: {
        device_id: deviceId,
        sensor_type: sensorType,
        time_range: timeRange,
        analysis_type: 'complete_analysis'
      }
    })
    
    if (error) throw error
    return data
  },

  // Obtener dispositivos
  async getDevices() {
    const { data, error } = await supabase
      .from('iot_devices')
      .select('*')
      .order('created_at', { ascending: false })
    
    if (error) throw error
    return data
  },

  // Obtener datos de sensores
  async getSensorData(deviceId: string, hoursBack: number = 24) {
    const startDate = new Date()
    startDate.setHours(startDate.getHours() - hoursBack)
    
    const { data, error } = await supabase
      .from('sensor_data')
      .select('*')
      .eq('device_id', deviceId)
      .gte('timestamp', startDate.toISOString())
      .order('timestamp', { ascending: true })
    
    if (error) throw error
    return data
  },

  // Obtener predicciones
  async getFailurePredictions(deviceId?: string, limit: number = 50) {
    let query = supabase
      .from('failure_predictions')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)
    
    if (deviceId) {
      query = query.eq('device_id', deviceId)
    }
    
    const { data, error } = await query
    
    if (error) throw error
    return data
  },

  // Obtener alertas
  async getAlerts(limit: number = 50) {
    const { data, error } = await supabase
      .from('predictive_alerts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(limit)
    
    if (error) throw error
    return data
  },

  // Reconocer alerta
  async acknowledgeAlert(alertId: string, acknowledgedBy: string) {
    const { data, error } = await supabase
      .from('predictive_alerts')
      .update({
        acknowledged: true,
        acknowledged_by: acknowledgedBy,
        acknowledged_at: new Date().toISOString()
      })
      .eq('id', alertId)
    
    if (error) throw error
    return data
  },

  // Resolver alerta
  async resolveAlert(alertId: string) {
    const { data, error } = await supabase
      .from('predictive_alerts')
      .update({
        resolved: true,
        resolved_at: new Date().toISOString()
      })
      .eq('id', alertId)
    
    if (error) throw error
    return data
  },

  // Obtener registros de mantenimiento
  async getMaintenanceRecords(deviceId?: string) {
    let query = supabase
      .from('maintenance_records')
      .select('*')
      .order('scheduled_date', { ascending: true })
    
    if (deviceId) {
      query = query.eq('device_id', deviceId)
    }
    
    const { data, error } = await query
    
    if (error) throw error
    return data
  },

  // Crear registro de mantenimiento
  async createMaintenanceRecord(record: Partial<MaintenanceRecord>) {
    const { data, error } = await supabase
      .from('maintenance_records')
      .insert(record)
      .select()
      .single()
    
    if (error) throw error
    return data
  }
}
import { supabase } from '@/lib/supabase'

export class MLAnomalyService {
  private static instance: MLAnomalyService
  
  private constructor() {}
  
  public static getInstance(): MLAnomalyService {
    if (!MLAnomalyService.instance) {
      MLAnomalyService.instance = new MLAnomalyService()
    }
    return MLAnomalyService.instance
  }

  // Detectar anomalías en inventario
  async detectInventoryAnomalies(params: {
    product_id?: string
    time_range?: string
  }) {
    const { data, error } = await supabase.functions.invoke('anomaly-detection-ml', {
      body: {
        method: 'inventory_anomalies',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Detectar outliers en datos IoT
  async detectIoTOutliers(params: {
    device_id?: string
    sensor_type?: string
    time_range?: string
  }) {
    const { data, error } = await supabase.functions.invoke('anomaly-detection-ml', {
      body: {
        method: 'iot_outliers',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Analizar tendencias anómalas en stock
  async analyzeStockTrends(params: {
    product_id?: string
    analysis_period?: string
  }) {
    const { data, error } = await supabase.functions.invoke('anomaly-detection-ml', {
      body: {
        method: 'stock_trends',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Analizar patrones de comportamiento
  async analyzeBehaviorPatterns(params: {
    user_id?: string
    action_type?: string
    time_range?: string
  }) {
    const { data, error } = await supabase.functions.invoke('anomaly-detection-ml', {
      body: {
        method: 'behavior_patterns',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Predecir anomalías
  async predictAnomalies(params: {
    prediction_type?: string
    horizon_hours?: number
  }) {
    const { data, error } = await supabase.functions.invoke('anomaly-detection-ml', {
      body: {
        method: 'predict_anomalies',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Obtener métricas ML
  async getMLMetrics(params: {
    metric_type?: string
  }) {
    const { data, error } = await supabase.functions.invoke('anomaly-detection-ml', {
      body: {
        method: 'get_ml_metrics',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Procesar alertas en tiempo real
  async processRealtimeAlerts(params?: {
    auto_process?: boolean
  }) {
    const { data, error } = await supabase.functions.invoke('ml-alert-processor', {
      body: {
        method: 'process_realtime_alerts',
        data: params || { auto_process: true }
      }
    })

    if (error) throw error
    return data
  }

  // Crear alerta ML
  async createMLAlert(params: {
    anomaly_id: string
    custom_context?: any
  }) {
    const { data, error } = await supabase.functions.invoke('ml-alert-processor', {
      body: {
        method: 'create_ml_alert',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Escalada de alerta
  async escalateAlert(params: {
    alert_id: string
    reason: string
  }) {
    const { data, error } = await supabase.functions.invoke('ml-alert-processor', {
      body: {
        method: 'escalate_alert',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Auto-resolución de alerta
  async autoResolveAlert(params: {
    alert_id: string
    resolution_method?: string
  }) {
    const { data, error } = await supabase.functions.invoke('ml-alert-processor', {
      body: {
        method: 'auto_resolve_alert',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Obtener métricas de alertas
  async getAlertMetrics(params: {
    time_range?: string
  }) {
    const { data, error } = await supabase.functions.invoke('ml-alert-processor', {
      body: {
        method: 'get_alert_metrics',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Configurar reglas de alertas
  async configureAlertRules(params: {
    rules: any
  }) {
    const { data, error } = await supabase.functions.invoke('ml-alert-processor', {
      body: {
        method: 'configure_alert_rules',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Obtener datos históricos de anomalías
  async getAnomalyHistory(params: {
    type?: string
    severity?: string
    limit?: number
  }) {
    let query = supabase
      .from('anomaly_results')
      .select('*')
      .order('created_at', { ascending: false })

    if (params.type) {
      query = query.eq('anomaly_type', params.type)
    }

    if (params.severity) {
      query = query.eq('severity', params.severity)
    }

    if (params.limit) {
      query = query.limit(params.limit)
    }

    const { data, error } = await query

    if (error) throw error
    return data
  }

  // Obtener alertas ML
  async getMLAlerts(params: {
    status?: string
    severity?: string
    limit?: number
  }) {
    let query = supabase
      .from('ml_alerts')
      .select('*')
      .order('created_at', { ascending: false })

    if (params.status) {
      query = query.eq('status', params.status)
    }

    if (params.severity) {
      query = query.eq('severity', params.severity)
    }

    if (params.limit) {
      query = query.limit(params.limit)
    }

    const { data, error } = await query

    if (error) throw error
    return data
  }

  // Actualizar estado de alerta
  async updateAlertStatus(alertId: string, status: string, notes?: string) {
    const updateData: any = {
      status,
      updated_at: new Date().toISOString()
    }

    if (status === 'resolved') {
      updateData.resolved_at = new Date().toISOString()
      if (notes) {
        updateData.resolution_notes = notes
      }
    }

    const { data, error } = await supabase
      .from('ml_alerts')
      .update(updateData)
      .eq('id', alertId)
      .select()
      .single()

    if (error) throw error
    return data
  }

  // Obtener métricas del dashboard
  async getDashboardMetrics() {
    const [alerts, anomalies, metrics, predictions] = await Promise.all([
      this.getMLAlerts({ limit: 100 }),
      this.getAnomalyHistory({ limit: 100 }),
      this.getMLMetrics({ metric_type: 'overview' }),
      this.getMLPredictions({ limit: 10 })
    ])

    return {
      alerts,
      anomalies,
      metrics,
      predictions,
      summary: {
        total_alerts: alerts?.length || 0,
        open_alerts: alerts?.filter(a => a.status === 'open').length || 0,
        critical_alerts: alerts?.filter(a => a.severity === 'critical').length || 0,
        total_anomalies: anomalies?.length || 0,
        resolved_anomalies: anomalies?.filter(a => a.resolved).length || 0,
        detection_accuracy: metrics?.metrics?.detection_accuracy || 0,
        active_predictions: predictions?.length || 0
      }
    }
  }

  // Entrenar modelos ML
  async trainInventoryModel(params: {
    retrain_days?: number
    model_name?: string
  }) {
    const { data, error } = await supabase.functions.invoke('ml-continuous-trainer', {
      body: {
        method: 'train_inventory_model',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Entrenar modelo IoT
  async trainIoTModel(params: {
    retrain_days?: number
    model_name?: string
  }) {
    const { data, error } = await supabase.functions.invoke('ml-continuous-trainer', {
      body: {
        method: 'train_iot_model',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Actualizar umbrales del modelo
  async updateModelThresholds(params: {
    model_name: string
    performance_window?: number
  }) {
    const { data, error } = await supabase.functions.invoke('ml-continuous-trainer', {
      body: {
        method: 'update_model_thresholds',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Validar performance del modelo
  async validateModelPerformance(params: {
    model_name: string
    validation_days?: number
  }) {
    const { data, error } = await supabase.functions.invoke('ml-continuous-trainer', {
      body: {
        method: 'validate_model_performance',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Programar job de entrenamiento
  async scheduleTrainingJob(params: {
    model_name: string
    frequency_days: number
    job_name?: string
  }) {
    const { data, error } = await supabase.functions.invoke('ml-continuous-trainer', {
      body: {
        method: 'schedule_training_job',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Obtener historial de entrenamientos
  async getTrainingHistory(params: {
    model_name: string
    limit?: number
  }) {
    const { data, error } = await supabase.functions.invoke('ml-continuous-trainer', {
      body: {
        method: 'get_training_history',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Obtener predicciones ML
  async getMLPredictions(params: {
    limit?: number
    prediction_type?: string
  }) {
    let query = supabase
      .from('ml_predictions')
      .select('*')
      .order('prediction_date', { ascending: false })

    if (params.limit) {
      query = query.limit(params.limit)
    }

    if (params.prediction_type) {
      query = query.eq('prediction_type', params.prediction_type)
    }

    const { data, error } = await query

    if (error) throw error
    return data
  }

  // Obtener métricas de entrenamiento
  async getTrainingMetrics(params: {
    model_name?: string
    limit?: number
  }) {
    let query = supabase
      .from('ml_training_data')
      .select('*')
      .order('training_date', { ascending: false })

    if (params.model_name) {
      query = query.eq('model_name', params.model_name)
    }

    if (params.limit) {
      query = query.limit(params.limit)
    }

    const { data, error } = await query

    if (error) throw error
    return data
  }

  // Ejecutar análisis avanzado con múltiples algoritmos
  async runAdvancedAnalysis(params: {
    analysis_type: 'inventory' | 'iot' | 'behavior' | 'comprehensive'
    time_range?: string
    algorithms?: string[]
  }) {
    const results: any = {}

    if (params.analysis_type === 'inventory' || params.analysis_type === 'comprehensive') {
      results.inventory = await this.detectInventoryAnomalies({
        time_range: params.time_range || '30d'
      })
    }

    if (params.analysis_type === 'iot' || params.analysis_type === 'comprehensive') {
      results.iot = await this.detectIoTOutliers({
        time_range: params.time_range || '24h'
      })
    }

    if (params.analysis_type === 'behavior' || params.analysis_type === 'comprehensive') {
      results.behavior = await this.analyzeBehaviorPatterns({
        time_range: params.time_range || '7d'
      })
    }

    // Comparar algoritmos si se especifican
    if (params.algorithms && params.algorithms.length > 1) {
      results.algorithm_comparison = await this.compareAlgorithms(params)
    }

    return results
  }

  // Comparar rendimiento de algoritmos
  async compareAlgorithms(params: {
    analysis_type: string
    time_range: string
    algorithms: string[]
  }) {
    const { data, error } = await supabase.functions.invoke('anomaly-detection-ml', {
      body: {
        method: 'compare_algorithms',
        data: params
      }
    })

    if (error) throw error
    return data
  }

  // Generar reporte de performance ML
  async generateMLPerformanceReport(params: {
    report_type: 'weekly' | 'monthly' | 'custom'
    start_date?: string
    end_date?: string
    include_predictions?: boolean
  }) {
    const [trainingMetrics, modelMetrics, predictions] = await Promise.all([
      this.getTrainingMetrics({ limit: 50 }),
      this.getMLMetrics({ metric_type: 'detailed' }),
      params.include_predictions ? this.getMLPredictions({ limit: 100 }) : Promise.resolve([])
    ])

    return {
      report_type: params.report_type,
      period: {
        start_date: params.start_date,
        end_date: params.end_date
      },
      training_summary: {
        total_trainings: trainingMetrics?.length || 0,
        successful_trainings: trainingMetrics?.filter(t => t.is_production).length || 0,
        latest_training: trainingMetrics?.[0] || null
      },
      model_performance: modelMetrics,
      predictions_summary: {
        total_predictions: predictions?.length || 0,
        high_confidence_predictions: predictions?.filter(p => p.confidence_score > 0.8).length || 0
      },
      generated_at: new Date().toISOString()
    }
  }
}
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://your-project.supabase.co'
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'your-anon-key'

export const supabase = createClient(supabaseUrl, supabaseKey)

// Tipos para el sistema de anomalías ML
export interface AnomalyResult {
  id: string
  anomaly_type: string
  anomaly_data: any
  score: number
  severity: 'low' | 'medium' | 'high' | 'critical'
  resolved: boolean
  resolved_at?: string
  alert_processed: boolean
  created_at: string
  updated_at: string
}

export interface MLAlert {
  id: string
  anomaly_id: string
  alert_title: string
  alert_description?: string
  anomaly_type: string
  severity: 'low' | 'medium' | 'high' | 'critical'
  priority: 'low' | 'medium' | 'high' | 'critical' | 'emergency'
  status: 'open' | 'in_progress' | 'resolved' | 'escalated' | 'closed'
  assigned_to?: string
  escalation_level: number
  estimated_response_time?: number
  suggested_actions?: string[]
  related_entities?: any
  assigned_at?: string
  resolved_at?: string
  escalated_at?: string
  escalation_reason?: string
  resolution_method?: string
  auto_resolved: boolean
  resolution_notes?: string
  accuracy_verified?: boolean
  alert_metadata?: any
  created_at: string
  updated_at: string
}

export interface MLMetrics {
  total_anomalies_detected: number
  severity_distribution: {
    high: number
    medium: number
    low: number
  }
  detection_accuracy: number
  false_positive_rate: number
  model_version: string
  last_training: string
}

export interface AnomalyDetectionResponse {
  anomalies: AnomalyResult[]
  metrics: {
    total_records: number
    anomaly_count: number
    anomaly_rate: number
    avg_anomaly_score: number
  }
}
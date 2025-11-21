import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || 'https://acrbnuaggpldadqbrlzm.supabase.co'
const supabaseKey = import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3MjA0Mjc5NDcsImV4cCI6MjAzNjAwMzk0N30.VSKjlbpDsApVLHqTaUKJkTJW8J2LMNHq_hh8yxFfNkM'

export const supabase = createClient(supabaseUrl, supabaseKey)

// Tipos para TypeScript
export interface DocumentationTranslation {
  id: string
  title: string
  language: string
  type: string
  format: string
  content: any
  original_doc_id?: string
  source_language?: string
  metadata: any
  quality_score: number
  validation_status: 'pending' | 'validated' | 'needs_review' | 'approved'
  validation_issues: any[]
  created_at: string
  updated_at: string
  source_updated_at?: string
  translation_method: string
}

export interface QualityMetrics {
  id: string
  document_id: string
  accuracy_score?: number
  fluency_score?: number
  adequacy_score?: number
  completeness_score?: number
  terminology_score?: number
  overall_score?: number
  validation_issues: any[]
  recommendations: any[]
  validated_at: string
  validator_version: string
}

export interface ExportConfig {
  id: string
  name: string
  description?: string
  languages: string[]
  formats: string[]
  include_metadata: boolean
  custom_structure?: any
  filters: any
  schedule_config?: any
  is_active: boolean
  created_at: string
  updated_at: string
}

export interface ExternalIntegration {
  id: string
  name: string
  type: string
  provider: string
  config: any
  credentials?: any
  is_active: boolean
  last_sync?: string
  sync_status: 'idle' | 'syncing' | 'error'
  error_count: number
  created_at: string
  updated_at: string
}

export interface ProcessingJob {
  id: string
  job_type: 'translation' | 'validation' | 'export' | 'sync'
  status: 'pending' | 'running' | 'completed' | 'failed'
  config: any
  progress: number
  total_items: number
  current_item?: string
  error_message?: string
  result_data?: any
  started_at?: string
  completed_at?: string
  created_at: string
}

// Funciones de API para la documentación
export const documentationAPI = {
  // Obtener todas las traducciones
  async getTranslations(filters?: {
    language?: string
    type?: string
    status?: string
    limit?: number
    offset?: number
  }) {
    let query = supabase
      .from('documentation_translations')
      .select('*')
      .order('updated_at', { ascending: false })

    if (filters?.language) {
      query = query.eq('language', filters.language)
    }
    if (filters?.type) {
      query = query.eq('type', filters.type)
    }
    if (filters?.status) {
      query = query.eq('validation_status', filters.status)
    }
    if (filters?.limit) {
      query = query.limit(filters.limit)
    }
    if (filters?.offset) {
      query = query.range(filters.offset, filters.offset + (filters.limit || 10) - 1)
    }

    const { data, error } = await query
    if (error) throw error
    return data as DocumentationTranslation[]
  },

  // Obtener una traducción específica
  async getTranslation(id: string) {
    const { data, error } = await supabase
      .from('documentation_translations')
      .select('*')
      .eq('id', id)
      .single()

    if (error) throw error
    return data as DocumentationTranslation
  },

  // Crear nueva traducción
  async createTranslation(translation: Omit<DocumentationTranslation, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('documentation_translations')
      .insert([translation])
      .select()
      .single()

    if (error) throw error
    return data as DocumentationTranslation
  },

  // Actualizar traducción
  async updateTranslation(id: string, updates: Partial<DocumentationTranslation>) {
    const { data, error } = await supabase
      .from('documentation_translations')
      .update(updates)
      .eq('id', id)
      .select()
      .single()

    if (error) throw error
    return data as DocumentationTranslation
  },

  // Eliminar traducción
  async deleteTranslation(id: string) {
    const { error } = await supabase
      .from('documentation_translations')
      .delete()
      .eq('id', id)

    if (error) throw error
  },

  // Generar traducciones automáticamente
  async generateTranslations(params: {
    sourceDoc: any
    targetLanguages: string[]
    docType: string
    format: string
  }) {
    const response = await fetch(`${supabaseUrl}/functions/v1/documentacion-auto-translate`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'generate_translated_docs',
        ...params
      })
    })

    const result = await response.json()
    if (!result.success) {
      throw new Error(result.error?.message || 'Error generando traducciones')
    }
    return result.data
  },

  // Validar calidad
  async validateQuality(documentId: string) {
    const response = await fetch(`${supabaseUrl}/functions/v1/documentacion-validacion-calidad`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'validate_single',
        documents: [{ id: documentId }]
      })
    })

    const result = await response.json()
    if (!result.success) {
      throw new Error(result.error?.message || 'Error validando calidad')
    }
    return result.data
  },

  // Exportar documentación
  async exportDocumentation(params: {
    documentIds: string[]
    formats: string[]
    languages: string[]
    includeMetadata?: boolean
  }) {
    const response = await fetch(`${supabaseUrl}/functions/v1/documentacion-export-manager`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${supabaseKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        action: 'export_multi',
        ...params,
        includeMetadata: params.includeMetadata ?? true
      })
    })

    const result = await response.json()
    if (!result.success) {
      throw new Error(result.error?.message || 'Error exportando documentación')
    }
    return result.data
  },

  // Obtener métricas de calidad
  async getQualityMetrics(documentId: string) {
    const { data, error } = await supabase
      .from('documentation_quality_metrics')
      .select('*')
      .eq('document_id', documentId)
      .order('validated_at', { ascending: false })
      .limit(1)

    if (error) throw error
    return data?.[0] as QualityMetrics | undefined
  },

  // Obtener estadísticas por idioma
  async getTranslationStats(language?: string) {
    if (language) {
      const { data, error } = await supabase.rpc('get_translation_stats', { lang_code: language })
      if (error) throw error
      return data[0]
    } else {
      const { data, error } = await supabase
        .from('documentation_quality_summary')
        .select('*')

      if (error) throw error
      return data
    }
  },

  // Obtener configuraciones de exportación
  async getExportConfigs() {
    const { data, error } = await supabase
      .from('documentation_export_configs')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) throw error
    return data as ExportConfig[]
  },

  // Crear configuración de exportación
  async createExportConfig(config: Omit<ExportConfig, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('documentation_export_configs')
      .insert([config])
      .select()
      .single()

    if (error) throw error
    return data as ExportConfig
  },

  // Obtener integraciones externas
  async getExternalIntegrations() {
    const { data, error } = await supabase
      .from('documentation_external_integrations')
      .select('*')
      .order('name')

    if (error) throw error
    return data as ExternalIntegration[]
  },

  // Crear integración externa
  async createExternalIntegration(integration: Omit<ExternalIntegration, 'id' | 'created_at' | 'updated_at'>) {
    const { data, error } = await supabase
      .from('documentation_external_integrations')
      .insert([integration])
      .select()
      .single()

    if (error) throw error
    return data as ExternalIntegration
  },

  // Obtener jobs de procesamiento
  async getProcessingJobs(filters?: {
    status?: string
    job_type?: string
    limit?: number
  }) {
    let query = supabase
      .from('documentation_processing_jobs')
      .select('*')
      .order('created_at', { ascending: false })

    if (filters?.status) {
      query = query.eq('status', filters.status)
    }
    if (filters?.job_type) {
      query = query.eq('job_type', filters.job_type)
    }
    if (filters?.limit) {
      query = query.limit(filters.limit)
    }

    const { data, error } = await query
    if (error) throw error
    return data as ProcessingJob[]
  },

  // Crear job de procesamiento
  async createProcessingJob(job: Omit<ProcessingJob, 'id' | 'created_at'>) {
    const { data, error } = await supabase
      .from('documentation_processing_jobs')
      .insert([job])
      .select()
      .single()

    if (error) throw error
    return data as ProcessingJob
  }
}
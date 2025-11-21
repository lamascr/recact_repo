import { useQuery } from '@tanstack/react-query'
import { documentationAPI } from '../lib/supabase'

export interface DocumentationStats {
  totalDocuments: number
  languages: number
  generated: number
  validated: number
  processing: number
  avgQuality?: number
  pendingValidation: number
  needsReview: number
  recentActivity: number
}

export function useDocumentationStats() {
  return useQuery({
    queryKey: ['documentation-stats'],
    queryFn: async (): Promise<DocumentationStats> => {
      // Obtener estadísticas de traducciones
      const translations = await documentationAPI.getTranslations()
      const stats = await documentationAPI.getTranslationStats()

      // Calcular estadísticas
      const totalDocuments = translations.length
      const uniqueLanguages = [...new Set(translations.map(t => t.language))].length
      const validated = translations.filter(t => t.validation_status === 'validated').length
      const processing = translations.filter(t => t.validation_status === 'pending').length
      const needsReview = translations.filter(t => t.validation_status === 'needs_review').length
      
      const qualityScores = translations
        .filter(t => t.quality_score > 0)
        .map(t => t.quality_score)
      
      const avgQuality = qualityScores.length > 0 
        ? qualityScores.reduce((sum, score) => sum + score, 0) / qualityScores.length
        : undefined

      // Actividad reciente (últimos 7 días)
      const weekAgo = new Date()
      weekAgo.setDate(weekAgo.getDate() - 7)
      const recentActivity = translations.filter(t => 
        new Date(t.created_at) >= weekAgo
      ).length

      return {
        totalDocuments,
        languages: uniqueLanguages,
        generated: totalDocuments,
        validated,
        processing,
        avgQuality,
        pendingValidation: processing,
        needsReview,
        recentActivity
      }
    },
    refetchInterval: 30000, // Refrescar cada 30 segundos
    staleTime: 60000 // Datos válidos por 1 minuto
  })
}

export function useTranslations(filters?: {
  language?: string
  type?: string
  status?: string
  limit?: number
}) {
  return useQuery({
    queryKey: ['translations', filters],
    queryFn: () => documentationAPI.getTranslations(filters),
    refetchInterval: 30000,
    staleTime: 60000
  })
}

export function useTranslation(id: string) {
  return useQuery({
    queryKey: ['translation', id],
    queryFn: () => documentationAPI.getTranslation(id),
    enabled: !!id
  })
}

export function useQualityMetrics(documentId: string) {
  return useQuery({
    queryKey: ['quality-metrics', documentId],
    queryFn: () => documentationAPI.getQualityMetrics(documentId),
    enabled: !!documentId,
    refetchInterval: 60000 // Refrescar cada minuto
  })
}

export function useExportConfigs() {
  return useQuery({
    queryKey: ['export-configs'],
    queryFn: () => documentationAPI.getExportConfigs(),
    refetchInterval: 300000, // Refrescar cada 5 minutos
    staleTime: 300000
  })
}

export function useExternalIntegrations() {
  return useQuery({
    queryKey: ['external-integrations'],
    queryFn: () => documentationAPI.getExternalIntegrations(),
    refetchInterval: 60000,
    staleTime: 120000
  })
}

export function useProcessingJobs(filters?: {
  status?: string
  job_type?: string
  limit?: number
}) {
  return useQuery({
    queryKey: ['processing-jobs', filters],
    queryFn: () => documentationAPI.getProcessingJobs(filters),
    refetchInterval: 5000, // Refrescar cada 5 segundos para jobs activos
    staleTime: 10000
  })
}

export function useTranslationStats(language?: string) {
  return useQuery({
    queryKey: ['translation-stats', language],
    queryFn: () => documentationAPI.getTranslationStats(language),
    refetchInterval: 60000,
    staleTime: 120000
  })
}

// Hook para generar traducciones con loading state
export function useGenerateTranslations() {
  return {
    mutate: async (params: {
      sourceDoc: any
      targetLanguages: string[]
      docType: string
      format: string
    }) => {
      return documentationAPI.generateTranslations(params)
    }
  }
}

// Hook para validar calidad con loading state
export function useValidateQuality() {
  return {
    mutate: async (documentId: string) => {
      return documentationAPI.validateQuality(documentId)
    }
  }
}

// Hook para exportar documentación
export function useExportDocumentation() {
  return {
    mutate: async (params: {
      documentIds: string[]
      formats: string[]
      languages: string[]
      includeMetadata?: boolean
    }) => {
      return documentationAPI.exportDocumentation(params)
    }
  }
}
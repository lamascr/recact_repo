import React, { useState } from 'react'
import { 
  FileText, 
  Globe, 
  Clock, 
  ShieldCheck, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  RefreshCw,
  Search,
  Filter,
  Eye,
  Edit,
  Trash2,
  Download,
  Star,
  StarOff
} from 'lucide-react'
import { useTranslations, useTranslation, useGenerateTranslations, useValidateQuality } from '../hooks/useDocumentationStats'
import { DocumentationTranslation } from '../lib/supabase'
import toast from 'react-hot-toast'

interface DocumentationGridProps {
  selectedLanguages: string[]
  onRefresh: () => void
}

export function DocumentationGrid({ selectedLanguages, onRefresh }: DocumentationGridProps) {
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [selectedDocuments, setSelectedDocuments] = useState<string[]>([])
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid')

  const { data: translations, isLoading, refetch } = useTranslations({
    language: selectedLanguages.length === 1 ? selectedLanguages[0] : undefined,
    status: statusFilter === 'all' ? undefined : statusFilter,
    type: typeFilter === 'all' ? undefined : typeFilter,
    limit: 100
  })

  const generateTranslations = useGenerateTranslations()
  const validateQuality = useValidateQuality()

  // Filtrar documentos por término de búsqueda
  const filteredTranslations = translations?.filter(doc => 
    doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.language.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.type.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  const handleSelectDocument = (documentId: string) => {
    setSelectedDocuments(prev => 
      prev.includes(documentId) 
        ? prev.filter(id => id !== documentId)
        : [...prev, documentId]
    )
  }

  const handleSelectAll = () => {
    if (selectedDocuments.length === filteredTranslations.length) {
      setSelectedDocuments([])
    } else {
      setSelectedDocuments(filteredTranslations.map(doc => doc.id))
    }
  }

  const handleValidateQuality = async (documentId: string) => {
    try {
      toast.loading('Validando calidad del documento...')
      await validateQuality.mutateAsync(documentId)
      toast.dismiss()
      toast.success('Calidad validada exitosamente')
      refetch()
    } catch (error) {
      toast.dismiss()
      toast.error('Error validando calidad: ' + (error as Error).message)
    }
  }

  const getStatusIcon = (status: string, quality: number) => {
    switch (status) {
      case 'validated':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'needs_review':
        return <AlertTriangle className="h-5 w-5 text-yellow-500" />
      case 'rejected':
        return <XCircle className="h-5 w-5 text-red-500" />
      default:
        return <Clock className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
    
    switch (status) {
      case 'validated':
        return `${baseClasses} bg-green-100 text-green-800`
      case 'needs_review':
        return `${baseClasses} bg-yellow-100 text-yellow-800`
      case 'rejected':
        return `${baseClasses} bg-red-100 text-red-800`
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`
    }
  }

  const getQualityColor = (score: number) => {
    if (score >= 0.8) return 'text-green-600'
    if (score >= 0.6) return 'text-yellow-600'
    return 'text-red-600'
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
        <span className="ml-2 text-gray-500">Cargando documentación...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header con controles */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-medium text-gray-900">
            Documentación Multiidioma
          </h2>
          <p className="text-sm text-gray-500">
            {filteredTranslations.length} documentos encontrados
          </p>
        </div>

        <div className="flex items-center space-x-3">
          {/* Búsqueda */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar documentos..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64"
            />
          </div>

          {/* Filtros */}
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">Todos los estados</option>
            <option value="pending">Pendientes</option>
            <option value="validated">Validados</option>
            <option value="needs_review">Necesita revisión</option>
            <option value="rejected">Rechazados</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">Todos los tipos</option>
            <option value="documentation">Documentación</option>
            <option value="manual">Manual</option>
            <option value="api">API</option>
            <option value="guide">Guía</option>
          </select>

          {/* Botón de refrescar */}
          <button
            onClick={() => refetch()}
            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50"
          >
            <RefreshCw className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Acciones masivas */}
      {selectedDocuments.length > 0 && (
        <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center">
              <span className="text-sm font-medium text-blue-900">
                {selectedDocuments.length} documento(s) seleccionado(s)
              </span>
            </div>
            <div className="flex items-center space-x-2">
              <button
                onClick={() => setSelectedDocuments([])}
                className="text-sm text-blue-700 hover:text-blue-900"
              >
                Deseleccionar todo
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Grid/List de documentos */}
      {filteredTranslations.length === 0 ? (
        <div className="text-center py-12">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">
            No hay documentos
          </h3>
          <p className="mt-1 text-sm text-gray-500">
            Comienza generando traducciones automáticas.
          </p>
        </div>
      ) : (
        <div className={viewMode === 'grid' 
          ? "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
          : "space-y-4"
        }>
          {filteredTranslations.map((document) => (
            <DocumentCard
              key={document.id}
              document={document}
              isSelected={selectedDocuments.includes(document.id)}
              onSelect={() => handleSelectDocument(document.id)}
              onValidate={() => handleValidateQuality(document.id)}
              viewMode={viewMode}
            />
          ))}
        </div>
      )}
    </div>
  )
}

// Componente de tarjeta de documento
interface DocumentCardProps {
  document: DocumentationTranslation
  isSelected: boolean
  onSelect: () => void
  onValidate: () => void
  viewMode: 'grid' | 'list'
}

function DocumentCard({ document, isSelected, onSelect, onValidate, viewMode }: DocumentCardProps) {
  const [showDetails, setShowDetails] = useState(false)

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  if (viewMode === 'list') {
    return (
      <div className={`
        bg-white border rounded-lg p-4 hover:shadow-md transition-shadow
        ${isSelected ? 'ring-2 ring-blue-500 border-blue-200' : 'border-gray-200'}
      `}>
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-4 flex-1">
            <input
              type="checkbox"
              checked={isSelected}
              onChange={onSelect}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2">
                <h3 className="text-sm font-medium text-gray-900 truncate">
                  {document.title}
                </h3>
                <span className="inline-flex items-center px-2 py-0.5 rounded text-xs font-medium bg-blue-100 text-blue-800">
                  <Globe className="h-3 w-3 mr-1" />
                  {document.language.toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-gray-500 mt-1">
                {document.type} • {formatDate(document.updated_at)}
              </p>
            </div>

            <div className="flex items-center space-x-4">
              <div className="text-center">
                <div className={`text-sm font-medium ${getQualityColor(document.quality_score)}`}>
                  {(document.quality_score * 100).toFixed(0)}%
                </div>
                <div className="text-xs text-gray-500">Calidad</div>
              </div>
              
              <span className={getStatusBadge(document.validation_status)}>
                {document.validation_status}
              </span>

              <div className="flex items-center space-x-1">
                <button
                  onClick={() => setShowDetails(!showDetails)}
                  className="p-1 text-gray-400 hover:text-gray-600"
                  title="Ver detalles"
                >
                  <Eye className="h-4 w-4" />
                </button>
                <button
                  onClick={onValidate}
                  className="p-1 text-gray-400 hover:text-blue-600"
                  title="Validar calidad"
                >
                  <ShieldCheck className="h-4 w-4" />
                </button>
              </div>
            </div>
          </div>
        </div>

        {showDetails && (
          <div className="mt-4 pt-4 border-t border-gray-200">
            <div className="text-sm text-gray-600">
              <p><strong>Formato:</strong> {document.format}</p>
              <p><strong>Método:</strong> {document.translation_method}</p>
              {document.metadata && Object.keys(document.metadata).length > 0 && (
                <p><strong>Metadatos:</strong> {JSON.stringify(document.metadata)}</p>
              )}
            </div>
          </div>
        )}
      </div>
    )
  }

  // Vista de grid
  return (
    <div className={`
      bg-white border rounded-lg p-6 hover:shadow-lg transition-all duration-200 cursor-pointer
      ${isSelected ? 'ring-2 ring-blue-500 border-blue-200' : 'border-gray-200'}
    `}>
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center space-x-2">
          <input
            type="checkbox"
            checked={isSelected}
            onChange={onSelect}
            className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
          />
          <FileText className="h-5 w-5 text-gray-400" />
        </div>
        
        <div className="flex items-center space-x-1">
          {getStatusIcon(document.validation_status, document.quality_score)}
        </div>
      </div>

      <div className="mb-4">
        <h3 className="text-lg font-medium text-gray-900 mb-2 line-clamp-2">
          {document.title}
        </h3>
        
        <div className="flex items-center space-x-2 mb-2">
          <span className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            <Globe className="h-3 w-3 mr-1" />
            {document.language.toUpperCase()}
          </span>
          <span className={getStatusBadge(document.validation_status)}>
            {document.validation_status}
          </span>
        </div>

        <div className="text-sm text-gray-500 mb-3">
          <p><strong>Tipo:</strong> {document.type}</p>
          <p><strong>Formato:</strong> {document.format}</p>
          <p><strong>Actualizado:</strong> {formatDate(document.updated_at)}</p>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center justify-between mb-2">
          <span className="text-sm text-gray-600">Calidad</span>
          <span className={`text-sm font-medium ${getQualityColor(document.quality_score)}`}>
            {(document.quality_score * 100).toFixed(0)}%
          </span>
        </div>
        <div className="w-full bg-gray-200 rounded-full h-2">
          <div 
            className={`h-2 rounded-full ${
              document.quality_score >= 0.8 ? 'bg-green-500' :
              document.quality_score >= 0.6 ? 'bg-yellow-500' : 'bg-red-500'
            }`}
            style={{ width: `${document.quality_score * 100}%` }}
          />
        </div>
      </div>

      <div className="flex items-center justify-between">
        <div className="text-xs text-gray-500">
          Método: {document.translation_method}
        </div>
        
        <div className="flex items-center space-x-1">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="p-1 text-gray-400 hover:text-gray-600"
            title="Ver detalles"
          >
            <Eye className="h-4 w-4" />
          </button>
          <button
            onClick={onValidate}
            className="p-1 text-gray-400 hover:text-blue-600"
            title="Validar calidad"
          >
            <ShieldCheck className="h-4 w-4" />
          </button>
        </div>
      </div>

      {showDetails && (
        <div className="mt-4 pt-4 border-t border-gray-200">
          <div className="text-sm text-gray-600 space-y-1">
            {document.metadata && Object.keys(document.metadata).length > 0 && (
              <div>
                <strong>Metadatos:</strong>
                <pre className="text-xs bg-gray-100 p-2 rounded mt-1 overflow-x-auto">
                  {JSON.stringify(document.metadata, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

function getQualityColor(score: number): string {
  if (score >= 0.8) return 'text-green-600'
  if (score >= 0.6) return 'text-yellow-600'
  return 'text-red-600'
}

function getStatusBadge(status: string): string {
  const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
  
  switch (status) {
    case 'validated':
      return `${baseClasses} bg-green-100 text-green-800`
    case 'needs_review':
      return `${baseClasses} bg-yellow-100 text-yellow-800`
    case 'rejected':
      return `${baseClasses} bg-red-100 text-red-800`
    default:
      return `${baseClasses} bg-gray-100 text-gray-800`
  }
}
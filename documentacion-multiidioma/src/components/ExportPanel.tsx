import React, { useState } from 'react'
import { 
  Download, 
  FileText, 
  Settings, 
  Globe, 
  Package, 
  CheckCircle,
  AlertCircle,
  Clock,
  RefreshCw,
  File,
  Archive
} from 'lucide-react'
import { useTranslations, useExportDocumentation } from '../hooks/useDocumentationStats'
import toast from 'react-hot-toast'

interface ExportPanelProps {
  selectedLanguages: string[]
}

export function ExportPanel({ selectedLanguages }: ExportPanelProps) {
  const [exportConfig, setExportConfig] = useState({
    documents: [] as string[],
    formats: ['pdf', 'html'] as string[],
    languages: selectedLanguages,
    includeMetadata: true,
    customStructure: false,
    compression: 'zip',
    namingConvention: 'title_language_format'
  })

  const [exportType, setExportType] = useState<'single' | 'multiple' | 'bundle'>('multiple')

  const { data: translations } = useTranslations()
  const exportDocumentation = useExportDocumentation()

  const formats = [
    { id: 'pdf', name: 'PDF', icon: FileText, description: 'Documento PDF portable' },
    { id: 'html', name: 'HTML', icon: Globe, description: 'Página web HTML' },
    { id: 'markdown', name: 'Markdown', icon: File, description: 'Archivo Markdown' },
    { id: 'docx', name: 'Word', icon: FileText, description: 'Documento Word' },
    { id: 'json', name: 'JSON', icon: Archive, description: 'Datos estructurados JSON' }
  ]

  const handleExport = async () => {
    try {
      const documentsToExport = exportType === 'single' 
        ? exportConfig.documents.slice(0, 1)
        : exportConfig.documents

      if (documentsToExport.length === 0) {
        toast.error('Selecciona al menos un documento para exportar')
        return
      }

      toast.loading('Iniciando exportación...', { id: 'export' })

      const result = await exportDocumentation.mutateAsync({
        documentIds: documentsToExport,
        formats: exportConfig.formats,
        languages: exportConfig.languages,
        includeMetadata: exportConfig.includeMetadata
      })

      toast.dismiss('export')
      toast.success(`Exportación completada: ${result.successful} archivos generados`)
      
    } catch (error) {
      toast.dismiss('export')
      toast.error('Error en la exportación: ' + (error as Error).message)
    }
  }

  const toggleDocument = (docId: string) => {
    setExportConfig(prev => ({
      ...prev,
      documents: prev.documents.includes(docId)
        ? prev.documents.filter(id => id !== docId)
        : [...prev.documents, docId]
    }))
  }

  const toggleAllDocuments = () => {
    const allDocIds = translations?.map(t => t.id) || []
    setExportConfig(prev => ({
      ...prev,
      documents: prev.documents.length === allDocIds.length ? [] : allDocIds
    }))
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-lg font-medium text-gray-900">Exportación de Documentación</h2>
        <p className="text-sm text-gray-500">
          Exporta tu documentación en múltiples formatos e idiomas
        </p>
      </div>

      {/* Tipo de exportación */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-md font-medium text-gray-900 mb-4">Tipo de Exportación</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            { 
              id: 'single', 
              name: 'Documento Único', 
              description: 'Exportar un solo documento',
              icon: FileText
            },
            { 
              id: 'multiple', 
              name: 'Múltiples Documentos', 
              description: 'Seleccionar documentos específicos',
              icon: Package
            },
            { 
              id: 'bundle', 
              name: 'Bundle Completo', 
              description: 'Exportar toda la documentación',
              icon: Archive
            }
          ].map((type) => {
            const Icon = type.icon
            return (
              <button
                key={type.id}
                onClick={() => setExportType(type.id as any)}
                className={`
                  p-4 border rounded-lg text-left transition-all
                  ${exportType === type.id 
                    ? 'border-blue-500 bg-blue-50 ring-2 ring-blue-500' 
                    : 'border-gray-200 hover:border-gray-300'
                  }
                `}
              >
                <Icon className={`h-6 w-6 mb-2 ${
                  exportType === type.id ? 'text-blue-600' : 'text-gray-400'
                }`} />
                <h4 className="font-medium text-gray-900">{type.name}</h4>
                <p className="text-sm text-gray-500 mt-1">{type.description}</p>
              </button>
            )
          })}
        </div>
      </div>

      {/* Selección de documentos */}
      {exportType !== 'bundle' && (
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-md font-medium text-gray-900">
              Seleccionar Documentos ({exportConfig.documents.length})
            </h3>
            <button
              onClick={toggleAllDocuments}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              {exportConfig.documents.length === (translations?.length || 0) ? 'Deseleccionar todo' : 'Seleccionar todo'}
            </button>
          </div>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {translations?.slice(0, 10).map((doc) => (
              <div
                key={doc.id}
                className={`
                  p-3 border rounded-lg cursor-pointer transition-colors
                  ${exportConfig.documents.includes(doc.id)
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200 hover:border-gray-300'
                  }
                `}
                onClick={() => toggleDocument(doc.id)}
              >
                <div className="flex items-center">
                  <input
                    type="checkbox"
                    checked={exportConfig.documents.includes(doc.id)}
                    onChange={() => toggleDocument(doc.id)}
                    className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
                  />
                  <div className="ml-3 flex-1">
                    <p className="text-sm font-medium text-gray-900">{doc.title}</p>
                    <p className="text-xs text-gray-500">
                      {doc.language.toUpperCase()} • {doc.type} • {doc.format}
                    </p>
                  </div>
                  <div className="flex items-center space-x-1">
                    {doc.validation_status === 'validated' && (
                      <CheckCircle className="h-4 w-4 text-green-500" />
                    )}
                    {doc.validation_status === 'needs_review' && (
                      <AlertCircle className="h-4 w-4 text-yellow-500" />
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>

          {(translations?.length || 0) > 10 && (
            <div className="text-sm text-gray-500 mt-2">
              Mostrando 10 de {translations?.length || 0} documentos
            </div>
          )}
        </div>
      )}

      {/* Configuración de formatos e idiomas */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Formatos */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-md font-medium text-gray-900 mb-4">Formatos de Salida</h3>
          <div className="space-y-3">
            {formats.map((format) => {
              const Icon = format.icon
              const isSelected = exportConfig.formats.includes(format.id)
              
              return (
                <button
                  key={format.id}
                  onClick={() => {
                    setExportConfig(prev => ({
                      ...prev,
                      formats: isSelected
                        ? prev.formats.filter(f => f !== format.id)
                        : [...prev.formats, format.id]
                    }))
                  }}
                  className={`
                    w-full p-3 border rounded-lg text-left transition-all
                    ${isSelected
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                    }
                  `}
                >
                  <div className="flex items-center">
                    <Icon className={`h-5 w-5 mr-3 ${
                      isSelected ? 'text-blue-600' : 'text-gray-400'
                    }`} />
                    <div className="flex-1">
                      <p className="font-medium text-gray-900">{format.name}</p>
                      <p className="text-sm text-gray-500">{format.description}</p>
                    </div>
                    {isSelected && <CheckCircle className="h-4 w-4 text-blue-600" />}
                  </div>
                </button>
              )
            })}
          </div>
        </div>

        {/* Idiomas */}
        <div className="bg-white rounded-lg shadow p-6">
          <h3 className="text-md font-medium text-gray-900 mb-4">Idiomas</h3>
          <div className="space-y-3">
            {selectedLanguages.map((lang) => {
              const isSelected = exportConfig.languages.includes(lang)
              
              return (
                <button
                  key={lang}
                  onClick={() => {
                    setExportConfig(prev => ({
                      ...prev,
                      languages: isSelected
                        ? prev.languages.filter(l => l !== lang)
                        : [...prev.languages, lang]
                    }))
                  }}
                  className={`
                    w-full p-3 border rounded-lg text-left transition-all
                    ${isSelected
                      ? 'border-blue-500 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                    }
                  `}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-gray-900">{lang.toUpperCase()}</span>
                    {isSelected && <CheckCircle className="h-4 w-4 text-blue-600" />}
                  </div>
                </button>
              )
            })}
          </div>
        </div>
      </div>

      {/* Opciones avanzadas */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-md font-medium text-gray-900 mb-4">Opciones Avanzadas</h3>
        <div className="space-y-4">
          <div className="flex items-center">
            <input
              type="checkbox"
              id="include-metadata"
              checked={exportConfig.includeMetadata}
              onChange={(e) => setExportConfig(prev => ({
                ...prev,
                includeMetadata: e.target.checked
              }))}
              className="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded"
            />
            <label htmlFor="include-metadata" className="ml-2 text-sm text-gray-700">
              Incluir metadatos y información de calidad
            </label>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Compresión
              </label>
              <select
                value={exportConfig.compression}
                onChange={(e) => setExportConfig(prev => ({
                  ...prev,
                  compression: e.target.value
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="zip">ZIP</option>
                <option value="tar.gz">TAR.GZ</option>
                <option value="none">Sin compresión</option>
              </select>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Convención de nombres
              </label>
              <select
                value={exportConfig.namingConvention}
                onChange={(e) => setExportConfig(prev => ({
                  ...prev,
                  namingConvention: e.target.value
                }))}
                className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              >
                <option value="title_language_format">Título_Idioma_Formato</option>
                <option value="id_language_format">ID_Idioma_Formato</option>
                <option value="language_title">Idioma_Título</option>
              </select>
            </div>
          </div>
        </div>
      </div>

      {/* Resumen y botón de exportación */}
      <div className="bg-white rounded-lg shadow p-6">
        <h3 className="text-md font-medium text-gray-900 mb-4">Resumen de Exportación</h3>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="text-center">
            <div className="text-2xl font-semibold text-gray-900">
              {exportType === 'bundle' ? (translations?.length || 0) : exportConfig.documents.length}
            </div>
            <div className="text-sm text-gray-500">Documentos</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-semibold text-gray-900">{exportConfig.languages.length}</div>
            <div className="text-sm text-gray-500">Idiomas</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-semibold text-gray-900">{exportConfig.formats.length}</div>
            <div className="text-sm text-gray-500">Formatos</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-semibold text-gray-900">
              {exportType === 'bundle' 
                ? (translations?.length || 0) * exportConfig.languages.length * exportConfig.formats.length
                : exportConfig.documents.length * exportConfig.languages.length * exportConfig.formats.length
              }
            </div>
            <div className="text-sm text-gray-500">Archivos totales</div>
          </div>
        </div>

        <div className="flex justify-end">
          <button
            onClick={handleExport}
            disabled={exportConfig.documents.length === 0 && exportType !== 'bundle'}
            className={`
              inline-flex items-center px-6 py-3 border border-transparent text-base font-medium rounded-md text-white focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500
              ${exportConfig.documents.length === 0 && exportType !== 'bundle'
                ? 'bg-gray-400 cursor-not-allowed'
                : 'bg-blue-600 hover:bg-blue-700'
              }
            `}
          >
            <Download className="h-5 w-5 mr-2" />
            Exportar Documentación
          </button>
        </div>
      </div>
    </div>
  )
}
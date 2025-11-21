import React, { useState } from 'react'
import { 
  Activity, 
  Clock, 
  CheckCircle, 
  XCircle, 
  RefreshCw, 
  Play, 
  Pause,
  Trash2,
  Eye,
  AlertTriangle,
  Settings,
  Filter,
  Search
} from 'lucide-react'
import { useProcessingJobs } from '../hooks/useDocumentationStats'

export function ProcessingJobsPanel() {
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')
  const [searchTerm, setSearchTerm] = useState('')

  const { data: jobs, isLoading } = useProcessingJobs({
    status: statusFilter === 'all' ? undefined : statusFilter,
    job_type: typeFilter === 'all' ? undefined : typeFilter
  })

  const filteredJobs = jobs?.filter(job => 
    job.job_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
    job.current_item?.toLowerCase().includes(searchTerm.toLowerCase())
  ) || []

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'failed':
        return <XCircle className="h-5 w-5 text-red-500" />
      case 'running':
        return <RefreshCw className="h-5 w-5 text-blue-500 animate-spin" />
      default:
        return <Clock className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
    
    switch (status) {
      case 'completed':
        return `${baseClasses} bg-green-100 text-green-800`
      case 'failed':
        return `${baseClasses} bg-red-100 text-red-800`
      case 'running':
        return `${baseClasses} bg-blue-100 text-blue-800`
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`
    }
  }

  const getJobTypeLabel = (type: string) => {
    switch (type) {
      case 'translation':
        return 'Traducción'
      case 'validation':
        return 'Validación'
      case 'export':
        return 'Exportación'
      case 'sync':
        return 'Sincronización'
      default:
        return type
    }
  }

  const formatDuration = (startedAt?: string, completedAt?: string) => {
    if (!startedAt) return 'N/A'
    
    const start = new Date(startedAt)
    const end = completedAt ? new Date(completedAt) : new Date()
    const duration = end.getTime() - start.getTime()
    
    const minutes = Math.floor(duration / 60000)
    const seconds = Math.floor((duration % 60000) / 1000)
    
    if (minutes > 0) {
      return `${minutes}m ${seconds}s`
    }
    return `${seconds}s`
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
        <span className="ml-2 text-gray-500">Cargando jobs de procesamiento...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h2 className="text-lg font-medium text-gray-900">
            Jobs de Procesamiento
          </h2>
          <p className="text-sm text-gray-500">
            Monitoreo y gestión de tareas automáticas
          </p>
        </div>

        <div className="flex items-center space-x-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
            <input
              type="text"
              placeholder="Buscar jobs..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-10 pr-4 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500 w-64"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">Todos los estados</option>
            <option value="pending">Pendientes</option>
            <option value="running">En ejecución</option>
            <option value="completed">Completados</option>
            <option value="failed">Fallidos</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
          >
            <option value="all">Todos los tipos</option>
            <option value="translation">Traducción</option>
            <option value="validation">Validación</option>
            <option value="export">Exportación</option>
            <option value="sync">Sincronización</option>
          </select>
        </div>
      </div>

      {/* Estadísticas rápidas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-3 rounded-lg bg-gray-100">
              <Activity className="h-6 w-6 text-gray-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">Total Jobs</h3>
              <p className="text-2xl font-semibold text-gray-900">{jobs?.length || 0}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-3 rounded-lg bg-blue-100">
              <RefreshCw className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">En Ejecución</h3>
              <p className="text-2xl font-semibold text-gray-900">
                {jobs?.filter(j => j.status === 'running').length || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-3 rounded-lg bg-green-100">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">Completados</h3>
              <p className="text-2xl font-semibold text-gray-900">
                {jobs?.filter(j => j.status === 'completed').length || 0}
              </p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-3 rounded-lg bg-red-100">
              <XCircle className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">Fallidos</h3>
              <p className="text-2xl font-semibold text-gray-900">
                {jobs?.filter(j => j.status === 'failed').length || 0}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Lista de jobs */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">
            Jobs Activos ({filteredJobs.length})
          </h3>
        </div>

        {filteredJobs.length === 0 ? (
          <div className="text-center py-12">
            <Activity className="mx-auto h-12 w-12 text-gray-400" />
            <h3 className="mt-2 text-sm font-medium text-gray-900">
              No hay jobs de procesamiento
            </h3>
            <p className="mt-1 text-sm text-gray-500">
              Los jobs aparecerán aquí cuando se inicien tareas automáticas.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Estado
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tipo
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Progreso
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Elemento Actual
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Duración
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Creado
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {filteredJobs.map((job) => (
                  <JobRow key={job.id} job={job} />
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  )
}

// Componente JobRow
function JobRow({ job }: { job: any }) {
  const [showDetails, setShowDetails] = useState(false)

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-5 w-5 text-green-500" />
      case 'failed':
        return <XCircle className="h-5 w-5 text-red-500" />
      case 'running':
        return <RefreshCw className="h-5 w-5 text-blue-500 animate-spin" />
      default:
        return <Clock className="h-5 w-5 text-gray-400" />
    }
  }

  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
    
    switch (status) {
      case 'completed':
        return `${baseClasses} bg-green-100 text-green-800`
      case 'failed':
        return `${baseClasses} bg-red-100 text-red-800`
      case 'running':
        return `${baseClasses} bg-blue-100 text-blue-800`
      default:
        return `${baseClasses} bg-gray-100 text-gray-800`
    }
  }

  const getJobTypeLabel = (type: string) => {
    switch (type) {
      case 'translation':
        return 'Traducción'
      case 'validation':
        return 'Validación'
      case 'export':
        return 'Exportación'
      case 'sync':
        return 'Sincronización'
      default:
        return type
    }
  }

  const formatDuration = (startedAt?: string, completedAt?: string) => {
    if (!startedAt) return 'N/A'
    
    const start = new Date(startedAt)
    const end = completedAt ? new Date(completedAt) : new Date()
    const duration = end.getTime() - start.getTime()
    
    const minutes = Math.floor(duration / 60000)
    const seconds = Math.floor((duration % 60000) / 1000)
    
    if (minutes > 0) {
      return `${minutes}m ${seconds}s`
    }
    return `${seconds}s`
  }

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('es-ES', {
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    })
  }

  return (
    <>
      <tr className="hover:bg-gray-50">
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex items-center">
            {getStatusIcon(job.status)}
            <span className={`ml-2 ${getStatusBadge(job.status)}`}>
              {job.status}
            </span>
          </div>
        </td>
        
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="text-sm font-medium text-gray-900">
            {getJobTypeLabel(job.job_type)}
          </div>
          <div className="text-xs text-gray-500">
            ID: {job.id.substring(0, 8)}...
          </div>
        </td>
        
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="flex items-center">
            <div className="w-16 bg-gray-200 rounded-full h-2 mr-3">
              <div 
                className={`h-2 rounded-full ${
                  job.status === 'completed' ? 'bg-green-500' :
                  job.status === 'failed' ? 'bg-red-500' : 'bg-blue-500'
                }`}
                style={{ 
                  width: job.total_items > 0 
                    ? `${Math.min(100, (job.progress / job.total_items) * 100)}%` 
                    : '0%' 
                }}
              />
            </div>
            <span className="text-sm text-gray-600">
              {job.progress}/{job.total_items}
            </span>
          </div>
        </td>
        
        <td className="px-6 py-4">
          <div className="text-sm text-gray-900 max-w-xs truncate">
            {job.current_item || 'Iniciando...'}
          </div>
        </td>
        
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="text-sm text-gray-900">
            {formatDuration(job.started_at, job.completed_at)}
          </div>
        </td>
        
        <td className="px-6 py-4 whitespace-nowrap">
          <div className="text-sm text-gray-500">
            {formatDate(job.created_at)}
          </div>
        </td>
        
        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium">
          <div className="flex items-center space-x-2">
            <button
              onClick={() => setShowDetails(!showDetails)}
              className="text-blue-600 hover:text-blue-900"
              title="Ver detalles"
            >
              <Eye className="h-4 w-4" />
            </button>
            
            {job.status === 'running' && (
              <button
                className="text-yellow-600 hover:text-yellow-900"
                title="Pausar"
              >
                <Pause className="h-4 w-4" />
              </button>
            )}
            
            {job.status === 'pending' && (
              <button
                className="text-green-600 hover:text-green-900"
                title="Iniciar"
              >
                <Play className="h-4 w-4" />
              </button>
            )}
            
            {(job.status === 'completed' || job.status === 'failed') && (
              <button
                className="text-red-600 hover:text-red-900"
                title="Eliminar"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </td>
      </tr>

      {showDetails && (
        <tr>
          <td colSpan={7} className="px-6 py-4 bg-gray-50">
            <div className="text-sm">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <h4 className="font-medium text-gray-900 mb-2">Configuración</h4>
                  <pre className="text-xs bg-white p-3 rounded border overflow-x-auto">
                    {JSON.stringify(job.config, null, 2)}
                  </pre>
                </div>
                
                {job.error_message && (
                  <div>
                    <h4 className="font-medium text-gray-900 mb-2">Error</h4>
                    <div className="bg-red-50 border border-red-200 rounded p-3">
                      <p className="text-sm text-red-800">{job.error_message}</p>
                    </div>
                  </div>
                )}
                
                {job.result_data && (
                  <div className="col-span-2">
                    <h4 className="font-medium text-gray-900 mb-2">Resultado</h4>
                    <pre className="text-xs bg-white p-3 rounded border overflow-x-auto">
                      {JSON.stringify(job.result_data, null, 2)}
                    </pre>
                  </div>
                )}
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  )
}
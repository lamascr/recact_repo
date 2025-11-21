import React, { useState } from 'react'
import { 
  Settings, 
  Globe, 
  Database, 
  Link, 
  CheckCircle, 
  XCircle, 
  Clock, 
  RefreshCw,
  Plus,
  Edit,
  Trash2,
  Zap,
  Shield,
  Code,
  Workflow
} from 'lucide-react'
import { useExternalIntegrations } from '../hooks/useDocumentationStats'
import toast from 'react-hot-toast'

export function IntegrationPanel() {
  const [activeTab, setActiveTab] = useState<'overview' | 'configure' | 'manage'>('overview')
  const [showAddModal, setShowAddModal] = useState(false)
  
  const { data: integrations, isLoading } = useExternalIntegrations()

  const integrationTypes = [
    {
      id: 'translation_service',
      name: 'Servicio de Traducción',
      description: 'Conectar con APIs de Google Translate, DeepL, etc.',
      icon: Globe,
      examples: ['Google Translate', 'DeepL', 'Microsoft Translator'],
      category: 'external'
    },
    {
      id: 'terminology_service',
      name: 'Servicio de Terminología',
      description: 'Integrar con bases de datos de terminología técnica',
      icon: Database,
      examples: ['MultiTerm', 'TermBase', 'Glossary Manager'],
      category: 'external'
    },
    {
      id: 'review_service',
      name: 'Sistema de Revisión',
      description: 'Conectar con plataformas de revisión humana',
      icon: Shield,
      examples: ['XTM', 'MemoQ', 'Smartling'],
      category: 'external'
    },
    {
      id: 'cms_integration',
      name: 'CMS Integration',
      description: 'Sincronizar con sistemas de gestión de contenido',
      icon: Code,
      examples: ['WordPress', 'Drupal', 'Contentful'],
      category: 'internal'
    },
    {
      id: 'api_webhook',
      name: 'API/Webhooks',
      description: 'Configurar endpoints para automatización',
      icon: Link,
      examples: ['REST API', 'GraphQL', 'Webhooks'],
      category: 'internal'
    },
    {
      id: 'workflow_automation',
      name: 'Automatización de Flujo',
      description: 'Configurar automatizaciones y triggers',
      icon: Workflow,
      examples: ['Zapier', 'n8n', 'Make'],
      category: 'internal'
    }
  ]

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'syncing':
        return <RefreshCw className="h-4 w-4 text-blue-500 animate-spin" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-500" />
      default:
        return <CheckCircle className="h-4 w-4 text-green-500" />
    }
  }

  const getStatusBadge = (status: string) => {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
    
    switch (status) {
      case 'syncing':
        return `${baseClasses} bg-blue-100 text-blue-800`
      case 'error':
        return `${baseClasses} bg-red-100 text-red-800`
      default:
        return `${baseClasses} bg-green-100 text-green-800`
    }
  }

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <RefreshCw className="h-8 w-8 animate-spin text-gray-400" />
        <span className="ml-2 text-gray-500">Cargando integraciones...</span>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-medium text-gray-900">
            Integraciones Externas
          </h2>
          <p className="text-sm text-gray-500">
            Conecta con servicios externos para ampliar capacidades
          </p>
        </div>
        
        <button
          onClick={() => setShowAddModal(true)}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          <Plus className="h-4 w-4 mr-2" />
          Agregar Integración
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {[
            { id: 'overview', name: 'Resumen', icon: Settings },
            { id: 'configure', name: 'Configurar', icon: Globe },
            { id: 'manage', name: 'Gestionar', icon: Database }
          ].map((tab) => {
            const Icon = tab.icon
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`
                  py-2 px-1 border-b-2 font-medium text-sm flex items-center
                  ${activeTab === tab.id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }
                `}
              >
                <Icon className="h-4 w-4 mr-2" />
                {tab.name}
              </button>
            )
          })}
        </nav>
      </div>

      {/* Content */}
      {activeTab === 'overview' && (
        <OverviewTab integrations={integrations} />
      )}

      {activeTab === 'configure' && (
        <ConfigureTab integrationTypes={integrationTypes} />
      )}

      {activeTab === 'manage' && (
        <ManageTab integrations={integrations} />
      )}

      {/* Modal para agregar integración */}
      {showAddModal && (
        <AddIntegrationModal
          onClose={() => setShowAddModal(false)}
          integrationTypes={integrationTypes}
        />
      )}
    </div>
  )
}

// Componente OverviewTab
function OverviewTab({ integrations }: { integrations: any[] }) {
  const stats = {
    total: integrations?.length || 0,
    active: integrations?.filter(i => i.is_active).length || 0,
    syncing: integrations?.filter(i => i.sync_status === 'syncing').length || 0,
    errors: integrations?.filter(i => i.sync_status === 'error').length || 0
  }

  return (
    <div className="space-y-6">
      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-3 rounded-lg bg-blue-100">
              <Settings className="h-6 w-6 text-blue-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">Total Integraciones</h3>
              <p className="text-2xl font-semibold text-gray-900">{stats.total}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-3 rounded-lg bg-green-100">
              <CheckCircle className="h-6 w-6 text-green-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">Activas</h3>
              <p className="text-2xl font-semibold text-gray-900">{stats.active}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-3 rounded-lg bg-yellow-100">
              <RefreshCw className="h-6 w-6 text-yellow-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">Sincronizando</h3>
              <p className="text-2xl font-semibold text-gray-900">{stats.syncing}</p>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center">
            <div className="flex-shrink-0 p-3 rounded-lg bg-red-100">
              <XCircle className="h-6 w-6 text-red-600" />
            </div>
            <div className="ml-4">
              <h3 className="text-sm font-medium text-gray-500">Con Errores</h3>
              <p className="text-2xl font-semibold text-gray-900">{stats.errors}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Lista de integraciones */}
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Integraciones Configuradas</h3>
        </div>
        <div className="divide-y divide-gray-200">
          {integrations?.map((integration) => (
            <div key={integration.id} className="p-6">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <div className="flex-shrink-0">
                    <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center">
                      <Globe className="h-5 w-5 text-gray-600" />
                    </div>
                  </div>
                  <div className="flex-1">
                    <h4 className="text-sm font-medium text-gray-900">{integration.name}</h4>
                    <p className="text-sm text-gray-500">
                      {integration.type} • {integration.provider}
                    </p>
                  </div>
                </div>
                <div className="flex items-center space-x-3">
                  <span className={getStatusBadge(integration.sync_status)}>
                    {integration.sync_status}
                  </span>
                  <div className="flex items-center space-x-1">
                    <button className="text-gray-400 hover:text-gray-600">
                      <Edit className="h-4 w-4" />
                    </button>
                    <button className="text-gray-400 hover:text-red-600">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </div>
              
              {integration.last_sync && (
                <div className="mt-3 text-xs text-gray-500">
                  Última sincronización: {new Date(integration.last_sync).toLocaleString()}
                </div>
              )}
            </div>
          ))}
          
          {(!integrations || integrations.length === 0) && (
            <div className="p-12 text-center">
              <Settings className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">
                No hay integraciones configuradas
              </h3>
              <p className="mt-1 text-sm text-gray-500">
                Comienza agregando tu primera integración externa.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  )

  function getStatusBadge(status: string) {
    const baseClasses = "inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium"
    
    switch (status) {
      case 'syncing':
        return `${baseClasses} bg-blue-100 text-blue-800`
      case 'error':
        return `${baseClasses} bg-red-100 text-red-800`
      default:
        return `${baseClasses} bg-green-100 text-green-800`
    }
  }
}

// Componente ConfigureTab
function ConfigureTab({ integrationTypes }: { integrationTypes: any[] }) {
  const [selectedType, setSelectedType] = useState<string | null>(null)

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-medium text-gray-900 mb-4">
          Tipos de Integración Disponibles
        </h3>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {integrationTypes.map((type) => {
            const Icon = type.icon
            return (
              <div
                key={type.id}
                className="bg-white border border-gray-200 rounded-lg p-6 hover:shadow-md transition-shadow"
              >
                <div className="flex items-center mb-4">
                  <div className="flex-shrink-0 p-2 bg-gray-100 rounded-lg">
                    <Icon className="h-6 w-6 text-gray-600" />
                  </div>
                  <div className="ml-3">
                    <h4 className="text-sm font-medium text-gray-900">{type.name}</h4>
                    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${
                      type.category === 'external' 
                        ? 'bg-blue-100 text-blue-800' 
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {type.category === 'external' ? 'Externo' : 'Interno'}
                    </span>
                  </div>
                </div>
                <p className="text-sm text-gray-600 mb-4">{type.description}</p>
                <div className="space-y-2">
                  <p className="text-xs font-medium text-gray-500">Ejemplos:</p>
                  <div className="flex flex-wrap gap-1">
                    {type.examples.map((example: string, index: number) => (
                      <span
                        key={index}
                        className="inline-flex items-center px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-800"
                      >
                        {example}
                      </span>
                    ))}
                  </div>
                </div>
                <button
                  onClick={() => setSelectedType(type.id)}
                  className="mt-4 w-full px-4 py-2 text-sm font-medium text-blue-600 bg-blue-50 rounded-md hover:bg-blue-100"
                >
                  Configurar
                </button>
              </div>
            )
          })}
        </div>
      </div>
    </div>
  )
}

// Componente ManageTab
function ManageTab({ integrations }: { integrations: any[] }) {
  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow">
        <div className="px-6 py-4 border-b border-gray-200">
          <h3 className="text-lg font-medium text-gray-900">Gestión de Integraciones</h3>
        </div>
        <div className="p-6">
          <div className="space-y-4">
            {integrations?.map((integration) => (
              <div key={integration.id} className="border border-gray-200 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium text-gray-900">{integration.name}</h4>
                  <div className="flex items-center space-x-2">
                    <button className="px-3 py-1 text-xs font-medium text-blue-600 bg-blue-50 rounded hover:bg-blue-100">
                      Probar Conexión
                    </button>
                    <button className="px-3 py-1 text-xs font-medium text-green-600 bg-green-50 rounded hover:bg-green-100">
                      Sincronizar
                    </button>
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-gray-500">Estado:</span>
                    <span className="ml-2 font-medium">{integration.sync_status}</span>
                  </div>
                  <div>
                    <span className="text-gray-500">Errores:</span>
                    <span className="ml-2 font-medium">{integration.error_count}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

// Modal para agregar integración
function AddIntegrationModal({ onClose, integrationTypes }: { 
  onClose: () => void
  integrationTypes: any[]
}) {
  const [selectedType, setSelectedType] = useState('')
  const [config, setConfig] = useState({
    name: '',
    endpoint: '',
    apiKey: '',
    timeout: 30,
    retryAttempts: 3
  })

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault()
    // Aquí iría la lógica para crear la integración
    toast.success('Integración agregada exitosamente')
    onClose()
  }

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto">
      <div className="flex items-center justify-center min-h-screen pt-4 px-4 pb-20 text-center sm:block sm:p-0">
        <div className="fixed inset-0 transition-opacity" aria-hidden="true">
          <div className="absolute inset-0 bg-gray-500 opacity-75" onClick={onClose} />
        </div>

        <div className="inline-block align-bottom bg-white rounded-lg text-left overflow-hidden shadow-xl transform transition-all sm:my-8 sm:align-middle sm:max-w-lg sm:w-full">
          <form onSubmit={handleSubmit}>
            <div className="bg-white px-4 pt-5 pb-4 sm:p-6 sm:pb-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-medium text-gray-900">
                  Agregar Nueva Integración
                </h3>
                <button
                  type="button"
                  onClick={onClose}
                  className="text-gray-400 hover:text-gray-600"
                >
                  <XCircle className="h-6 w-6" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Tipo de Integración
                  </label>
                  <select
                    value={selectedType}
                    onChange={(e) => setSelectedType(e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  >
                    <option value="">Seleccionar tipo...</option>
                    {integrationTypes.map((type) => (
                      <option key={type.id} value={type.id}>
                        {type.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Nombre de la Integración
                  </label>
                  <input
                    type="text"
                    value={config.name}
                    onChange={(e) => setConfig(prev => ({ ...prev, name: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    required
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Endpoint URL
                  </label>
                  <input
                    type="url"
                    value={config.endpoint}
                    onChange={(e) => setConfig(prev => ({ ...prev, endpoint: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    placeholder="https://api.example.com"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    API Key
                  </label>
                  <input
                    type="password"
                    value={config.apiKey}
                    onChange={(e) => setConfig(prev => ({ ...prev, apiKey: e.target.value }))}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Timeout (segundos)
                    </label>
                    <input
                      type="number"
                      value={config.timeout}
                      onChange={(e) => setConfig(prev => ({ ...prev, timeout: parseInt(e.target.value) }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Reintentos
                    </label>
                    <input
                      type="number"
                      value={config.retryAttempts}
                      onChange={(e) => setConfig(prev => ({ ...prev, retryAttempts: parseInt(e.target.value) }))}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            <div className="bg-gray-50 px-4 py-3 sm:px-6 sm:flex sm:flex-row-reverse">
              <button
                type="submit"
                className="w-full inline-flex justify-center rounded-md border border-transparent shadow-sm px-4 py-2 bg-blue-600 text-base font-medium text-white hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:ml-3 sm:w-auto sm:text-sm"
              >
                Agregar Integración
              </button>
              <button
                type="button"
                onClick={onClose}
                className="mt-3 w-full inline-flex justify-center rounded-md border border-gray-300 shadow-sm px-4 py-2 bg-white text-base font-medium text-gray-700 hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 sm:mt-0 sm:ml-3 sm:w-auto sm:text-sm"
              >
                Cancelar
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
import { CheckCircle, XCircle, AlertCircle, RefreshCw, GitBranch } from 'lucide-react'

// Datos simulados de integraciones MES
const mockIntegrations = [
  {
    id: 'sap-001',
    name: 'SAP MES',
    type: 'SAP',
    status: 'connected',
    lastSync: '2025-01-15T10:45:00Z',
    responseTime: 120
  },
  {
    id: 'siemens-001',
    name: 'Siemens Opcenter',
    type: 'Siemens',
    status: 'connected',
    lastSync: '2025-01-15T10:44:00Z',
    responseTime: 85
  },
  {
    id: 'rockwell-001',
    name: 'Rockwell FactoryTalk',
    type: 'Rockwell',
    status: 'error',
    lastSync: '2025-01-14T16:30:00Z',
    responseTime: null
  },
  {
    id: 'opcua-001',
    name: 'OPC-UA Server',
    type: 'Generic',
    status: 'disconnected',
    lastSync: '2025-01-10T08:00:00Z',
    responseTime: null
  }
]

export function SystemHealthMonitor() {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'error':
        return <XCircle className="h-4 w-4 text-red-600" />
      case 'disconnected':
        return <AlertCircle className="h-4 w-4 text-gray-400" />
      case 'syncing':
        return <RefreshCw className="h-4 w-4 text-blue-600 animate-spin" />
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'connected':
        return 'Conectado'
      case 'error':
        return 'Error'
      case 'disconnected':
        return 'Desconectado'
      case 'syncing':
        return 'Sincronizando'
      default:
        return 'Desconocido'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected':
        return 'text-green-600 bg-green-50 border-green-200'
      case 'error':
        return 'text-red-600 bg-red-50 border-red-200'
      case 'disconnected':
        return 'text-gray-600 bg-gray-50 border-gray-200'
      case 'syncing':
        return 'text-blue-600 bg-blue-50 border-blue-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const getTypeColor = (type: string) => {
    switch (type) {
      case 'SAP':
        return 'bg-blue-100 text-blue-800'
      case 'Siemens':
        return 'bg-green-100 text-green-800'
      case 'Rockwell':
        return 'bg-red-100 text-red-800'
      default:
        return 'bg-gray-100 text-gray-800'
    }
  }

  const formatResponseTime = (responseTime: number | null) => {
    if (responseTime === null) return 'N/A'
    return `${responseTime}ms`
  }

  const formatLastSync = (timestamp: string) => {
    const date = new Date(timestamp)
    const now = new Date()
    const diffInMinutes = Math.floor((now.getTime() - date.getTime()) / (1000 * 60))
    
    if (diffInMinutes < 1) return 'Ahora'
    if (diffInMinutes < 60) return `hace ${diffInMinutes} min`
    if (diffInMinutes < 1440) return `hace ${Math.floor(diffInMinutes / 60)}h`
    return date.toLocaleDateString('es-ES')
  }

  return (
    <div className="space-y-4">
      {/* Resumen del estado */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
        <div className="text-center p-3 bg-green-50 rounded-lg border border-green-200">
          <div className="text-2xl font-bold text-green-600">
            {mockIntegrations.filter(i => i.status === 'connected').length}
          </div>
          <div className="text-sm text-green-700">Conectadas</div>
        </div>
        
        <div className="text-center p-3 bg-red-50 rounded-lg border border-red-200">
          <div className="text-2xl font-bold text-red-600">
            {mockIntegrations.filter(i => i.status === 'error').length}
          </div>
          <div className="text-sm text-red-700">Con Error</div>
        </div>
        
        <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-200">
          <div className="text-2xl font-bold text-gray-600">
            {mockIntegrations.filter(i => i.status === 'disconnected').length}
          </div>
          <div className="text-sm text-gray-700">Desconectadas</div>
        </div>
        
        <div className="text-center p-3 bg-blue-50 rounded-lg border border-blue-200">
          <div className="text-2xl font-bold text-blue-600">
            {Math.round(
              mockIntegrations
                .filter(i => i.responseTime !== null)
                .reduce((acc, i) => acc + (i.responseTime || 0), 0) / 
              mockIntegrations.filter(i => i.responseTime !== null).length || 0
            )}ms
          </div>
          <div className="text-sm text-blue-700">Tiempo Respuesta</div>
        </div>
      </div>

      {/* Lista de integraciones */}
      <div className="space-y-3">
        {mockIntegrations.map((integration) => (
          <div 
            key={integration.id} 
            className={`border rounded-lg p-4 ${getStatusColor(integration.status)}`}
          >
            <div className="flex items-start justify-between">
              <div className="flex items-center space-x-3">
                <GitBranch className="h-5 w-5 text-gray-600" />
                
                <div>
                  <div className="flex items-center space-x-2 mb-1">
                    <span className="font-medium text-sm">{integration.name}</span>
                    <span className={`px-2 py-0.5 rounded text-xs font-medium ${getTypeColor(integration.type)}`}>
                      {integration.type}
                    </span>
                  </div>
                  
                  <div className="flex items-center space-x-2 text-xs text-gray-600">
                    <span>Última sync: {formatLastSync(integration.lastSync)}</span>
                    <span>•</span>
                    <span>Respuesta: {formatResponseTime(integration.responseTime)}</span>
                  </div>
                </div>
              </div>
              
              <div className="flex items-center space-x-2">
                {getStatusIcon(integration.status)}
                <span className="text-sm font-medium">
                  {getStatusText(integration.status)}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
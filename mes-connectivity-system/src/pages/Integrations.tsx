import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  GitBranch, 
  CheckCircle, 
  XCircle, 
  AlertCircle, 
  RefreshCw,
  Plus,
  Settings,
  Activity,
  Clock
} from 'lucide-react'
import { MESIntegration } from '@/types'
import { formatDate, getStatusColor } from '@/lib/utils'

// Datos simulados de integraciones MES
const mockIntegrations: MESIntegration[] = [
  {
    id: 'int-001',
    name: 'SAP MES Production',
    type: 'SAP',
    status: 'connected',
    endpoint: 'https://sap-mysap.company.com/mes/api',
    auth_type: 'oauth',
    last_sync: '2025-01-15T10:45:00Z',
    sync_frequency: 5,
    is_active: true,
    configuration: {
      client_id: 'mes_sap_client',
      scope: 'production.readwrite',
      token_url: 'https://sap-auth.company.com/oauth/token'
    },
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-15T10:45:00Z'
  },
  {
    id: 'int-002',
    name: 'Siemens Opcenter',
    type: 'Siemens',
    status: 'connected',
    endpoint: 'https://opcenter.company.com/api/v2',
    auth_type: 'api_key',
    last_sync: '2025-01-15T10:44:00Z',
    sync_frequency: 3,
    is_active: true,
    configuration: {
      api_key: 'siemens_opc_****',
      namespace: 'urn:siemens:mes'
    },
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-15T10:44:00Z'
  },
  {
    id: 'int-003',
    name: 'Rockwell FactoryTalk',
    type: 'Rockwell',
    status: 'error',
    endpoint: 'ftalk://factory.company.com/mes',
    auth_type: 'certificate',
    last_sync: '2025-01-14T16:30:00Z',
    sync_frequency: 10,
    is_active: false,
    configuration: {
      certificate_path: '/certs/rockwell.crt',
      private_key_path: '/certs/rockwell.key'
    },
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-14T16:30:00Z'
  },
  {
    id: 'int-004',
    name: 'Generic OPC-UA Server',
    type: 'Generic',
    status: 'disconnected',
    endpoint: 'opc.tcp://192.168.1.100:4840',
    auth_type: 'basic',
    sync_frequency: 30,
    is_active: true,
    configuration: {
      username: 'mes_operator',
      password: '****'
    },
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-10T08:00:00Z'
  }
]

export function Integrations() {
  const [integrations, setIntegrations] = useState<MESIntegration[]>(mockIntegrations)

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'connected':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'disconnected':
        return <XCircle className="h-4 w-4 text-gray-400" />
      case 'error':
        return <AlertCircle className="h-4 w-4 text-red-600" />
      case 'syncing':
        return <RefreshCw className="h-4 w-4 text-blue-600 animate-spin" />
      default:
        return <Activity className="h-4 w-4 text-gray-400" />
    }
  }

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'SAP':
        return <div className="w-6 h-6 bg-blue-600 rounded text-white text-xs flex items-center justify-center font-bold">SAP</div>
      case 'Siemens':
        return <div className="w-6 h-6 bg-green-600 rounded text-white text-xs flex items-center justify-center font-bold">S</div>
      case 'Rockwell':
        return <div className="w-6 h-6 bg-red-600 rounded text-white text-xs flex items-center justify-center font-bold">R</div>
      default:
        return <div className="w-6 h-6 bg-gray-600 rounded text-white text-xs flex items-center justify-center font-bold">G</div>
    }
  }

  const toggleIntegration = (id: string) => {
    setIntegrations(integrations.map(int => 
      int.id === id ? { ...int, is_active: !int.is_active } : int
    ))
  }

  const testConnection = async (id: string) => {
    // Simular prueba de conexión
    setIntegrations(integrations.map(int => 
      int.id === id ? { ...int, status: 'syncing' } : int
    ))
    
    setTimeout(() => {
      setIntegrations(integrations.map(int => 
        int.id === id ? { 
          ...int, 
          status: Math.random() > 0.3 ? 'connected' : 'error',
          last_sync: new Date().toISOString()
        } : int
      ))
    }, 3000)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Integraciones MES</h1>
          <p className="text-gray-600 mt-1">
            Gestión de conectividad con sistemas MES externos
          </p>
        </div>
        
        <Button className="bg-primary hover:bg-primary/90">
          <Plus className="h-4 w-4 mr-2" />
          Nueva Integración
        </Button>
      </div>

      {/* Estado general */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Integraciones</CardTitle>
            <GitBranch className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{integrations.length}</div>
            <p className="text-xs text-muted-foreground">
              sistemas configurados
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Conectadas</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {integrations.filter(i => i.status === 'connected').length}
            </div>
            <p className="text-xs text-muted-foreground">
              funcionando correctamente
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Con Errores</CardTitle>
            <AlertCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {integrations.filter(i => i.status === 'error').length}
            </div>
            <p className="text-xs text-muted-foreground">
              requieren atención
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Inactivas</CardTitle>
            <XCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-gray-600">
              {integrations.filter(i => !i.is_active).length}
            </div>
            <p className="text-xs text-muted-foreground">
              temporalmente deshabilitadas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Lista de integraciones */}
      <div className="space-y-4">
        {integrations.map((integration) => (
          <Card key={integration.id} className="hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    {getTypeIcon(integration.type)}
                    
                    <div>
                      <h3 className="text-lg font-semibold text-gray-900">{integration.name}</h3>
                      <p className="text-sm text-gray-600">{integration.type} MES Integration</p>
                    </div>
                    
                    <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(integration.status)}`}>
                      {getStatusIcon(integration.status)}
                      <span className="ml-2 capitalize">
                        {integration.status === 'connected' ? 'Conectado' :
                         integration.status === 'disconnected' ? 'Desconectado' :
                         integration.status === 'syncing' ? 'Sincronizando' :
                         integration.status === 'error' ? 'Error' : 'Desconocido'}
                      </span>
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                    <div>
                      <div className="text-sm font-medium text-gray-900 mb-1">Endpoint</div>
                      <div className="text-sm text-gray-600 font-mono bg-gray-50 p-2 rounded">
                        {integration.endpoint}
                      </div>
                    </div>

                    <div>
                      <div className="text-sm font-medium text-gray-900 mb-1">Autenticación</div>
                      <div className="text-sm text-gray-600 capitalize">
                        {integration.auth_type.toUpperCase()}
                      </div>
                      <div className="text-xs text-gray-500">
                        Cada {integration.sync_frequency} min
                      </div>
                    </div>

                    <div>
                      <div className="text-sm font-medium text-gray-900 mb-1">Última Sincronización</div>
                      {integration.last_sync ? (
                        <div>
                          <div className="text-sm text-gray-600">
                            {formatDate(integration.last_sync)}
                          </div>
                        </div>
                      ) : (
                        <div className="text-sm text-gray-500">
                          Nunca
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Configuración adicional */}
                  <div className="bg-gray-50 rounded-lg p-3">
                    <div className="text-sm font-medium text-gray-900 mb-2">Configuración</div>
                    <div className="text-xs text-gray-600 space-y-1">
                      {Object.entries(integration.configuration).map(([key, value]) => (
                        <div key={key} className="flex">
                          <span className="font-medium">{key}:</span>
                          <span className="ml-2">
                            {typeof value === 'string' && value.includes('***') 
                              ? value 
                              : typeof value === 'string' && value.includes('****')
                              ? '********'
                              : String(value)}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Acciones */}
                <div className="flex flex-col space-y-2 ml-4">
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => testConnection(integration.id)}
                    disabled={integration.status === 'syncing'}
                  >
                    {integration.status === 'syncing' ? (
                      <>
                        <RefreshCw className="h-3 w-3 mr-1 animate-spin" />
                        Probando...
                      </>
                    ) : (
                      <>
                        <Activity className="h-3 w-3 mr-1" />
                        Probar
                      </>
                    )}
                  </Button>

                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => toggleIntegration(integration.id)}
                  >
                    {integration.is_active ? (
                      <>
                        <XCircle className="h-3 w-3 mr-1" />
                        Desactivar
                      </>
                    ) : (
                      <>
                        <CheckCircle className="h-3 w-3 mr-1" />
                        Activar
                      </>
                    )}
                  </Button>

                  <Button variant="outline" size="sm">
                    <Settings className="h-3 w-3 mr-1" />
                    Configurar
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Información adicional */}
      <Card>
        <CardHeader>
          <CardTitle>Información del Sistema</CardTitle>
          <CardDescription>Detalles sobre las integraciones MES</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Sistemas Soportados</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• SAP MES (Manufacturing Execution)</li>
                <li>• Siemens Opcenter</li>
                <li>• Rockwell FactoryTalk</li>
                <li>• Sistemas OPC-UA genéricos</li>
                <li>• Protocolos Modbus TCP</li>
                <li>• APIs REST personalizadas</li>
              </ul>
            </div>
            
            <div>
              <h4 className="font-medium text-gray-900 mb-2">Funcionalidades</h4>
              <ul className="text-sm text-gray-600 space-y-1">
                <li>• Sincronización bidireccional de datos</li>
                <li>• Monitoreo en tiempo real</li>
                <li>• Detección automática de errores</li>
                <li>• Reconexión automática</li>
                <li>• Logs detallados de sincronización</li>
                <li>• Alertas por fallos de conectividad</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
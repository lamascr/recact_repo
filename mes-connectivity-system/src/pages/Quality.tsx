import { useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  CheckSquare, 
  AlertTriangle,
  Plus,
  Search,
  Filter,
  User,
  Clock,
  TrendingUp,
  TrendingDown
} from 'lucide-react'
import { QualityCheck } from '@/types'

// Datos simulados de controles de calidad
const mockQualityChecks: QualityCheck[] = [
  {
    id: 'qc-001',
    work_order_id: 'wo-001',
    check_type: 'in_process',
    inspector_id: 'user-001',
    result: 'pass',
    measured_values: {
      'diametro': 20.05,
      'longitud': 100.2,
      'peso': 250.8
    },
    specification_limits: {
      'diametro': { min: 19.95, max: 20.05 },
      'longitud': { min: 99.8, max: 100.2 },
      'peso': { min: 249.0, max: 251.0 }
    },
    defects_found: 0,
    sample_size: 5,
    timestamp: '2025-01-15T10:30:00Z',
    notes: 'Control dimensional correcto',
    created_at: '2025-01-15T10:30:00Z'
  },
  {
    id: 'qc-002',
    work_order_id: 'wo-002',
    check_type: 'final',
    inspector_id: 'user-002',
    result: 'conditional',
    measured_values: {
      'rugosidad': 3.2,
      'dureza': 58.5
    },
    specification_limits: {
      'rugosidad': { min: 0, max: 3.0 },
      'dureza': { min: 55.0, max: 65.0 }
    },
    defects_found: 2,
    sample_size: 10,
    timestamp: '2025-01-14T15:45:00Z',
    notes: 'Rugosidad ligeramente elevada, pero dentro de tolerancia condicional',
    created_at: '2025-01-14T15:45:00Z'
  },
  {
    id: 'qc-003',
    work_order_id: 'wo-003',
    check_type: 'incoming',
    inspector_id: 'user-001',
    result: 'fail',
    measured_values: {
      'espesor': 9.7,
      'ancho': 199.2
    },
    specification_limits: {
      'espesor': { min: 10.0, max: 10.2 },
      'ancho': { min: 199.5, max: 200.5 }
    },
    defects_found: 3,
    sample_size: 5,
    timestamp: '2025-01-13T11:20:00Z',
    notes: 'Material no conforme - rechazar lote',
    created_at: '2025-01-13T11:20:00Z'
  }
]

export function Quality() {
  const [qualityChecks, setQualityChecks] = useState<QualityCheck[]>(mockQualityChecks)
  const [searchTerm, setSearchTerm] = useState('')
  const [resultFilter, setResultFilter] = useState<string>('all')
  const [typeFilter, setTypeFilter] = useState<string>('all')

  const filteredChecks = qualityChecks.filter(check => {
    const matchesSearch = check.work_order_id.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesResult = resultFilter === 'all' || check.result === resultFilter
    const matchesType = typeFilter === 'all' || check.check_type === typeFilter
    return matchesSearch && matchesResult && matchesType
  })

  const getResultColor = (result: string) => {
    switch (result) {
      case 'pass': return 'text-green-600 bg-green-100'
      case 'fail': return 'text-red-600 bg-red-100'
      case 'conditional': return 'text-yellow-600 bg-yellow-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getResultIcon = (result: string) => {
    switch (result) {
      case 'pass': return <CheckSquare className="h-4 w-4" />
      case 'fail': return <AlertTriangle className="h-4 w-4" />
      case 'conditional': return <AlertTriangle className="h-4 w-4" />
      default: return <CheckSquare className="h-4 w-4" />
    }
  }

  const getCheckTypeName = (type: string) => {
    switch (type) {
      case 'incoming': return 'Recepción'
      case 'in_process': return 'En Proceso'
      case 'final': return 'Final'
      case 'first_article': return 'Primera Pieza'
      default: return type
    }
  }

  const calculateDefectRate = (check: QualityCheck) => {
    return check.sample_size > 0 ? (check.defects_found / check.sample_size) * 100 : 0
  }

  const getQualityMetrics = () => {
    const totalChecks = qualityChecks.length
    const passedChecks = qualityChecks.filter(c => c.result === 'pass').length
    const failedChecks = qualityChecks.filter(c => c.result === 'fail').length
    const conditionalChecks = qualityChecks.filter(c => c.result === 'conditional').length
    
    return {
      total: totalChecks,
      passed: passedChecks,
      failed: failedChecks,
      conditional: conditionalChecks,
      passRate: totalChecks > 0 ? (passedChecks / totalChecks) * 100 : 0,
      failRate: totalChecks > 0 ? (failedChecks / totalChecks) * 100 : 0
    }
  }

  const metrics = getQualityMetrics()

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Control de Calidad</h1>
          <p className="text-gray-600 mt-1">
            Gestión y monitoreo de controles de calidad
          </p>
        </div>
        
        <Button className="bg-primary hover:bg-primary/90">
          <Plus className="h-4 w-4 mr-2" />
          Nuevo Control
        </Button>
      </div>

      {/* Métricas de calidad */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6">
        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Controles</CardTitle>
            <CheckSquare className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.total}</div>
            <p className="text-xs text-muted-foreground">
              controles realizados
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tasa de Aprobación</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              {metrics.passRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              {metrics.passed} aprobados
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Fallas</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">
              {metrics.failRate.toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              {metrics.failed} rechazados
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Condicionales</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{metrics.conditional}</div>
            <p className="text-xs text-muted-foreground">
              requieren revisión
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tasa Defectos</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-orange-600">
              {(qualityChecks.reduce((acc, c) => acc + calculateDefectRate(c), 0) / qualityChecks.length || 0).toFixed(1)}%
            </div>
            <p className="text-xs text-muted-foreground">
              promedio general
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar por orden de trabajo..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="all">Todos los tipos</option>
                <option value="incoming">Recepción</option>
                <option value="in_process">En Proceso</option>
                <option value="final">Final</option>
                <option value="first_article">Primera Pieza</option>
              </select>
              
              <select
                value={resultFilter}
                onChange={(e) => setResultFilter(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="all">Todos los resultados</option>
                <option value="pass">Aprobado</option>
                <option value="conditional">Condicional</option>
                <option value="fail">Rechazado</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de controles de calidad */}
      <div className="space-y-4">
        {filteredChecks.map((check) => (
          <Card key={check.id} className="hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="flex items-center space-x-2">
                      <CheckSquare className="h-5 w-5 text-primary" />
                      <span className="font-semibold text-lg">Control {check.id}</span>
                    </div>
                    
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getResultColor(check.result)}`}>
                      {getResultIcon(check.result)}
                      <span className="ml-1">
                        {check.result === 'pass' ? 'Aprobado' :
                         check.result === 'fail' ? 'Rechazado' : 'Condicional'}
                      </span>
                    </span>
                    
                    <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
                      {getCheckTypeName(check.check_type)}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                    {/* Información básica */}
                    <div>
                      <div className="text-sm font-medium text-gray-900 mb-1">Orden de Trabajo</div>
                      <div className="text-sm text-gray-600">{check.work_order_id}</div>
                      <div className="flex items-center text-xs text-gray-500 mt-1">
                        <User className="h-3 w-3 mr-1" />
                        Inspector: {check.inspector_id}
                      </div>
                      <div className="flex items-center text-xs text-gray-500 mt-1">
                        <Clock className="h-3 w-3 mr-1" />
                        {new Date(check.timestamp).toLocaleDateString('es-ES')}
                      </div>
                    </div>

                    {/* Mediciones */}
                    <div>
                      <div className="text-sm font-medium text-gray-900 mb-2">Mediciones</div>
                      <div className="space-y-1 text-xs">
                        {Object.entries(check.measured_values).map(([param, value]) => (
                          <div key={param} className="flex justify-between">
                            <span className="text-gray-600 capitalize">{param}:</span>
                            <span className="font-medium">{value}</span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Especificaciones */}
                    <div>
                      <div className="text-sm font-medium text-gray-900 mb-2">Especificaciones</div>
                      <div className="space-y-1 text-xs">
                        {Object.entries(check.specification_limits).map(([param, limits]) => (
                          <div key={param} className="flex justify-between">
                            <span className="text-gray-600 capitalize">{param}:</span>
                            <span className="font-medium">
                              {limits.min} - {limits.max}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Estadísticas */}
                    <div>
                      <div className="text-sm font-medium text-gray-900 mb-2">Estadísticas</div>
                      <div className="space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Muestra:</span>
                          <span className="font-medium">{check.sample_size}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Defectos:</span>
                          <span className={`font-medium ${check.defects_found > 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {check.defects_found}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Tasa defectos:</span>
                          <span className={`font-medium ${calculateDefectRate(check) > 0 ? 'text-red-600' : 'text-green-600'}`}>
                            {calculateDefectRate(check).toFixed(1)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Notas */}
                  {check.notes && (
                    <div className="mt-4 p-3 bg-blue-50 rounded-lg">
                      <div className="text-sm font-medium text-blue-800">Observaciones:</div>
                      <div className="text-sm text-blue-700">{check.notes}</div>
                    </div>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Mensaje si no hay controles */}
      {filteredChecks.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <CheckSquare className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No se encontraron controles de calidad
            </h3>
            <p className="text-gray-600">
              {searchTerm || resultFilter !== 'all' || typeFilter !== 'all'
                ? 'Intenta ajustar los filtros de búsqueda'
                : 'Aún no hay controles de calidad registrados'
              }
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
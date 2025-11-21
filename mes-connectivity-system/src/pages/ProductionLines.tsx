import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Factory, 
  Play, 
  Pause, 
  Settings, 
  Plus,
  Search,
  Filter,
  MoreVertical,
  Activity,
  AlertCircle
} from 'lucide-react'
import { ProductionLine } from '@/types'
import { formatDate, getStatusColor } from '@/lib/utils'

// Datos simulados de líneas de producción
const mockProductionLines: ProductionLine[] = [
  {
    id: '1',
    name: 'Línea A - Ensamblaje',
    description: 'Línea principal de ensamblaje de componentes',
    location: 'Planta Norte - Sector 1',
    status: 'running',
    oee_percentage: 82.5,
    throughput_rate: 95.2,
    quality_rate: 98.1,
    availability: 89.7,
    current_order: {
      id: 'wo-001',
      order_number: 'WO-2025-001',
      product_name: 'Componente X-100',
      quantity_planned: 1000,
      quantity_completed: 650,
      status: 'in_progress'
    } as any,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-15T10:30:00Z'
  },
  {
    id: '2',
    name: 'Línea B - Soldadura',
    description: 'Línea de soldadura automatizada',
    location: 'Planta Sur - Sector 2',
    status: 'maintenance',
    oee_percentage: 0,
    throughput_rate: 0,
    quality_rate: 0,
    availability: 0,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-15T08:00:00Z'
  },
  {
    id: '3',
    name: 'Línea C - Control Calidad',
    description: 'Estación de control de calidad automatizada',
    location: 'Planta Centro - QC',
    status: 'running',
    oee_percentage: 91.3,
    throughput_rate: 88.7,
    quality_rate: 99.2,
    availability: 94.1,
    current_order: {
      id: 'wo-002',
      order_number: 'WO-2025-002',
      product_name: 'Lote QA-2025-01',
      quantity_planned: 500,
      quantity_completed: 320,
      status: 'in_progress'
    } as any,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-15T10:45:00Z'
  },
  {
    id: '4',
    name: 'Línea D - Empaque',
    description: 'Línea de empaque y etiquetado',
    location: 'Planta Este - Empaque',
    status: 'stopped',
    oee_percentage: 0,
    throughput_rate: 0,
    quality_rate: 0,
    availability: 0,
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-15T07:30:00Z'
  }
]

export function ProductionLines() {
  const [productionLines, setProductionLines] = useState<ProductionLine[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadProductionLines = async () => {
      setIsLoading(true)
      
      try {
        // Simular carga de datos
        await new Promise(resolve => setTimeout(resolve, 800))
        setProductionLines(mockProductionLines)
      } catch (error) {
        console.error('Error cargando líneas de producción:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadProductionLines()
  }, [])

  const filteredLines = productionLines.filter(line => {
    const matchesSearch = line.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         line.location.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || line.status === statusFilter
    return matchesSearch && matchesStatus
  })

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running':
        return <Play className="h-4 w-4" />
      case 'stopped':
        return <Pause className="h-4 w-4" />
      case 'maintenance':
        return <Settings className="h-4 w-4" />
      case 'offline':
        return <AlertCircle className="h-4 w-4" />
      default:
        return <Activity className="h-4 w-4" />
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Líneas de Producción</h1>
          <p className="text-gray-600 mt-1">
            Gestión y monitoreo de líneas de producción
          </p>
        </div>
        
        <Button className="bg-primary hover:bg-primary/90">
          <Plus className="h-4 w-4 mr-2" />
          Nueva Línea
        </Button>
      </div>

      {/* Filtros y búsqueda */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar líneas por nombre o ubicación..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="all">Todos los estados</option>
                <option value="running">En funcionamiento</option>
                <option value="stopped">Detenida</option>
                <option value="maintenance">Mantenimiento</option>
                <option value="offline">Desconectada</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Grid de líneas de producción */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-6">
        {filteredLines.map((line) => (
          <Card key={line.id} className="production-line">
            <CardHeader className="pb-3">
              <div className="flex items-start justify-between">
                <div className="flex items-center space-x-3">
                  <div className="p-2 bg-primary/10 rounded-lg">
                    <Factory className="h-5 w-5 text-primary" />
                  </div>
                  <div>
                    <CardTitle className="text-lg">{line.name}</CardTitle>
                    <CardDescription className="text-sm">
                      {line.location}
                    </CardDescription>
                  </div>
                </div>
                
                <div className="flex items-center space-x-2">
                  <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(line.status)}`}>
                    {getStatusIcon(line.status)}
                    <span className="ml-1 capitalize">{line.status}</span>
                  </span>
                  <Button variant="ghost" size="icon" className="h-8 w-8">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>

            <CardContent>
              {line.description && (
                <p className="text-sm text-gray-600 mb-4">{line.description}</p>
              )}

              {/* Métricas OEE */}
              {line.status === 'running' ? (
                <div className="space-y-3">
                  <div className="flex justify-between items-center">
                    <span className="text-sm font-medium">OEE</span>
                    <span className="text-lg font-bold text-primary">
                      {line.oee_percentage.toFixed(1)}%
                    </span>
                  </div>
                  
                  <div className="grid grid-cols-3 gap-2 text-xs">
                    <div className="text-center">
                      <div className="font-medium">Disponibilidad</div>
                      <div className="text-gray-600">{line.availability.toFixed(1)}%</div>
                    </div>
                    <div className="text-center">
                      <div className="font-medium">Performance</div>
                      <div className="text-gray-600">{line.throughput_rate.toFixed(1)}%</div>
                    </div>
                    <div className="text-center">
                      <div className="font-medium">Calidad</div>
                      <div className="text-gray-600">{line.quality_rate.toFixed(1)}%</div>
                    </div>
                  </div>

                  {/* Orden actual */}
                  {line.current_order && (
                    <div className="mt-4 p-3 bg-gray-50 rounded-lg">
                      <div className="text-sm font-medium mb-1">Orden Actual</div>
                      <div className="text-sm text-gray-600">{line.current_order.order_number}</div>
                      <div className="text-xs text-gray-500">{line.current_order.product_name}</div>
                      <div className="mt-2 flex items-center justify-between">
                        <span className="text-xs text-gray-500">Progreso:</span>
                        <span className="text-xs font-medium">
                          {line.current_order.quantity_completed} / {line.current_order.quantity_planned}
                        </span>
                      </div>
                      <div className="mt-1 w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className="bg-primary h-2 rounded-full transition-all duration-300"
                          style={{ 
                            width: `${(line.current_order.quantity_completed / line.current_order.quantity_planned) * 100}%` 
                          }}
                        ></div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="text-center py-6">
                  <div className="text-gray-400 mb-2">
                    {getStatusIcon(line.status)}
                  </div>
                  <div className="text-sm text-gray-500">
                    Línea {line.status === 'maintenance' ? 'en mantenimiento' : 
                           line.status === 'stopped' ? 'detenida' : 'desconectada'}
                  </div>
                </div>
              )}

              {/* Footer con última actualización */}
              <div className="mt-4 pt-3 border-t border-gray-100">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Última actualización</span>
                  <span>{formatDate(line.updated_at)}</span>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Mensaje si no hay líneas */}
      {filteredLines.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Factory className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No se encontraron líneas de producción
            </h3>
            <p className="text-gray-600">
              {searchTerm || statusFilter !== 'all' 
                ? 'Intenta ajustar los filtros de búsqueda'
                : 'Aún no hay líneas de producción configuradas'
              }
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
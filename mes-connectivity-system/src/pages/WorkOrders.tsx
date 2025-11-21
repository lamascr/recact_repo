import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  ClipboardList, 
  Plus,
  Search,
  Filter,
  Play,
  Pause,
  CheckCircle,
  XCircle,
  Clock,
  MoreVertical,
  User,
  Package
} from 'lucide-react'
import { WorkOrder } from '@/types'
import { formatDate, formatNumber, getStatusColor } from '@/lib/utils'

// Datos simulados de órdenes de trabajo
const mockWorkOrders: WorkOrder[] = [
  {
    id: 'wo-001',
    order_number: 'WO-2025-001',
    product_id: 'prod-001',
    product_name: 'Componente X-100',
    quantity_planned: 1000,
    quantity_completed: 650,
    quantity_good: 642,
    quantity_rejected: 8,
    status: 'in_progress',
    priority: 'high',
    planned_start: '2025-01-15T08:00:00Z',
    planned_end: '2025-01-15T16:00:00Z',
    actual_start: '2025-01-15T08:15:00Z',
    production_line_id: 'line-001',
    operator_id: 'user-001',
    notes: 'Orden prioritaria para cliente VIP',
    created_at: '2025-01-14T10:00:00Z',
    updated_at: '2025-01-15T10:30:00Z'
  },
  {
    id: 'wo-002',
    order_number: 'WO-2025-002',
    product_id: 'prod-002',
    product_name: 'Ensamblaje Y-200',
    quantity_planned: 500,
    quantity_completed: 500,
    quantity_good: 495,
    quantity_rejected: 5,
    status: 'completed',
    priority: 'medium',
    planned_start: '2025-01-14T08:00:00Z',
    planned_end: '2025-01-14T16:00:00Z',
    actual_start: '2025-01-14T08:00:00Z',
    actual_end: '2025-01-14T15:30:00Z',
    production_line_id: 'line-002',
    operator_id: 'user-002',
    created_at: '2025-01-13T10:00:00Z',
    updated_at: '2025-01-14T15:30:00Z'
  },
  {
    id: 'wo-003',
    order_number: 'WO-2025-003',
    product_id: 'prod-003',
    product_name: 'Módulo Z-300',
    quantity_planned: 750,
    quantity_completed: 0,
    quantity_good: 0,
    quantity_rejected: 0,
    status: 'pending',
    priority: 'low',
    planned_start: '2025-01-16T08:00:00Z',
    planned_end: '2025-01-16T16:00:00Z',
    production_line_id: 'line-003',
    created_at: '2025-01-15T14:00:00Z',
    updated_at: '2025-01-15T14:00:00Z'
  },
  {
    id: 'wo-004',
    order_number: 'WO-2025-004',
    product_id: 'prod-004',
    product_name: 'Componente W-400',
    quantity_planned: 300,
    quantity_completed: 150,
    quantity_good: 145,
    quantity_rejected: 5,
    status: 'on_hold',
    priority: 'urgent',
    planned_start: '2025-01-15T06:00:00Z',
    planned_end: '2025-01-15T14:00:00Z',
    actual_start: '2025-01-15T06:00:00Z',
    production_line_id: 'line-004',
    operator_id: 'user-003',
    notes: 'En pausa por falta de material',
    created_at: '2025-01-14T16:00:00Z',
    updated_at: '2025-01-15T09:45:00Z'
  },
  {
    id: 'wo-005',
    order_number: 'WO-2025-005',
    product_id: 'prod-005',
    product_name: 'Lote QA-500',
    quantity_planned: 200,
    quantity_completed: 200,
    quantity_good: 198,
    quantity_rejected: 2,
    status: 'completed',
    priority: 'medium',
    planned_start: '2025-01-13T10:00:00Z',
    planned_end: '2025-01-13T18:00:00Z',
    actual_start: '2025-01-13T10:00:00Z',
    actual_end: '2025-01-13T17:45:00Z',
    production_line_id: 'line-005',
    operator_id: 'user-004',
    created_at: '2025-01-12T10:00:00Z',
    updated_at: '2025-01-13T17:45:00Z'
  }
]

export function WorkOrders() {
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<string>('all')
  const [priorityFilter, setPriorityFilter] = useState<string>('all')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadWorkOrders = async () => {
      setIsLoading(true)
      
      try {
        await new Promise(resolve => setTimeout(resolve, 800))
        setWorkOrders(mockWorkOrders)
      } catch (error) {
        console.error('Error cargando órdenes de trabajo:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadWorkOrders()
  }, [])

  const filteredOrders = workOrders.filter(order => {
    const matchesSearch = order.order_number.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         order.product_name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    const matchesPriority = priorityFilter === 'all' || order.priority === priorityFilter
    return matchesSearch && matchesStatus && matchesPriority
  })

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'pending':
        return <Clock className="h-4 w-4" />
      case 'in_progress':
        return <Play className="h-4 w-4" />
      case 'completed':
        return <CheckCircle className="h-4 w-4" />
      case 'cancelled':
        return <XCircle className="h-4 w-4" />
      case 'on_hold':
        return <Pause className="h-4 w-4" />
      default:
        return <ClipboardList className="h-4 w-4" />
    }
  }

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'text-red-600 bg-red-100'
      case 'high': return 'text-orange-600 bg-orange-100'
      case 'medium': return 'text-yellow-600 bg-yellow-100'
      case 'low': return 'text-green-600 bg-green-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const calculateProgress = (order: WorkOrder) => {
    return order.quantity_planned > 0 
      ? (order.quantity_completed / order.quantity_planned) * 100 
      : 0
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-lg"></div>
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
          <h1 className="text-3xl font-bold text-gray-900">Órdenes de Trabajo</h1>
          <p className="text-gray-600 mt-1">
            Gestión y seguimiento de órdenes de producción
          </p>
        </div>
        
        <Button className="bg-primary hover:bg-primary/90">
          <Plus className="h-4 w-4 mr-2" />
          Nueva Orden
        </Button>
      </div>

      {/* Filtros y búsqueda */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar por número de orden o producto..."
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
                <option value="pending">Pendiente</option>
                <option value="in_progress">En progreso</option>
                <option value="completed">Completada</option>
                <option value="on_hold">En espera</option>
                <option value="cancelled">Cancelada</option>
              </select>
              
              <select
                value={priorityFilter}
                onChange={(e) => setPriorityFilter(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="all">Todas las prioridades</option>
                <option value="urgent">Urgente</option>
                <option value="high">Alta</option>
                <option value="medium">Media</option>
                <option value="low">Baja</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de órdenes */}
      <div className="space-y-4">
        {filteredOrders.map((order) => (
          <Card key={order.id} className="hover:shadow-md transition-shadow">
            <CardContent className="pt-6">
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center space-x-3 mb-3">
                    <div className="flex items-center space-x-2">
                      <ClipboardList className="h-5 w-5 text-primary" />
                      <span className="font-semibold text-lg">{order.order_number}</span>
                    </div>
                    
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                      {getStatusIcon(order.status)}
                      <span className="ml-1 capitalize">
                        {order.status === 'in_progress' ? 'En progreso' :
                         order.status === 'on_hold' ? 'En espera' :
                         order.status === 'pending' ? 'Pendiente' :
                         order.status}
                      </span>
                    </span>
                    
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getPriorityColor(order.priority)}`}>
                      {order.priority.toUpperCase()}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
                    {/* Información del producto */}
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        <Package className="h-4 w-4 text-gray-400" />
                        <span className="text-sm font-medium">Producto</span>
                      </div>
                      <div className="text-sm text-gray-900">{order.product_name}</div>
                      <div className="text-xs text-gray-500">ID: {order.product_id}</div>
                    </div>

                    {/* Fechas programadas */}
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        <Clock className="h-4 w-4 text-gray-400" />
                        <span className="text-sm font-medium">Programación</span>
                      </div>
                      <div className="text-sm text-gray-900">
                        Inicio: {formatDate(order.planned_start)}
                      </div>
                      <div className="text-xs text-gray-500">
                        Fin: {formatDate(order.planned_end)}
                      </div>
                      {order.actual_start && (
                        <div className="text-xs text-green-600">
                          Iniciado: {formatDate(order.actual_start)}
                        </div>
                      )}
                      {order.actual_end && (
                        <div className="text-xs text-green-600">
                          Finalizado: {formatDate(order.actual_end)}
                        </div>
                      )}
                    </div>

                    {/* Progreso y cantidades */}
                    <div>
                      <div className="flex items-center space-x-2 mb-2">
                        <User className="h-4 w-4 text-gray-400" />
                        <span className="text-sm font-medium">Progreso</span>
                      </div>
                      <div className="text-sm text-gray-900">
                        {formatNumber(order.quantity_completed)} / {formatNumber(order.quantity_planned)} unidades
                      </div>
                      <div className="text-xs text-gray-500">
                        Buenos: {formatNumber(order.quantity_good)} | Rechazados: {formatNumber(order.quantity_rejected)}
                      </div>
                      
                      {/* Barra de progreso */}
                      <div className="mt-2">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span>Progreso</span>
                          <span>{calculateProgress(order).toFixed(1)}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div 
                            className="bg-primary h-2 rounded-full transition-all duration-300"
                            style={{ width: `${calculateProgress(order)}%` }}
                          ></div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Notas */}
                  {order.notes && (
                    <div className="mt-3 p-3 bg-yellow-50 rounded-lg">
                      <div className="text-sm font-medium text-yellow-800">Notas:</div>
                      <div className="text-sm text-yellow-700">{order.notes}</div>
                    </div>
                  )}
                </div>

                {/* Acciones */}
                <div className="flex items-center space-x-2 ml-4">
                  <Button variant="ghost" size="icon">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Mensaje si no hay órdenes */}
      {filteredOrders.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <ClipboardList className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No se encontraron órdenes de trabajo
            </h3>
            <p className="text-gray-600">
              {searchTerm || statusFilter !== 'all' || priorityFilter !== 'all'
                ? 'Intenta ajustar los filtros de búsqueda'
                : 'Aún no hay órdenes de trabajo registradas'
              }
            </p>
          </CardContent>
        </Card>
      )}

      {/* Resumen */}
      <Card>
        <CardHeader>
          <CardTitle>Resumen de Órdenes</CardTitle>
          <CardDescription>Estadísticas generales de órdenes de trabajo</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">
                {workOrders.filter(o => o.status === 'pending').length}
              </div>
              <div className="text-sm text-gray-600">Pendientes</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">
                {workOrders.filter(o => o.status === 'in_progress').length}
              </div>
              <div className="text-sm text-gray-600">En Progreso</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-emerald-600">
                {workOrders.filter(o => o.status === 'completed').length}
              </div>
              <div className="text-sm text-gray-600">Completadas</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">
                {workOrders.filter(o => o.status === 'on_hold').length}
              </div>
              <div className="text-sm text-gray-600">En Espera</div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  )
}
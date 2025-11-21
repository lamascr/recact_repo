import { CheckCircle, Clock, Play, AlertCircle } from 'lucide-react'
import { formatDate } from '@/lib/utils'

// Datos simulados de órdenes de trabajo recientes
const mockRecentOrders = [
  {
    id: 'wo-001',
    order_number: 'WO-2025-001',
    product_name: 'Componente X-100',
    status: 'completed',
    progress: 100,
    operator: 'Operador A',
    timestamp: '2025-01-15T10:30:00Z'
  },
  {
    id: 'wo-002',
    order_number: 'WO-2025-002',
    product_name: 'Ensamblaje Y-200',
    status: 'in_progress',
    progress: 65,
    operator: 'Operador B',
    timestamp: '2025-01-15T09:15:00Z'
  },
  {
    id: 'wo-003',
    order_number: 'WO-2025-003',
    product_name: 'Módulo Z-300',
    status: 'pending',
    progress: 0,
    operator: 'Operador C',
    timestamp: '2025-01-15T08:45:00Z'
  }
]

export function RecentWorkOrders() {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed':
        return <CheckCircle className="h-4 w-4 text-green-600" />
      case 'in_progress':
        return <Play className="h-4 w-4 text-blue-600" />
      case 'pending':
        return <Clock className="h-4 w-4 text-yellow-600" />
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'completed':
        return 'Completada'
      case 'in_progress':
        return 'En Progreso'
      case 'pending':
        return 'Pendiente'
      default:
        return 'Desconocido'
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed':
        return 'text-green-600 bg-green-50'
      case 'in_progress':
        return 'text-blue-600 bg-blue-50'
      case 'pending':
        return 'text-yellow-600 bg-yellow-50'
      default:
        return 'text-gray-600 bg-gray-50'
    }
  }

  return (
    <div className="space-y-3">
      {mockRecentOrders.map((order) => (
        <div key={order.id} className="border rounded-lg p-3 hover:shadow-sm transition-shadow">
          <div className="flex items-start justify-between mb-2">
            <div className="flex items-center space-x-2">
              <span className="font-medium text-sm">{order.order_number}</span>
              <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium ${getStatusColor(order.status)}`}>
                {getStatusIcon(order.status)}
                <span className="ml-1">{getStatusText(order.status)}</span>
              </span>
            </div>
            <div className="text-xs text-gray-500">
              {formatDate(order.timestamp)}
            </div>
          </div>
          
          <div className="text-xs text-gray-600 mb-2">
            {order.product_name}
          </div>
          
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4 text-xs text-gray-500">
              <span>Operador: {order.operator}</span>
            </div>
            
            {order.status === 'in_progress' && (
              <div className="flex items-center space-x-2">
                <div className="text-xs text-gray-500">Progreso:</div>
                <div className="text-xs font-medium">{order.progress}%</div>
              </div>
            )}
          </div>

          {order.status === 'in_progress' && (
            <div className="mt-2">
              <div className="w-full bg-gray-200 rounded-full h-1.5">
                <div 
                  className="bg-blue-500 h-1.5 rounded-full transition-all duration-300"
                  style={{ width: `${order.progress}%` }}
                ></div>
              </div>
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
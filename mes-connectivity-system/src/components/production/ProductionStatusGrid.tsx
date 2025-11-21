import { Factory, Play, Pause, Settings, AlertCircle } from 'lucide-react'
import { getStatusColor } from '@/lib/utils'

// Datos simulados del estado de las líneas de producción
const mockProductionLines = [
  {
    id: 'line-001',
    name: 'Línea A',
    location: 'Planta Norte',
    status: 'running',
    oee: 82.5,
    currentOrder: 'WO-2025-001'
  },
  {
    id: 'line-002',
    name: 'Línea B',
    location: 'Planta Sur',
    status: 'maintenance',
    oee: 0,
    currentOrder: null
  },
  {
    id: 'line-003',
    name: 'Línea C',
    location: 'Planta Centro',
    status: 'running',
    oee: 91.3,
    currentOrder: 'WO-2025-002'
  },
  {
    id: 'line-004',
    name: 'Línea D',
    location: 'Planta Este',
    status: 'stopped',
    oee: 0,
    currentOrder: null
  }
]

export function ProductionStatusGrid() {
  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'running':
        return <Play className="h-4 w-4 text-green-600" />
      case 'stopped':
        return <Pause className="h-4 w-4 text-red-600" />
      case 'maintenance':
        return <Settings className="h-4 w-4 text-yellow-600" />
      default:
        return <AlertCircle className="h-4 w-4 text-gray-400" />
    }
  }

  const getStatusText = (status: string) => {
    switch (status) {
      case 'running':
        return 'Funcionando'
      case 'stopped':
        return 'Detenida'
      case 'maintenance':
        return 'Mantenimiento'
      default:
        return 'Desconocido'
    }
  }

  return (
    <div className="grid grid-cols-2 gap-3">
      {mockProductionLines.map((line) => (
        <div key={line.id} className="border rounded-lg p-3 hover:shadow-sm transition-shadow">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center space-x-2">
              <Factory className="h-4 w-4 text-primary" />
              <span className="font-medium text-sm">{line.name}</span>
            </div>
            <div className={`inline-flex items-center px-2 py-1 rounded-full text-xs font-medium ${getStatusColor(line.status)}`}>
              {getStatusIcon(line.status)}
              <span className="ml-1">{getStatusText(line.status)}</span>
            </div>
          </div>
          
          <div className="text-xs text-gray-600 mb-2">
            <div>{line.location}</div>
          </div>

          {line.status === 'running' ? (
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">OEE:</span>
                <span className="font-medium text-green-600">{line.oee.toFixed(1)}%</span>
              </div>
              {line.currentOrder && (
                <div className="text-xs text-gray-500">
                  Orden: {line.currentOrder}
                </div>
              )}
            </div>
          ) : (
            <div className="text-xs text-gray-500 italic">
              {line.status === 'maintenance' ? 'En mantenimiento' : 'Línea detenida'}
            </div>
          )}
        </div>
      ))}
    </div>
  )
}
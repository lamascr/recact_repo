import { AlertTriangle, TrendingDown, Package } from 'lucide-react'

// Datos simulados de alertas de inventario
const mockInventoryAlerts = [
  {
    id: 'alert-001',
    material_code: 'MAT-004',
    material_name: 'Rodamiento 6204-2RS',
    current_stock: 45,
    min_stock: 50,
    location: 'Almacén de Repuestos',
    severity: 'critical'
  },
  {
    id: 'alert-002',
    material_code: 'MAT-005',
    material_name: 'Aceite hidráulico ISO 46',
    current_stock: 15,
    min_stock: 50,
    location: 'Almacén Químico',
    severity: 'critical'
  },
  {
    id: 'alert-003',
    material_code: 'MAT-001',
    material_name: 'Tornillo M6x20',
    current_stock: 350,
    min_stock: 500,
    location: 'Almacén Principal',
    severity: 'low'
  }
]

export function InventoryAlertsList() {
  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'text-red-600 bg-red-50 border-red-200'
      case 'low':
        return 'text-yellow-600 bg-yellow-50 border-yellow-200'
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200'
    }
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return <AlertTriangle className="h-4 w-4 text-red-600" />
      case 'low':
        return <TrendingDown className="h-4 w-4 text-yellow-600" />
      default:
        return <Package className="h-4 w-4 text-gray-400" />
    }
  }

  const getSeverityText = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'Crítico'
      case 'low':
        return 'Bajo'
      default:
        return 'Normal'
    }
  }

  if (mockInventoryAlerts.length === 0) {
    return (
      <div className="text-center py-8 text-gray-500">
        <Package className="h-8 w-8 mx-auto mb-2 text-gray-400" />
        <p className="text-sm">No hay alertas de inventario</p>
      </div>
    )
  }

  return (
    <div className="space-y-2">
      {mockInventoryAlerts.map((alert) => (
        <div 
          key={alert.id} 
          className={`border rounded-lg p-3 ${getSeverityColor(alert.severity)}`}
        >
          <div className="flex items-start justify-between">
            <div className="flex-1">
              <div className="flex items-center space-x-2 mb-1">
                {getSeverityIcon(alert.severity)}
                <span className="font-medium text-sm">{alert.material_code}</span>
                <span className={`px-2 py-0.5 rounded text-xs font-medium ${
                  alert.severity === 'critical' 
                    ? 'bg-red-100 text-red-800' 
                    : 'bg-yellow-100 text-yellow-800'
                }`}>
                  {getSeverityText(alert.severity)}
                </span>
              </div>
              
              <div className="text-xs text-gray-600 mb-1">
                {alert.material_name}
              </div>
              
              <div className="flex items-center justify-between text-xs">
                <span className="text-gray-500">
                  Stock: {alert.current_stock} / Mín: {alert.min_stock}
                </span>
                <span className="text-gray-500">
                  {alert.location}
                </span>
              </div>
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
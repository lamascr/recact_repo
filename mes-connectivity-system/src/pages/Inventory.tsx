import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { 
  Package, 
  Plus,
  Search,
  Filter,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Minus,
  Warehouse,
  BarChart3
} from 'lucide-react'
import { InventoryItem } from '@/types'
import { formatNumber, formatCurrency, getStatusColor } from '@/lib/utils'

// Datos simulados de inventario
const mockInventoryItems: InventoryItem[] = [
  {
    id: 'item-001',
    material_code: 'MAT-001',
    material_name: 'Tornillo M6x20',
    description: 'Tornillo de acero inoxidable M6x20mm',
    category: 'Ferretería',
    unit_of_measure: 'pieza',
    current_stock: 1500,
    reserved_stock: 200,
    available_stock: 1300,
    min_stock_level: 500,
    max_stock_level: 2000,
    reorder_point: 800,
    location_id: 'loc-001',
    location_name: 'Almacén Principal - Zona A',
    last_movement: '2025-01-15T09:30:00Z',
    cost_per_unit: 0.15,
    supplier: 'Tornilleria Industrial SA',
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-15T09:30:00Z'
  },
  {
    id: 'item-002',
    material_code: 'MAT-002',
    material_name: 'Arandela DIN 125',
    description: 'Arandela plana DIN 125 - Ø6mm',
    category: 'Ferretería',
    unit_of_measure: 'pieza',
    current_stock: 3200,
    reserved_stock: 100,
    available_stock: 3100,
    min_stock_level: 1000,
    max_stock_level: 5000,
    reorder_point: 1500,
    location_id: 'loc-001',
    location_name: 'Almacén Principal - Zona A',
    last_movement: '2025-01-15T08:45:00Z',
    cost_per_unit: 0.05,
    supplier: 'Tornilleria Industrial SA',
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-15T08:45:00Z'
  },
  {
    id: 'item-003',
    material_code: 'MAT-003',
    material_name: 'Cable eléctrico 2.5mm²',
    description: 'Cable eléctrico unipolar 2.5mm² - 750V',
    category: 'Electricidad',
    unit_of_measure: 'metro',
    current_stock: 250,
    reserved_stock: 50,
    available_stock: 200,
    min_stock_level: 100,
    max_stock_level: 500,
    reorder_point: 150,
    location_id: 'loc-002',
    location_name: 'Almacén Secundario - Zona B',
    last_movement: '2025-01-14T16:20:00Z',
    cost_per_unit: 2.80,
    supplier: 'Cableados Eléctricos Ltda',
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-14T16:20:00Z'
  },
  {
    id: 'item-004',
    material_code: 'MAT-004',
    material_name: 'Rodamiento 6204-2RS',
    description: 'Rodamiento de bolas 6204-2RS - Ø20xØ47x14mm',
    category: 'Mecánica',
    unit_of_measure: 'pieza',
    current_stock: 45,
    reserved_stock: 10,
    available_stock: 35,
    min_stock_level: 50,
    max_stock_level: 100,
    reorder_point: 60,
    location_id: 'loc-003',
    location_name: 'Almacén de Repuestos - Zona C',
    last_movement: '2025-01-13T11:15:00Z',
    cost_per_unit: 12.50,
    supplier: 'Rodamientos Industriales SA',
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-13T11:15:00Z'
  },
  {
    id: 'item-005',
    material_code: 'MAT-005',
    material_name: 'Aceite hidráulico ISO 46',
    description: 'Aceite hidráulico ISO VG 46 - Bidón 20L',
    category: 'Lubricantes',
    unit_of_measure: 'litro',
    current_stock: 15,
    reserved_stock: 5,
    available_stock: 10,
    min_stock_level: 50,
    max_stock_level: 200,
    reorder_point: 80,
    location_id: 'loc-004',
    location_name: 'Almacén Químico - Zona D',
    last_movement: '2025-01-12T14:30:00Z',
    cost_per_unit: 3.20,
    supplier: 'Lubricantes Industriales SA',
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-12T14:30:00Z'
  },
  {
    id: 'item-006',
    material_code: 'MAT-006',
    material_name: 'Placa de acero S235JR',
    description: 'Placa de acero al carbono S235JR - 2000x1000x10mm',
    category: 'Metales',
    unit_of_measure: 'kg',
    current_stock: 1250,
    reserved_stock: 200,
    available_stock: 1050,
    min_stock_level: 800,
    max_stock_level: 2000,
    reorder_point: 1000,
    location_id: 'loc-005',
    location_name: 'Almacén de Metales - Zona E',
    last_movement: '2025-01-11T10:00:00Z',
    cost_per_unit: 1.85,
    supplier: 'Siderúrgica del Norte SA',
    created_at: '2025-01-01T00:00:00Z',
    updated_at: '2025-01-11T10:00:00Z'
  }
]

export function Inventory() {
  const [inventoryItems, setInventoryItems] = useState<InventoryItem[]>([])
  const [searchTerm, setSearchTerm] = useState('')
  const [categoryFilter, setCategoryFilter] = useState<string>('all')
  const [stockFilter, setStockFilter] = useState<string>('all')
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const loadInventory = async () => {
      setIsLoading(true)
      
      try {
        await new Promise(resolve => setTimeout(resolve, 800))
        setInventoryItems(mockInventoryItems)
      } catch (error) {
        console.error('Error cargando inventario:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadInventory()
  }, [])

  const categories = Array.from(new Set(inventoryItems.map(item => item.category)))

  const filteredItems = inventoryItems.filter(item => {
    const matchesSearch = item.material_code.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         item.material_name.toLowerCase().includes(searchTerm.toLowerCase())
    const matchesCategory = categoryFilter === 'all' || item.category === categoryFilter
    
    let matchesStock = true
    if (stockFilter === 'low') {
      matchesStock = item.available_stock <= item.reorder_point
    } else if (stockFilter === 'critical') {
      matchesStock = item.available_stock <= item.min_stock_level
    } else if (stockFilter === 'normal') {
      matchesStock = item.available_stock > item.reorder_point
    }
    
    return matchesSearch && matchesCategory && matchesStock
  })

  const getStockStatus = (item: InventoryItem) => {
    if (item.available_stock <= item.min_stock_level) {
      return { status: 'critical', color: 'text-red-600 bg-red-100', icon: <AlertTriangle className="h-3 w-3" /> }
    } else if (item.available_stock <= item.reorder_point) {
      return { status: 'low', color: 'text-yellow-600 bg-yellow-100', icon: <TrendingDown className="h-3 w-3" /> }
    } else if (item.available_stock >= item.max_stock_level * 0.9) {
      return { status: 'high', color: 'text-blue-600 bg-blue-100', icon: <TrendingUp className="h-3 w-3" /> }
    } else {
      return { status: 'normal', color: 'text-green-600 bg-green-100', icon: <Minus className="h-3 w-3" /> }
    }
  }

  const getTotalInventoryValue = () => {
    return inventoryItems.reduce((total, item) => 
      total + (item.current_stock * item.cost_per_unit), 0
    )
  }

  const getLowStockItems = () => {
    return inventoryItems.filter(item => item.available_stock <= item.reorder_point)
  }

  const getCriticalStockItems = () => {
    return inventoryItems.filter(item => item.available_stock <= item.min_stock_level)
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
          <div className="space-y-4">
            {[...Array(6)].map((_, i) => (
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
          <h1 className="text-3xl font-bold text-gray-900">Inventario</h1>
          <p className="text-gray-600 mt-1">
            Gestión y control de materiales e inventario
          </p>
        </div>
        
        <Button className="bg-primary hover:bg-primary/90">
          <Plus className="h-4 w-4 mr-2" />
          Nuevo Item
        </Button>
      </div>

      {/* Métricas del inventario */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Items</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{inventoryItems.length}</div>
            <p className="text-xs text-muted-foreground">
              {categories.length} categorías
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Total</CardTitle>
            <BarChart3 className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{formatCurrency(getTotalInventoryValue())}</div>
            <p className="text-xs text-muted-foreground">
              valor en inventario
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stock Bajo</CardTitle>
            <TrendingDown className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{getLowStockItems().length}</div>
            <p className="text-xs text-muted-foreground">
              requieren reposición
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stock Crítico</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{getCriticalStockItems().length}</div>
            <p className="text-xs text-muted-foreground">
              requieren acción urgente
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filtros y búsqueda */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex flex-col lg:flex-row gap-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Buscar por código o nombre..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="flex items-center gap-2">
              <Filter className="h-4 w-4 text-gray-400" />
              <select
                value={categoryFilter}
                onChange={(e) => setCategoryFilter(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="all">Todas las categorías</option>
                {categories.map(category => (
                  <option key={category} value={category}>{category}</option>
                ))}
              </select>
              
              <select
                value={stockFilter}
                onChange={(e) => setStockFilter(e.target.value)}
                className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent"
              >
                <option value="all">Todo el stock</option>
                <option value="low">Stock bajo</option>
                <option value="critical">Stock crítico</option>
                <option value="normal">Stock normal</option>
              </select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Lista de inventario */}
      <div className="space-y-4">
        {filteredItems.map((item) => {
          const stockStatus = getStockStatus(item)
          return (
            <Card key={item.id} className="hover:shadow-md transition-shadow">
              <CardContent className="pt-6">
                <div className="flex items-start justify-between">
                  <div className="flex-1">
                    <div className="flex items-center space-x-3 mb-3">
                      <div className="flex items-center space-x-2">
                        <Package className="h-5 w-5 text-primary" />
                        <span className="font-semibold text-lg">{item.material_code}</span>
                      </div>
                      
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${stockStatus.color}`}>
                        {stockStatus.icon}
                        <span className="ml-1 capitalize">
                          {stockStatus.status === 'low' ? 'Stock Bajo' :
                           stockStatus.status === 'critical' ? 'Crítico' :
                           stockStatus.status === 'high' ? 'Stock Alto' : 'Normal'}
                        </span>
                      </span>
                    </div>

                    <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
                      {/* Información básica */}
                      <div>
                        <div className="text-sm font-medium text-gray-900 mb-1">{item.material_name}</div>
                        <div className="text-xs text-gray-600 mb-2">{item.description}</div>
                        <div className="text-xs text-gray-500">
                          Categoría: {item.category}
                        </div>
                        <div className="text-xs text-gray-500">
                          Unidad: {item.unit_of_measure}
                        </div>
                      </div>

                      {/* Stock actual */}
                      <div>
                        <div className="text-sm font-medium mb-2">Stock Actual</div>
                        <div className="text-2xl font-bold text-primary mb-1">
                          {formatNumber(item.current_stock)}
                        </div>
                        <div className="text-xs text-gray-500">
                          Disponible: {formatNumber(item.available_stock)}
                        </div>
                        <div className="text-xs text-gray-500">
                          Reservado: {formatNumber(item.reserved_stock)}
                        </div>
                      </div>

                      {/* Límites de stock */}
                      <div>
                        <div className="text-sm font-medium mb-2">Límites</div>
                        <div className="text-xs space-y-1">
                          <div className="flex justify-between">
                            <span>Mínimo:</span>
                            <span>{formatNumber(item.min_stock_level)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Punto reorder:</span>
                            <span>{formatNumber(item.reorder_point)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Máximo:</span>
                            <span>{formatNumber(item.max_stock_level)}</span>
                          </div>
                        </div>
                      </div>

                      {/* Valor y ubicación */}
                      <div>
                        <div className="text-sm font-medium mb-2">Valor & Ubicación</div>
                        <div className="text-sm font-medium mb-1">
                          {formatCurrency(item.cost_per_unit)} / {item.unit_of_measure}
                        </div>
                        <div className="text-xs text-gray-600 mb-2">
                          Total: {formatCurrency(item.current_stock * item.cost_per_unit)}
                        </div>
                        <div className="flex items-center text-xs text-gray-500">
                          <Warehouse className="h-3 w-3 mr-1" />
                          {item.location_name}
                        </div>
                      </div>
                    </div>

                    {/* Barra de progreso del stock */}
                    <div className="mt-4">
                      <div className="flex items-center justify-between text-xs mb-2">
                        <span>Nivel de Stock</span>
                        <span>{((item.current_stock / item.max_stock_level) * 100).toFixed(1)}%</span>
                      </div>
                      <div className="w-full bg-gray-200 rounded-full h-2">
                        <div 
                          className={`h-2 rounded-full transition-all duration-300 ${
                            item.available_stock <= item.min_stock_level ? 'bg-red-500' :
                            item.available_stock <= item.reorder_point ? 'bg-yellow-500' :
                            'bg-green-500'
                          }`}
                          style={{ width: `${Math.min((item.current_stock / item.max_stock_level) * 100, 100)}%` }}
                        ></div>
                      </div>
                      <div className="flex justify-between text-xs text-gray-500 mt-1">
                        <span>0</span>
                        <span>Punto Reorder: {formatNumber(item.reorder_point)}</span>
                        <span>Máximo: {formatNumber(item.max_stock_level)}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          )
        })}
      </div>

      {/* Mensaje si no hay items */}
      {filteredItems.length === 0 && (
        <Card>
          <CardContent className="text-center py-12">
            <Package className="h-12 w-12 text-gray-400 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No se encontraron items de inventario
            </h3>
            <p className="text-gray-600">
              {searchTerm || categoryFilter !== 'all' || stockFilter !== 'all'
                ? 'Intenta ajustar los filtros de búsqueda'
                : 'Aún no hay items en el inventario'
              }
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
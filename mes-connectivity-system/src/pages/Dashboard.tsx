import { useEffect, useState } from 'react'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import {
  Activity,
  AlertTriangle,
  Factory,
  TrendingUp,
  Clock,
  CheckCircle,
  Package,
  BarChart3
} from 'lucide-react'
import { MESMetricsChart } from '@/components/charts/MESMetricsChart'
import { ProductionStatusGrid } from '@/components/production/ProductionStatusGrid'
import { InventoryAlertsList } from '@/components/inventory/InventoryAlertsList'
import { RecentWorkOrders } from '@/components/production/RecentWorkOrders'
import { SystemHealthMonitor } from '@/components/mes/SystemHealthMonitor'

interface DashboardMetrics {
  totalProductionLines: number
  activeProductionLines: number
  totalWorkOrders: number
  pendingWorkOrders: number
  completedToday: number
  oeeAverage: number
  qualityRate: number
  downtimeHours: number
  inventoryAlerts: number
  systemHealth: 'healthy' | 'warning' | 'critical'
}

export function Dashboard() {
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalProductionLines: 12,
    activeProductionLines: 9,
    totalWorkOrders: 156,
    pendingWorkOrders: 23,
    completedToday: 18,
    oeeAverage: 78.5,
    qualityRate: 95.2,
    downtimeHours: 2.4,
    inventoryAlerts: 7,
    systemHealth: 'healthy'
  })

  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    // Simular carga de datos
    const loadDashboardData = async () => {
      setIsLoading(true)
      
      try {
        // Aquí se cargarían los datos reales de Supabase
        await new Promise(resolve => setTimeout(resolve, 1000))
        
        // Datos simulados actualizados
        setMetrics({
          totalProductionLines: 12,
          activeProductionLines: Math.floor(Math.random() * 12) + 8,
          totalWorkOrders: 156 + Math.floor(Math.random() * 20),
          pendingWorkOrders: Math.floor(Math.random() * 30) + 15,
          completedToday: Math.floor(Math.random() * 25) + 10,
          oeeAverage: 70 + Math.random() * 25,
          qualityRate: 90 + Math.random() * 10,
          downtimeHours: Math.random() * 5,
          inventoryAlerts: Math.floor(Math.random() * 15) + 3,
          systemHealth: Math.random() > 0.8 ? 'warning' : 'healthy'
        })
      } catch (error) {
        console.error('Error cargando datos del dashboard:', error)
      } finally {
        setIsLoading(false)
      }
    }

    loadDashboardData()

    // Actualizar datos cada 30 segundos
    const interval = setInterval(loadDashboardData, 30000)
    return () => clearInterval(interval)
  }, [])

  const getHealthColor = (health: string) => {
    switch (health) {
      case 'healthy': return 'text-green-600 bg-green-100'
      case 'warning': return 'text-yellow-600 bg-yellow-100'
      case 'critical': return 'text-red-600 bg-red-100'
      default: return 'text-gray-600 bg-gray-100'
    }
  }

  const getHealthText = (health: string) => {
    switch (health) {
      case 'healthy': return 'Saludable'
      case 'warning': return 'Advertencia'
      case 'critical': return 'Crítico'
      default: return 'Desconocido'
    }
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-6"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="h-32 bg-gray-200 rounded-lg"></div>
            ))}
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="h-80 bg-gray-200 rounded-lg"></div>
            <div className="h-80 bg-gray-200 rounded-lg"></div>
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
          <h1 className="text-3xl font-bold text-gray-900">Dashboard MES</h1>
          <p className="text-gray-600 mt-1">
            Vista general del sistema de manufactura en tiempo real
          </p>
        </div>
        
        <div className="flex items-center space-x-3">
          <div className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getHealthColor(metrics.systemHealth)}`}>
            <Activity className="h-4 w-4 mr-1" />
            Sistema {getHealthText(metrics.systemHealth)}
          </div>
          <Button className="bg-primary hover:bg-primary/90">
            <BarChart3 className="h-4 w-4 mr-2" />
            Ver Reportes
          </Button>
        </div>
      </div>

      {/* KPIs Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Líneas Activas</CardTitle>
            <Factory className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.activeProductionLines}</div>
            <p className="text-xs text-muted-foreground">
              de {metrics.totalProductionLines} líneas totales
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">OEE Promedio</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.oeeAverage.toFixed(1)}%</div>
            <p className="text-xs text-green-600">
              +2.3% vs mes anterior
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Órdenes Completadas</CardTitle>
            <CheckCircle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.completedToday}</div>
            <p className="text-xs text-muted-foreground">
              {metrics.pendingWorkOrders} pendientes
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tasa de Calidad</CardTitle>
            <Package className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.qualityRate.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Meta: 95%
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Tiempo Inactividad</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.downtimeHours.toFixed(1)}h</div>
            <p className="text-xs text-muted-foreground">
              últimas 24 horas
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Alertas Inventario</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{metrics.inventoryAlerts}</div>
            <p className="text-xs text-muted-foreground">
              requieren atención
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Órdenes</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{metrics.totalWorkOrders}</div>
            <p className="text-xs text-muted-foreground">
              órdenes registradas
            </p>
          </CardContent>
        </Card>

        <Card className="kpi-card">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Eficiencia</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">85.3%</div>
            <p className="text-xs text-green-600">
              +1.2% vs semana anterior
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Charts and Status */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Métricas MES en tiempo real */}
        <Card>
          <CardHeader>
            <CardTitle>Métricas MES en Tiempo Real</CardTitle>
            <CardDescription>
              Evolución de OEE, throughput y calidad
            </CardDescription>
          </CardHeader>
          <CardContent>
            <MESMetricsChart />
          </CardContent>
        </Card>

        {/* Estado de líneas de producción */}
        <Card>
          <CardHeader>
            <CardTitle>Estado de Líneas</CardTitle>
            <CardDescription>
              Estado actual de las líneas de producción
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProductionStatusGrid />
          </CardContent>
        </Card>

        {/* Alertas de inventario */}
        <Card>
          <CardHeader>
            <CardTitle>Alertas de Inventario</CardTitle>
            <CardDescription>
              Items que requieren atención de stock
            </CardDescription>
          </CardHeader>
          <CardContent>
            <InventoryAlertsList />
          </CardContent>
        </Card>

        {/* Órdenes de trabajo recientes */}
        <Card>
          <CardHeader>
            <CardTitle>Órdenes Recientes</CardTitle>
            <CardDescription>
              Últimas órdenes de trabajo procesadas
            </CardDescription>
          </CardHeader>
          <CardContent>
            <RecentWorkOrders />
          </CardContent>
        </Card>
      </div>

      {/* Monitor de salud del sistema */}
      <Card>
        <CardHeader>
          <CardTitle>Monitor de Salud del Sistema</CardTitle>
          <CardDescription>
            Estado de conectividad con sistemas MES externos
          </CardDescription>
        </CardHeader>
        <CardContent>
          <SystemHealthMonitor />
        </CardContent>
      </Card>
    </div>
  )
}
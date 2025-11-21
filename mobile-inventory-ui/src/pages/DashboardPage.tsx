import { useState, useEffect } from 'react';
import { DashboardMetrics, Product } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { useDevice } from '@/hooks/useDevice';
import { 
  Package, 
  AlertTriangle, 
  TrendingDown, 
  Activity,
  Bell,
  Search,
  QrCode,
  Mic
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/utils';

interface DashboardPageProps {
  onNavigate: (section: string) => void;
  onSearch: (query: string) => void;
  onVoiceSearch: (query: string) => void;
  onQRScanner: () => void;
}

export function DashboardPage({ 
  onNavigate, 
  onSearch, 
  onVoiceSearch,
  onQRScanner 
}: DashboardPageProps) {
  const { user } = useAuth();
  const { isIndustrialTablet } = useDevice();
  const [metrics, setMetrics] = useState<DashboardMetrics>({
    totalProducts: 0,
    lowStockProducts: 0,
    outOfStockProducts: 0,
    todayMovements: 0,
    pendingAlerts: 0,
  });
  const [recentProducts, setRecentProducts] = useState<Product[]>([]);
  const [quickActionsExpanded, setQuickActionsExpanded] = useState(false);

  useEffect(() => {
    // Simular carga de datos
    const loadDashboardData = () => {
      setMetrics({
        totalProducts: 1247,
        lowStockProducts: 23,
        outOfStockProducts: 8,
        todayMovements: 156,
        pendingAlerts: 12,
      });

      // Productos recientes simulados
      setRecentProducts([
        {
          id: '1',
          name: 'Laptop Dell Inspiron 15',
          sku: 'LAP-DEL-001',
          category: 'Electrónicos',
          description: 'Laptop para oficina',
          currentStock: 5,
          minStock: 10,
          maxStock: 50,
          unit: 'unidades',
          location: 'Almacén A',
          lastUpdated: new Date().toISOString(),
          status: 'active'
        },
        {
          id: '2',
          name: 'Mouse Inalámbrico Logitech',
          sku: 'MOU-LOG-002',
          category: 'Accesorios',
          description: 'Mouse ergonómico',
          currentStock: 2,
          minStock: 20,
          maxStock: 100,
          unit: 'unidades',
          location: 'Almacén B',
          lastUpdated: new Date().toISOString(),
          status: 'active'
        },
        {
          id: '3',
          name: 'Cable HDMI 2m',
          sku: 'CAB-HDM-003',
          category: 'Cables',
          description: 'Cable HDMI de alta velocidad',
          currentStock: 0,
          minStock: 30,
          maxStock: 150,
          unit: 'unidades',
          location: 'Almacén A',
          lastUpdated: new Date().toISOString(),
          status: 'out_of_stock'
        }
      ]);
    };

    loadDashboardData();
  }, []);

  const MetricCard = ({ 
    title, 
    value, 
    icon: Icon, 
    color, 
    trend,
    onClick 
  }: {
    title: string;
    value: string | number;
    icon: any;
    color: string;
    trend?: string;
    onClick?: () => void;
  }) => (
    <div 
      className={cn(
        'bg-white rounded-xl p-4 md:p-6 shadow-sm border border-gray-200 transition-all duration-200',
        onClick && 'cursor-pointer hover:shadow-md active:scale-[0.98]'
      )}
      onClick={onClick}
    >
      <div className="flex items-center justify-between">
        <div>
          <p className="text-sm text-gray-600 font-medium">{title}</p>
          <p className="text-2xl md:text-3xl font-bold text-gray-900 mt-1">{value}</p>
          {trend && (
            <p className="text-sm text-gray-500 mt-1">{trend}</p>
          )}
        </div>
        <div className={cn('p-3 rounded-xl', color)}>
          <Icon className="w-6 h-6 text-white" />
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-gray-50 pb-20 md:pb-8">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="px-4 py-4 md:px-6 md:py-6">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl md:text-2xl font-bold text-gray-900">
                ¡Hola, {user?.name?.split(' ')[0]}!
              </h1>
              <p className="text-gray-600 mt-1">
                {new Date().toLocaleDateString('es-ES', { 
                  weekday: 'long', 
                  year: 'numeric', 
                  month: 'long', 
                  day: 'numeric' 
                })}
              </p>
            </div>
            
            {metrics.pendingAlerts > 0 && (
              <button
                onClick={() => onNavigate('alerts')}
                className="relative p-2 bg-red-100 rounded-xl hover:bg-red-200 transition-colors"
              >
                <Bell className="w-6 h-6 text-red-600" />
                <span className="absolute -top-1 -right-1 bg-red-500 text-white text-xs rounded-full w-5 h-5 flex items-center justify-center">
                  {metrics.pendingAlerts}
                </span>
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="p-4 md:p-6 space-y-6">
        {/* Quick Actions - Solo en móviles */}
        {!isIndustrialTablet && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-semibold text-gray-900">Acciones Rápidas</h2>
              <button
                onClick={() => setQuickActionsExpanded(!quickActionsExpanded)}
                className="text-blue-600 text-sm font-medium"
              >
                {quickActionsExpanded ? 'Ocultar' : 'Mostrar'}
              </button>
            </div>

            {quickActionsExpanded && (
              <div className="grid grid-cols-2 gap-3">
                <Button
                  variant="outline"
                  onClick={() => onNavigate('scan')}
                  className="h-16 flex-col"
                >
                  <QrCode className="w-6 h-6 mb-1" />
                  <span className="text-sm">Escanear</span>
                </Button>
                
                <Button
                  variant="outline"
                  onClick={() => onVoiceSearch('')}
                  className="h-16 flex-col"
                >
                  <Mic className="w-6 h-6 mb-1" />
                  <span className="text-sm">Búsqueda por Voz</span>
                </Button>
              </div>
            )}
          </div>
        )}

        {/* Métricas Principales */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <MetricCard
            title="Total Productos"
            value={metrics.totalProducts.toLocaleString()}
            icon={Package}
            color="bg-blue-500"
            trend="+12 esta semana"
            onClick={() => onNavigate('inventory')}
          />
          
          <MetricCard
            title="Stock Bajo"
            value={metrics.lowStockProducts}
            icon={TrendingDown}
            color="bg-orange-500"
            onClick={() => onNavigate('inventory?filter=low_stock')}
          />
          
          <MetricCard
            title="Sin Stock"
            value={metrics.outOfStockProducts}
            icon={AlertTriangle}
            color="bg-red-500"
            onClick={() => onNavigate('inventory?filter=out_of_stock')}
          />
          
          <MetricCard
            title="Movimientos Hoy"
            value={metrics.todayMovements}
            icon={Activity}
            color="bg-green-500"
          />
        </div>

        {/* Acciones Rápidas para Tablets */}
        {isIndustrialTablet && (
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Panel de Control</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Button
                variant="outline"
                onClick={() => onNavigate('scan')}
                className="h-20 flex-col"
              >
                <QrCode className="w-8 h-8 mb-2" />
                <span>Escanear Código</span>
              </Button>
              
              <Button
                variant="outline"
                onClick={() => onNavigate('inventory')}
                className="h-20 flex-col"
              >
                <Package className="w-8 h-8 mb-2" />
                <span>Ver Inventario</span>
              </Button>
              
              <Button
                variant="outline"
                onClick={() => onNavigate('movements')}
                className="h-20 flex-col"
              >
                <Activity className="w-8 h-8 mb-2" />
                <span>Movimientos</span>
              </Button>
              
              <Button
                variant="outline"
                onClick={() => onNavigate('reports')}
                className="h-20 flex-col"
              >
                <TrendingDown className="w-8 h-8 mb-2" />
                <span>Reportes</span>
              </Button>
            </div>
          </div>
        )}

        {/* Productos con Stock Bajo */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-4 md:p-6 border-b border-gray-200">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900">Productos Críticos</h2>
              <Button
                variant="ghost"
                onClick={() => onNavigate('inventory?filter=critical')}
                className="text-blue-600"
              >
                Ver todos
              </Button>
            </div>
          </div>
          
          <div className="p-4 md:p-6">
            <div className="space-y-4">
              {recentProducts
                .filter(p => p.currentStock <= p.minStock)
                .map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between p-4 bg-red-50 rounded-xl border border-red-200"
                  >
                    <div className="flex-1">
                      <h3 className="font-medium text-gray-900">{product.name}</h3>
                      <p className="text-sm text-gray-600">{product.sku}</p>
                      <p className="text-sm text-red-600 font-medium mt-1">
                        Stock: {product.currentStock} (Mínimo: {product.minStock})
                      </p>
                    </div>
                    <div className="ml-4">
                      <Button
                        size="sm"
                        onClick={() => onNavigate(`product/${product.id}`)}
                      >
                        Gestionar
                      </Button>
                    </div>
                  </div>
                ))}
            </div>
          </div>
        </div>

        {/* Alertas Pendientes */}
        {metrics.pendingAlerts > 0 && (
          <div className="bg-yellow-50 rounded-xl border border-yellow-200 p-4 md:p-6">
            <div className="flex items-center">
              <AlertTriangle className="w-6 h-6 text-yellow-600 mr-3" />
              <div className="flex-1">
                <h3 className="font-medium text-yellow-900">
                  {metrics.pendingAlerts} alertas pendientes
                </h3>
                <p className="text-sm text-yellow-700 mt-1">
                  Revisa las notificaciones para ver los detalles
                </p>
              </div>
              <Button
                size="sm"
                variant="outline"
                onClick={() => onNavigate('alerts')}
                className="ml-4"
              >
                Ver alertas
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
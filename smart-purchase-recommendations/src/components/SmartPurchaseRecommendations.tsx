import React, { useState, useEffect, useCallback } from 'react';
import { 
  ShoppingCart, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle, 
  CheckCircle, 
  DollarSign,
  Clock,
  Target,
  Users,
  BarChart3,
  Brain,
  Zap,
  Settings,
  RefreshCw,
  Filter,
  Download,
  Bell
} from 'lucide-react';
import toast, { Toaster } from 'react-hot-toast';

import { 
  PurchaseRecommendation, 
  OpportunityAlert, 
  DashboardData, 
  Product,
  SupplierPerformance,
  DemandPrediction,
  PriceAnalysis,
  SystemAnalytics
} from '../types';
import { SmartPurchaseRecommendationsService } from '../services/SmartPurchaseRecommendationsService';

// Componentes de UI simplificados usando Tailwind
const Card = ({ children, className = '' }: { children: React.ReactNode; className?: string }) => (
  <div className={`bg-white rounded-lg shadow-md p-6 ${className}`}>{children}</div>
);

const Button = ({ 
  children, 
  onClick, 
  variant = 'primary', 
  size = 'md', 
  disabled = false,
  className = '' 
}: {
  children: React.ReactNode;
  onClick?: () => void;
  variant?: 'primary' | 'secondary' | 'success' | 'warning' | 'danger';
  size?: 'sm' | 'md' | 'lg';
  disabled?: boolean;
  className?: string;
}) => {
  const baseClasses = 'inline-flex items-center justify-center font-medium rounded-md transition-colors focus:outline-none focus:ring-2 focus:ring-offset-2';
  
  const variantClasses = {
    primary: 'bg-blue-600 text-white hover:bg-blue-700 focus:ring-blue-500',
    secondary: 'bg-gray-200 text-gray-900 hover:bg-gray-300 focus:ring-gray-500',
    success: 'bg-green-600 text-white hover:bg-green-700 focus:ring-green-500',
    warning: 'bg-yellow-600 text-white hover:bg-yellow-700 focus:ring-yellow-500',
    danger: 'bg-red-600 text-white hover:bg-red-700 focus:ring-red-500'
  };

  const sizeClasses = {
    sm: 'px-3 py-1.5 text-sm',
    md: 'px-4 py-2 text-sm',
    lg: 'px-6 py-3 text-base'
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`${baseClasses} ${variantClasses[variant]} ${sizeClasses[size]} ${disabled ? 'opacity-50 cursor-not-allowed' : ''} ${className}`}
    >
      {children}
    </button>
  );
};

const Badge = ({ 
  children, 
  variant = 'default',
  className = '' 
}: {
  children: React.ReactNode;
  variant?: 'default' | 'critical' | 'high' | 'medium' | 'low' | 'success';
  className?: string;
}) => {
  const variantClasses = {
    default: 'bg-gray-100 text-gray-800',
    critical: 'bg-red-100 text-red-800',
    high: 'bg-orange-100 text-orange-800',
    medium: 'bg-yellow-100 text-yellow-800',
    low: 'bg-blue-100 text-blue-800',
    success: 'bg-green-100 text-green-800'
  };

  return (
    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${variantClasses[variant]} ${className}`}>
      {children}
    </span>
  );
};

const SmartPurchaseRecommendations: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'dashboard' | 'recommendations' | 'alerts' | 'analytics' | 'settings'>('dashboard');
  const [loading, setLoading] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [filterSeverity, setFilterSeverity] = useState<string>('all');

  // Servicios - usando el nuevo servicio integrado
  const [purchaseService] = useState(() => new SmartPurchaseRecommendationsService());

  // Datos simulados para demostración
  const [products] = useState<Product[]>([
    {
      id: 'valve-001',
      name: 'Válvula de Compuerta 4"',
      category: 'valves',
      currentStock: 25,
      minStock: 20,
      maxStock: 100,
      unitPrice: 245.50,
      supplierId: 'supplier-001',
      leadTime: 14,
      lastPurchaseDate: '2024-10-15',
      consumptionHistory: generateSampleConsumptionHistory(),
      seasonalFactors: [
        { month: 1, factor: 1.2, trend: 'increasing' },
        { month: 6, factor: 0.8, trend: 'decreasing' }
      ],
      supplierPerformance: {
        supplierId: 'supplier-001',
        supplierName: 'ValvesCorp Industries',
        onTimeDeliveryRate: 0.92,
        qualityScore: 0.88,
        priceCompetitiveness: 0.85,
        reliability: 0.90,
        totalOrders: 45,
        averageLeadTime: 12,
        lastDeliveryDate: '2024-10-20'
      }
    },
    {
      id: 'pump-002',
      name: 'Bomba Centrífuga 5HP',
      category: 'pumps',
      currentStock: 8,
      minStock: 10,
      maxStock: 50,
      unitPrice: 1250.00,
      supplierId: 'supplier-002',
      leadTime: 21,
      lastPurchaseDate: '2024-09-30',
      consumptionHistory: generateSampleConsumptionHistory(),
      seasonalFactors: [
        { month: 3, factor: 1.5, trend: 'increasing' },
        { month: 9, factor: 0.9, trend: 'decreasing' }
      ],
      supplierPerformance: {
        supplierId: 'supplier-002',
        supplierName: 'HydroTech Solutions',
        onTimeDeliveryRate: 0.87,
        qualityScore: 0.94,
        priceCompetitiveness: 0.78,
        reliability: 0.85,
        totalOrders: 32,
        averageLeadTime: 19,
        lastDeliveryDate: '2024-10-05'
      }
    }
  ]);

  const [supplierPerformances] = useState<SupplierPerformance[]>([
    {
      supplierId: 'supplier-001',
      supplierName: 'ValvesCorp Industries',
      onTimeDeliveryRate: 0.92,
      qualityScore: 0.88,
      priceCompetitiveness: 0.85,
      reliability: 0.90,
      totalOrders: 45,
      averageLeadTime: 12,
      lastDeliveryDate: '2024-10-20'
    },
    {
      supplierId: 'supplier-002',
      supplierName: 'HydroTech Solutions',
      onTimeDeliveryRate: 0.87,
      qualityScore: 0.94,
      priceCompetitiveness: 0.78,
      reliability: 0.85,
      totalOrders: 32,
      averageLeadTime: 19,
      lastDeliveryDate: '2024-10-05'
    }
  ]);

  // Cargar datos iniciales
  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      // Usar el nuevo servicio que integra con las Edge Functions
      const dashboardData = await purchaseService.loadDashboardData(products, 'user-001');
      setDashboardData(dashboardData);
      toast.success('Datos cargados exitosamente desde el sistema inteligente');
    } catch (error) {
      toast.error('Error al cargar datos');
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const generateRecommendations = async () => {
    setLoading(true);
    try {
      const recommendations = await purchaseService.generateRecommendations(
        products,
        'user-001',
        {
          budget: 500000,
          urgency: 'medium',
          riskTolerance: 0.6,
          preferences: {
            preferredSuppliers: ['ValvesCorp Industries', 'HydroTech Solutions'],
            qualityThreshold: 0.8,
            priceRange: { min: 0, max: 1000000 }
          }
        }
      );
      
      if (dashboardData) {
        setDashboardData({
          ...dashboardData,
          recommendations
        });
      }
      
      toast.success(`${recommendations.length} recomendaciones generadas por el sistema inteligente`);
    } catch (error) {
      toast.error('Error al generar recomendaciones');
      console.error('Error generating recommendations:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleRecommendationAction = async (recommendationId: string, action: 'approve' | 'reject' | 'defer') => {
    try {
      // Simular acción sobre recomendación
      if (dashboardData) {
        const updatedRecommendations = dashboardData.recommendations.map(rec => 
          rec.id === recommendationId 
            ? { ...rec, status: action } 
            : rec
        );
        
        setDashboardData({
          ...dashboardData,
          recommendations: updatedRecommendations
        });
      }
      
      toast.success(`Recomendación ${action === 'approve' ? 'aprobada' : action === 'reject' ? 'rechazada' : 'diferida'}`);
    } catch (error) {
      toast.error('Error al procesar acción');
    }
  };

  const exportData = () => {
    if (!dashboardData) return;
    
    const dataToExport = {
      recommendations: dashboardData.recommendations,
      alerts: dashboardData.alerts,
      analytics: dashboardData.analytics,
      exportDate: new Date().toISOString()
    };
    
    const blob = new Blob([JSON.stringify(dataToExport, null, 2)], { 
      type: 'application/json' 
    });
    
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `purchase-recommendations-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
    
    toast.success('Datos exportados exitosamente');
  };

  const filteredRecommendations = dashboardData?.recommendations.filter(rec => {
    if (filterSeverity === 'all') return true;
    return rec.priority === filterSeverity;
  }) || [];

  const filteredAlerts = dashboardData?.alerts.filter(alert => {
    if (filterSeverity === 'all') return true;
    return alert.severity === filterSeverity;
  }) || [];

  return (
    <div className="min-h-screen bg-gray-50">
      <Toaster position="top-right" />
      
      {/* Header */}
      <header className="bg-white shadow-sm border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            <div className="flex items-center">
              <Brain className="h-8 w-8 text-blue-600 mr-3" />
              <h1 className="text-xl font-bold text-gray-900">
                Sistema de Recomendaciones Inteligentes de Compra
              </h1>
            </div>
            
            <div className="flex items-center space-x-4">
              {dashboardData && (
                <div className="flex items-center space-x-2 text-sm text-gray-600">
                  <Bell className="h-4 w-4" />
                  <Badge variant={dashboardData.alerts.length > 0 ? 'high' : 'success'}>
                    {dashboardData.alerts.length} alertas
                  </Badge>
                </div>
              )}
              
              <Button onClick={exportData} variant="secondary" size="sm">
                <Download className="h-4 w-4 mr-2" />
                Exportar
              </Button>
              
              <Button 
                onClick={loadDashboardData} 
                variant="secondary" 
                size="sm"
                disabled={loading}
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Actualizar
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation Tabs */}
      <nav className="bg-white border-b">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex space-x-8">
            {[
              { id: 'dashboard', label: 'Dashboard', icon: BarChart3 },
              { id: 'recommendations', label: 'Recomendaciones', icon: Target },
              { id: 'alerts', label: 'Alertas', icon: AlertTriangle },
              { id: 'analytics', label: 'Analytics', icon: TrendingUp },
              { id: 'settings', label: 'Configuración', icon: Settings }
            ].map(({ id, label, icon: Icon }) => (
              <button
                key={id}
                onClick={() => setActiveTab(id as any)}
                className={`py-4 px-1 border-b-2 font-medium text-sm flex items-center space-x-2 ${
                  activeTab === id
                    ? 'border-blue-500 text-blue-600'
                    : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{label}</span>
              </button>
            ))}
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            {/* Métricas principales */}
            {dashboardData && (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <Card>
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <DollarSign className="h-8 w-8 text-green-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-500">Valor Stock Actual</p>
                      <p className="text-2xl font-bold text-gray-900">
                        ${dashboardData.realTimeMetrics.currentStockValue.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </Card>

                <Card>
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <TrendingUp className="h-8 w-8 text-blue-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-500">Demanda Predicha</p>
                      <p className="text-2xl font-bold text-gray-900">
                        ${dashboardData.realTimeMetrics.predictedDemand.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </Card>

                <Card>
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <Zap className="h-8 w-8 text-yellow-600" />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-500">Ahorro Potencial</p>
                      <p className="text-2xl font-bold text-gray-900">
                        ${dashboardData.realTimeMetrics.potentialSavings.toLocaleString()}
                      </p>
                    </div>
                  </div>
                </Card>

                <Card>
                  <div className="flex items-center">
                    <div className="flex-shrink-0">
                      <CheckCircle className={`h-8 w-8 ${
                        dashboardData.realTimeMetrics.riskLevel === 'low' ? 'text-green-600' : 
                        dashboardData.realTimeMetrics.riskLevel === 'medium' ? 'text-yellow-600' : 'text-red-600'
                      }`} />
                    </div>
                    <div className="ml-4">
                      <p className="text-sm font-medium text-gray-500">Nivel de Riesgo</p>
                      <p className="text-2xl font-bold text-gray-900 capitalize">
                        {dashboardData.realTimeMetrics.riskLevel}
                      </p>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {/* Resumen de recomendaciones críticas */}
            {dashboardData && (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Recomendaciones Críticas
                  </h3>
                  <div className="space-y-3">
                    {dashboardData.recommendations
                      .filter(r => r.priority === 'critical')
                      .slice(0, 3)
                      .map(recommendation => (
                        <div key={recommendation.id} className="border rounded-lg p-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium text-sm">{recommendation.productName}</p>
                              <p className="text-xs text-gray-600">{recommendation.reasoning}</p>
                            </div>
                            <Badge variant="critical">{recommendation.priority}</Badge>
                          </div>
                          <div className="mt-2 flex justify-between items-center text-xs text-gray-500">
                            <span>Ahorro: ${recommendation.potentialSavings.toLocaleString()}</span>
                            <span>Confianza: {(recommendation.confidence * 100).toFixed(0)}%</span>
                          </div>
                        </div>
                      ))}
                  </div>
                </Card>

                <Card>
                  <h3 className="text-lg font-medium text-gray-900 mb-4">
                    Alertas Activas
                  </h3>
                  <div className="space-y-3">
                    {dashboardData.alerts
                      .filter(a => a.severity === 'critical' || a.severity === 'high')
                      .slice(0, 3)
                      .map(alert => (
                        <div key={alert.id} className="border rounded-lg p-3">
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-medium text-sm">{alert.title}</p>
                              <p className="text-xs text-gray-600">{alert.description}</p>
                            </div>
                            <Badge variant={alert.severity as any}>{alert.severity}</Badge>
                          </div>
                          <div className="mt-2 flex justify-between items-center text-xs text-gray-500">
                            <span>Ahorro: ${alert.potentialSavings.toLocaleString()}</span>
                            <span>Expira: {new Date(alert.expiresAt).toLocaleDateString()}</span>
                          </div>
                        </div>
                      ))}
                  </div>
                </Card>
              </div>
            )}
          </div>
        )}

        {activeTab === 'recommendations' && (
          <div className="space-y-6">
            {/* Filtros */}
            <Card>
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-medium text-gray-900">
                  Recomendaciones de Compra ({filteredRecommendations.length})
                </h2>
                <div className="flex space-x-2">
                  <select
                    value={filterSeverity}
                    onChange={(e) => setFilterSeverity(e.target.value)}
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                  >
                    <option value="all">Todas las prioridades</option>
                    <option value="critical">Críticas</option>
                    <option value="high">Altas</option>
                    <option value="medium">Medias</option>
                    <option value="low">Bajas</option>
                  </select>
                  
                  <Button onClick={generateRecommendations} disabled={loading}>
                    <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                    Generar Nuevas
                  </Button>
                </div>
              </div>
            </Card>

            {/* Lista de recomendaciones */}
            <div className="space-y-4">
              {filteredRecommendations.map(recommendation => (
                <Card key={recommendation.id}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-lg font-medium text-gray-900">
                          {recommendation.productName}
                        </h3>
                        <Badge variant={recommendation.priority as any}>
                          {recommendation.priority}
                        </Badge>
                        <Badge variant="default">
                          {recommendation.recommendationType}
                        </Badge>
                      </div>
                      
                      <p className="text-sm text-gray-600 mt-2">{recommendation.reasoning}</p>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-4 text-sm">
                        <div>
                          <p className="font-medium text-gray-700">Cantidad Sugerida</p>
                          <p className="text-gray-900">{recommendation.suggestedQuantity} unidades</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-700">Costo Estimado</p>
                          <p className="text-gray-900">${recommendation.estimatedCost.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-700">Ahorro Potencial</p>
                          <p className="text-green-600">${recommendation.potentialSavings.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-700">Confianza</p>
                          <p className="text-gray-900">{(recommendation.confidence * 100).toFixed(0)}%</p>
                        </div>
                      </div>
                      
                      <div className="mt-4">
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Proveedor:</span> {recommendation.suggestedSupplier}
                        </p>
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Timing Óptimo:</span> {recommendation.suggestedTiming}
                        </p>
                        <p className="text-sm text-gray-700">
                          <span className="font-medium">Deadline:</span> {recommendation.deadline}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex space-x-2 ml-4">
                      <Button
                        onClick={() => handleRecommendationAction(recommendation.id, 'approve')}
                        variant="success"
                        size="sm"
                      >
                        Aprobar
                      </Button>
                      <Button
                        onClick={() => handleRecommendationAction(recommendation.id, 'defer')}
                        variant="warning"
                        size="sm"
                      >
                        Diferir
                      </Button>
                      <Button
                        onClick={() => handleRecommendationAction(recommendation.id, 'reject')}
                        variant="danger"
                        size="sm"
                      >
                        Rechazar
                      </Button>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'alerts' && (
          <div className="space-y-6">
            <Card>
              <div className="flex justify-between items-center">
                <h2 className="text-lg font-medium text-gray-900">
                  Alertas y Oportunidades ({filteredAlerts.length})
                </h2>
                <div className="flex space-x-2">
                  <select
                    value={filterSeverity}
                    onChange={(e) => setFilterSeverity(e.target.value)}
                    className="border border-gray-300 rounded-md px-3 py-2 text-sm"
                  >
                    <option value="all">Todas las severidades</option>
                    <option value="critical">Críticas</option>
                    <option value="high">Altas</option>
                    <option value="medium">Medias</option>
                    <option value="low">Bajas</option>
                  </select>
                </div>
              </div>
            </Card>

            <div className="space-y-4">
              {filteredAlerts.map(alert => (
                <Card key={alert.id}>
                  <div className="flex justify-between items-start">
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <AlertTriangle className={`h-5 w-5 ${
                          alert.severity === 'critical' ? 'text-red-500' :
                          alert.severity === 'high' ? 'text-orange-500' :
                          alert.severity === 'medium' ? 'text-yellow-500' : 'text-blue-500'
                        }`} />
                        <h3 className="text-lg font-medium text-gray-900">{alert.title}</h3>
                        <Badge variant={alert.severity as any}>{alert.severity}</Badge>
                      </div>
                      
                      <p className="text-sm text-gray-600 mt-2">{alert.description}</p>
                      
                      <div className="mt-4">
                        <p className="text-sm font-medium text-gray-700 mb-2">Acciones Recomendadas:</p>
                        <ul className="text-sm text-gray-600 space-y-1">
                          {alert.recommendedActions.map((action, index) => (
                            <li key={index} className="flex items-start">
                              <span className="mr-2">•</span>
                              <span>{action}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      <div className="grid grid-cols-2 gap-4 mt-4 text-sm">
                        <div>
                          <p className="font-medium text-gray-700">Ahorro Potencial</p>
                          <p className="text-green-600">${alert.potentialSavings.toLocaleString()}</p>
                        </div>
                        <div>
                          <p className="font-medium text-gray-700">Expira</p>
                          <p className="text-gray-900">{new Date(alert.expiresAt).toLocaleDateString()}</p>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex space-x-2 ml-4">
                      {alert.actionable && (
                        <Button variant="primary" size="sm">
                          Tomar Acción
                        </Button>
                      )}
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        )}

        {activeTab === 'analytics' && dashboardData && (
          <div className="space-y-6">
            <Card>
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Analytics del Sistema
              </h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <div className="text-center">
                  <p className="text-3xl font-bold text-blue-600">{dashboardData.analytics.totalRecommendations}</p>
                  <p className="text-sm text-gray-600">Total Recomendaciones</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-green-600">
                    {(dashboardData.analytics.accuracy * 100).toFixed(1)}%
                  </p>
                  <p className="text-sm text-gray-600">Precisión</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-yellow-600">
                    ${dashboardData.analytics.savingsGenerated.toLocaleString()}
                  </p>
                  <p className="text-sm text-gray-600">Ahorros Generados</p>
                </div>
                <div className="text-center">
                  <p className="text-3xl font-bold text-purple-600">
                    {(dashboardData.analytics.efficiency * 100).toFixed(0)}%
                  </p>
                  <p className="text-sm text-gray-600">Eficiencia</p>
                </div>
              </div>
            </Card>

            <Card>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Tendencias Identificadas
              </h3>
              <div className="space-y-3">
                {dashboardData.analytics.trendingPatterns.map((pattern, index) => (
                  <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div>
                      <p className="font-medium text-sm">{pattern.pattern}</p>
                      <p className="text-xs text-gray-600">
                        Frecuencia: {(pattern.frequency * 100).toFixed(0)}% | 
                        Impacto: {pattern.impact}
                      </p>
                    </div>
                    <Badge variant={pattern.confidence > 0.8 ? 'success' : 'medium'}>
                      {(pattern.confidence * 100).toFixed(0)}% confianza
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>

            <Card>
              <h3 className="text-lg font-medium text-gray-900 mb-4">
                Métricas de Rendimiento
              </h3>
              <div className="space-y-3">
                {dashboardData.analytics.performanceMetrics.map((metric, index) => (
                  <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <p className="font-medium text-sm">{metric.metric}</p>
                      <p className="text-xs text-gray-600">
                        Actual: {typeof metric.value === 'number' && metric.value <= 1 ? 
                          `${(metric.value * 100).toFixed(1)}%` : 
                          metric.value.toLocaleString()} | 
                        Objetivo: {typeof metric.target === 'number' && metric.target <= 1 ? 
                          `${(metric.target * 100).toFixed(1)}%` : 
                          metric.target.toLocaleString()}
                      </p>
                    </div>
                    <Badge 
                      variant={
                        metric.status === 'excellent' ? 'success' :
                        metric.status === 'good' ? 'medium' : 'low'
                      }
                    >
                      {metric.status}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        )}

        {activeTab === 'settings' && (
          <div className="space-y-6">
            <Card>
              <h2 className="text-lg font-medium text-gray-900 mb-4">
                Configuración del Sistema
              </h2>
              
              <div className="space-y-6">
                <div>
                  <h3 className="text-md font-medium text-gray-900 mb-3">
                    Configuración de Recomendaciones
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Umbral de Confianza Mínimo
                      </label>
                      <input
                        type="range"
                        min="0.1"
                        max="1"
                        step="0.1"
                        defaultValue="0.6"
                        className="w-full"
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        Solo mostrar recomendaciones con confianza superior al 60%
                      </p>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Algoritmos Activos
                      </label>
                      <div className="space-y-2">
                        {[
                          { id: 'collaborative', label: 'Algoritmo Colaborativo' },
                          { id: 'content_based', label: 'Basado en Contenido' },
                          { id: 'predictive', label: 'Predictivo (ML)' },
                          { id: 'optimization', label: 'Optimización' }
                        ].map(algorithm => (
                          <label key={algorithm.id} className="flex items-center">
                            <input
                              type="checkbox"
                              defaultChecked
                              className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                            />
                            <span className="ml-2 text-sm text-gray-700">{algorithm.label}</span>
                          </label>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <h3 className="text-md font-medium text-gray-900 mb-3">
                    Configuración de Alertas
                  </h3>
                  <div className="space-y-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Frecuencia de Monitoreo
                      </label>
                      <select className="border border-gray-300 rounded-md px-3 py-2 text-sm">
                        <option value="hourly">Cada hora</option>
                        <option value="daily" selected>Diario</option>
                        <option value="weekly">Semanal</option>
                      </select>
                    </div>
                    
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Notificaciones por Email
                      </label>
                      <label className="flex items-center">
                        <input
                          type="checkbox"
                          defaultChecked
                          className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                        />
                        <span className="ml-2 text-sm text-gray-700">
                          Recibir alertas críticas por email
                        </span>
                      </label>
                    </div>
                  </div>
                </div>

                <div className="pt-4">
                  <Button variant="primary">
                    Guardar Configuración
                  </Button>
                </div>
              </div>
            </Card>
          </div>
        )}
      </main>
    </div>
  );
};

// Funciones auxiliares para generar datos de demostración
function generateSampleConsumptionHistory() {
  const history = [];
  for (let i = 30; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    history.push({
      date: date.toISOString().split('T')[0],
      quantity: Math.floor(Math.random() * 50) + 10,
      unitPrice: 200 + Math.random() * 100,
      totalCost: 0,
      reason: 'consumo',
      seasonality: 1 + (Math.random() - 0.5) * 0.2
    });
  }
  return history.map(record => ({
    ...record,
    totalCost: record.quantity * record.unitPrice
  }));
}

async function generateMockRecommendations(): Promise<PurchaseRecommendation[]> {
  return [
    {
      id: 'rec-001',
      productId: 'valve-001',
      productName: 'Válvula de Compuerta 4"',
      recommendationType: 'quantity',
      priority: 'critical',
      confidence: 0.92,
      reasoning: 'Stock actual por debajo del mínimo. Demanda creciente detectada en los últimos 7 días.',
      suggestedQuantity: 50,
      suggestedTiming: '2024-11-10',
      suggestedSupplier: 'ValvesCorp Industries',
      estimatedCost: 12275,
      potentialSavings: 1850,
      risk: 'low',
      actionRequired: true,
      deadline: '2024-11-05',
      impact: {
        costSavings: 1850,
        riskReduction: 0.15,
        efficiencyGain: 0.12,
        roi: 0.25
      }
    },
    {
      id: 'rec-002',
      productId: 'pump-002',
      productName: 'Bomba Centrífuga 5HP',
      recommendationType: 'timing',
      priority: 'high',
      confidence: 0.85,
      reasoning: 'Tendencia descendente de precios identificada. Esperar 14 días para mejor precio.',
      suggestedQuantity: 12,
      suggestedTiming: '2024-11-20',
      suggestedSupplier: 'HydroTech Solutions',
      estimatedCost: 15000,
      potentialSavings: 2250,
      risk: 'medium',
      actionRequired: true,
      deadline: '2024-11-15',
      impact: {
        costSavings: 2250,
        riskReduction: 0.08,
        efficiencyGain: 0.10,
        roi: 0.22
      }
    }
  ];
}

async function generateMockAlerts(): Promise<OpportunityAlert[]> {
  return [
    {
      id: 'alert-001',
      type: 'price_drops',
      title: 'Caída de Precio Detectada: Válvula de Compuerta 4"',
      description: 'Precio ha caído 8.5% en el último período. Oportunidad de compra inmediata.',
      severity: 'high',
      actionable: true,
      expiresAt: '2024-11-10',
      potentialSavings: 1200,
      affectedProducts: ['valve-001'],
      recommendedActions: [
        'Evaluar compra inmediata de Válvula de Compuerta 4"',
        'Comparar con precios de proveedores alternativos',
        'Considerar aumentar cantidad solicitada'
      ]
    },
    {
      id: 'alert-002',
      type: 'bulk_discounts',
      title: 'Oportunidad de Descuento por Volumen: Bomba Centrífuga 5HP',
      description: 'Aumentando pedidos a 15 unidades adicionales se puede obtener 12% de descuento.',
      severity: 'medium',
      actionable: true,
      expiresAt: '2024-11-30',
      potentialSavings: 2250,
      affectedProducts: ['pump-002'],
      recommendedActions: [
        'Evaluar consolidación de pedidos: 15 unidades adicionales',
        'Negociar descuentos por volumen con proveedor actual'
      ]
    }
  ];
}

async function generateMockPredictions(): Promise<DemandPrediction[]> {
  return [
    {
      productId: 'valve-001',
      predictedDemand: [
        {
          date: '2024-11-05',
          predictedQuantity: 15,
          confidence: 0.89,
          minQuantity: 12,
          maxQuantity: 18,
          factors: ['Tendencia creciente', 'Stock bajo']
        }
      ],
      confidence: 0.89,
      modelAccuracy: 0.87,
      factors: [
        {
          name: 'Trend',
          impact: 0.8,
          direction: 'positive',
          importance: 0.8
        }
      ],
      recommendations: ['Incrementar stock gradualmente debido a demanda creciente']
    }
  ];
}

export default SmartPurchaseRecommendations;
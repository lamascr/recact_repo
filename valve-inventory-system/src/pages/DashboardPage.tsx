import React, { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import {
  Package, AlertTriangle, TrendingUp, MapPin, Activity, BarChart3,
  PieChart, LineChart, AlertCircle, DollarSign, Warehouse, ShoppingCart,
  TrendingDown, Maximize, Minimize, Settings, Download, Share2, Sun,
  Moon, Grid3X3, Filter, RefreshCw, Bell, Target, Zap, Eye
} from 'lucide-react';
import {
  ResponsiveContainer, LineChart as RechartsLineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, BarChart as RechartsBarChart, Bar, PieChart as RechartsPieChart,
  Cell, Pie, AreaChart, Area, ScatterChart, Scatter, RadarChart, PolarGrid,
  PolarAngleAxis, PolarRadiusAxis, Radar, FunnelChart, Funnel, LabelList
} from 'recharts';

// Componentes del dashboard
import { KPIMetrics } from '../components/dashboard/KPIMetrics';
import { AlertsPanel } from '../components/dashboard/AlertsPanel';
import { StockChart, TrendsChart, SalesTrendsChart } from '../components/dashboard/Charts';

// Tipos
import { 
  Product, 
  Widget, 
  Alert, 
  Insight, 
  Prediction, 
  Analytics, 
  AvailableWidget,
  THEME_COLORS,
  CHART_COLORS 
} from '../types/dashboard';

export default function DashboardPage() {
  // Estados principales
  const [products, setProducts] = useState<Product[]>([]);
  const [widgets, setWidgets] = useState<Widget[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [predictions, setPredictions] = useState<Prediction[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [isDragging, setIsDragging] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Configuraciones
  const [analytics, setAnalytics] = useState({
    totalProducts: 0,
    totalValue: 0,
    criticalStock: 0,
    outOfStock: 0,
    avgStock: 0,
    categoryData: []
  });

  const [historicalData, setHistoricalData] = useState<any[]>([]);
  const [selectedTimeRange, setSelectedTimeRange] = useState('30d');

  // Widgets disponibles - optimizados con tipos
  const availableWidgets: AvailableWidget[] = [
    { id: 'kpi-metrics', title: 'KPIs Principales', size: 'large', icon: Target },
    { id: 'stock-chart', title: 'Stock por Categoría', size: 'medium', icon: Target },
    { id: 'top-products', title: 'Top 10 Productos', size: 'medium', icon: Target },
    { id: 'low-stock', title: 'Productos Stock Bajo', size: 'small', icon: Target },
    { id: 'sales-trends', title: 'Tendencias de Ventas', size: 'large', icon: Target },
    { id: 'alerts-panel', title: 'Panel de Alertas', size: 'medium', icon: Target },
    { id: 'predictions', title: 'Predicciones IA', size: 'large', icon: Zap },
    { id: 'performance-zones', title: 'Performance por Zona', size: 'medium', icon: Target },
    { id: 'profitability', title: 'Análisis de Rentabilidad', size: 'medium', icon: Target },
    { id: 'heatmap', title: 'Mapa de Calor', size: 'large', icon: Target },
    { id: 'radar-chart', title: 'Radar de Métricas', size: 'medium', icon: Target },
    { id: 'funnel-chart', title: 'Embudo de Conversión', size: 'medium', icon: Target }
  ];

  // Inicializar
  useEffect(() => {
    loadDashboardData();
    loadUserLayout();
  }, []);

  const loadDashboardData = async () => {
    try {
      setRefreshing(true);
      
      // Cargar datos básicos
      const { data: productsData, error } = await supabase
        .from('products')
        .select('*');

      if (error) throw error;

      setProducts(productsData || []);
      calculateAnalytics(productsData || []);

      // Cargar insights
      await loadInsights();

      // Cargar predicciones
      await loadPredictions();

      // Cargar alertas
      await loadAlerts();

    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const calculateAnalytics = (products: Product[]) => {
    const totalProducts = products.length;
    const totalValue = products.reduce((sum, p) => sum + (p.stock * p.price), 0);
    const criticalStock = products.filter(p => p.stock <= p.minimum_stock).length;
    const outOfStock = products.filter(p => p.stock === 0).length;
    const avgStock = totalProducts > 0 ? products.reduce((sum, p) => sum + p.stock, 0) / totalProducts : 0;

    // Datos por categoría
    const categoryMap = new Map<string, number>();
    products.forEach(product => {
      const category = product.category || 'Sin Categoría';
      categoryMap.set(category, (categoryMap.get(category) || 0) + product.stock);
    });

    const categoryData = Array.from(categoryMap.entries()).map(([name, value]) => ({
      name,
      value
    }));

    setAnalytics({
      totalProducts,
      totalValue,
      criticalStock,
      outOfStock,
      avgStock,
      categoryData
    });
  };

  const loadInsights = async () => {
    try {
      const response = await fetch('https://ihxondlqswejvynileap.supabase.co/functions/v1/generate-insights', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        },
        body: JSON.stringify({
          analysis_type: 'comprehensive',
          time_range: selectedTimeRange
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success) {
          setInsights(data.insights);
        }
      }
    } catch (error) {
      console.error('Error loading insights:', error);
    }
  };

  const loadPredictions = async () => {
    try {
      const { data, error } = await supabase
        .from('predictions')
        .select('*')
        .order('prediction_date', { ascending: true })
        .limit(50);

      if (error) throw error;

      setPredictions(data || []);
    } catch (error) {
      console.error('Error loading predictions:', error);
    }
  };

  const loadAlerts = async () => {
    try {
      const { data, error } = await supabase
        .from('alerts')
        .select('*')
        .order('created_at', { ascending: false })
        .limit(20);

      if (error) throw error;

      setAlerts(data || []);
    } catch (error) {
      console.error('Error loading alerts:', error);
    }
  };

  const loadUserLayout = async () => {
    try {
      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) return;

      const response = await fetch('https://ihxondlqswejvynileap.supabase.co/functions/v1/update-dashboard-layout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        },
        body: JSON.stringify({
          action: 'get_default',
          user_id: userId
        })
      });

      if (response.ok) {
        const data = await response.json();
        if (data.success && data.default_layout) {
          setWidgets(data.default_layout.layout_config.widgets || []);
        } else {
          // Layout por defecto
          setWidgets([
            { id: '1', type: 'kpi-metrics', title: 'KPIs Principales', position: { x: 0, y: 0, w: 6, h: 3 }, config: {} },
            { id: '2', type: 'stock-chart', title: 'Stock por Categoría', position: { x: 6, y: 0, w: 6, h: 3 }, config: {} },
            { id: '3', type: 'top-products', title: 'Top 10 Productos', position: { x: 0, y: 3, w: 4, h: 4 }, config: {} },
            { id: '4', type: 'low-stock', title: 'Stock Bajo', position: { x: 4, y: 3, w: 4, h: 4 }, config: {} },
            { id: '5', type: 'sales-trends', title: 'Tendencias', position: { x: 8, y: 3, w: 4, h: 4 }, config: {} }
          ]);
        }
      }
    } catch (error) {
      console.error('Error loading user layout:', error);
    }
  };

  const saveUserLayout = async () => {
    try {
      const userId = (await supabase.auth.getUser()).data.user?.id;
      if (!userId) return;

      await fetch('https://ihxondlqswejvynileap.supabase.co/functions/v1/update-dashboard-layout', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${(await supabase.auth.getSession()).data.session?.access_token}`
        },
        body: JSON.stringify({
          action: 'save',
          user_id: userId,
          layout_name: 'Mi Dashboard',
          layout_config: { widgets }
        })
      });
    } catch (error) {
      console.error('Error saving user layout:', error);
    }
  };

  // Componentes de Widgets

  const KPIMetricsWidget = ({ config }: { config: any }) => (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 h-full">
      <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-slate-700' : 'bg-white'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-300' : 'text-gray-600'}`}>Total Productos</p>
            <p className="text-2xl font-bold">{analytics.totalProducts}</p>
          </div>
          <Package className="h-8 w-8 text-blue-500" />
        </div>
      </div>
      
      <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-slate-700' : 'bg-white'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-300' : 'text-gray-600'}`}>Valor Total</p>
            <p className="text-2xl font-bold">${analytics.totalValue.toLocaleString()}</p>
          </div>
          <DollarSign className="h-8 w-8 text-green-500" />
        </div>
      </div>

      <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-slate-700' : 'bg-white'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-300' : 'text-gray-600'}`}>Stock Crítico</p>
            <p className="text-2xl font-bold text-red-500">{analytics.criticalStock}</p>
          </div>
          <AlertTriangle className="h-8 w-8 text-red-500" />
        </div>
      </div>

      <div className={`p-4 rounded-lg ${theme === 'dark' ? 'bg-slate-700' : 'bg-white'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'}`}>
        <div className="flex items-center justify-between">
          <div>
            <p className={`text-sm ${theme === 'dark' ? 'text-slate-300' : 'text-gray-600'}`}>Promedio Stock</p>
            <p className="text-2xl font-bold">{Math.round(analytics.avgStock)}</p>
          </div>
          <Warehouse className="h-8 w-8 text-purple-500" />
        </div>
      </div>
    </div>
  );

  const StockChartWidget = ({ config }: { config: any }) => (
    <div className="h-full">
      <ResponsiveContainer width="100%" height="100%">
        <RechartsPieChart>
          <Pie
            data={analytics.categoryData}
            cx="50%"
            cy="50%"
            innerRadius={40}
            outerRadius={80}
            dataKey="value"
            label={({ name, percent }: { name: string; percent: number }) => `${name} ${(percent * 100).toFixed(0)}%`}
          >
            {analytics.categoryData.map((entry, index) => (
              <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
            ))}
          </Pie>
          <Tooltip />
        </RechartsPieChart>
      </ResponsiveContainer>
    </div>
  );

  const TopProductsWidget = ({ config }: { config: any }) => {
    const topProducts = products
      .sort((a, b) => (b.stock * b.price) - (a.stock * a.price))
      .slice(0, 10);

    return (
      <div className="space-y-2">
        {topProducts.map((product, index) => (
          <div key={product.id} className={`flex items-center justify-between p-2 rounded ${theme === 'dark' ? 'bg-slate-600' : 'bg-gray-50'}`}>
            <div className="flex items-center space-x-2">
              <span className="text-sm font-medium">{index + 1}.</span>
              <span className="text-sm font-medium">{product.name}</span>
            </div>
            <span className="text-sm text-gray-500">${(product.stock * product.price).toLocaleString()}</span>
          </div>
        ))}
      </div>
    );
  };

  const LowStockWidget = ({ config }: { config: any }) => {
    const lowStockProducts = products.filter(p => p.stock <= p.minimum_stock).slice(0, 8);

    return (
      <div className="space-y-2">
        {lowStockProducts.map((product) => (
          <div key={product.id} className={`flex items-center justify-between p-2 rounded ${theme === 'dark' ? 'bg-slate-600' : 'bg-red-50'}`}>
            <span className="text-sm font-medium">{product.name}</span>
            <span className={`text-sm font-bold ${theme === 'dark' ? 'text-red-400' : 'text-red-600'}`}>
              {product.stock}/{product.minimum_stock}
            </span>
          </div>
        ))}
        {lowStockProducts.length === 0 && (
          <div className="text-center py-8 text-gray-500">
            <Eye className="h-8 w-8 mx-auto mb-2" />
            <p>No hay productos con stock bajo</p>
          </div>
        )}
      </div>
    );
  };

  const SalesTrendsWidget = ({ config }: { config: any }) => {
    // Generar datos simulados de tendencias
    const trendData = Array.from({ length: 12 }, (_, i) => ({
      month: new Date(Date.now() - (11 - i) * 30 * 24 * 60 * 60 * 1000).toLocaleDateString('es', { month: 'short' }),
      ventas: Math.floor(Math.random() * 10000) + 5000,
      compras: Math.floor(Math.random() * 8000) + 3000
    }));

    return (
      <div className="h-full">
        <ResponsiveContainer width="100%" height="100%">
          <RechartsLineChart data={trendData}>
            <CartesianGrid strokeDasharray="3 3" />
            <XAxis dataKey="month" />
            <YAxis />
            <Tooltip formatter={(value: any) => [`$${Number(value).toLocaleString()}`, '']} />
            <Line type="monotone" dataKey="ventas" stroke="#3B82F6" strokeWidth={2} />
            <Line type="monotone" dataKey="compras" stroke="#10B981" strokeWidth={2} />
          </RechartsLineChart>
        </ResponsiveContainer>
      </div>
    );
  };

  const AlertsWidget = ({ config }: { config: any }) => (
    <div className="space-y-2 max-h-80 overflow-y-auto">
      {alerts.slice(0, 10).map((alert) => (
        <div key={alert.id} className={`p-3 rounded border-l-4 ${
          alert.severity === 'high' ? 'border-red-500 bg-red-50' :
          alert.severity === 'medium' ? 'border-yellow-500 bg-yellow-50' :
          'border-blue-500 bg-blue-50'
        }`}>
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <h4 className="font-medium text-sm">{alert.title}</h4>
              <p className="text-xs text-gray-600 mt-1">{alert.message}</p>
            </div>
            <span className="text-xs text-gray-500">
              {new Date(alert.created_at).toLocaleDateString('es')}
            </span>
          </div>
        </div>
      ))}
    </div>
  );

  const PredictionsWidget = ({ config }: { config: any }) => {
    const predictionData = predictions.slice(0, 10).map(p => ({
      producto: `Producto ${p.product_id.substring(0, 8)}...`,
      prediccion: p.predicted_value,
      confianza: p.confidence_level * 100,
      fecha: new Date(p.prediction_date).toLocaleDateString('es')
    }));

    return (
      <div className="space-y-2">
        {predictionData.map((pred, index) => (
          <div key={index} className={`p-3 rounded ${theme === 'dark' ? 'bg-slate-700' : 'bg-gray-50'}`}>
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">{pred.producto}</span>
              <span className="text-sm text-gray-500">{pred.fecha}</span>
            </div>
            <div className="flex justify-between items-center mt-1">
              <span className="text-lg font-bold">${pred.prediccion.toLocaleString()}</span>
              <span className={`text-sm px-2 py-1 rounded ${
                pred.confianza > 80 ? 'bg-green-100 text-green-800' :
                pred.confianza > 60 ? 'bg-yellow-100 text-yellow-800' :
                'bg-red-100 text-red-800'
              }`}>
                {pred.confianza.toFixed(0)}% confianza
              </span>
            </div>
          </div>
        ))}
      </div>
    );
  };

  const HeatmapWidget = ({ config }: { config: any }) => {
    const heatmapData = products.map((product, index) => ({
      x: index % 7,
      y: Math.floor(index / 7),
      z: product.stock,
      name: product.name,
      stock: product.stock
    }));

    return (
      <div className="grid grid-cols-7 gap-1 h-full p-4">
        {heatmapData.map((cell, index) => {
          const intensity = Math.min(cell.z / Math.max(...products.map(p => p.stock)), 1);
          const color = `rgba(59, 130, 246, ${intensity})`;
          
          return (
            <div
              key={index}
              className="aspect-square rounded flex items-center justify-center text-xs text-white font-medium cursor-pointer hover:scale-105 transition-transform"
              style={{ backgroundColor: color }}
              title={`${cell.name}: ${cell.stock} unidades`}
            >
              {cell.stock}
            </div>
          );
        })}
      </div>
    );
  };

  const RadarWidget = ({ config }: { config: any }) => {
    const radarData = [
      { metric: 'Stock Total', value: (analytics.totalProducts / 1000) * 100, fullMark: 100 },
      { metric: 'Valor', value: (analytics.totalValue / 100000) * 100, fullMark: 100 },
      { metric: 'Stock Crítico', value: (analytics.criticalStock / 100) * 100, fullMark: 100 },
      { metric: 'Categorías', value: (analytics.categoryData.length / 10) * 100, fullMark: 100 },
      { metric: 'Alertas', value: (alerts.length / 20) * 100, fullMark: 100 },
      { metric: 'Predicciones', value: (predictions.length / 50) * 100, fullMark: 100 }
    ];

    return (
      <div className="h-full">
        <ResponsiveContainer width="100%" height="100%">
          <RadarChart data={radarData}>
            <PolarGrid />
            <PolarAngleAxis dataKey="metric" />
            <PolarRadiusAxis />
            <Radar
              name="Métricas"
              dataKey="value"
              stroke="#3B82F6"
              fill="#3B82F6"
              fillOpacity={0.3}
            />
          </RadarChart>
        </ResponsiveContainer>
      </div>
    );
  };

  const InsightsWidget = ({ config }: { config: any }) => (
    <div className="space-y-3">
      {insights.slice(0, 5).map((insight, index) => (
        <div key={index} className={`p-3 rounded-lg border-l-4 ${
          insight.severity === 'high' ? 'border-red-500 bg-red-50' :
          insight.severity === 'medium' ? 'border-yellow-500 bg-yellow-50' :
          insight.severity === 'info' ? 'border-blue-500 bg-blue-50' :
          'border-green-500 bg-green-50'
        }`}>
          <div className="flex justify-between items-start">
            <div className="flex-1">
              <h4 className="font-semibold text-sm">{insight.title}</h4>
              <p className="text-xs text-gray-600 mt-1">{insight.message}</p>
              {insight.recommendation && (
                <p className="text-xs text-blue-600 mt-2 font-medium">{insight.recommendation}</p>
              )}
            </div>
            <div className="flex flex-col items-end">
              <span className={`text-xs px-2 py-1 rounded ${
                insight.severity === 'high' ? 'bg-red-200 text-red-800' :
                insight.severity === 'medium' ? 'bg-yellow-200 text-yellow-800' :
                'bg-blue-200 text-blue-800'
              }`}>
                {insight.severity}
              </span>
              <span className="text-xs text-gray-500 mt-1">
                Impact: {insight.impact_score}
              </span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );

  // Renderizar widget según tipo
  const renderWidget = (widget: Widget) => {
    const commonProps = { config: widget.config };

    switch (widget.type) {
      case 'kpi-metrics':
        return <KPIMetricsWidget {...commonProps} />;
      case 'stock-chart':
        return <StockChartWidget {...commonProps} />;
      case 'top-products':
        return <TopProductsWidget {...commonProps} />;
      case 'low-stock':
        return <LowStockWidget {...commonProps} />;
      case 'sales-trends':
        return <SalesTrendsWidget {...commonProps} />;
      case 'alerts-panel':
        return <AlertsWidget {...commonProps} />;
      case 'predictions':
        return <PredictionsWidget {...commonProps} />;
      case 'heatmap':
        return <HeatmapWidget {...commonProps} />;
      case 'radar-chart':
        return <RadarWidget {...commonProps} />;
      default:
        return <InsightsWidget {...commonProps} />;
    }
  };

  const handleWidgetMove = (widgetId: string, newPosition: any) => {
    setWidgets(prev => prev.map(w => 
      w.id === widgetId ? { ...w, position: newPosition } : w
    ));
  };

  const handleWidgetResize = (widgetId: string, newSize: any) => {
    setWidgets(prev => prev.map(w => 
      w.id === widgetId ? { ...w, position: { ...w.position, ...newSize } } : w
    ));
  };

  const addWidget = (widgetType: string) => {
    const newWidget: Widget = {
      id: Date.now().toString(),
      type: widgetType,
      title: availableWidgets.find(w => w.id === widgetType)?.title || 'Widget',
      position: { x: 0, y: widgets.length * 4, w: 4, h: 4 },
      config: {}
    };
    setWidgets(prev => [...prev, newWidget]);
    saveUserLayout();
  };

  const removeWidget = (widgetId: string) => {
    setWidgets(prev => prev.filter(w => w.id !== widgetId));
    saveUserLayout();
  };

  const exportDashboard = () => {
    // Implementar exportación a PDF/Excel
    alert('Función de exportación próximamente disponible');
  };

  const toggleFullscreen = () => {
    setIsFullscreen(!isFullscreen);
  };

  const toggleTheme = () => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ backgroundColor: THEME_COLORS[theme].background }}>
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600 mx-auto mb-4"></div>
          <p className={THEME_COLORS[theme].text}>Cargando Dashboard Ejecutivo...</p>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`${isFullscreen ? 'fixed inset-0 z-50' : ''} p-6 min-h-screen transition-colors`}
      style={{ backgroundColor: THEME_COLORS[theme].background }}
    >
      {/* Header */}
      <div className="mb-6">
        <div className="flex justify-between items-start">
          <div>
            <h1 className="text-3xl font-bold mb-2" style={{ color: THEME_COLORS[theme].text }}>
              Dashboard Ejecutivo Avanzado
            </h1>
            <p className={THEME_COLORS[theme].textSecondary}>
              Análisis inteligente con IA • Actualizaciones en tiempo real • Predicciones automáticas
            </p>
          </div>
          
          {/* Controles */}
          <div className="flex space-x-2">
            <button
              onClick={toggleTheme}
              className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-slate-700 text-yellow-400' : 'bg-white text-gray-600'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'} hover:scale-105 transition-transform`}
              title="Cambiar tema"
            >
              {theme === 'dark' ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
            </button>
            
            <button
              onClick={() => loadDashboardData()}
              disabled={refreshing}
              className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-slate-700 text-blue-400' : 'bg-white text-blue-600'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'} hover:scale-105 transition-transform disabled:opacity-50`}
              title="Actualizar datos"
            >
              <RefreshCw className={`h-5 w-5 ${refreshing ? 'animate-spin' : ''}`} />
            </button>
            
            <button
              onClick={exportDashboard}
              className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-slate-700 text-green-400' : 'bg-white text-green-600'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'} hover:scale-105 transition-transform`}
              title="Exportar dashboard"
            >
              <Download className="h-5 w-5" />
            </button>
            
            <button
              onClick={toggleFullscreen}
              className={`p-2 rounded-lg ${theme === 'dark' ? 'bg-slate-700 text-purple-400' : 'bg-white text-purple-600'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'} hover:scale-105 transition-transform`}
              title="Pantalla completa"
            >
              {isFullscreen ? <Minimize className="h-5 w-5" /> : <Maximize className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Panel de métricas rápidas */}
        <div className="mt-6 grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
          <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-slate-700' : 'bg-white'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-gray-500'}`}>Total SKUs</p>
                <p className="text-lg font-bold" style={{ color: THEME_COLORS[theme].text }}>{analytics.totalProducts}</p>
              </div>
              <Package className="h-6 w-6 text-blue-500" />
            </div>
          </div>

          <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-slate-700' : 'bg-white'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-gray-500'}`}>Valor Total</p>
                <p className="text-lg font-bold" style={{ color: THEME_COLORS[theme].text }}>
                  ${(analytics.totalValue / 1000).toFixed(0)}K
                </p>
              </div>
              <DollarSign className="h-6 w-6 text-green-500" />
            </div>
          </div>

          <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-slate-700' : 'bg-white'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-gray-500'}`}>Alertas Críticas</p>
                <p className="text-lg font-bold text-red-500">{analytics.criticalStock}</p>
              </div>
              <AlertTriangle className="h-6 w-6 text-red-500" />
            </div>
          </div>

          <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-slate-700' : 'bg-white'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-gray-500'}`}>Insights IA</p>
                <p className="text-lg font-bold" style={{ color: THEME_COLORS[theme].text }}>{insights.length}</p>
              </div>
              <Zap className="h-6 w-6 text-yellow-500" />
            </div>
          </div>

          <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-slate-700' : 'bg-white'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-gray-500'}`}>Predicciones</p>
                <p className="text-lg font-bold" style={{ color: THEME_COLORS[theme].text }}>{predictions.length}</p>
              </div>
              <Target className="h-6 w-6 text-purple-500" />
            </div>
          </div>

          <div className={`p-3 rounded-lg ${theme === 'dark' ? 'bg-slate-700' : 'bg-white'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'}`}>
            <div className="flex items-center justify-between">
              <div>
                <p className={`text-xs ${theme === 'dark' ? 'text-slate-400' : 'text-gray-500'}`}>Alertas</p>
                <p className="text-lg font-bold" style={{ color: THEME_COLORS[theme].text }}>{alerts.length}</p>
              </div>
              <Bell className="h-6 w-6 text-orange-500" />
            </div>
          </div>
        </div>
      </div>

      {/* Grid de Widgets */}
      <div className="grid grid-cols-12 gap-6">
        {widgets.map((widget) => (
          <div
            key={widget.id}
            className={`${widget.position.w === 12 ? 'col-span-12' : `col-span-${Math.min(widget.position.w, 12)}`} 
                       ${widget.position.h >= 6 ? 'row-span-2' : ''}
                       ${theme === 'dark' ? 'bg-slate-800' : 'bg-white'} 
                       rounded-lg border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'} 
                       shadow-lg hover:shadow-xl transition-shadow duration-200`}
            style={{ minHeight: `${Math.max(widget.position.h * 80, 200)}px` }}
          >
            {/* Header del Widget */}
            <div className={`p-4 border-b ${theme === 'dark' ? 'border-slate-600 bg-slate-700' : 'border-gray-200 bg-gray-50'} rounded-t-lg`}>
              <div className="flex justify-between items-center">
                <h3 className="font-semibold text-lg" style={{ color: THEME_COLORS[theme].text }}>
                  {widget.title}
                </h3>
                <div className="flex space-x-2">
                  <button
                    onClick={() => removeWidget(widget.id)}
                    className={`p-1 rounded ${theme === 'dark' ? 'hover:bg-slate-600 text-red-400' : 'hover:bg-gray-200 text-red-600'} transition-colors`}
                    title="Eliminar widget"
                  >
                    <span className="sr-only">Eliminar</span>
                    ×
                  </button>
                </div>
              </div>
            </div>

            {/* Contenido del Widget */}
            <div className="p-4 h-full">
              {renderWidget(widget)}
            </div>
          </div>
        ))}
      </div>

      {/* Panel de Widgets Disponibles */}
      <div className={`fixed bottom-6 right-6 ${theme === 'dark' ? 'bg-slate-800 border-slate-600' : 'bg-white border-gray-200'} 
                      border rounded-lg shadow-xl p-4 max-w-xs`}>
        <h4 className="font-semibold mb-3" style={{ color: THEME_COLORS[theme].text }}>
          Agregar Widgets
        </h4>
        <div className="grid grid-cols-2 gap-2 max-h-64 overflow-y-auto">
          {availableWidgets.map((widgetType) => {
            const IconComponent = widgetType.icon;
            return (
              <button
                key={widgetType.id}
                onClick={() => addWidget(widgetType.id)}
                className={`p-2 rounded border text-left hover:scale-105 transition-transform ${
                  theme === 'dark' ? 'border-slate-600 hover:bg-slate-700' : 'border-gray-200 hover:bg-gray-50'
                }`}
                title={`Agregar ${widgetType.title}`}
              >
                <div className="flex items-center space-x-2">
                  <IconComponent className="h-4 w-4 text-blue-500" />
                  <span className="text-xs font-medium" style={{ color: THEME_COLORS[theme].text }}>
                    {widgetType.title}
                  </span>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Indicadores de carga */}
      {refreshing && (
        <div className="fixed top-4 right-4 bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg">
          <div className="flex items-center space-x-2">
            <RefreshCw className="h-4 w-4 animate-spin" />
            <span>Actualizando datos...</span>
          </div>
        </div>
      )}

      {/* Footer con información técnica */}
      <div className={`mt-8 p-4 rounded-lg ${theme === 'dark' ? 'bg-slate-800' : 'bg-gray-100'} border ${theme === 'dark' ? 'border-slate-600' : 'border-gray-200'}`}>
        <div className="flex justify-between items-center text-sm">
          <div className="flex items-center space-x-4">
            <span style={{ color: THEME_COLORS[theme].textSecondary }}>
              Última actualización: {new Date().toLocaleString('es')}
            </span>
            <span style={{ color: THEME_COLORS[theme].textSecondary }}>
              Widgets activos: {widgets.length}
            </span>
            <span style={{ color: THEME_COLORS[theme].textSecondary }}>
              Tema: {theme === 'dark' ? 'Oscuro' : 'Claro'}
            </span>
          </div>
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
            <span style={{ color: THEME_COLORS[theme].textSecondary }}>
              Datos en tiempo real
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
import React from 'react';
import { Package, AlertTriangle, TrendingUp, DollarSign, Warehouse, ShoppingCart } from 'lucide-react';
import { Analytics } from '../../types/dashboard';

interface KPIMetricsProps {
  analytics: Analytics;
  loading?: boolean;
}

export function KPIMetrics({ analytics, loading = false }: KPIMetricsProps) {
  if (loading) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
        {[...Array(6)].map((_, i) => (
          <div key={i} className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm animate-pulse">
            <div className="flex items-center justify-between">
              <div>
                <div className="h-4 bg-gray-200 rounded w-20 mb-2"></div>
                <div className="h-8 bg-gray-200 rounded w-16"></div>
              </div>
              <div className="h-12 w-12 bg-gray-200 rounded-lg"></div>
            </div>
          </div>
        ))}
      </div>
    );
  }

  const kpis = [
    {
      title: 'Total Productos',
      value: analytics.totalProducts.toLocaleString(),
      icon: Package,
      color: 'bg-blue-500',
      change: '+12%',
      changeType: 'positive' as const
    },
    {
      title: 'Valor Inventario',
      value: `$${(analytics.totalValue / 1000000).toFixed(1)}M`,
      icon: DollarSign,
      color: 'bg-green-500',
      change: '+8.3%',
      changeType: 'positive' as const
    },
    {
      title: 'Stock Crítico',
      value: analytics.criticalStock.toString(),
      icon: AlertTriangle,
      color: 'bg-red-500',
      change: '-5%',
      changeType: 'negative' as const
    },
    {
      title: 'Sin Stock',
      value: analytics.outOfStock.toString(),
      icon: Warehouse,
      color: 'bg-orange-500',
      change: '-2%',
      changeType: 'negative' as const
    },
    {
      title: 'Stock Promedio',
      value: Math.round(analytics.avgStock).toString(),
      icon: ShoppingCart,
      color: 'bg-purple-500',
      change: '+15%',
      changeType: 'positive' as const
    },
    {
      title: 'Eficiencia',
      value: '92%',
      icon: TrendingUp,
      color: 'bg-indigo-500',
      change: '+3%',
      changeType: 'positive' as const
    }
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
      {kpis.map((kpi, index) => {
        const Icon = kpi.icon;
        return (
          <div key={index} className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm hover:shadow-md transition-shadow">
            <div className="flex items-center justify-between">
              <div className="flex-1">
                <p className="text-sm font-medium text-gray-600 mb-1">{kpi.title}</p>
                <p className="text-2xl font-bold text-gray-900 mb-2">{kpi.value}</p>
                <div className="flex items-center">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    kpi.changeType === 'positive' 
                      ? 'bg-green-100 text-green-800' 
                      : 'bg-red-100 text-red-800'
                  }`}>
                    {kpi.change}
                  </span>
                  <span className="text-xs text-gray-500 ml-2">vs mes anterior</span>
                </div>
              </div>
              <div className={`${kpi.color} p-3 rounded-lg`}>
                <Icon className="h-6 w-6 text-white" />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
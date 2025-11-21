import React from 'react';
import { AlertTriangle, Info, CheckCircle, Clock, Bell } from 'lucide-react';
import { Alert, SEVERITY_COLORS } from '../../types/dashboard';

interface AlertsPanelProps {
  alerts: Alert[];
  loading?: boolean;
}

export function AlertsPanel({ alerts, loading = false }: AlertsPanelProps) {
  if (loading) {
    return (
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-semibold text-gray-900">Alertas Recientes</h3>
          <div className="h-4 bg-gray-200 rounded w-16"></div>
        </div>
        {[...Array(3)].map((_, i) => (
          <div key={i} className="p-4 border border-gray-100 rounded-lg mb-3 animate-pulse">
            <div className="flex items-center justify-between mb-2">
              <div className="h-4 bg-gray-200 rounded w-32"></div>
              <div className="h-6 bg-gray-200 rounded w-16"></div>
            </div>
            <div className="h-3 bg-gray-200 rounded w-full mb-1"></div>
            <div className="h-3 bg-gray-200 rounded w-3/4"></div>
          </div>
        ))}
      </div>
    );
  }

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'high':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'medium':
        return <Clock className="h-5 w-5 text-yellow-500" />;
      case 'low':
        return <CheckCircle className="h-5 w-5 text-green-500" />;
      default:
        return <Info className="h-5 w-5 text-blue-500" />;
    }
  };

  const formatTimeAgo = (timestamp: string) => {
    const now = new Date();
    const alertTime = new Date(timestamp);
    const diffMs = now.getTime() - alertTime.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    
    if (diffMins < 60) return `${diffMins}m`;
    if (diffHours < 24) return `${diffHours}h`;
    return `${Math.floor(diffHours / 24)}d`;
  };

  const recentAlerts = alerts.slice(0, 5);

  return (
    <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold text-gray-900 flex items-center">
          <Bell className="h-5 w-5 mr-2 text-blue-500" />
          Alertas Recientes
        </h3>
        <button className="text-sm text-blue-600 hover:text-blue-700 font-medium">
          Ver todas
        </button>
      </div>

      <div className="space-y-3">
        {recentAlerts.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            <Bell className="h-8 w-8 mx-auto mb-2 text-gray-300" />
            <p>No hay alertas recientes</p>
          </div>
        ) : (
          recentAlerts.map((alert) => (
            <div 
              key={alert.id} 
              className={`p-4 border-l-4 rounded-r-lg transition-all hover:shadow-md ${
                alert.is_read 
                  ? 'bg-gray-50 border-gray-200' 
                  : 'bg-white border-blue-400 shadow-sm'
              }`}
            >
              <div className="flex items-start justify-between">
                <div className="flex-1">
                  <div className="flex items-center mb-1">
                    {getSeverityIcon(alert.severity)}
                    <h4 className="ml-2 text-sm font-medium text-gray-900">{alert.title}</h4>
                    {!alert.is_read && (
                      <span className="ml-2 h-2 w-2 bg-blue-500 rounded-full"></span>
                    )}
                  </div>
                  <p className="text-sm text-gray-600 mb-1">{alert.message}</p>
                  <div className="flex items-center justify-between">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium`}
                          style={{ 
                            backgroundColor: `${SEVERITY_COLORS[alert.severity as keyof typeof SEVERITY_COLORS]}20`,
                            color: SEVERITY_COLORS[alert.severity as keyof typeof SEVERITY_COLORS]
                          }}>
                      {alert.severity === 'high' ? 'Crítico' : 
                       alert.severity === 'medium' ? 'Medio' : 'Bajo'}
                    </span>
                    <span className="text-xs text-gray-500">
                      {formatTimeAgo(alert.created_at)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      <div className="mt-4 pt-4 border-t border-gray-100">
        <button className="w-full text-center text-sm text-gray-600 hover:text-gray-800 font-medium">
          Configurar alertas
        </button>
      </div>
    </div>
  );
}
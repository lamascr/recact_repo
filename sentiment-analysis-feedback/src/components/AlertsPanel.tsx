import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { 
  AlertTriangle, 
  Clock, 
  CheckCircle, 
  XCircle,
  Bell,
  Settings,
  Filter
} from 'lucide-react';

interface Alert {
  id: string;
  severity: string;
  message: string;
  triggeredAt: string;
  status: 'active' | 'acknowledged' | 'resolved';
}

interface AlertsPanelProps {
  alerts: Alert[];
}

const AlertsPanel: React.FC<AlertsPanelProps> = ({ alerts }) => {
  const [filter, setFilter] = useState<'all' | 'active' | 'acknowledged' | 'resolved'>('all');
  const [sortBy, setSortBy] = useState<'recent' | 'severity'>('recent');

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-500';
      case 'high':
        return 'bg-orange-500';
      case 'medium':
        return 'bg-yellow-500';
      default:
        return 'bg-gray-500';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical':
        return '🚨';
      case 'high':
        return '⚠️';
      case 'medium':
        return '⚡';
      default:
        return 'ℹ️';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'active':
        return <AlertTriangle className="w-4 h-4 text-red-500" />;
      case 'acknowledged':
        return <Clock className="w-4 h-4 text-yellow-500" />;
      case 'resolved':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      default:
        return <Bell className="w-4 h-4 text-gray-500" />;
    }
  };

  const filteredAlerts = alerts.filter(alert => {
    if (filter === 'all') return true;
    return alert.status === filter;
  });

  const sortedAlerts = [...filteredAlerts].sort((a, b) => {
    if (sortBy === 'recent') {
      return new Date(b.triggeredAt).getTime() - new Date(a.triggeredAt).getTime();
    } else {
      const severityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
      return severityOrder[b.severity] - severityOrder[a.severity];
    }
  });

  const formatTimeAgo = (dateString: string) => {
    const now = new Date();
    const alertDate = new Date(dateString);
    const diffInMinutes = Math.floor((now.getTime() - alertDate.getTime()) / (1000 * 60));
    
    if (diffInMinutes < 1) return 'Hace un momento';
    if (diffInMinutes < 60) return `Hace ${diffInMinutes} min`;
    if (diffInMinutes < 1440) return `Hace ${Math.floor(diffInMinutes / 60)} h`;
    return `Hace ${Math.floor(diffInMinutes / 1440)} d`;
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active':
        return 'bg-red-100 text-red-800 border-red-200';
      case 'acknowledged':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'resolved':
        return 'bg-green-100 text-green-800 border-green-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header with Controls */}
      <Card>
        <CardHeader>
          <div className="flex justify-between items-start">
            <div>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5" />
                Panel de Alertas
              </CardTitle>
              <CardDescription>
                Monitoreo y gestión de alertas del sistema de sentimientos
              </CardDescription>
            </div>
            <Button variant="outline" size="sm">
              <Settings className="w-4 h-4 mr-2" />
              Configurar
            </Button>
          </div>
        </CardHeader>
        <CardContent>
          {/* Filters and Controls */}
          <div className="flex flex-wrap items-center gap-4 mb-6">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-gray-500" />
              <span className="text-sm font-medium text-gray-700">Filtrar:</span>
              <select 
                value={filter} 
                onChange={(e) => setFilter(e.target.value as any)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm"
              >
                <option value="all">Todas</option>
                <option value="active">Activas</option>
                <option value="acknowledged">Reconocidas</option>
                <option value="resolved">Resueltas</option>
              </select>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-sm font-medium text-gray-700">Ordenar:</span>
              <select 
                value={sortBy} 
                onChange={(e) => setSortBy(e.target.value as any)}
                className="px-3 py-1 border border-gray-300 rounded-md text-sm"
              >
                <option value="recent">Más recientes</option>
                <option value="severity">Por severidad</option>
              </select>
            </div>

            <div className="ml-auto">
              <Badge variant="secondary" className="text-sm">
                {sortedAlerts.length} alertas
              </Badge>
            </div>
          </div>

          {/* Alerts Summary */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
            <div className="text-center p-3 bg-red-50 rounded-lg border border-red-200">
              <p className="text-sm text-red-600 font-medium">Críticas</p>
              <p className="text-xl font-bold text-red-700">
                {alerts.filter(a => a.severity === 'critical').length}
              </p>
            </div>
            <div className="text-center p-3 bg-orange-50 rounded-lg border border-orange-200">
              <p className="text-sm text-orange-600 font-medium">Altas</p>
              <p className="text-xl font-bold text-orange-700">
                {alerts.filter(a => a.severity === 'high').length}
              </p>
            </div>
            <div className="text-center p-3 bg-yellow-50 rounded-lg border border-yellow-200">
              <p className="text-sm text-yellow-600 font-medium">Medias</p>
              <p className="text-xl font-bold text-yellow-700">
                {alerts.filter(a => a.severity === 'medium').length}
              </p>
            </div>
            <div className="text-center p-3 bg-gray-50 rounded-lg border border-gray-200">
              <p className="text-sm text-gray-600 font-medium">Bajas</p>
              <p className="text-xl font-bold text-gray-700">
                {alerts.filter(a => a.severity === 'low').length}
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Alerts List */}
      <Card>
        <CardHeader>
          <CardTitle>Lista de Alertas</CardTitle>
        </CardHeader>
        <CardContent>
          {sortedAlerts.length === 0 ? (
            <div className="text-center py-8">
              <CheckCircle className="w-12 h-12 text-green-500 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No hay alertas</h3>
              <p className="text-gray-600">No se encontraron alertas para los filtros seleccionados.</p>
            </div>
          ) : (
            <div className="space-y-4">
              {sortedAlerts.map((alert) => (
                <div 
                  key={alert.id}
                  className={`border rounded-lg p-4 hover:shadow-md transition-shadow ${
                    alert.status === 'active' ? 'border-red-200 bg-red-50' : 
                    alert.status === 'acknowledged' ? 'border-yellow-200 bg-yellow-50' : 
                    'border-green-200 bg-green-50'
                  }`}
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-start gap-3 flex-1">
                      {/* Severity Indicator */}
                      <div className="flex flex-col items-center gap-1">
                        <div className={`w-3 h-3 rounded-full ${getSeverityColor(alert.severity)}`}></div>
                        <span className="text-lg">{getSeverityIcon(alert.severity)}</span>
                      </div>

                      {/* Alert Content */}
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-2">
                          <h4 className="font-medium text-gray-900">{alert.message}</h4>
                          <Badge className={`text-xs ${getStatusColor(alert.status)}`}>
                            {alert.status}
                          </Badge>
                          <Badge 
                            variant="outline" 
                            className={`text-xs ${getSeverityColor(alert.severity)} border-white`}
                          >
                            {alert.severity}
                          </Badge>
                        </div>
                        
                        <div className="flex items-center gap-4 text-sm text-gray-600">
                          <div className="flex items-center gap-1">
                            {getStatusIcon(alert.status)}
                            <span>{formatTimeAgo(alert.triggeredAt)}</span>
                          </div>
                          <div className="flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>{new Date(alert.triggeredAt).toLocaleString()}</span>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex gap-2 ml-4">
                      {alert.status === 'active' && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="text-yellow-600 border-yellow-600 hover:bg-yellow-50"
                        >
                          Reconocer
                        </Button>
                      )}
                      
                      {(alert.status === 'active' || alert.status === 'acknowledged') && (
                        <Button 
                          size="sm" 
                          variant="outline"
                          className="text-green-600 border-green-600 hover:bg-green-50"
                        >
                          Resolver
                        </Button>
                      )}
                      
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="text-gray-600 hover:bg-gray-50"
                      >
                        Ver detalles
                      </Button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Alert Configuration */}
      <Card>
        <CardHeader>
          <CardTitle>Configuración de Alertas</CardTitle>
          <CardDescription>
            Gestiona las reglas y condiciones para las alertas automáticas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h4 className="font-medium">Alertas de Sentimiento Crítico</h4>
                <p className="text-sm text-gray-600">Notificar cuando el sentimiento sea menor a -0.8</p>
              </div>
              <Badge className="bg-green-100 text-green-800">Activa</Badge>
            </div>
            
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h4 className="font-medium">Volumen Alto de Feedback Negativo</h4>
                <p className="text-sm text-gray-600">Alerta si hay más de 10 feedbacks negativos por hora</p>
              </div>
              <Badge className="bg-green-100 text-green-800">Activa</Badge>
            </div>
            
            <div className="flex items-center justify-between p-4 border rounded-lg">
              <div>
                <h4 className="font-medium">Detección de Crisis Emocional</h4>
                <p className="text-sm text-gray-600">Notificar cuando se detecten emociones de ira o miedo</p>
              </div>
              <Badge className="bg-yellow-100 text-yellow-800">Pausada</Badge>
            </div>
          </div>
          
          <Button className="w-full mt-4" variant="outline">
            <Settings className="w-4 h-4 mr-2" />
            Configurar Alertas
          </Button>
        </CardContent>
      </Card>
    </div>
  );
};

export default AlertsPanel;
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Bell, AlertTriangle, CheckCircle, XCircle, Clock, Settings } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { Alert as AlertType } from '../types/iot';
import useIoTData from '../hooks/useIoTData';

interface AlertsPanelProps {
  maxAlerts?: number;
  showActions?: boolean;
}

const AlertsPanel: React.FC<AlertsPanelProps> = ({ 
  maxAlerts = 50, 
  showActions = true 
}) => {
  const { 
    alerts, 
    getActiveAlerts, 
    getCriticalAlerts, 
    acknowledgeAlert, 
    resolveAlert,
    getSensorById 
  } = useIoTData();

  const [filter, setFilter] = useState<'all' | 'active' | 'critical'>('all');
  const [sortBy, setSortBy] = useState<'timestamp' | 'type'>('timestamp');

  const filteredAlerts = React.useMemo(() => {
    let filtered = alerts;

    // Aplicar filtro
    switch (filter) {
      case 'active':
        filtered = getActiveAlerts();
        break;
      case 'critical':
        filtered = getCriticalAlerts();
        break;
      default:
        filtered = alerts;
    }

    // Aplicar ordenamiento
    return filtered.sort((a, b) => {
      if (sortBy === 'timestamp') {
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      } else {
        const typeOrder = { critical: 3, warning: 2, device_offline: 1, communication_error: 1 };
        return (typeOrder[b.type] || 0) - (typeOrder[a.type] || 0);
      }
    }).slice(0, maxAlerts);
  }, [alerts, filter, sortBy, maxAlerts, getActiveAlerts, getCriticalAlerts]);

  const getAlertIcon = (type: AlertType['type']) => {
    switch (type) {
      case 'critical':
        return <AlertTriangle className="h-5 w-5 text-red-500" />;
      case 'warning':
        return <Bell className="h-5 w-5 text-yellow-500" />;
      case 'device_offline':
        return <XCircle className="h-5 w-5 text-gray-500" />;
      case 'communication_error':
        return <XCircle className="h-5 w-5 text-orange-500" />;
      default:
        return <Bell className="h-5 w-5 text-blue-500" />;
    }
  };

  const getAlertColor = (type: AlertType['type'], status: AlertType['acknowledged']) => {
    if (status) return 'bg-gray-100 border-gray-300';
    
    switch (type) {
      case 'critical':
        return 'bg-red-50 border-red-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      case 'device_offline':
        return 'bg-gray-50 border-gray-200';
      case 'communication_error':
        return 'bg-orange-50 border-orange-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  const formatTimestamp = (timestamp: Date) => {
    const now = new Date();
    const diff = now.getTime() - new Date(timestamp).getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    const hours = Math.floor(minutes / 60);
    const days = Math.floor(hours / 24);

    if (days > 0) return `hace ${days}d`;
    if (hours > 0) return `hace ${hours}h`;
    if (minutes > 0) return `hace ${minutes}m`;
    return 'Ahora';
  };

  const handleAcknowledge = async (alertId: string) => {
    await acknowledgeAlert(alertId, 'Usuario Actual');
  };

  const handleResolve = async (alertId: string) => {
    await resolveAlert(alertId);
  };

  const alertStats = React.useMemo(() => {
    const active = getActiveAlerts();
    const critical = getCriticalAlerts();
    return {
      total: alerts.length,
      active: active.length,
      critical: critical.length,
      acknowledged: alerts.filter(a => a.acknowledged).length
    };
  }, [alerts, getActiveAlerts, getCriticalAlerts]);

  return (
    <div className="space-y-6">
      {/* Header con estadísticas */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center space-x-2">
                <AlertTriangle className="h-6 w-6" />
                <span>Sistema de Alertas IoT</span>
              </CardTitle>
              <CardDescription>
                Monitoreo y gestión de alertas de sensores industriales
              </CardDescription>
            </div>
            <Settings className="h-6 w-6 text-gray-400" />
          </div>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            <div className="text-center">
              <div className="text-2xl font-bold text-blue-600">{alertStats.total}</div>
              <div className="text-sm text-gray-600">Total</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-orange-600">{alertStats.active}</div>
              <div className="text-sm text-gray-600">Activas</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-red-600">{alertStats.critical}</div>
              <div className="text-sm text-gray-600">Críticas</div>
            </div>
            <div className="text-center">
              <div className="text-2xl font-bold text-green-600">{alertStats.acknowledged}</div>
              <div className="text-sm text-gray-600">Reconocidas</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Controles de filtro */}
      <Card>
        <CardContent className="p-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium">Filtro:</label>
                <select 
                  value={filter} 
                  onChange={(e) => setFilter(e.target.value as any)}
                  className="px-3 py-1 border rounded text-sm"
                >
                  <option value="all">Todas</option>
                  <option value="active">Activas</option>
                  <option value="critical">Críticas</option>
                </select>
              </div>
              <div className="flex items-center space-x-2">
                <label className="text-sm font-medium">Ordenar:</label>
                <select 
                  value={sortBy} 
                  onChange={(e) => setSortBy(e.target.value as any)}
                  className="px-3 py-1 border rounded text-sm"
                >
                  <option value="timestamp">Fecha</option>
                  <option value="type">Tipo</option>
                </select>
              </div>
            </div>
            <Badge variant="outline">
              {filteredAlerts.length} alertas
            </Badge>
          </div>
        </CardContent>
      </Card>

      {/* Lista de alertas */}
      <div className="space-y-3">
        <AnimatePresence>
          {filteredAlerts.map((alert) => {
            const sensor = getSensorById(alert.sensorId);
            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.3 }}
              >
                <Card className={`${getAlertColor(alert.type, alert.acknowledged)} transition-all duration-200 hover:shadow-md`}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start space-x-3 flex-1">
                        {getAlertIcon(alert.type)}
                        
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center space-x-2 mb-1">
                            <h4 className="font-medium text-gray-900">
                              {sensor?.name || `Sensor ${alert.sensorId}`}
                            </h4>
                            <Badge 
                              variant={alert.type === 'critical' ? 'destructive' : 'secondary'}
                              className="text-xs"
                            >
                              {alert.type}
                            </Badge>
                            {alert.acknowledged && (
                              <Badge variant="outline" className="text-xs">
                                Reconocida
                              </Badge>
                            )}
                            {alert.resolvedAt && (
                              <Badge variant="default" className="text-xs bg-green-100 text-green-800">
                                Resuelta
                              </Badge>
                            )}
                          </div>
                          
                          <p className="text-sm text-gray-700 mb-2">
                            {alert.message}
                          </p>
                          
                          <div className="flex items-center space-x-4 text-xs text-gray-500">
                            <div className="flex items-center space-x-1">
                              <Clock className="h-3 w-3" />
                              <span>{formatTimestamp(alert.timestamp)}</span>
                            </div>
                            {alert.acknowledged && alert.acknowledgedBy && (
                              <span>Por: {alert.acknowledgedBy}</span>
                            )}
                            {sensor && (
                              <span>Ubicación: {sensor.location}</span>
                            )}
                          </div>
                        </div>
                      </div>
                      
                      {showActions && (
                        <div className="flex items-center space-x-2 ml-4">
                          {!alert.acknowledged && (
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() => handleAcknowledge(alert.id)}
                              className="text-xs"
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Reconocer
                            </Button>
                          )}
                          
                          {alert.acknowledged && !alert.resolvedAt && (
                            <Button
                              size="sm"
                              variant="default"
                              onClick={() => handleResolve(alert.id)}
                              className="text-xs"
                            >
                              Resolver
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {filteredAlerts.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
            <h3 className="text-lg font-medium text-gray-900 mb-2">
              No hay alertas
            </h3>
            <p className="text-gray-600">
              {filter === 'all' 
                ? 'No se han registrado alertas en el sistema.' 
                : `No hay alertas ${filter === 'active' ? 'activas' : 'críticas'} en este momento.`
              }
            </p>
          </CardContent>
        </Card>
      )}

      {/* Configuración de reglas de alertas */}
      <Card>
        <CardHeader>
          <CardTitle className="text-lg">Reglas de Alertas Configuradas</CardTitle>
          <CardDescription>
            Automatización y escalado de alertas basado en umbrales
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 border rounded">
              <div>
                <h4 className="font-medium">Umbral Crítico de Temperatura</h4>
                <p className="text-sm text-gray-600">Alerta cuando temperatura {'>'} 40°C por más de 5 minutos</p>
              </div>
              <Badge variant="default">Activa</Badge>
            </div>
            
            <div className="flex items-center justify-between p-3 border rounded">
              <div>
                <h4 className="font-medium">Vibración Anormal</h4>
                <p className="text-sm text-gray-600">Detección de patrones anómalos en vibración de motores</p>
              </div>
              <Badge variant="default">Activa</Badge>
            </div>
            
            <div className="flex items-center justify-between p-3 border rounded">
              <div>
                <h4 className="font-medium">Pérdida de Comunicación</h4>
                <p className="text-sm text-gray-600">Alerta cuando un sensor no responde por más de 10 minutos</p>
              </div>
              <Badge variant="default">Activa</Badge>
            </div>
            
            <div className="flex items-center justify-between p-3 border rounded">
              <div>
                <h4 className="font-medium">Calidad de Aire</h4>
                <p className="text-sm text-gray-600">Notificación cuando AQI {'>'} 100 en zonas ocupadas</p>
              </div>
              <Badge variant="secondary">Inactiva</Badge>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
};

export default AlertsPanel;
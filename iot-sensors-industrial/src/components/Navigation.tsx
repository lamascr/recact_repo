import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Activity, 
  AlertTriangle, 
  BarChart3, 
  Settings, 
  Wifi, 
  WifiOff,
  Server,
  Cpu,
  Wrench,
  Network,
  Gauge
} from 'lucide-react';
import { Badge } from './ui/badge';
import useIoTData from '../hooks/useIoTData';

const Navigation: React.FC = () => {
  const location = useLocation();
  const { systemHealth, isConnected, getActiveAlerts } = useIoTData();
  
  const activeAlerts = getActiveAlerts();
  const criticalAlerts = activeAlerts.filter(alert => alert.type === 'critical').length;

  const navItems = [
    {
      path: '/dashboard',
      label: 'Dashboard',
      icon: BarChart3,
      badge: null
    },
    {
      path: '/sensors',
      label: 'Sensores',
      icon: Gauge,
      badge: null
    },
    {
      path: '/gateways',
      label: 'Gateways',
      icon: Server,
      badge: null
    },
    {
      path: '/protocols',
      label: 'Protocolos',
      icon: Network,
      badge: null
    },
    {
      path: '/edge-computing',
      label: 'Edge Computing',
      icon: Cpu,
      badge: null
    },
    {
      path: '/maintenance',
      label: 'Mantenimiento',
      icon: Wrench,
      badge: null
    },
    {
      path: '/alerts',
      label: 'Alertas',
      icon: AlertTriangle,
      badge: activeAlerts.length > 0 ? activeAlerts.length : null
    }
  ];

  const getStatusColor = () => {
    switch (systemHealth.overall) {
      case 'healthy':
        return 'text-green-600';
      case 'warning':
        return 'text-yellow-600';
      case 'critical':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  return (
    <nav className="bg-white shadow-sm border-b">
      <div className="container mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          {/* Logo y título */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              <Activity className="h-8 w-8 text-blue-600" />
              <div>
                <h1 className="text-xl font-bold text-gray-900">
                  IoT Industrial
                </h1>
                <p className="text-xs text-gray-600">Monitoreo Ambiental</p>
              </div>
            </div>
          </div>

          {/* Navegación principal */}
          <div className="flex items-center space-x-8">
            {navItems.map((item) => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;
              
              return (
                <Link
                  key={item.path}
                  to={item.path}
                  className={`flex items-center space-x-2 px-3 py-2 rounded-md text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-100 text-blue-700'
                      : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                  }`}
                >
                  <Icon className="h-5 w-5" />
                  <span>{item.label}</span>
                  {item.badge && (
                    <Badge 
                      variant={criticalAlerts > 0 && item.path === '/alerts' ? 'destructive' : 'default'}
                      className="ml-1"
                    >
                      {item.badge}
                    </Badge>
                  )}
                </Link>
              );
            })}
          </div>

          {/* Estado del sistema */}
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              {isConnected ? (
                <Wifi className="h-5 w-5 text-green-500" />
              ) : (
                <WifiOff className="h-5 w-5 text-red-500" />
              )}
              <div className="text-right">
                <div className={`text-sm font-medium ${getStatusColor()}`}>
                  {systemHealth.overall === 'healthy' ? 'Saludable' :
                   systemHealth.overall === 'warning' ? 'Advertencia' : 'Crítico'}
                </div>
                <div className="text-xs text-gray-500">
                  {systemHealth.onlineSensors}/{systemHealth.totalSensors} sensores
                </div>
              </div>
            </div>

            <div className="flex items-center space-x-2 text-sm text-gray-600">
              <Settings className="h-4 w-4" />
              <span>Configuración</span>
            </div>
          </div>
        </div>
      </div>

      {/* Barra de estado secundaria */}
      <div className="bg-gray-50 border-t">
        <div className="container mx-auto px-4">
          <div className="flex items-center justify-between h-8 text-xs text-gray-600">
            <div className="flex items-center space-x-6">
              <span>Gateways: {systemHealth.gateways}</span>
              <span>Throughput: {systemHealth.dataThroughput.toFixed(0)} msg/s</span>
              <span>Latencia: {systemHealth.networkLatency.toFixed(1)}ms</span>
            </div>
            <div className="flex items-center space-x-4">
              <span>Última actualización: {new Date().toLocaleTimeString('es-ES')}</span>
              <Badge variant="outline" className="text-xs">
                Sistema IoT v2.0
              </Badge>
            </div>
          </div>
        </div>
      </div>
    </nav>
  );
};

export default Navigation;
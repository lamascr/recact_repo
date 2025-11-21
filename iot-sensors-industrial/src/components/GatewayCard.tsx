import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { 
  Wifi, 
  WifiOff, 
  Server, 
  Cpu, 
  HardDrive, 
  MemoryStick, 
  Activity, 
  Settings,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  MapPin,
  Zap,
  Database,
  Network
} from 'lucide-react';
import { ResponsiveContainer, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, PieChart, Pie, Cell } from 'recharts';
import { motion } from 'framer-motion';
import useIoTData from '../hooks/useIoTData';
import { IoTGateway } from '../types/iot';

interface GatewayCardProps {
  gateway: IoTGateway;
}

const GatewayCard: React.FC<GatewayCardProps> = ({ gateway }) => {
  const { getSensorsByGateway } = useIoTData();
  const [showDetails, setShowDetails] = useState(false);

  const connectedSensors = getSensorsByGateway(gateway.id);
  const onlineSensors = connectedSensors.filter(s => s.status === 'online').length;

  const getStatusIcon = () => {
    switch (gateway.status) {
      case 'online':
        return <Wifi className="h-5 w-5 text-green-500" />;
      case 'offline':
        return <WifiOff className="h-5 w-5 text-red-500" />;
      case 'maintenance':
        return <Settings className="h-5 w-5 text-yellow-500" />;
      default:
        return <WifiOff className="h-5 w-5 text-gray-500" />;
    }
  };

  const getProtocolIcon = (protocol: string) => {
    switch (protocol) {
      case 'modbus':
        return <Network className="h-4 w-4" />;
      case 'opcua':
        return <Server className="h-4 w-4" />;
      case 'mqtt':
        return <Activity className="h-4 w-4" />;
      case 'tcp':
        return <Wifi className="h-4 w-4" />;
      default:
        return <Server className="h-4 w-4" />;
    }
  };

  const getHealthColor = () => {
    if (gateway.status === 'offline') return 'text-red-600';
    if (gateway.status === 'maintenance') return 'text-yellow-600';
    
    const cpu = gateway.edgeComputing.cpuUsage;
    const memory = gateway.edgeComputing.memoryUsage;
    
    if (cpu > 80 || memory > 80) return 'text-red-600';
    if (cpu > 60 || memory > 60) return 'text-yellow-600';
    return 'text-green-600';
  };

  const getUptime = () => {
    const now = new Date();
    const lastHeartbeat = new Date(gateway.lastHeartbeat);
    const diffMinutes = Math.floor((now.getTime() - lastHeartbeat.getTime()) / (1000 * 60));
    
    if (diffMinutes < 1) return 'Ahora';
    if (diffMinutes < 60) return `${diffMinutes}m`;
    
    const hours = Math.floor(diffMinutes / 60);
    const remainingMinutes = diffMinutes % 60;
    
    return `${hours}h ${remainingMinutes}m`;
  };

  const edgeComputingData = gateway.edgeComputing.enabled ? [
    { name: 'CPU', value: gateway.edgeComputing.cpuUsage, max: 100 },
    { name: 'Memoria', value: gateway.edgeComputing.memoryUsage, max: 100 },
    { name: 'Almacenamiento', value: gateway.edgeComputing.storageUsage, max: 100 }
  ] : [];

  const protocolData = [
    { name: 'Sensores', value: connectedSensors.length, color: '#3b82f6' },
    { name: 'Online', value: onlineSensors, color: '#10b981' },
    { name: 'Offline', value: connectedSensors.length - onlineSensors, color: '#ef4444' }
  ];

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="hover:shadow-lg transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              {getStatusIcon()}
              <div>
                <CardTitle className="text-lg">{gateway.name}</CardTitle>
                <CardDescription className="flex items-center space-x-2">
                  <MapPin className="h-3 w-3" />
                  <span>{gateway.location}</span>
                </CardDescription>
              </div>
            </div>
            
            <div className="text-right">
              <Badge 
                variant={gateway.status === 'online' ? 'default' : 'destructive'}
                className="mb-1"
              >
                {gateway.status}
              </Badge>
              <div className="text-xs text-gray-500">
                {gateway.protocol.toUpperCase()}
              </div>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Información básica */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <h5 className="font-medium text-gray-700 mb-2">Información</h5>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-600">IP:</span>
                  <span className="font-mono text-xs">{gateway.ipAddress}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Firmware:</span>
                  <span className="text-xs">{gateway.firmware}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">MAC:</span>
                  <span className="font-mono text-xs">{gateway.macAddress}</span>
                </div>
              </div>
            </div>
            
            <div>
              <h5 className="font-medium text-gray-700 mb-2">Estado</h5>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-600">Sensores:</span>
                  <span>{onlineSensors}/{connectedSensors.length}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Uptime:</span>
                  <span className="text-xs">{getUptime()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Health:</span>
                  <span className={getHealthColor()}>{gateway.status === 'online' ? 'Bueno' : 'Malo'}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Edge Computing */}
          {gateway.edgeComputing.enabled && (
            <div>
              <h5 className="font-medium text-gray-700 mb-2 flex items-center">
                <Cpu className="h-4 w-4 mr-1" />
                Edge Computing
              </h5>
              <div className="grid grid-cols-3 gap-2 text-xs">
                <div className="text-center p-2 bg-gray-50 rounded">
                  <Cpu className="h-4 w-4 mx-auto mb-1 text-blue-500" />
                  <div className="font-medium">{gateway.edgeComputing.cpuUsage}%</div>
                  <div className="text-gray-600">CPU</div>
                </div>
                <div className="text-center p-2 bg-gray-50 rounded">
                  <MemoryStick className="h-4 w-4 mx-auto mb-1 text-green-500" />
                  <div className="font-medium">{gateway.edgeComputing.memoryUsage}%</div>
                  <div className="text-gray-600">RAM</div>
                </div>
                <div className="text-center p-2 bg-gray-50 rounded">
                  <HardDrive className="h-4 w-4 mx-auto mb-1 text-purple-500" />
                  <div className="font-medium">{gateway.edgeComputing.storageUsage}%</div>
                  <div className="text-gray-600">Storage</div>
                </div>
              </div>
            </div>
          )}

          {/* Algoritmos edge */}
          {gateway.edgeComputing.algorithms.length > 0 && (
            <div>
              <h5 className="font-medium text-gray-700 mb-2">Algoritmos Activos</h5>
              <div className="space-y-1">
                {gateway.edgeComputing.algorithms.slice(0, 3).map((algorithm, index) => (
                  <div key={index} className="flex items-center justify-between p-2 bg-gray-50 rounded text-xs">
                    <span className="flex-1">{algorithm.name}</span>
                    <Badge 
                      variant={algorithm.enabled ? 'default' : 'secondary'}
                      className="text-xs"
                    >
                      {algorithm.type}
                    </Badge>
                  </div>
                ))}
                {gateway.edgeComputing.algorithms.length > 3 && (
                  <div className="text-center text-xs text-gray-500">
                    +{gateway.edgeComputing.algorithms.length - 3} más
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Gráficos compactos */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-2">Sensores</h5>
              <ResponsiveContainer width="100%" height={60}>
                <BarChart data={protocolData.slice(0, 2)}>
                  <Bar dataKey="value" fill="#3b82f6" />
                  <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                  <YAxis hide />
                  <Tooltip />
                </BarChart>
              </ResponsiveContainer>
            </div>
            
            <div>
              <h5 className="text-sm font-medium text-gray-700 mb-2">Uso Recursos</h5>
              {gateway.edgeComputing.enabled ? (
                <ResponsiveContainer width="100%" height={60}>
                  <BarChart data={edgeComputingData}>
                    <Bar dataKey="value" fill="#10b981" />
                    <XAxis dataKey="name" tick={{ fontSize: 10 }} />
                    <YAxis hide />
                    <Tooltip />
                  </BarChart>
                </ResponsiveContainer>
              ) : (
                <div className="text-xs text-gray-500 text-center py-4">
                  Edge computing deshabilitado
                </div>
              )}
            </div>
          </div>

          {/* Acciones */}
          <div className="flex items-center justify-between pt-2 border-t">
            <div className="flex items-center space-x-2">
              {gateway.status === 'online' ? (
                <CheckCircle className="h-4 w-4 text-green-500" />
              ) : (
                <AlertTriangle className="h-4 w-4 text-yellow-500" />
              )}
              <span className="text-xs text-gray-600">
                {gateway.status === 'online' ? 'Operacional' : 'Requiere atención'}
              </span>
            </div>
            
            <div className="flex items-center space-x-2">
              <Button 
                size="sm" 
                variant="outline"
                onClick={() => setShowDetails(!showDetails)}
              >
                {showDetails ? 'Menos' : 'Detalles'}
              </Button>
              <Button size="sm" variant="outline">
                <Settings className="h-3 w-3 mr-1" />
                Config
              </Button>
            </div>
          </div>

          {/* Detalles expandibles */}
          {showDetails && (
            <motion.div
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: 'auto' }}
              exit={{ opacity: 0, height: 0 }}
              className="border-t pt-4 space-y-3"
            >
              <div>
                <h5 className="font-medium text-gray-700 mb-2">Sensores Conectados</h5>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {connectedSensors.map((sensor) => (
                    <div key={sensor.id} className="flex items-center justify-between p-2 bg-gray-50 rounded text-xs">
                      <span>{sensor.name}</span>
                      <div className="flex items-center space-x-2">
                        <Badge 
                          variant={sensor.status === 'online' ? 'default' : 'destructive'}
                          className="text-xs"
                        >
                          {sensor.status}
                        </Badge>
                        <span className="text-gray-600">{sensor.type}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <h5 className="font-medium text-gray-700 mb-2">Configuración Protocolo</h5>
                <div className="bg-gray-50 p-3 rounded text-xs space-y-1">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Protocolo:</span>
                    <span>{gateway.protocol.toUpperCase()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Intervalo procesamiento:</span>
                    <span>{gateway.edgeComputing.processingInterval}s</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Almacenamiento local:</span>
                    <span>{gateway.edgeComputing.localStorage}GB</span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default GatewayCard;
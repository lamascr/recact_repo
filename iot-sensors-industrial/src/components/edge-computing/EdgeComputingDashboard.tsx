import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { 
  Cpu, 
  HardDrive, 
  MemoryStick, 
  Activity, 
  TrendingUp, 
  TrendingDown,
  Server, 
  Zap,
  Brain,
  AlertTriangle,
  CheckCircle,
  Settings,
  Play,
  Pause,
  RotateCw,
  Database,
  Filter,
  BarChart3,
  Clock,
  Wifi,
  Signal
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, AreaChart, Area, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { IoTGateway } from '../../types/iot';
import useIoTData from '../../hooks/useIoTData';

interface EdgeComputingDashboardProps {
  gatewayId?: string;
}

const EdgeComputingDashboard: React.FC<EdgeComputingDashboardProps> = ({ gatewayId }) => {
  const { gateways, getSensorsByGateway, systemHealth } = useIoTData();
  const [selectedGateway, setSelectedGateway] = useState<IoTGateway | null>(null);
  const [algorithmPerformance, setAlgorithmPerformance] = useState<any[]>([]);
  const [realTimeMetrics, setRealTimeMetrics] = useState<any[]>([]);

  useEffect(() => {
    if (gatewayId) {
      const gateway = gateways.find(g => g.id === gatewayId);
      setSelectedGateway(gateway || null);
    } else if (gateways.length > 0) {
      setSelectedGateway(gateways[0]);
    }
  }, [gatewayId, gateways]);

  // Generar datos simulados de rendimiento de algoritmos
  useEffect(() => {
    if (selectedGateway) {
      const now = new Date();
      const data = Array.from({ length: 20 }, (_, i) => {
        const timestamp = new Date(now.getTime() - (19 - i) * 60000);
        return {
          time: timestamp.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
          cpu: selectedGateway.edgeComputing.cpuUsage + (Math.random() - 0.5) * 10,
          memory: selectedGateway.edgeComputing.memoryUsage + (Math.random() - 0.5) * 8,
          storage: selectedGateway.edgeComputing.storageUsage + (Math.random() - 0.5) * 5,
          processed: Math.floor(Math.random() * 1000) + 500
        };
      });
      setRealTimeMetrics(data);

      // Datos de algoritmos
      const algoData = selectedGateway.edgeComputing.algorithms.map((algo, index) => ({
        name: algo.name,
        efficiency: 85 + Math.random() * 15,
        accuracy: 90 + Math.random() * 10,
        processingTime: Math.random() * 100 + 50,
        triggeredCount: Math.floor(Math.random() * 50) + 10,
        status: algo.enabled ? 'running' : 'stopped'
      }));
      setAlgorithmPerformance(algoData);
    }
  }, [selectedGateway]);

  const getAlgorithmIcon = (type: string) => {
    switch (type) {
      case 'anomaly_detection':
        return <Brain className="h-4 w-4" />;
      case 'filtering':
        return <Filter className="h-4 w-4" />;
      case 'aggregation':
        return <Database className="h-4 w-4" />;
      case 'prediction':
        return <TrendingUp className="h-4 w-4" />;
      case 'threshold_monitoring':
        return <Activity className="h-4 w-4" />;
      default:
        return <Cpu className="h-4 w-4" />;
    }
  };

  const getAlgorithmColor = (type: string) => {
    switch (type) {
      case 'anomaly_detection':
        return 'text-purple-600';
      case 'filtering':
        return 'text-blue-600';
      case 'aggregation':
        return 'text-green-600';
      case 'prediction':
        return 'text-orange-600';
      case 'threshold_monitoring':
        return 'text-red-600';
      default:
        return 'text-gray-600';
    }
  };

  const gatewaySensors = selectedGateway ? getSensorsByGateway(selectedGateway.id) : [];

  if (!selectedGateway) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <Server className="h-12 w-12 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">No se encontró el gateway especificado</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Edge Computing Dashboard</h1>
          <p className="text-gray-600 mt-1">
            Monitoreo y control de procesamiento local en gateways IoT industriales
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          <div className="flex items-center space-x-2">
            <Signal className={`h-5 w-5 ${selectedGateway.status === 'online' ? 'text-green-500' : 'text-red-500'}`} />
            <span className="text-sm font-medium">
              {selectedGateway.status === 'online' ? 'Online' : 'Offline'}
            </span>
          </div>
          
          <Button variant="outline">
            <Settings className="h-4 w-4 mr-2" />
            Configurar
          </Button>
        </div>
      </div>

      {/* Selector de Gateway */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center space-x-2">
            <Server className="h-5 w-5" />
            <span>Seleccionar Gateway</span>
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {gateways.map((gateway) => (
              <Card 
                key={gateway.id}
                className={`cursor-pointer transition-all hover:shadow-md ${
                  selectedGateway.id === gateway.id ? 'ring-2 ring-blue-500' : ''
                }`}
                onClick={() => setSelectedGateway(gateway)}
              >
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-2">
                    <h4 className="font-medium text-sm">{gateway.name}</h4>
                    <div className={`w-2 h-2 rounded-full ${
                      gateway.status === 'online' ? 'bg-green-500' : 'bg-red-500'
                    }`} />
                  </div>
                  <p className="text-xs text-gray-600 mb-2">{gateway.location}</p>
                  <div className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span>CPU:</span>
                      <span>{gateway.edgeComputing.cpuUsage}%</span>
                    </div>
                    <div className="flex justify-between text-xs">
                      <span>Algoritmos:</span>
                      <span>{gateway.edgeComputing.algorithms.length}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Métricas del Gateway */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">CPU Usage</p>
                <p className="text-2xl font-bold text-blue-600">
                  {selectedGateway.edgeComputing.cpuUsage}%
                </p>
              </div>
              <Cpu className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Memory Usage</p>
                <p className="text-2xl font-bold text-green-600">
                  {selectedGateway.edgeComputing.memoryUsage}%
                </p>
              </div>
              <MemoryStick className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Storage</p>
                <p className="text-2xl font-bold text-purple-600">
                  {selectedGateway.edgeComputing.storageUsage}%
                </p>
              </div>
              <HardDrive className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Local Storage</p>
                <p className="text-2xl font-bold text-orange-600">
                  {selectedGateway.edgeComputing.localStorage}GB
                </p>
              </div>
              <Database className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detalles del Gateway */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>{selectedGateway.name}</CardTitle>
              <CardDescription>
                {selectedGateway.location} - {selectedGateway.protocol.toUpperCase()}
              </CardDescription>
            </div>
            <div className="flex items-center space-x-2">
              <Badge className={`${
                selectedGateway.edgeComputing.enabled ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
              }`}>
                {selectedGateway.edgeComputing.enabled ? 'Edge Computing Activo' : 'Inactivo'}
              </Badge>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          <Tabs defaultValue="algorithms" className="space-y-4">
            <TabsList>
              <TabsTrigger value="algorithms">Algoritmos</TabsTrigger>
              <TabsTrigger value="performance">Rendimiento</TabsTrigger>
              <TabsTrigger value="sensors">Sensores</TabsTrigger>
              <TabsTrigger value="configuration">Configuración</TabsTrigger>
            </TabsList>
            
            <TabsContent value="algorithms" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedGateway.edgeComputing.algorithms.map((algorithm, index) => (
                  <motion.div
                    key={algorithm.id}
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.3, delay: index * 0.1 }}
                  >
                    <Card>
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between mb-3">
                          <div className="flex items-center space-x-3">
                            <div className={getAlgorithmColor(algorithm.type)}>
                              {getAlgorithmIcon(algorithm.type)}
                            </div>
                            <div>
                              <h4 className="font-medium">{algorithm.name}</h4>
                              <p className="text-sm text-gray-600 capitalize">{algorithm.type.replace('_', ' ')}</p>
                            </div>
                          </div>
                          <Badge 
                            variant={algorithm.enabled ? "default" : "secondary"}
                            className={algorithm.enabled ? "bg-green-100 text-green-800" : ""}
                          >
                            {algorithm.enabled ? 'Activo' : 'Inactivo'}
                          </Badge>
                        </div>
                        
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">Intervalo:</span>
                            <span>{algorithm.configuration.interval || 'N/A'}s</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Sensibilidad:</span>
                            <span>{algorithm.configuration.sensitivity || 'N/A'}</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Última ejecución:</span>
                            <span>{new Date().toLocaleTimeString('es-ES')}</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </motion.div>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="performance" className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Uso de Recursos</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={realTimeMetrics}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="time" />
                        <YAxis />
                        <Tooltip />
                        <Area type="monotone" dataKey="cpu" stackId="1" stroke="#3b82f6" fill="#3b82f6" fillOpacity={0.3} />
                        <Area type="monotone" dataKey="memory" stackId="1" stroke="#10b981" fill="#10b981" fillOpacity={0.3} />
                        <Area type="monotone" dataKey="storage" stackId="1" stroke="#8b5cf6" fill="#8b5cf6" fillOpacity={0.3} />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Datos Procesados</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart data={algorithmPerformance}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" angle={-45} textAnchor="end" height={60} />
                        <YAxis />
                        <Tooltip />
                        <Bar dataKey="triggeredCount" fill="#3b82f6" />
                      </BarChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
            
            <TabsContent value="sensors" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {gatewaySensors.map((sensor) => (
                  <Card key={sensor.id}>
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between mb-2">
                        <h4 className="font-medium text-sm">{sensor.name}</h4>
                        <Badge 
                          variant={sensor.status === 'online' ? "default" : "destructive"}
                          className="text-xs"
                        >
                          {sensor.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-gray-600 mb-2">{sensor.location}</p>
                      <div className="flex justify-between text-xs">
                        <span>Tipo:</span>
                        <span className="capitalize">{sensor.type.replace('_', ' ')}</span>
                      </div>
                      <div className="flex justify-between text-xs">
                        <span>Protocolo:</span>
                        <span>{sensor.protocol.toUpperCase()}</span>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </TabsContent>
            
            <TabsContent value="configuration" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Configuración General</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Intervalo de Procesamiento:</span>
                      <span className="font-medium">{selectedGateway.edgeComputing.processingInterval}s</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Almacenamiento Local:</span>
                      <span className="font-medium">{selectedGateway.edgeComputing.localStorage}GB</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Algoritmos Habilitados:</span>
                      <span className="font-medium">
                        {selectedGateway.edgeComputing.algorithms.filter(a => a.enabled).length}/
                        {selectedGateway.edgeComputing.algorithms.length}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Último Heartbeat:</span>
                      <span className="font-medium">
                        {new Date(selectedGateway.lastHeartbeat).toLocaleTimeString('es-ES')}
                      </span>
                    </div>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Red</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">IP Address:</span>
                      <span className="font-medium">{selectedGateway.ipAddress}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">MAC Address:</span>
                      <span className="font-medium">{selectedGateway.macAddress}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Firmware:</span>
                      <span className="font-medium">{selectedGateway.firmware}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Protocolo:</span>
                      <span className="font-medium">{selectedGateway.protocol.toUpperCase()}</span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
};

export default EdgeComputingDashboard;
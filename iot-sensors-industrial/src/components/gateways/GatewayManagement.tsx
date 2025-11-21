import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Badge } from '../ui/badge';
import { Button } from '../ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { 
  Server, 
  MapPin, 
  Cpu, 
  Wifi, 
  WifiOff, 
  Settings, 
  Plus,
  Edit,
  Trash2,
  Play,
  Pause,
  RotateCw,
  AlertTriangle,
  CheckCircle,
  Clock,
  HardDrive,
  Network,
  Eye,
  Zap,
  Database,
  Activity,
  Signal,
  Monitor,
  RefreshCw
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, AreaChart, Area, BarChart, Bar } from 'recharts';
import { motion, AnimatePresence } from 'framer-motion';
import { IoTGateway } from '../../types/iot';
import useIoTData from '../../hooks/useIoTData';

interface GatewayManagementProps {
  selectedGateway?: string;
}

const GatewayManagement: React.FC<GatewayManagementProps> = ({ selectedGateway }) => {
  const { gateways, systemHealth, getSensorsByGateway } = useIoTData();
  const [selectedTab, setSelectedTab] = useState('overview');
  const [showAddGateway, setShowAddGateway] = useState(false);
  const [refreshing, setRefreshing] = useState(false);

  // Datos simulados de rendimiento de red
  const networkPerformance = React.useMemo(() => {
    const now = new Date();
    return Array.from({ length: 24 }, (_, i) => {
      const timestamp = new Date(now.getTime() - (23 - i) * 60 * 60 * 1000);
      return {
        time: timestamp.toLocaleTimeString('es-ES', { hour: '2-digit' }),
        latency: Math.random() * 50 + 10,
        throughput: Math.random() * 100 + 200,
        errors: Math.random() * 5
      };
    });
  }, []);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'online':
        return <CheckCircle className="h-4 w-4 text-green-500" />;
      case 'offline':
        return <WifiOff className="h-4 w-4 text-red-500" />;
      case 'maintenance':
        return <Settings className="h-4 w-4 text-yellow-500" />;
      default:
        return <Clock className="h-4 w-4 text-gray-500" />;
    }
  };

  const getProtocolIcon = (protocol: string) => {
    switch (protocol) {
      case 'modbus':
        return <Network className="h-5 w-5 text-blue-600" />;
      case 'opcua':
        return <Server className="h-5 w-5 text-green-600" />;
      case 'mqtt':
        return <Activity className="h-5 w-5 text-purple-600" />;
      default:
        return <Network className="h-5 w-5 text-gray-600" />;
    }
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    // Simular actualización
    await new Promise(resolve => setTimeout(resolve, 2000));
    setRefreshing(false);
  };

  const formatUptime = (lastHeartbeat: Date) => {
    const now = new Date();
    const diff = now.getTime() - new Date(lastHeartbeat).getTime();
    const minutes = Math.floor(diff / (1000 * 60));
    
    if (minutes < 1) return 'Online';
    if (minutes < 60) return `Hace ${minutes}m`;
    if (minutes < 1440) return `Hace ${Math.floor(minutes / 60)}h`;
    return `Hace ${Math.floor(minutes / 1440)}d`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Gestión de Gateways IoT</h1>
          <p className="text-gray-600 mt-1">
            Monitoreo y control de gateways industriales con edge computing
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          <Button
            variant="outline"
            onClick={handleRefresh}
            disabled={refreshing}
          >
            {refreshing ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <RotateCw className="h-4 w-4 mr-2" />
            )}
            Actualizar
          </Button>
          
          <Button onClick={() => setShowAddGateway(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Agregar Gateway
          </Button>
        </div>
      </div>

      {/* Resumen general */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Total Gateways</p>
                <p className="text-2xl font-bold text-blue-600">{gateways.length}</p>
              </div>
              <Server className="h-8 w-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Online</p>
                <p className="text-2xl font-bold text-green-600">
                  {gateways.filter(g => g.status === 'online').length}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Edge Computing</p>
                <p className="text-2xl font-bold text-purple-600">
                  {gateways.filter(g => g.edgeComputing.enabled).length}
                </p>
              </div>
              <Cpu className="h-8 w-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-gray-600">Sensores Conectados</p>
                <p className="text-2xl font-bold text-orange-600">
                  {gateways.reduce((total, gateway) => total + gateway.connectedSensors.length, 0)}
                </p>
              </div>
              <Database className="h-8 w-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Pestañas principales */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Resumen</TabsTrigger>
          <TabsTrigger value="gateways">Gateways</TabsTrigger>
          <TabsTrigger value="network">Red</TabsTrigger>
          <TabsTrigger value="maintenance">Mantenimiento</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Grid de gateways */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {gateways.map((gateway, index) => (
              <motion.div
                key={gateway.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.3, delay: index * 0.1 }}
              >
                <Card className="hover:shadow-lg transition-shadow cursor-pointer">
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        {getProtocolIcon(gateway.protocol)}
                        <div>
                          <CardTitle className="text-lg">{gateway.name}</CardTitle>
                          <CardDescription className="flex items-center space-x-2">
                            <MapPin className="h-3 w-3" />
                            <span>{gateway.location}</span>
                          </CardDescription>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        {getStatusIcon(gateway.status)}
                        <span className="text-sm font-medium capitalize">{gateway.status}</span>
                      </div>
                    </div>
                  </CardHeader>
                  
                  <CardContent>
                    <div className="space-y-4">
                      {/* Métricas de recursos */}
                      {gateway.edgeComputing.enabled && (
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>CPU:</span>
                            <span>{gateway.edgeComputing.cpuUsage}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-blue-500 h-2 rounded-full" 
                              style={{ width: `${gateway.edgeComputing.cpuUsage}%` }}
                            />
                          </div>
                          
                          <div className="flex justify-between text-sm">
                            <span>Memoria:</span>
                            <span>{gateway.edgeComputing.memoryUsage}%</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div 
                              className="bg-green-500 h-2 rounded-full" 
                              style={{ width: `${gateway.edgeComputing.memoryUsage}%` }}
                            />
                          </div>
                        </div>
                      )}
                      
                      {/* Información básica */}
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-gray-600">IP:</span>
                          <div className="font-mono text-xs">{gateway.ipAddress}</div>
                        </div>
                        <div>
                          <span className="text-gray-600">Sensores:</span>
                          <div className="font-medium">{gateway.connectedSensors.length}</div>
                        </div>
                      </div>
                      
                      {/* Estado y uptime */}
                      <div className="flex items-center justify-between text-sm">
                        <div className="flex items-center space-x-1">
                          <Signal className={`h-3 w-3 ${
                            gateway.status === 'online' ? 'text-green-500' : 'text-red-500'
                          }`} />
                          <span>{formatUptime(gateway.lastHeartbeat)}</span>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Button size="sm" variant="outline">
                            <Eye className="h-3 w-3 mr-1" />
                            Ver
                          </Button>
                          <Button size="sm" variant="outline">
                            <Settings className="h-3 w-3 mr-1" />
                            Config
                          </Button>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </motion.div>
            ))}
          </div>

          {/* Gráfico de rendimiento de red */}
          <Card>
            <CardHeader>
              <CardTitle>Rendimiento de Red General</CardTitle>
              <CardDescription>
                Latencia y throughput promedio de todos los gateways
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={300}>
                <LineChart data={networkPerformance}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="time" />
                  <YAxis />
                  <Tooltip />
                  <Line 
                    type="monotone" 
                    dataKey="latency" 
                    stroke="#3b82f6" 
                    strokeWidth={2}
                    name="Latencia (ms)"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="throughput" 
                    stroke="#10b981" 
                    strokeWidth={2}
                    name="Throughput (MB/s)"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="gateways" className="space-y-6">
          <div className="space-y-4">
            {gateways.map((gateway) => (
              <Card key={gateway.id}>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getProtocolIcon(gateway.protocol)}
                      <div>
                        <CardTitle>{gateway.name}</CardTitle>
                        <CardDescription>{gateway.location}</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant="outline">{gateway.protocol.toUpperCase()}</Badge>
                      <Badge 
                        variant={gateway.status === 'online' ? 'default' : 'destructive'}
                      >
                        {gateway.status}
                      </Badge>
                    </div>
                  </div>
                </CardHeader>
                
                <CardContent>
                  <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                    {/* Configuración */}
                    <div>
                      <h4 className="font-medium mb-3">Configuración</h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">IP Address:</span>
                          <span className="font-mono">{gateway.ipAddress}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">MAC Address:</span>
                          <span className="font-mono">{gateway.macAddress}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Firmware:</span>
                          <span>{gateway.firmware}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Algoritmos:</span>
                          <span>{gateway.edgeComputing.algorithms.length}</span>
                        </div>
                      </div>
                    </div>
                    
                    {/* Recursos */}
                    {gateway.edgeComputing.enabled && (
                      <div>
                        <h4 className="font-medium mb-3">Recursos Edge</h4>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span className="text-gray-600">CPU:</span>
                            <span>{gateway.edgeComputing.cpuUsage}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Memoria:</span>
                            <span>{gateway.edgeComputing.memoryUsage}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Storage:</span>
                            <span>{gateway.edgeComputing.storageUsage}%</span>
                          </div>
                          <div className="flex justify-between">
                            <span className="text-gray-600">Local Storage:</span>
                            <span>{gateway.edgeComputing.localStorage}GB</span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {/* Sensores */}
                    <div>
                      <h4 className="font-medium mb-3">Sensores Conectados</h4>
                      <div className="text-sm">
                        <div className="text-lg font-bold text-blue-600">
                          {gateway.connectedSensors.length}
                        </div>
                        <div className="text-gray-600">dispositivos activos</div>
                      </div>
                    </div>
                  </div>
                  
                  <div className="mt-4 pt-4 border-t">
                    <div className="flex items-center space-x-2">
                      <Button size="sm" variant="outline">
                        <Edit className="h-3 w-3 mr-1" />
                        Editar
                      </Button>
                      <Button size="sm" variant="outline">
                        <Monitor className="h-3 w-3 mr-1" />
                        Monitorear
                      </Button>
                      <Button size="sm" variant="outline">
                        <Settings className="h-3 w-3 mr-1" />
                        Configurar
                      </Button>
                      <Button size="sm" variant="destructive">
                        <Trash2 className="h-3 w-3 mr-1" />
                        Eliminar
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="network" className="space-y-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Latencia de Red</CardTitle>
                <CardDescription>Tiempo de respuesta promedio por protocolo</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={networkPerformance}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    <Area 
                      type="monotone" 
                      dataKey="latency" 
                      stroke="#3b82f6" 
                      fill="#3b82f6" 
                      fillOpacity={0.3}
                      name="Latencia (ms)"
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
            
            <Card>
              <CardHeader>
                <CardTitle>Throughput de Red</CardTitle>
                <CardDescription>Ancho de banda utilizado por gateway</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={[
                    ...gateways.map(gateway => ({
                      name: gateway.name,
                      throughput: Math.random() * 100 + 50
                    }))
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" angle={-45} textAnchor="end" height={60} />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="throughput" fill="#10b981" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="maintenance" className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Programación de Mantenimiento</CardTitle>
              <CardDescription>
                Calendario de actividades de mantenimiento preventivo
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {gateways.map((gateway) => (
                  <div key={gateway.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{gateway.name}</h4>
                      <Badge variant="outline">Próxima revisión: 2024-12-15</Badge>
                    </div>
                    <div className="grid grid-cols-3 gap-4 text-sm">
                      <div>
                        <span className="text-gray-600">Última actualización:</span>
                        <div>2024-11-01</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Próximo firmware:</span>
                        <div>v3.2.2</div>
                      </div>
                      <div>
                        <span className="text-gray-600">Estado:</span>
                        <div className="text-green-600">Al día</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default GatewayManagement;
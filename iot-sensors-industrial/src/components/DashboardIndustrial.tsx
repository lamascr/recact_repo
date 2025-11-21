import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { 
  Activity, 
  AlertTriangle, 
  CheckCircle, 
  XCircle, 
  Wifi, 
  WifiOff, 
  Gauge,
  Thermometer,
  Droplets,
  Zap,
  Wind,
  Eye,
  Settings,
  Download,
  RefreshCw
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, BarChart, Bar, PieChart, Pie, Cell } from 'recharts';
import { motion } from 'framer-motion';
import useIoTData from '../hooks/useIoTData';
import { SensorReading } from '../types/iot';

const sensorTypeIcons = {
  temperature: Thermometer,
  humidity: Droplets,
  vibration: Zap,
  pressure: Gauge,
  flow: Activity,
  air_quality: Wind,
  co2: Eye,
  pm25: Eye,
  noise: Activity,
  power: Zap,
  voltage: Zap,
  current: Zap
};

const statusColors = {
  normal: 'bg-green-500',
  warning: 'bg-yellow-500',
  critical: 'bg-red-500',
  offline: 'bg-gray-500'
};

const DashboardIndustrial: React.FC = () => {
  const {
    sensors,
    readings,
    gateways,
    alerts,
    systemHealth,
    isConnected,
    loading,
    getLatestReading,
    getSensorsByType,
    getActiveAlerts,
    refreshData,
    reconnect
  } = useIoTData();

  const [selectedTimeRange, setSelectedTimeRange] = useState('1h');
  const [selectedSensorType, setSelectedSensorType] = useState<string>('all');

  // Calcular estadísticas por tipo de sensor
  const sensorStats = useMemo(() => {
    const stats = new Map();
    
    sensors.forEach(sensor => {
      const latestReading = getLatestReading(sensor.id);
      const typeStats = stats.get(sensor.type) || { total: 0, online: 0, warnings: 0, critical: 0, values: [] };
      
      typeStats.total++;
      if (sensor.status === 'online') typeStats.online++;
      if (latestReading?.status === 'warning') typeStats.warnings++;
      if (latestReading?.status === 'critical') typeStats.critical++;
      if (latestReading) typeStats.values.push(latestReading.value);
      
      stats.set(sensor.type, typeStats);
    });

    return Array.from(stats.entries()).map(([type, data]) => ({
      type,
      ...data,
      avgValue: data.values.length > 0 ? data.values.reduce((a, b) => a + b, 0) / data.values.length : 0,
      onlinePercentage: data.total > 0 ? (data.online / data.total) * 100 : 0
    }));
  }, [sensors, readings, getLatestReading]);

  // Datos para gráfico de tendencias
  const trendData = useMemo(() => {
    const now = new Date();
    const interval = selectedTimeRange === '1h' ? 5 * 60 * 1000 : selectedTimeRange === '24h' ? 60 * 60 * 1000 : 6 * 60 * 60 * 1000;
    const points = selectedTimeRange === '1h' ? 12 : selectedTimeRange === '24h' ? 24 : 24;
    
    return Array.from({ length: points }, (_, i) => {
      const timestamp = new Date(now.getTime() - (points - 1 - i) * interval);
      return {
        time: timestamp.toLocaleTimeString('es-ES', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        ...sensorStats.reduce((acc, stat) => {
          acc[stat.type] = stat.avgValue + (Math.random() - 0.5) * stat.avgValue * 0.1;
          return acc;
        }, {} as Record<string, number>)
      };
    });
  }, [selectedTimeRange, sensorStats]);

  // Distribución de alertas
  const alertDistribution = useMemo(() => {
    const critical = alerts.filter(a => a.type === 'critical' && !a.resolvedAt).length;
    const warning = alerts.filter(a => a.type === 'warning' && !a.resolvedAt).length;
    const offline = alerts.filter(a => a.type === 'device_offline' && !a.resolvedAt).length;
    
    return [
      { name: 'Críticas', value: critical, color: '#ef4444' },
      { name: 'Advertencias', value: warning, color: '#f59e0b' },
      { name: 'Desconectados', value: offline, color: '#6b7280' }
    ];
  }, [alerts]);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <motion.div
          animate={{ rotate: 360 }}
          transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
        >
          <RefreshCw className="h-8 w-8 animate-spin text-blue-600" />
        </motion.div>
        <span className="ml-2 text-lg">Cargando sistema IoT industrial...</span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">
              Monitoreo Ambiental Industrial IoT
            </h1>
            <p className="text-gray-600 mt-1">
              Sistema integral de sensores industriales con protocolos Modbus, OPC-UA y edge computing
            </p>
          </div>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2">
              {isConnected ? (
                <Wifi className="h-5 w-5 text-green-500" />
              ) : (
                <WifiOff className="h-5 w-5 text-red-500" />
              )}
              <span className="text-sm font-medium">
                {isConnected ? 'Conectado' : 'Desconectado'}
              </span>
            </div>
            
            <Button onClick={refreshData} variant="outline" size="sm">
              <RefreshCw className="h-4 w-4 mr-2" />
              Actualizar
            </Button>
            
            <Button onClick={reconnect} variant="outline" size="sm">
              <Wifi className="h-4 w-4 mr-2" />
              Reconectar
            </Button>
          </div>
        </div>

        {/* Estado del Sistema */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Estado General</p>
                  <p className={`text-2xl font-bold ${
                    systemHealth.overall === 'healthy' ? 'text-green-600' :
                    systemHealth.overall === 'warning' ? 'text-yellow-600' : 'text-red-600'
                  }`}>
                    {systemHealth.overall === 'healthy' ? 'Saludable' :
                     systemHealth.overall === 'warning' ? 'Advertencia' : 'Crítico'}
                  </p>
                </div>
                <CheckCircle className={`h-8 w-8 ${
                  systemHealth.overall === 'healthy' ? 'text-green-500' :
                  systemHealth.overall === 'warning' ? 'text-yellow-500' : 'text-red-500'
                }`} />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Gateways Online</p>
                  <p className="text-2xl font-bold text-blue-600">
                    {systemHealth.gateways}
                  </p>
                </div>
                <Activity className="h-8 w-8 text-blue-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Sensores Activos</p>
                  <p className="text-2xl font-bold text-green-600">
                    {systemHealth.onlineSensors}/{systemHealth.totalSensors}
                  </p>
                </div>
                <Gauge className="h-8 w-8 text-green-500" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm font-medium text-gray-600">Alertas Críticas</p>
                  <p className="text-2xl font-bold text-red-600">
                    {systemHealth.criticalAlerts}
                  </p>
                </div>
                <AlertTriangle className="h-8 w-8 text-red-500" />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Pestañas Principales */}
      <Tabs defaultValue="overview" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="overview">Resumen</TabsTrigger>
          <TabsTrigger value="sensors">Sensores</TabsTrigger>
          <TabsTrigger value="protocols">Protocolos</TabsTrigger>
          <TabsTrigger value="analytics">Analítica</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          {/* Grid de Sensores por Tipo */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {sensorStats.map((stat) => {
              const Icon = sensorTypeIcons[stat.type as keyof typeof sensorTypeIcons] || Gauge;
              return (
                <motion.div
                  key={stat.type}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.3 }}
                >
                  <Card className="cursor-pointer hover:shadow-lg transition-shadow"
                    onClick={() => setSelectedSensorType(stat.type)}>
                    <CardHeader className="pb-3">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <Icon className="h-6 w-6 text-blue-600" />
                          <div>
                            <CardTitle className="text-lg capitalize">
                              {stat.type.replace('_', ' ')}
                            </CardTitle>
                            <CardDescription>
                              {stat.online}/{stat.total} sensores activos
                            </CardDescription>
                          </div>
                        </div>
                        <Badge 
                          variant={stat.onlinePercentage > 90 ? "default" : "secondary"}
                          className={stat.onlinePercentage > 90 ? "bg-green-100 text-green-800" : "bg-yellow-100 text-yellow-800"}
                        >
                          {stat.onlinePercentage.toFixed(0)}%
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent>
                      <div className="space-y-3">
                        <div className="flex justify-between text-sm">
                          <span>Valor promedio:</span>
                          <span className="font-medium">{stat.avgValue.toFixed(2)}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Advertencias:</span>
                          <span className="text-yellow-600 font-medium">{stat.warnings}</span>
                        </div>
                        <div className="flex justify-between text-sm">
                          <span>Críticas:</span>
                          <span className="text-red-600 font-medium">{stat.critical}</span>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                </motion.div>
              );
            })}
          </div>

          {/* Gráficos de Tendencias */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <div className="flex justify-between items-center">
                  <CardTitle>Tendencias de Sensores</CardTitle>
                  <select 
                    value={selectedTimeRange} 
                    onChange={(e) => setSelectedTimeRange(e.target.value)}
                    className="px-3 py-1 border rounded text-sm"
                  >
                    <option value="1h">Última hora</option>
                    <option value="24h">Último día</option>
                    <option value="7d">Última semana</option>
                  </select>
                </div>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={trendData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="time" />
                    <YAxis />
                    <Tooltip />
                    {sensorStats.slice(0, 4).map((stat, index) => (
                      <Line
                        key={stat.type}
                        type="monotone"
                        dataKey={stat.type}
                        stroke={['#3b82f6', '#ef4444', '#10b981', '#f59e0b'][index]}
                        strokeWidth={2}
                        dot={false}
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Distribución de Alertas</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={alertDistribution}
                      cx="50%"
                      cy="50%"
                      innerRadius={60}
                      outerRadius={100}
                      paddingAngle={5}
                      dataKey="value"
                    >
                      {alertDistribution.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={entry.color} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
                <div className="mt-4 space-y-2">
                  {alertDistribution.map((item, index) => (
                    <div key={index} className="flex items-center justify-between">
                      <div className="flex items-center space-x-2">
                        <div 
                          className="w-3 h-3 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-sm">{item.name}</span>
                      </div>
                      <span className="text-sm font-medium">{item.value}</span>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="sensors" className="space-y-6">
          {/* Lista detallada de sensores */}
          <Card>
            <CardHeader>
              <CardTitle>Lista de Sensores IoT Industriales</CardTitle>
              <CardDescription>
                Estado en tiempo real de todos los sensores conectados
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b">
                      <th className="text-left p-2">Sensor</th>
                      <th className="text-left p-2">Tipo</th>
                      <th className="text-left p-2">Ubicación</th>
                      <th className="text-left p-2">Protocolo</th>
                      <th className="text-left p-2">Estado</th>
                      <th className="text-left p-2">Último Valor</th>
                      <th className="text-left p-2">Gateway</th>
                    </tr>
                  </thead>
                  <tbody>
                    {sensors.map((sensor) => {
                      const latestReading = getLatestReading(sensor.id);
                      const Icon = sensorTypeIcons[sensor.type as keyof typeof sensorTypeIcons] || Gauge;
                      return (
                        <tr key={sensor.id} className="border-b hover:bg-gray-50">
                          <td className="p-2">
                            <div className="flex items-center space-x-2">
                              <Icon className="h-4 w-4" />
                              <span className="font-medium">{sensor.name}</span>
                            </div>
                          </td>
                          <td className="p-2 capitalize">{sensor.type.replace('_', ' ')}</td>
                          <td className="p-2">{sensor.location}</td>
                          <td className="p-2">
                            <Badge variant="outline">{sensor.protocol.toUpperCase()}</Badge>
                          </td>
                          <td className="p-2">
                            <div className="flex items-center space-x-2">
                              <div className={`w-2 h-2 rounded-full ${
                                sensor.status === 'online' ? 'bg-green-500' : 'bg-red-500'
                              }`} />
                              <span className="capitalize">{sensor.status}</span>
                            </div>
                          </td>
                          <td className="p-2">
                            {latestReading ? (
                              <div className="flex items-center space-x-2">
                                <span className="font-medium">
                                  {latestReading.value} {latestReading.unit}
                                </span>
                                <Badge 
                                  variant={latestReading.status === 'normal' ? 'default' : 'destructive'}
                                  className={`text-xs ${statusColors[latestReading.status]}`}
                                >
                                  {latestReading.status}
                                </Badge>
                              </div>
                            ) : (
                              <span className="text-gray-400">Sin datos</span>
                            )}
                          </td>
                          <td className="p-2">
                            <span className="text-sm">{sensor.gatewayId}</span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="protocols" className="space-y-6">
          {/* Información de protocolos industriales */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Activity className="h-5 w-5" />
                  <span>Protocolo Modbus</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span>Estado:</span>
                    <Badge className="bg-green-100 text-green-800">Activo</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Dispositivos:</span>
                    <span>12 sensores</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Latencia:</span>
                    <span>25ms promedio</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Tasa de error:</span>
                    <span className="text-green-600">0.1%</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Zap className="h-5 w-5" />
                  <span>Protocolo OPC-UA</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span>Estado:</span>
                    <Badge className="bg-green-100 text-green-800">Activo</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Dispositivos:</span>
                    <span>6 sensores</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Latencia:</span>
                    <span>15ms promedio</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Seguridad:</span>
                    <span className="text-blue-600">Cifrado</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center space-x-2">
                  <Wind className="h-5 w-5" />
                  <span>Protocolo MQTT</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  <div className="flex justify-between">
                    <span>Estado:</span>
                    <Badge className="bg-green-100 text-green-800">Activo</Badge>
                  </div>
                  <div className="flex justify-between">
                    <span>Dispositivos:</span>
                    <span>8 sensores</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Latencia:</span>
                    <span>10ms promedio</span>
                  </div>
                  <div className="flex justify-between">
                    <span>QoS:</span>
                    <span>1 (Al menos una vez)</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Edge Computing */}
          <Card>
            <CardHeader>
              <CardTitle>Edge Computing</CardTitle>
              <CardDescription>
                Procesamiento local en gateways IoT industriales
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                {gateways.map((gateway) => (
                  <div key={gateway.id} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <h4 className="font-medium">{gateway.name}</h4>
                      <div className={`w-2 h-2 rounded-full ${
                        gateway.status === 'online' ? 'bg-green-500' : 'bg-red-500'
                      }`} />
                    </div>
                    
                    {gateway.edgeComputing.enabled ? (
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span>CPU:</span>
                          <span>{gateway.edgeComputing.cpuUsage}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Memoria:</span>
                          <span>{gateway.edgeComputing.memoryUsage}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Almacenamiento:</span>
                          <span>{gateway.edgeComputing.storageUsage}%</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Algoritmos:</span>
                          <span>{gateway.edgeComputing.algorithms.length}</span>
                        </div>
                      </div>
                    ) : (
                      <p className="text-gray-500 text-sm">Edge computing deshabilitado</p>
                    )}
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          {/* Analítica avanzada */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Métricas de Rendimiento</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={[
                    { name: 'Sensores', value: systemHealth.onlineSensors },
                    { name: 'Gateways', value: systemHealth.gateways },
                    { name: 'Alertas', value: systemHealth.alerts },
                    { name: 'Críticas', value: systemHealth.criticalAlerts }
                  ]}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="name" />
                    <YAxis />
                    <Tooltip />
                    <Bar dataKey="value" fill="#3b82f6" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Latencia de Red</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="text-center">
                    <div className="text-3xl font-bold text-blue-600">
                      {systemHealth.networkLatency.toFixed(1)}ms
                    </div>
                    <p className="text-sm text-gray-600">Latencia promedio</p>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Modbus RTU:</span>
                      <span className="font-medium">25ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span>OPC-UA:</span>
                      <span className="font-medium">15ms</span>
                    </div>
                    <div className="flex justify-between">
                      <span>MQTT:</span>
                      <span className="font-medium">10ms</span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default DashboardIndustrial;
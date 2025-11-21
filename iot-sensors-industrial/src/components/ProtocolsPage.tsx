import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { 
  Network, 
  Server, 
  Activity, 
  Shield, 
  Zap, 
  Globe,
  Settings,
  Play,
  Pause,
  RotateCcw,
  AlertCircle,
  CheckCircle,
  Clock,
  TrendingUp,
  Database,
  Lock,
  Unlock
} from 'lucide-react';
import { ResponsiveContainer, LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, AreaChart, Area } from 'recharts';
import { motion } from 'framer-motion';
import { IndustrialProtocol, ProtocolConnection, ProtocolStatistics } from '../types/iot';

const ProtocolsPage: React.FC = () => {
  const [selectedProtocol, setSelectedProtocol] = useState<string>('modbus');
  const [simulationEnabled, setSimulationEnabled] = useState(true);

  // Datos simulados de protocolos industriales
  const protocols: IndustrialProtocol[] = [
    {
      name: 'Modbus RTU',
      type: 'modbus',
      status: 'active',
      connection: {
        connected: true,
        lastConnection: new Date(),
        retryCount: 0,
        maxRetries: 3,
        timeout: 5000
      },
      statistics: {
        messagesSent: 1247,
        messagesReceived: 1245,
        errors: 2,
        avgResponseTime: 25.3,
        dataIntegrity: 99.8
      }
    },
    {
      name: 'OPC-UA',
      type: 'opcua',
      status: 'active',
      connection: {
        connected: true,
        lastConnection: new Date(),
        retryCount: 1,
        maxRetries: 5,
        timeout: 10000
      },
      statistics: {
        messagesSent: 892,
        messagesReceived: 890,
        errors: 1,
        avgResponseTime: 15.7,
        dataIntegrity: 99.9
      }
    },
    {
      name: 'MQTT',
      type: 'mqtt',
      status: 'active',
      connection: {
        connected: true,
        lastConnection: new Date(),
        retryCount: 0,
        maxRetries: 3,
        timeout: 3000
      },
      statistics: {
        messagesSent: 2156,
        messagesReceived: 2156,
        errors: 0,
        avgResponseTime: 8.2,
        dataIntegrity: 100.0
      }
    },
    {
      name: 'Ethernet/IP',
      type: 'ethernet_ip',
      status: 'inactive',
      connection: {
        connected: false,
        lastConnection: new Date(Date.now() - 300000),
        retryCount: 3,
        maxRetries: 3,
        timeout: 15000
      },
      statistics: {
        messagesSent: 0,
        messagesReceived: 0,
        errors: 12,
        avgResponseTime: 0,
        dataIntegrity: 0
      }
    }
  ];

  // Datos de rendimiento simulados
  const performanceData = React.useMemo(() => {
    const now = new Date();
    const points = 24; // 24 horas de datos
    return Array.from({ length: points }, (_, i) => {
      const timestamp = new Date(now.getTime() - (points - 1 - i) * 60 * 60 * 1000);
      return {
        time: timestamp.toLocaleTimeString('es-ES', { hour: '2-digit' }),
        modbus: 20 + Math.random() * 10,
        opcua: 12 + Math.random() * 8,
        mqtt: 6 + Math.random() * 4,
        ethernet: 0,
        throughput: 500 + Math.random() * 200
      };
    });
  }, []);

  const getProtocolIcon = (type: string) => {
    switch (type) {
      case 'modbus':
        return <Network className="h-6 w-6" />;
      case 'opcua':
        return <Server className="h-6 w-6" />;
      case 'mqtt':
        return <Activity className="h-6 w-6" />;
      case 'ethernet_ip':
        return <Globe className="h-6 w-6" />;
      default:
        return <Network className="h-6 w-6" />;
    }
  };

  const getProtocolColor = (type: string) => {
    switch (type) {
      case 'modbus':
        return 'text-blue-600';
      case 'opcua':
        return 'text-green-600';
      case 'mqtt':
        return 'text-purple-600';
      case 'ethernet_ip':
        return 'text-orange-600';
      default:
        return 'text-gray-600';
    }
  };

  const getStatusBadge = (status: string, connected: boolean) => {
    if (!connected) {
      return <Badge variant="destructive">Desconectado</Badge>;
    }
    
    switch (status) {
      case 'active':
        return <Badge className="bg-green-100 text-green-800">Activo</Badge>;
      case 'inactive':
        return <Badge variant="secondary">Inactivo</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="outline">Desconocido</Badge>;
    }
  };

  const selectedProtocolData = protocols.find(p => p.type === selectedProtocol);

  const modbusConfig = {
    baudRate: '115200',
    dataBits: 8,
    parity: 'None',
    stopBits: 1,
    timeout: '5s',
    retries: 3,
    slaveAddress: '1-247'
  };

  const opcuaConfig = {
    endpoint: 'opc.tcp://192.168.1.100:4840',
    securityPolicy: 'Basic256Sha256',
    securityMode: 'SignAndEncrypt',
    certificateValidation: true,
    sessionTimeout: '3600s',
    publishingInterval: '100ms'
  };

  const mqttConfig = {
    brokerUrl: 'mqtt://192.168.1.200:1883',
    qos: 1,
    keepAlive: '60s',
    cleanSession: true,
    username: 'iot_industrial',
    password: '••••••••',
    clientId: 'gateway_001'
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Protocolos Industriales IoT</h1>
          <p className="text-gray-600 mt-1">
            Monitoreo y configuración de protocolos de comunicación industrial
          </p>
        </div>
        
        <div className="flex items-center space-x-4">
          <Button
            variant={simulationEnabled ? "default" : "outline"}
            onClick={() => setSimulationEnabled(!simulationEnabled)}
          >
            {simulationEnabled ? <Pause className="h-4 w-4 mr-2" /> : <Play className="h-4 w-4 mr-2" />}
            {simulationEnabled ? 'Pausar' : 'Iniciar'} Simulación
          </Button>
          
          <Button variant="outline">
            <Settings className="h-4 w-4 mr-2" />
            Configuración Global
          </Button>
        </div>
      </div>

      {/* Resumen de protocolos */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {protocols.map((protocol, index) => (
          <motion.div
            key={protocol.type}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.3, delay: index * 0.1 }}
          >
            <Card 
              className={`cursor-pointer transition-all hover:shadow-md ${
                selectedProtocol === protocol.type ? 'ring-2 ring-blue-500' : ''
              }`}
              onClick={() => setSelectedProtocol(protocol.type)}
            >
              <CardContent className="p-6">
                <div className="flex items-center justify-between mb-4">
                  <div className={`${getProtocolColor(protocol.type)}`}>
                    {getProtocolIcon(protocol.type)}
                  </div>
                  {getStatusBadge(protocol.status, protocol.connection.connected)}
                </div>
                
                <h3 className="font-semibold text-gray-900 mb-2">{protocol.name}</h3>
                
                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Mensajes:</span>
                    <span className="font-medium">
                      {protocol.statistics.messagesSent.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Latencia:</span>
                    <span className="font-medium">
                      {protocol.statistics.avgResponseTime.toFixed(1)}ms
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Integridad:</span>
                    <span className={`font-medium ${
                      protocol.statistics.dataIntegrity > 99 ? 'text-green-600' : 'text-yellow-600'
                    }`}>
                      {protocol.statistics.dataIntegrity.toFixed(1)}%
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        ))}
      </div>

      {/* Detalles del protocolo seleccionado */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className={getProtocolColor(selectedProtocol)}>
                {getProtocolIcon(selectedProtocol)}
              </div>
              <div>
                <CardTitle>{selectedProtocolData?.name}</CardTitle>
                <CardDescription>
                  Configuración y estadísticas detalladas
                </CardDescription>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              {selectedProtocolData?.connection.connected ? (
                <CheckCircle className="h-5 w-5 text-green-500" />
              ) : (
                <AlertCircle className="h-5 w-5 text-red-500" />
              )}
              <span className="text-sm">
                {selectedProtocolData?.connection.connected ? 'Conectado' : 'Desconectado'}
              </span>
            </div>
          </div>
        </CardHeader>
        
        <CardContent>
          <Tabs defaultValue="overview" className="space-y-4">
            <TabsList>
              <TabsTrigger value="overview">Resumen</TabsTrigger>
              <TabsTrigger value="configuration">Configuración</TabsTrigger>
              <TabsTrigger value="monitoring">Monitoreo</TabsTrigger>
              <TabsTrigger value="security">Seguridad</TabsTrigger>
            </TabsList>
            
            <TabsContent value="overview" className="space-y-4">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Estadísticas de Conexión</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Mensajes enviados:</span>
                      <span className="font-medium">
                        {selectedProtocolData?.statistics.messagesSent.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Mensajes recibidos:</span>
                      <span className="font-medium">
                        {selectedProtocolData?.statistics.messagesReceived.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Errores:</span>
                      <span className="text-red-600 font-medium">
                        {selectedProtocolData?.statistics.errors}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Tasa de éxito:</span>
                      <span className="text-green-600 font-medium">
                        {(((selectedProtocolData?.statistics.messagesReceived || 0) / 
                          (selectedProtocolData?.statistics.messagesSent || 1)) * 100).toFixed(2)}%
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Rendimiento</h4>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">Latencia promedio:</span>
                      <span className="font-medium">
                        {selectedProtocolData?.statistics.avgResponseTime.toFixed(1)}ms
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Integridad de datos:</span>
                      <span className="text-green-600 font-medium">
                        {selectedProtocolData?.statistics.dataIntegrity.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Última conexión:</span>
                      <span className="font-medium">
                        {new Date(selectedProtocolData?.connection.lastConnection || new Date()).toLocaleTimeString('es-ES')}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Intentos de reconexión:</span>
                      <span className="text-yellow-600 font-medium">
                        {selectedProtocolData?.connection.retryCount}/{selectedProtocolData?.connection.maxRetries}
                      </span>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h4 className="font-medium text-gray-900">Estado del Sistema</h4>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Estado:</span>
                      {getStatusBadge(selectedProtocolData?.status || 'inactive', selectedProtocolData?.connection.connected || false)}
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Timeout:</span>
                      <span className="font-medium">
                        {(selectedProtocolData?.connection.timeout || 0) / 1000}s
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-600">Seguridad:</span>
                      <div className="flex items-center space-x-1">
                        {selectedProtocol === 'opcua' ? (
                          <Lock className="h-4 w-4 text-green-500" />
                        ) : (
                          <Unlock className="h-4 w-4 text-gray-500" />
                        )}
                        <span className="text-sm">
                          {selectedProtocol === 'opcua' ? 'Cifrado' : 'Básico'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </TabsContent>
            
            <TabsContent value="configuration" className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {selectedProtocol === 'modbus' && (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Configuración Modbus RTU</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <label className="text-gray-600">Baud Rate:</label>
                            <div className="font-medium">{modbusConfig.baudRate}</div>
                          </div>
                          <div>
                            <label className="text-gray-600">Data Bits:</label>
                            <div className="font-medium">{modbusConfig.dataBits}</div>
                          </div>
                          <div>
                            <label className="text-gray-600">Parity:</label>
                            <div className="font-medium">{modbusConfig.parity}</div>
                          </div>
                          <div>
                            <label className="text-gray-600">Stop Bits:</label>
                            <div className="font-medium">{modbusConfig.stopBits}</div>
                          </div>
                          <div>
                            <label className="text-gray-600">Timeout:</label>
                            <div className="font-medium">{modbusConfig.timeout}</div>
                          </div>
                          <div>
                            <label className="text-gray-600">Retries:</label>
                            <div className="font-medium">{modbusConfig.retries}</div>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                    
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-lg">Registros Configurados</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between p-2 bg-gray-50 rounded">
                            <span>40001-40002</span>
                            <span>Temperatura (Float32)</span>
                          </div>
                          <div className="flex justify-between p-2 bg-gray-50 rounded">
                            <span>40003-40004</span>
                            <span>Humedad (Float32)</span>
                          </div>
                          <div className="flex justify-between p-2 bg-gray-50 rounded">
                            <span>40005-40006</span>
                            <span>Presión (Float32)</span>
                          </div>
                          <div className="flex justify-between p-2 bg-gray-50 rounded">
                            <span>40007</span>
                            <span>Estado Sistema (UInt16)</span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )}
                
                {selectedProtocol === 'opcua' && (
                  <Card className="lg:col-span-2">
                    <CardHeader>
                      <CardTitle className="text-lg">Configuración OPC-UA</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <div>
                            <label className="text-sm text-gray-600">Endpoint URL:</label>
                            <div className="font-mono text-sm bg-gray-50 p-2 rounded">
                              {opcuaConfig.endpoint}
                            </div>
                          </div>
                          <div>
                            <label className="text-sm text-gray-600">Security Policy:</label>
                            <div className="font-medium">{opcuaConfig.securityPolicy}</div>
                          </div>
                          <div>
                            <label className="text-sm text-gray-600">Security Mode:</label>
                            <div className="font-medium">{opcuaConfig.securityMode}</div>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          <div>
                            <label className="text-sm text-gray-600">Session Timeout:</label>
                            <div className="font-medium">{opcuaConfig.sessionTimeout}</div>
                          </div>
                          <div>
                            <label className="text-sm text-gray-600">Publishing Interval:</label>
                            <div className="font-medium">{opcuaConfig.publishingInterval}</div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Shield className="h-4 w-4 text-green-500" />
                            <span className="text-sm">Certificate Validation Enabled</span>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <h5 className="font-medium text-gray-900 mb-2">Nodos Configurados</h5>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between p-2 bg-gray-50 rounded">
                            <span className="font-mono">ns=2;s=Sensors.Temperature</span>
                            <span>Temperatura</span>
                          </div>
                          <div className="flex justify-between p-2 bg-gray-50 rounded">
                            <span className="font-mono">ns=2;s=Sensors.Humidity</span>
                            <span>Humedad</span>
                          </div>
                          <div className="flex justify-between p-2 bg-gray-50 rounded">
                            <span className="font-mono">ns=2;s=Sensors.Pressure</span>
                            <span>Presión</span>
                          </div>
                          <div className="flex justify-between p-2 bg-gray-50 rounded">
                            <span className="font-mono">ns=2;s=System.Status</span>
                            <span>Estado Sistema</span>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
                
                {selectedProtocol === 'mqtt' && (
                  <Card className="lg:col-span-2">
                    <CardHeader>
                      <CardTitle className="text-lg">Configuración MQTT</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="grid grid-cols-2 gap-6">
                        <div className="space-y-3">
                          <div>
                            <label className="text-sm text-gray-600">Broker URL:</label>
                            <div className="font-mono text-sm bg-gray-50 p-2 rounded">
                              {mqttConfig.brokerUrl}
                            </div>
                          </div>
                          <div>
                            <label className="text-sm text-gray-600">QoS:</label>
                            <div className="font-medium">{mqttConfig.qos}</div>
                          </div>
                          <div>
                            <label className="text-sm text-gray-600">Client ID:</label>
                            <div className="font-mono text-sm bg-gray-50 p-2 rounded">
                              {mqttConfig.clientId}
                            </div>
                          </div>
                        </div>
                        
                        <div className="space-y-3">
                          <div>
                            <label className="text-sm text-gray-600">Keep Alive:</label>
                            <div className="font-medium">{mqttConfig.keepAlive}</div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <CheckCircle className="h-4 w-4 text-green-500" />
                            <span className="text-sm">Clean Session</span>
                          </div>
                          <div>
                            <label className="text-sm text-gray-600">Authentication:</label>
                            <div className="font-medium">Username/Password</div>
                          </div>
                        </div>
                      </div>
                      
                      <div>
                        <h5 className="font-medium text-gray-900 mb-2">Topics Suscritos</h5>
                        <div className="space-y-1 text-sm">
                          <div className="flex justify-between p-2 bg-gray-50 rounded">
                            <span className="font-mono">sensors/temperature/+</span>
                            <Badge variant="outline">QoS 1</Badge>
                          </div>
                          <div className="flex justify-between p-2 bg-gray-50 rounded">
                            <span className="font-mono">sensors/humidity/+</span>
                            <Badge variant="outline">QoS 1</Badge>
                          </div>
                          <div className="flex justify-between p-2 bg-gray-50 rounded">
                            <span className="font-mono">sensors/pressure/+</span>
                            <Badge variant="outline">QoS 1</Badge>
                          </div>
                          <div className="flex justify-between p-2 bg-gray-50 rounded">
                            <span className="font-mono">system/status/+</span>
                            <Badge variant="outline">QoS 0</Badge>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>
            
            <TabsContent value="monitoring" className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle>Tendencia de Latencia</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <LineChart data={performanceData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="time" />
                        <YAxis />
                        <Tooltip />
                        <Line
                          type="monotone"
                          dataKey={selectedProtocol}
                          stroke="#3b82f6"
                          strokeWidth={2}
                          dot={false}
                        />
                      </LineChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Throughput de Mensajes</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ResponsiveContainer width="100%" height={300}>
                      <AreaChart data={performanceData}>
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="time" />
                        <YAxis />
                        <Tooltip />
                        <Area
                          type="monotone"
                          dataKey="throughput"
                          stroke="#10b981"
                          fill="#10b981"
                          fillOpacity={0.3}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </CardContent>
                </Card>
              </div>
              
              <Card>
                <CardHeader>
                  <CardTitle>Comparativa de Protocolos</CardTitle>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={400}>
                    <LineChart data={performanceData}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="time" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="modbus" stroke="#3b82f6" strokeWidth={2} />
                      <Line type="monotone" dataKey="opcua" stroke="#10b981" strokeWidth={2} />
                      <Line type="monotone" dataKey="mqtt" stroke="#8b5cf6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </TabsContent>
            
            <TabsContent value="security" className="space-y-4">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <Card>
                  <CardHeader>
                    <CardTitle className="flex items-center space-x-2">
                      <Shield className="h-5 w-5" />
                      <span>Configuración de Seguridad</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {selectedProtocol === 'modbus' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-yellow-50 rounded">
                          <div>
                            <h4 className="font-medium">Sin Cifrado</h4>
                            <p className="text-sm text-gray-600">Modbus RTU no soporta cifrado</p>
                          </div>
                          <Unlock className="h-5 w-5 text-yellow-500" />
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span>Autenticación:</span>
                            <span className="text-red-600">No disponible</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Integridad:</span>
                            <span className="text-yellow-600">Básica</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Firewall requerido:</span>
                            <span className="text-blue-600">Recomendado</span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {selectedProtocol === 'opcua' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-green-50 rounded">
                          <div>
                            <h4 className="font-medium">Seguridad Avanzada</h4>
                            <p className="text-sm text-gray-600">Cifrado y autenticación certificados</p>
                          </div>
                          <Lock className="h-5 w-5 text-green-500" />
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span>Cifrado:</span>
                            <span className="text-green-600">AES-256</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Autenticación:</span>
                            <span className="text-green-600">Certificados X.509</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Validación certificados:</span>
                            <span className="text-green-600">Activada</span>
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {selectedProtocol === 'mqtt' && (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between p-3 bg-blue-50 rounded">
                          <div>
                            <h4 className="font-medium">TLS/SSL</h4>
                            <p className="text-sm text-gray-600">Cifrado de extremo a extremo</p>
                          </div>
                          <Shield className="h-5 w-5 text-blue-500" />
                        </div>
                        
                        <div className="space-y-2">
                          <div className="flex justify-between">
                            <span>Cifrado:</span>
                            <span className="text-green-600">TLS 1.3</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Autenticación:</span>
                            <span className="text-green-600">Username/Password + TLS</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Topic ACL:</span>
                            <span className="text-green-600">Configurado</span>
                          </div>
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
                
                <Card>
                  <CardHeader>
                    <CardTitle>Certificados y Claves</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {selectedProtocol === 'opcua' && (
                      <div className="space-y-3">
                        <div>
                          <h4 className="font-medium mb-2">Certificado del Cliente</h4>
                          <div className="bg-gray-50 p-3 rounded text-xs font-mono">
                            CN=IoT-Gateway-001<br/>
                            O=Industrial Corp<br/>
                            C=ES<br/>
                            Valid: 2024-01-01 to 2025-12-31
                          </div>
                        </div>
                        
                        <div>
                          <h4 className="font-medium mb-2">Autoridad Certificadora</h4>
                          <div className="bg-gray-50 p-3 rounded text-xs font-mono">
                            CN=Industrial-CA<br/>
                            O=Industrial Corp Root CA<br/>
                            Valid: 2020-01-01 to 2030-12-31
                          </div>
                        </div>
                      </div>
                    )}
                    
                    {selectedProtocol === 'mqtt' && (
                      <div className="space-y-3">
                        <div>
                          <h4 className="font-medium mb-2">Configuración TLS</h4>
                          <div className="space-y-2 text-sm">
                            <div className="flex justify-between">
                              <span>Versión TLS:</span>
                              <span>1.3</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Cipher Suite:</span>
                              <span>TLS_AES_256_GCM_SHA384</span>
                            </div>
                            <div className="flex justify-between">
                              <span>Certificado servidor:</span>
                              <span className="text-green-600">Válido</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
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

export default ProtocolsPage;
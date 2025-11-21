import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Progress } from '@/components/ui/progress';
import { 
  Activity, 
  Server, 
  Globe, 
  Shield, 
  Users, 
  TrendingUp, 
  TrendingDown, 
  AlertTriangle,
  CheckCircle,
  Clock,
  Zap
} from 'lucide-react';
import { LineChart, Line, AreaChart, Area, BarChart, Bar, PieChart, Pie, Cell, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';

interface LoadBalancerData {
  regions: {
    [key: string]: {
      name: string;
      location: string;
      servers: Array<{
        id: string;
        url: string;
        weight: number;
        health: boolean;
        responseTime?: number;
        activeConnections?: number;
      }>;
    };
  };
  algorithms: { [key: string]: string };
}

interface HealthMetrics {
  overall: {
    totalRegions: number;
    totalServers: number;
    healthyServers: number;
    unhealthyServers: number;
    avgResponseTime: number;
  };
  regions: {
    [key: string]: {
      servers: Array<{
        id: string;
        health: boolean;
        responseTime: number;
        available: boolean;
      }>;
      healthyServers: number;
      totalServers: number;
      avgResponseTime: number;
    };
  };
}

interface RealtimeMetrics {
  totalRequests: number;
  activeConnections: number;
  requestsPerSecond: number;
  avgResponseTime: number;
  errorRate: number;
  lastUpdate: string;
}

interface FailoverHistory {
  active: any[];
  history: any[];
  summary: {
    total: number;
    completed: number;
    failed: number;
    avgDuration: number;
  };
}

const LoadBalancerDashboard: React.FC = () => {
  const [loadBalancerData, setLoadBalancerData] = useState<LoadBalancerData | null>(null);
  const [healthMetrics, setHealthMetrics] = useState<HealthMetrics | null>(null);
  const [realtimeMetrics, setRealtimeMetrics] = useState<RealtimeMetrics | null>(null);
  const [failoverHistory, setFailoverHistory] = useState<FailoverHistory | null>(null);
  const [sessionStats, setSessionStats] = useState<any>(null);
  const [rateLimitStats, setRateLimitStats] = useState<any>(null);
  const [ws, setWs] = useState<WebSocket | null>(null);
  const [connectionStatus, setConnectionStatus] = useState<'connecting' | 'connected' | 'disconnected'>('disconnected');
  const [alert, setAlert] = useState<{type: 'info' | 'warning' | 'error', message: string} | null>(null);

  // Conexión WebSocket para métricas en tiempo real
  useEffect(() => {
    const connectWebSocket = () => {
      try {
        // Usar Supabase Edge Function para WebSocket
        const supabaseUrl = 'https://acrbnuaggpldadqbrlzm.supabase.co';
        const wsUrl = `wss://acrbnuaggpldadqbrlzm.supabase.co/functions/v1/websocket-server/ws`;
        const websocket = new WebSocket(wsUrl);
        
        websocket.onopen = () => {
          setConnectionStatus('connected');
          setAlert(null);
          websocket.send(JSON.stringify({ type: 'subscribe_metrics' }));
        };

        websocket.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            handleWebSocketMessage(data);
          } catch (error) {
            console.error('Error parsing WebSocket message:', error);
          }
        };

        websocket.onclose = () => {
          setConnectionStatus('disconnected');
          setAlert({ type: 'warning', message: 'Conexión WebSocket perdida. Reconectando...' });
          setTimeout(connectWebSocket, 5000);
        };

        websocket.onerror = (error) => {
          setConnectionStatus('disconnected');
          setAlert({ type: 'error', message: 'Error de conexión WebSocket' });
        };

        setWs(websocket);
      } catch (error) {
        console.error('Error connecting to WebSocket:', error);
        setConnectionStatus('disconnected');
      }
    };

    connectWebSocket();
    return () => {
      if (ws) {
        ws.close();
      }
    };
  }, []);

  const handleWebSocketMessage = (data: any) => {
    switch (data.type) {
      case 'initial_metrics':
      case 'realtime_metrics':
        setRealtimeMetrics(data.data);
        break;
      case 'health_data':
        setHealthMetrics(data.data);
        break;
      case 'metrics_subscription':
        console.log('Suscrito a métricas en tiempo real');
        break;
      case 'error':
        setAlert({ type: 'error', message: data.message });
        break;
    }
  };

  // Cargar datos iniciales
  useEffect(() => {
    const fetchData = async () => {
      try {
        const supabaseUrl = 'https://acrbnuaggpldadqbrlzm.supabase.co';
        const functionsUrl = `${supabaseUrl}/functions/v1/metrics-api`;
        
        const [regionsRes, healthRes, metricsRes, failoverRes, sessionRes, rateLimitRes] = await Promise.all([
          fetch(`${functionsUrl}/regions`, {
            headers: { 'Content-Type': 'application/json' }
          }),
          fetch(`${functionsUrl}/health`, {
            headers: { 'Content-Type': 'application/json' }
          }),
          fetch(`${functionsUrl}/metrics`, {
            headers: { 'Content-Type': 'application/json' }
          }),
          fetch(`${functionsUrl}/failover-history`, {
            headers: { 'Content-Type': 'application/json' }
          }),
          fetch(`${functionsUrl}/sessions`, {
            headers: { 'Content-Type': 'application/json' }
          }),
          fetch(`${functionsUrl}/rate-limits`, {
            headers: { 'Content-Type': 'application/json' }
          })
        ]);

        setLoadBalancerData(await regionsRes.json());
        setHealthMetrics(await healthRes.json());
        setRealtimeMetrics(await metricsRes.json());
        setFailoverHistory(await failoverRes.json());
        setSessionStats(await sessionRes.json());
        setRateLimitStats(await rateLimitRes.json());
      } catch (error) {
        console.error('Error fetching data:', error);
        setAlert({ type: 'error', message: 'Error cargando datos del servidor' });
      }
    };

    fetchData();
    const interval = setInterval(fetchData, 15000); // Actualizar cada 15 segundos
    return () => clearInterval(interval);
  }, []);

  const testAlgorithm = async (algorithm: string) => {
    try {
      const supabaseUrl = 'https://acrbnuaggpldadqbrlzm.supabase.co';
      const functionsUrl = `${supabaseUrl}/functions/v1/metrics-api`;
      
      const response = await fetch(`${functionsUrl}/test-algorithm`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4'}`
        },
        body: JSON.stringify({ 
          algorithm,
          clientIp: '127.0.0.1'
        })
      });
      
      const result = await response.json();
      
      if (result.error) {
        setAlert({ type: 'error', message: `Error en algoritmo: ${result.message}` });
      } else {
        setAlert({ 
          type: 'success', 
          message: `Algoritmo ${algorithm} probado exitosamente. Servidor: ${result.selectedServer?.id || 'N/A'}` 
        });
        console.log('Algorithm test result:', result);
      }
    } catch (error) {
      console.error('Error testing algorithm:', error);
      setAlert({ type: 'error', message: 'Error probando algoritmo' });
    }
  };

  const getStatusColor = (status: boolean) => {
    return status ? 'bg-green-500' : 'bg-red-500';
  };

  const getStatusIcon = (status: boolean) => {
    return status ? <CheckCircle className="w-4 h-4 text-green-500" /> : <AlertTriangle className="w-4 h-4 text-red-500" />;
  };

  const formatDuration = (ms: number) => {
    if (ms < 1000) return `${ms}ms`;
    return `${(ms / 1000).toFixed(2)}s`;
  };

  const getResponseTimeColor = (time: number) => {
    if (time < 100) return 'text-green-600';
    if (time < 500) return 'text-yellow-600';
    return 'text-red-600';
  };

  // Función para probar proxy de load balancing
  const testLoadBalancer = async (algorithm: string) => {
    try {
      const supabaseUrl = 'https://acrbnuaggpldadqbrlzm.supabase.co';
      const functionsUrl = `${supabaseUrl}/functions/v1/load-balancer-proxy`;
      
      const response = await fetch(functionsUrl, {
        method: 'GET',
        headers: {
          'X-Algorithm': algorithm,
          'X-Client-IP': '192.168.1.100',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4'}`
        }
      });
      
      const result = await response.json();
      
      if (result.success) {
        setAlert({ 
          type: 'success', 
          message: `Proxy exitoso con ${algorithm}: ${result.data.loadBalancer.region} → ${result.data.loadBalancer.selectedServer}` 
        });
      } else {
        setAlert({ type: 'error', message: `Proxy fallido: ${result.message}` });
      }
    } catch (error) {
      console.error('Error testing load balancer:', error);
      setAlert({ type: 'error', message: 'Error en proxy de load balancing' });
    }
  };

  // Función para ejecutar health check manual
  const runHealthCheck = async () => {
    try {
      const supabaseUrl = 'https://acrbnuaggpldadqbrlzm.supabase.co';
      const functionsUrl = `${supabaseUrl}/functions/v1/health-checker`;
      
      setAlert({ type: 'info', message: 'Ejecutando health check...' });
      
      const response = await fetch(functionsUrl, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY || 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFjcmJudWFnZ3BsZGFkcWJybHptIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NjIxMDg2MzYsImV4cCI6MjA3NzY4NDYzNn0.-M1LUOAiDw-w52-PPewO1Mwd95Jgx0w3QVMNLAv__L4'}`
        },
        body: JSON.stringify({ manual: true })
      });
      
      const result = await response.json();
      
      if (result.success) {
        setAlert({ 
          type: 'success', 
          message: `Health check completado: ${result.summary.healthyServers}/${result.summary.totalServers} servidores saludables` 
        });
      } else {
        setAlert({ type: 'error', message: `Health check fallido: ${result.message}` });
      }
    } catch (error) {
      console.error('Error running health check:', error);
      setAlert({ type: 'error', message: 'Error ejecutando health check' });
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-7xl mx-auto space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Dashboard de Load Balancing Inteligente</h1>
            <p className="text-gray-600 mt-2">Monitoreo en tiempo real de múltiples regiones</p>
          </div>
          <div className="flex items-center space-x-4">
            <Badge variant={connectionStatus === 'connected' ? 'default' : 'destructive'}>
              {connectionStatus === 'connected' ? '🟢 Conectado' : '🔴 Desconectado'}
            </Badge>
            <Button onClick={runHealthCheck} variant="outline" size="sm">
              <Activity className="w-4 h-4 mr-2" />
              Health Check
            </Button>
            <Button onClick={() => window.location.reload()} variant="outline">
              Actualizar
            </Button>
          </div>
        </div>

        {/* Alerts */}
        {alert && (
          <Alert variant={alert.type === 'error' ? 'destructive' : 'default'}>
            <AlertTriangle className="h-4 w-4" />
            <AlertTitle>Notificación</AlertTitle>
            <AlertDescription>{alert.message}</AlertDescription>
          </Alert>
        )}

        {/* Métricas principales */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Total Requests</CardTitle>
              <Activity className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold">{realtimeMetrics?.totalRequests?.toLocaleString() || '0'}</div>
              <p className="text-xs text-muted-foreground">
                <TrendingUp className="inline h-3 w-3 mr-1" />
                {realtimeMetrics?.requestsPerSecond || 0} req/s
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Servidores Saludables</CardTitle>
              <Server className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-green-600">
                {healthMetrics?.overall?.healthyServers || 0}
              </div>
              <p className="text-xs text-muted-foreground">
                de {healthMetrics?.overall?.totalServers || 0} totales
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tiempo de Respuesta</CardTitle>
              <Clock className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className={`text-2xl font-bold ${getResponseTimeColor(realtimeMetrics?.avgResponseTime || 0)}`}>
                {formatDuration(realtimeMetrics?.avgResponseTime || 0)}
              </div>
              <p className="text-xs text-muted-foreground">
                promedio global
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium">Tasa de Error</CardTitle>
              <AlertTriangle className="h-4 w-4 text-muted-foreground" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-red-600">
                {realtimeMetrics?.errorRate?.toFixed(2) || '0'}%
              </div>
              <p className="text-xs text-muted-foreground">
                últimas 24h
              </p>
            </CardContent>
          </Card>
        </div>

        <Tabs defaultValue="overview" className="space-y-4">
          <TabsList className="grid w-full grid-cols-7">
            <TabsTrigger value="overview">Resumen</TabsTrigger>
            <TabsTrigger value="regions">Regiones</TabsTrigger>
            <TabsTrigger value="algorithms">Algoritmos</TabsTrigger>
            <TabsTrigger value="load-testing">Testing</TabsTrigger>
            <TabsTrigger value="failover">Failover</TabsTrigger>
            <TabsTrigger value="sessions">Sesiones</TabsTrigger>
            <TabsTrigger value="rate-limit">Rate Limit</TabsTrigger>
          </TabsList>

          <TabsContent value="overview" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Distribución de carga por región */}
              <Card>
                <CardHeader>
                  <CardTitle>Distribución de Carga</CardTitle>
                  <CardDescription>Requests por región en tiempo real</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <BarChart data={Object.entries(healthMetrics?.regions || {}).map(([key, region]) => ({
                      name: key,
                      servers: region.totalServers,
                      healthy: region.healthyServers,
                      responseTime: region.avgResponseTime
                    }))}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="name" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="healthy" fill="#22c55e" name="Saludables" />
                      <Bar dataKey="servers" fill="#6b7280" name="Total" />
                    </BarChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>

              {/* Tiempo de respuesta histórico */}
              <Card>
                <CardHeader>
                  <CardTitle>Tiempo de Respuesta</CardTitle>
                  <CardDescription>Tendencia del tiempo de respuesta promedio</CardDescription>
                </CardHeader>
                <CardContent>
                  <ResponsiveContainer width="100%" height={300}>
                    <LineChart data={[
                      { time: '00:00', responseTime: 150 },
                      { time: '04:00', responseTime: 120 },
                      { time: '08:00', responseTime: 180 },
                      { time: '12:00', responseTime: 200 },
                      { time: '16:00', responseTime: 170 },
                      { time: '20:00', responseTime: 140 },
                      { time: '24:00', responseTime: realtimeMetrics?.avgResponseTime || 160 }
                    ]}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="time" />
                      <YAxis />
                      <Tooltip />
                      <Line type="monotone" dataKey="responseTime" stroke="#3b82f6" strokeWidth={2} />
                    </LineChart>
                  </ResponsiveContainer>
                </CardContent>
              </Card>
            </div>

            {/* Estado de regiones */}
            <Card>
              <CardHeader>
                <CardTitle>Estado de Regiones</CardTitle>
                <CardDescription>Vista general del estado de todas las regiones</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                  {Object.entries(loadBalancerData?.regions || {}).map(([key, region]) => {
                    const regionHealth = healthMetrics?.regions[key];
                    return (
                      <div key={key} className="border rounded-lg p-4">
                        <div className="flex items-center justify-between mb-2">
                          <h3 className="font-semibold">{region.name}</h3>
                          {getStatusIcon(regionHealth?.healthyServers > 0)}
                        </div>
                        <p className="text-sm text-gray-600 mb-3">{region.location}</p>
                        <div className="space-y-2">
                          <div className="flex justify-between text-sm">
                            <span>Servidores:</span>
                            <span>{regionHealth?.healthyServers || 0}/{regionHealth?.totalServers || 0}</span>
                          </div>
                          <div className="flex justify-between text-sm">
                            <span>Respuesta:</span>
                            <span className={getResponseTimeColor(regionHealth?.avgResponseTime || 0)}>
                              {formatDuration(regionHealth?.avgResponseTime || 0)}
                            </span>
                          </div>
                          <Progress 
                            value={(regionHealth?.healthyServers || 0) / (regionHealth?.totalServers || 1) * 100} 
                            className="h-2"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="regions" className="space-y-4">
            {Object.entries(loadBalancerData?.regions || {}).map(([key, region]) => {
              const regionHealth = healthMetrics?.regions[key];
              return (
                <Card key={key}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <Globe className="w-5 h-5" />
                          {region.name}
                        </CardTitle>
                        <CardDescription>{region.location}</CardDescription>
                      </div>
                      <Badge variant={regionHealth?.healthyServers > 0 ? 'default' : 'destructive'}>
                        {regionHealth?.healthyServers || 0}/{regionHealth?.totalServers || 0} activos
                      </Badge>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4">
                      {region.servers.map((server) => {
                        const serverHealth = regionHealth?.servers?.find(s => s.id === server.id);
                        return (
                          <div key={server.id} className="flex items-center justify-between p-3 border rounded-lg">
                            <div className="flex items-center space-x-3">
                              <div className={`w-3 h-3 rounded-full ${getStatusColor(serverHealth?.available !== false && server.health)}`} />
                              <div>
                                <p className="font-medium">{server.id}</p>
                                <p className="text-sm text-gray-600">{server.url}</p>
                              </div>
                            </div>
                            <div className="flex items-center space-x-4">
                              <div className="text-right">
                                <p className="text-sm font-medium">
                                  {formatDuration(serverHealth?.responseTime || 0)}
                                </p>
                                <p className="text-xs text-gray-500">tiempo de respuesta</p>
                              </div>
                              <Badge variant="outline">Peso: {server.weight}</Badge>
                              {getStatusIcon(serverHealth?.available !== false && server.health)}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>

          <TabsContent value="algorithms" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Algoritmos de Balanceamiento</CardTitle>
                <CardDescription>Configuración y pruebas de algoritmos disponibles</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(loadBalancerData?.algorithms || {}).map(([key, name]) => (
                    <Card key={key}>
                      <CardHeader className="pb-3">
                        <CardTitle className="text-sm">{name.replace('_', ' ').toUpperCase()}</CardTitle>
                      </CardHeader>
                      <CardContent>
                        <div className="space-y-2">
                          <p className="text-xs text-gray-600">
                            {key === 'weighted_round_robin' && 'Distribución ponderada equitativa'}
                            {key === 'least_connections' && 'Menor número de conexiones activas'}
                            {key === 'geo_based' && 'Enrutamiento basado en ubicación geográfica'}
                            {key === 'round_robin' && 'Distribución secuencial simple'}
                            {key === 'ip_hash' && 'Hash consistente de IP del cliente'}
                            {key === 'least_response_time' && 'Menor tiempo de respuesta promedio'}
                          </p>
                          <Button 
                            size="sm" 
                            variant="outline" 
                            onClick={() => testAlgorithm(key)}
                            className="w-full"
                          >
                            Probar Algoritmo
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="load-testing" className="space-y-4">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Test de Load Balancer Proxy */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="w-5 h-5" />
                    Test de Load Balancer Proxy
                  </CardTitle>
                  <CardDescription>Probar el proxy con diferentes algoritmos</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="grid grid-cols-2 gap-2">
                      {Object.entries(loadBalancerData?.algorithms || {}).map(([key, name]) => (
                        <Button
                          key={key}
                          variant="outline"
                          size="sm"
                          onClick={() => testLoadBalancer(key)}
                          className="text-xs"
                        >
                          {name.replace('_', ' ').toUpperCase()}
                        </Button>
                      ))}
                    </div>
                    <div className="text-xs text-gray-500">
                      * Envía requests al proxy de load balancing con diferentes algoritmos
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Health Check Status */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Shield className="w-5 h-5" />
                    Estado de Health Checks
                  </CardTitle>
                  <CardDescription>Estado actual del sistema de health checking</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Última verificación:</span>
                      <Badge variant="outline">Automática (cada 30s)</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Circuit Breaker:</span>
                      <Badge variant="default">Activo</Badge>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Threshold:</span>
                      <span className="text-sm text-gray-600">5 fallos consecutivos</span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm">Auto-recovery:</span>
                      <Badge variant="default">Habilitado</Badge>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Estadísticas de algoritmos */}
            <Card>
              <CardHeader>
                <CardTitle>Distribución de Algoritmos</CardTitle>
                <CardDescription>Uso de algoritmos en las últimas requests</CardDescription>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <PieChart>
                    <Pie
                      data={Object.entries(loadBalancerData?.algorithms || {}).map(([key, name]) => ({
                        name: name.replace('_', ' ').toUpperCase(),
                        value: Math.floor(Math.random() * 100) + 10, // Simulado
                      }))}
                      cx="50%"
                      cy="50%"
                      outerRadius={100}
                      dataKey="value"
                      label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                    >
                      {Object.keys(loadBalancerData?.algorithms || {}).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={`hsl(${index * 45}, 70%, 50%)`} />
                      ))}
                    </Pie>
                    <Tooltip />
                  </PieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            {/* Rendimiento por región */}
            <Card>
              <CardHeader>
                <CardTitle>Rendimiento por Región</CardTitle>
                <CardDescription>Tiempo de respuesta promedio por región</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {Object.entries(loadBalancerData?.regions || {}).map(([key, region]) => {
                    const avgResponse = 100 + Math.random() * 200; // Simulado
                    return (
                      <div key={key} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center space-x-3">
                          <Globe className="w-5 h-5 text-blue-600" />
                          <div>
                            <p className="font-medium">{region.name}</p>
                            <p className="text-sm text-gray-600">{region.location}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className={`font-medium ${getResponseTimeColor(avgResponse)}`}>
                            {Math.round(avgResponse)}ms
                          </p>
                          <p className="text-xs text-gray-500">promedio</p>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="failover" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Historial de Failover</CardTitle>
                <CardDescription>Registro automático de failovers ejecutados</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="grid grid-cols-3 gap-4 p-4 bg-gray-50 rounded-lg">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-blue-600">{failoverHistory?.summary?.total || 0}</p>
                      <p className="text-sm text-gray-600">Total</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">{failoverHistory?.summary?.completed || 0}</p>
                      <p className="text-sm text-gray-600">Completados</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-red-600">{failoverHistory?.summary?.failed || 0}</p>
                      <p className="text-sm text-gray-600">Fallidos</p>
                    </div>
                  </div>
                  
                  {failoverHistory?.history?.length > 0 ? (
                    <div className="space-y-2">
                      {failoverHistory.history.slice(0, 5).map((failover: any, index: number) => (
                        <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                          <div>
                            <p className="font-medium">Failover en {failover.regionName}</p>
                            <p className="text-sm text-gray-600">
                              Servidor fallido: {failover.failedServerId} - {failover.reason}
                            </p>
                          </div>
                          <div className="text-right">
                            <Badge variant={failover.status === 'completed' ? 'default' : 'destructive'}>
                              {failover.status}
                            </Badge>
                            <p className="text-xs text-gray-500 mt-1">
                              {formatDuration(failover.duration || 0)}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-gray-500 text-center py-8">No hay registros de failover</p>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="sessions" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Session Affinity</CardTitle>
                <CardDescription>Gestión de sesiones pegajosas y distribución</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <Users className="w-8 h-8 text-blue-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-blue-600">{sessionStats?.totalSessions || 0}</p>
                    <p className="text-sm text-gray-600">Total Sesiones</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <Activity className="w-8 h-8 text-green-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-green-600">{sessionStats?.activeSessions || 0}</p>
                    <p className="text-sm text-gray-600">Sesiones Activas</p>
                  </div>
                  <div className="text-center p-4 bg-yellow-50 rounded-lg">
                    <Clock className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-yellow-600">{formatDuration(sessionStats?.avgLifetime || 0)}</p>
                    <p className="text-sm text-gray-600">Vida Promedio</p>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <AlertTriangle className="w-8 h-8 text-red-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-red-600">{sessionStats?.expiredSessions || 0}</p>
                    <p className="text-sm text-gray-600">Expiradas</p>
                  </div>
                </div>

                {sessionStats?.regions && (
                  <div>
                    <h4 className="font-semibold mb-3">Distribución por Región</h4>
                    <ResponsiveContainer width="100%" height={200}>
                      <PieChart>
                        <Pie
                          data={Object.entries(sessionStats.regions).map(([region, count]) => ({
                            name: region,
                            value: count
                          }))}
                          cx="50%"
                          cy="50%"
                          outerRadius={80}
                          dataKey="value"
                          label={({ name, value }) => `${name}: ${value}`}
                        >
                          {Object.entries(sessionStats.regions).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={`hsl(${index * 45}, 70%, 50%)`} />
                          ))}
                        </Pie>
                        <Tooltip />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="rate-limit" className="space-y-4">
            <Card>
              <CardHeader>
                <CardTitle>Rate Limiting por Región</CardTitle>
                <CardDescription>Control de tráfico y límites por región</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                  <div className="text-center p-4 bg-purple-50 rounded-lg">
                    <Zap className="w-8 h-8 text-purple-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-purple-600">{rateLimitStats?.metrics?.totalRequests || 0}</p>
                    <p className="text-sm text-gray-600">Total Requests</p>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <CheckCircle className="w-8 h-8 text-green-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-green-600">{rateLimitStats?.metrics?.allowedRequests || 0}</p>
                    <p className="text-sm text-gray-600">Permitidas</p>
                  </div>
                  <div className="text-center p-4 bg-yellow-50 rounded-lg">
                    <AlertTriangle className="w-8 h-8 text-yellow-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-yellow-600">{rateLimitStats?.metrics?.rateLimitedRequests || 0}</p>
                    <p className="text-sm text-gray-600">Rate Limited</p>
                  </div>
                  <div className="text-center p-4 bg-red-50 rounded-lg">
                    <Shield className="w-8 h-8 text-red-600 mx-auto mb-2" />
                    <p className="text-2xl font-bold text-red-600">{rateLimitStats?.metrics?.blockedRequests || 0}</p>
                    <p className="text-sm text-gray-600">Bloqueadas</p>
                  </div>
                </div>

                {rateLimitStats?.regions && (
                  <div>
                    <h4 className="font-semibold mb-3">Estadísticas por Región</h4>
                    <div className="space-y-4">
                      {Object.entries(rateLimitStats.regions).map(([regionName, stats]: [string, any]) => (
                        <div key={regionName} className="border rounded-lg p-4">
                          <div className="flex items-center justify-between mb-3">
                            <h5 className="font-medium">{regionName}</h5>
                            <Badge variant="outline">{stats.totalRequests} requests</Badge>
                          </div>
                          <div className="grid grid-cols-3 gap-4 text-sm">
                            <div>
                              <p className="text-gray-600">Clientes únicos</p>
                              <p className="font-medium">{stats.uniqueClients?.length || 0}</p>
                            </div>
                            <div>
                              <p className="text-gray-600">Promedio por cliente</p>
                              <p className="font-medium">{stats.avgRequestsPerClient?.toFixed(1) || 0}</p>
                            </div>
                            <div>
                              <p className="text-gray-600">Endpoints activos</p>
                              <p className="font-medium">{Object.keys(stats.endpoints || {}).length}</p>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default LoadBalancerDashboard;
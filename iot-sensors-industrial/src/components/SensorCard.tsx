import React, { useState, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { 
  Thermometer, 
  Droplets, 
  Zap, 
  Gauge, 
  Activity, 
  Wind, 
  Eye,
  Settings,
  TrendingUp,
  TrendingDown,
  Minus,
  AlertCircle,
  CheckCircle,
  Wifi,
  WifiOff,
  Clock,
  MapPin
} from 'lucide-react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from 'recharts';
import { motion } from 'framer-motion';
import useIoTData from '../hooks/useIoTData';
import { Sensor, SensorReading } from '../types/iot';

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

const sensorTypeColors = {
  temperature: 'text-red-500',
  humidity: 'text-blue-500',
  vibration: 'text-yellow-500',
  pressure: 'text-purple-500',
  flow: 'text-green-500',
  air_quality: 'text-cyan-500',
  co2: 'text-orange-500',
  pm25: 'text-gray-500',
  noise: 'text-pink-500',
  power: 'text-yellow-600',
  voltage: 'text-blue-600',
  current: 'text-green-600'
};

interface SensorCardProps {
  sensor: Sensor;
  showDetails?: boolean;
  compact?: boolean;
}

const SensorCard: React.FC<SensorCardProps> = ({ 
  sensor, 
  showDetails = false, 
  compact = false 
}) => {
  const { getLatestReading, getReadingsByTimeRange } = useIoTData();
  const [selectedTimeRange, setSelectedTimeRange] = useState('1h');

  const latestReading = getLatestReading(sensor.id);
  
  // Generar datos históricos simulados
  const historicalData = useMemo(() => {
    const now = new Date();
    const points = selectedTimeRange === '1h' ? 12 : selectedTimeRange === '24h' ? 24 : 168; // 7 días
    const interval = selectedTimeRange === '1h' ? 5 * 60 * 1000 : 
                     selectedTimeRange === '24h' ? 60 * 60 * 1000 : 
                     60 * 60 * 1000; // 1 hora para todos para simplicidad
    
    return Array.from({ length: points }, (_, i) => {
      const timestamp = new Date(now.getTime() - (points - 1 - i) * interval);
      const baseValue = latestReading?.value || 100;
      const variation = (Math.random() - 0.5) * baseValue * 0.2;
      
      return {
        time: timestamp.toLocaleTimeString('es-ES', { 
          hour: '2-digit', 
          minute: '2-digit' 
        }),
        value: Number((baseValue + variation).toFixed(2)),
        timestamp: timestamp.getTime()
      };
    });
  }, [selectedTimeRange, latestReading]);

  const Icon = sensorTypeIcons[sensor.type as keyof typeof sensorTypeIcons] || Gauge;
  const colorClass = sensorTypeColors[sensor.type as keyof typeof sensorTypeColors] || 'text-gray-500';

  const getTrend = () => {
    if (historicalData.length < 2) return 'stable';
    const current = historicalData[historicalData.length - 1].value;
    const previous = historicalData[historicalData.length - 2].value;
    const change = ((current - previous) / previous) * 100;
    
    if (Math.abs(change) < 1) return 'stable';
    return change > 0 ? 'increasing' : 'decreasing';
  };

  const getTrendIcon = () => {
    const trend = getTrend();
    switch (trend) {
      case 'increasing':
        return <TrendingUp className="h-4 w-4 text-green-500" />;
      case 'decreasing':
        return <TrendingDown className="h-4 w-4 text-red-500" />;
      default:
        return <Minus className="h-4 w-4 text-gray-500" />;
    }
  };

  const getStatusIndicator = () => {
    if (sensor.status === 'offline') {
      return <WifiOff className="h-4 w-4 text-red-500" />;
    }
    
    switch (latestReading?.status) {
      case 'critical':
        return <AlertCircle className="h-4 w-4 text-red-500" />;
      case 'warning':
        return <AlertCircle className="h-4 w-4 text-yellow-500" />;
      default:
        return <CheckCircle className="h-4 w-4 text-green-500" />;
    }
  };

  const getProtocolBadge = () => {
    const protocolColors = {
      modbus: 'bg-blue-100 text-blue-800',
      opcua: 'bg-green-100 text-green-800',
      mqtt: 'bg-purple-100 text-purple-800',
      http: 'bg-orange-100 text-orange-800'
    };

    return (
      <Badge 
        variant="outline" 
        className={`text-xs ${protocolColors[sensor.protocol] || 'bg-gray-100 text-gray-800'}`}
      >
        {sensor.protocol.toUpperCase()}
      </Badge>
    );
  };

  if (compact) {
    return (
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.2 }}
      >
        <Card className="hover:shadow-md transition-shadow cursor-pointer">
          <CardContent className="p-4">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center space-x-2">
                <Icon className={`h-5 w-5 ${colorClass}`} />
                <span className="font-medium text-sm">{sensor.name}</span>
              </div>
              {getStatusIndicator()}
            </div>
            
            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Valor actual:</span>
                <div className="flex items-center space-x-1">
                  {latestReading ? (
                    <>
                      <span className="text-sm font-medium">
                        {latestReading.value} {latestReading.unit}
                      </span>
                      {getTrendIcon()}
                    </>
                  ) : (
                    <span className="text-xs text-gray-400">Sin datos</span>
                  )}
                </div>
              </div>
              
              <div className="flex items-center justify-between">
                <span className="text-xs text-gray-600">Ubicación:</span>
                <span className="text-xs">{sensor.location}</span>
              </div>
            </div>
          </CardContent>
        </Card>
      </motion.div>
    );
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="hover:shadow-lg transition-shadow">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Icon className={`h-6 w-6 ${colorClass}`} />
              <div>
                <CardTitle className="text-lg">{sensor.name}</CardTitle>
                <CardDescription className="flex items-center space-x-2">
                  <MapPin className="h-3 w-3" />
                  <span>{sensor.location}</span>
                  {getProtocolBadge()}
                </CardDescription>
              </div>
            </div>
            
            <div className="flex items-center space-x-2">
              {getStatusIndicator()}
              <span className="text-sm font-medium capitalize">{sensor.status}</span>
            </div>
          </div>
        </CardHeader>
        
        <CardContent className="space-y-4">
          {/* Lectura actual */}
          <div className="grid grid-cols-2 gap-4">
            <div className="text-center">
              <div className="flex items-center justify-center space-x-2">
                <span className="text-2xl font-bold">
                  {latestReading ? `${latestReading.value}` : '--'}
                </span>
                <span className="text-sm text-gray-600">
                  {latestReading?.unit || ''}
                </span>
                {getTrendIcon()}
              </div>
              <p className="text-xs text-gray-600 mt-1">Valor actual</p>
            </div>
            
            <div className="text-center">
              <div className="flex items-center justify-center space-x-2">
                <Clock className="h-4 w-4 text-gray-400" />
                <span className="text-sm">
                  {latestReading ? 
                    new Date(latestReading.timestamp).toLocaleTimeString('es-ES', { 
                      hour: '2-digit', 
                      minute: '2-digit' 
                    }) : 
                    'Sin datos'
                  }
                </span>
              </div>
              <p className="text-xs text-gray-600 mt-1">Última lectura</p>
            </div>
          </div>

          {/* Gráfico histórico */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-sm font-medium">Tendencia Histórica</h4>
              <select 
                value={selectedTimeRange} 
                onChange={(e) => setSelectedTimeRange(e.target.value)}
                className="px-2 py-1 text-xs border rounded"
              >
                <option value="1h">Última hora</option>
                <option value="24h">Último día</option>
                <option value="7d">Última semana</option>
              </select>
            </div>
            
            <ResponsiveContainer width="100%" height={120}>
              <AreaChart data={historicalData}>
                <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                <XAxis 
                  dataKey="time" 
                  tick={{ fontSize: 10 }}
                  interval="preserveStartEnd"
                />
                <YAxis 
                  tick={{ fontSize: 10 }}
                  domain={['auto', 'auto']}
                />
                <Tooltip 
                  labelFormatter={(value) => `Tiempo: ${value}`}
                  formatter={(value: any) => [`${value} ${latestReading?.unit || ''}`, 'Valor']}
                />
                <Area 
                  type="monotone" 
                  dataKey="value" 
                  stroke="#3b82f6" 
                  fill="#3b82f6" 
                  fillOpacity={0.1}
                  strokeWidth={2}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          {/* Umbrales */}
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <h5 className="font-medium text-gray-700 mb-1">Umbrales</h5>
              <div className="space-y-1">
                <div className="flex justify-between">
                  <span className="text-gray-600">Advertencia:</span>
                  <span className="text-yellow-600">
                    {sensor.thresholds.warning.min && `${sensor.thresholds.warning.min} - `}
                    {sensor.thresholds.warning.max}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Crítico:</span>
                  <span className="text-red-600">
                    {sensor.thresholds.critical.min && `${sensor.thresholds.critical.min} - `}
                    {sensor.thresholds.critical.max}
                  </span>
                </div>
              </div>
            </div>
            
            <div>
              <h5 className="font-medium text-gray-700 mb-1">Configuración</h5>
              <div className="space-y-1 text-xs">
                <div className="flex justify-between">
                  <span className="text-gray-600">Intervalo:</span>
                  <span>{sensor.configuration.pollingInterval}s</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Precisión:</span>
                  <span>{sensor.configuration.precision} decimales</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Gateway:</span>
                  <span>{sensor.gatewayId}</span>
                </div>
              </div>
            </div>
          </div>

          {/* Acciones */}
          <div className="flex items-center justify-between pt-2 border-t">
            <div className="flex items-center space-x-2">
              {sensor.status === 'online' ? (
                <Wifi className="h-4 w-4 text-green-500" />
              ) : (
                <WifiOff className="h-4 w-4 text-red-500" />
              )}
              <span className="text-xs text-gray-600">
                {sensor.status === 'online' ? 'Conectado' : 'Desconectado'}
              </span>
            </div>
            
            <div className="flex items-center space-x-2">
              <Button size="sm" variant="outline">
                <Settings className="h-3 w-3 mr-1" />
                Configurar
              </Button>
              <Button size="sm" variant="outline">
                Calibrar
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default SensorCard;
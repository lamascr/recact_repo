import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  AlertTriangle, 
  Cpu, 
  TrendingUp, 
  TrendingDown,
  Server,
  Thermometer,
  Zap,
  Droplets
} from 'lucide-react';
import { LineChart, Line, AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar } from 'recharts';
import { useSCADA } from '../context/SCADAContext';

const Dashboard: React.FC = () => {
  const { devices, tags, alarms, isConnected } = useSCADA();
  const [realTimeData, setRealTimeData] = useState<any[]>([]);

  useEffect(() => {
    // Generar datos en tiempo real
    const generateRealTimeData = () => {
      const now = new Date();
      const newData = [];
      
      for (let i = 23; i >= 0; i--) {
        const time = new Date(now.getTime() - i * 60 * 1000);
        newData.push({
          time: time.toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' }),
          temperatura: 20 + Math.random() * 15,
          presion: 100 + Math.random() * 50,
          caudal: 50 + Math.random() * 30,
          frecuencia: 45 + Math.random() * 10,
          consumo: 80 + Math.random() * 20,
          alarmas: Math.floor(Math.random() * 5)
        });
      }
      setRealTimeData(newData);
    };

    generateRealTimeData();
    const interval = setInterval(generateRealTimeData, 5000);
    return () => clearInterval(interval);
  }, []);

  const deviceStatus = {
    total: devices.length,
    connected: devices.filter(d => d.status === 'connected').length,
    disconnected: devices.filter(d => d.status === 'disconnected').length,
    error: devices.filter(d => d.status === 'error').length
  };

  const alarmStats = {
    active: alarms.filter(a => a.active && !a.acknowledged).length,
    acknowledged: alarms.filter(a => a.acknowledged).length,
    critical: alarms.filter(a => a.severity === 'critical' && a.active).length,
    warning: alarms.filter(a => a.severity === 'warning' && a.active).length
  };

  const protocolDistribution = [
    { name: 'OPC-UA', value: 35, color: '#3B82F6' },
    { name: 'Modbus', value: 30, color: '#10B981' },
    { name: 'DNP3', value: 20, color: '#F59E0B' },
    { name: 'IEC 61850', value: 15, color: '#EF4444' }
  ];

  const performanceMetrics = [
    {
      title: 'Temperatura Promedio',
      value: '24.5°C',
      change: '+2.1°C',
      trend: 'up',
      icon: Thermometer,
      color: 'text-orange-500'
    },
    {
      title: 'Presión Sistema',
      value: '145.2 psi',
      change: '-5.3 psi',
      trend: 'down',
      icon: Activity,
      color: 'text-blue-500'
    },
    {
      title: 'Caudal Principal',
      value: '67.8 L/min',
      change: '+3.2 L/min',
      trend: 'up',
      icon: Droplets,
      color: 'text-cyan-500'
    },
    {
      title: 'Frecuencia Red',
      value: '49.8 Hz',
      change: '+0.2 Hz',
      trend: 'up',
      icon: Zap,
      color: 'text-yellow-500'
    }
  ];

  const getTrendIcon = (trend: string) => {
    return trend === 'up' ? 
      <TrendingUp className="w-4 h-4 text-green-500" /> : 
      <TrendingDown className="w-4 h-4 text-red-500" />;
  };

  const getTrendColor = (trend: string) => {
    return trend === 'up' ? 'text-green-500' : 'text-red-500';
  };

  return (
    <div className="flex-1 overflow-auto bg-gray-900 p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-white">Dashboard Industrial</h1>
            <p className="text-gray-400 mt-1">
              Sistema SCADA - Monitoreo en tiempo real
            </p>
          </div>
          <div className="flex items-center space-x-4">
            <div className={`flex items-center space-x-2 px-3 py-2 rounded-lg ${
              isConnected ? 'bg-green-600' : 'bg-red-600'
            }`}>
              <div className={`w-2 h-2 rounded-full ${
                isConnected ? 'bg-green-300' : 'bg-red-300'
              } animate-pulse`}></div>
              <span className="text-white text-sm">
                {isConnected ? 'Conectado' : 'Desconectado'}
              </span>
            </div>
            <div className="text-gray-400 text-sm">
              {new Date().toLocaleString('es-ES')}
            </div>
          </div>
        </div>
      </div>

      {/* Métricas principales */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        {performanceMetrics.map((metric, index) => {
          const Icon = metric.icon;
          return (
            <div key={index} className="bg-gray-800 rounded-lg p-6 border border-gray-700">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-gray-400 text-sm">{metric.title}</p>
                  <p className="text-2xl font-bold text-white mt-1">{metric.value}</p>
                  <div className="flex items-center space-x-1 mt-2">
                    {getTrendIcon(metric.trend)}
                    <span className={`text-sm ${getTrendColor(metric.trend)}`}>
                      {metric.change}
                    </span>
                    <span className="text-gray-500 text-xs">vs anterior</span>
                  </div>
                </div>
                <div className={`p-3 rounded-lg bg-gray-700 ${metric.color}`}>
                  <Icon className="w-6 h-6" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Gráficos principales */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        {/* Tendencias en tiempo real */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-xl font-semibold text-white mb-4">Tendencias en Tiempo Real</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={realTimeData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="time" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }} 
              />
              <Line type="monotone" dataKey="temperatura" stroke="#3B82F6" strokeWidth={2} />
              <Line type="monotone" dataKey="presion" stroke="#10B981" strokeWidth={2} />
              <Line type="monotone" dataKey="frecuencia" stroke="#F59E0B" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Distribución de protocolos */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-xl font-semibold text-white mb-4">Distribución de Protocolos</h3>
          <ResponsiveContainer width="100%" height={300}>
            <PieChart>
              <Pie
                data={protocolDistribution}
                cx="50%"
                cy="50%"
                outerRadius={100}
                dataKey="value"
                label={({ name, value }) => `${name}: ${value}%`}
              >
                {protocolDistribution.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.color} />
                ))}
              </Pie>
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }} 
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Estado de dispositivos y alarmas */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Estado de dispositivos */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-xl font-semibold text-white mb-4">Estado de Dispositivos</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Server className="w-5 h-5 text-green-500" />
                <span className="text-gray-300">Conectados</span>
              </div>
              <span className="text-green-500 font-semibold">{deviceStatus.connected}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Server className="w-5 h-5 text-red-500" />
                <span className="text-gray-300">Desconectados</span>
              </div>
              <span className="text-red-500 font-semibold">{deviceStatus.disconnected}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <Server className="w-5 h-5 text-yellow-500" />
                <span className="text-gray-300">Con errores</span>
              </div>
              <span className="text-yellow-500 font-semibold">{deviceStatus.error}</span>
            </div>
            <div className="pt-2 border-t border-gray-700">
              <div className="flex items-center justify-between">
                <span className="text-gray-300 font-medium">Total</span>
                <span className="text-blue-500 font-semibold">{deviceStatus.total}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Alarmas activas */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-xl font-semibold text-white mb-4">Alarmas</h3>
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="w-5 h-5 text-red-500" />
                <span className="text-gray-300">Críticas</span>
              </div>
              <span className="text-red-500 font-semibold">{alarmStats.critical}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="w-5 h-5 text-yellow-500" />
                <span className="text-gray-300">Advertencias</span>
              </div>
              <span className="text-yellow-500 font-semibold">{alarmStats.warning}</span>
            </div>
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <AlertTriangle className="w-5 h-5 text-blue-500" />
                <span className="text-gray-300">Activas</span>
              </div>
              <span className="text-blue-500 font-semibold">{alarmStats.active}</span>
            </div>
            <div className="pt-2 border-t border-gray-700">
              <div className="flex items-center justify-between">
                <span className="text-gray-300 font-medium">Reconocidas</span>
                <span className="text-gray-500 font-semibold">{alarmStats.acknowledged}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Actividad del sistema */}
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-xl font-semibold text-white mb-4">Actividad del Sistema</h3>
          <ResponsiveContainer width="100%" height={200}>
            <AreaChart data={realTimeData.slice(-10)}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="time" stroke="#9CA3AF" fontSize={12} />
              <YAxis stroke="#9CA3AF" fontSize={12} />
              <Tooltip 
                contentStyle={{ 
                  backgroundColor: '#1F2937', 
                  border: '1px solid #374151',
                  borderRadius: '8px'
                }} 
              />
              <Area type="monotone" dataKey="consumo" stroke="#8B5CF6" fill="#8B5CF6" fillOpacity={0.3} />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Tags más recientes */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h3 className="text-xl font-semibold text-white mb-4">Tags Recientes</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-700">
                <th className="text-left text-gray-400 pb-3">Tag</th>
                <th className="text-left text-gray-400 pb-3">Dispositivo</th>
                <th className="text-left text-gray-400 pb-3">Valor</th>
                <th className="text-left text-gray-400 pb-3">Calidad</th>
                <th className="text-left text-gray-400 pb-3">Última Actualización</th>
              </tr>
            </thead>
            <tbody>
              {tags.slice(0, 5).map((tag) => (
                <tr key={tag.id} className="border-b border-gray-700">
                  <td className="py-3 text-white">{tag.tag_name}</td>
                  <td className="py-3 text-gray-300">{tag.device_id}</td>
                  <td className="py-3">
                    <span className="text-blue-400 font-mono">
                      {tag.current_value?.toFixed(2) || 'N/A'}
                    </span>
                  </td>
                  <td className="py-3">
                    <span className={`px-2 py-1 rounded text-xs ${
                      tag.quality === 'Good' ? 'bg-green-600 text-green-100' : 'bg-red-600 text-red-100'
                    }`}>
                      {tag.quality}
                    </span>
                  </td>
                  <td className="py-3 text-gray-400 text-sm">
                    {new Date(tag.timestamp || Date.now()).toLocaleString('es-ES')}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default Dashboard;
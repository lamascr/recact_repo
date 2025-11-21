import React, { useState } from 'react';
import { FileText, Download, Calendar, TrendingUp, BarChart3, PieChart, Clock } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from 'recharts';

const Reports: React.FC = () => {
  const [selectedReport, setSelectedReport] = useState('performance');
  const [timeRange, setTimeRange] = useState('24h');

  // Datos simulados para gráficos
  const performanceData = [
    { name: 'Lun', disponibilidad: 99.8, tiempo_respuesta: 45 },
    { name: 'Mar', disponibilidad: 99.5, tiempo_respuesta: 52 },
    { name: 'Mié', disponibilidad: 99.9, tiempo_respuesta: 38 },
    { name: 'Jue', disponibilidad: 99.6, tiempo_respuesta: 48 },
    { name: 'Vie', disponibilidad: 99.7, tiempo_respuesta: 42 },
    { name: 'Sáb', disponibilidad: 99.4, tiempo_respuesta: 55 },
    { name: 'Dom', disponibilidad: 99.3, tiempo_respuesta: 58 },
  ];

  const alarmData = [
    { tipo: 'Críticas', cantidad: 12 },
    { tipo: 'Advertencias', cantidad: 45 },
    { tipo: 'Información', cantidad: 89 },
  ];

  const trendData = [
    { periodo: '00:00', temperatura: 20, presion: 140 },
    { periodo: '04:00', temperatura: 19, presion: 138 },
    { periodo: '08:00', temperatura: 22, presion: 145 },
    { periodo: '12:00', temperatura: 25, presion: 150 },
    { periodo: '16:00', temperatura: 24, presion: 148 },
    { periodo: '20:00', temperatura: 23, presion: 142 },
  ];

  const reports = [
    { id: 'performance', name: 'Rendimiento del Sistema', icon: TrendingUp, description: 'Métricas de rendimiento y disponibilidad' },
    { id: 'alarms', name: 'Reporte de Alarmas', icon: FileText, description: 'Análisis de alarmas y eventos' },
    { id: 'compliance', name: 'Cumplimiento Normativo', icon: BarChart3, description: 'Reporte de cumplimiento IEC 62443' },
    { id: 'capacity', name: 'Planificación de Capacidad', icon: PieChart, description: 'Análisis de capacidad y crecimiento' },
  ];

  const renderPerformanceReport = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Disponibilidad</p>
              <p className="text-2xl font-bold text-green-500">99.6%</p>
            </div>
            <TrendingUp className="w-8 h-8 text-green-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Tiempo Respuesta</p>
              <p className="text-2xl font-bold text-blue-500">48ms</p>
            </div>
            <Clock className="w-8 h-8 text-blue-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Tags Activos</p>
              <p className="text-2xl font-bold text-purple-500">156</p>
            </div>
            <BarChart3 className="w-8 h-8 text-purple-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Alarmas Activas</p>
              <p className="text-2xl font-bold text-red-500">5</p>
            </div>
            <FileText className="w-8 h-8 text-red-500" />
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-xl font-semibold text-white mb-4">Disponibilidad Semanal</h3>
          <ResponsiveContainer width="100%" height={300}>
            <BarChart data={performanceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }} />
              <Bar dataKey="disponibilidad" fill="#10B981" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h3 className="text-xl font-semibold text-white mb-4">Tiempo de Respuesta</h3>
          <ResponsiveContainer width="100%" height={300}>
            <LineChart data={performanceData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="name" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }} />
              <Line type="monotone" dataKey="tiempo_respuesta" stroke="#3B82F6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );

  const renderAlarmReport = () => (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <h4 className="text-lg font-semibold text-white mb-4">Distribución por Severidad</h4>
          <ResponsiveContainer width="100%" height={200}>
            <BarChart data={alarmData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="tipo" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }} />
              <Bar dataKey="cantidad" fill="#F59E0B" />
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 col-span-2">
          <h4 className="text-lg font-semibold text-white mb-4">Tendencias de Variables</h4>
          <ResponsiveContainer width="100%" height={200}>
            <LineChart data={trendData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#374151" />
              <XAxis dataKey="periodo" stroke="#9CA3AF" />
              <YAxis stroke="#9CA3AF" />
              <Tooltip contentStyle={{ backgroundColor: '#1F2937', border: '1px solid #374151', borderRadius: '8px' }} />
              <Line type="monotone" dataKey="temperatura" stroke="#EF4444" strokeWidth={2} />
              <Line type="monotone" dataKey="presion" stroke="#3B82F6" strokeWidth={2} />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );

  const renderComplianceReport = () => (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h3 className="text-xl font-semibold text-white mb-4">Reporte de Cumplimiento IEC 62443</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-lg font-medium text-white mb-3">Estado General</h4>
            <div className="space-y-3">
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Seguridad de Red</span>
                <span className="text-green-400 font-semibold">95%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Control de Acceso</span>
                <span className="text-green-400 font-semibold">92%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Monitoreo</span>
                <span className="text-yellow-400 font-semibold">88%</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-gray-300">Respuesta a Incidentes</span>
                <span className="text-green-400 font-semibold">90%</span>
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-lg font-medium text-white mb-3">Recomendaciones</h4>
            <ul className="space-y-2 text-gray-300">
              <li>• Mejorar segmentación de red</li>
              <li>• Actualizar políticas de contraseña</li>
              <li>• Implementar SIEM</li>
              <li>• Capacitación en ciberseguridad</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );

  const renderCapacityReport = () => (
    <div className="space-y-6">
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
        <h3 className="text-xl font-semibold text-white mb-4">Planificación de Capacidad</h3>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div>
            <h4 className="text-lg font-medium text-white mb-3">Uso Actual vs Proyectado</h4>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-gray-300">CPU</span>
                  <span className="text-white">75% / 85%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div className="bg-blue-600 h-2 rounded-full" style={{ width: '75%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-gray-300">Memoria</span>
                  <span className="text-white">68% / 80%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div className="bg-green-600 h-2 rounded-full" style={{ width: '68%' }}></div>
                </div>
              </div>
              <div>
                <div className="flex justify-between mb-1">
                  <span className="text-gray-300">Almacenamiento</span>
                  <span className="text-white">82% / 90%</span>
                </div>
                <div className="w-full bg-gray-700 rounded-full h-2">
                  <div className="bg-yellow-600 h-2 rounded-full" style={{ width: '82%' }}></div>
                </div>
              </div>
            </div>
          </div>
          <div>
            <h4 className="text-lg font-medium text-white mb-3">Recomendaciones</h4>
            <ul className="space-y-2 text-gray-300">
              <li>• Expandir almacenamiento en 6 meses</li>
              <li>• Optimizar consultas de base de datos</li>
              <li>• Considerar balanceador de carga</li>
              <li>• Implementar compresión de datos</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );

  const renderReportContent = () => {
    switch (selectedReport) {
      case 'performance':
        return renderPerformanceReport();
      case 'alarms':
        return renderAlarmReport();
      case 'compliance':
        return renderComplianceReport();
      case 'capacity':
        return renderCapacityReport();
      default:
        return renderPerformanceReport();
    }
  };

  return (
    <div className="flex-1 overflow-auto bg-gray-900 p-6">
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Reportes y Análisis</h1>
          <p className="text-gray-400 mt-1">Generación de reportes y análisis del sistema SCADA</p>
        </div>
        <div className="flex items-center space-x-4">
          <select
            value={timeRange}
            onChange={(e) => setTimeRange(e.target.value)}
            className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
          >
            <option value="1h">Última hora</option>
            <option value="24h">Últimas 24 horas</option>
            <option value="7d">Últimos 7 días</option>
            <option value="30d">Últimos 30 días</option>
          </select>
          <button className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg flex items-center space-x-2">
            <Download className="w-4 h-4" />
            <span>Exportar PDF</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-4 gap-6 mb-8">
        {reports.map((report) => {
          const Icon = report.icon;
          return (
            <button
              key={report.id}
              onClick={() => setSelectedReport(report.id)}
              className={`p-6 rounded-lg border transition-colors ${
                selectedReport === report.id
                  ? 'bg-blue-600 border-blue-500 text-white'
                  : 'bg-gray-800 border-gray-700 text-gray-300 hover:bg-gray-750'
              }`}
            >
              <Icon className="w-8 h-8 mb-3" />
              <h3 className="font-semibold mb-2">{report.name}</h3>
              <p className="text-sm opacity-80">{report.description}</p>
            </button>
          );
        })}
      </div>

      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <h2 className="text-xl font-semibold text-white">
            {reports.find(r => r.id === selectedReport)?.name}
          </h2>
        </div>
        <div className="p-6">
          {renderReportContent()}
        </div>
      </div>
    </div>
  );
};

export default Reports;
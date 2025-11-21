import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, 
  CheckCircle, 
  Clock, 
  Filter, 
  Search,
  Bell,
  Volume2,
  VolumeX,
  Eye,
  EyeOff,
  Download,
  RefreshCw
} from 'lucide-react';
import { useSCADA } from '../context/SCADAContext';
import toast from 'react-hot-toast';

const AlarmCenter: React.FC = () => {
  const { alarms, acknowledgeAlarm, clearAlarm, getActiveAlarms } = useSCADA();
  const [filteredAlarms, setFilteredAlarms] = useState(alarms);
  const [selectedSeverity, setSelectedSeverity] = useState('all');
  const [selectedStatus, setSelectedStatus] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    let filtered = alarms;

    // Filtrar por severidad
    if (selectedSeverity !== 'all') {
      filtered = filtered.filter(alarm => alarm.severity === selectedSeverity);
    }

    // Filtrar por estado
    if (selectedStatus !== 'all') {
      if (selectedStatus === 'active') {
        filtered = filtered.filter(alarm => alarm.active && !alarm.acknowledged);
      } else if (selectedStatus === 'acknowledged') {
        filtered = filtered.filter(alarm => alarm.acknowledged);
      } else if (selectedStatus === 'cleared') {
        filtered = filtered.filter(alarm => !alarm.active);
      }
    }

    // Filtrar por término de búsqueda
    if (searchTerm) {
      filtered = filtered.filter(alarm => 
        alarm.message.toLowerCase().includes(searchTerm.toLowerCase()) ||
        alarm.alarm_type.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    setFilteredAlarms(filtered);
  }, [alarms, selectedSeverity, selectedStatus, searchTerm]);

  useEffect(() => {
    let interval: NodeJS.Timeout;
    
    if (autoRefresh) {
      interval = setInterval(() => {
        handleRefresh();
      }, 5000);
    }

    return () => {
      if (interval) clearInterval(interval);
    };
  }, [autoRefresh]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await getActiveAlarms();
      toast.success('Alarmas actualizadas');
    } catch (error) {
      toast.error('Error actualizando alarmas');
    } finally {
      setRefreshing(false);
    }
  };

  const handleAcknowledge = async (alarmId: string) => {
    try {
      await acknowledgeAlarm(alarmId);
      if (soundEnabled) {
        // Simular sonido de reconocimiento
        console.log('🔔 Sonido de alarma reconocida');
      }
    } catch (error) {
      toast.error('Error reconociendo alarma');
    }
  };

  const handleClear = async (alarmId: string) => {
    try {
      await clearAlarm(alarmId);
      if (soundEnabled) {
        // Simular sonido de limpieza
        console.log('🔔 Sonido de alarma limpiada');
      }
    } catch (error) {
      toast.error('Error limpiando alarma');
    }
  };

  const handleBulkAcknowledge = async () => {
    const unacknowledgedAlarms = filteredAlarms.filter(a => a.active && !a.acknowledged);
    
    if (unacknowledgedAlarms.length === 0) {
      toast('No hay alarmas sin reconocer');
      return;
    }

    try {
      for (const alarm of unacknowledgedAlarms) {
        await acknowledgeAlarm(alarm.id);
      }
      toast.success(`${unacknowledgedAlarms.length} alarmas reconocidas`);
    } catch (error) {
      toast.error('Error en reconocimiento masivo');
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'text-red-500 bg-red-900 border-red-700';
      case 'warning':
        return 'text-yellow-500 bg-yellow-900 border-yellow-700';
      case 'info':
        return 'text-blue-500 bg-blue-900 border-blue-700';
      default:
        return 'text-gray-500 bg-gray-900 border-gray-700';
    }
  };

  const getStatusColor = (alarm: any) => {
    if (!alarm.active) return 'text-gray-500 bg-gray-900 border-gray-700';
    if (alarm.acknowledged) return 'text-blue-500 bg-blue-900 border-blue-700';
    return 'text-red-500 bg-red-900 border-red-700';
  };

  const alarmStats = {
    total: alarms.length,
    active: alarms.filter(a => a.active && !a.acknowledged).length,
    acknowledged: alarms.filter(a => a.acknowledged).length,
    critical: alarms.filter(a => a.severity === 'critical' && a.active).length,
    warning: alarms.filter(a => a.severity === 'warning' && a.active).length
  };

  return (
    <div className="flex-1 overflow-auto bg-gray-900 p-6">
      {/* Header */}
      <div className="flex justify-between items-center mb-6">
        <div>
          <h1 className="text-3xl font-bold text-white">Centro de Alarmas</h1>
          <p className="text-gray-400 mt-1">
            Monitoreo y gestión de alarmas en tiempo real
          </p>
        </div>
        <div className="flex items-center space-x-4">
          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            className={`p-2 rounded-lg transition-colors ${
              soundEnabled ? 'bg-blue-600 text-white' : 'bg-gray-600 text-gray-300'
            }`}
            title={soundEnabled ? 'Deshabilitar sonidos' : 'Habilitar sonidos'}
          >
            {soundEnabled ? <Volume2 className="w-5 h-5" /> : <VolumeX className="w-5 h-5" />}
          </button>
          <button
            onClick={() => setAutoRefresh(!autoRefresh)}
            className={`p-2 rounded-lg transition-colors ${
              autoRefresh ? 'bg-green-600 text-white' : 'bg-gray-600 text-gray-300'
            }`}
            title={autoRefresh ? 'Deshabilitar auto-refresh' : 'Habilitar auto-refresh'}
          >
            {autoRefresh ? <Eye className="w-5 h-5" /> : <EyeOff className="w-5 h-5" />}
          </button>
          <button
            onClick={handleRefresh}
            disabled={refreshing}
            className="bg-blue-600 hover:bg-blue-700 text-white p-2 rounded-lg transition-colors disabled:opacity-50"
            title="Actualizar alarmas"
          >
            <RefreshCw className={`w-5 h-5 ${refreshing ? 'animate-spin' : ''}`} />
          </button>
        </div>
      </div>

      {/* Estadísticas de alarmas */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-6 mb-8">
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Total</p>
              <p className="text-2xl font-bold text-white">{alarmStats.total}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-gray-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Activas</p>
              <p className="text-2xl font-bold text-red-500">{alarmStats.active}</p>
            </div>
            <Bell className="w-8 h-8 text-red-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Reconocidas</p>
              <p className="text-2xl font-bold text-blue-500">{alarmStats.acknowledged}</p>
            </div>
            <CheckCircle className="w-8 h-8 text-blue-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Críticas</p>
              <p className="text-2xl font-bold text-red-500">{alarmStats.critical}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-red-500" />
          </div>
        </div>
        <div className="bg-gray-800 rounded-lg p-6 border border-gray-700">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-gray-400 text-sm">Advertencias</p>
              <p className="text-2xl font-bold text-yellow-500">{alarmStats.warning}</p>
            </div>
            <AlertTriangle className="w-8 h-8 text-yellow-500" />
          </div>
        </div>
      </div>

      {/* Filtros y controles */}
      <div className="bg-gray-800 rounded-lg p-6 border border-gray-700 mb-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center space-x-4">
            {/* Búsqueda */}
            <div className="relative">
              <Search className="w-5 h-5 absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Buscar alarmas..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
              />
            </div>

            {/* Filtro por severidad */}
            <select
              value={selectedSeverity}
              onChange={(e) => setSelectedSeverity(e.target.value)}
              className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">Todas las severidades</option>
              <option value="critical">Críticas</option>
              <option value="warning">Advertencias</option>
              <option value="info">Información</option>
            </select>

            {/* Filtro por estado */}
            <select
              value={selectedStatus}
              onChange={(e) => setSelectedStatus(e.target.value)}
              className="px-3 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:border-blue-500"
            >
              <option value="all">Todos los estados</option>
              <option value="active">Activas</option>
              <option value="acknowledged">Reconocidas</option>
              <option value="cleared">Limpiadas</option>
            </select>
          </div>

          {/* Botones de acción */}
          <div className="flex items-center space-x-4">
            <button
              onClick={handleBulkAcknowledge}
              className="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2"
            >
              <CheckCircle className="w-4 h-4" />
              <span>Reconocer Todas</span>
            </button>
            <button className="bg-green-600 hover:bg-green-700 text-white px-4 py-2 rounded-lg transition-colors flex items-center space-x-2">
              <Download className="w-4 h-4" />
              <span>Exportar</span>
            </button>
          </div>
        </div>
      </div>

      {/* Lista de alarmas */}
      <div className="bg-gray-800 rounded-lg border border-gray-700">
        <div className="p-6 border-b border-gray-700">
          <h2 className="text-xl font-semibold text-white">
            Alarmas ({filteredAlarms.length})
          </h2>
        </div>
        
        {filteredAlarms.length === 0 ? (
          <div className="text-center p-8 text-gray-500">
            <AlertTriangle className="w-12 h-12 mx-auto mb-4 opacity-50" />
            <p>No hay alarmas que coincidan con los filtros seleccionados.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-700">
                <tr>
                  <th className="text-left p-4 text-gray-300 font-medium">Severidad</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Tipo</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Mensaje</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Estado</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Tiempo</th>
                  <th className="text-left p-4 text-gray-300 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredAlarms.map((alarm) => (
                  <tr key={alarm.id} className="border-b border-gray-700 hover:bg-gray-750">
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs border ${getSeverityColor(alarm.severity)}`}>
                        {alarm.severity.toUpperCase()}
                      </span>
                    </td>
                    <td className="p-4">
                      <span className="text-white font-mono text-sm">{alarm.alarm_type}</span>
                    </td>
                    <td className="p-4">
                      <div className="text-white">{alarm.message}</div>
                      <div className="text-gray-400 text-xs mt-1">
                        Tag: {alarm.tag_id}
                      </div>
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded text-xs border ${getStatusColor(alarm)}`}>
                        {!alarm.active ? 'LIMPIADA' : alarm.acknowledged ? 'RECONOCIDA' : 'ACTIVA'}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="text-gray-300 text-sm">
                        {new Date(alarm.created_at).toLocaleString('es-ES')}
                      </div>
                      <div className="text-gray-500 text-xs flex items-center mt-1">
                        <Clock className="w-3 h-3 mr-1" />
                        {Math.floor((Date.now() - new Date(alarm.created_at).getTime()) / 60000)} min
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center space-x-2">
                        {alarm.active && !alarm.acknowledged && (
                          <button
                            onClick={() => handleAcknowledge(alarm.id)}
                            className="bg-blue-600 hover:bg-blue-700 text-white px-3 py-1 rounded text-sm transition-colors"
                            title="Reconocer alarma"
                          >
                            ACK
                          </button>
                        )}
                        {alarm.active && (
                          <button
                            onClick={() => handleClear(alarm.id)}
                            className="bg-green-600 hover:bg-green-700 text-white px-3 py-1 rounded text-sm transition-colors"
                            title="Limpiar alarma"
                          >
                            CLR
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default AlarmCenter;
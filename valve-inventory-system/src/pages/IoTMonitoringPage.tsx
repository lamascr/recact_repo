import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface IoTSensor {
  id: string;
  sensor_id: string;
  sensor_name: string;
  sensor_type: string;
  protocol: string;
  location_id: string;
  status: 'active' | 'inactive' | 'error' | 'maintenance';
  last_reading: number;
  last_reading_at: string;
  reading_unit: string;
  battery_level: number;
}

interface SensorReading {
  id: string;
  sensor_id: string;
  reading_value: number;
  reading_unit: string;
  quality_score: number;
  is_anomaly: boolean;
  timestamp: string;
}

const IoTMonitoringPage: React.FC = () => {
  const [sensors, setSensors] = useState<IoTSensor[]>([]);
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [selectedSensor, setSelectedSensor] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [alertCount, setAlertCount] = useState(0);

  useEffect(() => {
    loadIoTData();
    // Simulate real-time updates
    const interval = setInterval(loadIoTData, 5000);
    return () => clearInterval(interval);
  }, []);

  const loadIoTData = async () => {
    try {
      // Load sensors from Supabase
      const { data: sensorsData, error: sensorsError } = await supabase
        .from('iot_sensors')
        .select('*')
        .order('sensor_name');

      if (sensorsError) throw sensorsError;

      // Load recent readings
      const { data: readingsData, error: readingsError } = await supabase
        .from('iot_sensor_readings')
        .select('*')
        .gte('timestamp', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
        .order('timestamp', { ascending: false })
        .limit(100);

      if (readingsError) throw readingsError;

      setSensors(sensorsData || []);
      setReadings(readingsData || []);

      // Count alerts (anomalies or error sensors)
      const errorSensors = sensorsData?.filter(s => s.status === 'error') || [];
      const anomalyReadings = readingsData?.filter(r => r.is_anomaly) || [];
      setAlertCount(errorSensors.length + anomalyReadings.length);

    } catch (error) {
      console.error('Error loading IoT data:', error);
    } finally {
      setLoading(false);
    }
  };

  const getSensorStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-green-600 bg-green-100';
      case 'inactive': return 'text-gray-600 bg-gray-100';
      case 'error': return 'text-red-600 bg-red-100';
      case 'maintenance': return 'text-yellow-600 bg-yellow-100';
      default: return 'text-gray-600 bg-gray-100';
    }
  };

  const getSensorTypeIcon = (type: string) => {
    switch (type) {
      case 'temperature': return '🌡️';
      case 'humidity': return '💧';
      case 'pressure': return '⚡';
      case 'proximity': return '📍';
      case 'level': return '📊';
      default: return '📡';
    }
  };

  const filteredReadings = selectedSensor 
    ? readings.filter(r => r.sensor_id === selectedSensor)
    : readings.slice(0, 20);

  if (loading) {
    return (
      <div className="p-6">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="text-center text-gray-600 mt-4">Cargando datos IoT...</p>
      </div>
    );
  }

  return (
    <div className="p-6 space-y-6">
      {/* Header */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <h1 className="text-3xl font-bold text-gray-900 mb-2">Monitoreo IoT Industrial</h1>
        <p className="text-gray-600">Sensores en tiempo real con protocolos MQTT, OPC-UA, Modbus y BLE</p>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Sensores Activos</p>
              <p className="text-2xl font-bold text-green-600">
                {sensors.filter(s => s.status === 'active').length}
              </p>
            </div>
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">📡</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Alertas</p>
              <p className="text-2xl font-bold text-red-600">{alertCount}</p>
            </div>
            <div className="w-12 h-12 bg-red-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">⚠️</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Protocolos</p>
              <p className="text-2xl font-bold text-blue-600">
                {[...new Set(sensors.map(s => s.protocol))].length}
              </p>
            </div>
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">🔌</span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-600">Última Lectura</p>
              <p className="text-sm font-bold text-gray-900">
                {readings[0]?.timestamp ? new Date(readings[0].timestamp).toLocaleTimeString() : 'N/A'}
              </p>
            </div>
            <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
              <span className="text-2xl">⏰</span>
            </div>
          </div>
        </div>
      </div>

      {/* Sensor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Sensores IoT</h2>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {sensors.map((sensor) => (
              <div
                key={sensor.id}
                className={`p-4 border rounded-lg cursor-pointer transition-colors ${
                  selectedSensor === sensor.id ? 'border-blue-500 bg-blue-50' : 'border-gray-200 hover:border-gray-300'
                }`}
                onClick={() => setSelectedSensor(sensor.id)}
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    <span className="text-2xl">{getSensorTypeIcon(sensor.sensor_type)}</span>
                    <div>
                      <h3 className="font-semibold text-gray-900">{sensor.sensor_name}</h3>
                      <p className="text-sm text-gray-600">{sensor.sensor_id}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className={`inline-flex px-2 py-1 rounded-full text-xs font-medium ${getSensorStatusColor(sensor.status)}`}>
                      {sensor.status}
                    </span>
                    <p className="text-sm text-gray-600 mt-1">{sensor.protocol}</p>
                  </div>
                </div>
                <div className="mt-2 flex justify-between text-sm text-gray-600">
                  <span>Lectura: {sensor.last_reading} {sensor.reading_unit}</span>
                  <span>Batería: {sensor.battery_level}%</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Real-time Readings */}
        <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold text-gray-900">
              {selectedSensor ? 'Lecturas en Tiempo Real' : 'Lecturas Recientes'}
            </h2>
            {selectedSensor && (
              <button
                onClick={() => setSelectedSensor('')}
                className="text-blue-600 hover:text-blue-800 text-sm font-medium"
              >
                Ver todas
              </button>
            )}
          </div>
          <div className="space-y-3 max-h-96 overflow-y-auto">
            {filteredReadings.map((reading) => (
              <div
                key={reading.id}
                className={`p-3 border rounded-lg ${
                  reading.is_anomaly ? 'border-red-200 bg-red-50' : 'border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <span className="font-medium text-gray-900">
                      {reading.reading_value} {reading.reading_unit}
                    </span>
                    <span className="text-sm text-gray-600 ml-2">
                      ({reading.timestamp ? new Date(reading.timestamp).toLocaleString() : 'N/A'})
                    </span>
                  </div>
                  <div className="flex items-center space-x-2">
                    {reading.is_anomaly && (
                      <span className="text-red-600 text-sm font-medium">🚨 Anomalía</span>
                    )}
                    <span className="text-xs text-gray-500">
                      Calidad: {reading.quality_score}
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Protocol Status */}
      <div className="bg-white rounded-xl p-6 border border-gray-200 shadow-sm">
        <h2 className="text-xl font-bold text-gray-900 mb-4">Estado de Protocolos</h2>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {['mqtt', 'opcua', 'modbus', 'ble'].map((protocol) => {
            const activeSensors = sensors.filter(s => s.protocol === protocol);
            return (
              <div key={protocol} className="p-4 border rounded-lg">
                <h3 className="font-semibold text-gray-900 uppercase">{protocol}</h3>
                <p className="text-2xl font-bold text-blue-600">{activeSensors.length}</p>
                <p className="text-sm text-gray-600">sensores activos</p>
                <div className="mt-2 w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full"
                    style={{ width: `${(activeSensors.length / Math.max(sensors.length, 1)) * 100}%` }}
                  ></div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default IoTMonitoringPage;
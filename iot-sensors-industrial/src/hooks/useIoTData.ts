import { useState, useEffect, useCallback } from 'react';
import { Sensor, SensorReading, IoTGateway, Alert, RealTimeMetrics, SystemHealth } from '../types/iot';
import { iotService } from '../services/iotService';

export const useIoTData = () => {
  const [sensors, setSensors] = useState<Sensor[]>([]);
  const [readings, setReadings] = useState<SensorReading[]>([]);
  const [gateways, setGateways] = useState<IoTGateway[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [metrics, setMetrics] = useState<RealTimeMetrics | null>(null);
  const [systemHealth, setSystemHealth] = useState<SystemHealth>({
    overall: 'healthy',
    gateways: 0,
    onlineSensors: 0,
    totalSensors: 0,
    alerts: 0,
    criticalAlerts: 0,
    networkLatency: 0,
    dataThroughput: 0
  });
  const [isConnected, setIsConnected] = useState(false);
  const [loading, setLoading] = useState(true);

  // Inicializar datos
  useEffect(() => {
    initializeData();
    
    // Configurar suscripciones a eventos en tiempo real
    const handleSensorReading = (reading: SensorReading) => {
      setReadings(prev => {
        const updated = [...prev.filter(r => r.sensorId !== reading.sensorId), reading];
        return updated.slice(-1000); // Mantener solo las últimas 1000 lecturas
      });
    };

    const handleAlert = (alert: Alert) => {
      setAlerts(prev => [alert, ...prev].slice(0, 500)); // Mantener solo las últimas 500 alertas
    };

    const handleGatewayStatus = (gateway: IoTGateway) => {
      setGateways(prev => 
        prev.map(g => g.id === gateway.id ? gateway : g)
      );
    };

    const handleMetrics = (metrics: RealTimeMetrics) => {
      setMetrics(metrics);
    };

    const handleConnectionStatus = ({ connected }: { connected: boolean }) => {
      setIsConnected(connected);
    };

    iotService.subscribe('sensor_reading', handleSensorReading);
    iotService.subscribe('alert', handleAlert);
    iotService.subscribe('gateway_status', handleGatewayStatus);
    iotService.subscribe('metrics', handleMetrics);
    iotService.subscribe('connection_status', handleConnectionStatus);

    return () => {
      iotService.unsubscribe('sensor_reading', handleSensorReading);
      iotService.unsubscribe('alert', handleAlert);
      iotService.unsubscribe('gateway_status', handleGatewayStatus);
      iotService.unsubscribe('metrics', handleMetrics);
      iotService.unsubscribe('connection_status', handleConnectionStatus);
    };
  }, []);

  const initializeData = useCallback(async () => {
    setLoading(true);
    try {
      // Cargar datos simulados
      const sensorsData = iotService.generateMockSensorData();
      const gatewaysData = iotService.getMockGateways();
      const readingsData = iotService.generateMockSensorReadings(sensorsData);
      const metricsData = iotService.getMockRealTimeMetrics();

      setSensors(sensorsData);
      setGateways(gatewaysData);
      setReadings(readingsData);
      setMetrics(metricsData);

      // Calcular salud del sistema
      calculateSystemHealth(sensorsData, gatewaysData, readingsData);

    } catch (error) {
      console.error('Error inicializando datos IoT:', error);
    } finally {
      setLoading(false);
    }
  }, []);

  const calculateSystemHealth = useCallback((
    sensors: Sensor[], 
    gateways: IoTGateway[], 
    readings: SensorReading[]
  ) => {
    const onlineSensors = sensors.filter(s => s.status === 'online').length;
    const onlineGateways = gateways.filter(g => g.status === 'online').length;
    const activeAlerts = alerts.filter(a => !a.resolvedAt).length;
    const criticalAlerts = alerts.filter(a => a.type === 'critical' && !a.resolvedAt).length;

    let overall: 'healthy' | 'warning' | 'critical';
    if (criticalAlerts > 0 || onlineSensors < sensors.length * 0.7) {
      overall = 'critical';
    } else if (activeAlerts > 0 || onlineSensors < sensors.length * 0.9) {
      overall = 'warning';
    } else {
      overall = 'healthy';
    }

    setSystemHealth({
      overall,
      gateways: onlineGateways,
      onlineSensors,
      totalSensors: sensors.length,
      alerts: activeAlerts,
      criticalAlerts,
      networkLatency: Math.random() * 50 + 10,
      dataThroughput: Math.random() * 1000 + 500
    });
  }, [alerts]);

  // Simular actualizaciones en tiempo real
  useEffect(() => {
    const interval = setInterval(() => {
      // Generar nuevas lecturas
      if (sensors.length > 0) {
        const newReadings = iotService.generateMockSensorReadings(sensors);
        newReadings.forEach(reading => {
          const processedReading = iotService.processRealTimeData(reading);
          // Notificar a los suscriptores
          setReadings(prev => {
            const updated = [...prev.filter(r => r.sensorId !== reading.sensorId), processedReading];
            return updated.slice(-1000);
          });
        });

        // Actualizar métricas
        setMetrics(iotService.getMockRealTimeMetrics());
      }

      // Actualizar salud del sistema
      calculateSystemHealth(sensors, gateways, readings);
    }, 2000);

    return () => clearInterval(interval);
  }, [sensors, gateways, readings, calculateSystemHealth]);

  // Funciones de utilidad
  const getSensorById = useCallback((sensorId: string) => {
    return sensors.find(s => s.id === sensorId);
  }, [sensors]);

  const getLatestReading = useCallback((sensorId: string) => {
    return readings
      .filter(r => r.sensorId === sensorId)
      .sort((a, b) => b.timestamp.getTime() - a.timestamp.getTime())[0];
  }, [readings]);

  const getReadingsByTimeRange = useCallback((sensorId: string, startTime: Date, endTime: Date) => {
    return readings
      .filter(r => 
        r.sensorId === sensorId && 
        r.timestamp >= startTime && 
        r.timestamp <= endTime
      )
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }, [readings]);

  const getSensorsByGateway = useCallback((gatewayId: string) => {
    return sensors.filter(s => s.gatewayId === gatewayId);
  }, [sensors]);

  const getSensorsByLocation = useCallback((location: string) => {
    return sensors.filter(s => s.location === location);
  }, [sensors]);

  const getSensorsByType = useCallback((type: string) => {
    return sensors.filter(s => s.type === type);
  }, [sensors]);

  const getActiveAlerts = useCallback(() => {
    return alerts.filter(a => !a.resolvedAt);
  }, [alerts]);

  const getCriticalAlerts = useCallback(() => {
    return alerts.filter(a => a.type === 'critical' && !a.resolvedAt);
  }, [alerts]);

  const acknowledgeAlert = useCallback((alertId: string, acknowledgedBy: string) => {
    setAlerts(prev => 
      prev.map(alert => 
        alert.id === alertId 
          ? { 
              ...alert, 
              acknowledged: true, 
              acknowledgedBy, 
              acknowledgedAt: new Date() 
            }
          : alert
      )
    );
  }, []);

  const resolveAlert = useCallback((alertId: string) => {
    setAlerts(prev => 
      prev.map(alert => 
        alert.id === alertId 
          ? { ...alert, resolvedAt: new Date() }
          : alert
      )
    );
  }, []);

  const sendCommandToSensor = useCallback(async (sensorId: string, command: string, parameters?: any) => {
    return await iotService.sendCommand(sensorId, command, parameters);
  }, []);

  const refreshData = useCallback(() => {
    initializeData();
  }, [initializeData]);

  const reconnect = useCallback(() => {
    iotService.reconnect();
  }, []);

  return {
    // Datos principales
    sensors,
    readings,
    gateways,
    alerts,
    metrics,
    systemHealth,
    isConnected,
    loading,
    
    // Funciones de utilidad
    getSensorById,
    getLatestReading,
    getReadingsByTimeRange,
    getSensorsByGateway,
    getSensorsByLocation,
    getSensorsByType,
    getActiveAlerts,
    getCriticalAlerts,
    acknowledgeAlert,
    resolveAlert,
    sendCommandToSensor,
    
    // Acciones
    refreshData,
    reconnect
  };
};

export default useIoTData;
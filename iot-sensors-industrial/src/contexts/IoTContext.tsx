import React, { createContext, useContext, ReactNode } from 'react';
import useIoTData from '../hooks/useIoTData';
import { Sensor, SensorReading, IoTGateway, Alert, RealTimeMetrics, SystemHealth } from '../types/iot';

interface IoTContextType {
  // Datos principales
  sensors: Sensor[];
  readings: SensorReading[];
  gateways: IoTGateway[];
  alerts: Alert[];
  metrics: RealTimeMetrics | null;
  systemHealth: SystemHealth;
  isConnected: boolean;
  loading: boolean;
  
  // Funciones de utilidad
  getSensorById: (sensorId: string) => Sensor | undefined;
  getLatestReading: (sensorId: string) => SensorReading | undefined;
  getReadingsByTimeRange: (sensorId: string, startTime: Date, endTime: Date) => SensorReading[];
  getSensorsByGateway: (gatewayId: string) => Sensor[];
  getSensorsByLocation: (location: string) => Sensor[];
  getSensorsByType: (type: string) => Sensor[];
  getActiveAlerts: () => Alert[];
  getCriticalAlerts: () => Alert[];
  
  // Acciones
  acknowledgeAlert: (alertId: string, acknowledgedBy: string) => void;
  resolveAlert: (alertId: string) => void;
  sendCommandToSensor: (sensorId: string, command: string, parameters?: any) => Promise<boolean>;
  refreshData: () => void;
  reconnect: () => void;
}

const IoTContext = createContext<IoTContextType | undefined>(undefined);

interface IoTProviderProps {
  children: ReactNode;
}

export const IoTProvider: React.FC<IoTProviderProps> = ({ children }) => {
  const iotData = useIoTData();

  return (
    <IoTContext.Provider value={iotData}>
      {children}
    </IoTContext.Provider>
  );
};

export const useIoTContext = () => {
  const context = useContext(IoTContext);
  if (context === undefined) {
    throw new Error('useIoTContext must be used within an IoTProvider');
  }
  return context;
};
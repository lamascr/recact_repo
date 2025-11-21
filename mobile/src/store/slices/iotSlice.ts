import { createSlice, PayloadAction } from '@reduxjs/toolkit';
import {
  SensorDevice,
  SensorReading,
  AlarmCondition,
  DeviceConnection,
  RealtimeMetrics,
  ThresholdConfig,
} from '../../types/iot';

export interface IoTState {
  // Dispositivos
  devices: Map<string, SensorDevice>;
  connectedDevices: Map<string, DeviceConnection>;
  
  // Lecturas de sensores
  readings: Map<string, SensorReading[]>;
  latestReadings: Map<string, SensorReading>;
  
  // Alarmas
  activeAlarms: Map<string, AlarmCondition>;
  alarmHistory: Map<string, AlarmCondition[]>;
  
  // Configuración
  thresholds: Map<SensorType, ThresholdConfig>;
  
  // Estado del sistema
  isScanning: boolean;
  isConnected: boolean;
  metrics: RealtimeMetrics;
  
  // Errores y estado
  error: string | null;
  lastSyncTime: Date | null;
}

const initialState: IoTState = {
  devices: new Map(),
  connectedDevices: new Map(),
  readings: new Map(),
  latestReadings: new Map(),
  activeAlarms: new Map(),
  alarmHistory: new Map(),
  thresholds: new Map(),
  isScanning: false,
  isConnected: false,
  metrics: {
    connectedDevices: 0,
    activeAlarms: 0,
    dataRate: 0,
    networkQuality: 'good',
    systemHealth: 'healthy',
  },
  error: null,
  lastSyncTime: null,
};

const iotSlice = createSlice({
  name: 'iot',
  initialState,
  reducers: {
    // Acciones de dispositivos
    addDevice: (state, action: PayloadAction<SensorDevice>) => {
      state.devices.set(action.payload.id, action.payload);
    },
    
    updateDevice: (state, action: PayloadAction<{ id: string; updates: Partial<SensorDevice> }>) => {
      const device = state.devices.get(action.payload.id);
      if (device) {
        Object.assign(device, action.payload.updates);
      }
    },
    
    removeDevice: (state, action: PayloadAction<string>) => {
      state.devices.delete(action.payload);
    },
    
    // Acciones de conexión
    setConnectionState: (state, action: PayloadAction<{ deviceId: string; connection: DeviceConnection }>) => {
      state.connectedDevices.set(action.payload.deviceId, action.payload.connection);
    },
    
    disconnectDevice: (state, action: PayloadAction<string>) => {
      state.connectedDevices.delete(action.payload);
    },
    
    // Acciones de escaneo
    setScanningState: (state, action: PayloadAction<boolean>) => {
      state.isScanning = action.payload;
    },
    
    // Acciones de lecturas
    addReading: (state, action: PayloadAction<SensorReading>) => {
      const reading = action.payload;
      
      // Agregar al historial
      const deviceReadings = state.readings.get(reading.deviceId) || [];
      deviceReadings.push(reading);
      
      // Mantener solo las últimas 1000 lecturas por dispositivo
      if (deviceReadings.length > 1000) {
        deviceReadings.splice(0, deviceReadings.length - 1000);
      }
      
      state.readings.set(reading.deviceId, deviceReadings);
      
      // Actualizar lectura más reciente
      state.latestReadings.set(reading.deviceId, reading);
    },
    
    clearReadings: (state, action: PayloadAction<string>) => {
      state.readings.delete(action.payload);
      state.latestReadings.delete(action.payload);
    },
    
    // Acciones de alarmas
    addAlarm: (state, action: PayloadAction<AlarmCondition>) => {
      const alarm = action.payload;
      
      // Agregar a alarmas activas si no está reconocida
      if (!alarm.acknowledged) {
        state.activeAlarms.set(alarm.id, alarm);
      }
      
      // Agregar al historial
      const deviceAlarms = state.alarmHistory.get(alarm.sensorId) || [];
      deviceAlarms.push(alarm);
      
      // Mantener solo las últimas 500 alarmas por dispositivo
      if (deviceAlarms.length > 500) {
        deviceAlarms.splice(0, deviceAlarms.length - 500);
      }
      
      state.alarmHistory.set(alarm.sensorId, deviceAlarms);
    },
    
    acknowledgeAlarm: (state, action: PayloadAction<{ alarmId: string; acknowledgedBy: string }>) => {
      const alarm = state.activeAlarms.get(action.payload.alarmId);
      if (alarm) {
        alarm.acknowledged = true;
        alarm.acknowledgedBy = action.payload.acknowledgedBy;
        alarm.acknowledgedAt = new Date();
        
        // Remover de activas si está resuelta
        state.activeAlarms.delete(action.payload.alarmId);
      }
    },
    
    resolveAlarm: (state, action: PayloadAction<{ alarmId: string }>) => {
      const alarm = state.activeAlarms.get(action.payload.alarmId);
      if (alarm) {
        alarm.resolvedAt = new Date();
        state.activeAlarms.delete(action.payload.alarmId);
      }
    },
    
    clearAlarms: (state, action: PayloadAction<string>) => {
      state.alarmHistory.delete(action.payload);
    },
    
    // Acciones de configuración
    setThreshold: (state, action: PayloadAction<ThresholdConfig>) => {
      state.thresholds.set(action.payload.sensorType, action.payload);
    },
    
    setThresholdEnabled: (state, action: PayloadAction<{ sensorType: SensorType; enabled: boolean }>) => {
      const threshold = state.thresholds.get(action.payload.sensorType);
      if (threshold) {
        threshold.enabled = action.payload.enabled;
      }
    },
    
    // Acciones de métricas
    updateMetrics: (state, action: PayloadAction<Partial<RealtimeMetrics>>) => {
      Object.assign(state.metrics, action.payload);
    },
    
    updateConnectedDevicesCount: (state) => {
      state.metrics.connectedDevices = state.connectedDevices.size;
      state.isConnected = state.connectedDevices.size > 0;
    },
    
    updateActiveAlarmsCount: (state) => {
      state.metrics.activeAlarms = state.activeAlarms.size;
      
      // Actualizar salud del sistema basada en alarmas
      if (state.metrics.activeAlarms === 0) {
        state.metrics.systemHealth = 'healthy';
      } else if (state.metrics.activeAlarms <= 3) {
        state.metrics.systemHealth = 'warning';
      } else {
        state.metrics.systemHealth = 'critical';
      }
    },
    
    // Acciones de estado general
    setError: (state, action: PayloadAction<string | null>) => {
      state.error = action.payload;
    },
    
    setLastSyncTime: (state, action: PayloadAction<Date>) => {
      state.lastSyncTime = action.payload;
    },
    
    // Acciones de limpieza
    clearAllData: (state) => {
      state.devices.clear();
      state.connectedDevices.clear();
      state.readings.clear();
      state.latestReadings.clear();
      state.activeAlarms.clear();
      state.alarmHistory.clear();
      state.metrics.connectedDevices = 0;
      state.metrics.activeAlarms = 0;
    },
    
    clearInactiveData: (state) => {
      const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
      
      // Limpiar lecturas antiguas
      for (const [deviceId, readings] of state.readings.entries()) {
        const recentReadings = readings.filter(reading => 
          reading.timestamp > oneHourAgo
        );
        
        if (recentReadings.length === 0) {
          state.readings.delete(deviceId);
          state.latestReadings.delete(deviceId);
        } else {
          state.readings.set(deviceId, recentReadings);
        }
      }
      
      // Limpiar dispositivos desconectados por más de una hora
      for (const [deviceId, device] of state.devices.entries()) {
        if (!device.isConnected && device.lastSeen < oneHourAgo) {
          state.devices.delete(deviceId);
        }
      }
    },
  },
});

export const {
  addDevice,
  updateDevice,
  removeDevice,
  setConnectionState,
  disconnectDevice,
  setScanningState,
  addReading,
  clearReadings,
  addAlarm,
  acknowledgeAlarm,
  resolveAlarm,
  clearAlarms,
  setThreshold,
  setThresholdEnabled,
  updateMetrics,
  updateConnectedDevicesCount,
  updateActiveAlarmsCount,
  setError,
  setLastSyncTime,
  clearAllData,
  clearInactiveData,
} = iotSlice.actions;

// Selectors
export const selectDevices = (state: { iot: IoTState }) => Array.from(state.iot.devices.values());
export const selectConnectedDevices = (state: { iot: IoTState }) => Array.from(state.iot.connectedDevices.values());
export const selectActiveAlarms = (state: { iot: IoTState }) => Array.from(state.iot.activeAlarms.values());
export const selectLatestReadings = (state: { iot: IoTState }) => Array.from(state.iot.latestReadings.values());
export const selectReadingsForDevice = (deviceId: string) => (state: { iot: IoTState }) => state.iot.readings.get(deviceId) || [];
export const selectAlarmsForDevice = (deviceId: string) => (state: { iot: IoTState }) => state.iot.alarmHistory.get(deviceId) || [];
export const selectDeviceById = (deviceId: string) => (state: { iot: IoTState }) => state.iot.devices.get(deviceId);
export const selectConnectionForDevice = (deviceId: string) => (state: { iot: IoTState }) => state.iot.connectedDevices.get(deviceId);
export const selectIsScanning = (state: { iot: IoTState }) => state.iot.isScanning;
export const selectIsConnected = (state: { iot: IoTState }) => state.iot.isConnected;
export const selectMetrics = (state: { iot: IoTState }) => state.iot.metrics;
export const selectError = (state: { iot: IoTState }) => state.iot.error;
export const selectThresholds = (state: { iot: IoTState }) => Array.from(state.iot.thresholds.values());

export default iotSlice.reducer;
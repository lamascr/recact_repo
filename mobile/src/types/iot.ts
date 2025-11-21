// Tipos para sistema IoT BLE de sensores industriales

export interface SensorDevice {
  id: string;
  name: string;
  type: SensorType;
  manufacturer: string;
  model: string;
  firmwareVersion: string;
  connectionId: string;
  isConnected: boolean;
  lastSeen: Date;
  batteryLevel?: number;
  signalStrength?: number;
  protocols: string[];
  location?: string;
  installationDate?: Date;
}

export interface SensorReading {
  id: string;
  deviceId: string;
  timestamp: Date;
  type: SensorType;
  value: number;
  unit: string;
  rawData?: Buffer;
  parsedData?: Record<string, any>;
  quality: DataQuality;
  alarms?: AlarmCondition[];
}

export interface AlarmCondition {
  id: string;
  sensorId: string;
  type: AlarmType;
  level: AlarmLevel;
  message: string;
  timestamp: Date;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  threshold?: number;
  currentValue?: number;
  resolvedAt?: Date;
}

export interface ThresholdConfig {
  sensorType: SensorType;
  warning: { min?: number; max?: number };
  critical: { min?: number; max?: number };
  enabled: boolean;
}

export interface SensorProtocol {
  name: string;
  uuid: string;
  version: string;
  characteristics: ProtocolCharacteristic[];
  parsingRules: ParsingRule[];
}

export interface ProtocolCharacteristic {
  uuid: string;
  name: string;
  type: DataType;
  read: boolean;
  write: boolean;
  notify: boolean;
  unit?: string;
  scale?: number;
  offset?: number;
}

export interface ParsingRule {
  name: string;
  pattern: string;
  length: number;
  endianness: 'little' | 'big';
  fields: ParsingField[];
}

export interface ParsingField {
  name: string;
  start: number;
  length: number;
  type: DataType;
  scale?: number;
  offset?: number;
  unit?: string;
}

export type SensorType = 
  | 'temperature' 
  | 'pressure' 
  | 'vibration' 
  | 'humidity' 
  | 'flow' 
  | 'level'
  | 'power' 
  | 'current' 
  | 'voltage' 
  | 'ph' 
  | 'conductivity'
  | 'rpm'
  | 'torque';

export type AlarmType = 
  | 'threshold_exceeded' 
  | 'communication_error' 
  | 'low_battery' 
  | 'sensor_fault'
  | 'calibration_error' 
  | 'configuration_error'
  | 'maintenance_required';

export type AlarmLevel = 'info' | 'warning' | 'critical';

export type DataQuality = 'excellent' | 'good' | 'fair' | 'poor' | 'invalid';

export type DataType = 
  | 'uint8' 
  | 'uint16' 
  | 'uint32' 
  | 'int8' 
  | 'int16' 
  | 'int32' 
  | 'float32' 
  | 'float64' 
  | 'ascii' 
  | 'utf8' 
  | 'hex';

export interface BluetoothDevice {
  id: string;
  name?: string;
  localName?: string;
  rssi: number;
  serviceUUIDs: string[];
  manufacturerData?: Record<string, Buffer>;
  serviceData?: Record<string, Buffer>;
  txPowerLevel?: number;
  connected: boolean;
}

export interface DeviceConnection {
  deviceId: string;
  connected: boolean;
  connectionState: ConnectionState;
  error?: string;
  reconnectionAttempts: number;
  lastError?: Date;
  characteristics: Map<string, Characteristic>;
}

export interface Characteristic {
  uuid: string;
  serviceUUID: string;
  properties: CharacteristicProperties;
  descriptors: CharacteristicDescriptor[];
  value?: Buffer;
}

export interface CharacteristicProperties {
  broadcast: boolean;
  read: boolean;
  writeWithoutResponse: boolean;
  write: boolean;
  notify: boolean;
  indicate: boolean;
  authenticatedSignedWrites: boolean;
  reliableWrite: boolean;
  writableAuxiliaries: boolean;
}

export interface CharacteristicDescriptor {
  uuid: string;
  value?: Buffer;
}

export type ConnectionState = 
  | 'disconnected' 
  | 'connecting' 
  | 'connected' 
  | 'reconnecting' 
  | 'error';

export interface HistoricalData {
  sensorId: string;
  readings: SensorReading[];
  aggregatedData: AggregatedReading[];
  timeRange: { start: Date; end: Date };
}

export interface AggregatedReading {
  timestamp: Date;
  type: SensorType;
  avgValue: number;
  minValue: number;
  maxValue: number;
  count: number;
  unit: string;
}

export interface DeviceConfiguration {
  deviceId: string;
  scanInterval: number;
  dataTransmissionInterval: number;
  alarmThresholds: ThresholdConfig[];
  powerManagement: PowerConfig;
  dataLogging: LoggingConfig;
  calibrationSettings: CalibrationConfig;
}

export interface PowerConfig {
  sleepMode: boolean;
  wakeUpInterval: number;
  batteryMonitoring: boolean;
  lowBatteryThreshold: number;
}

export interface LoggingConfig {
  enabled: boolean;
  localStorage: boolean;
  cloudSync: boolean;
  retentionDays: number;
  compressionEnabled: boolean;
}

export interface CalibrationConfig {
  autoCalibration: boolean;
  calibrationInterval: number;
  calibrationParameters: Record<string, number>;
}

export interface RealtimeMetrics {
  connectedDevices: number;
  activeAlarms: number;
  dataRate: number; // datos por minuto
  networkQuality: 'excellent' | 'good' | 'fair' | 'poor';
  systemHealth: 'healthy' | 'warning' | 'critical';
}

export interface IndustrialProtocol {
  id: string;
  name: string;
  standard: string;
  vendors: string[];
  characteristics: ProtocolCharacteristic[];
  supportedFeatures: ProtocolFeature[];
}

export interface ProtocolFeature {
  name: string;
  enabled: boolean;
  configuration?: Record<string, any>;
}
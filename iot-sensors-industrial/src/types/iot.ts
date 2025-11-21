// Tipos para sensores IoT industriales
export interface SensorReading {
  id: string;
  sensorId: string;
  timestamp: Date;
  value: number;
  unit: string;
  status: 'normal' | 'warning' | 'critical' | 'offline';
  location: string;
  gatewayId: string;
}

export interface Sensor {
  id: string;
  name: string;
  type: SensorType;
  location: string;
  gatewayId: string;
  status: 'online' | 'offline' | 'maintenance';
  lastReading?: SensorReading;
  thresholds: SensorThresholds;
  protocol: 'modbus' | 'opcua' | 'mqtt' | 'http';
  configuration: SensorConfiguration;
}

export type SensorType = 
  | 'temperature' 
  | 'humidity' 
  | 'vibration' 
  | 'pressure' 
  | 'flow' 
  | 'air_quality'
  | 'co2'
  | 'pm25'
  | 'noise'
  | 'power'
  | 'voltage'
  | 'current';

export interface SensorThresholds {
  warning: {
    min?: number;
    max?: number;
  };
  critical: {
    min?: number;
    max?: number;
  };
}

export interface SensorConfiguration {
  pollingInterval: number; // segundos
  precision: number;
  calibrationDate?: Date;
  firmware: string;
  protocolConfig: {
    modbus?: ModbusConfig;
    opcua?: OPCUAConfig;
    mqtt?: MQTTConfig;
    http?: HTTPConfig;
  };
}

export interface ModbusConfig {
  deviceAddress: number;
  functionCode: number;
  registerAddress: number;
  registerCount: number;
  dataType: 'uint16' | 'int16' | 'float32' | 'uint32' | 'int32';
  endianness: 'big' | 'little';
  connectionTimeout: number;
}

export interface OPCUAConfig {
  endpointUrl: string;
  nodeId: string;
  namespaceIndex: number;
  securityPolicy: 'None' | 'Basic256Sha256' | 'Basic128Rsa15';
  securityMode: 'None' | 'Sign' | 'SignAndEncrypt';
  applicationCertificate?: string;
  privateKey?: string;
  connectionTimeout: number;
}

export interface MQTTConfig {
  brokerUrl: string;
  topic: string;
  qos: 0 | 1 | 2;
  username?: string;
  password?: string;
  clientId: string;
  keepAliveInterval: number;
}

export interface HTTPConfig {
  url: string;
  method: 'GET' | 'POST';
  headers: Record<string, string>;
  authentication?: {
    type: 'bearer' | 'basic' | 'api_key';
    token?: string;
    username?: string;
    password?: string;
    apiKey?: string;
  };
  timeout: number;
}

export interface IoTGateway {
  id: string;
  name: string;
  location: string;
  status: 'online' | 'offline' | 'maintenance';
  ipAddress: string;
  macAddress: string;
  firmware: string;
  protocol: 'modbus' | 'opcua' | 'mqtt' | 'tcp';
  connectedSensors: string[];
  edgeComputing: EdgeComputingConfig;
  lastHeartbeat: Date;
}

export interface EdgeComputingConfig {
  enabled: boolean;
  processingInterval: number; // segundos
  localStorage: number; // GB
  cpuUsage: number; // %
  memoryUsage: number; // %
  storageUsage: number; // %
  algorithms: EdgeAlgorithm[];
}

export interface EdgeAlgorithm {
  id: string;
  name: string;
  type: 'anomaly_detection' | 'filtering' | 'aggregation' | 'prediction' | 'threshold_monitoring';
  enabled: boolean;
  configuration: Record<string, any>;
}

export interface Alert {
  id: string;
  sensorId: string;
  timestamp: Date;
  type: 'warning' | 'critical' | 'device_offline' | 'communication_error';
  message: string;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  resolvedAt?: Date;
  actions: AlertAction[];
}

export interface AlertAction {
  type: 'email' | 'sms' | 'push_notification' | 'webhook' | 'automation';
  configuration: Record<string, any>;
  triggered: boolean;
}

export interface DashboardConfig {
  layout: string;
  widgets: DashboardWidget[];
  refreshInterval: number;
  theme: 'light' | 'dark';
}

export interface DashboardWidget {
  id: string;
  type: 'chart' | 'gauge' | 'table' | 'map' | 'status' | 'alert_panel';
  title: string;
  position: { x: number; y: number; w: number; h: number };
  configuration: Record<string, any>;
  dataSource: string;
}

export interface SystemHealth {
  overall: 'healthy' | 'warning' | 'critical';
  gateways: number;
  onlineSensors: number;
  totalSensors: number;
  alerts: number;
  criticalAlerts: number;
  networkLatency: number;
  dataThroughput: number;
}

export interface DataProcessingPipeline {
  id: string;
  name: string;
  enabled: boolean;
  steps: ProcessingStep[];
  inputSource: string;
  outputDestination: string;
  status: 'running' | 'stopped' | 'error';
}

export interface ProcessingStep {
  type: 'filter' | 'transform' | 'aggregate' | 'validate' | 'enrich' | 'compress';
  name: string;
  configuration: Record<string, any>;
  order: number;
}

export interface RealTimeMetrics {
  timestamp: Date;
  dataPoints: number;
  processedPoints: number;
  errors: number;
  latency: number;
  throughput: number; // puntos por segundo
}

export interface IndustrialProtocol {
  name: string;
  type: 'modbus' | 'opcua' | 'mqtt' | 'can' | 'profibus' | 'ethernet_ip';
  status: 'active' | 'inactive' | 'error';
  connection: ProtocolConnection;
  statistics: ProtocolStatistics;
}

export interface ProtocolConnection {
  connected: boolean;
  lastConnection: Date;
  retryCount: number;
  maxRetries: number;
  timeout: number;
}

export interface ProtocolStatistics {
  messagesSent: number;
  messagesReceived: number;
  errors: number;
  avgResponseTime: number;
  dataIntegrity: number; // porcentaje
}
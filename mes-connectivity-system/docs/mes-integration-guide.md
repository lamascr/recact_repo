# Guía de Integración MES - Manual Técnico

## Tabla de Contenidos
- [Arquitectura de Integración](#arquitectura-de-integración)
- [SAP MES Integration](#sap-mes-integration)
- [Siemens Opcenter Integration](#siemens-opcenter-integration)
- [Rockwell FactoryTalk Integration](#rockwell-factorytalk-integration)
- [Protocolos Industriales](#protocolos-industriales)
- [Bidirectional Sync](#bidirectional-sync)
- [Error Handling](#error-handling)
- [Testing](#testing)
- [Troubleshooting](#troubleshooting)

## Arquitectura de Integración

### Overview del Sistema
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   SAP MES       │    │ Siemens OC      │    │Rockwell FT     │
│                 │    │                 │    │                │
│ • Work Orders   │    │ • Production    │    │ • Quality      │
│ • Materials     │    │ • OEE Data      │    │ • Alarms       │
│ • Operations    │    │ • Devices       │    │ • Tracking     │
└─────────┬───────┘    └─────────┬───────┘    └─────────┬───────┘
          │                      │                      │
          └──────────────────────┼──────────────────────┘
                                 │
                    ┌─────────────▼─────────────┐
                    │   MES Connectivity Hub    │
                    │                           │
                    │ • Data Transformation     │
                    │ • Sync Engine            │
                    │ • Conflict Resolution     │
                    │ • Event Publishing        │
                    └─────────────┬─────────────┘
                                 │
                    ┌─────────────▼─────────────┐
                    │   Supabase Platform       │
                    │                           │
                    │ • Database                │
                    │ • Edge Functions          │
                    │ • Real-time Sync          │
                    │ • Authentication          │
                    └───────────────────────────┘
```

### Componentes Principales

#### 1. Data Integration Layer
- **ETL Processes**: Extracción, transformación y carga de datos
- **Data Mapping**: Mapeo entre esquemas de datos MES
- **Validation**: Validación de integridad de datos
- **Transformation**: Conversión de formatos y estructuras

#### 2. Sync Engine
- **Full Sync**: Sincronización completa de datos
- **Incremental Sync**: Sincronización de cambios incrementales
- **Real-time Sync**: Sincronización en tiempo real
- **Batch Processing**: Procesamiento por lotes

#### 3. Event System
- **Event Publishing**: Publicación de eventos de negocio
- **Event Consumption**: Consumo de eventos externos
- **Event Routing**: Enrutamiento de eventos a destinos
- **Event History**: Historial completo de eventos

## SAP MES Integration

### Configuración de Conexión

#### 1. Autenticación OAuth 2.0

##### Configuración en SAP
```bash
# Crear OAuth Client en SAP
SAP_CLIENT_ID=mes_sap_client
SAP_CLIENT_SECRET=your_secure_secret
SAP_SCOPE=production.readwrite

# Configurar Redirect URIs
# https://your-app.com/auth/callback/sap
```

##### Implementación en Edge Function
```typescript
// sap-mes-integration/index.ts
async function getAuthToken(config: SAPConfig) {
  const tokenUrl = config.endpoint.replace('/mes/api', '/oauth/token');
  
  const response = await fetch(tokenUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: new URLSearchParams({
      grant_type: 'client_credentials',
      client_id: config.clientId,
      client_secret: config.clientSecret,
      scope: config.scope
    })
  });
  
  return await response.json();
}
```

#### 2. Configuración RFC Connection

##### Parámetros RFC
```bash
# Configuración RFC en SAP
SAP_RFC_DEST=MES_CONNECTOR
SAP_RFC_HOST=sap-server.company.com
SAP_RFC_SYSTEM_NUMBER=00
SAP_RFC_CLIENT=100
SAP_RFC_USER=mes_tech_user
SAP_RFC_PASSWORD=rfc_secure_password
SAP_ROUTER_STRING=/H/saprouter.company.com/H/
```

##### Conexión RFC
```typescript
// Implementación RFC usando node-rfc
import { Client } from 'node-rfc';

const client = new Client({
  destination: 'MES_CONNECTOR'
});

async function getWorkOrders() {
  const result = await client.call('Z_GET_WORK_ORDERS', {
    I_DATE_FROM: '2025-01-01',
    I_DATE_TO: '2025-01-31',
    I_PLANT: '1000'
  });
  
  return transformSAPWorkOrders(result);
}
```

### Operaciones SAP MES

#### 1. Sincronización de Órdenes de Trabajo

##### Estructura de Datos SAP
```typescript
interface SAPWorkOrder {
  AUFNR: string;      // Order Number
  MATNR: string;      // Material Number
  MAKTX: string;      // Material Description
  GAMNG: number;      // Target Quantity
  GMEIN: string;      // Base Unit of Measure
  GSTRP: string;      // Basic Start Date
  GLTRP: string;      // Basic Finish Date
  PRIOK: number;      // Priority
  PLNBEZ: string;     // Material Number
  STLNR: string;      // Bill of Material
  WERKS: string;      // Plant
  LGORT: string;      // Storage Location
}
```

##### Mapeo de Datos
```typescript
function transformSAPWorkOrder(sapOrder: SAPWorkOrder): WorkOrder {
  return {
    order_number: sapOrder.AUFNR,
    product_id: sapOrder.MATNR,
    product_name: sapOrder.MAKTX,
    quantity_planned: parseFloat(sapOrder.GAMNG),
    unit_of_measure: sapOrder.GMEIN,
    planned_start: parseSAPDate(sapOrder.GSTRP),
    planned_end: parseSAPDate(sapOrder.GLTRP),
    priority: mapSAPPriority(sapOrder.PRIOK),
    production_line_id: getProductionLineId(sapOrder.WERKS),
    status: mapSAPStatus(sapOrder.STtxt),
    sap_order_number: sapOrder.AUFNR,
    created_at: new Date().toISOString()
  };
}

function mapSAPPriority(priok: number): 'low' | 'medium' | 'high' | 'urgent' {
  if (priok >= 1 && priok <= 20) return 'urgent';
  if (priok >= 21 && priok <= 40) return 'high';
  if (priok >= 41 && priok <= 60) return 'medium';
  return 'low';
}
```

#### 2. Reporte de Producción

##### Función SAP para Reporte
```typescript
async function reportProductionToSAP(productionData: ProductionReport) {
  const result = await client.call('Z_REPORT_PRODUCTION', {
    AUFNR: productionData.orderNumber,
    ERFMG: productionData.completedQuantity,
    ERFME: productionData.unitOfMeasure,
    BUDAT: productionData.reportDate,
    BZTXT: productionData.shift,
    WERKS: productionData.plant,
    CHARG: productionData.batch
  });
  
  return {
    success: result.E_RETURN_CODE === '0',
    messageNumber: result.E_MESSAGE_NUMBER,
    messageText: result.E_MESSAGE_TEXT
  };
}
```

#### 3. Actualización de Inventario

##### Función de Movimiento de Material
```typescript
async function updateInventoryInSAP(inventoryUpdate: InventoryUpdate) {
  const result = await client.call('BAPI_GOODSMVT_CREATE', {
    GOODSMVT_HEADER: {
      PSTNG_DATE: inventoryUpdate.postingDate,
      DOC_DATE: inventoryUpdate.documentDate,
      PR_UNAME: inventoryUpdate.username
    },
    GOODSMVT_ITEM: inventoryUpdate.items.map(item => ({
      MATERIAL: item.materialNumber,
      PLANT: item.plant,
      STGE_LOC: item.storageLocation,
      MOVE_TYPE: item.movementType,
      ENTRY_QTY: item.quantity,
      ENTRY_UOM: item.unitOfMeasure
    })),
    GOODSMVT_COMMIT: 'X'
  });
  
  return {
    documentNumber: result.GOODSMVT_HEADRET.PRDOCNO,
    success: result.RETURN.find(r => r.TYPE === 'S')
  };
}
```

### Error Handling SAP

#### Manejo de Errores RFC
```typescript
async function handleSAPError(error: any): Promise<ErrorResponse> {
  if (error.code === 'RFC_COMMUNICATION_FAILURE') {
    return {
      type: 'connection_error',
      message: 'No se pudo conectar con SAP',
      retryable: true,
      retryAfter: 30000
    };
  }
  
  if (error.code === 'RFC_LOGON_FAILURE') {
    return {
      type: 'authentication_error',
      message: 'Error de autenticación SAP',
      retryable: false
    };
  }
  
  // Log del error para análisis
  await logSAPError(error);
  
  return {
    type: 'unknown_error',
    message: 'Error inesperado en SAP',
    retryable: false
  };
}
```

## Siemens Opcenter Integration

### Configuración de Conexión

#### 1. Configuración de API
```typescript
interface SiemensConfig {
  endpoint: string;
  clientId: string;
  clientSecret: string;
  tenantId: string;
  timeout: number;
}

const siemensConfig: SiemensConfig = {
  endpoint: process.env.SIEMENS_OPCENTER_ENDPOINT || 'https://opcenter.siemens.com/api/v2',
  clientId: process.env.SIEMENS_CLIENT_ID,
  clientSecret: process.env.SIEMENS_CLIENT_SECRET,
  tenantId: process.env.SIEMENS_TENANT_ID || 'default_tenant',
  timeout: parseInt(process.env.SIEMENS_TIMEOUT || '30000')
};
```

#### 2. Autenticación con JWT
```typescript
async function getSiemensToken(config: SiemensConfig): Promise<string> {
  const response = await fetch(`${config.endpoint}/auth/token`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Client-ID': config.clientId,
    },
    body: JSON.stringify({
      client_secret: config.clientSecret,
      grant_type: 'client_credentials',
      tenant_id: config.tenantId
    })
  });
  
  if (!response.ok) {
    throw new Error(`Siemens auth failed: ${response.statusText}`);
  }
  
  const data = await response.json();
  return data.access_token;
}
```

### Operaciones Siemens

#### 1. Sincronización de Estado de Producción

##### API Endpoint
```typescript
async function getProductionStatus(config: SiemensConfig) {
  const token = await getSiemensToken(config);
  
  const response = await fetch(`${config.endpoint}/production/lines/status`, {
    method: 'GET',
    headers: {
      'Authorization': `Bearer ${token}`,
      'X-Tenant-ID': config.tenantId
    }
  });
  
  return await response.json();
}
```

##### Transformación de Datos
```typescript
interface SiemensProductionLine {
  lineId: string;
  lineName: string;
  status: 'running' | 'stopped' | 'maintenance' | 'error';
  oee: number;
  availability: number;
  performance: number;
  quality: number;
  throughput: number;
  currentProduct: string;
  targetQuantity: number;
  actualQuantity: number;
  lastUpdate: string;
}

function transformSiemensLineStatus(siemensData: SiemensProductionLine): ProductionLine {
  return {
    id: siemensData.lineId,
    name: siemensData.lineName,
    status: mapSiemensStatus(siemensData.status),
    oee_percentage: siemensData.oee,
    availability: siemensData.availability,
    throughput_rate: siemensData.throughput,
    quality_rate: siemensData.quality,
    current_order_id: siemensData.currentProduct,
    last_update: siemensData.lastUpdate
  };
}
```

#### 2. Obtención de Datos OEE

##### API de Métricas
```typescript
async function getOEEMetrics(config: SiemensConfig, lineId: string, dateRange: DateRange) {
  const token = await getSiemensToken(config);
  
  const response = await fetch(
    `${config.endpoint}/analytics/oee/metrics?lineId=${lineId}&from=${dateRange.from}&to=${dateRange.to}`,
    {
      method: 'GET',
      headers: {
        'Authorization': `Bearer ${token}`,
        'X-Tenant-ID': config.tenantId
      }
    }
  );
  
  return await response.json();
}
```

#### 3. Sincronización de Dispositivos

##### Conexión OPC-UA
```typescript
import { OPCUAClient, AttributeIds, TimestampsToReturn } from 'node-opcua';

class SiemensDeviceSync {
  private client: OPCUAClient;
  
  async connect(endpointUrl: string) {
    this.client = OPCUAClient.create({
      connectionStrategy: { initialDelay: 1000, maxRetry: 10 },
      endpoint_must_exist: false
    });
    
    await this.client.connect(endpointUrl);
    const session = await this.client.createSession();
    return session;
  }
  
  async readDeviceData(session: any, nodeIds: string[]) {
    const nodesToRead = nodeIds.map(nodeId => ({
      nodeId,
      attributeId: AttributeIds.Value
    }));
    
    const dataValues = await session.read(nodesToRead);
    return this.transformDeviceData(dataValues);
  }
}
```

## Rockwell FactoryTalk Integration

### Configuración de Conexión

#### 1. Configuración de Certificados
```typescript
interface RockwellConfig {
  endpoint: string;
  apiKey: string;
  secretKey: string;
  plantId: string;
  certificatePath: string;
  privateKeyPath: string;
}

const rockwellConfig: RockwellConfig = {
  endpoint: process.env.ROCKWELL_FACTORYTALK_ENDPOINT,
  apiKey: process.env.ROCKWELL_API_KEY,
  secretKey: process.env.ROCKWELL_SECRET_KEY,
  plantId: process.env.ROCKWELL_PLANT_ID,
  certificatePath: process.env.ROCKWELL_CERT_PATH,
  privateKeyPath: process.env.ROCKWELL_KEY_PATH
};
```

#### 2. Autenticación con Firma Digital
```typescript
async function generateRockwellSignature(config: RockwellConfig, timestamp: string): Promise<string> {
  const message = `${config.apiKey}${config.secretKey}${timestamp}`;
  const encoder = new TextEncoder();
  const data = encoder.encode(message);
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
}

async function getRockwellHeaders(config: RockwellConfig) {
  const timestamp = Date.now().toString();
  const signature = await generateRockwellSignature(config, timestamp);
  
  return {
    'X-API-Key': config.apiKey,
    'X-Timestamp': timestamp,
    'X-Signature': signature,
    'Content-Type': 'application/json',
    'X-Plant-ID': config.plantId
  };
}
```

### Operaciones Rockwell

#### 1. Sincronización de Calidad

##### API de Inspecciones
```typescript
async function syncQualityData(config: RockwellConfig, qualityData: QualityInspection[]) {
  const headers = await getRockwellHeaders(config);
  
  const response = await fetch(`${config.endpoint}/quality/inspections`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      inspections: qualityData,
      source: 'mes_system',
      timestamp: new Date().toISOString()
    })
  });
  
  return await response.json();
}
```

##### Estructura de Datos de Calidad
```typescript
interface RockwellQualityInspection {
  inspectionId: string;
  workOrderId: string;
  inspectionType: 'incoming' | 'in_process' | 'final' | 'first_article';
  inspectorId: string;
  result: 'pass' | 'fail' | 'conditional';
  measuredValues: Record<string, number>;
  specificationLimits: {
    min: number;
    max: number;
    target: number;
  };
  defectsFound: number;
  sampleSize: number;
  timestamp: string;
  notes: string;
}
```

#### 2. Obtención de Alarmas

##### API de Alarmas Activas
```typescript
async function getActiveAlarms(config: RockwellConfig) {
  const headers = await getRockwellHeaders(config);
  
  const response = await fetch(
    `${config.endpoint}/alarms/active?severity=high,critical&plantId=${config.plantId}`,
    {
      method: 'GET',
      headers
    }
  );
  
  return await response.json();
}
```

#### 3. Tracking de Producción

##### API de Eventos de Producción
```typescript
async function syncProductionTracking(config: RockwellConfig, trackingData: ProductionTracking[]) {
  const headers = await getRockwellHeaders(config);
  
  const response = await fetch(`${config.endpoint}/production/tracking`, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      trackingEvents: trackingData,
      source: 'mes_system',
      timestamp: new Date().toISOString()
    })
  });
  
  return await response.json();
}
```

## Protocolos Industriales

### OPC-UA Implementation

#### 1. Configuración del Cliente OPC-UA
```typescript
import { OPCUAClient, AttributeIds, TimestampsToReturn } from 'node-opcua';

class OPCUAConnector {
  private client: OPCUAClient;
  private session: any;
  
  constructor(private endpointUrl: string) {
    this.client = OPCUAClient.create({
      connectionStrategy: { initialDelay: 1000, maxRetry: 10 },
      endpoint_must_exist: false
    });
  }
  
  async connect() {
    await this.client.connect(this.endpointUrl);
    this.session = await this.client.createSession();
    return this.session;
  }
  
  async readNodes(nodeIds: string[]) {
    const nodesToRead = nodeIds.map(nodeId => ({
      nodeId,
      attributeId: AttributeIds.Value
    }));
    
    const dataValues = await this.session.read(nodesToRead);
    return dataValues.map((dataValue, index) => ({
      nodeId: nodeIds[index],
      value: dataValue.value.value,
      timestamp: dataValue.serverTimestamp,
      quality: dataValue.statusCode
    }));
  }
  
  async subscribe(nodeIds: string[], callback: (data: any) => void) {
    const subscription = await this.session.createSubscription2({
      requestedPublishingInterval: 1000,
      requestedLifetimeCount: 100,
      requestedMaxKeepAliveCount: 10,
      maxNotificationsPerPublish: 100,
      publishingEnabled: true,
      priority: 1
    });
    
    const itemsToMonitor = nodeIds.map(nodeId => ({
      nodeId,
      attributeId: AttributeIds.Value
    }));
    
    const monitoredItems = await subscription.monitorItems(itemsToMonitor, {
      samplingInterval: 1000,
      discardOldest: true,
      queueSize: 10
    });
    
    monitoredItems.on('changed', callback);
    
    return subscription;
  }
}
```

### Modbus TCP Implementation

#### 1. Cliente Modbus
```typescript
import ModbusRTU from 'modbus-serial';

class ModbusConnector {
  private client: ModbusRTU;
  
  constructor() {
    this.client = new ModbusRTU();
  }
  
  async connect(ip: string, port: number = 502) {
    await this.client.connectTCP(ip, { port });
    this.client.setID(1); // Unit ID
  }
  
  async readHoldingRegisters(address: number, length: number) {
    const data = await this.client.readHoldingRegisters(address, length);
    return data.data;
  }
  
  async readInputRegisters(address: number, length: number) {
    const data = await this.client.readInputRegisters(address, length);
    return data.data;
  }
  
  async writeRegister(address: number, value: number) {
    await this.client.writeRegister(address, value);
  }
  
  async writeRegisters(address: number, values: number[]) {
    await this.client.writeRegisters(address, values);
  }
}
```

### MQTT Implementation

#### 1. Cliente MQTT para IoT
```typescript
import mqtt from 'mqtt';

class MQTTConnector {
  private client: mqtt.MqttClient;
  
  constructor(brokerUrl: string, options?: mqtt.IClientOptions) {
    this.client = mqtt.connect(brokerUrl, options);
  }
  
  async publish(topic: string, message: any, options?: mqtt.IClientPublishOptions) {
    const payload = JSON.stringify(message);
    await new Promise<void>((resolve, reject) => {
      this.client.publish(topic, payload, options || {}, (err) => {
        if (err) reject(err);
        else resolve();
      });
    });
  }
  
  subscribe(topic: string, callback: (topic: string, message: any) => void) {
    this.client.subscribe(topic, (err) => {
      if (err) {
        console.error(`Failed to subscribe to ${topic}:`, err);
      }
    });
    
    this.client.on('message', (receivedTopic, payload) => {
      if (receivedTopic === topic) {
        try {
          const message = JSON.parse(payload.toString());
          callback(receivedTopic, message);
        } catch (error) {
          console.error('Failed to parse MQTT message:', error);
        }
      }
    });
  }
}
```

## Bidirectional Sync

### Conflict Resolution Strategy

#### 1. Conflict Detection
```typescript
interface ConflictResolution {
  detectConflicts(localData: any[], remoteData: any[]): Conflict[];
  resolveConflicts(conflicts: Conflict[]): ResolutionResult;
  logResolution(conflict: Conflict, resolution: ResolutionResult): void;
}

class BidirectionalSync implements ConflictResolution {
  detectConflicts(localData: any[], remoteData: any[]): Conflict[] {
    const conflicts: Conflict[] = [];
    
    // Check for timestamp conflicts
    for (const local of localData) {
      const remote = remoteData.find(r => r.id === local.id);
      if (remote && remote.lastModified !== local.lastModified) {
        conflicts.push({
          type: 'timestamp_conflict',
          recordId: local.id,
          localTimestamp: local.lastModified,
          remoteTimestamp: remote.lastModified,
          localData: local,
          remoteData: remote
        });
      }
    }
    
    return conflicts;
  }
  
  resolveConflicts(conflicts: Conflict[]): ResolutionResult {
    const resolutions: ConflictResolution[] = [];
    
    for (const conflict of conflicts) {
      const resolution = this.resolveConflict(conflict);
      resolutions.push(resolution);
    }
    
    return {
      totalConflicts: conflicts.length,
      resolved: resolutions.filter(r => r.resolved).length,
      unresolved: resolutions.filter(r => !r.resolved).length,
      resolutions
    };
  }
}
```

#### 2. Conflict Resolution Rules
```typescript
enum ResolutionStrategy {
  LAST_WRITE_WINS = 'last_write_wins',
  FIRST_WRITE_WINS = 'first_write_wins',
  MANUAL_RESOLUTION = 'manual_resolution',
  MERGE_DATA = 'merge_data'
}

interface ConflictResolution {
  strategy: ResolutionStrategy;
  resolved: boolean;
  winner: 'local' | 'remote' | 'merged';
  mergedData?: any;
  resolvedAt: Date;
}

function resolveTimestampConflict(conflict: Conflict): ConflictResolution {
  const localTime = new Date(conflict.localTimestamp).getTime();
  const remoteTime = new Date(conflict.remoteTimestamp).getTime();
  
  if (localTime > remoteTime) {
    return {
      strategy: ResolutionStrategy.LAST_WRITE_WINS,
      resolved: true,
      winner: 'local',
      resolvedAt: new Date()
    };
  } else if (remoteTime > localTime) {
    return {
      strategy: ResolutionStrategy.LAST_WRITE_WINS,
      resolved: true,
      winner: 'remote',
      resolvedAt: new Date()
    };
  }
  
  // Timestamps are equal - require manual resolution
  return {
    strategy: ResolutionStrategy.MANUAL_RESOLUTION,
    resolved: false,
    winner: 'merged',
    resolvedAt: new Date()
  };
}
```

### Event-Driven Synchronization

#### 1. Event Publishing
```typescript
interface SyncEvent {
  id: string;
  type: 'work_order_created' | 'work_order_updated' | 'inventory_changed' | 'production_completed';
  source: 'local' | 'sap' | 'siemens' | 'rockwell';
  timestamp: Date;
  data: any;
  correlationId?: string;
}

class EventPublisher {
  private events: SyncEvent[] = [];
  
  publish(event: Omit<SyncEvent, 'id' | 'timestamp'>) {
    const syncEvent: SyncEvent = {
      ...event,
      id: generateId(),
      timestamp: new Date()
    };
    
    this.events.push(syncEvent);
    this.distributeEvent(syncEvent);
  }
  
  private distributeEvent(event: SyncEvent) {
    // Publish to different MES systems
    this.publishToSAP(event);
    this.publishToSiemens(event);
    this.publishToRockwell(event);
  }
  
  private async publishToSAP(event: SyncEvent) {
    if (event.type === 'work_order_updated') {
      await this.sapIntegration.updateWorkOrder(event.data);
    }
  }
}
```

#### 2. Event Consumption
```typescript
class EventConsumer {
  private eventHandlers: Map<string, (event: SyncEvent) => Promise<void>> = new Map();
  
  constructor() {
    this.registerHandlers();
  }
  
  private registerHandlers() {
    this.eventHandlers.set('work_order_created', this.handleWorkOrderCreated.bind(this));
    this.eventHandlers.set('production_completed', this.handleProductionCompleted.bind(this));
    this.eventHandlers.set('inventory_changed', this.handleInventoryChanged.bind(this));
  }
  
  async consume(event: SyncEvent) {
    const handler = this.eventHandlers.get(event.type);
    if (handler) {
      try {
        await handler(event);
        await this.logSuccessfulConsumption(event);
      } catch (error) {
        await this.logFailedConsumption(event, error);
        throw error;
      }
    }
  }
}
```

## Error Handling

### Retry Strategy

#### 1. Exponential Backoff
```typescript
interface RetryConfig {
  maxAttempts: number;
  baseDelay: number;
  maxDelay: number;
  backoffMultiplier: number;
}

class RetryHandler {
  async executeWithRetry<T>(
    operation: () => Promise<T>,
    config: RetryConfig = { maxAttempts: 3, baseDelay: 1000, maxDelay: 30000, backoffMultiplier: 2 }
  ): Promise<T> {
    let lastError: Error;
    
    for (let attempt = 1; attempt <= config.maxAttempts; attempt++) {
      try {
        return await operation();
      } catch (error) {
        lastError = error as Error;
        
        if (attempt === config.maxAttempts) {
          throw new Error(`Operation failed after ${config.maxAttempts} attempts: ${lastError.message}`);
        }
        
        const delay = Math.min(
          config.baseDelay * Math.pow(config.backoffMultiplier, attempt - 1),
          config.maxDelay
        );
        
        await this.sleep(delay);
      }
    }
    
    throw lastError!;
  }
  
  private sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}
```

#### 2. Circuit Breaker
```typescript
class CircuitBreaker {
  private state: 'closed' | 'open' | 'half-open' = 'closed';
  private failureCount = 0;
  private lastFailureTime = 0;
  private readonly failureThreshold = 5;
  private readonly timeout = 60000; // 1 minute
  
  async execute<T>(operation: () => Promise<T>): Promise<T> {
    if (this.state === 'open') {
      if (Date.now() - this.lastFailureTime > this.timeout) {
        this.state = 'half-open';
      } else {
        throw new Error('Circuit breaker is open');
      }
    }
    
    try {
      const result = await operation();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }
  
  private onSuccess() {
    this.failureCount = 0;
    this.state = 'closed';
  }
  
  private onFailure() {
    this.failureCount++;
    this.lastFailureTime = Date.now();
    
    if (this.failureCount >= this.failureThreshold) {
      this.state = 'open';
    }
  }
}
```

### Error Logging

#### 1. Structured Logging
```typescript
interface LogEntry {
  timestamp: Date;
  level: 'DEBUG' | 'INFO' | 'WARN' | 'ERROR';
  source: string;
  operation: string;
  correlationId: string;
  message: string;
  error?: Error;
  metadata?: Record<string, any>;
}

class MESLogger {
  log(level: LogEntry['level'], message: string, metadata?: Record<string, any>) {
    const entry: LogEntry = {
      timestamp: new Date(),
      level,
      source: 'MES_Integration',
      operation: this.getCurrentOperation(),
      correlationId: this.generateCorrelationId(),
      message,
      metadata
    };
    
    console.log(JSON.stringify(entry));
    
    // Send to external logging service if configured
    if (process.env.LOG_ENDPOINT) {
      this.sendToLoggingService(entry);
    }
  }
  
  error(message: string, error?: Error, metadata?: Record<string, any>) {
    this.log('ERROR', message, { ...metadata, error: error?.message, stack: error?.stack });
  }
}
```

## Testing

### Unit Testing

#### 1. Test Suite para SAP Integration
```typescript
import { describe, it, expect, beforeEach } from '@jest/globals';
import { SAPIntegration } from '../sap-mes-integration';

describe('SAPIntegration', () => {
  let sapIntegration: SAPIntegration;
  
  beforeEach(() => {
    sapIntegration = new SAPIntegration({
      endpoint: 'https://test-sap.company.com',
      clientId: 'test-client',
      clientSecret: 'test-secret',
      scope: 'test.readwrite'
    });
  });
  
  describe('Work Order Synchronization', () => {
    it('should transform SAP work order correctly', () => {
      const sapOrder = {
        AUFNR: 'WO-001',
        MATNR: 'MAT-001',
        MAKTX: 'Test Material',
        GAMNG: '100',
        GMEIN: 'KG',
        GSTRP: '20250115140000',
        GLTRP: '20250115180000',
        PRIOK: '10',
        PLNBEZ: 'MAT-001',
        STLNR: '12345',
        WERKS: '1000',
        LGORT: '0001'
      };
      
      const result = sapIntegration.transformWorkOrder(sapOrder);
      
      expect(result.order_number).toBe('WO-001');
      expect(result.quantity_planned).toBe(100);
      expect(result.priority).toBe('urgent');
      expect(result.status).toBe('pending');
    });
    
    it('should handle authentication failures', async () => {
      const mockFetch = jest.fn();
      mockFetch.mockRejectedValue(new Error('Auth failed'));
      global.fetch = mockFetch;
      
      await expect(sapIntegration.getAuthToken()).rejects.toThrow('Auth failed');
    });
  });
});
```

### Integration Testing

#### 1. End-to-End Tests
```typescript
describe('MES Integration E2E', () => {
  it('should sync work orders between systems', async () => {
    // Create work order in local system
    const localOrder = await createTestWorkOrder({
      order_number: 'E2E-TEST-001',
      product_id: 'TEST-PROD-001',
      quantity_planned: 100
    });
    
    // Sync to SAP
    await sapIntegration.syncWorkOrders([localOrder]);
    
    // Verify in SAP
    const sapOrder = await sapIntegration.getWorkOrder('E2E-TEST-001');
    expect(sapOrder).not.toBeNull();
    
    // Update in SAP
    await sapIntegration.updateWorkOrderStatus('E2E-TEST-001', 'in_progress');
    
    // Verify sync back to local
    await syncEngine.syncIncremental();
    const localOrderUpdated = await getWorkOrder('E2E-TEST-001');
    expect(localOrderUpdated.status).toBe('in_progress');
  });
});
```

### Load Testing

#### 1. Performance Tests
```typescript
import { performance } from 'perf_hooks';

describe('MES Integration Load Tests', () => {
  it('should handle 1000 concurrent sync operations', async () => {
    const operations = Array.from({ length: 1000 }, (_, i) => 
      sapIntegration.syncWorkOrders([{ order_number: `LOAD-TEST-${i}` }])
    );
    
    const startTime = performance.now();
    const results = await Promise.allSettled(operations);
    const endTime = performance.now();
    
    const successfulOps = results.filter(r => r.status === 'fulfilled').length;
    const failedOps = results.filter(r => r.status === 'rejected').length;
    
    expect(successfulOps).toBeGreaterThan(950); // 95% success rate
    expect(endTime - startTime).toBeLessThan(30000); // Under 30 seconds
  });
});
```

## Troubleshooting

### Common Issues

#### 1. SAP Connection Problems

**Issue**: RFC connection timeout
```bash
# Check SAP connectivity
telnet sap-server.company.com 3300

# Check RFC destination
rfcexec -t sap-server.company.com -g sap-server.company.com -s 00 -c 100 -u mes_user

# Verify user permissions
sapinfo -t sap-server.company.com -g sap-server.company.com -s 00 -c 100 -u mes_user
```

**Solution**: Increase timeout and verify RFC parameters
```typescript
const client = new Client({
  connectionParameters: {
    connectionTimeout: 60000, // 60 seconds
    systemNumber: '00',
    applicationServer: 'sap-server.company.com',
    client: '100',
    user: 'mes_user',
    password: 'secure_password'
  }
});
```

#### 2. Siemens Integration Issues

**Issue**: JWT token expiration
```typescript
// Debug token validation
async function debugTokenValidation(token: string) {
  const decoded = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
  const now = Math.floor(Date.now() / 1000);
  
  console.log('Token payload:', decoded);
  console.log('Current time:', now);
  console.log('Token expires:', decoded.exp);
  console.log('Is expired:', now > decoded.exp);
  
  if (now > decoded.exp) {
    throw new Error('Token has expired');
  }
}
```

**Solution**: Implement token refresh
```typescript
class TokenManager {
  private cachedToken: string | null = null;
  private tokenExpiry: Date | null = null;
  
  async getValidToken(config: SiemensConfig): Promise<string> {
    if (this.cachedToken && this.tokenExpiry && new Date() < this.tokenExpiry) {
      return this.cachedToken;
    }
    
    const token = await this.getNewToken(config);
    const decoded = JSON.parse(Buffer.from(token.split('.')[1], 'base64').toString());
    this.cachedToken = token;
    this.tokenExpiry = new Date(decoded.exp * 1000);
    
    return token;
  }
}
```

#### 3. Rockwell Certificate Issues

**Issue**: SSL certificate validation failure
```bash
# Check certificate validity
openssl x509 -in /path/to/certificate.crt -text -noout

# Verify certificate chain
openssl verify -CAfile /path/to/ca-bundle.crt /path/to/certificate.crt
```

**Solution**: Configure proper certificate validation
```typescript
import https from 'https';

const agentOptions = {
  cert: fs.readFileSync(process.env.ROCKWELL_CERT_PATH),
  key: fs.readFileSync(process.env.ROCKWELL_KEY_PATH),
  ca: fs.readFileSync(process.env.ROCKWELL_CA_PATH),
  rejectUnauthorized: true
};

const agent = new https.Agent(agentOptions);

const response = await fetch(rockwellConfig.endpoint, {
  method: 'GET',
  agent,
  headers: await getRockwellHeaders(rockwellConfig)
});
```

### Monitoring and Diagnostics

#### 1. Health Check Endpoints
```typescript
// Health check endpoint
app.get('/health', async (req, res) => {
  const checks = {
    timestamp: new Date().toISOString(),
    systems: {
      sap: await checkSAPHealth(),
      siemens: await checkSiemensHealth(),
      rockwell: await checkRockwellHealth()
    },
    database: await checkDatabaseHealth(),
    redis: await checkRedisHealth()
  };
  
  const allHealthy = Object.values(checks.systems).every(status => status.healthy);
  
  res.status(allHealthy ? 200 : 503).json(checks);
});

async function checkSAPHealth() {
  try {
    const start = Date.now();
    await sapIntegration.testConnection();
    const responseTime = Date.now() - start;
    
    return {
      healthy: true,
      responseTime,
      lastCheck: new Date().toISOString()
    };
  } catch (error) {
    return {
      healthy: false,
      error: error.message,
      lastCheck: new Date().toISOString()
    };
  }
}
```

#### 2. Metrics Collection
```typescript
class MetricsCollector {
  private metrics: Map<string, number> = new Map();
  
  incrementCounter(name: string, tags?: Record<string, string>) {
    const key = this.buildKey(name, tags);
    this.metrics.set(key, (this.metrics.get(key) || 0) + 1);
  }
  
  recordTimer(name: string, duration: number, tags?: Record<string, string>) {
    const key = this.buildKey(name, tags);
    this.metrics.set(key, duration);
  }
  
  async exportMetrics(): Promise<string> {
    let output = '';
    for (const [key, value] of this.metrics) {
      const [name, tagsStr] = key.split('{');
      const tags = tagsStr ? `{${tagsStr}` : '';
      output += `${name}${tags} ${value}\n`;
    }
    return output;
  }
}
```

Este manual técnico proporciona una guía completa para la implementación y mantenimiento de las integraciones MES. Para soporte adicional, consultar la documentación específica de cada sistema o contactar al equipo de desarrollo.
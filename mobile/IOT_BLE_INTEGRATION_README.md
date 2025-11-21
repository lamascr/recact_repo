# Sistema IoT BLE para Sensores Industriales - React Native

## Descripción General

Sistema completo de integración IoT BLE (Bluetooth Low Energy) para monitoreo en tiempo real de sensores industriales en React Native. La aplicación permite escanear, conectar y monitorear múltiples sensores BLE con capacidades de alerta automáticas y análisis de datos en tiempo real.

## Características Principales

### 🔍 **Escaneo y Conexión de Dispositivos**
- Escaneo automático de dispositivos BLE industriales
- Detección inteligente de sensores IoT
- Conexión estable con reconexión automática
- Soporte para múltiples dispositivos simultáneos

### 📡 **Tipos de Sensores Soportados**
- **Temperatura**: Sensores de temperatura ambiente e industrial
- **Presión**: Medidores de presión hidráulica y neumática
- **Vibración**: Analizadores de vibración para mantenimiento predictivo
- **Humedad**: Sensores de humedad relativa y absoluta
- **Flujo**: Medidores de flujo para líquidos y gases
- **Potencia**: Monitores de consumo eléctrico
- **pH, Conductividad, RPM, Torque**: Sensores especializados

### 🚨 **Sistema de Alarmas Inteligente**
- Umbrales configurables por tipo de sensor
- Alertas en tiempo real con notificaciones push
- Niveles de alarma: Advertencia y Crítico
- Reconocimiento y resolución de alarmas
- Historial completo de eventos

### 📊 **Monitoreo en Tiempo Real**
- Visualización en vivo de datos de sensores
- Gráficos dinámicos de tendencias
- Métricas del sistema en tiempo real
- Estado de salud del sistema IoT

### 🔧 **Configuración Flexible**
- Umbrales personalizables por sensor
- Configuración de protocolos industriales
- Gestión de alertas automáticas
- Exportación de datos y reportes

## Arquitectura del Sistema

### 🏗️ **Componentes Principales**

```
src/
├── services/
│   ├── ble/
│   │   └── BLEManager.ts          # Gestor principal BLE
│   ├── parsers/
│   │   └── SensorParsers.ts       # Parser de datos de sensores
│   └── AlertService.ts           # Servicio de alertas
├── screens/
│   └── iot/
│       ├── DeviceScanScreen.tsx   # Escaneo de dispositivos
│       ├── IoTMonitoringScreen.tsx # Monitoreo principal
│       └── AlarmConfigurationScreen.tsx # Configuración de alarmas
├── store/
│   └── slices/
│       └── iotSlice.ts           # Estado global IoT
└── types/
    └── iot.ts                    # Tipos TypeScript
```

### 🔌 **Servicios Core**

#### BLEManager
Gestiona todas las operaciones de Bluetooth Low Energy:
- Escaneo de dispositivos
- Conexiones y desconexiones
- Comunicación bidireccional
- Manejo de errores y reconexiones

#### SensorParsers
Parsea datos de diferentes protocolos industriales:
- Protocolos estándar (IEEE 754, personalizados)
- Múltiples formatos de datos (big/little endian)
- Validación y calibración de datos
- Filtros de ruido y optimización

#### AlertService
Sistema completo de alertas:
- Verificación automática de umbrales
- Notificaciones push
- Gestión de estados de alarma
- Análisis de tendencias

## Configuración y Instalación

### 📋 **Dependencias Requeridas**

```bash
# Dependencias BLE
react-native-ble-plx ^2.0.3
react-native-permissions ^3.10.1

# Gestión de datos
rxjs ^7.8.1
moment ^2.29.4
react-native-push-notification ^8.1.1

# UI y gráficos
react-native-chart-kit ^6.12.0
@react-native-community/slider ^4.5.0
```

### ⚙️ **Configuración Android**

#### Permisos en `android/app/src/main/AndroidManifest.xml`:
```xml
<uses-permission android:name="android.permission.BLUETOOTH" />
<uses-permission android:name="android.permission.BLUETOOTH_ADMIN" />
<uses-permission android:name="android.permission.ACCESS_FINE_LOCATION" />
<uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
<uses-permission android:name="android.permission.BLUETOOTH_CONNECT" />
<uses-permission android:name="android.permission.BLUETOOTH_SCAN" />
<uses-permission android:name="android.permission.RECEIVE_BOOT_COMPLETED" />
<uses-permission android:name="android.permission.VIBRATE" />
```

#### Configuración en `android/app/build.gradle`:
```gradle
android {
    compileSdkVersion 33
    minSdkVersion 21
    targetSdkVersion 33
    
    defaultConfig {
        minSdkVersion 21
        targetSdkVersion 33
        multiDexEnabled true
    }
}
```

### ⚙️ **Configuración iOS**

#### Permisos en `ios/ProjectName/Info.plist`:
```xml
<key>NSBluetoothAlwaysUsageDescription</key>
<string>Esta aplicación necesita acceso a Bluetooth para conectar sensores IoT</string>
<key>NSBluetoothPeripheralUsageDescription</key>
<string>Se requiere acceso a Bluetooth para comunicarse con sensores industriales</string>
<key>NSLocationWhenInUseUsageDescription</key>
<string>La ubicación es necesaria para escanear dispositivos BLE cercanos</string>
```

## Uso de la Aplicación

### 🚀 **Flujo Principal**

1. **Escanear Dispositivos**
   - Navegar a "Escanear IoT"
   - Permitir permisos de Bluetooth y ubicación
   - Seleccionar dispositivos de sensores industriales

2. **Configurar Umbrales**
   - Ir a "Configurar Alarmas"
   - Ajustar límites de advertencia y crítico
   - Habilitar/deshabilitar tipos de sensores

3. **Monitorear Sensores**
   - Acceder a "Monitoreo IoT"
   - Ver datos en tiempo real
   - Gestionar alarmas activas

### 📱 **Interfaces Principales**

#### Pantalla de Escaneo
- Lista de dispositivos detectados
- Identificación de sensores industriales
- Botones de conexión
- Indicadores de señal y estado

#### Monitoreo Principal
- Dashboard con métricas en tiempo real
- Lista de dispositivos conectados
- Alarmas activas y históricas
- Estado del sistema

#### Configuración de Alarmas
- Configuración por tipo de sensor
- Umbrales personalizables
- Configuraciones generales
- Visualización de rangos

## Protocolos Industriales Soportados

### 🏭 **Protocolos Estándar**
- **IEEE 754**: Punto flotante para temperaturas y presiones
- **Custom Industrial**: Protocolos propietarios de fabricantes
- **Heart Rate Service**: Para sensores básicos
- **Battery Service**: Monitoreo de batería

### 🔧 **UUIDs de Servicios**
```typescript
const SERVICE_UUIDS = {
  TEMPERATURE: '1800F000-0001-0001-0001-000000000001',
  PRESSURE: '1800F000-0002-0001-0001-000000000002',
  VIBRATION: '1800F000-0003-0001-0001-000000000003',
  HUMIDITY: '1800F000-0004-0001-0001-000000000004',
  FLOW: '1800F000-0005-0001-0001-000000000005',
  POWER: '1800F000-0006-0001-0001-000000000006',
};
```

## API y Métodos Principales

### 📡 **BLEManager**
```typescript
// Escanear dispositivos
scanDevices(serviceUUIDs?: string[], scanDuration: number = 10000)

// Conectar a dispositivo
connectToDevice(deviceId: string): Promise<DeviceConnection>

// Leer característica
readCharacteristic(deviceId: string, serviceUUID: string, characteristicUUID: string)

// Escribir característica
writeCharacteristic(deviceId: string, serviceUUID: string, characteristicUUID: string, value: Buffer)

// Habilitar notificaciones
enableNotifications(deviceId: string, serviceUUID: string, characteristicUUID: string)
```

### 🚨 **AlertService**
```typescript
// Verificar umbrales para una lectura
checkThresholds(reading: SensorReading): AlarmCondition[]

// Reconocer alarma
acknowledgeAlarm(alarmId: string, acknowledgedBy: string): boolean

// Resolver alarma
resolveAlarm(alarmId: string): boolean

// Obtener estadísticas
getAlarmStats(timeRange?: { start: Date; end: Date })
```

### 📊 **SensorParsers**
```typescript
// Parsear datos raw
parseRawData(deviceId: string, rawData: Buffer, characteristicUUID: string): SensorReading

// Registrar protocolo personalizado
registerProtocol(protocol: SensorProtocol)

// Calibrar lectura
calibrateReading(reading: SensorReading, calibrationFactor: number): SensorReading
```

## Gestión de Estado

### 🗄️ **Redux Store**
```typescript
interface IoTState {
  devices: Map<string, SensorDevice>;
  connectedDevices: Map<string, DeviceConnection>;
  readings: Map<string, SensorReading[]>;
  activeAlarms: Map<string, AlarmCondition>;
  metrics: RealtimeMetrics;
  thresholds: Map<SensorType, ThresholdConfig>;
}
```

### ⚡ **Acciones Principales**
- `addDevice`: Agregar nuevo dispositivo
- `addReading`: Agregar lectura de sensor
- `addAlarm`: Generar nueva alarma
- `setThreshold`: Configurar umbrales
- `updateMetrics`: Actualizar métricas

## Seguridad y Mejores Prácticas

### 🔒 **Consideraciones de Seguridad**
- Validación de datos de entrada
- Manejo seguro de permisos
- Encriptación de datos sensibles
- Timeouts y límites de conexión

### 🛡️ **Gestión de Errores**
- Manejo robusto de desconexiones
- Reintentos automáticos
- Logging detallado
- Fallbacks para dispositivos incompatibles

### 📈 **Optimización de Rendimiento**
- Filtrado de datos en tiempo real
- Compresión de datos históricos
- Conexiones eficientes
- Gestión de memoria

## Testing y Debugging

### 🧪 **Comandos de Testing**
```bash
# Testing BLE (requiere dispositivos reales)
npm run test:ble

# Testing de parsers
npm run test:parsers

# Testing de alertas
npm run test:alerts
```

### 🔍 **Debugging**
```typescript
// Habilitar logs detallados
import { BleManager } from 'react-native-ble-plx';
const manager = new BleManager();
manager.setLogLevel('Debug');

// Logs personalizados
console.log('[IoT-BLE]', 'Dispositivo conectado:', deviceId);
console.warn('[IoT-Alert]', 'Umbral excedido:', reading.value);
```

## Casos de Uso Industriales

### 🏭 **Aplicaciones Típicas**
- **Mantenimiento Predictivo**: Monitoreo de vibración en motores
- **Control de Procesos**: Temperatura y presión en reactores
- **Seguridad Industrial**: Detección de gases y niveles peligrosos
- **Eficiencia Energética**: Monitoreo de consumo en equipos

### 📊 **Ejemplos de Configuración**
```typescript
// Umbrales para mantenimiento de motores
const motorThresholds: ThresholdConfig = {
  sensorType: 'vibration',
  warning: { min: 0, max: 7.1 },
  critical: { min: 0, max: 18 },
  enabled: true,
};

// Umbrales para reactores químicos
const reactorThresholds: ThresholdConfig = {
  sensorType: 'temperature',
  warning: { min: 20, max: 85 },
  critical: { min: 0, max: 100 },
  enabled: true,
};
```

## Troubleshooting

### ❌ **Problemas Comunes**

#### Dispositivo no se conecta
- Verificar permisos de Bluetooth
- Confirmar que el dispositivo esté en modo emparejamiento
- Verificar distancia (< 10 metros)
- Reiniciar Bluetooth del dispositivo

#### Datos no se actualizan
- Verificar notificaciones habilitadas
- Comprobar intervalo de escaneo
- Verificar calidad de señal
- Reiniciar conexión del dispositivo

#### Alarmas no se activan
- Verificar configuración de umbrales
- Confirmar que el sensor está habilitado
- Verificar calidad de datos
- Comprobar configuraciones de notificaciones

### 🔧 **Herramientas de Diagnóstico**
```typescript
// Estado de conexiones
const connections = bleManager.getAllConnectedDevices();

// Métricas del sistema
const metrics = store.getState().iot.metrics;

// Historial de alarmas
const alarms = alertService.getAlarmHistory(sensorId);
```

## Roadmap y Extensibilidad

### 🚀 **Funcionalidades Futuras**
- Soporte para protocolos industriales adicionales (Modbus, Profibus)
- Machine Learning para análisis predictivo
- Dashboard web complementario
- Integración con sistemas SCADA
- Soporte para redes de sensores mesh

### 🔌 **Extensibilidad**
- Arquitectura modular para nuevos protocolos
- API REST para integración externa
- Plugins para tipos de sensores personalizados
- Configuración dinámica de interfaces

## Soporte y Mantenimiento

### 📞 **Contacto y Soporte**
Para soporte técnico o consultas sobre la implementación, contactar al equipo de desarrollo.

### 📚 **Documentación Adicional**
- Guía de integración con dispositivos específicos
- API Reference completa
- Ejemplos de código para casos de uso
- Mejores prácticas de implementación

---

**Versión**: 1.0.0  
**Última actualización**: Noviembre 2024  
**Compatibilidad**: React Native 0.72+, Android API 21+, iOS 12+
# Sistema de Realidad Aumentada para Identificación de Válvulas

## 📋 Descripción General

Sistema completo de realidad aumentada desarrollado en React Native para identificación automática de válvulas industriales usando ARCore/ARKit. El sistema combina detección visual, escaneo de códigos QR/barcodes, y overlay de información técnica en tiempo real.

## 🚀 Características Principales

### 1. Identificación Multi-Modal
- **Detección Visual AR**: Identifica válvulas por características visuales usando IA
- **Escaneo QR**: Lectura rápida de códigos QR de válvulas
- **Escaneo de Barcodes**: Soporte para códigos de barras tradicionales
- **Detección Híbrida**: Combina múltiples métodos para mayor precisión

### 2. Overlay de Información AR
- **Especificaciones Técnicas**: Muestra datos completos de la válvula
- **Estado en Tiempo Real**: Información de mantenimiento y estado
- **Posicionamiento Inteligente**: Overlay adaptado al entorno
- **Interacción Táctil**: Controles accesibles para tablets industriales

### 3. Base de Datos Integrada
- **Búsqueda Avanzada**: Consulta por especificaciones técnicas
- **Matching Inteligente**: Algoritmo de coincidencia por características
- **Historial de Detections**: Registro completo de uso AR
- **Estadísticas de Uso**: Análisis de patrones de identificación

### 4. Optimización Industrial
- **Tablets Industriales**: Optimizado para pantallas grandes
- **Smartphones**: Compatible con dispositivos móviles
- **Modo Offline**: Funcionamiento sin conexión
- **Sincronización**: Actualización automática con backend

## 🏗️ Arquitectura del Sistema

### Componentes Principales

```
📱 Sistema AR Valves
├── 📷 ARCameraView - Gestión de cámara y captura
├── 🎯 ValveOverlay - Overlay de información AR
├── 🧠 ValveDatabase - Servicio de búsqueda en BD
├── 🔄 ARIdentificationScreen - Pantalla principal
├── 📊 arSlice - Estado Redux para AR
└── 🗃️ Base de Datos - Almacenamiento de detecciones
```

### Flujo de Detección

```
1. Captura de Imagen → 2. Análisis Visual → 3. Búsqueda BD → 4. Overlay AR
      ↓                     ↓                   ↓              ↓
  ARCameraView        ValveDatabase        ValveOverlay   Interacción
```

## 🛠️ Instalación y Configuración

### 1. Dependencias Requeridas

```bash
# Instalar dependencias AR
npm install react-native-arcore@^1.4.4
npm install react-native-arkit@^1.3.2
npm install react-native-vision-camera@^3.6.17
npm install three@^0.159.0
npm install react-native-three-ar@^0.73.0
npm install react-native-zxing-js@^1.0.5
npm install react-native-permissions@^3.10.1

# Permisos adicionales
npm install @react-native-async-storage/async-storage
npm install @react-native-camera/react-native-camera
```

### 2. Configuración Android (ARCore)

**android/app/build.gradle**:
```gradle
dependencies {
    implementation "com.google.ar:core:1.32.0"
    implementation "com.google.ar.sceneform:core:1.15.0"
    implementation "com.google.ar.sceneform.ux:sceneform-ux:1.15.0"
}
```

**android/app/src/main/AndroidManifest.xml**:
```xml
<!-- ARCore permissions -->
<uses-permission android:name="android.permission.CAMERA" />
<uses-feature android:name="android.hardware.camera.ar" android:required="true" />

<!-- ARCore configuration -->
<meta-data android:name="com.google.ar.core" android:value="required" />
<meta-data android:name="com.google.ar.sceneform.ux" android:value="required" />
```

### 3. Configuración iOS (ARKit)

**ios/Podfile**:
```ruby
target 'ValveInventoryMobile' do
  pod 'react-native-arkit', :path => '../node_modules/react-native-arkit'
  pod 'VisionCamera', :path => '../node_modules/react-native-vision-camera'
end
```

### 4. Permisos de Cámara

```typescript
// Configurar permisos en tiempo de ejecución
import { PERMISSIONS, request } from 'react-native-permissions';

const requestCameraPermission = async () => {
  const result = await request(PERMISSIONS.ANDROID.CAMERA);
  return result === 'granted';
};
```

## 🎮 Guía de Uso

### Inicio de Sesión AR

1. **Acceder al Sistema**:
   - Abrir la aplicación móvil
   - Navegar a "Identificación AR" en el menú lateral

2. **Permisos de Cámara**:
   - Autorizar acceso a la cámara cuando se solicite
   - Permitir uso de realidad aumentada

### Modos de Identificación

#### 🔍 Cámara Visual
```typescript
// Activar detección automática
const cameraConfig = {
  resolution: 'high',
  fps: 30,
  autoDetect: true,
  enableTorch: true,
};
```

**Pasos**:
1. Seleccionar modo "Cámara"
2. Apuntar la cámara hacia la válvula
3. Mantener la válvula en el marco de escaneo
4. Esperar detección automática

#### 📱 Código QR
```typescript
// Escanear código QR
const handleQRScan = async (data: string) => {
  const valve = await valveDatabaseService.searchValveByQRCode(data);
  // Mostrar información de válvula
};
```

**Pasos**:
1. Seleccionar modo "QR"
2. Apuntar al código QR de la válvula
3. Escaneo automático o manual
4. Visualizar información inmediatamente

#### 📊 Código de Barras
```typescript
// Escanear código de barras
const handleBarcodeScan = async (data: string) => {
  const valve = await valveDatabaseService.searchValveByBarcode(data);
  // Mostrar información de válvula
};
```

**Pasos**:
1. Seleccionar modo "Código"
2. Apuntar al código de barras
3. Activar escaneo con botón
4. Obtener identificación instantánea

### Información AR Overlay

El overlay muestra información completa de la válvula:

```typescript
interface ValveOverlayProps {
  valve: Valve;
  isVisible: boolean;
  position?: { x: number; y: number };
  onShowDetails: () => void;
  onEdit: () => void;
  onMarkMaintenance: () => void;
}
```

**Datos Mostrados**:
- **Básico**: Nombre, tipo, código
- **Especificaciones**: Material, diámetro, presión
- **Estado**: Activo, mantenimiento, crítico
- **Mantenimiento**: Última fecha, próxima fecha
- **Ubicación**: Edificio, piso, sala
- **Acciones**: Ver detalles, editar, programar mantenimiento

### Navegación y Acciones

```typescript
// Acciones disponibles desde overlay
const handleShowDetails = () => {
  navigation.navigate('ValveDetails', { valve: detectedValve });
};

const handleEditValve = () => {
  navigation.navigate('EditValve', { valveId: detectedValve.id });
};

const handleMarkMaintenance = () => {
  navigation.navigate('Maintenance', { 
    screen: 'AddMaintenance',
    params: { valveId: detectedValve.id } 
  });
};
```

## 🧠 Algoritmos de Detección

### 1. Análisis Visual

```typescript
interface ValveVisualProperties {
  shape: string[]; // ['sphere', 'cylinder', 'disc']
  color: string;   // 'silver', 'black', 'bronze'
  approximateSize: number; // tamaño relativo en metros
  components: {
    hasFlanges: boolean;
    hasNameplate: boolean;
    numberOfBolts: number;
  };
}
```

**Proceso de Análisis**:
1. **Captura**: Frame de alta resolución
2. **Preprocesamiento**: Normalización y filtros
3. **Detección**: Identificación de formas características
4. **Clasificación**: Determinación del tipo de válvula
5. **Matching**: Búsqueda en base de datos

### 2. Algoritmo de Matching

```typescript
const calculateMatchScore = (valve: Valve, criteria: Partial<ValveSpecifications>): ValveMatch => {
  let totalScore = 0;
  
  // Coincidencia de tipo (25%)
  if (valve.type === criteria.type) totalScore += 0.25;
  
  // Coincidencia de material (20%)
  if (valve.specifications?.material === criteria.material) totalScore += 0.20;
  
  // Coincidencia de dimensiones (25%)
  if (valve.specifications?.diameter >= criteria.diameter?.min && 
      valve.specifications?.diameter <= criteria.diameter?.max) {
    totalScore += 0.25;
  }
  
  // Coincidencia de fabricante (15%)
  if (valve.manufacturer?.includes(criteria.manufacturer || '')) totalScore += 0.15;
  
  // Coincidencia de presión (15%)
  if (valve.specifications?.pressure_rating >= criteria.pressure_rating) totalScore += 0.15;
  
  return { valve, matchScore: totalScore, matchDetails: details };
};
```

### 3. Detección Multi-Modal

```typescript
const processMultiModalDetection = async (frame: Frame, qrData?: string, barcodeData?: string) => {
  let results = [];
  
  // 1. Detección visual
  const visualResult = await analyzeVisual(frame);
  if (visualResult.confidence > 0.7) {
    results.push({ method: 'visual', ...visualResult });
  }
  
  // 2. Detección QR
  if (qrData) {
    const qrResult = await searchByQRCode(qrData);
    results.push({ method: 'qr', ...qrResult });
  }
  
  // 3. Detección Barcode
  if (barcodeData) {
    const barcodeResult = await searchByBarcode(barcodeData);
    results.push({ method: 'barcode', ...barcodeResult });
  }
  
  // 4. Seleccionar mejor resultado
  return selectBestResult(results);
};
```

## 📊 Base de Datos y Almacenamiento

### Esquema de Tablas

```sql
-- Tabla principal de válvulas
CREATE TABLE valves (
  id UUID PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL,
  manufacturer VARCHAR(255),
  model VARCHAR(255),
  specifications JSONB,
  location JSONB,
  status VARCHAR(50) DEFAULT 'active',
  qr_code VARCHAR(255),
  barcode VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

-- Historial de detecciones AR
CREATE TABLE ar_detections (
  id UUID PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  valve_id UUID REFERENCES valves(id),
  detection_type VARCHAR(20), -- 'qr', 'barcode', 'visual', 'mixed'
  confidence_score DECIMAL(3,2),
  detection_data JSONB,
  visual_properties JSONB,
  position JSONB,
  created_at TIMESTAMP DEFAULT NOW()
);

-- Índices para optimización
CREATE INDEX idx_valves_code ON valves(code);
CREATE INDEX idx_valves_qr_code ON valves(qr_code);
CREATE INDEX idx_valves_barcode ON valves(barcode);
CREATE INDEX idx_ar_detections_user ON ar_detections(user_id);
CREATE INDEX idx_ar_detections_created ON ar_detections(created_at);
```

### Operaciones de Base de Datos

```typescript
// Búsqueda por especificaciones
const searchValveBySpecifications = async (criteria: Partial<ValveSpecifications>) => {
  let query = supabase
    .from('valves')
    .select('*');

  if (criteria.type) {
    query = query.ilike('type', `%${criteria.type}%`);
  }
  
  if (criteria.material) {
    query = query.ilike('specifications->>material', `%${criteria.material}%`);
  }

  const { data, error } = await query;
  return data || [];
};

// Registrar detección
const recordARDetection = async (userId: string, valveId: string, detectionData: any) => {
  const { error } = await supabase
    .from('ar_detections')
    .insert({
      user_id: userId,
      valve_id: valveId,
      detection_type: detectionData.type,
      confidence_score: detectionData.confidence,
      detection_data: detectionData,
      visual_properties: detectionData.visualProperties,
    });

  if (error) throw error;
};
```

## 🎛️ Configuración del Sistema

### Configuración Redux AR

```typescript
interface ARSystemConfig {
  enabled: boolean;
  cameraConfig: {
    resolution: 'low' | 'medium' | 'high';
    fps: number;
    enableTorch: boolean;
  };
  detectionConfig: {
    autoDetect: boolean;
    qrScanEnabled: boolean;
    barcodeScanEnabled: boolean;
    visualDetectionEnabled: boolean;
    confidenceThreshold: number; // 0.0 - 1.0
  };
  uiConfig: {
    showOverlay: boolean;
    autoHideOverlay: boolean;
    overlayTimeout: number;
    hapticFeedback: boolean;
  };
}
```

### Personalización de UI

```typescript
// Configurar overlay personalizado
const overlayConfig = {
  position: 'center', // 'top', 'bottom', 'center'
  style: 'detailed', // 'minimal', 'detailed', 'technical'
  showActions: true,
  showSpecifications: true,
  showMaintenanceInfo: true,
  colorScheme: 'light', // 'light', 'dark', 'industrial'
};
```

## 📱 Optimización para Dispositivos

### Tablets Industriales

```typescript
const tabletConfig = {
  screenSize: 'large', // 'small', 'medium', 'large'
  orientation: 'landscape', // 'portrait', 'landscape'
  touchPrecision: 'high',
  overlayScale: 1.2, // Escala 20% mayor
  fontSize: 'large',
  buttonSize: 'large',
};
```

### Smartphones

```typescript
const smartphoneConfig = {
  screenSize: 'medium',
  orientation: 'portrait',
  touchPrecision: 'normal',
  overlayScale: 1.0,
  fontSize: 'medium',
  buttonSize: 'medium',
};
```

## 🔧 Mantenimiento y Troubleshooting

### Problemas Comunes

#### 1. Cámara no funciona
```typescript
const diagnoseCamera = async () => {
  const hasPermission = await checkCameraPermission();
  const hasDevice = await checkCameraDevice();
  const isARSupported = await checkARSupport();
  
  return { hasPermission, hasDevice, isARSupported };
};
```

#### 2. Detección de baja precisión
```typescript
const improveDetection = (config: ARSystemConfig) => {
  // Aumentar resolución
  config.cameraConfig.resolution = 'high';
  
  // Reducir umbral de confianza
  config.detectionConfig.confidenceThreshold = 0.6;
  
  // Habilitar múltiples métodos
  config.detectionConfig.qrScanEnabled = true;
  config.detectionConfig.barcodeScanEnabled = true;
  config.detectionConfig.visualDetectionEnabled = true;
  
  return config;
};
```

#### 3. Overlay no aparece
```typescript
const troubleshootOverlay = () => {
  // Verificar estado AR
  const isActive = store.getState().ar.isActive;
  
  // Verificar válvula detectada
  const detectedValve = store.getState().ar.detectedValve;
  
  // Verificar configuración UI
  const uiConfig = store.getState().ar.currentConfig.uiConfig;
  
  return { isActive, detectedValve, uiConfig };
};
```

### Performance Optimization

```typescript
const optimizationSettings = {
  // Cámara
  cameraFPS: 15, // Reducir FPS para mejor rendimiento
  frameProcessingInterval: 100, // Procesar cada 100ms
  
  // Detección
  maxConcurrentDetections: 1,
  detectionTimeout: 5000, // 5 segundos
  
  // Memoria
  maxHistoryItems: 50,
  autoCleanupEnabled: true,
  
  // UI
  smoothAnimations: false, // Deshabilitar para mejor performance
  enableHardwareAcceleration: true,
};
```

## 📈 Analytics y Métricas

### Estadísticas de Uso

```typescript
interface ARUsageStats {
  totalDetections: number;
  successfulIdentifications: number;
  avgConfidence: number;
  detectionMethodBreakdown: {
    qr: number;
    barcode: number;
    visual: number;
    mixed: number;
  };
  mostCommonValveTypes: Array<{
    type: ValveType;
    count: number;
  }>;
  recentActivity: Array<{
    date: Date;
    detections: number;
  }>;
}
```

### Reportes de Performance

```typescript
const generateARReport = (stats: ARUsageStats) => {
  return {
    totalSessions: stats.recentActivity.length,
    avgDetectionsPerSession: stats.totalDetections / stats.recentActivity.length,
    successRate: stats.successfulIdentifications / stats.totalDetections,
    preferredMethod: getPreferredMethod(stats.detectionMethodBreakdown),
    topValveTypes: stats.mostCommonValveTypes.slice(0, 5),
  };
};
```

## 🔒 Seguridad y Privacidad

### Protección de Datos

```typescript
const privacyConfig = {
  // Encriptación
  encryptDetectionData: true,
  encryptVisualProperties: true,
  
  // Anonimización
  anonymizeUserData: true,
  removeLocationInfo: false,
  
  // Retención de datos
  retentionPeriodDays: 365,
  autoCleanupEnabled: true,
  
  // Permisos
  explicitCameraPermission: true,
  explicitLocationPermission: false,
};
```

## 🚀 Despliegue y Distribución

### Build para Producción

```bash
# Android
cd android
./gradlew assembleRelease

# iOS
cd ios
xcodebuild -workspace ValveInventoryMobile.xcworkspace -scheme ValveInventoryMobile -configuration Release -archivePath ValveInventoryMobile.xcarchive archive
```

### Configuración de Release

```gradle
// android/app/build.gradle
android {
    compileSdkVersion 33
    
    defaultConfig {
        minSdkVersion 24
        targetSdkVersion 33
        versionCode 1
        versionName "1.0.0"
    }
    
    buildTypes {
        release {
            minifyEnabled true
            shrinkResources true
            proguardFiles getDefaultProguardFile('proguard-android.txt'), 'proguard-rules.pro'
        }
    }
}
```

## 📞 Soporte y Documentación

### Recursos Adicionales

- **Manual de Usuario**: Guía completa de uso
- **API Reference**: Documentación técnica completa
- **Video Tutorials**: Demostraciones de funcionalidad
- **FAQ**: Preguntas frecuentes y soluciones

### Contacto

- **Email**: ar-support@valveinventory.com
- **Teléfono**: +1-800-AR-VALVE
- **GitHub**: https://github.com/valveinventory/ar-system

---

**Desarrollado con ❤️ para la industria de válvulas usando tecnologías de vanguardia en Realidad Aumentada**
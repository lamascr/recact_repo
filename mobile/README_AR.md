# Sistema de Realidad Aumentada para Identificación de Válvulas

![AR Valve System](https://img.shields.io/badge/React%20Native-AR-blue?style=for-the-badge&logo=react)
![ARCore & ARKit](https://img.shields.io/badge/AR-Core%20%7C%20Kit-green?style=for-the-badge&logo=google)
![Supabase](https://img.shields.io/badge/Database-Supabase-orange?style=for-the-badge&logo=supabase)
![TypeScript](https://img.shields.io/badge/TypeScript-100%25-blue?style=for-the-badge&logo=typescript)

## 🎯 Descripción

Sistema completo de realidad aumentada para **identificación automática de válvulas industriales** desarrollado con React Native, ARCore/ARKit, y Supabase. Optimizado para tablets industriales y smartphones, combina detección visual, códigos QR/barcodes, y overlay de información técnica en tiempo real.

## ✨ Características Principales

### 🔍 Identificación Multi-Modal
- **Detección Visual AR**: Identifica válvulas por características físicas usando IA
- **Escaneo QR**: Lectura rápida de códigos QR de válvulas
- **Escaneo de Barcodes**: Soporte para códigos de barras tradicionales  
- **Detección Híbrida**: Combina múltiples métodos para máxima precisión

### 📊 Overlay de Información AR
- **Especificaciones Técnicas**: Material, presión, temperatura, dimensiones
- **Estado en Tiempo Real**: Mantenimiento, alertas, operatividad
- **Posicionamiento Inteligente**: Overlay adaptado al entorno
- **Interacción Táctil**: Acciones directas desde el overlay AR

### 🗃️ Integración con Base de Datos
- **Búsqueda Avanzada**: Consulta por especificaciones técnicas
- **Matching Inteligente**: Algoritmo de coincidencia por características
- **Historial Completo**: Registro de todas las detecciones AR
- **Estadísticas de Uso**: Análisis de patrones y rendimiento

### 🏭 Optimización Industrial
- **Tablets Industriales**: Optimizado para pantallas grandes
- **Smartphones**: Compatible con dispositivos móviles
- **Modo Offline**: Funcionamiento sin conexión con sincronización
- **Multiplataforma**: Android (ARCore) y iOS (ARKit)

## 🚀 Instalación Rápida

### Prerrequisitos
```bash
# Node.js >= 18
node --version

# React Native CLI
npm install -g @react-native-community/cli

# Para Android
# Android Studio con SDK 24+
# Java 11+

# Para iOS (solo macOS)
# Xcode 12+
# CocoaPods
```

### Instalación Automática
```bash
# 1. Clonar el proyecto
git clone <repository-url>
cd ValveInventoryMobile

# 2. Ejecutar script de instalación automática
chmod +x setup_ar_system.sh
./setup_ar_system.sh install

# 3. Ejecutar en dispositivo
npm run android    # Android
npm run ios       # iOS
```

### Instalación Manual
```bash
# 1. Instalar dependencias AR
npm install react-native-arcore@^1.4.4
npm install react-native-arkit@^1.3.2  
npm install react-native-vision-camera@^3.6.17
npm install react-native-zxing-js@^1.0.5
npm install three@^0.159.0
npm install react-native-three-ar@^0.73.0

# 2. Configurar permisos
# Ver AR_SYSTEM_DOCUMENTATION.md para detalles completos

# 3. Configurar base de datos
# Ejecutar scripts SQL en AR_SYSTEM_DOCUMENTATION.md
```

## 🏗️ Arquitectura del Sistema

```
📱 Sistema AR Valves
├── 📷 ARCameraView           # Gestión de cámara y captura
├── 🎯 ValveOverlay           # Overlay de información AR  
├── 🧠 ValveDatabase          # Servicio de búsqueda en BD
├── 🔄 ARIdentificationScreen # Pantalla principal AR
├── 📊 arSlice                # Estado Redux para AR
├── 🔗 AppNavigator           # Navegación actualizada
└── 🗄️ Supabase               # Backend y sincronización
```

## 📖 Guía de Uso

### 1. Acceso al Sistema AR
```
App → Menú Lateral → Identificación AR
```

### 2. Modos de Identificación

#### 🔍 Cámara Visual
1. Seleccionar modo "Cámara"
2. Apuntar la cámara hacia la válvula
3. Mantener en el marco de escaneo
4. Detección automática con overlay

#### 📱 Código QR  
1. Seleccionar modo "QR"
2. Apuntar al código QR de la válvula
3. Escaneo automático instantáneo
4. Información inmediata

#### 📊 Código de Barras
1. Seleccionar modo "Código"  
2. Apuntar al código de barras
3. Activar escaneo manual
4. Identificación rápida

### 3. Información del Overlay AR
```typescript
// Datos mostrados en tiempo real
interface ValveInfo {
  // Básicos
  name: string;           // Nombre de la válvula
  type: ValveType;        // ball, gate, globe, etc.
  code: string;           // Código único
  
  // Especificaciones
  material: string;       // Material de construcción
  diameter: number;       // Diámetro en mm
  pressure: number;       // Presión en bar
  temperature: string;    // Rango de temperatura
  
  // Estado
  status: ValveStatus;    // active, maintenance, critical
  nextMaintenance: Date;  // Próximo mantenimiento
  
  // Ubicación
  building: string;       // Edificio
  floor: string;          // Piso
  room: string;           // Sala
  
  // Acciones
  onShowDetails(): void;  // Ver detalles completos
  onEdit(): void;         # Editar información
  onMarkMaintenance(): void; // Programar mantenimiento
}
```

## 🧠 Algoritmos de Detección

### 1. Análisis Visual
```typescript
interface ValveVisualProperties {
  shape: string[];              // ['sphere', 'cylinder']
  color: string;               // 'silver', 'black', 'bronze'
  approximateSize: number;      // Tamaño en metros
  components: {
    hasFlanges: boolean;       // Presencia de bridas
    hasNameplate: boolean;     // Placa de identificación
    numberOfBolts: number;     // Número de pernos
  };
}
```

### 2. Algoritmo de Matching
```typescript
const calculateMatchScore = (valve, criteria) => {
  let score = 0;
  
  // Tipo de válvula (25%)
  if (valve.type === criteria.type) score += 0.25;
  
  // Material (20%)  
  if (valve.material === criteria.material) score += 0.20;
  
  // Dimensiones (25%)
  if (valve.diameter >= criteria.min && valve.diameter <= criteria.max) {
    score += 0.25;
  }
  
  // Fabricante (15%)
  if (valve.manufacturer.includes(criteria.manufacturer)) score += 0.15;
  
  // Presión (15%)
  if (valve.pressure >= criteria.pressure) score += 0.15;
  
  return score; // 0.0 - 1.0
};
```

## 🗃️ Base de Datos

### Tabla Principal de Válvulas
```sql
CREATE TABLE valves (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL,
  manufacturer VARCHAR(255),
  model VARCHAR(255),
  specifications JSONB,    -- Material, presión, temperatura
  location JSONB,         -- Edificio, piso, sala
  status VARCHAR(50) DEFAULT 'active',
  qr_code VARCHAR(255),    -- Para escaneo QR
  barcode VARCHAR(255),    -- Para escaneo código barras
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### Historial de Detecciones AR
```sql
CREATE TABLE ar_detections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id),
  valve_id UUID REFERENCES valves(id),
  detection_type VARCHAR(20),     -- 'qr', 'barcode', 'visual'
  confidence_score DECIMAL(3,2),  -- 0.00 - 1.00
  detection_data JSONB,          -- Datos de detección
  visual_properties JSONB,       -- Propiedades visuales detectadas
  position JSONB,                -- Posición AR
  created_at TIMESTAMP DEFAULT NOW()
);
```

## 📊 Estado del Sistema

### Configuración AR Redux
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
    overlayTimeout: number; // segundos
    hapticFeedback: boolean;
  };
}
```

## 🛠️ Configuración Avanzada

### Personalización de Overlay
```typescript
// Configurar estilo del overlay
const overlayConfig = {
  position: 'center',              // 'top', 'bottom', 'center'
  style: 'detailed',              // 'minimal', 'detailed', 'technical'
  showActions: true,              // Mostrar botones de acción
  showSpecifications: true,       // Mostrar especificaciones técnicas
  showMaintenanceInfo: true,      // Mostrar información de mantenimiento
  colorScheme: 'industrial',      // 'light', 'dark', 'industrial'
};
```

### Optimización de Performance
```typescript
// Configuración para mejor rendimiento
const performanceConfig = {
  cameraFPS: 15,                  // Reducir FPS si es necesario
  frameProcessingInterval: 100,   // Procesar cada 100ms
  maxConcurrentDetections: 1,     // Limitar detecciones simultáneas
  detectionTimeout: 5000,         // Timeout de 5 segundos
  maxHistoryItems: 50,            // Mantener solo 50 historial
  enableHardwareAcceleration: true, // Aceleración por hardware
};
```

## 🔧 Troubleshooting

### Problemas Comunes

#### Cámara no funciona
```bash
# Verificar permisos
adb shell pm list packages | grep camera

# Reinstalar app
npm run clean
npm run android
```

#### Detección de baja precisión
```typescript
// Ajustar configuración
const config = {
  confidenceThreshold: 0.6,  // Reducir umbral
  autoDetect: true,          // Habilitar auto-detección
  resolution: 'high',        // Máxima resolución
};
```

#### Overlay no aparece
```typescript
// Verificar estado AR
const arState = store.getState().ar;
console.log('AR State:', {
  isActive: arState.isActive,
  detectedValve: arState.detectedValve,
  error: arState.error
});
```

## 📱 Compatibilidad de Dispositivos

### Android
- **Versión mínima**: Android 7.0 (API 24)
- **ARCore**: Requerido
- **RAM**: Mínimo 4GB recomendado
- **Cámara**: Dual camera preferred
- **Sensores**: Acelerómetro, giroscopio

### iOS
- **Versión mínima**: iOS 12.0
- **ARKit**: Requerido  
- **Dispositivos**: iPhone 6s+, iPad (6ta generación)+
- **RAM**: Mínimo 3GB recomendado
- **Cámara**: TrueDepth camera preferred

## 📈 Métricas y Analytics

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

## 🔐 Seguridad y Privacidad

### Protección de Datos
- **Encriptación**: Datos AR encriptados en tránsito y reposo
- **Anonimización**: Datos de usuario anonimizados para analytics
- **Retención**: Configurable, por defecto 365 días
- **Permisos**: Solicitud explícita de permisos de cámara

## 🚀 Despliegue

### Build de Producción
```bash
# Android
npm run build:android

# iOS  
npm run build:ios
```

### Distribución
- **Android**: Google Play Store
- **iOS**: Apple App Store
- **Enterprise**: Distribución interna (Enterprise programs)

## 📞 Soporte

### Recursos
- **Documentación**: `AR_SYSTEM_DOCUMENTATION.md`
- **Ejemplos**: Carpeta `src/screens/ar/`
- **Tests**: `__tests__/ar/`
- **Issues**: GitHub Issues

### Contacto
- **Email**: ar-support@valveinventory.com
- **Teléfono**: +1-800-AR-VALVE
- **GitHub**: https://github.com/valveinventory/ar-system

## 📄 Licencia

Este proyecto está bajo la Licencia MIT. Ver archivo `LICENSE` para detalles.

## 🤝 Contribución

1. Fork del proyecto
2. Crear feature branch (`git checkout -b feature/nueva-funcionalidad`)
3. Commit cambios (`git commit -am 'Agregar nueva funcionalidad AR'`)
4. Push al branch (`git push origin feature/nueva-funcionalidad`)
5. Abrir Pull Request

---

**Desarrollado con ❤️ para la industria de válvulas usando tecnologías de vanguardia en Realidad Aumentada**

![Made with React Native](https://img.shields.io/badge/Built%20with-React%20Native-blue?style=for-the-badge&logo=react)
![AR Powered](https://img.shields.io/badge/Powered%20by-ARCore%20%7C%20ARKit-green?style=for-the-badge&logo=google)
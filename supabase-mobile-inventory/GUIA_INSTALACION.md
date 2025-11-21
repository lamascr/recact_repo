# 🚀 Guía de Instalación y Configuración - Supabase Mobile Integration

## 📋 Requisitos Previos

### Software Necesario
```bash
# Node.js (v18 o superior)
node --version  # v18.19.0+

# pnpm (gestor de paquetes)
npm install -g pnpm

# Expo CLI (para desarrollo móvil)
npm install -g @expo/cli

# Supabase CLI
npm install -g supabase
```

### Configuración de Supabase
1. Crear proyecto en [supabase.com](https://supabase.com)
2. Obtener URL del proyecto y API keys
3. Configurar variables de entorno

## ⚙️ Configuración del Proyecto

### 1. Variables de Entorno
Crear archivo `.env` en la raíz del proyecto:
```env
# Supabase Configuration
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anonima
EXPO_PUBLIC_SUPABASE_SERVICE_ROLE_KEY=tu-service-role-key

# Mobile Configuration
EXPO_PUBLIC_APP_VERSION=1.0.0
EXPO_PUBLIC_ENVIRONMENT=development

# Debug (solo desarrollo)
EXPO_PUBLIC_DEBUG_MODE=true
```

### 2. Configuración de AsyncStorage
El proyecto ya incluye la configuración necesaria para AsyncStorage en `src/lib/supabase.ts`.

### 3. Permisos Móviles
Configurar permisos en `app.json` o `app.config.js`:
```json
{
  "expo": {
    "plugins": [
      [
        "expo-barcode-scanner",
        {
          "cameraPermission": "Permitir acceso a la cámara para escanear códigos de barras"
        }
      ]
    ],
    "android": {
      "permissions": [
        "CAMERA",
        "WRITE_EXTERNAL_STORAGE",
        "READ_EXTERNAL_STORAGE",
        "INTERNET",
        "ACCESS_NETWORK_STATE"
      ]
    },
    "ios": {
      "infoPlist": {
        "NSCameraUsageDescription": "Esta aplicación necesita acceso a la cámara para escanear códigos de productos"
      }
    }
  }
}
```

## 📦 Instalación de Dependencias

### Instalar Dependencias Principales
```bash
cd supabase-mobile-inventory
pnpm install
```

### Dependencias Específicas para Móvil
```bash
# Expo dependencies
pnpm install expo-camera expo-barcode-scanner expo-notifications
pnpm install expo-secure-store expo-sqlite

# React Navigation
pnpm install @react-navigation/native @react-navigation/stack
pnpm install react-native-screens react-native-safe-area-context

# Testing
pnpm install --save-dev jest @testing-library/react-native
```

## 🔧 Configuración de Base de Datos

### 1. Aplicar Migraciones
```bash
# Navegar al directorio de Supabase
cd ../supabase

# Aplicar migraciones existentes
supabase db push

# Verificar que las tablas se crearon correctamente
supabase db reset
```

### 2. Configurar RLS (Row Level Security)
Ejecutar en el editor SQL de Supabase:
```sql
-- Habilitar RLS en todas las tablas
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_stock ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Políticas de acceso para usuarios autenticados
CREATE POLICY "Usuarios pueden ver productos" ON products
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Usuarios pueden crear productos" ON products
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Usuarios pueden actualizar productos" ON products
    FOR UPDATE USING (auth.role() = 'authenticated');
```

### 3. Desplegar Edge Functions
```bash
# Desplegar función de sincronización móvil
supabase functions deploy mobile-sync

# Desplegar otras funciones importantes
supabase functions deploy predictive-alert-analysis
supabase functions deploy intelligent-search
supabase functions deploy stock-alert-processor
```

## 🏃‍♂️ Ejecutar la Aplicación

### Desarrollo Web (para testing)
```bash
# Ejecutar en modo desarrollo
pnpm dev

# La aplicación estará disponible en http://localhost:5173
```

### Desarrollo Móvil
```bash
# Iniciar servidor de desarrollo móvil
expo start

# Escanear QR code con la app Expo Go (Android) o Camera (iOS)

# Para ejecutar en simulador
expo start --ios    # iOS Simulator
expo start --android # Android Emulator
```

## 🔍 Verificación de la Instalación

### 1. Verificar Conexión a Supabase
```typescript
// En cualquier componente, verificar conexión
import { MobileAPIService } from './src/services/api';

const checkConnection = async () => {
  const result = await MobileAPIService.checkConnection();
  console.log('Conexión:', result);
};

// Resultado esperado: { connected: true, error: null }
```

### 2. Verificar Autenticación
```typescript
// Probar registro/login
import { useAuth } from './src/hooks/useAuth';

const { signUp, signIn } = useAuth();

// Registro de prueba
await signUp('test@empresa.com', 'password123');
```

### 3. Verificar Sincronización Offline
```typescript
import { useOfflineSync } from './src/hooks/useOfflineSync';

const { isOnline, pendingChanges } = useOfflineSync();

console.log('Estado online:', isOnline);
console.log('Cambios pendientes:', pendingChanges);
```

## 📱 Configuración de Dispositivos

### iOS Simulator
1. Abrir Xcode
2. Crear nuevo proyecto iOS
3. Configurar simulador
4. Ejecutar: `expo start --ios`

### Android Emulator
1. Instalar Android Studio
2. Crear AVD (Android Virtual Device)
3. Iniciar emulador
4. Ejecutar: `expo start --android`

### Dispositivo Físico
1. Instalar Expo Go desde App Store/Google Play
2. Conectar dispositivo a la misma red WiFi
3. Escanear QR code desde la terminal

## 🧪 Testing y Validación

### Tests Automatizados
```bash
# Ejecutar tests
pnpm test

# Tests con coverage
pnpm test:coverage

# Tests en modo watch
pnpm test:watch
```

### Tests Manuales
1. **Autenticación**: Probar login/logout/registro
2. **Offline Mode**: Desactivar WiFi y probar funcionalidad
3. **Real-time**: Abrir dos dispositivos y probar actualizaciones
4. **Sincronización**: Restaurar conexión y verificar sync

## 🏗️ Build y Deployment

### Build para Producción
```bash
# Build web
pnpm build

# Build iOS
expo build:ios

# Build Android
expo build:android

# EAS Build (recomendado)
eas build --platform ios
eas build --platform android
```

### Subir a App Stores
```bash
# Subir a TestFlight (iOS)
eas submit --platform ios

# Subir a Google Play (Android)
eas submit --platform android
```

## 🔧 Configuración Avanzada

### Variables de Entorno por Entorno
```bash
# Desarrollo
EXPO_PUBLIC_ENVIRONMENT=development
EXPO_PUBLIC_DEBUG_MODE=true

# Staging
EXPO_PUBLIC_ENVIRONMENT=staging
EXPO_PUBLIC_DEBUG_MODE=false

# Producción
EXPO_PUBLIC_ENVIRONMENT=production
EXPO_PUBLIC_DEBUG_MODE=false
```

### Configuración de Analytics
```typescript
// En App.tsx, configurar analytics según el entorno
const analyticsConfig = {
  development: { enabled: false },
  staging: { enabled: true },
  production: { enabled: true }
};
```

### Configuración de Push Notifications
```typescript
// Configurar FCM/APNs para notificaciones push
const notificationConfig = {
  android: {
    icon: './assets/notification-icon.png',
    color: '#007AFF'
  },
  ios: {
    sound: 'default'
  }
};
```

## 🐛 Troubleshooting

### Problemas Comunes

#### Error de Conexión
```bash
# Verificar variables de entorno
echo $EXPO_PUBLIC_SUPABASE_URL
echo $EXPO_PUBLIC_SUPABASE_ANON_KEY

# Verificar conectividad
curl -I https://tu-proyecto.supabase.co
```

#### Problemas de AsyncStorage
```bash
# Limpiar almacenamiento
# En iOS Simulator: Device > Erase All Content and Settings
# En Android Emulator: Settings > Apps > Expo Go > Clear Storage
```

#### Errores de Build
```bash
# Limpiar cache
expo install --fix

# Reinstalar dependencias
rm -rf node_modules
pnpm install

# Resetear metro bundler
npx react-native start --reset-cache
```

### Logs de Debug
```typescript
// Habilitar logs detallados
if (__DEV__) {
  console.log('Debug mode enabled');
  // Log de Supabase requests
  supabase.supabaseUrl = 'https://tu-proyecto.supabase.co';
}
```

## 📊 Monitoreo y Performance

### Métricas Clave
- Tiempo de inicialización de la app
- Latencia de sincronización
- Uso de memoria en modo offline
- Tasa de éxito de autenticación

### Herramientas de Monitoreo
- Expo DevTools
- React Native Debugger
- Flipper para debugging avanzado
- Sentry para error tracking

## 🎯 Próximos Pasos

1. **Personalización**: Adaptar UI a la marca empresarial
2. **Integración**: Conectar con sistemas existentes (ERP, WMS)
3. **Analytics**: Implementar tracking de uso
4. **Notificaciones**: Configurar push notifications empresariales
5. **Testing**: Implementar tests E2E
6. **Deployment**: Configurar CI/CD pipeline

## 📞 Soporte

Para soporte técnico adicional:
- Revisar `README_MOBILE_SUPABASE.md`
- Consultar `IMPLEMENTACION_COMPLETADA.md`
- Verificar logs de errores en consola
- Consultar documentación de Supabase

---

**✅ Sistema listo para uso empresarial en producción**
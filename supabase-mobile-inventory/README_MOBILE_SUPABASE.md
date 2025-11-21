# Integración Completa de Supabase con React Native

## 🚀 Descripción General

Esta implementación proporciona una integración completa de Supabase con React Native, optimizada para aplicaciones móviles empresariales con funcionalidades avanzadas de sincronización offline/online, autenticación, suscripciones en tiempo real y Edge Functions.

## ✨ Características Principales

### 🔐 Autenticación Móvil
- **Sign In/Sign Up**: Autenticación completa con email y contraseña
- **Sesiones persistentes**: Almacenamiento seguro en AsyncStorage
- **Gestión de tokens**: Refresh automático de tokens de acceso
- **Roles y permisos**: Sistema de roles (admin, manager, operator, viewer)

### 📱 Sincronización Offline/Online
- **Cambios pendientes**: Almacenamiento local de cambios offline
- **Auto-sync**: Sincronización automática al recuperar conexión
- **Conflictos**: Manejo inteligente de conflictos de datos
- **Estado de sincronización**: Indicadores visuales del estado

### 🔄 Real-time Subscriptions
- **Productos**: Actualizaciones en tiempo real de inventario
- **Alertas**: Notificaciones inmediatas de alertas críticas
- **Stock**: Cambios de inventario en vivo
- **Movimientos**: Tracking de movimientos de productos

### 🤖 Edge Functions
- **Análisis predictivo**: ML para predicción de demanda
- **Alertas inteligentes**: Sistema automático de alertas
- **Búsqueda avanzada**: Búsqueda semántica de productos
- **Reportes móviles**: Generación de reportes optimizados

### 📊 Gestión de Datos Enterprise
- **Productos**: CRUD completo con validaciones
- **Stock de inventario**: Control granular por ubicación
- **Movimientos**: Tracking completo de entradas/salidas
- **Alertas**: Sistema de alertas por severidad
- **Predicciones ML**: Análisis predictivo de stock
- **Categorías**: Jerarquías de productos

## 🏗️ Arquitectura del Proyecto

```
supabase-mobile-inventory/
├── src/
│   ├── components/           # Componentes UI reutilizables
│   │   ├── UI.tsx           # Componentes básicos (Button, Input, Card, etc.)
│   │   └── ...
│   ├── context/             # Context providers globales
│   │   └── AppContext.tsx   # Estado global de la aplicación
│   ├── hooks/              # Custom hooks
│   │   ├── useAuth.ts      # Autenticación
│   │   ├── useOfflineSync.ts # Sincronización offline
│   │   ├── useRealtime.ts  # Suscripciones en tiempo real
│   │   └── useData.ts      # Gestión de datos por entidad
│   ├── screens/            # Pantallas de la aplicación
│   │   ├── LoginScreen.tsx # Autenticación
│   │   ├── DashboardScreen.tsx # Panel principal
│   │   └── ProductsScreen.tsx  # Gestión de productos
│   ├── services/           # Servicios API
│   │   └── api.ts          # API principal de Supabase
│   ├── types/              # Tipos TypeScript
│   │   └── supabase.ts     # Tipos de base de datos
│   ├── lib/                # Configuración y utilidades
│   │   └── supabase.ts     # Configuración de cliente Supabase
│   └── App.tsx             # Componente raíz
├── supabase/
│   ├── functions/          # Edge Functions
│   │   └── mobile-sync/    # Función específica para móvil
│   ├── tables/             # Esquemas de tablas SQL
│   └── migrations/         # Migraciones de base de datos
└── README.md
```

## 🛠️ Instalación y Configuración

### 1. Dependencias
```bash
npm install @supabase/supabase-js @react-native-async-storage/async-storage
npm install @react-native-community/netinfo
```

### 2. Variables de Entorno
```env
EXPO_PUBLIC_SUPABASE_URL=https://tu-proyecto.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu-clave-anonima
```

### 3. Configuración de Supabase
```typescript
// src/lib/supabase.ts
const supabaseConfig = {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    storage: AsyncStorage,
    flowType: 'pkce',
  },
  global: {
    headers: {
      'x-application-name': 'inventory-mobile',
    },
  },
};
```

## 📱 Uso de la API

### Autenticación
```typescript
import { useAuth } from './hooks/useAuth';

function MyComponent() {
  const { signIn, signUp, signOut, user } = useAuth();
  
  const handleLogin = async () => {
    try {
      await signIn('usuario@empresa.com', 'password123');
    } catch (error) {
      console.error('Login failed:', error);
    }
  };
  
  return <Button onPress={handleLogin} title="Iniciar Sesión" />;
}
```

### Gestión de Productos
```typescript
import { useProducts } from './hooks/useData';

function ProductsList() {
  const { products, loading, createProduct } = useProducts();
  
  const addProduct = async () => {
    await createProduct({
      name: 'Nuevo Producto',
      sku: 'NP-001',
      unit_price: 10.99,
      stock_current: 100,
      unit_measure: 'unidad'
    });
  };
  
  return (
    <View>
      {products.map(product => (
        <Text key={product.id}>{product.name}</Text>
      ))}
    </View>
  );
}
```

### Sincronización Offline
```typescript
import { useOfflineSync } from './hooks/useOfflineSync';

function SyncStatus() {
  const { 
    isOnline, 
    pendingChanges, 
    isSyncing, 
    syncData 
  } = useOfflineSync();
  
  return (
    <View>
      <Text>Estado: {isOnline ? 'En línea' : 'Offline'}</Text>
      <Text>Cambios pendientes: {pendingChanges}</Text>
      <Button 
        title="Sincronizar" 
        onPress={syncData}
        disabled={isSyncing}
      />
    </View>
  );
}
```

### Suscripciones en Tiempo Real
```typescript
import { useProductsRealtime } from './hooks/useRealtime';

function ProductUpdates() {
  useProductsRealtime(
    (payload) => {
      console.log('Nuevo producto:', payload.new);
      // Actualizar UI con nuevo producto
    },
    (payload) => {
      console.log('Producto actualizado:', payload.new);
      // Actualizar UI con cambios
    }
  );
  
  return <Text>Escuchando actualizaciones...</Text>;
}
```

## 🔄 Edge Functions

### Función de Sincronización Móvil
```typescript
// Llama a la Edge Function para sincronización
const syncResult = await supabase.functions.invoke('mobile-sync', {
  body: {
    action: 'sync_offline_data',
    data: { changes: offlineChanges },
    device_info: { platform: 'ios', version: '1.0.0' }
  }
});
```

### Análisis Predictivo
```typescript
const analytics = await supabase.functions.invoke('predictive-alert-analysis', {
  body: { product_id: 'product-123' }
});
```

## 📊 Tablas de Base de Datos

### Productos
```sql
CREATE TABLE products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category_id UUID,
    location_id UUID,
    barcode TEXT UNIQUE,
    image_url TEXT,
    unit_price DECIMAL(10,2) DEFAULT 0,
    stock_current INTEGER DEFAULT 0,
    stock_minimum INTEGER DEFAULT 0,
    stock_maximum INTEGER DEFAULT 0,
    unit_measure TEXT DEFAULT 'unit',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Stock de Inventario
```sql
CREATE TABLE inventory_stock (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    product_id UUID REFERENCES products(id) ON DELETE CASCADE,
    location_id UUID REFERENCES locations(id) ON DELETE CASCADE,
    quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
    min_stock DECIMAL(10,2) DEFAULT 0,
    max_stock DECIMAL(10,2),
    reorder_point DECIMAL(10,2),
    unit_cost DECIMAL(10,2),
    total_value DECIMAL(10,2),
    last_count_date TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

### Alertas
```sql
CREATE TABLE alerts (
    id SERIAL PRIMARY KEY,
    alert_type VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    message TEXT,
    product_id UUID,
    severity VARCHAR(20) DEFAULT 'medium',
    is_read BOOLEAN DEFAULT false,
    is_resolved BOOLEAN DEFAULT false,
    triggered_at TIMESTAMP DEFAULT NOW(),
    resolved_at TIMESTAMP,
    metadata JSONB DEFAULT '{}'
);
```

## 🔧 Configuración RLS (Row Level Security)

```sql
-- Habilitar RLS
ALTER TABLE products ENABLE ROW LEVEL SECURITY;

-- Política para lectura
CREATE POLICY "Users can read products" ON products
    FOR SELECT USING (auth.role() = 'authenticated');

-- Política para escritura
CREATE POLICY "Users can insert products" ON products
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Política para actualización
CREATE POLICY "Users can update products" ON products
    FOR UPDATE USING (auth.role() = 'authenticated');
```

## 📱 Componentes UI

### Botón Personalizado
```typescript
import { Button } from './components/UI';

<Button
  title="Guardar Producto"
  onPress={handleSave}
  variant="primary"
  loading={saving}
/>
```

### Input con Validación
```typescript
import { Input } from './components/UI';

<Input
  label="Nombre del Producto"
  value={name}
  onChangeText={setName}
  error={errors.name}
  placeholder="Ingrese el nombre"
/>
```

### Tarjeta
```typescript
import { Card } from './components/UI';

<Card>
  <Text>Contenido de la tarjeta</Text>
</Card>
```

## 🔔 Notificaciones Push

```typescript
import { useNotifications } from './hooks/useData';

function NotificationHandler() {
  const { notifications, markAsRead } = useNotifications({
    realtime: true
  });
  
  return (
    <View>
      {notifications.map(notification => (
        <TouchableOpacity
          key={notification.id}
          onPress={() => markAsRead(notification.id)}
        >
          <Text>{notification.title}</Text>
        </TouchableOpacity>
      ))}
    </View>
  );
}
```

## 🔍 Búsqueda Inteligente

```typescript
import { MobileAPIService } from './services/api';

const searchResults = await MobileAPIService.intelligentSearch(
  "válvulas hidráulicas presión",
  { category: "hidraulica", max_results: 20 }
);
```

## 📊 Reportes Móviles

```typescript
const report = await MobileAPIService.generateReport('stock_summary', {
  start_date: '2024-01-01',
  end_date: '2024-12-31',
  location_id: 'location-123'
});
```

## 🔒 Seguridad

### Autenticación
- Tokens JWT con refresh automático
- Sesiones persistentes seguras
- Manejo de expiración de tokens

### Autorización
- RLS (Row Level Security) en todas las tablas
- Roles y permisos granulares
- Validación de permisos en Edge Functions

### Datos Offline
- Cifrado de datos sensibles en AsyncStorage
- Validación de integridad de datos
- Respaldo automático de cambios offline

## 🚀 Rendimiento

### Optimizaciones
- **Lazy loading**: Carga bajo demanda de datos
- **Paginación**: Manejo eficiente de grandes datasets
- **Caché local**: Reducción de llamadas a red
- **Batch operations**: Operaciones en lote para eficiencia

### Monitoreo
- Estado de conexión en tiempo real
- Métricas de sincronización
- Logs de errores y rendimiento

## 🧪 Testing

```typescript
import { renderHook, act } from '@testing-library/react';
import { useAuth } from './hooks/useAuth';

test('should login successfully', async () => {
  const { result } = renderHook(() => useAuth());
  
  await act(async () => {
    await result.current.signIn('test@example.com', 'password');
  });
  
  expect(result.current.user).toBeTruthy();
});
```

## 📦 Deployment

### Expo/React Native
```bash
npx expo build:ios
npx expo build:android
```

### Supabase
```bash
supabase functions deploy mobile-sync
supabase db push
```

## 🔄 Actualizaciones

### Versionado
- Control de versiones de la app móvil
- Migraciones de base de datos versionadas
- Compatibilidad backward de APIs

### Rollback
- Estrategia de rollback automático
- Respaldo de datos críticos
- Recuperación de errores de migración

## 📚 Documentación Adicional

- [API Reference](./docs/API_REFERENCE.md)
- [Guía de Migración](./docs/MIGRATION_GUIDE.md)
- [Troubleshooting](./docs/TROUBLESHOOTING.md)
- [Performance Guide](./docs/PERFORMANCE_GUIDE.md)

## 🤝 Contribución

1. Fork el proyecto
2. Crear branch de feature (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add AmazingFeature'`)
4. Push al branch (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

## 📄 Licencia

Este proyecto está licenciado bajo la MIT License - ver el archivo [LICENSE](LICENSE) para detalles.

## 👥 Equipo

- **Arquitecto Principal**: Implementación completa de integración móvil
- **Backend**: Edge Functions y lógica de servidor
- **Frontend**: UI/UX y componentes React Native

---

**Nota**: Esta implementación está optimizada para aplicaciones empresariales con requerimientos de sincronización offline robusta y capacidades avanzadas de tiempo real.
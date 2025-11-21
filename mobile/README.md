# ValveInventoryMobile 📱

Aplicación móvil React Native para gestión empresarial de inventario de válvulas industriales. Sistema completo de monitoreo, mantenimiento y control de válvulas con integración a Supabase.

## 🚀 Características Principales

- **Gestión de Válvulas**: Registro, edición y seguimiento completo de válvulas industriales
- **Inventario Inteligente**: Control de stock con alertas automáticas
- **Mantenimiento Preventivo**: Programación y seguimiento de mantenimientos
- **Escaneo de Códigos**: Soporte para códigos QR y de barras
- **Múltiples Ubicaciones**: Gestión por instalaciones, edificios y pisos
- **Reportes Avanzados**: Análisis y reportes de estado y costos
- **Modo Offline**: Funcionamiento sin conexión con sincronización automática
- **Autenticación Segura**: Login con Supabase Auth
- **Navegación Intuitiva**: Bottom tabs + drawer navigation
- **Tema Empresarial**: Diseño profesional con tema personalizado

## 🏗️ Arquitectura Empresarial

```
src/
├── components/          # Componentes reutilizables
├── screens/            # Pantallas de la aplicación
│   ├── auth/           # Autenticación
│   ├── main/           # Pantallas principales
│   ├── valves/         # Gestión de válvulas
│   ├── inventory/      # Inventario
│   ├── maintenance/    # Mantenimiento
│   ├── reports/        # Reportes
│   ├── profile/        # Perfil de usuario
│   ├── settings/       # Configuración
│   └── scan/           # Escaneo de códigos
├── navigation/         # Configuración de navegación
├── services/           # Servicios y APIs
├── store/              # Estado global (Redux)
│   ├── slices/         # Redux slices
│   ├── selectors/      # Selectores
│   └── types/          # Tipos de estado
├── utils/              # Utilidades
├── types/              # Tipos TypeScript
├── hooks/              # Hooks personalizados
├── assets/             # Recursos estáticos
│   ├── images/         # Imágenes
│   ├── fonts/          # Fuentes
│   └── icons/          # Iconos
├── constants/          # Constantes de la aplicación
├── theme/              # Sistema de temas
│   ├── colors/         # Paleta de colores
│   ├── typography/     # Tipografía
│   └── spacing/        # Espaciado
└── config/             # Configuración
```

## 🛠️ Tecnologías

- **React Native 0.72.7**
- **TypeScript**
- **Redux Toolkit** - Gestión de estado
- **React Navigation** - Navegación
- **Supabase** - Backend as a Service
- **React Native Paper** - Componentes Material Design
- **React Native Elements** - UI Components
- **React Native Reanimated** - Animaciones
- **React Native Vector Icons** - Iconografía
- **ESLint + Prettier** - Linting y formateo

## 📋 Prerrequisitos

- Node.js >= 18
- npm >= 8
- React Native CLI
- Android Studio (para desarrollo Android)
- Xcode (para desarrollo iOS)
- Supabase account

## 🚀 Instalación y Configuración

### 1. Clonar el repositorio

```bash
git clone <repository-url>
cd ValveInventoryMobile
```

### 2. Instalar dependencias

```bash
npm install
# o
yarn install
```

### 3. Configurar variables de entorno

```bash
cp .env.example .env
```

Edita el archivo `.env` con tus credenciales de Supabase:

```env
EXPO_PUBLIC_SUPABASE_URL=tu_supabase_url
EXPO_PUBLIC_SUPABASE_ANON_KEY=tu_clave_publica
SUPABASE_SERVICE_ROLE_KEY=tu_clave_servicio
```

### 4. Configurar Supabase

#### Tablas requeridas:

1. **valves**
```sql
CREATE TABLE valves (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  code VARCHAR(50) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  type VARCHAR(50) NOT NULL,
  manufacturer VARCHAR(255),
  model VARCHAR(255),
  specifications JSONB,
  location JSONB,
  status VARCHAR(50) DEFAULT 'active',
  installation_date DATE,
  last_maintenance_date DATE,
  next_maintenance_date DATE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

2. **inventory_items**
```sql
CREATE TABLE inventory_items (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  valve_id UUID REFERENCES valves(id),
  quantity INTEGER DEFAULT 0,
  unit VARCHAR(50),
  condition VARCHAR(50),
  location VARCHAR(255),
  last_inspection_date DATE,
  expiration_date DATE,
  barcode VARCHAR(255),
  qr_code VARCHAR(255),
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

3. **maintenance_records**
```sql
CREATE TABLE maintenance_records (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  valve_id UUID REFERENCES valves(id),
  type VARCHAR(50) NOT NULL,
  status VARCHAR(50) DEFAULT 'scheduled',
  description TEXT,
  performed_by VARCHAR(255),
  scheduled_date DATE,
  completed_date DATE,
  cost DECIMAL(10,2),
  notes TEXT,
  attachments TEXT[],
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);
```

### 5. Ejecutar la aplicación

#### Android:
```bash
npm run android
# o
npx react-native run-android
```

#### iOS:
```bash
npm run ios
# o
npx react-native run-ios
```

## 📱 Scripts Disponibles

- `npm start` - Inicia Metro bundler
- `npm run android` - Ejecuta en Android
- `npm run ios` - Ejecuta en iOS
- `npm test` - Ejecuta tests
- `npm run lint` - Ejecuta ESLint
- `npm run lint:fix` - Corrige errores de ESLint
- `npm run format` - Formatea código con Prettier
- `npm run type-check` - Verifica tipos TypeScript
- `npm run build:android` - Build de Android
- `npm run build:ios` - Build de iOS
- `npm run clean` - Limpia caché de React Native

## 🎨 Sistema de Diseño

### Colores Principales

```typescript
export const Colors = {
  primary: '#2563eb',      // Azul principal
  secondary: '#64748b',    // Gris secundario
  accent: '#f59e0b',       // Amarillo de acento
  success: '#10b981',      // Verde éxito
  warning: '#f59e0b',      // Naranja advertencia
  error: '#ef4444',        // Rojo error
};
```

### Tipografía

- **Display**: Títulos principales
- **Heading**: Encabezados de sección
- **Body**: Texto general
- **Label**: Etiquetas y texto pequeño

### Componentes Base

- `Button` - Botones con variantes
- `Input` - Campos de entrada
- `Card` - Tarjetas de contenido
- `List` - Listas de elementos
- `Modal` - Ventanas modales

## 🔄 Gestión de Estado

### Redux Slices

- **authSlice**: Autenticación de usuarios
- **valvesSlice**: Estado de válvulas
- **inventorySlice**: Estado del inventario
- **maintenanceSlice**: Registro de mantenimientos
- **notificationsSlice**: Notificaciones
- **settingsSlice**: Configuración de usuario

### Ejemplo de uso:

```typescript
import { useAppDispatch, useAppSelector } from '../hooks/redux';
import { fetchValves } from '../store/slices/valvesSlice';

const ValvesScreen = () => {
  const dispatch = useAppDispatch();
  const valves = useAppSelector(selectAllValves);
  const loading = useAppSelector(selectValvesLoading);

  useEffect(() => {
    dispatch(fetchValves());
  }, [dispatch]);

  return (
    // Render components
  );
};
```

## 🔐 Autenticación

El sistema utiliza Supabase Auth para autenticación:

```typescript
// Login
await dispatch(login({ email, password }));

// Logout
await dispatch(logout());

// Actualizar perfil
await dispatch(updateProfile({ firstName, lastName }));
```

## 📊 Características Avanzadas

### Modo Offline

La aplicación funciona sin conexión:

- Almacenamiento local con AsyncStorage
- Sincronización automática al recuperar conexión
- Cola de operaciones pendientes

### Escaneo de Códigos

Soporte para:
- Códigos QR
- Códigos de barras (Code128, EAN13, etc.)
- Cámara con permisos

### Notificaciones Push

- Recordatorios de mantenimiento
- Alertas de inventario bajo
- Notificaciones de sistema

### Reportes

- Inventario por ubicación
- Programación de mantenimientos
- Análisis de costos
- Reportes de cumplimiento

## 🧪 Testing

```bash
# Ejecutar tests
npm test

# Tests con cobertura
npm run test:coverage

# Tests específicos
npm test -- --testNamePattern="Valves"
```

## 🚢 Despliegue

### Android (Google Play)

```bash
npm run build:android
```

### iOS (App Store)

```bash
npm run build:ios
```

## 🔧 Configuración de Desarrollo

### ESLint Configuration

```javascript
// .eslintrc.js
module.exports = {
  extends: [
    '@react-native',
    'eslint:recommended',
    '@typescript-eslint/recommended',
    'plugin:react/recommended',
  ],
  rules: {
    // Custom rules
  }
};
```

### Prettier Configuration

```javascript
// .prettierrc.js
module.exports = {
  printWidth: 100,
  tabWidth: 2,
  semi: true,
  singleQuote: true,
  trailingComma: 'es5',
};
```

## 📈 Monitoreo y Analytics

- **Crash Reporting**: Configurado para producción
- **Analytics**: Eventos de usuario y usage
- **Performance**: Monitoring de rendimiento
- **Logs**: Sistema de logging estructurado

## 🤝 Contribución

1. Fork el proyecto
2. Crear feature branch (`git checkout -b feature/AmazingFeature`)
3. Commit cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push al branch (`git push origin feature/AmazingFeature`)
5. Abrir Pull Request

### Convenciones de Código

- Usar TypeScript estricto
- Seguir ESLint y Prettier
- Nombrar componentes con PascalCase
- Usar camelCase para variables y funciones
- Documentar funciones complejas

## 📄 Licencia

Este proyecto está bajo la licencia MIT. Ver `LICENSE` para más detalles.

## 📞 Soporte

- **Email**: soporte@valveinventory.com
- **Teléfono**: +1-800-VALVE-APP
- **Documentación**: https://docs.valveinventory.com

## 🗺️ Roadmap

- [ ] Integración con sistemas ERP
- [ ] IA para mantenimiento predictivo
- [ ] Realidad aumentada para identificación
- [ ] Dashboard ejecutivo
- [ ] API REST pública
- [ ] Aplicación web companion

---

**Desarrollado con ❤️ para la industria de válvulas**
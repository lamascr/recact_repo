# Sistema de Adaptación Cultural por Región

## Descripción General

El Sistema de Adaptación Cultural es una solución completa que permite adaptar aplicaciones web y interfaces de usuario según las especificaciones culturales, regionales y preferencias de cada región. Proporciona configuraciones específicas para colores, símbolos, patrones de diseño, horarios laborales, configuraciones de negocio y personalización cultural.

## Características Principales

### 🌍 Configuración Cultural Específica
- Soporte para múltiples regiones (España, Estados Unidos, China, Arabia Saudí, Japón)
- Configuraciones de idioma, zona horaria, moneda y formato de fecha
- Preferencias culturales específicas por región

### 🎨 Colores y Símbolos Culturalmente Apropiados
- Paletas de colores adaptadas culturalmente
- Símbolos numéricos (números afortunados, desafortunados, tabú)
- Iconografía culturalmente relevante
- Validación de colores según el contexto cultural

### ⏰ Configuración de Horarios Laborales Regionales
- Horarios laborales específicos por región
- Días laborables adaptativos
- Horarios de descanso culturalmente apropiados
- Reglas de horas extras regionales

### 🏢 Configuraciones de Negocio por Región
- Estilos de comunicación (directo/indirecto)
- Niveles de jerarquía empresarial
- Inicio de año fiscal regional
- Estilos de negocio (formal/casual)

### 🔧 Sistema de Personalización Cultural
- Preferencias del usuario personalizables
- Detección automática de región
- Configuraciones de accesibilidad
- Métricas de rendimiento cultural

## Arquitectura del Sistema

```
cultural-adaptation-system/
├── src/
│   ├── components/           # Componentes React
│   │   ├── RegionSelector.tsx
│   │   ├── ColorPalette.tsx
│   │   ├── WorkingHoursDisplay.tsx
│   │   └── CulturalSystemDashboard.tsx
│   ├── hooks/               # Hooks personalizados
│   │   └── useCulturalSystem.ts
│   ├── services/            # Servicios principales
│   │   └── CulturalSystemService.ts
│   ├── types/               # Tipos TypeScript
│   │   └── index.ts
│   ├── data/                # Base de datos de configuraciones
│   │   └── regional-configs.ts
│   ├── utils/               # Utilidades
│   │   └── culturalUtils.ts
│   └── styles/              # Estilos CSS
│       └── cultural-system.css
├── examples/                # Ejemplos de uso
│   └── CulturalAdaptationExample.tsx
└── docs/                    # Documentación
    └── README.md
```

## Instalación y Configuración

### Requisitos Previos
- React 16.8+
- TypeScript 4.5+
- Node.js 14+

### Instalación

```bash
# Clonar el repositorio
git clone [url-del-repositorio]

# Instalar dependencias
npm install

# Compilar el proyecto
npm run build
```

### Configuración Básica

```typescript
import { culturalSystem } from './services/CulturalSystemService';

// Configurar el sistema
culturalSystem.updateConfig({
  enabledRegions: ['es-ES', 'en-US', 'zh-CN'],
  defaultRegion: 'es-ES',
  autoDetect: true,
  debugMode: false
});

// Cambiar región
await culturalSystem.setRegion('en-US');
```

## Uso Básico

### Hook Principal

```typescript
import { useCulturalSystem } from './hooks/useCulturalSystem';

function MyComponent() {
  const { config, state, setRegion } = useCulturalSystem();
  
  if (!config) return <div>Cargando...</div>;
  
  return (
    <div>
      <h1>Región actual: {config.name}</h1>
      <button onClick={() => setRegion('en-US')}>
        Cambiar a Estados Unidos
      </button>
    </div>
  );
}
```

### Componentes Preconstruidos

#### Selector de Región

```typescript
import RegionSelector from './components/RegionSelector';

<RegionSelector 
  onRegionChange={(region) => console.log(region)}
  showAutoDetect={true}
  compact={false}
/>
```

#### Paleta de Colores

```typescript
import ColorPalette from './components/ColorPalette';

<ColorPalette 
  showColors={[true, true, true, true, true, true]}
  showCulturalColors={true}
  showNeutralColors={true}
/>
```

#### Horarios Laborales

```typescript
import WorkingHoursDisplay from './components/WorkingHoursDisplay';

<WorkingHoursDisplay 
  showStatus={true}
  showBusinessDays={true}
  showExtendedHours={true}
  showOvertimeRules={true}
/>
```

## Configuraciones Regionales Disponibles

### España (es-ES)
- **Moneda**: EUR
- **Zona horaria**: Europe/Madrid
- **Estilo de negocio**: Formal
- **Números afortunados**: 3, 7
- **Colores positivos**: Rojo, dorado, blanco
- **Primer día de semana**: Lunes

### Estados Unidos (en-US)
- **Moneda**: USD
- **Zona horaria**: America/New_York
- **Estilo de negocio**: Casual
- **Números afortunados**: 7, 8
- **Colores positivos**: Rojo, blanco, azul
- **Primer día de semana**: Domingo

### China (zh-CN)
- **Moneda**: CNY
- **Zona horaria**: Asia/Shanghai
- **Estilo de negocio**: Formal
- **Números afortunados**: 6, 8, 9
- **Números desafortunados**: 4
- **Colores positivos**: Rojo, dorado, blanco

### Arabia Saudí (ar-SA)
- **Moneda**: SAR
- **Zona horaria**: Asia/Riyadh
- **Idioma**: Árabe (RTL)
- **Primer día de semana**: Sábado
- **Colores positivos**: Verde, blanco, dorado

### Japón (ja-JP)
- **Moneda**: JPY
- **Zona horaria**: Asia/Tokyo
- **Números afortunados**: 3, 8
- **Números desafortunados**: 4, 9
- **Año fiscal**: Comienza en abril

## APIs y Utilidades

### CulturalSystemService

#### Métodos Principales

```typescript
// Obtener instancia del servicio
const culturalSystem = CulturalSystemService.getInstance();

// Configurar el sistema
culturalSystem.updateConfig(config);

// Cambiar región
await culturalSystem.setRegion('es-ES');

// Obtener configuración actual
const config = culturalSystem.getCurrentRegion();

// Formatear moneda
const formatted = culturalSystem.formatCurrency(999.99);

// Verificar si es día laboral
const isBusinessDay = culturalSystem.isBusinessDay(new Date());
```

### Utilidades Culturales

```typescript
import { 
  isCulturallyAppropriateColor,
  getCulturallyAppropriateNumber,
  getCulturalGreeting,
  validateCulturalAppropriateness
} from './utils/culturalUtils';

// Verificar si un color es apropiado
const isValid = isCulturallyAppropriateColor('#FF0000', 'es-ES', 'positive');

// Obtener número apropiado
const number = getCulturallyAppropriateNumber([1, 4, 6, 7, 8], 'zh-CN', 'lucky');

// Obtener saludo cultural
const greeting = getCulturalGreeting('morning', 'es-ES', 'formal');

// Validar acción cultural
const validation = validateCulturalAppropriateness('color-choice', 'es-ES', {
  color: '#FF0000',
  type: 'positive'
});
```

## Personalización

### Agregar Nueva Región

```typescript
// En src/data/regional-configs.ts
export const regionalConfigs = {
  // ... regiones existentes
  'fr-FR': {
    id: 'fr-FR',
    name: 'Francia',
    locale: 'fr-FR',
    country: 'FR',
    timezone: 'Europe/Paris',
    currency: 'EUR',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h',
    firstDayOfWeek: 1,
    // ... resto de configuración
  }
};
```

### Personalizar Colores

```typescript
// En el hook de colores
const colors = useCulturalColors();

// Usar colores culturalmente apropiados
const buttonStyle = {
  backgroundColor: colors.getColorByType('positive'),
  color: 'white'
};
```

### Configurar Horarios Personalizados

```typescript
// Usar horarios regionales
const workingHours = useRegionalWorkingHours();

const isWorkingTime = workingHours?.isWorkingTime();
const status = workingHours?.getWorkingStatus();
```

## Accesibilidad

### Configuraciones de Accesibilidad

```typescript
const accessibilitySettings = {
  highContrast: false,
  largeFonts: false,
  reducedMotion: false,
  screenReader: false,
  colorBlindness: {
    type: null,
    enhancedColors: false
  }
};

// Aplicar configuraciones
culturalSystem.updateUserPreferences({
  accessibilitySettings
});
```

### Soporte RTL

El sistema soporta automáticamente idiomas de derecha a izquierda (RTL):

```typescript
// En el componente
<div style={{ direction: config.language.direction }}>
  {/* Contenido */}
</div>
```

## Métricas y Monitoreo

### Obtener Métricas

```typescript
import { useCulturalMetrics } from './hooks/useCulturalSystem';

function MetricsDashboard() {
  const { metrics, auditLog } = useCulturalMetrics();
  
  return (
    <div>
      <div>Cambios de región: {metrics.regionChanges}</div>
      <div>Tasa de errores: {metrics.errorRate}%</div>
      <div>Satisfacción: {metrics.userSatisfaction}%</div>
    </div>
  );
}
```

### Log de Auditoría

```typescript
const auditLog = culturalSystem.getInstance().getAuditLog();

auditLog.forEach(entry => {
  console.log(`${entry.timestamp}: ${entry.action} - ${entry.region}`);
});
```

## Rendimiento

### Optimizaciones Incluidas

- **Cache**: Configuraciones en caché local
- **Lazy Loading**: Carga diferida de componentes
- **Debouncing**: Optimización de cambios de región
- **Memoización**: Memorización de cálculos complejos

### Configuración de Cache

```typescript
culturalSystem.updateConfig({
  cacheEnabled: true,
  cacheExpiry: 60 // minutos
});
```

## Ejemplos Avanzados

### Dashboard Completo

```typescript
import CulturalSystemDashboard from './components/CulturalSystemDashboard';

<CulturalSystemDashboard 
  compact={false}
  showMetrics={true}
  showAdvanced={true}
/>
```

### Ejemplo de Integración

```typescript
function App() {
  return (
    <div className="cultural-container" data-region={culturalSystem.getCurrentRegion()}>
      <CulturalSystemDashboard />
      <CulturalAdaptationExample />
    </div>
  );
}
```

## Mejores Prácticas

### 1. Inicialización Temprana
```typescript
// Inicializar el sistema al inicio de la aplicación
useEffect(() => {
  culturalSystem.getInstance().initialize();
}, []);
```

### 2. Gestión de Estados
```typescript
// Usar el hook principal para manejo de estado
const { config, state, setRegion } = useCulturalSystem();
```

### 3. Validación Cultural
```typescript
// Validar antes de acciones importantes
const validation = validateCulturalAppropriateness(action, regionId);
if (!validation.appropriate) {
  // Manejar caso no apropiado
}
```

### 4. Fallbacks Apropiados
```typescript
// Siempre tener un fallback
const config = regionalConfigs[regionId] || regionalConfigs['es-ES'];
```

## Troubleshooting

### Problemas Comunes

1. **Región no encontrada**
   ```typescript
   // Verificar que la región esté habilitada
   const config = culturalSystem.getConfig();
   if (!config.enabledRegions.includes(regionId)) {
     // Habilitar región
   }
   ```

2. **Colores no se aplican**
   ```typescript
   // Verificar que el color sea válido
   if (!isValidHexColor(color)) {
     // Usar color por defecto
   }
   ```

3. **Formato incorrecto**
   ```typescript
   // Verificar configuración regional
   const regionalConfig = regionalConfigs[regionId];
   if (!regionalConfig) {
     // Usar configuración por defecto
   }
   ```

## Contributing

### Agregar Nueva Región

1. Agregar configuración en `src/data/regional-configs.ts`
2. Actualizar tipos en `src/types/index.ts`
3. Agregar ejemplos de uso
4. Actualizar documentación

### Agregar Nueva Funcionalidad

1. Crear tipos en `src/types/index.ts`
2. Implementar lógica en servicios
3. Crear hooks si es necesario
4. Agregar componentes
5. Escribir ejemplos y documentación

## Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo LICENSE para más detalles.

## Soporte

Para soporte técnico o preguntas:
- Crear un issue en el repositorio
- Consultar la documentación en `/docs`
- Revisar ejemplos en `/examples`

---

**Versión**: 1.0.0  
**Última actualización**: 2025-11-03  
**Compatibilidad**: React 16.8+, TypeScript 4.5+
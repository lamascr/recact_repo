# Sistema de Localización Regional - Documentación Completa

## Descripción General

El sistema de localización regional es una implementación completa que permite formatear fechas, monedas, números, direcciones, teléfonos y unidades de medida según la región del usuario. Incluye detección automática de región, sistema de fallbacks, y soporte para múltiples idiomas y culturas.

## Características Principales

### 🌍 Soporte Multi-regional
- **15+ regiones preconfiguradas**: España, México, Argentina, Colombia, Chile, Perú, Venezuela, Estados Unidos, Reino Unido, Canadá, Australia, India, Francia, Alemania, Japón
- **Detección automática**: Por navegador, zona horaria y navigator.language
- **Fallback inteligente**: Sistema de fallbacks por prioridad y coincidencia parcial de idioma
- **Configuración personalizable**: Posibilidad de crear configuraciones personalizadas

### 💰 Formateo de Monedas
- **Símbolos y códigos**: EUR, USD, GBP, JPY, MXN, etc.
- **Posición configurable**: Prefijo o sufijo
- **Separadores locales**: Comas, puntos, espacios según la región
- **Decimales**: Configurables según la moneda (JPY sin decimales)

### 📅 Formateo de Fechas
- **Múltiples formatos**: Corto, largo, relativo, personalizado
- **Calendarios**: Gregoriano por defecto (preparado para Hijri, Jalali)
- **Nombres de meses y días**: Traducidos al idioma local
- **Primer día de semana**: Configurable (Domingo=0, Lunes=1)
- **Separadores**: Barras, puntos, guiones según la región

### 🔢 Formateo de Números
- **Separadores de miles y decimales**: Configurables por región
- **Signos positivos y negativos**: Formatos locales
- **Notaciones**: Científica, compacta, porcentajes
- **Grupos de dígitos**: Configurable (ej: 1.234.567 vs 1,234,567)

### 📞 Direcciones y Teléfonos
- **Formatos de dirección**: Orden configurable de campos
- **Códigos postales**: Formatos específicos por país
- **Números de teléfono**: Formato local e internacional
- **Códigos de país**: Automáticos por región

### 🌡️ Unidades de Medida
- **Temperatura**: Celsius, Fahrenheit, Kelvin
- **Distancia**: Métrico (m, km) e Imperial (ft, mi)
- **Peso**: Kilogramos y Libras
- **Volumen**: Litros y Galones
- **Presión**: Bar y PSI
- **Velocidad**: km/h y mph

## Arquitectura del Sistema

### Estructura de Archivos

```
src/
├── types/
│   └── regional.ts                 # Tipos TypeScript
├── lib/
│   ├── regional-configs.ts         # Configuraciones predefinidas
│   └── regional-utils.ts           # Utilidades de formateo
├── contexts/
│   └── RegionalContext.tsx         # Context de React
├── hooks/
│   └── useRegional.tsx             # Hooks personalizados
├── components/
│   ├── RegionalComponents.tsx      # Componentes de formateo
│   └── RegionalSettingsSection.tsx # Panel de configuración
└── tests/
    └── regional-tests.ts           # Suite de testing
```

### Componentes Principales

#### 1. **RegionalContext** (Context de React)
```typescript
interface RegionContext {
  currentRegion: RegionCode;
  availableRegions: RegionalConfig[];
  setRegion: (region: RegionCode) => void;
  formatCurrency: (amount: number, options?: any) => string;
  formatDate: (date: Date | string | number, format?: string, customFormat?: string) => string;
  formatNumber: (number: number, options?: any) => string;
  formatAddress: (address: AddressData) => string;
  formatPhone: (phone: string, type?: 'local' | 'international') => string;
  convertTemperature: (value: number, from: TempUnit, to: TempUnit) => number;
  convertDistance: (value: number, from: DistanceUnit, to: DistanceUnit) => number;
  detectRegion: () => RegionCode;
}
```

#### 2. **RegionalConfig** (Configuración Regional)
```typescript
interface RegionalConfig {
  code: RegionCode;
  name: string;
  country: string;
  language: string;
  currency: CurrencyConfig;
  dateTime: DateTimeConfig;
  number: NumberConfig;
  units: UnitsConfig;
  address: AddressFormat;
  phone: PhoneFormat;
}
```

#### 3. **Componentes de Visualización**
- `CurrencyDisplay`: Muestra montos formateados
- `DateDisplay`: Muestra fechas en diferentes formatos
- `NumberDisplay`: Muestra números con formato local
- `AddressDisplay`: Muestra direcciones formateadas
- `PhoneDisplay`: Muestra teléfonos con iconos
- `RegionSelector`: Selector de región
- `RegionalInfo`: Panel de información regional

#### 4. **Hooks Personalizados**
- `useFormatters`: Accede a funciones de formateo
- `useCurrentRegion`: Información de la región actual
- `useCurrencyFormatter`: Formateo especializado de monedas
- `useDateFormatter`: Formateo especializado de fechas
- `useNumberFormatter`: Formateo especializado de números
- `useUnitFormatter`: Conversiones de unidades
- `useRegionDetection`: Detección y validación de regiones

## Configuraciones Regionales Predefinidas

### Europa
- **es-ES**: España (€ EUR, DD/MM/YYYY, 24h)
- **fr-FR**: Francia (€ EUR, DD/MM/YYYY, 24h)
- **de-DE**: Alemania (€ EUR, DD.MM.YYYY, 24h)
- **en-GB**: Reino Unido (£ GBP, DD/MM/YYYY, 24h)

### América
- **es-MX**: México ($ MXN, DD/MM/YYYY, 12h)
- **es-AR**: Argentina ($ ARS, DD/MM/YYYY, 24h)
- **es-CO**: Colombia ($ COP, DD/MM/YYYY, 24h)
- **en-US**: Estados Unidos ($ USD, MM/DD/YYYY, 12h)
- **en-CA**: Canadá (C$ CAD, YYYY-MM-DD, 12h)

### Asia-Pacífico
- **ja-JP**: Japón (¥ JPY, YYYY/MM/DD, 24h)
- **en-AU**: Australia ($ AUD, DD/MM/YYYY, 24h)
- **en-IN**: India (₹ INR, DD/MM/YYYY, 12h)

## Ejemplos de Uso

### Uso Básico con Context

```typescript
import { useRegional } from '@/contexts/RegionalContext';

function ProductCard({ price, name }) {
  const { formatCurrency, formatDate } = useRegional();
  
  return (
    <div>
      <h3>{name}</h3>
      <p>{formatCurrency(price)}</p>
      <p>{formatDate(new Date(), 'long')}</p>
    </div>
  );
}
```

### Uso con Componentes Especializados

```typescript
import { CurrencyDisplay, DateDisplay, NumberDisplay } from '@/components/RegionalComponents';

function Invoice() {
  return (
    <div>
      <p>Subtotal: <CurrencyDisplay amount={1234.56} /></p>
      <p>Fecha: <DateDisplay date={new Date()} format="long" /></p>
      <p>Importe: <NumberDisplay value={98765.43} decimals={2} /></p>
    </div>
  );
}
```

### Uso con Hooks Especializados

```typescript
import { useCurrencyFormatter, useDateFormatter } from '@/hooks/useRegional';

function Dashboard() {
  const { format: formatMoney } = useCurrencyFormatter();
  const { long, relative } = useDateFormatter();
  
  return (
    <div>
      <p>Total: {formatMoney(12345.67)}</p>
      <p>Última actualización: {relative(new Date())}</p>
    </div>
  );
}
```

### Conversiones de Unidades

```typescript
import { useUnitFormatter } from '@/hooks/useRegional';

function WeatherDisplay({ celsius }) {
  const { temperature } = useUnitFormatter();
  
  return (
    <div>
      <p>Temperatura: {temperature.celsius(celsius)}°C</p>
      <p>Temperatura: {temperature.fahrenheit(celsius)}°F</p>
    </div>
  );
}
```

## Integración en la Aplicación

### 1. Agregar Provider en App.tsx

```typescript
import { RegionalProvider } from '@/contexts/RegionalContext';

function App() {
  return (
    <ThemeProvider>
      <RegionalProvider enableAutoDetection={true}>
        <AuthProvider>
          <AppRoutes />
        </AuthProvider>
      </RegionalProvider>
    </ThemeProvider>
  );
}
```

### 2. Configurar Dirección RTL para Idiomas Arábigos

```typescript
import { useRegionClasses } from '@/hooks/useRegional';

function MyComponent() {
  const { direction, textAlign, marginStart } = useRegionClasses();
  
  return (
    <div dir={direction} className={textAlign}>
      <p className={marginStart}>Texto alineado según región</p>
    </div>
  );
}
```

### 3. Configuración Automática por Detección

```typescript
import { RegionalProvider } from '@/contexts/RegionalContext';

function App() {
  return (
    <RegionalProvider 
      enableAutoDetection={true}
      fallback={{
        priority: ['es-ES', 'en-US'],
        defaultRegion: 'es-ES',
        partialMatch: true
      }}
    >
      {/* App content */}
    </RegionalProvider>
  );
}
```

## Sistema de Fallbacks

### Configuración de Fallback

```typescript
const fallbackConfig = {
  priority: ['es-ES', 'es-MX', 'en-US'], // Regiones por prioridad
  defaultRegion: 'es-ES', // Región por defecto si nada coincide
  partialMatch: true // Permitir coincidencia parcial de idioma
};
```

### Tipos de Fallback
1. **Por prioridad**: Usa la primera región disponible en la lista
2. **Por coincidencia parcial**: Si `xx-XX` no está, intenta `xx-YY`
3. **Por defecto**: Usa la región por defecto si nada coincide

## Testing y Validación

### Ejecutar Tests
```typescript
import { runLocalizationTests, quickRegionalTest } from '@/tests/regional-tests';

// Ejecutar todos los tests
runLocalizationTests();

// Test rápido de una región
quickRegionalTest('es-ES');
```

### Cobertura de Tests
- ✅ Configuraciones regionales (15+ regiones)
- ✅ Formateo de monedas con casos positivos y negativos
- ✅ Formateo de fechas (corto, largo, relativo)
- ✅ Formateo de números (enteros, decimales, grandes)
- ✅ Formateo de direcciones
- ✅ Formateo de teléfonos (local e internacional)
- ✅ Conversiones de unidades (temperatura, distancia, peso)
- ✅ Detección automática de región
- ✅ Sistema de fallbacks
- ✅ Casos extremos (números grandes, fechas antiguas/futuras)

### Ejemplo de Resultado de Test
```
🧪 Iniciando tests de localización regional...

📋 Testing configuraciones regionales...
✅ Tests pasados: 15
❌ Tests fallidos: 0

💰 Testing formateo de monedas...
✅ Tests pasados: 21
❌ Tests fallidos: 0

📅 Testing formateo de fechas...
✅ Tests pasados: 12
❌ Tests fallidos: 0

📈 Tasa de éxito: 100.00%
```

## Características Avanzadas

### 1. Soporte para Idiomas RTL (Right-to-Left)
```typescript
import { useRegionClasses } from '@/hooks/useRegional';

function RTLComponent() {
  const { direction, textAlign } = useRegionClasses();
  
  return (
    <div dir={direction} className={textAlign}>
      {/* El contenido se ajustará automáticamente */}
    </div>
  );
}
```

### 2. Formatos Personalizados
```typescript
import { formatDate } from '@/lib/regional-utils';

// Formato personalizado
const customFormat = formatDate(date, 'es-ES', 'custom', 'DD [de] MMMM [de] YYYY');
// Resultado: "25 de diciembre de 2024"
```

### 3. Configuración por Usuario
```typescript
// El sistema guarda automáticamente la preferencia en localStorage
localStorage.getItem('regional-preference') // "es-ES"

// Recuperar al iniciar la app
const savedRegion = localStorage.getItem('regional-preference') as RegionCode;
setRegion(savedRegion);
```

### 4. Performance Optimizada
- **Context memoizado**: Las funciones se recalculan solo cuando cambia la región
- **Lazy loading**: Los formatos se calculan on-demand
- **Caché de configuraciones**: Las configuraciones se almacenan en memoria

## Configuración de Desarrollo

### 1. Instalar Dependencias
```bash
pnpm install date-fns
```

### 2. Configurar Vite
El proyecto ya está configurado para soportar los nuevos archivos.

### 3. Ejecutar Tests
```bash
# Los tests se pueden ejecutar en desarrollo
import { runLocalizationTests } from '@/tests/regional-tests';

// En el navegador o consola del desarrollador
runLocalizationTests();
```

## Mejoras Futuras

### 1. Soporte Adicional
- [ ] Calendarios Hijri y Jalali
- [ ] Más idiomas (árabe, hebreo, chino simplificado, etc.)
- [ ] Configuración de zona horaria
- [ ] Formateo de nombres personales

### 2. Integraciones
- [ ] Integración con APIs de geolocalización
- [ ] Sincronización de preferencias en backend
- [ ] Traducción automática de contenido

### 3. Performance
- [ ] Service Worker para caché de configuraciones
- [ ] Web Workers para formateo complejo
- [ ] Lazy loading de configuraciones grandes

## Solución de Problemas

### Problemas Comunes

1. **La región no cambia inmediatamente**
   - Verificar que el componente esté dentro del `RegionalProvider`
   - Revisar que no haya un fallback interfiriendo

2. **Los formatos no se actualizan**
   - Verificar que se esté usando el hook correcto
   - Comprobar que la región esté siendo actualizada correctamente

3. **Error "useRegional must be used within a RegionalProvider"**
   - Asegurarse de envolver la aplicación con `RegionalProvider`

4. **Performance lenta**
   - Verificar que no se esté creando el context innecesariamente
   - Comprobar que las funciones de formateo estén memoizadas

### Debugging

```typescript
// Habilitar logging de región
localStorage.setItem('debug-regional', 'true');

// Ver información de región actual
console.log('Current region:', currentRegion);
console.log('Current config:', getRegionalConfig(currentRegion));
```

## Conclusión

El sistema de localización regional proporciona una base sólida y extensible para manejar formatos regionales en aplicaciones empresariales. Su diseño modular permite fácil mantenimiento y extensión, mientras que su rendimiento optimizado garantiza una experiencia de usuario fluida.
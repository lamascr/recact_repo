# Sistema de Internacionalización (i18n) - React i18next

## Descripción General

Este sistema de internacionalización proporciona soporte completo para 10 idiomas con funcionalidades avanzadas de traducción, detección automática de idioma y soporte RTL para idiomas como árabe.

## Características Principales

### ✅ Funcionalidades Implementadas

- **Soporte para 10 idiomas**: ES, EN, FR, DE, IT, PT, ZH, JA, AR, RU
- **Detección automática de idioma** del navegador
- **Sistema de namespaces** organizados por funcionalidad
- **Lazy loading** de traducciones para mejor rendimiento
- **Hooks personalizados** con tipado TypeScript fuerte
- **Soporte RTL** completo para idiomas de derecha a izquierda
- **Formateo localizado** de números, fechas y monedas
- **Almacenamiento persistente** de preferencias de idioma
- **Componentes UI** para selector de idioma
- **Detección de cambios de idioma** en tiempo real

## Estructura del Proyecto

```
src/i18n/
├── i18n.ts                 # Configuración principal
├── index.ts                # Exportaciones principales
├── i18n.css               # Estilos para RTL
├── types/
│   └── i18n.types.ts      # Tipos TypeScript
├── hooks/
│   └── useTranslation.ts  # Hooks personalizados
└── locales/               # Archivos de traducción
    ├── es/
    │   ├── common.json    # Traducciones comunes
    │   └── navigation.json
    ├── en/
    │   ├── common.json
    │   └── navigation.json
    └── ... (otros idiomas)
```

## Idiomas Soportados

| Código | Idioma   | Native Name | RTL | Banderas |
|--------|----------|-------------|-----|----------|
| es     | Español  | Español     | ❌ | 🇪🇸 |
| en     | Inglés   | English     | ❌ | 🇺🇸 |
| fr     | Francés  | Français    | ❌ | 🇫🇷 |
| de     | Alemán   | Deutsch     | ❌ | 🇩🇪 |
| it     | Italiano | Italiano    | ❌ | 🇮🇹 |
| pt     | Portugués| Português   | ❌ | 🇧🇷 |
| zh     | Chino    | 中文         | ❌ | 🇨🇳 |
| ja     | Japonés  | 日本語       | ❌ | 🇯🇵 |
| ar     | Árabe    | العربية     | ✅ | 🇸🇦 |
| ru     | Ruso     | Русский     | ❌ | 🇷🇺 |

## Instalación y Configuración

### 1. Dependencias

Las siguientes dependencias ya están instaladas:

```json
{
  "react-i18next": "^16.2.3",
  "i18next": "^25.6.0",
  "i18next-browser-languagedetector": "^8.2.0",
  "i18next-http-backend": "^3.0.2"
}
```

### 2. Inicialización

El sistema se inicializa automáticamente al importar `./i18n/i18n` en `main.tsx`:

```typescript
import './i18n/i18n'
```

### 3. Configuración de namespaces

Los namespaces disponibles son:

- `common` - Traducciones generales
- `navigation` - Elementos de navegación
- `forms` - Formularios y validación
- `validation` - Mensajes de validación
- `messages` - Mensajes del sistema
- `dashboard` - Panel de control
- `inventory` - Gestión de inventario
- `valve` - Sistema de válvulas
- `analytics` - Análisis y reportes
- `settings` - Configuraciones
- `auth` - Autenticación

## Uso Básico

### Hook useTranslation

```typescript
import { useTranslation } from 'i18n';

function MyComponent() {
  const { t, i18n, language } = useTranslation(['common', 'navigation']);
  
  return (
    <div>
      <h1>{t('common:welcome')}</h1>
      <p>{t('navigation:dashboard')}</p>
      <span>Idioma actual: {language}</span>
    </div>
  );
}
```

### Cambiar idioma dinámicamente

```typescript
import { changeLanguage } from 'i18n';

const switchToEnglish = async () => {
  await changeLanguage('en');
};
```

### Formateo localizado

```typescript
import { useLocalizedFormatting } from 'components/LanguageSelector';

function FormattedComponent() {
  const { formatNumber, formatDate, formatCurrency } = useLocalizedFormatting();
  
  return (
    <div>
      <p>Número: {formatNumber(12345.67)}</p>
      <p>Fecha: {formatDate(new Date())}</p>
      <p>Moneda: {formatCurrency(99.99, 'EUR')}</p>
    </div>
  );
}
```

### Componente selector de idioma

```typescript
import { LanguageSelector } from 'components/LanguageSelector';

function Header() {
  return (
    <header>
      <LanguageSelector />
    </header>
  );
}
```

## Funcionalidades Avanzadas

### Lazy Loading de Namespaces

```typescript
import { useNamespaceLoader } from 'i18n';

function DynamicComponent() {
  const { loadNamespace, isLoading } = useNamespaceLoader();
  
  useEffect(() => {
    loadNamespace('forms');
  }, []);
  
  if (isLoading) return <div>Cargando...</div>;
  
  return <FormComponent />;
}
```

### Traducciones con interpolación

```typescript
const { t } = useTranslation();

const message = t('common:welcomeName', { 
  name: 'Juan',
  count: 5 
});
```

### Traducciones condicionales

```typescript
import { useConditionalTranslation } from 'i18n';

function ConditionalComponent() {
  const { t } = useConditionalTranslation();
  
  return (
    <div>
      {t({
        show: isLoggedIn,
        i18nKey: 'common:welcomeUser',
        fallback: 'common:pleaseLogin',
        mode: 'replace'
      })}
    </div>
  );
}
```

### Soporte RTL

El sistema detecta automáticamente idiomas RTL y aplica los estilos correspondientes:

```typescript
import { isRTLLanguage } from 'i18n';

const direction = isRTLLanguage() ? 'rtl' : 'ltr';
```

## API Reference

### Tipos principales

```typescript
type SupportedLanguage = 'es' | 'en' | 'fr' | 'de' | 'it' | 'pt' | 'zh' | 'ja' | 'ar' | 'ru';

type Namespace = 'common' | 'navigation' | 'forms' | 'validation' | 'messages' | 
                 'dashboard' | 'inventory' | 'valve' | 'analytics' | 'settings' | 'auth';
```

### Funciones utilitarias

```typescript
// Cambiar idioma
changeLanguage(language: SupportedLanguage): Promise<void>

// Obtener idioma actual
getCurrentLanguage(): SupportedLanguage

// Cargar namespace
loadNamespace(namespace: Namespace): Promise<void>

// Verificar si es RTL
isRTLLanguage(language?: SupportedLanguage): boolean

// Formatear valores localizados
formatLocalizedValue(value: number | Date, type: string, language?: SupportedLanguage, options?: any): string
```

## Detección de Idioma

El sistema detecta el idioma en el siguiente orden de prioridad:

1. **Query string** - `?lng=en`
2. **Cookies** - `i18next`
3. **LocalStorage** - `i18nextLng`
4. **SessionStorage** - `i18nextLng`
5. **Navegador** - `navigator.language`
6. **HTML tag** - `<html lang="es">`
7. **Path** - `/en/dashboard`
8. **Subdomain** - `en.example.com`

## Persistencia de Preferencias

Las preferencias de idioma se guardan automáticamente en:

- **LocalStorage** (persistente)
- **Cookies** (para compatibilidad)
- Se mantienen entre sesiones del navegador

## Rendimiento

### Lazy Loading

- Los namespaces se cargan bajo demanda
- Solo se cargan las traducciones necesarias
- Cache inteligente para evitar recargas

### Optimizaciones

- **Code splitting** por idioma
- **Tree shaking** para eliminar código no usado
- **Prefetching** de idiomas comunes
- **Compresión** de archivos de traducción

## Personalización

### Añadir nuevo idioma

1. Crear carpeta en `src/i18n/locales/{code}/`
2. Añadir archivos de traducción JSON
3. Actualizar `SUPPORTED_LANGUAGES` en `i18n.ts`
4. Añadir bandera en `LANGUAGE_FLAGS`

### Añadir nuevo namespace

1. Añadir clave en `NAMESPACES` en `i18n.ts`
2. Crear archivos JSON correspondientes
3. Usar en componentes: `useTranslation(['nuevo-namespace'])`

## Mejores Prácticas

### ✅ Recomendado

- Usar namespaces específicos para organización
- Mantener claves de traducción consistentes
- Usar interpolación en lugar de concatenación
- Aplicar lazy loading para namespaces grandes
- Probar en idiomas RTL regularmente

### ❌ Evitar

- Hardcodear textos en componentes
- Mezclar múltiples namespaces innecesariamente
- Usar traducciones dinámicas complejas sin validación
- Ignorar la detección de RTL
- No manejar estados de carga

## Troubleshooting

### El idioma no cambia

1. Verificar que el idioma esté en `supportedLngs`
2. Comprobar que existen los archivos de traducción
3. Verificar permisos de localStorage

### Traducciones no aparecen

1. Verificar que el namespace esté cargado
2. Comprobar formato JSON válido
3. Verificar que la clave existe en el archivo

### RTL no funciona

1. Verificar que el idioma esté marcado como RTL
2. Comprobar que los estilos RTL estén aplicados
3. Verificar que `document.dir` se actualiza

## Ejemplo Completo

Ver `src/components/I18nExample.tsx` para un ejemplo completo de uso del sistema i18n.

## Desarrollo

### Estructura de archivos JSON

```json
{
  "key": "traducción",
  "nested": {
    "key": "traducción anidada"
  },
  "interpolation": "Hola {{name}}",
  "plural": "Tienes {{count}} elemento",
  "plural_zero": "No tienes elementos",
  "plural_one": "Tienes 1 elemento",
  "plural_other": "Tienes {{count}} elementos"
}
```

### Testing

```typescript
// Ejemplo de test
import { render, screen } from '@testing-library/react';
import { I18nTestProvider } from 'i18n/test-utils';

test('muestra bienvenida en español', () => {
  render(
    <I18nTestProvider language="es">
      <WelcomeComponent />
    </I18nTestProvider>
  );
  
  expect(screen.getByText('Bienvenido')).toBeInTheDocument();
});
```

## Contribución

Para añadir nuevas traducciones o mejorar el sistema:

1. Seguir la estructura de namespaces existente
2. Mantener consistencia en nomenclatura
3. Probar en todos los idiomas soportados
4. Actualizar documentación si es necesario

---

**Nota**: Este sistema está diseñado para ser escalable y fácil de mantener. Para soporte adicional o contribuciones, consultar la documentación técnica del proyecto.
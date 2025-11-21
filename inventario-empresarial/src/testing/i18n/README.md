# Sistema de Testing de Idiomas - Inventario Empresarial

## 📋 Descripción

Sistema completo de testing automatizado para la interfaz multiidioma del sistema de inventario empresarial. Permite validar traducciones, layouts RTL/LTR, componentes multiidioma, formatos regionales y detección automática de idioma.

## 🚀 Características Principales

- ✅ **Testing Automatizado de Traducciones**: Valida completitud y precisión de traducciones
- 🌍 **Verificación de Layouts RTL/LTR**: Comprueba layouts para idiomas de derecha a izquierda
- 🔧 **Testing de Componentes Multiidioma**: Valida comportamiento de componentes en todos los idiomas soportados
- 📅 **Validación de Formatos Regionales**: Verifica formatos de fecha, número, moneda y otros formatos locales
- 🔍 **Testing de Detección Automática de Idioma**: Comprueba el sistema de detección automática de idioma
- 🛠️ **Herramientas de Debugging**: Utilidades para debuggear problemas multiidioma
- 📊 **Reportes de Cobertura**: Análisis detallado de cobertura de traducciones
- 🎯 **Reportes Completos**: Generación de reportes HTML, JSON y markdown

## 🌐 Idiomas Soportados

| Idioma | Código | RTL | Completitud |
|--------|--------|-----|-------------|
| Español | es | ❌ | ✅ |
| Inglés | en | ❌ | ✅ |
| Francés | fr | ❌ | ✅ |
| Alemán | de | ❌ | ✅ |
| Italiano | it | ❌ | ✅ |
| Portugués | pt | ❌ | ✅ |
| Chino Simplificado | zh | ❌ | ✅ |
| Japonés | ja | ❌ | ✅ |
| Árabe | ar | ✅ | ✅ |
| Hebreo | he | ✅ | ✅ |
| Persa | fa | ✅ | ✅ |
| Ruso | ru | ❌ | ✅ |

## 📦 Instalación

El sistema está integrado en el proyecto inventario-empresarial. Las dependencias necesarias son:

```bash
npm install --save-dev jest @types/jest @testing-library/react @testing-library/jest-dom
npm install i18next react-i18next i18next-browser-languagedetector
```

## 🔧 Configuración

### Configuración Básica

El sistema utiliza `test.config.ts` para la configuración. Ejemplo:

```typescript
export const testConfig = {
  // Idioma por defecto
  defaultLanguage: 'es',
  
  // Idiomas a testear
  supportedLanguages: ['es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru'],
  
  // Idiomas RTL
  rtlLanguages: ['ar', 'he', 'fa'],
  
  // Configuración de testing
  testOptions: {
    timeout: 10000,
    retries: 2,
    parallel: true
  },
  
  // Configuración de reportes
  reporting: {
    formats: ['html', 'json', 'markdown'],
    outputDir: 'test-reports',
    includeScreenshots: true
  }
};
```

## 🏃‍♂️ Ejecución de Tests

### Scripts Disponibles

#### Tests Completos
```bash
# Ejecutar todos los tests de idiomas
npm run test:i18n

# Ejecutar tests específicos de traducción
npm run test:translations

# Ejecutar tests RTL/LTR
npm run test:rtl

# Ejecutar tests de componentes
npm run test:components

# Ejecutar tests de formatos regionales
npm run test:formats

# Ejecutar tests de detección de idioma
npm run test:detection
```

#### Tests por Idioma
```bash
# Testear idioma específico
npm run test:i18n:es
npm run test:i18n:en
npm run test:i18n:ar  # Incluye tests RTL

# Testear idiomas RTL específicamente
npm run test:rtl:languages
```

#### Tests de Debugging
```bash
# Ejecutar herramientas de debugging
npm run test:debug

# Generar reporte de cobertura
npm run test:coverage

# Validar configuración
npm run test:validate
```

## 📖 Ejemplos Prácticos

### 1. Test Básico de Traducciones

```typescript
import { TranslationTester } from './tests/TranslationTests';

const tester = new TranslationTester({
  languages: ['es', 'en', 'fr'],
  keys: ['welcome', 'logout', 'dashboard']
});

await tester.testCompleteness();
await tester.testAccuracy();
```

### 2. Test de Layout RTL

```typescript
import { RTLTester } from './tests/RTLTests';

const tester = new RTLTester({
  component: <HeaderComponent />,
  rtlLanguages: ['ar', 'he', 'fa']
});

await tester.testDirectionality();
await tester.testLayoutIntegrity();
```

### 3. Test de Formato Regional

```typescript
import { RegionalFormatTester } from './tests/RegionalFormatTests';

const tester = new RegionalFormatTester({
  language: 'de',
  formats: {
    date: 'DD.MM.YYYY',
    currency: 'EUR'
  }
});

await tester.testDateFormat();
await tester.testCurrencyFormat();
```

## 📊 Interpretación de Reportes

### Reporte HTML
Los reportes HTML incluyen:
- **Dashboard principal**: Resumen de todos los tests
- **Detalles por idioma**: Estadísticas específicas por idioma
- **Problemas encontrados**: Lista de errores con descripción
- **Screenshots**: Capturas de pantalla de problemas de layout

### Reporte JSON
Estructura de datos completa para integración con CI/CD:

```json
{
  "summary": {
    "totalTests": 120,
    "passed": 108,
    "failed": 12,
    "successRate": "90%"
  },
  "languages": {
    "es": { "tests": 10, "passed": 10 },
    "ar": { "tests": 12, "passed": 8 }
  },
  "issues": [
    {
      "type": "missing_translation",
      "language": "ar",
      "key": "dashboard.title",
      "severity": "high"
    }
  ]
}
```

### Métricas Clave
- **Tasa de Éxito**: Porcentaje de tests pasados
- **Cobertura de Traducciones**: Porcentaje de claves traducidas por idioma
- **Problemas RTL**: Errores específicos de layout en idiomas RTL
- **Formato Regional**: Validación de formatos locales

## 🔧 Herramientas de Debugging

### Uso de DebuggingTools

```typescript
import { DebuggingTools } from './debugging/DebuggingTools';

const tools = new DebuggingTools();

// Verificar estado de traducciones
const translationState = tools.getTranslationState('es');

// Validar configuración de i18n
const config = tools.validateI18nConfig();

// Generar reporte de problemas
const issues = tools.findCommonIssues();
```

### Análisis de Cobertura

```typescript
import { CoverageAnalyzer } from './debugging/CoverageAnalyzer';

const analyzer = new CoverageAnalyzer();

// Analizar cobertura por idioma
const coverage = analyzer.analyzeLanguageCoverage('ar');

// Generar reporte de cobertura
const report = analyzer.generateCoverageReport();

// Encontrar traducciones faltantes
const missing = analyzer.findMissingTranslations('de');
```

## 🚨 Solución de Problemas Comunes

### Error: "Language not found"
**Causa**: Idioma no configurado en i18n
**Solución**: Verificar que el idioma esté en `i18n.config.ts`

### Error: "RTL layout broken"
**Causa**: Componentes no preparados para RTL
**Solución**: Usar clases CSS RTL y validar con RTLTester

### Error: "Missing translation key"
**Causa**: Clave no existe en archivo de traducciones
**Solución**: Agregar traducción faltante o usar fallback

### Error: "Regional format mismatch"
**Causa**: Formato de fecha/número no válido para el locale
**Solución**: Usar formateadores específicos del locale

## 🤝 Contribución

Para añadir nuevos tests o funcionalidades:

1. Crear test en la carpeta `tests/`
2. Agregar configuración en `TestSuite`
3. Actualizar documentación
4. Ejecutar tests completos antes de commit

## 📞 Soporte

Para problemas o preguntas:
- Revisar reportes de error generados
- Usar herramientas de debugging
- Consultar logs de CI/CD
- Verificar configuración de i18n

## 📄 Licencia

Sistema desarrollado para inventario-empresarial.

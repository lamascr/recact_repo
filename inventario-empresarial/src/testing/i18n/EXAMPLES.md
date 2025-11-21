# Ejemplos Prácticos - Sistema de Testing de Idiomas

## 📋 Índice

1. [Configuración Básica](#configuración-básica)
2. [Ejecución de Tests](#ejecución-de-tests)
3. [Casos de Uso Específicos](#casos-de-uso-específicos)
4. [Integración con Componentes](#integración-con-componentes)
5. [Troubleshooting](#troubleshooting)

---

## 🚀 Configuración Básica

### 1. Configuración Inicial Rápida

```typescript
// quick-start.ts
import { TestRunner } from './framework/TestRunner';
import { testConfig } from './test.config';

async function quickTest() {
  const runner = new TestRunner(testConfig);
  
  console.log('🚀 Iniciando tests rápidos...');
  const results = await runner.runAllTests({
    quick: true,
    languages: ['es', 'en'],
    reportFormats: ['json']
  });
  
  console.log('✅ Tests completados:', results.summary.successRate);
}

quickTest().catch(console.error);
```

### 2. Configuración para Desarrollo

```typescript
// dev-config.ts
import { developmentConfig } from './test.config';

export const devTestConfig = {
  ...developmentConfig,
  testOptions: {
    ...developmentConfig.testOptions,
    timeout: 30000,
    retries: 3,
    parallel: false // Para mejor debugging
  },
  debugging: {
    ...developmentConfig.debugging,
    verbose: true,
    saveScreenshots: true,
    saveConsoleLogs: true
  }
};

// Uso:
import { TestRunner } from './framework/TestRunner';

const runner = new TestRunner(devTestConfig);
await runner.runDevelopmentTests();
```

---

## 🏃‍♂️ Ejecución de Tests

### 1. Tests Completos

```bash
# Ejecutar todos los tests
npm run test:i18n

# Con reporte detallado
npm run test:i18n:verbose

# Para CI/CD
npm run test:i18n:ci
```

### 2. Tests Específicos

```typescript
// specific-tests.ts
import { TranslationTester } from './tests/TranslationTests';
import { RTLTester } from './tests/RTLTests';

async function runSpecificTests() {
  // Solo tests de traducción
  const translationTester = new TranslationTester({
    languages: ['es', 'en', 'ar'],
    keys: ['common.welcome', 'navigation.dashboard', 'forms.submit'],
    validatePlaceholders: true
  });
  
  await translationTester.testCompleteness();
  await translationTester.testPlaceholders();
  
  // Solo tests RTL
  const rtlTester = new RTLTester({
    component: <Header />,
    rtlLanguages: ['ar', 'he'],
    testIconMirroring: true
  });
  
  await rtlTester.testDirectionality();
  await rtlTester.testLayoutIntegrity();
}
```

### 3. Tests por Idioma

```typescript
// per-language-test.ts
import { createLanguageConfig } from './test.config';

async function testLanguage(language: string) {
  const config = createLanguageConfig(language);
  const runner = new TestRunner(config);
  
  const results = await runner.runLanguageSpecificTests(language);
  
  console.log(`Resultados para ${language}:`, results);
  
  // Generar reporte específico
  await runner.generateLanguageReport(language, 'html');
}

testLanguage('ar'); // Idioma RTL
testLanguage('es'); // Idioma LTR
```

---

## 🎯 Casos de Uso Específicos

### 1. Validación de Nueva Funcionalidad

```typescript
// new-feature-test.ts
import { ComponentTester } from './tests/MultiLanguageComponentTests';

async function testNewFeature() {
  // Testear nuevo componente de carrito de compras
  const cartComponent = <ShoppingCart />;
  
  const componentTester = new ComponentTester({
    component: cartComponent,
    supportedLanguages: ['es', 'en', 'fr', 'ar'],
    testCases: [
      {
        name: 'cart_display',
        scenario: 'mostrar carrito vacío',
        expectedKeys: ['cart.empty', 'cart.add_items']
      },
      {
        name: 'cart_with_items',
        scenario: 'mostrar carrito con productos',
        expectedKeys: ['cart.total', 'cart.checkout', 'cart.remove']
      }
    ]
  });
  
  await componentTester.testComponentRender();
  await componentTester.testEventHandling();
  await componentTester.testAccessibility();
}

// Ejecutar
testNewFeature().then(results => {
  console.log('✅ Nueva funcionalidad validada');
});
```

### 2. Testing de Formularios Multiidioma

```typescript
// form-testing.ts
import { ComponentTester } from './tests/MultiLanguageComponentTests';

async function testMultiLanguageForm() {
  const formTester = new ComponentTester({
    component: <RegistrationForm />,
    supportedLanguages: ['es', 'en', 'zh', 'ar', 'ru'],
    testCases: [
      {
        name: 'validation_messages',
        scenario: 'validación de campos requeridos',
        expectedKeys: ['validation.required', 'validation.email_invalid']
      },
      {
        name: 'success_messages',
        scenario: 'mensaje de éxito',
        expectedKeys: ['registration.success', 'registration.welcome']
      }
    ]
  });
  
  // Testear validación en diferentes idiomas
  await formTester.testFormValidation();
  
  // Verificar que mensajes de error se muestren correctamente
  await formTester.testErrorMessages();
  
  // Testear navegación de formularios (usando Tab)
  await formTester.testKeyboardNavigation();
}
```

### 3. Testing de Navegación RTL

```typescript
// navigation-rtl-test.ts
import { RTLTester } from './tests/RTLTests';
import { ComponentTester } from './tests/MultiLanguageComponentTests';

async function testNavigationRTL() {
  const navComponent = <MainNavigation />;
  
  // Test RTL específico
  const rtlTester = new RTLTester({
    component: navComponent,
    rtlLanguages: ['ar', 'he', 'fa'],
    testDirectionality: true,
    testLayoutIntegrity: true,
    testTextAlignment: true
  });
  
  await rtlTester.testNavigationRTL();
  
  // Test de componentes en contexto de navegación
  const componentTester = new ComponentTester({
    component: navComponent,
    supportedLanguages: ['ar', 'he', 'fa'],
    testCases: [
      {
        name: 'menu_items',
        scenario: 'elementos de menú',
        expectedKeys: ['nav.dashboard', 'nav.products', 'nav.reports']
      },
      {
        name: 'breadcrumb',
        scenario: 'ruta de navegación',
        expectedKeys: ['nav.home', 'nav.current_page']
      }
    ]
  });
  
  await componentTester.testNavigation();
}

testNavigationRTL();
```

### 4. Validación de Formatos Regionales

```typescript
// regional-format-test.ts
import { RegionalFormatTester } from './tests/RegionalFormatTests';

async function testRegionalFormats() {
  // Testear formatos de fecha
  const dateTester = new RegionalFormatTester({
    language: 'de',
    formats: {
      date: 'DD.MM.YYYY',
      shortDate: 'DD.MM.YY',
      longDate: 'DD. MMMM YYYY'
    }
  });
  
  await dateTester.testDateFormats();
  await dateTester.testDateParsing();
  
  // Testear formatos de moneda
  const currencyTester = new RegionalFormatTester({
    language: 'en',
    formats: {
      currency: 'USD',
      decimalPlaces: 2,
      thousandsSeparator: ',',
      decimalSeparator: '.'
    }
  });
  
  await currencyTester.testCurrencyFormat();
  
  // Testear formatos de número
  const numberTester = new RegionalFormatTester({
    language: 'fr',
    formats: {
      thousandsSeparator: ' ',
      decimalSeparator: ',',
      decimalPlaces: 2
    }
  });
  
  await numberTester.testNumberFormat();
  
  // Test completo para todos los idiomas
  const allTester = new RegionalFormatTester({
    supportedLanguages: ['es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru']
  });
  
  await allTester.testAllRegionalFormats();
}

testRegionalFormats();
```

### 5. Testing de Detección de Idioma

```typescript
// language-detection-test.ts
import { LanguageDetectionTester } from './tests/LanguageDetectionTests';

async function testLanguageDetection() {
  const detectionTester = new LanguageDetectionTester({
    defaultLanguage: 'es',
    supportedLanguages: ['es', 'en', 'fr', 'ar', 'zh'],
    detectionMethods: ['browser', 'localStorage', 'url', 'system']
  });
  
  // Testear detección automática
  await detectionTester.testBrowserDetection();
  
  // Testear preferencia del usuario
  await detectionTester.testUserPreference();
  
  // Testear fallback
  await detectionTester.testFallbackBehavior();
  
  // Testear cambio de idioma dinámico
  await detectionTester.testDynamicLanguageChange();
  
  // Simular diferentes escenarios de detección
  await detectionTester.testDetectionScenarios([
    { 
      scenario: 'usuario_español_con_configuración_en_inglés',
      expected: 'en',
      browserLang: 'es-ES',
      localStorage: 'en',
      urlParam: null
    },
    {
      scenario: 'usuario_árabe_con_detección_RTL',
      expected: 'ar',
      browserLang: 'ar-SA',
      localStorage: null,
      urlParam: 'ar'
    }
  ]);
}

testLanguageDetection();
```

---

## 🔧 Integración con Componentes

### 1. Test de Componente de Dashboard

```typescript
// dashboard-integration-test.ts
import { ComponentTester } from './tests/MultiLanguageComponentTests';

async function testDashboardIntegration() {
  const dashboardTester = new ComponentTester({
    component: <Dashboard />,
    supportedLanguages: ['es', 'en', 'fr', 'de', 'ar', 'zh'],
    testCases: [
      {
        name: 'dashboard_metrics',
        scenario: 'mostrar métricas del dashboard',
        expectedKeys: [
          'dashboard.revenue',
          'dashboard.orders',
          'dashboard.customers',
          'dashboard.growth'
        ]
      },
      {
        name: 'dashboard_filters',
        scenario: 'filtros del dashboard',
        expectedKeys: [
          'filters.date_range',
          'filters.category',
          'filters.apply',
          'filters.reset'
        ]
      },
      {
        name: 'dashboard_charts',
        scenario: 'gráficos del dashboard',
        expectedKeys: [
          'charts.revenue_chart',
          'charts.orders_chart',
          'charts.legend'
        ]
      }
    ]
  });
  
  // Testear renderizado
  await dashboardTester.testComponentRender();
  
  // Testear interacciones
  await dashboardTester.testEventHandling();
  
  // Testear responsividad
  await dashboardTester.testResponsiveLayout();
  
  // Testear accesibilidad
  await dashboardTester.testAccessibility();
  
  // Testear performance
  await dashboardTester.testPerformance();
}

testDashboardIntegration();
```

### 2. Test de Componente de Productos

```typescript
// product-integration-test.ts
import { ComponentTester } from './tests/MultiLanguageComponentTests';
import { RegionalFormatTester } from './tests/RegionalFormatTests';

async function testProductComponent() {
  const productTester = new ComponentTester({
    component: <ProductList />,
    supportedLanguages: ['es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru'],
    testCases: [
      {
        name: 'product_list',
        scenario: 'lista de productos',
        expectedKeys: [
          'products.title',
          'products.price',
          'products.add_to_cart',
          'products.out_of_stock'
        ]
      },
      {
        name: 'product_details',
        scenario: 'detalle del producto',
        expectedKeys: [
          'product.description',
          'product.specifications',
          'product.reviews',
          'product.related_products'
        ]
      }
    ]
  });
  
  await productTester.testComponentRender();
  await productTester.testEventHandling();
  
  // Testear formatos de precios específicos
  const priceFormatTester = new RegionalFormatTester({
    supportedLanguages: ['es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru']
  });
  
  await priceFormatTester.testProductPriceFormats();
}

testProductComponent();
```

### 3. Test de Componente de Reportes

```typescript
// reports-integration-test.ts
import { ComponentTester } from './tests/MultiLanguageComponentTests';
import { RegionalFormatTester } from './tests/RegionalFormatTests';

async function testReportsComponent() {
  const reportsTester = new ComponentTester({
    component: <Reports />,
    supportedLanguages: ['es', 'en', 'fr', 'de'],
    testCases: [
      {
        name: 'reports_navigation',
        scenario: 'navegación de reportes',
        expectedKeys: [
          'reports.sales',
          'reports.inventory',
          'reports.customers',
          'reports.financial'
        ]
      },
      {
        name: 'reports_export',
        scenario: 'exportar reportes',
        expectedKeys: [
          'export.pdf',
          'export.excel',
          'export.csv'
        ]
      }
    ]
  });
  
  await reportsTester.testComponentRender();
  await reportsTester.testNavigation();
  await reportsTester.testExportFunctionality();
  
  // Testear formatos de números en reportes
  const formatTester = new RegionalFormatTester({
    supportedLanguages: ['es', 'en', 'fr', 'de'],
    testScenarios: [
      {
        scenario: 'números_grandes_en_reportes',
        values: [1234567.89, 9876543.21],
        expectedFormats: {
          'es': '1.234.567,89',
          'en': '1,234,567.89',
          'fr': '1 234 567,89',
          'de': '1.234.567,89'
        }
      }
    ]
  });
  
  await formatTester.testReportNumberFormats();
}

testReportsComponent();
```

---

## 🛠️ Troubleshooting

### 1. Debug de Tests Fallidos

```typescript
// debug-failed-tests.ts
import { DebuggingTools } from './debugging/DebuggingTools';

async function debugFailedTests() {
  const tools = new DebuggingTools({
    verbose: true,
    saveScreenshots: true,
    saveConsoleLogs: true
  });
  
  // Obtener estado actual de traducciones
  console.log('Estado de traducciones:', await tools.getTranslationState('es'));
  
  // Validar configuración
  const configIssues = tools.validateI18nConfig();
  console.log('Problemas de configuración:', configIssues);
  
  // Encontrar problemas comunes
  const commonIssues = tools.findCommonIssues();
  console.log('Problemas comunes encontrados:', commonIssues);
  
  // Generar reporte de debugging
  const debugReport = await tools.generateDebugReport();
  console.log('Reporte de debugging generado:', debugReport);
}

debugFailedTests();
```

### 2. Análisis de Cobertura

```typescript
// coverage-analysis.ts
import { CoverageAnalyzer } from './debugging/CoverageAnalyzer';

async function analyzeCoverage() {
  const analyzer = new CoverageAnalyzer({
    outputDir: 'coverage-reports',
    formats: ['html', 'json']
  });
  
  // Analizar cobertura por idioma
  const languageCoverage = await analyzer.analyzeLanguageCoverage('ar');
  console.log('Cobertura para árabe:', languageCoverage);
  
  // Encontrar traducciones faltantes
  const missingTranslations = await analyzer.findMissingTranslations('zh');
  console.log('Traducciones faltantes en chino:', missingTranslations);
  
  // Generar reporte completo
  const coverageReport = await analyzer.generateCoverageReport();
  console.log('Reporte de cobertura:', coverageReport);
  
  // Encontrar claves no utilizadas
  const unusedKeys = analyzer.findUnusedTranslationKeys();
  console.log('Claves no utilizadas:', unusedKeys);
}

analyzeCoverage();
```

### 3. Validación de Configuración

```typescript
// configuration-validation.ts
import { validateConfig } from './test.config';
import { DebuggingTools } from './debugging/DebuggingTools';

async function validateConfiguration() {
  console.log('🔍 Validando configuración...');
  
  // Validar configuración principal
  const configErrors = validateConfig(testConfig);
  if (configErrors.length > 0) {
    console.error('❌ Errores de configuración:', configErrors);
    return;
  }
  
  // Validar configuración de i18n
  const tools = new DebuggingTools();
  const i18nConfig = tools.validateI18nConfig();
  
  console.log('✅ Configuración validada correctamente');
  console.log('Configuración de i18n:', i18nConfig);
  
  // Test de conectividad con archivos de traducción
  const translationFilesExist = await tools.checkTranslationFiles();
  console.log('Archivos de traducción:', translationFilesExist);
}

validateConfiguration();
```

### 4. Scripts de Recuperación

```bash
#!/bin/bash
# recover-from-failures.sh

echo "🔄 Ejecutando scripts de recuperación..."

# 1. Limpiar cache y reinstallar dependencias
echo "1. Limpiando cache..."
rm -rf node_modules/.cache
rm -rf test-reports/tmp

# 2. Reinstalar dependencias
echo "2. Reinstalando dependencias..."
pnpm install --frozen-lockfile

# 3. Validar configuración
echo "3. Validando configuración..."
npm run test:validate

# 4. Ejecutar test básico
echo "4. Ejecutando test básico..."
npm run test:language -- es

# 5. Si todo va bien, ejecutar tests completos
if [ $? -eq 0 ]; then
    echo "5. Tests básicos exitosos, ejecutando tests completos..."
    npm run test:i18n:verbose
else
    echo "❌ Tests básicos fallaron. Revisar configuración."
    exit 1
fi

echo "✅ Recuperación completada"
```

---

## 📚 Casos de Uso Avanzados

### 1. Testing de Migración de Traducciones

```typescript
// migration-test.ts
import { TranslationTester } from './tests/TranslationTests';

async function testTranslationMigration() {
  const migrationTester = new TranslationTester({
    languages: ['es', 'en'],
    validateMigration: true,
    oldTranslationFiles: './locales/v1/',
    newTranslationFiles: './locales/v2/',
    migrationMapping: {
      'old.key': 'new.key',
      'deprecated.key': 'replacement.key'
    }
  });
  
  await migrationTester.testMigrationCompleteness();
  await migrationTester.testBackwardCompatibility();
  await migrationTester.testDataIntegrity();
}

testTranslationMigration();
```

### 2. Testing de Performance Multiidioma

```typescript
// performance-test.ts
import { ComponentTester } from './tests/MultiLanguageComponentTests';

async function testPerformance() {
  const performanceTester = new ComponentTester({
    component: <HeavyComponent />,
    supportedLanguages: ['es', 'en', 'ar', 'zh'],
    performanceThresholds: {
      renderTime: 100, // ms
      memoryUsage: 50, // MB
      bundleSize: 200  // KB
    }
  });
  
  await performanceTester.testRenderPerformance();
  await performanceTester.testMemoryUsage();
  await performanceTester.testBundleSize();
}

testPerformance();
```

### 3. Testing de A/B Testing de Traducciones

```typescript
// ab-test-translations.ts
import { TranslationTester } from './tests/TranslationTests';

async function testABTranslations() {
  const abTester = new TranslationTester({
    languages: ['es'],
    abTestingConfig: {
      variants: {
        'A': './locales/experiment-a/',
        'B': './locales/experiment-b/'
      },
      metrics: ['click_through_rate', 'engagement_time', 'conversion_rate']
    }
  });
  
  await abTester.testTranslationVariants();
  await abTester.testUserExperienceImpact();
  await abTester.testStatisticalSignificance();
}

testABTranslations();
```

---

## 📞 Obtener Ayuda

Si necesitas ayuda con algún caso de uso específico:

1. **Revisa la documentación completa** en `README.md`
2. **Ejecuta tests de debugging** con `npm run test:debug`
3. **Consulta el troubleshooting** en `CI_CD_GUIDE.md`
4. **Genera reportes detallados** con `npm run test:report`
5. **Contacta al equipo** en Slack: #i18n-testing

### Useful Commands Quick Reference

```bash
# Tests básicos
npm run test:i18n

# Debug completo
npm run test:i18n:verbose

# Tests por idioma
npm run test:language -- [idioma]

# Tests RTL específicos
npm run test:rtl:languages

# Análisis de cobertura
npm run test:coverage

# Validación de configuración
npm run test:validate

# Generar reportes
npm run test:report

# Tests de desarrollo
npm run test:all
```

¡El sistema está listo para usar! 🚀

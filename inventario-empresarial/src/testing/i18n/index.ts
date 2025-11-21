/**
 * Sistema de Testing Multiidioma - Inventario Empresarial
 * Framework completo para testing automatizado de traducciones, RTL/LTR layouts,
 * componentes multiidioma, formatos regionales y herramientas de debugging.
 */

// Exportar todos los módulos principales
export * from './framework/TestRunner';
export * from './framework/TestSuite';
export * from './framework/TestReport';
export * from './tests/TranslationTests';
export * from './tests/RTLTests';
export * from './tests/MultiLanguageComponentTests';
export * from './tests/RegionalFormatTests';
export * from './tests/LanguageDetectionTests';
export * from './debugging/DebuggingTools';
export * from './debugging/CoverageAnalyzer';
export * from './debugging/TranslationDiff';
export * from './reporting/TestReporter';
export * from './reporting/CoverageReporter';
export * from './utils/TestUtils';
export * from './utils/LanguageTestData';

// Configuración principal del sistema de testing
export const TESTING_CONFIG = {
  // Idiomas de prueba
  supportedLanguages: [
    'es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru'
  ],
  
  // Idiomas RTL para testing específico
  rtlLanguages: ['ar', 'he', 'fa'],
  
  // Namespaces a testear
  namespaces: [
    'common', 'navigation', 'forms', 'validation', 'ui', 'inventory', 
    'reports', 'settings', 'auth', 'alerts', 'units', 'dashboard', 'mobile'
  ],
  
  // Configuración de reportes
  reporting: {
    outputFormat: 'html', // html, json, xml
    includeScreenshots: true,
    includePerformanceMetrics: true,
    includeRTLValidation: true,
    includeFormatValidation: true,
  },
  
  // Configuración de debugging
  debugging: {
    logLevel: 'info', // debug, info, warn, error
    showTranslationKeys: true,
    highlightMissingTranslations: true,
    rtlValidationLevel: 'strict', // strict, normal, relaxed
  },
  
  // Configuración de cobertura
  coverage: {
    minimumTranslationCoverage: 95, // Porcentaje mínimo
    requireAllFormats: true,
    requireAllComponents: true,
    trackMissingKeys: true,
  }
} as const;

export default TESTING_CONFIG;
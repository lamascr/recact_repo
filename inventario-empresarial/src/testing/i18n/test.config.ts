/**
 * Configuración del Sistema de Testing de Idiomas
 * Inventario Empresarial
 */

export interface TestConfiguration {
  // Configuración básica
  defaultLanguage: string;
  supportedLanguages: string[];
  rtlLanguages: string[];
  
  // Configuración de testing
  testOptions: {
    timeout: number;
    retries: number;
    parallel: boolean;
    failOnFirstError: boolean;
    continueOnError: boolean;
  };
  
  // Configuración de rutas
  paths: {
    locales: string;
    components: string;
    reports: string;
    screenshots: string;
  };
  
  // Configuración de reportes
  reporting: {
    formats: ('html' | 'json' | 'markdown' | 'xml')[];
    outputDir: string;
    includeScreenshots: boolean;
    includeCoverage: boolean;
    template: string;
  };
  
  // Configuración específica por tipo de test
  testSuites: {
    translationTests: {
      validateCompleteness: boolean;
      validateAccuracy: boolean;
      validatePlaceholders: boolean;
      maxMissingTranslations: number;
    };
    rtlTests: {
      testDirectionality: boolean;
      testLayoutIntegrity: boolean;
      testTextAlignment: boolean;
      testIconMirroring: boolean;
    };
    componentTests: {
      testRenderCompatibility: boolean;
      testEventHandling: boolean;
      testFormValidation: boolean;
      testNavigation: boolean;
    };
    regionalFormatTests: {
      testDateFormats: boolean;
      testNumberFormats: boolean;
      testCurrencyFormats: boolean;
      testTimeFormats: boolean;
    };
    languageDetectionTests: {
      testBrowserDetection: boolean;
      testUserPreference: boolean;
      testSystemLanguage: boolean;
      testFallback: boolean;
    };
  };
  
  // Configuración de debugging
  debugging: {
    verbose: boolean;
    saveScreenshots: boolean;
    saveConsoleLogs: boolean;
    generateDebugReport: boolean;
  };
  
  // Configuración de CI/CD
  ci: {
    generateJunitReport: boolean;
    generateCoberturaReport: boolean;
    failOnLowCoverage: boolean;
    minCoverageThreshold: number;
    artifactsDir: string;
  };
}

// Configuración por defecto
export const defaultTestConfig: TestConfiguration = {
  defaultLanguage: 'es',
  supportedLanguages: [
    'es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru'
  ],
  rtlLanguages: ['ar', 'he', 'fa'],
  
  testOptions: {
    timeout: 10000,
    retries: 2,
    parallel: true,
    failOnFirstError: false,
    continueOnError: true
  },
  
  paths: {
    locales: '../../../i18n/locales',
    components: '../../../components',
    reports: '../../../test-reports',
    screenshots: '../../../test-reports/screenshots'
  },
  
  reporting: {
    formats: ['html', 'json', 'markdown'],
    outputDir: '../../../test-reports',
    includeScreenshots: true,
    includeCoverage: true,
    template: 'default'
  },
  
  testSuites: {
    translationTests: {
      validateCompleteness: true,
      validateAccuracy: true,
      validatePlaceholders: true,
      maxMissingTranslations: 0
    },
    rtlTests: {
      testDirectionality: true,
      testLayoutIntegrity: true,
      testTextAlignment: true,
      testIconMirroring: true
    },
    componentTests: {
      testRenderCompatibility: true,
      testEventHandling: true,
      testFormValidation: true,
      testNavigation: true
    },
    regionalFormatTests: {
      testDateFormats: true,
      testNumberFormats: true,
      testCurrencyFormats: true,
      testTimeFormats: true
    },
    languageDetectionTests: {
      testBrowserDetection: true,
      testUserPreference: true,
      testSystemLanguage: true,
      testFallback: true
    }
  },
  
  debugging: {
    verbose: false,
    saveScreenshots: true,
    saveConsoleLogs: true,
    generateDebugReport: true
  },
  
  ci: {
    generateJunitReport: true,
    generateCoberturaReport: true,
    failOnLowCoverage: true,
    minCoverageThreshold: 95,
    artifactsDir: '../../../test-artifacts'
  }
};

// Configuración para desarrollo
export const developmentConfig: TestConfiguration = {
  ...defaultTestConfig,
  
  testOptions: {
    ...defaultTestConfig.testOptions,
    timeout: 30000, // Más tiempo para desarrollo
    retries: 3,
    failOnFirstError: false,
    continueOnError: true
  },
  
  reporting: {
    ...defaultTestConfig.reporting,
    formats: ['html', 'json'], // Formatos más simples
    includeScreenshots: true,
    verbose: true
  },
  
  debugging: {
    verbose: true,
    saveScreenshots: true,
    saveConsoleLogs: true,
    generateDebugReport: true
  }
};

// Configuración para CI/CD
export const ciConfig: TestConfiguration = {
  ...defaultTestConfig,
  
  testOptions: {
    ...defaultTestConfig.testOptions,
    timeout: 15000,
    retries: 1, // Menos reintentos en CI
    failOnFirstError: false,
    continueOnError: true
  },
  
  reporting: {
    ...defaultTestConfig.reporting,
    formats: ['json', 'xml'], // Formatos para CI
    includeScreenshots: false, // No screenshots en CI por defecto
    includeCoverage: true
  },
  
  debugging: {
    verbose: false,
    saveScreenshots: false,
    saveConsoleLogs: true,
    generateDebugReport: false
  },
  
  ci: {
    generateJunitReport: true,
    generateCoberturaReport: true,
    failOnLowCoverage: true,
    minCoverageThreshold: 90, // Menos estricto en CI
    artifactsDir: '../../../dist/test-results'
  }
};

// Configuración específica para testing de idiomas RTL
export const rtlSpecificConfig: TestConfiguration = {
  ...defaultTestConfig,
  
  supportedLanguages: ['ar', 'he', 'fa'],
  rtlLanguages: ['ar', 'he', 'fa'],
  
  testSuites: {
    ...defaultTestConfig.testSuites,
    rtlTests: {
      ...defaultTestConfig.testSuites.rtlTests,
      testDirectionality: true,
      testLayoutIntegrity: true,
      testTextAlignment: true,
      testIconMirroring: true,
      testArabicNumeralSupport: true,
      testBidirectionalText: true
    }
  },
  
  reporting: {
    ...defaultTestConfig.reporting,
    formats: ['html', 'json'],
    includeScreenshots: true
  }
};

// Configuración para testing de un idioma específico
export function createLanguageConfig(language: string): TestConfiguration {
  const isRTL = defaultTestConfig.rtlLanguages.includes(language);
  
  return {
    ...defaultTestConfig,
    defaultLanguage: language,
    supportedLanguages: [language],
    rtlLanguages: isRTL ? [language] : [],
    
    testSuites: {
      ...defaultTestConfig.testSuites,
      rtlTests: isRTL ? defaultTestConfig.testSuites.rtlTests : {
        testDirectionality: false,
        testLayoutIntegrity: false,
        testTextAlignment: false,
        testIconMirroring: false
      }
    }
  };
}

// Validación de configuración
export function validateConfig(config: TestConfiguration): string[] {
  const errors: string[] = [];
  
  // Validar idioma por defecto
  if (!config.supportedLanguages.includes(config.defaultLanguage)) {
    errors.push(`El idioma por defecto '${config.defaultLanguage}' no está en la lista de idiomas soportados`);
  }
  
  // Validar idiomas RTL
  config.rtlLanguages.forEach(lang => {
    if (!config.supportedLanguages.includes(lang)) {
      errors.push(`El idioma RTL '${lang}' no está en la lista de idiomas soportados`);
    }
  });
  
  // Validar timeouts
  if (config.testOptions.timeout < 1000) {
    errors.push('El timeout debe ser al menos 1000ms');
  }
  
  // Validar cobertura mínima
  if (config.ci.minCoverageThreshold < 0 || config.ci.minCoverageThreshold > 100) {
    errors.push('La cobertura mínima debe estar entre 0 y 100');
  }
  
  return errors;
}

// Función para cargar configuración desde variables de entorno
export function loadConfigFromEnv(): TestConfiguration {
  const env = process.env.NODE_ENV || 'development';
  
  switch (env) {
    case 'production':
      return defaultTestConfig;
    case 'development':
      return developmentConfig;
    case 'test':
      return ciConfig;
    default:
      return developmentConfig;
  }
}

// Exportar configuración actual
export const testConfig = loadConfigFromEnv();

// Validar configuración al cargar
const validationErrors = validateConfig(testConfig);
if (validationErrors.length > 0) {
  console.error('❌ Errores de configuración encontrados:');
  validationErrors.forEach(error => console.error(`  - ${error}`));
  throw new Error('Configuración de testing inválida');
}

console.log('✅ Configuración de testing cargada correctamente');
console.log(`🌐 Idioma por defecto: ${testConfig.defaultLanguage}`);
console.log(`📋 Idiomas soportados: ${testConfig.supportedLanguages.join(', ')}`);
console.log(`🔄 Idiomas RTL: ${testConfig.rtlLanguages.join(', ')}`);

/**
 * Configuración de Jest para el Sistema de Testing de Idiomas
 * Inventario Empresarial
 */

module.exports = {
  // Entorno de testing
  testEnvironment: 'jsdom',
  testEnvironmentOptions: {
    url: 'http://localhost',
    pretendToBeVisual: true,
    resources: 'usable'
  },

  // Archivos de prueba
  testMatch: [
    '<rootDir>/src/testing/**/*.test.{ts,tsx}',
    '<rootDir>/src/testing/**/*.spec.{ts,tsx}',
    '<rootDir>/src/**/__tests__/**/*.{ts,tsx}',
    '<rootDir>/src/**/*.{test,spec}.{ts,tsx}'
  ],

  // Archivos a ignorar
  testPathIgnorePatterns: [
    '<rootDir>/node_modules/',
    '<rootDir>/dist/',
    '<rootDir>/build/',
    '<rootDir>/test-reports/',
    '<rootDir>/coverage/'
  ],

  // Configuración de módulos
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  
  // Mapeo de módulos para TypeScript
  moduleNameMapping: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '\\.(gif|ttf|eot|svg)$': '<rootDir>/src/__mocks__/fileMock.js'
  },

  // Configuración de TypeScript con Jest
  transform: {
    '^.+\\.(ts|tsx)$': ['ts-jest', {
      tsconfig: {
        target: 'ES2020',
        lib: ['DOM', 'DOM.Iterable', 'ES6'],
        allowJs: true,
        skipLibCheck: true,
        esModuleInterop: true,
        allowSyntheticDefaultImports: true,
        strict: true,
        forceConsistentCasingInFileNames: true,
        noFallthroughCasesInSwitch: true,
        module: 'esnext',
        moduleResolution: 'node',
        resolveJsonModule: true,
        isolatedModules: true,
        noEmit: true,
        jsx: 'react-jsx',
        baseUrl: '.',
        paths: {
          '@/*': ['src/*'],
          '@/components/*': ['src/components/*'],
          '@/i18n/*': ['src/i18n/*'],
          '@/testing/*': ['src/testing/*'],
          '@/utils/*': ['src/utils/*'],
          '@/types/*': ['src/types/*']
        }
      },
      isolatedModules: true
    }],
    '^.+\\.(js|jsx)$': 'babel-jest'
  },

  // Configuración de coverage
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!src/**/__tests__/**',
    '!src/testing/**',
    '!src/**/*.stories.{ts,tsx}',
    '!src/**/*.mock.{ts,tsx}',
    '!src/main.tsx',
    '!src/vite-env.d.ts'
  ],

  coverageDirectory: '<rootDir>/coverage',
  coverageReporters: [
    'text',
    'text-summary',
    'html',
    'json',
    'lcov',
    'cobertura'
  ],

  coverageThreshold: {
    global: {
      branches: 80,
      functions: 80,
      lines: 80,
      statements: 80
    },
    // Umbrales específicos para código de i18n
    './src/i18n/': {
      branches: 95,
      functions: 95,
      lines: 95,
      statements: 95
    },
    './src/testing/i18n/': {
      branches: 90,
      functions: 90,
      lines: 90,
      statements: 90
    }
  },

  // Configuración de setup
  setupFilesAfterEnv: [
    '<rootDir>/src/testing/setupTests.ts'
  ],

  // Configuración de mocks
  clearMocks: true,
  restoreMocks: true,
  
  // Variables de entorno para tests
  testEnvironmentOptions: {
    customExportConditions: ['node', 'node-addons']
  },

  // Configuración de watch
  watchPathIgnorePatterns: [
    '<rootDir>/node_modules/',
    '<rootDir>/coverage/',
    '<rootDir>/test-reports/',
    '<rootDir>/.git/'
  ],

  // Configuración de maxWorkers para tests de i18n
  maxWorkers: '50%',

  // Configuración de reporters
  reporters: [
    'default',
    ['jest-junit', {
      outputDirectory: '<rootDir>/test-reports',
      outputName: 'junit.xml',
      suiteName: 'I18n Tests',
      addFileAttribute: 'true',
      addClassAttribute: 'true',
      includePendingSubtests: true,
      includeConsoleOutput: true
    }],
    ['jest-html-reporters', {
      publicPath: '<rootDir>/test-reports',
      filename: 'jest-report.html',
      expand: true,
      pageTitle: 'I18n Testing Report',
      hideIcon: false,
      logoImgPath: '',
      darkTheme: false,
      inlineAssets: true
    }]
  ],

  // Configuración específica para tests de i18n
  testTimeout: 30000,
  
  // Configuración de snapshot
  snapshotSerializers: [
    'enzyme-to-json/serializer'
  ],

  // Configuración de globals para TypeScript
  globals: {
    'ts-jest': {
      useESM: true,
      tsconfig: {
        esModuleInterop: true,
        allowSyntheticDefaultImports: true
      }
    }
  },

  // Configuración experimental
  experimentalVm: {
    memoryLimit: 512
  }
};

// Configuración específica para tests de idiomas
const i18nConfig = {
  // Aumentar timeout para tests de idiomas
  testTimeout: 60000,
  
  // Configuración de reporters específicos
  reporters: [
    'default',
    ['<rootDir>/src/testing/i18n/reporting/JestI18nReporter.js', {
      languages: ['es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru'],
      outputDir: '<rootDir>/test-reports/i18n',
      formats: ['html', 'json', 'junit']
    }]
  ],

  // Configuración de coverage específica para i18n
  collectCoverageFrom: [
    'src/i18n/**/*.{ts,tsx}',
    'src/testing/i18n/**/*.{ts,tsx}',
    '!src/**/*.d.ts',
    '!**/node_modules/**',
    '!**/coverage/**'
  ],

  coverageThreshold: {
    global: {
      branches: 95,
      functions: 95,
      lines: 95,
      statements: 95
    },
    './src/i18n/': {
      branches: 98,
      functions: 98,
      lines: 98,
      statements: 98
    }
  },

  // Configuración de setup específica para i18n
  setupFilesAfterEnv: [
    '<rootDir>/src/testing/i18n/setupTests.ts',
    '<rootDir>/src/testing/setupTests.ts'
  ],

  // Variables de entorno específicas
  testEnvironmentOptions: {
    url: 'http://localhost:3000',
    customExportConditions: ['node', 'node-addons'],
    i18n: {
      defaultLocale: 'es',
      locales: ['es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru'],
      rtlLanguages: ['ar', 'he', 'fa']
    }
  }
};

// Exportar configuración
module.exports = {
  ...module.exports,
  ...i18nConfig,
  
  // Sobrescribir configuraciones específicas
  testMatch: [
    '<rootDir>/src/testing/**/*.test.{ts,tsx}',
    '<rootDir>/src/testing/**/*.spec.{ts,tsx}',
    '<rootDir>/src/i18n/**/*.test.{ts,tsx}',
    '<rootDir>/src/i18n/**/*.spec.{ts,tsx}',
    '<rootDir>/src/**/__tests__/**/*.{ts,tsx}',
    '<rootDir>/src/**/*.{test,spec}.{ts,tsx}'
  ],

  // Mapeo de módulos específico para i18n
  moduleNameMapping: {
    ...module.exports.moduleNameMapping,
    '^@/i18n/(.*)$': '<rootDir>/src/i18n/$1',
    '^@/testing/(.*)$': '<rootDir>/src/testing/$1',
    'i18next': '<rootDir>/src/__mocks__/i18next.ts',
    'react-i18next': '<rootDir>/src/__mocks__/react-i18next.ts'
  }
};

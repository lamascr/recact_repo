/**
 * Configuración de Setup para Tests del Sistema de Idiomas
 * Inventario Empresarial
 */

import '@testing-library/jest-dom';

// Mock de IntersectionObserver
global.IntersectionObserver = class IntersectionObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
};

// Mock de ResizeObserver
global.ResizeObserver = class ResizeObserver {
  constructor() {}
  disconnect() {}
  observe() {}
  unobserve() {}
};

// Mock de window.matchMedia
Object.defineProperty(window, 'matchMedia', {
  writable: true,
  value: jest.fn().mockImplementation(query => ({
    matches: false,
    media: query,
    onchange: null,
    addListener: jest.fn(), // deprecated
    removeListener: jest.fn(), // deprecated
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
    dispatchEvent: jest.fn(),
  })),
});

// Mock de window.requestAnimationFrame
global.requestAnimationFrame = (callback: FrameRequestCallback) => {
  return setTimeout(callback, 0);
};

global.cancelAnimationFrame = (id: number) => {
  clearTimeout(id);
};

// Mock de URL.createObjectURL
global.URL.createObjectURL = jest.fn();
global.URL.revokeObjectURL = jest.fn();

// Configuración de consola para tests
const originalConsoleError = console.error;
const originalConsoleWarn = console.warn;

beforeAll(() => {
  // Suprimir warnings y errores conocidos durante tests
  console.error = (...args) => {
    if (
      typeof args[0] === 'string' &&
      (args[0].includes('Warning:') ||
       args[0].includes('ReactDOM.render is no longer supported') ||
       args[0].includes('Not implemented: HTMLFormElement.prototype.submit'))
    ) {
      return;
    }
    originalConsoleError(...args);
  };

  console.warn = (...args) => {
    if (
      typeof args[0] === 'string' &&
      (args[0].includes('ReactDOM.render') ||
       args[0].includes('componentWillReceiveProps'))
    ) {
      return;
    }
    originalConsoleWarn(...args);
  };
});

// Configuración de variables de entorno para tests
process.env.NODE_ENV = 'test';
process.env.CI = 'true';
process.env.LANGUAGE = 'es';

// Configuración de timeouts
jest.setTimeout(30000);

// Limpieza después de cada test
afterEach(() => {
  jest.clearAllMocks();
  document.body.innerHTML = '';
  document.head.innerHTML = '';
});

// Configuración global para tests de i18n
global.testConfig = {
  defaultLanguage: 'es',
  supportedLanguages: ['es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru'],
  rtlLanguages: ['ar', 'he', 'fa'],
  testOptions: {
    timeout: 10000,
    retries: 1,
    parallel: false
  }
};

// Utilidades para tests
global.renderWithProviders = (ui: React.ReactElement, options = {}) => {
  const { locale = 'es', ...renderOptions } = options;
  
  // Mock de i18next
  const i18nMock = {
    changeLanguage: jest.fn().mockResolvedValue(locale),
    exists: jest.fn(),
    getFixedT: jest.fn(),
    init: jest.fn().mockResolvedValue(true),
    language: locale,
    languages: [locale],
    loadLanguages: jest.fn(),
    loadNamespaces: jest.fn(),
    t: jest.fn((key: string, options?: any) => {
      // Mock básico de traducción
      const translations: Record<string, Record<string, string>> = {
        es: {
          'common.welcome': 'Bienvenido',
          'common.logout': 'Cerrar sesión',
          'dashboard.title': 'Dashboard',
          'forms.submit': 'Enviar',
          'validation.required': 'Este campo es obligatorio',
          'cart.empty': 'El carrito está vacío',
          'cart.add_items': 'Agregar productos'
        },
        en: {
          'common.welcome': 'Welcome',
          'common.logout': 'Logout',
          'dashboard.title': 'Dashboard',
          'forms.submit': 'Submit',
          'validation.required': 'This field is required',
          'cart.empty': 'Cart is empty',
          'cart.add_items': 'Add products'
        },
        ar: {
          'common.welcome': 'مرحباً',
          'common.logout': 'تسجيل الخروج',
          'dashboard.title': 'لوحة التحكم',
          'forms.submit': 'إرسال',
          'validation.required': 'هذا الحقل مطلوب',
          'cart.empty': 'السلة فارغة',
          'cart.add_items': 'إضافة منتجات'
        }
      };

      return translations[locale]?.[key] || key;
    }),
    use: jest.fn(),
    options: {
      defaultLocale: 'es',
      locales: ['es', 'en', 'fr', 'de', 'it', 'pt', 'zh', 'ja', 'ar', 'he', 'fa', 'ru']
    }
  };

  const { rerender, ...result } = render(ui, {
    wrapper: ({ children }) => (
      <I18nextProvider i18n={i18nMock}>
        {children}
      </I18nextProvider>
    ),
    ...renderOptions
  });

  return {
    rerender: (rerenderUi: React.ReactElement) =>
      rerender(rerenderUi),
    ...result,
    i18n: i18nMock
  };
};

// Utilidad para simular cambio de idioma
global.simulateLanguageChange = (newLanguage: string) => {
  // Mock del cambio de idioma
  Object.defineProperty(window, 'navigator', {
    value: {
      ...window.navigator,
      language: newLanguage,
      languages: [newLanguage]
    },
    writable: true
  });

  // Mock de localStorage
  const localStorageMock = {
    getItem: jest.fn().mockReturnValue(newLanguage),
    setItem: jest.fn(),
    clear: jest.fn(),
    removeItem: jest.fn(),
  };
  Object.defineProperty(window, 'localStorage', {
    value: localStorageMock
  });
};

// Utilidad para tests RTL
global.setupRTLEnvironment = () => {
  // Configurar dirección RTL
  document.documentElement.dir = 'rtl';
  document.documentElement.lang = 'ar';
  
  // Mock de CSS para RTL
  const style = document.createElement('style');
  style.textContent = `
    [dir="rtl"] {
      direction: rtl;
      text-align: right;
    }
    
    [dir="rtl"] .mirror {
      transform: scaleX(-1);
    }
  `;
  document.head.appendChild(style);
};

// Utilidad para limpiar entorno RTL
global.cleanupRTLEnvironment = () => {
  document.documentElement.dir = 'ltr';
  document.documentElement.lang = 'es';
};

// Configuración para tests de performance
global.measurePerformance = async (fn: () => Promise<any>) => {
  const start = performance.now();
  const result = await fn();
  const end = performance.now();
  
  return {
    result,
    duration: end - start
  };
};

// Mock de fetch para tests de idiomas
global.fetch = jest.fn().mockImplementation((url) => {
  if (url.includes('/locales/')) {
    return Promise.resolve({
      ok: true,
      json: () => Promise.resolve({})
    });
  }
  return Promise.reject(new Error('Network error'));
});

// Extender expect para tests de i18n
expect.extend({
  toBeTranslated(received: string, expectedKey: string, locale: string) {
    const pass = received === expectedKey;
    
    if (pass) {
      return {
        message: () =>
          `expected "${received}" not to be key "${expectedKey}"`,
        pass: true,
      };
    } else {
      return {
        message: () =>
          `expected "${received}" to be translated as "${expectedKey}" in ${locale}`,
        pass: false,
      };
    }
  },

  toHaveRTLSupport(received: HTMLElement) {
    const style = window.getComputedStyle(received);
    const hasRTLSupport = style.direction === 'rtl' || received.closest('[dir="rtl"]');
    
    return {
      message: () =>
        `expected element to have RTL support`,
      pass: hasRTLSupport,
    };
  },

  toBeValidLocaleFormat(received: string, locale: string) {
    // Validación básica de formatos regionales
    const localeFormats: Record<string, RegExp> = {
      'es': /^[\d.,\s]+$/,
      'en': /^[\d,.]+$/,
      'fr': /^[\d\s,]+$/,
      'de': /^[\d.,\s]+$/,
      'ar': /^[\d٬٫]+$/,
      'zh': /^[\d,]+$/
    };

    const format = localeFormats[locale];
    const pass = format ? format.test(received) : true;

    return {
      message: () =>
        `expected "${received}" to match ${locale} locale format`,
      pass,
    };
  }
});

// Configuración de limpieza global
afterAll(() => {
  // Limpiar todos los mocks
  jest.clearAllMocks();
  
  // Restaurar console
  console.error = originalConsoleError;
  console.warn = originalConsoleWarn;
  
  // Limpiar timeouts globales
  jest.clearAllTimers();
});

// Exportar utilidades para uso en tests
export { renderWithProviders, simulateLanguageChange, setupRTLEnvironment, cleanupRTLEnvironment, measurePerformance };

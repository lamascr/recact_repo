import i18n from 'i18next';
import { initReactI18next } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';
import Backend from 'i18next-http-backend';

// Idiomas soportados con códigos RTL
export const SUPPORTED_LANGUAGES = {
  es: 'Español',
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  pt: 'Português',
  zh: '中文',
  ja: '日本語',
  ar: 'العربية', // Árabe
  he: 'עברית', // Hebreo
  fa: 'فارسی', // Persa
  ru: 'Русский', // Ruso
} as const;

export type SupportedLanguage = keyof typeof SUPPORTED_LANGUAGES;

// Idiomas RTL
export const RTL_LANGUAGES = ['ar', 'he', 'fa'] as const;
export type RTL_Language = typeof RTL_LANGUAGES[number];

// Información detallada de idiomas
export const LANGUAGE_INFO = {
  es: { 
    name: 'Español', 
    nativeName: 'Español', 
    flag: '🇪🇸',
    rtl: false,
    dateFormat: 'dd/MM/yyyy',
    numberFormat: 'es-ES'
  },
  en: { 
    name: 'English', 
    nativeName: 'English', 
    flag: '🇺🇸',
    rtl: false,
    dateFormat: 'MM/dd/yyyy',
    numberFormat: 'en-US'
  },
  fr: { 
    name: 'French', 
    nativeName: 'Français', 
    flag: '🇫🇷',
    rtl: false,
    dateFormat: 'dd/MM/yyyy',
    numberFormat: 'fr-FR'
  },
  de: { 
    name: 'German', 
    nativeName: 'Deutsch', 
    flag: '🇩🇪',
    rtl: false,
    dateFormat: 'dd.MM.yyyy',
    numberFormat: 'de-DE'
  },
  it: { 
    name: 'Italian', 
    nativeName: 'Italiano', 
    flag: '🇮🇹',
    rtl: false,
    dateFormat: 'dd/MM/yyyy',
    numberFormat: 'it-IT'
  },
  pt: { 
    name: 'Portuguese', 
    nativeName: 'Português', 
    flag: '🇵🇹',
    rtl: false,
    dateFormat: 'dd/MM/yyyy',
    numberFormat: 'pt-PT'
  },
  zh: { 
    name: 'Chinese', 
    nativeName: '中文', 
    flag: '🇨🇳',
    rtl: false,
    dateFormat: 'yyyy/MM/dd',
    numberFormat: 'zh-CN'
  },
  ja: { 
    name: 'Japanese', 
    nativeName: '日本語', 
    flag: '🇯🇵',
    rtl: false,
    dateFormat: 'yyyy/MM/dd',
    numberFormat: 'ja-JP'
  },
  ar: { 
    name: 'Arabic', 
    nativeName: 'العربية', 
    flag: '🇸🇦',
    rtl: true,
    dateFormat: 'dd/MM/yyyy',
    numberFormat: 'ar-SA'
  },
  he: { 
    name: 'Hebrew', 
    nativeName: 'עברית', 
    flag: '🇮🇱',
    rtl: true,
    dateFormat: 'dd/MM/yyyy',
    numberFormat: 'he-IL'
  },
  fa: { 
    name: 'Persian', 
    nativeName: 'فارسی', 
    flag: '🇮🇷',
    rtl: true,
    dateFormat: 'yyyy/MM/dd',
    numberFormat: 'fa-IR'
  },
  ru: { 
    name: 'Russian', 
    nativeName: 'Русский', 
    flag: '🇷🇺',
    rtl: false,
    dateFormat: 'dd.MM.yyyy',
    numberFormat: 'ru-RU'
  },
} as const;

// Función para verificar si un idioma es RTL
export const isRTLLanguage = (language: string): boolean => {
  return RTL_LANGUAGES.includes(language as RTL_Language);
};

// Obtener información del idioma
export const getLanguageInfo = (language: string) => {
  return LANGUAGE_INFO[language as SupportedLanguage] || LANGUAGE_INFO.es;
};

// Namespaces disponibles
export const I18N_NAMESPACES = {
  common: 'common',           // Elementos comunes de la aplicación
  navigation: 'navigation',   // Elementos de navegación
  forms: 'forms',             // Formularios y campos
  validation: 'validation',   // Mensajes de validación
  ui: 'ui',                   // Componentes de interfaz
  inventory: 'inventory',     // Inventario
  reports: 'reports',         // Reportes
  settings: 'settings',       // Configuración
  auth: 'auth',              // Autenticación
  alerts: 'alerts',          // Alertas
  units: 'units',            // Unidades de medida
  dashboard: 'dashboard',    // Dashboard
  mobile: 'mobile',          // Funciones móviles
  errors: 'errors',          // Mensajes de error
  warnings: 'warnings',      // Mensajes de advertencia
  success: 'success',        // Mensajes de éxito
} as const;

export type I18NNamespace = typeof I18N_NAMESPACES[keyof typeof I18N_NAMESPACES];

// Configuración de carga lazy de namespaces
export const LAZY_LOADED_NAMESPACES = [
  I18N_NAMESPACES.dashboard,
  I18N_NAMESPACES.inventory,
  I18N_NAMESPACES.reports,
  I18N_NAMESPACES.mobile,
];

// Configuración de i18next
const initConfig = {
  fallbackLng: 'es' as SupportedLanguage,
  debug: false,
  
  supportedLngs: Object.keys(SUPPORTED_LANGUAGES),
  
  // Detección automática mejorada
  detection: {
    order: ['localStorage', 'navigator', 'htmlTag', 'path', 'subdomain'],
    caches: ['localStorage'],
    lookupLocalStorage: 'i18nextLng',
    lookupFromPathIndex: 0,
    lookupFromSubdomainIndex: 0,
    excludeCacheFor: ['cimode'],
    checkWhitelist: true,
  },

  interpolation: {
    escapeValue: false,
    formatSeparator: ',',
    format: (value: any, format: string, lng: string) => {
      if (format === 'number') {
        return new Intl.NumberFormat(lng).format(value);
      }
      if (format === 'currency') {
        return new Intl.NumberFormat(lng, {
          style: 'currency',
          currency: getLanguageInfo(lng).numberFormat.split('-')[1] || 'EUR'
        }).format(value);
      }
      if (format === 'date') {
        return new Intl.DateTimeFormat(lng, {
          dateStyle: 'medium',
          timeStyle: 'short'
        }).format(new Date(value));
      }
      return value;
    },
  },

  // Configuración específica para React
  react: {
    useSuspense: false,
    bindI18n: 'languageChanged',
    bindI18nStore: 'added removed',
    transEmptyNodeValue: '',
    transSupportBasicHtmlNodes: true,
    transKeepBasicHtmlNodesFor: ['br', 'strong', 'i', 'em', 'p'],
    transDoNotPipeAttribute: true,
  },

  // Backend para carga lazy de traducciones
  backend: {
    loadPath: '/i18n/locales/{{lng}}/{{ns}}.json',
    addPath: '/i18n/locales/{{lng}}/{{ns}}.json',
    allowMultiLoading: true,
    crossDomain: false,
    withCredentials: false,
    requestOptions: {
      mode: 'cors',
      credentials: 'same-origin',
      cache: 'default',
    },
  },

  // Namespaces por defecto
  defaultNS: I18N_NAMESPACES.common,
  ns: Object.values(I18N_NAMESPACES),
  
  // Configuración de lazy loading
  partialBundledLanguages: false,
  saveMissing: true,
  saveMissingTo: 'current',
  missingKeyHandler: (lng: string, ns: string, key: string, fallbackValue: string) => {
    if (process.env.NODE_ENV === 'development') {
      console.warn(`i18n: Missing translation "${key}" in namespace "${ns}" for language "${lng}"`);
    }
  },
  
  // Configuración de cache
  saveLoading: true,
  load: 'languageOnly',
  
  // Configuración de preload
  preload: ['es', 'en'], // Preload de los idiomas principales
};

i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init(initConfig);

export default i18n;
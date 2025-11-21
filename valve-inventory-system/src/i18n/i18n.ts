import React from 'react';
import i18n from 'i18next';
import { initReactI18next, useTranslation } from 'react-i18next';
import LanguageDetector from 'i18next-browser-languagedetector';

// Configuración de idiomas soportados
export const SUPPORTED_LANGUAGES = {
  es: 'Español',
  en: 'English',
  fr: 'Français',
  de: 'Deutsch',
  it: 'Italiano',
  pt: 'Português',
  zh: '中文',
  ja: '日本語',
  ar: 'العربية',
  ru: 'Русский'
} as const;

export type SupportedLanguage = keyof typeof SUPPORTED_LANGUAGES;

// Namespaces disponibles
export const NAMESPACES = {
  common: 'common',
  navigation: 'navigation',
  forms: 'forms',
  validation: 'validation',
  messages: 'messages',
  dashboard: 'dashboard',
  inventory: 'inventory',
  valve: 'valve',
  analytics: 'analytics',
  settings: 'settings',
  auth: 'auth'
} as const;

export type Namespace = typeof NAMESPACES[keyof typeof NAMESPACES];

// Configuración del backend para lazy loading
const backendOptions = {
  loadPath: '/locales/{{lng}}/{{ns}}.json',
  addPath: '/locales/{{lng}}/{{ns}}.missing.json',
  allowMultiLoading: true,
  crossDomain: false,
  withCredentials: false,
  defaultVersion: '',
  overrideMimeType: false,
  requestOptions: {
    mode: 'cors',
    credentials: 'same-origin',
    cache: 'default'
  }
};

// Configuración de recursos locales por defecto (fallback)
const resources = {
  es: {
    [NAMESPACES.common]: {
      loading: 'Cargando...',
      error: 'Error',
      success: 'Éxito',
      cancel: 'Cancelar',
      confirm: 'Confirmar',
      save: 'Guardar',
      edit: 'Editar',
      delete: 'Eliminar',
      add: 'Agregar',
      search: 'Buscar',
      filter: 'Filtrar',
      sort: 'Ordenar',
      refresh: 'Actualizar',
      export: 'Exportar',
      import: 'Importar',
      close: 'Cerrar',
      open: 'Abrir',
      yes: 'Sí',
      no: 'No',
      ok: 'OK',
      back: 'Volver',
      next: 'Siguiente',
      previous: 'Anterior',
      home: 'Inicio',
      settings: 'Configuración',
      profile: 'Perfil',
      logout: 'Cerrar sesión',
      language: 'Idioma',
      theme: 'Tema'
    },
    [NAMESPACES.navigation]: {
      dashboard: 'Panel de Control',
      inventory: 'Inventario',
      valves: 'Válvulas',
      analytics: 'Análisis',
      reports: 'Informes',
      users: 'Usuarios',
      system: 'Sistema',
      help: 'Ayuda',
      documentation: 'Documentación'
    }
  }
};

// Configuración de i18n
const configuration = {
  fallbackLng: 'es',
  debug: import.meta.env.DEV,
  
  // Idiomas soportados
  supportedLngs: Object.keys(SUPPORTED_LANGUAGES),
  
  // Namespace por defecto
  defaultNS: NAMESPACES.common,
  
  // Namespaces disponibles
  ns: Object.values(NAMESPACES),
  
  // Configuración del detector de idioma
  detection: {
    order: [
      'querystring',
      'cookie', 
      'localStorage',
      'sessionStorage',
      'navigator',
      'htmlTag',
      'path',
      'subdomain'
    ],
    caches: ['localStorage', 'cookie'],
    excludeCacheFor: ['cimode'],
    lookupQuerystring: 'lng',
    lookupCookie: 'i18next',
    lookupLocalStorage: 'i18nextLng',
    lookupSessionStorage: 'i18nextLng'
  },
  
  // Backend para lazy loading
  backend: backendOptions,
  
  // Configuración de interpolación
  interpolation: {
    escapeValue: false
  },
  
  // Configuración de transducción
  react: {
    useSuspense: true,
    bindI18n: 'languageChanged loaded',
    bindI18nStore: 'added removed',
    transEmptyNodeValue: '',
    transSupportBasicHtmlNodes: true,
    transKeepBasicHtmlNodesFor: ['br', 'strong', 'i', 'em']
  },
  
  // Recursos por defecto
  resources
};

// Inicializar i18n
i18n
  .use(LanguageDetector)
  .use(initReactI18next)
  .init(configuration);

export default i18n;

// Función para cambiar idioma dinámicamente
export const changeLanguage = async (language: SupportedLanguage): Promise<void> => {
  try {
    await i18n.changeLanguage(language);
    // Guardar preferencia en localStorage
    localStorage.setItem('i18nextLng', language);
    document.documentElement.lang = language;
  } catch (error) {
    console.error('Error changing language:', error);
  }
};

// Función para obtener idioma actual
export const getCurrentLanguage = (): SupportedLanguage => {
  return i18n.language as SupportedLanguage;
};

// Función para cargar namespace específico
export const loadNamespace = async (namespace: Namespace): Promise<void> => {
  try {
    await i18n.loadNamespaces(namespace);
  } catch (error) {
    console.error(`Error loading namespace ${namespace}:`, error);
  }
};

// Hook personalizado para manejo de loading de traducciones
export const useTranslationWithLoading = () => {
  const { t, i18n } = useTranslation();
  const [isLoading, setIsLoading] = React.useState(false);
  
  const loadTranslation = React.useCallback(async (ns: Namespace) => {
    setIsLoading(true);
    try {
      await loadNamespace(ns);
    } finally {
      setIsLoading(false);
    }
  }, []);
  
  return { t, i18n, isLoading, loadTranslation };
};

export { i18n };
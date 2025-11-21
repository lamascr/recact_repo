import React from 'react';

// Exportaciones principales del sistema i18n
export {
  default as i18n,
  SUPPORTED_LANGUAGES,
  NAMESPACES,
  SupportedLanguage,
  Namespace,
  changeLanguage,
  getCurrentLanguage,
  loadNamespace
} from './i18n';

// Tipos TypeScript
export * from './types/i18n.types';

// Hooks personalizados
export {
  useTranslation,
  useLanguageSwitch,
  useI18nUtils,
  usePluralTranslation,
  useConditionalTranslation,
  useTranslationContext,
  useNamespaceLoader,
  useInterpolatedTranslation,
  Translation
} from './hooks/useTranslation';

// Componentes
export {
  LanguageSelector,
  useLanguageSelector,
  CompactLanguageSelector,
  withRTLSupport,
  useLocalizedFormatting
} from '../components/LanguageSelector';

// Utilidades adicionales
export const initializeI18n = async () => {
  // Esta función se puede llamar desde la aplicación principal
  // para inicializar recursos específicos o pre-cargar namespaces
  try {
    // Pre-cargar el namespace común para mejor rendimiento
    await loadNamespace(NAMESPACES.common);
    await loadNamespace(NAMESPACES.navigation);
    
    // Configurar el idioma del documento
    const currentLanguage = getCurrentLanguage();
    document.documentElement.lang = currentLanguage;
    
    // Aplicar soporte RTL para idiomas apropiados
    const rtlLanguages = ['ar', 'he', 'fa'];
    document.documentElement.dir = rtlLanguages.includes(currentLanguage) ? 'rtl' : 'ltr';
    
    console.log(`i18n initialized with language: ${currentLanguage}`);
  } catch (error) {
    console.error('Failed to initialize i18n:', error);
  }
};

// Utilidades de validación
export const validateTranslations = (resources: any) => {
  const missingTranslations: string[] = [];
  const invalidReferences: string[] = [];
  const unusedTranslations: string[] = [];
  
  // Aquí se podría implementar validación más avanzada
  // comparando las traducciones entre idiomas
  
  return {
    isValid: missingTranslations.length === 0,
    missingTranslations,
    invalidReferences,
    unusedTranslations
  };
};

// Configuración por defecto
export const DEFAULT_I18N_CONFIG = {
  fallbackLng: 'es',
  supportedLngs: Object.keys(SUPPORTED_LANGUAGES),
  defaultNS: NAMESPACES.common,
  namespaces: Object.values(NAMESPACES)
};

// Constantes útiles
export const RTL_LANGUAGES: SupportedLanguage[] = ['ar', 'he', 'fa'];
export const LANGUAGES_WITH_NUMBERS: SupportedLanguage[] = [
  'ar', 'fa', 'ur', 'he'
];

// Detectar si un idioma es RTL
export const isRTLLanguage = (language?: SupportedLanguage): boolean => {
  const lang = language || getCurrentLanguage();
  return RTL_LANGUAGES.includes(lang);
};

// Obtener información del idioma
export const getLanguageInfo = (language?: SupportedLanguage) => {
  const lang = language || getCurrentLanguage();
  return {
    code: lang,
    name: SUPPORTED_LANGUAGES[lang],
    nativeName: SUPPORTED_LANGUAGES[lang],
    direction: isRTLLanguage(lang) ? 'rtl' : 'ltr',
    isRTL: isRTLLanguage(lang)
  };
};

// Utilidades de formateo localizadas
export const formatLocalizedValue = (
  value: number | Date,
  type: 'number' | 'date' | 'currency' | 'relative',
  language?: SupportedLanguage,
  options?: any
) => {
  const lang = language || getCurrentLanguage();
  
  switch (type) {
    case 'number':
      return new Intl.NumberFormat(lang, options).format(value as number);
    case 'date':
      return new Intl.DateTimeFormat(lang, options).format(value as Date);
    case 'currency':
      return new Intl.NumberFormat(lang, {
        style: 'currency',
        currency: options?.currency || 'USD'
      }).format(value as number);
    case 'relative':
      return new Intl.RelativeTimeFormat(lang, { numeric: 'auto' })
        .format(value as number, options?.unit || 'day');
    default:
      return String(value);
  }
};

// Hook para detección automática de idioma del navegador
export const useBrowserLanguage = () => {
  const [browserLanguage, setBrowserLanguage] = React.useState<string>('');
  
  React.useEffect(() => {
    // Detectar idioma del navegador
    const detectedLang = navigator.language || navigator.languages?.[0] || 'es';
    setBrowserLanguage(detectedLang.split('-')[0]); // Obtener solo el código de idioma
  }, []);
  
  const isSupported = (lang?: string) => {
    return lang && Object.keys(SUPPORTED_LANGUAGES).includes(lang);
  };
  
  const getSupportedLanguage = (preferredLang?: string) => {
    const lang = preferredLang || browserLanguage;
    return isSupported(lang) ? lang as SupportedLanguage : 'es';
  };
  
  return {
    browserLanguage,
    isSupported,
    getSupportedLanguage
  };
};

// Configuración para desarrollo
export const I18N_DEBUG = import.meta.env.DEV;

// Exportar todo como módulo por defecto
export default {
  i18n,
  SUPPORTED_LANGUAGES,
  NAMESPACES,
  useTranslation,
  changeLanguage,
  getCurrentLanguage,
  LanguageSelector,
  isRTLLanguage,
  getLanguageInfo,
  formatLocalizedValue,
  initializeI18n,
  DEFAULT_I18N_CONFIG
};
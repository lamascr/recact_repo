// Exportaciones principales
export { 
  SUPPORTED_LANGUAGES, 
  LANGUAGE_INFO, 
  RTL_LANGUAGES, 
  I18N_NAMESPACES,
  LAZY_LOADED_NAMESPACES,
  type SupportedLanguage,
  type RTL_Language,
  type I18NNamespace,
  isRTLLanguage,
  getLanguageInfo,
} from './config';

// Exportaciones de hooks
export { 
  useTranslation,
  useCommonTranslation,
  useNavigationTranslation,
  useFormsTranslation,
  useValidationTranslation,
  useUITranslation,
  useInventoryTranslation,
  useReportsTranslation,
  useSettingsTranslation,
  useAuthTranslation,
  useAlertsTranslation,
  useUnitsTranslation,
  useDashboardTranslation,
  useMobileTranslation,
  useErrorsTranslation,
  useWarningsTranslation,
  useSuccessTranslation,
} from './hooks/useTranslation';

// Exportaciones del contexto
export { 
  I18nProvider,
  useI18nContext,
} from './contexts/I18nContext';

// Exportaciones de tipos
export * from './types/i18n.types';

// Configuración por defecto de i18next
import i18n from 'i18next';

// Re-exportar instancia configurada
export { i18n };

// Funciones de utilidad
export const changeLanguage = async (language: SupportedLanguage) => {
  return i18n.changeLanguage(language);
};

export const preloadNamespace = async (namespace: I18NNamespace) => {
  return i18n.loadNamespaces(namespace);
};

export const isCurrentLanguage = (language: SupportedLanguage): boolean => {
  return i18n.language === language;
};

export const getCurrentLanguage = (): SupportedLanguage => {
  return i18n.language as SupportedLanguage;
};

export const getAvailableLanguages = (): SupportedLanguage[] => {
  return Object.keys(SUPPORTED_LANGUAGES) as SupportedLanguage[];
};

// Constantes útiles
export const DEFAULT_LANGUAGE: SupportedLanguage = 'es';
export const FALLBACK_LANGUAGE: SupportedLanguage = 'es';

// Lazy loading helpers
export const loadNamespace = (namespace: I18NNamespace, language?: SupportedLanguage) => {
  return i18n.loadNamespaces(namespace, language);
};

// Formateo helpers
export const formatWithTranslation = (
  key: string, 
  value: any, 
  options?: any
): string => {
  return i18n.t(key, { ...options, defaultValue: value });
};

// Development helpers (solo en desarrollo)
export const debugTranslations = () => {
  if (process.env.NODE_ENV === 'development') {
    console.log('Available languages:', getAvailableLanguages());
    console.log('Current language:', getCurrentLanguage());
    console.log('Loaded namespaces:', i18n.store.data);
  }
};

// Exportación por defecto de la instancia configurada
export default i18n;
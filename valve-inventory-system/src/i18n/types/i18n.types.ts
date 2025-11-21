// Tipos para el sistema i18n

import { SupportedLanguage, Namespace } from './i18n';

// Tipos de recursos de traducción
export interface TranslationResource {
  [key: string]: string | TranslationResource;
}

// Estructura completa de traducciones para un idioma
export interface LanguageResources {
  [namespace: string]: TranslationResource;
}

// Todos los recursos de traducción
export interface Resources {
  [language in SupportedLanguage]?: LanguageResources;
}

// Opciones de configuración para el traductor
export interface TranslatorOptions {
  fallbackLanguage?: SupportedLanguage;
  namespaces?: Namespace[];
  interpolationOptions?: {
    escapeValue?: boolean;
    format?: string;
    formatSeparator?: string;
    escapedPrefix?: string;
  };
}

// Resultado de traducción con metadatos
export interface TranslationResult {
  text: string;
  key: string;
  language: SupportedLanguage;
  namespace: Namespace;
  exists: boolean;
}

// Configuración de detección de idioma
export interface LanguageDetectionConfig {
  order: Array<'querystring' | 'cookie' | 'localStorage' | 'sessionStorage' | 'navigator' | 'htmlTag' | 'path' | 'subdomain'>;
  caches: string[];
  excludeCacheFor: string[];
  lookupQuerystring?: string;
  lookupCookie?: string;
  lookupLocalStorage?: string;
  lookupSessionStorage?: string;
}

// Hook de traducción extendido
export interface UseTranslationHook {
  t: (key: string, options?: any) => string;
  i18n: any;
  language: SupportedLanguage;
  languages: SupportedLanguage[];
  ready: boolean;
  loadedNamespaces: Namespace[];
}

// Configuración de namespace dinámico
export interface NamespaceConfig {
  namespace: Namespace;
  resources?: TranslationResource;
  lazy?: boolean;
  preload?: SupportedLanguage[];
}

// Evento de cambio de idioma
export interface LanguageChangeEvent {
  language: SupportedLanguage;
  previousLanguage?: SupportedLanguage;
  resources: LanguageResources;
}

// Error de traducción
export interface TranslationError extends Error {
  key: string;
  namespace: Namespace;
  language: SupportedLanguage;
  code: 'MISSING_TRANSLATION' | 'INVALID_LANGUAGE' | 'INVALID_NAMESPACE' | 'LOAD_FAILED';
}

// Configuración de interpolación
export interface InterpolationOptions {
  escapeValue?: boolean;
  format?: string;
  formatSeparator?: string;
  escapedPrefix?: string;
  escapeDisallowedInReact?: boolean;
}

// Configuración de pluralización
export interface PluralOptions {
  count: number;
  ordinal?: boolean;
}

// Resultado de validación de traducciones
export interface ValidationResult {
  isValid: boolean;
  missingTranslations: string[];
  invalidReferences: string[];
  unusedTranslations: string[];
}

// Estado del sistema de traducciones
export interface TranslationState {
  currentLanguage: SupportedLanguage;
  availableLanguages: SupportedLanguage[];
  loading: boolean;
  error: TranslationError | null;
  loadedNamespaces: Namespace[];
}

// Funciones utilitarias para el sistema i18n
export interface I18nUtils {
  // Utilidades de idioma
  formatNumber: (value: number, language?: SupportedLanguage) => string;
  formatDate: (date: Date, language?: SupportedLanguage, options?: Intl.DateTimeFormatOptions) => string;
  formatCurrency: (amount: number, currency: string, language?: SupportedLanguage) => string;
  formatRelativeTime: (value: number, unit: Intl.RelativeTimeFormatUnit, language?: SupportedLanguage) => string;
  
  // Utilidades de traducción
  exists: (key: string, language?: SupportedLanguage) => boolean;
  getTranslation: (key: string, options?: any, language?: SupportedLanguage) => TranslationResult;
  validateTranslations: (resources: Resources) => ValidationResult;
  
  // Utilidades de navegación
  isRTL: (language?: SupportedLanguage) => boolean;
  getLanguageDirection: (language?: SupportedLanguage) => 'ltr' | 'rtl';
  getLanguageCode: (language: SupportedLanguage) => string;
}

// Configuración completa del sistema i18n
export interface I18nConfig {
  supportedLanguages: typeof SUPPORTED_LANGUAGES;
  defaultLanguage: SupportedLanguage;
  detection: LanguageDetectionConfig;
  backend: {
    loadPath: string;
    addPath?: string;
    requestOptions?: any;
  };
  react: {
    useSuspense?: boolean;
    bindI18n?: string;
    transEmptyNodeValue?: string;
  };
}

// Props para componentes de traducción
export interface TranslationProps {
  i18nKey: string;
  namespace?: Namespace;
  fallback?: string;
  count?: number;
  context?: string;
  replace?: Record<string, string>;
  children?: React.ReactNode;
}

// Componente de traducción condicional
export interface ConditionalTranslationProps extends TranslationProps {
  show: boolean;
  mode?: 'hide' | 'replace' | 'empty';
}

// Configuración de lazy loading
export interface LazyLoadingConfig {
  enabled: boolean;
  preloadLanguages?: SupportedLanguage[];
  fallbackLanguage: SupportedLanguage;
  onLoad?: (namespace: Namespace, language: SupportedLanguage) => void;
  onError?: (namespace: Namespace, language: SupportedLanguage, error: Error) => void;
}

// Configuración de cache
export interface CacheConfig {
  enabled: boolean;
  ttl: number; // Time to live in milliseconds
  maxSize: number; // Maximum number of cached translations
  storage: 'local' | 'session' | 'memory';
}
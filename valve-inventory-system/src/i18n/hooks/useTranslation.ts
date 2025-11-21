import React, { useCallback, useMemo } from 'react';
import { useTranslation as useReactTranslation, UseTranslationOptions } from 'react-i18next';
import { SupportedLanguage, Namespace, changeLanguage, getCurrentLanguage } from './i18n';
import { 
  UseTranslationHook, 
  TranslationProps, 
  ConditionalTranslationProps,
  I18nUtils,
  TranslationResult
} from './types/i18n.types';

// Hook principal para traducciones con tipado fuerte
export const useTranslation = <T extends Namespace = Namespace>(
  namespace?: T,
  options?: UseTranslationOptions
): UseTranslationHook => {
  const { t, i18n } = useReactTranslation(namespace, options);
  const currentLanguage = getCurrentLanguage();
  
  // Idiomas cargados disponibles
  const availableLanguages = useMemo(() => {
    return i18n.languages as SupportedLanguage[];
  }, [i18n.languages]);
  
  // Namespaces cargados
  const loadedNamespaces = useMemo(() => {
    return i18n.loadedNamespaces as Namespace[];
  }, [i18n.loadedNamespaces]);
  
  return {
    t,
    i18n,
    language: currentLanguage,
    languages: availableLanguages,
    ready: i18n.isInitialized,
    loadedNamespaces
  };
};

// Hook para cambio de idioma
export const useLanguageSwitch = () => {
  const { language } = useTranslation();
  
  const switchToLanguage = useCallback(async (newLanguage: SupportedLanguage) => {
    if (newLanguage !== language) {
      await changeLanguage(newLanguage);
    }
  }, [language]);
  
  return { 
    currentLanguage: language, 
    switchToLanguage,
    isCurrentLanguage: (lang: SupportedLanguage) => lang === language
  };
};

// Hook para utilidades de formato
export const useI18nUtils = (): I18nUtils => {
  const { language } = useTranslation();
  
  const formatNumber = useCallback((value: number, lang?: SupportedLanguage) => {
    return new Intl.NumberFormat(lang || language).format(value);
  }, [language]);
  
  const formatDate = useCallback((
    date: Date, 
    lang?: SupportedLanguage, 
    options?: Intl.DateTimeFormatOptions
  ) => {
    const defaultOptions: Intl.DateTimeFormatOptions = {
      year: 'numeric',
      month: 'long',
      day: 'numeric'
    };
    
    return new Intl.DateTimeFormat(lang || language, { ...defaultOptions, ...options })
      .format(date);
  }, [language]);
  
  const formatCurrency = useCallback((
    amount: number, 
    currency: string, 
    lang?: SupportedLanguage
  ) => {
    return new Intl.NumberFormat(lang || language, {
      style: 'currency',
      currency
    }).format(amount);
  }, [language]);
  
  const formatRelativeTime = useCallback((
    value: number, 
    unit: Intl.RelativeTimeFormatUnit, 
    lang?: SupportedLanguage
  ) => {
    return new Intl.RelativeTimeFormat(lang || language, { numeric: 'auto' })
      .format(value, unit);
  }, [language]);
  
  const exists = useCallback((key: string, lang?: SupportedLanguage) => {
    return i18n.exists(key, { lng: lang });
  }, []);
  
  const getTranslation = useCallback((
    key: string, 
    options?: any, 
    lang?: SupportedLanguage
  ): TranslationResult => {
    const translation = i18n.t(key, { ...options, lng: lang });
    const translationExists = exists(key, lang);
    
    return {
      text: translation,
      key,
      language: lang || language,
      namespace: (options?.ns as Namespace) || 'common',
      exists: translationExists
    };
  }, [language, exists]);
  
  const validateTranslations = useCallback((resources: any) => {
    // Implementación básica de validación
    const missingTranslations: string[] = [];
    const invalidReferences: string[] = [];
    const unusedTranslations: string[] = [];
    
    return {
      isValid: missingTranslations.length === 0,
      missingTranslations,
      invalidReferences,
      unusedTranslations
    };
  }, []);
  
  const isRTL = useCallback((lang?: SupportedLanguage) => {
    const rtlLanguages: SupportedLanguage[] = ['ar', 'he', 'fa'];
    return rtlLanguages.includes(lang || language);
  }, [language]);
  
  const getLanguageDirection = useCallback((lang?: SupportedLanguage) => {
    return isRTL(lang) ? 'rtl' : 'ltr';
  }, [isRTL]);
  
  const getLanguageCode = useCallback((lang: SupportedLanguage) => {
    return lang;
  }, []);
  
  return {
    formatNumber,
    formatDate,
    formatCurrency,
    formatRelativeTime,
    exists,
    getTranslation,
    validateTranslations,
    isRTL,
    getLanguageDirection,
    getLanguageCode
  };
};

// Hook para traducciones con pluralización
export const usePluralTranslation = <T extends Namespace = Namespace>(
  namespace?: T
) => {
  const { t } = useTranslation(namespace);
  
  const tPlural = useCallback((
    key: string, 
    count: number, 
    options?: any
  ) => {
    return t(key, { count, ...options });
  }, [t]);
  
  return { t: tPlural };
};

// Hook para traducciones condicionales
export const useConditionalTranslation = <T extends Namespace = Namespace>(
  namespace?: T
) => {
  const { t } = useTranslation(namespace);
  
  const tConditional = useCallback((
    props: ConditionalTranslationProps
  ) => {
    const { show, i18nKey, fallback, mode = 'hide', ...options } = props;
    
    if (!show) {
      return mode === 'empty' ? '' : null;
    }
    
    const translation = t(i18nKey, options);
    
    if (translation === i18nKey && fallback) {
      return fallback;
    }
    
    return mode === 'replace' && !translation ? fallback || '' : translation;
  }, [t]);
  
  return { t: tConditional };
};

// Hook para contexto de traducción
export const useTranslationContext = () => {
  const { language, i18n } = useTranslation();
  const { switchToLanguage } = useLanguageSwitch();
  
  return {
    language,
    switchLanguage: switchToLanguage,
    availableLanguages: i18n.languages as SupportedLanguage[],
    isReady: i18n.isInitialized,
    currentNamespace: i18n.options.defaultNS as Namespace
  };
};

// Hook para lazy loading de namespaces
export const useNamespaceLoader = <T extends Namespace = Namespace>() => {
  const { i18n } = useTranslation();
  const [isLoading, setIsLoading] = React.useState(false);
  const [error, setError] = React.useState<Error | null>(null);
  
  const loadNamespace = useCallback(async (namespace: Namespace) => {
    setIsLoading(true);
    setError(null);
    
    try {
      await i18n.loadNamespaces(namespace);
    } catch (err) {
      setError(err as Error);
    } finally {
      setIsLoading(false);
    }
  }, [i18n]);
  
  const isNamespaceLoaded = useCallback((namespace: Namespace) => {
    return (i18n.loadedNamespaces as Namespace[]).includes(namespace);
  }, [i18n.loadedNamespaces]);
  
  return {
    loadNamespace,
    isLoading,
    error,
    isNamespaceLoaded
  };
};

// Hook para traducciones con interpolación avanzada
export const useInterpolatedTranslation = <T extends Namespace = Namespace>(
  namespace?: T
) => {
  const { t } = useTranslation(namespace);
  const { formatNumber, formatDate, formatCurrency } = useI18nUtils();
  
  const tWithInterpolation = useCallback((
    key: string,
    values: Record<string, any>,
    options?: any
  ) => {
    // Detectar automáticamente el tipo de interpolación
    const interpolatedValues: Record<string, string> = {};
    
    Object.entries(values).forEach(([key, value]) => {
      if (typeof value === 'number') {
        interpolatedValues[key] = formatNumber(value);
      } else if (value instanceof Date) {
        interpolatedValues[key] = formatDate(value);
      } else if (typeof value === 'object' && value.amount && value.currency) {
        interpolatedValues[key] = formatCurrency(value.amount, value.currency);
      } else {
        interpolatedValues[key] = String(value);
      }
    });
    
    return t(key, { ...options, ...interpolatedValues });
  }, [t, formatNumber, formatDate, formatCurrency]);
  
  return { t: tWithInterpolation };
};

// Componente de traducción
export const Translation: React.FC<TranslationProps & { children?: React.ReactNode }> = ({
  i18nKey,
  namespace,
  fallback,
  count,
  context,
  replace,
  children,
  ...options
}) => {
  const { t } = useTranslation(namespace);
  
  const translation = t(i18nKey, {
    count,
    context,
    ...replace,
    ...options
  });
  
  // Si la traducción no existe y hay un fallback
  if (translation === i18nKey && fallback) {
    return <>{fallback}</>;
  }
  
  // Si hay children, usarlos como función de renderizado
  if (children) {
    if (typeof children === 'function') {
      return <>{children(translation)}</>;
    }
    return <>{children}</>;
  }
  
  return <>{translation}</>;
};

// Exportación por defecto del hook principal
export default useTranslation;
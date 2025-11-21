import { useTranslation as useTranslationOriginal, UseTranslationResponse } from 'react-i18next';
import { useCallback, useMemo } from 'react';
import { I18N_NAMESPACES, I18NNamespace, getLanguageInfo, type SupportedLanguage } from '../config';

/**
 * Hook personalizado que extiende useTranslation de react-i18next
 * Proporciona funcionalidades adicionales como:
 * - Traducciones por namespace
 * - Formateo automático
 * - Pluralización mejorada
 * - Cambio de idioma con callback
 */
export const useTranslation = (
  namespace?: I18NNamespace,
  options?: {
    keyPrefix?: string;
  }
): UseTranslationResponse & {
  // Funciones extendidas
  t: (key: string, options?: any) => string;
  changeLanguageWithCallback: (language: SupportedLanguage, callback?: () => void) => Promise<void>;
  formatCurrency: (amount: number, currency?: string) => string;
  formatNumber: (number: number) => string;
  formatDate: (date: Date | string | number) => string;
  hasTranslation: (key: string) => boolean;
  getCurrentLanguageInfo: () => ReturnType<typeof getLanguageInfo>;
  // Atributos adicionales
  isLoading: boolean;
  isRTL: boolean;
  currentLanguage: SupportedLanguage;
} => {
  const originalHook = useTranslationOriginal(namespace, options);
  const { i18n } = originalHook;

  // Información del idioma actual
  const currentLanguageInfo = useMemo(() => {
    return getLanguageInfo(i18n.language);
  }, [i18n.language]);

  // Función t mejorada con auto-formateo
  const tEnhanced = useCallback(
    (key: string, options?: any): string => {
      if (!options) {
        options = {};
      }

      // Auto-detectar y formatear valores especiales
      if (typeof options === 'object') {
        // Formatear números
        if (options.number !== undefined) {
          options.format = 'number';
        }
        
        // Formatear monedas
        if (options.currency !== undefined) {
          options.format = 'currency';
        }
        
        // Formatear fechas
        if (options.date !== undefined) {
          options.format = 'date';
        }
      }

      return originalHook.t(key, options);
    },
    [originalHook.t]
  );

  // Cambio de idioma con callback
  const changeLanguageWithCallback = useCallback(
    async (language: SupportedLanguage, callback?: () => void) => {
      await i18n.changeLanguage(language);
      callback?.();
    },
    [i18n]
  );

  // Formateo de moneda
  const formatCurrency = useCallback(
    (amount: number, currency?: string) => {
      const lang = i18n.language;
      const currencyCode = currency || currentLanguageInfo.numberFormat.split('-')[1] || 'EUR';
      
      return new Intl.NumberFormat(lang, {
        style: 'currency',
        currency: currencyCode,
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      }).format(amount);
    },
    [i18n.language, currentLanguageInfo.numberFormat]
  );

  // Formateo de números
  const formatNumber = useCallback(
    (number: number) => {
      const lang = i18n.language;
      return new Intl.NumberFormat(lang, {
        minimumFractionDigits: 0,
        maximumFractionDigits: 2,
      }).format(number);
    },
    [i18n.language]
  );

  // Formateo de fechas
  const formatDate = useCallback(
    (date: Date | string | number) => {
      const lang = i18n.language;
      const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
      
      return new Intl.DateTimeFormat(lang, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(dateObj);
    },
    [i18n.language]
  );

  // Verificar si existe una traducción
  const hasTranslation = useCallback(
    (key: string) => {
      return i18n.exists(key, { ns: namespace });
    },
    [i18n, namespace]
  );

  // Información del idioma actual
  const getCurrentLanguageInfo = useCallback(() => {
    return currentLanguageInfo;
  }, [currentLanguageInfo]);

  return {
    ...originalHook,
    t: tEnhanced,
    changeLanguageWithCallback,
    formatCurrency,
    formatNumber,
    formatDate,
    hasTranslation,
    getCurrentLanguageInfo,
    isLoading: i18n.isInitialized,
    isRTL: currentLanguageInfo.rtl,
    currentLanguage: i18n.language as SupportedLanguage,
  };
};

/**
 * Hook para usar traducciones sin namespace específico
 */
export const useCommonTranslation = () => {
  return useTranslation(I18N_NAMESPACES.common);
};

/**
 * Hook para usar traducciones de navegación
 */
export const useNavigationTranslation = () => {
  return useTranslation(I18N_NAMESPACES.navigation);
};

/**
 * Hook para usar traducciones de formularios
 */
export const useFormsTranslation = () => {
  return useTranslation(I18N_NAMESPACES.forms);
};

/**
 * Hook para usar traducciones de validación
 */
export const useValidationTranslation = () => {
  return useTranslation(I18N_NAMESPACES.validation);
};

/**
 * Hook para usar traducciones de UI
 */
export const useUITranslation = () => {
  return useTranslation(I18N_NAMESPACES.ui);
};

/**
 * Hook para usar traducciones de inventario
 */
export const useInventoryTranslation = () => {
  return useTranslation(I18N_NAMESPACES.inventory);
};

/**
 * Hook para usar traducciones de reportes
 */
export const useReportsTranslation = () => {
  return useTranslation(I18N_NAMESPACES.reports);
};

/**
 * Hook para usar traducciones de configuración
 */
export const useSettingsTranslation = () => {
  return useTranslation(I18N_NAMESPACES.settings);
};

/**
 * Hook para usar traducciones de autenticación
 */
export const useAuthTranslation = () => {
  return useTranslation(I18N_NAMESPACES.auth);
};

/**
 * Hook para usar traducciones de alertas
 */
export const useAlertsTranslation = () => {
  return useTranslation(I18N_NAMESPACES.alerts);
};

/**
 * Hook para usar traducciones de unidades
 */
export const useUnitsTranslation = () => {
  return useTranslation(I18N_NAMESPACES.units);
};

/**
 * Hook para usar traducciones de dashboard
 */
export const useDashboardTranslation = () => {
  return useTranslation(I18N_NAMESPACES.dashboard);
};

/**
 * Hook para usar traducciones móviles
 */
export const useMobileTranslation = () => {
  return useTranslation(I18N_NAMESPACES.mobile);
};

/**
 * Hook para usar traducciones de errores
 */
export const useErrorsTranslation = () => {
  return useTranslation(I18N_NAMESPACES.errors);
};

/**
 * Hook para usar traducciones de advertencias
 */
export const useWarningsTranslation = () => {
  return useTranslation(I18N_NAMESPACES.warnings);
};

/**
 * Hook para usar traducciones de éxito
 */
export const useSuccessTranslation = () => {
  return useTranslation(I18N_NAMESPACES.success);
};

export default useTranslation;
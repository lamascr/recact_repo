import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { 
  SupportedLanguage, 
  LANGUAGE_INFO, 
  I18N_NAMESPACES, 
  I18NNamespace,
  LAZY_LOADED_NAMESPACES 
} from '@/i18n/config';

// Interfaz del contexto
interface I18nContextType {
  // Estado actual
  currentLanguage: SupportedLanguage;
  isLoading: boolean;
  isRTL: boolean;
  
  // Funciones
  changeLanguage: (language: SupportedLanguage) => Promise<void>;
  preloadNamespace: (namespace: I18NNamespace) => Promise<void>;
  getCurrentLanguageInfo: () => ReturnType<typeof LANGUAGE_INFO[string]>;
  
  // Utilidades
  formatCurrency: (amount: number, currency?: string) => string;
  formatNumber: (number: number) => string;
  formatDate: (date: Date | string | number) => string;
  formatRelativeTime: (value: number, unit: Intl.RelativeTimeFormatUnit) => string;
  
  // Estado de namespaces cargados
  loadedNamespaces: Set<I18NNamespace>;
  loadingNamespaces: Set<I18NNamespace>;
}

// Crear contexto
const I18nContext = createContext<I18nContextType | undefined>(undefined);

// Hook para usar el contexto
export const useI18nContext = () => {
  const context = useContext(I18nContext);
  if (!context) {
    throw new Error('useI18nContext must be used within an I18nProvider');
  }
  return context;
};

// Props del proveedor
interface I18nProviderProps {
  children: ReactNode;
  defaultLanguage?: SupportedLanguage;
  onLanguageChange?: (language: SupportedLanguage) => void;
  preloadNamespaces?: I18NNamespace[];
}

// Proveedor de contexto i18n
export const I18nProvider: React.FC<I18nProviderProps> = ({
  children,
  defaultLanguage = 'es',
  onLanguageChange,
  preloadNamespaces = [],
}) => {
  const { i18n, t } = useTranslation();
  const [loadedNamespaces, setLoadedNamespaces] = useState<Set<I18NNamespace>>(new Set());
  const [loadingNamespaces, setLoadingNamespaces] = useState<Set<I18NNamespace>>(new Set());

  // Información del idioma actual
  const currentLanguage = i18n.language as SupportedLanguage;
  const currentLanguageInfo = LANGUAGE_INFO[currentLanguage] || LANGUAGE_INFO[defaultLanguage];
  const isRTL = currentLanguageInfo.rtl;

  // Cambiar idioma
  const changeLanguage = async (language: SupportedLanguage) => {
    try {
      await i18n.changeLanguage(language);
      onLanguageChange?.(language);
    } catch (error) {
      console.error('Error changing language:', error);
    }
  };

  // Precargar namespace
  const preloadNamespace = async (namespace: I18NNamespace) => {
    if (loadedNamespaces.has(namespace) || loadingNamespaces.has(namespace)) {
      return;
    }

    setLoadingNamespaces(prev => new Set(prev).add(namespace));

    try {
      await i18n.loadNamespaces(namespace);
      setLoadedNamespaces(prev => new Set(prev).add(namespace));
    } catch (error) {
      console.error(`Error loading namespace "${namespace}":`, error);
    } finally {
      setLoadingNamespaces(prev => {
        const newSet = new Set(prev);
        newSet.delete(namespace);
        return newSet;
      });
    }
  };

  // Obtener información del idioma actual
  const getCurrentLanguageInfo = () => {
    return currentLanguageInfo;
  };

  // Formatear moneda
  const formatCurrency = (amount: number, currency?: string) => {
    const currencyCode = currency || currentLanguageInfo.numberFormat.split('-')[1] || 'EUR';
    
    return new Intl.NumberFormat(currentLanguage, {
      style: 'currency',
      currency: currencyCode,
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    }).format(amount);
  };

  // Formatear números
  const formatNumber = (number: number) => {
    return new Intl.NumberFormat(currentLanguage, {
      minimumFractionDigits: 0,
      maximumFractionDigits: 2,
    }).format(number);
  };

  // Formatear fechas
  const formatDate = (date: Date | string | number) => {
    const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
    
    return new Intl.DateTimeFormat(currentLanguage, {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
    }).format(dateObj);
  };

  // Formatear tiempo relativo
  const formatRelativeTime = (value: number, unit: Intl.RelativeTimeFormatUnit) => {
    return new Intl.RelativeTimeFormat(currentLanguage, { numeric: 'auto' }).format(value, unit);
  };

  // Preload de namespaces especificados
  useEffect(() => {
    const namespacesToLoad = [...preloadNamespaces, ...LAZY_LOADED_NAMESPACES];
    namespacesToLoad.forEach(namespace => {
      preloadNamespace(namespace);
    });
  }, [preloadNamespaces]);

  // Aplicar dirección RTL al documento
  useEffect(() => {
    document.documentElement.dir = isRTL ? 'rtl' : 'ltr';
    document.documentElement.lang = currentLanguage;
    
    // Aplicar clase CSS para RTL
    if (isRTL) {
      document.documentElement.classList.add('rtl');
      document.documentElement.classList.remove('ltr');
    } else {
      document.documentElement.classList.add('ltr');
      document.documentElement.classList.remove('rtl');
    }
  }, [currentLanguage, isRTL]);

  // Estado de carga
  const isLoading = !i18n.isInitialized || loadingNamespaces.size > 0;

  const contextValue: I18nContextType = {
    currentLanguage,
    isLoading,
    isRTL,
    changeLanguage,
    preloadNamespace,
    getCurrentLanguageInfo,
    formatCurrency,
    formatNumber,
    formatDate,
    formatRelativeTime,
    loadedNamespaces,
    loadingNamespaces,
  };

  return (
    <I18nContext.Provider value={contextValue}>
      {children}
    </I18nContext.Provider>
  );
};

export default I18nProvider;
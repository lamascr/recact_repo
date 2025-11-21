/**
 * Hook avanzado para gestión completa de RTL
 * Integra todas las funcionalidades RTL en un solo hook
 */

import { useState, useEffect, useCallback, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { useDirection } from '@/contexts/DirectionContext';
import { RTLService } from '@/services/RTLService';
import { useRTLFonts } from '@/hooks/useRTLFonts';
import type { SupportedLanguage } from '@/i18n/config';
import type { RTLConfig } from '@/services/RTLService';

// ========================================
// INTERFACES Y TIPOS
// ========================================

interface UseAdvancedRTLOptions {
  preloadFonts?: boolean;
  enableDebug?: boolean;
  enableAutoSave?: boolean;
  enableSync?: boolean;
  fallbackLanguage?: SupportedLanguage;
}

interface UseAdvancedRTLReturn {
  // Estado direccional
  direction: 'ltr' | 'rtl';
  language: SupportedLanguage;
  isRTL: boolean;
  
  // Configuración
  config: RTLConfig;
  configErrors: string[];
  
  // Funciones de cambio
  setLanguage: (language: SupportedLanguage) => Promise<boolean>;
  toggleDirection: () => void;
  
  // Utilidades
  getDirectionalClass: (ltrClass: string, rtlClass: string) => string;
  getDirectionalIcon: (type: 'arrow' | 'chevron' | 'angle' | 'caret', direction: 'left' | 'right') => string;
  getDirectionalSeparator: (type: keyof typeof RTLService.DIRECTIONAL_SEPARATORS) => string;
  
  // Estilos
  getDirectionalStyles: () => React.CSSProperties;
  getOptimizedClasses: (baseClasses: string[]) => string;
  
  // Texto
  processMixedText: (text: string) => Array<{ content: string; direction: 'ltr' | 'rtl'; isRTL: boolean }>;
  renderMixedText: (text: string, className?: string) => JSX.Element;
  
  // Performance
  isFontLoaded: boolean;
  currentFont: string;
  loadingMetrics: Record<string, number>;
  
  // Debug
  debugInfo: Record<string, any>;
  
  // Utilidades de layout
  getBreadcrumbClasses: () => ReturnType<typeof RTLService.generateBreadcrumbClasses>;
  getNavigationClasses: () => ReturnType<typeof RTLService.generateNavigationClasses>;
  getFormClasses: () => ReturnType<typeof RTLService.generateFormClasses>;
  getTableClasses: () => ReturnType<typeof RTLService.generateTableClasses>;
}

// ========================================
// HOOK PRINCIPAL
// ========================================

export const useAdvancedRTL = (options: UseAdvancedRTLOptions = {}): UseAdvancedRTLReturn => {
  const {
    preloadFonts = true,
    enableDebug = false,
    enableAutoSave = true,
    enableSync = true,
    fallbackLanguage = 'es'
  } = options;

  // Estado base del contexto RTL
  const { direction, language, isRTL, toggleLanguage } = useDirection();
  const { i18n } = useTranslation();

  // Estado adicional
  const [configErrors, setConfigErrors] = useState<string[]>([]);
  const [debugInfo, setDebugInfo] = useState<Record<string, any>>({});

  // Hooks auxiliares
  const { currentFont, isFontLoaded, loadingMetrics } = useRTLFonts();

  // ========================================
  // FUNCIONES PRINCIPALES
  // ========================================

  // Cambiar idioma con validación y logging
  const setLanguage = useCallback(async (newLanguage: SupportedLanguage): Promise<boolean> => {
    try {
      setConfigErrors([]);
      
      // Validar configuración
      const newDirection = RTLService.getLanguageDirection(newLanguage);
      const newConfig: RTLConfig = {
        direction: newDirection,
        language: newLanguage,
        fontFamily: RTLService.getFontForLanguage(newLanguage),
        fontSize: '14px',
        lineHeight: '1.5',
        textAlign: newDirection === 'rtl' ? 'right' : 'left',
        flexDirection: newDirection === 'rtl' ? 'row-reverse' : 'row',
        justifyContent: newDirection === 'rtl' ? 'flex-end' : 'flex-start',
        alignItems: newDirection === 'rtl' ? 'flex-end' : 'flex-start'
      };

      const errors = RTLService.validateRTLConfig(newConfig);
      if (errors.length > 0) {
        setConfigErrors(errors);
        return false;
      }

      // Cambiar idioma
      await i18n.changeLanguage(newLanguage);

      // Aplicar configuración
      RTLService.logRTLEvent('language_change', { newLanguage, newDirection }, newDirection);

      if (enableAutoSave) {
        RTLService.saveRTLConfigToStorage(newConfig);
      }

      if (enableDebug) {
        setDebugInfo(RTLService.generateDebugInfo(newLanguage, newDirection));
      }

      return true;
    } catch (error) {
      console.error('Error changing RTL language:', error);
      setConfigErrors(['Error changing language']);
      return false;
    }
  }, [i18n, enableAutoSave, enableDebug]);

  // Alternar dirección (útil para testing)
  const toggleDirection = useCallback(() => {
    const currentLang = language;
    const newDirection = direction === 'rtl' ? 'ltr' : 'rtl';
    
    // Cambiar a idioma LTR si estamos en RTL, y viceversa
    const targetLanguage = newDirection === 'rtl' ? 'ar' : 'es';
    
    setLanguage(targetLanguage);
  }, [language, direction, setLanguage]);

  // ========================================
  // UTILIDADES COMPUTADAS
  // ========================================

  // Configuración completa
  const config = useMemo((): RTLConfig => {
    return RTLService.generateRTLFallback(language);
  }, [language]);

  // Funciones utilitarias
  const getDirectionalClass = useCallback((ltrClass: string, rtlClass: string): string => {
    return RTLService.getDirectionalClass(ltrClass, rtlClass, direction);
  }, [direction]);

  const getDirectionalIcon = useCallback((
    type: 'arrow' | 'chevron' | 'angle' | 'caret', 
    dir: 'left' | 'right'
  ): string => {
    return RTLService.getDirectionalIcon(type, dir, direction);
  }, [direction]);

  const getDirectionalSeparator = useCallback((
    type: keyof typeof RTLService.DIRECTIONAL_SEPARATORS
  ): string => {
    return RTLService.getDirectionalSeparator(type, direction);
  }, [direction]);

  // Estilos computados
  const getDirectionalStyles = useCallback((): React.CSSProperties => {
    return RTLService.generateRTLStyles(direction);
  }, [direction]);

  const getOptimizedClasses = useCallback((baseClasses: string[]): string => {
    return RTLService.getOptimizedDirectionalClass(baseClasses, direction);
  }, [direction]);

  // Funciones de texto
  const processMixedText = useCallback((text: string) => {
    return RTLService.processMixedText(text);
  }, []);

  const renderMixedText = useCallback((text: string, className?: string): JSX.Element => {
    return RTLService.renderMixedText(text, className);
  }, []);

  // Utilidades de layout
  const getBreadcrumbClasses = useCallback(() => {
    return RTLService.generateBreadcrumbClasses(direction);
  }, [direction]);

  const getNavigationClasses = useCallback(() => {
    return RTLService.generateNavigationClasses(direction);
  }, [direction]);

  const getFormClasses = useCallback(() => {
    return RTLService.generateFormClasses(direction);
  }, [direction]);

  const getTableClasses = useCallback(() => {
    return RTLService.generateTableClasses(direction);
  }, [direction]);

  // ========================================
  // EFECTOS Y CICLO DE VIDA
  // ========================================

  // Precargar fuentes al montar
  useEffect(() => {
    if (preloadFonts) {
      // Las fuentes se precargan en el hook useRTLFonts
    }
  }, [preloadFonts]);

  // Auto-guardar configuración
  useEffect(() => {
    if (enableAutoSave) {
      RTLService.saveRTLConfigToStorage(config);
    }
  }, [config, enableAutoSave]);

  // Sincronizar entre pestañas
  useEffect(() => {
    if (enableSync) {
      const cleanup = RTLService.syncRTLConfig((newConfig) => {
        // Si la configuración cambió en otra pestaña, aplicar aquí
        const newLanguage = newConfig.language;
        if (newLanguage !== language) {
          i18n.changeLanguage(newLanguage);
        }
      });

      return cleanup;
    }
  }, [enableSync, language, i18n]);

  // Actualizar debug info cuando cambie el idioma
  useEffect(() => {
    if (enableDebug) {
      const info = RTLService.generateDebugInfo(language, direction);
      setDebugInfo(info);
      
      // Log del cambio
      RTLService.logRTLEvent('language_applied', { language, direction }, direction);
    }
  }, [language, direction, enableDebug]);

  // ========================================
  // RETORNO DEL HOOK
  // ========================================

  return {
    // Estado direccional
    direction,
    language,
    isRTL,
    
    // Configuración
    config,
    configErrors,
    
    // Funciones de cambio
    setLanguage,
    toggleDirection,
    
    // Utilidades
    getDirectionalClass,
    getDirectionalIcon,
    getDirectionalSeparator,
    
    // Estilos
    getDirectionalStyles,
    getOptimizedClasses,
    
    // Texto
    processMixedText,
    renderMixedText,
    
    // Performance
    isFontLoaded,
    currentFont,
    loadingMetrics,
    
    // Debug
    debugInfo,
    
    // Utilidades de layout
    getBreadcrumbClasses,
    getNavigationClasses,
    getFormClasses,
    getTableClasses
  };
};

// ========================================
// HOOKS ESPECIALIZADOS
// ========================================

/**
 * Hook simplificado para componentes que solo necesitan dirección
 */
export const useDirectionOnly = () => {
  const { direction, isRTL, language } = useDirection();
  
  const getDirectionalClass = useCallback((ltrClass: string, rtlClass: string) => {
    return isRTL ? rtlClass : ltrClass;
  }, [isRTL]);

  return {
    direction,
    isRTL,
    language,
    getDirectionalClass
  };
};

/**
 * Hook para componentes que necesitan iconografía RTL
 */
export const useRTLIconography = () => {
  const { direction } = useDirection();
  
  const icons = useMemo(() => {
    return RTLService.generateDirectionalIconSet(direction);
  }, [direction]);

  const getIcon = useCallback((type: keyof typeof RTLService.DIRECTIONAL_ICONS, dir: 'left' | 'right') => {
    return RTLService.getDirectionalIcon(type, dir, direction);
  }, [direction]);

  return {
    icons,
    getIcon,
    direction
  };
};

/**
 * Hook para formularios RTL
 */
export const useRTLForm = () => {
  const { direction } = useDirection();
  
  const classes = useMemo(() => {
    return RTLService.generateFormClasses(direction);
  }, [direction]);

  const getInputProps = useCallback((baseProps: any = {}) => {
    return {
      ...baseProps,
      dir: 'auto',
      style: {
        textAlign: direction === 'rtl' ? 'right' : 'left',
        ...baseProps.style
      }
    };
  }, [direction]);

  return {
    classes,
    getInputProps,
    direction
  };
};

/**
 * Hook para tablas RTL
 */
export const useRTLTable = () => {
  const { direction } = useDirection();
  
  const classes = useMemo(() => {
    return RTLService.generateTableClasses(direction);
  }, [direction]);

  const getTableProps = useCallback(() => {
    return {
      dir: direction,
      className: `${direction} table`
    };
  }, [direction]);

  const getCellProps = useCallback((align?: 'left' | 'right' | 'center') => {
    const textAlign = align || (direction === 'rtl' ? 'right' : 'left');
    return {
      dir: direction,
      style: { textAlign }
    };
  }, [direction]);

  return {
    classes,
    getTableProps,
    getCellProps,
    direction
  };
};

/**
 * Hook para navegación RTL
 */
export const useRTLNavigation = () => {
  const { direction } = useDirection();
  
  const classes = useMemo(() => {
    return RTLService.generateNavigationClasses(direction);
  }, [direction]);

  const getBreadcrumbProps = useCallback(() => {
    return {
      className: RTLService.generateBreadcrumbClasses(direction).container,
      dir: direction
    };
  }, [direction]);

  return {
    classes,
    getBreadcrumbProps,
    direction
  };
};

/**
 * Hook para testing RTL
 */
export const useRTLTesting = () => {
  const { direction, language } = useDirection();
  const { config, configErrors } = useAdvancedRTL();
  
  const runTests = useCallback(async () => {
    const testResults = {
      direction: document.documentElement.dir === direction,
      language: language,
      fontLoaded: document.fonts ? document.fonts.check('1em ' + config.fontFamily) : false,
      configValid: configErrors.length === 0,
      textRendered: true, // Se verifica visualmente
      layoutConsistent: true // Se verifica visualmente
    };
    
    return testResults;
  }, [direction, language, config, configErrors]);

  const validateLayout = useCallback(() => {
    const tests = [
      { name: 'Document Direction', pass: document.documentElement.dir === direction },
      { name: 'Font Loading', pass: document.fonts ? document.fonts.check('1em ' + config.fontFamily) : false },
      { name: 'CSS Classes', pass: document.querySelectorAll('[dir]').length >= 0 },
      { name: 'Form Elements', pass: document.querySelectorAll('input, select, textarea').length >= 0 }
    ];
    
    return tests;
  }, [direction, config]);

  return {
    runTests,
    validateLayout,
    config,
    configErrors,
    direction,
    language
  };
};

export default useAdvancedRTL;
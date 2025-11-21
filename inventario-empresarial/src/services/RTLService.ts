/**
 * Servicio completo de utilidades RTL
 * Proporciona funciones para manejo de layouts, iconografía, textos y más
 */

import { type SupportedLanguage } from '@/i18n/config';

// ========================================
// TIPOS Y INTERFACES
// ========================================

export interface RTLConfig {
  direction: 'ltr' | 'rtl';
  language: SupportedLanguage;
  fontFamily: string;
  fontSize: string;
  lineHeight: string;
  textAlign: 'left' | 'right' | 'center';
  flexDirection: 'row' | 'row-reverse';
  justifyContent: 'flex-start' | 'flex-end';
  alignItems: 'flex-start' | 'flex-end';
}

export interface DirectionalStyles {
  [key: string]: {
    ltr: string;
    rtl: string;
  };
}

export interface RTLBreakpointConfig {
  mobile: RTLConfig;
  tablet: RTLConfig;
  desktop: RTLConfig;
}

// ========================================
// CONSTANTES Y MAPEOS
// ========================================

export const RTL_LANGUAGES: SupportedLanguage[] = ['ar', 'he', 'fa'];

export const RTL_FONTS: Record<string, string> = {
  ar: 'Cairo, Tajawal, Amiri, sans-serif',
  he: 'Rubik, Heebo, Assistant, sans-serif',
  fa: 'Vazirmatn, IRANSans, Tahoma, sans-serif',
  default: 'Inter, -apple-system, BlinkMacSystemFont, sans-serif'
};

export const RTL_DIRECTIONS: Record<string, 'ltr' | 'rtl'> = {
  ar: 'rtl',
  he: 'rtl',
  fa: 'rtl'
};

// Iconos direccionales
export const DIRECTIONAL_ICONS = {
  arrow: {
    left: { ltr: '←', rtl: '→' },
    right: { ltr: '→', rtl: '←' }
  },
  chevron: {
    left: { ltr: '❮', rtl: '❯' },
    right: { ltr: '❯', rtl: '❮' }
  },
  angle: {
    left: { ltr: '⮔', rtl: '⮕' },
    right: { ltr: '⮕', rtl: '⮔' }
  },
  caret: {
    left: { ltr: '‹', rtl: '›' },
    right: { ltr: '›', rtl: '‹' }
  },
  doubleArrow: {
    left: { ltr: '«', rtl: '»' },
    right: { ltr: '»', rtl: '«' }
  }
};

// Mapeo de separadores direccionales
export const DIRECTIONAL_SEPARATORS = {
  breadcrumb: { ltr: '/', rtl: '\\' },
  list: { ltr: '•', rtl: '•' },
  arrow: { ltr: '→', rtl: '←' },
  chevron: { ltr: '>', rtl: '<' }
};

// ========================================
// FUNCIONES DE DETECCIÓN Y VERIFICACIÓN
// ========================================

/**
 * Verifica si un idioma es RTL
 */
export const isRTLLanguage = (language: string): boolean => {
  return RTL_LANGUAGES.includes(language as SupportedLanguage);
};

/**
 * Obtiene la dirección de un idioma
 */
export const getLanguageDirection = (language: string): 'ltr' | 'rtl' => {
  return RTL_DIRECTIONS[language] || 'ltr';
};

/**
 * Verifica si un texto contiene caracteres RTL
 */
export const containsRTLGlyphs = (text: string): boolean => {
  const rtlRegex = /[\u0590-\u08FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
  return rtlRegex.test(text);
};

/**
 * Detecta la dirección dominante en un texto mixto
 */
export const detectTextDirection = (text: string): 'ltr' | 'rtl' | 'auto' => {
  if (!text || text.trim().length === 0) return 'auto';
  
  const rtlChars = (text.match(/[\u0590-\u08FF\uFB1D-\uFDFD\uFE70-\uFEFC]/g) || []).length;
  const totalChars = text.length;
  
  const rtlRatio = rtlChars / totalChars;
  
  if (rtlRatio > 0.6) return 'rtl';
  if (rtlRatio < 0.4) return 'ltr';
  return 'auto';
};

/**
 * Obtiene la fuente apropiada para un idioma
 */
export const getFontForLanguage = (language: string): string => {
  return RTL_FONTS[language] || RTL_FONTS.default;
};

// ========================================
// FUNCIONES DE ESTILOS DIRECCIONALES
// ========================================

/**
 * Genera estilos CSS direccionales
 */
export const generateDirectionalStyles = (config: RTLConfig): DirectionalStyles => {
  return {
    textAlign: {
      ltr: 'text-left',
      rtl: 'text-right'
    },
    flexDirection: {
      ltr: 'flex-row',
      rtl: 'flex-row-reverse'
    },
    marginStart: {
      ltr: 'ml-auto',
      rtl: 'mr-auto'
    },
    marginEnd: {
      ltr: 'mr-auto',
      rtl: 'ml-auto'
    },
    paddingStart: {
      ltr: 'pl-4',
      rtl: 'pr-4'
    },
    paddingEnd: {
      ltr: 'pr-4',
      rtl: 'pl-4'
    },
    borderStart: {
      ltr: 'border-l',
      rtl: 'border-r'
    },
    borderEnd: {
      ltr: 'border-r',
      rtl: 'border-l'
    },
    justifyContent: {
      ltr: 'justify-start',
      rtl: 'justify-end'
    },
    alignItems: {
      ltr: 'items-start',
      rtl: 'items-end'
    }
  };
};

/**
 * Genera clase CSS condicional basada en dirección
 */
export const getDirectionalClass = (
  ltrClass: string, 
  rtlClass: string, 
  direction: 'ltr' | 'rtl'
): string => {
  return direction === 'rtl' ? rtlClass : ltrClass;
};

/**
 * Obtiene clase de fuente direccional
 */
export const getRTLFontClass = (language: string): string => {
  switch (language) {
    case 'ar': return 'font-arabic';
    case 'he': return 'font-hebrew';
    case 'fa': return 'font-persian';
    default: return 'font-default';
  }
};

/**
 * Genera estilos inline para un elemento RTL
 */
export const generateRTLStyles = (direction: 'ltr' | 'rtl'): React.CSSProperties => {
  return {
    direction,
    textAlign: direction === 'rtl' ? 'right' : 'left',
    flexDirection: direction === 'rtl' ? 'row-reverse' as const : 'row' as const,
  };
};

// ========================================
// FUNCIONES DE ICONOGRAFÍA DIRECCIONAL
// ========================================

/**
 * Obtiene icono direccional
 */
export const getDirectionalIcon = (
  type: keyof typeof DIRECTIONAL_ICONS,
  direction: 'left' | 'right',
  currentDirection: 'ltr' | 'rtl'
): string => {
  return DIRECTIONAL_ICONS[type][direction][currentDirection];
};

/**
 * Obtiene separador direccional
 */
export const getDirectionalSeparator = (
  type: keyof typeof DIRECTIONAL_SEPARATORS,
  direction: 'ltr' | 'rtl'
): string => {
  return DIRECTIONAL_SEPARATORS[type][direction];
};

/**
 * Genera array de iconos direccionales
 */
export const generateDirectionalIconSet = (direction: 'ltr' | 'rtl') => {
  return {
    arrowLeft: getDirectionalIcon('arrow', 'left', direction),
    arrowRight: getDirectionalIcon('arrow', 'right', direction),
    chevronLeft: getDirectionalIcon('chevron', 'left', direction),
    chevronRight: getDirectionalIcon('chevron', 'right', direction),
    angleLeft: getDirectionalIcon('angle', 'left', direction),
    angleRight: getDirectionalIcon('angle', 'right', direction),
    caretLeft: getDirectionalIcon('caret', 'left', direction),
    caretRight: getDirectionalIcon('caret', 'right', direction),
    doubleArrowLeft: getDirectionalIcon('doubleArrow', 'left', direction),
    doubleArrowRight: getDirectionalIcon('doubleArrow', 'right', direction),
  };
};

// ========================================
// FUNCIONES DE LAYOUT Y NAVEGACIÓN
// ========================================

/**
 * Genera clases para breadcrumbs direccionales
 */
export const generateBreadcrumbClasses = (direction: 'ltr' | 'rtl') => {
  return {
    container: `flex ${getDirectionalClass('flex-row', 'flex-row-reverse', direction)}`,
    separator: getDirectionalSeparator('breadcrumb', direction),
    item: 'flex items-center'
  };
};

/**
 * Genera clases para navegación direccional
 */
export const generateNavigationClasses = (direction: 'ltr' | 'rtl') => {
  return {
    container: `flex ${getDirectionalClass('justify-start', 'justify-end', direction)}`,
    item: `flex ${getDirectionalClass('items-start', 'items-end', direction)}`,
    dropdown: `absolute ${getDirectionalClass('left-0', 'right-0', direction)}`
  };
};

/**
 * Genera clases para formularios direccionales
 */
export const generateFormClasses = (direction: 'ltr' | 'rtl') => {
  return {
    label: `block text-sm font-medium ${getDirectionalClass('text-left', 'text-right', direction)}`,
    input: `w-full px-3 py-2 border rounded ${getDirectionalClass('text-left', 'text-right', direction)}`,
    select: `w-full px-3 py-2 border rounded ${getDirectionalClass('text-left', 'text-right', direction)}`,
    checkbox: getDirectionalClass('mr-2', 'ml-2', direction),
    radio: getDirectionalClass('mr-2', 'ml-2', direction)
  };
};

/**
 * Genera clases para tablas direccionales
 */
export const generateTableClasses = (direction: 'ltr' | 'rtl') => {
  return {
    table: direction,
    th: `text-${direction === 'rtl' ? 'right' : 'left'}`,
    td: `text-${direction === 'rtl' ? 'right' : 'left'}`,
    caption: `text-${direction === 'rtl' ? 'right' : 'left'}`
  };
};

// ========================================
// FUNCIONES DE TEXTO MIXTO
// ========================================

/**
 * Procesa texto mixto LTR/RTL para rendering correcto
 */
export const processMixedText = (text: string): Array<{
  content: string;
  direction: 'ltr' | 'rtl';
  isRTL: boolean;
}> => {
  if (!text) return [];

  const segments: Array<{ content: string; direction: 'ltr' | 'rtl'; isRTL: boolean }> = [];
  
  // Dividir texto en segmentos RTL y LTR
  let currentSegment = '';
  let currentDirection: 'ltr' | 'rtl' = 'ltr';

  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    const isRTLChar = containsRTLGlyphs(char);
    const charDirection = isRTLChar ? 'rtl' : 'ltr';

    if (charDirection !== currentDirection && currentSegment) {
      segments.push({
        content: currentSegment,
        direction: currentDirection,
        isRTL: currentDirection === 'rtl'
      });
      currentSegment = char;
      currentDirection = charDirection;
    } else {
      currentSegment += char;
    }
  }

  if (currentSegment) {
    segments.push({
      content: currentSegment,
      direction: currentDirection,
      isRTL: currentDirection === 'rtl'
    });
  }

  return segments;
};

/**
 * Genera JSX para texto mixto
 */
export const renderMixedText = (
  text: string,
  className?: string
): JSX.Element => {
  const segments = processMixedText(text);

  return (
    <>
      {segments.map((segment, index) => (
        <span
          key={index}
          dir={segment.direction}
          className={className}
          style={{
            unicodeBidi: 'embed'
          }}
        >
          {segment.content}
        </span>
      ))}
    </>
  );
};

// ========================================
// FUNCIONES DE COMPATIBILIDAD Y FALLBACK
// ========================================

/**
 * Genera configuración de fallback para RTL
 */
export const generateRTLFallback = (language: string): RTLConfig => {
  const isRTL = isRTLLanguage(language);
  const direction = getLanguageDirection(language);
  const fontFamily = getFontForLanguage(language);

  return {
    direction,
    language: language as SupportedLanguage,
    fontFamily,
    fontSize: '14px',
    lineHeight: '1.5',
    textAlign: isRTL ? 'right' : 'left',
    flexDirection: isRTL ? 'row-reverse' : 'row',
    justifyContent: isRTL ? 'flex-end' : 'flex-start',
    alignItems: isRTL ? 'flex-end' : 'flex-start'
  };
};

/**
 * Valida configuración RTL
 */
export const validateRTLConfig = (config: Partial<RTLConfig>): string[] => {
  const errors: string[] = [];

  if (config.direction && !['ltr', 'rtl'].includes(config.direction)) {
    errors.push('Direction must be "ltr" or "rtl"');
  }

  if (config.language && !Object.keys(SUPPORTED_LANGUAGES).includes(config.language)) {
    errors.push('Unsupported language');
  }

  if (config.textAlign && !['left', 'right', 'center'].includes(config.textAlign)) {
    errors.push('textAlign must be "left", "right", or "center"');
  }

  if (config.flexDirection && !['row', 'row-reverse'].includes(config.flexDirection)) {
    errors.push('flexDirection must be "row" or "row-reverse"');
  }

  return errors;
};

// ========================================
// FUNCIONES DE OPTIMIZACIÓN Y PERFORMANCE
// ========================================

/**
 * Calcula clase CSS óptima para dirección
 */
export const getOptimizedDirectionalClass = (
  baseClasses: string[],
  direction: 'ltr' | 'rtl'
): string => {
  const directionalReplacements: Record<string, string> = {
    'flex-row': direction === 'rtl' ? 'flex-row-reverse' : 'flex-row',
    'justify-start': direction === 'rtl' ? 'justify-end' : 'justify-start',
    'text-left': direction === 'rtl' ? 'text-right' : 'text-left',
    'text-right': direction === 'rtl' ? 'text-left' : 'text-right',
    'ml-auto': direction === 'rtl' ? 'mr-auto' : 'ml-auto',
    'mr-auto': direction === 'rtl' ? 'ml-auto' : 'mr-auto',
    'pl-4': direction === 'rtl' ? 'pr-4' : 'pl-4',
    'pr-4': direction === 'rtl' ? 'pl-4' : 'pr-4',
    'border-l': direction === 'rtl' ? 'border-r' : 'border-l',
    'border-r': direction === 'rtl' ? 'border-l' : 'border-r',
  };

  return baseClasses
    .map(className => directionalReplacements[className] || className)
    .join(' ');
};

/**
 * Pre-genera clases CSS para caché
 */
export const generateCSSClasses = (direction: 'ltr' | 'rtl'): Record<string, string> => {
  const styles = generateDirectionalStyles(generateRTLFallback('es'));
  
  return Object.entries(styles).reduce((acc, [key, values]) => {
    acc[key] = values[direction];
    return acc;
  }, {} as Record<string, string>);
};

// ========================================
// FUNCIONES DE DEBUGGING
// ========================================

/**
 * Genera información de debugging RTL
 */
export const generateDebugInfo = (
  language: string,
  direction: 'ltr' | 'rtl'
): Record<string, any> => {
  return {
    language,
    direction,
    isRTL: isRTLLanguage(language),
    fontFamily: getFontForLanguage(language),
    config: generateRTLFallback(language),
    timestamp: new Date().toISOString(),
    userAgent: navigator.userAgent,
    screenInfo: {
      width: screen.width,
      height: screen.height,
      pixelRatio: window.devicePixelRatio
    }
  };
};

/**
 * Logger especializado para RTL
 */
export const logRTLEvent = (
  event: string,
  data: any,
  direction: 'ltr' | 'rtl'
): void => {
  if (process.env.NODE_ENV === 'development') {
    console.group(`🔄 RTL Event: ${event}`);
    console.log('Direction:', direction);
    console.log('Data:', data);
    console.log('Debug Info:', generateDebugInfo('es', direction));
    console.groupEnd();
  }
};

// ========================================
// FUNCIONES DE INTEGRACIÓN
// ========================================

/**
 * Integra configuración RTL con localStorage
 */
export const saveRTLConfigToStorage = (config: RTLConfig): void => {
  try {
    localStorage.setItem('rtl-config', JSON.stringify(config));
  } catch (error) {
    console.warn('Failed to save RTL config to localStorage:', error);
  }
};

/**
 * Carga configuración RTL desde localStorage
 */
export const loadRTLConfigFromStorage = (): RTLConfig | null => {
  try {
    const saved = localStorage.getItem('rtl-config');
    return saved ? JSON.parse(saved) : null;
  } catch (error) {
    console.warn('Failed to load RTL config from localStorage:', error);
    return null;
  }
};

/**
 * Sincroniza configuración RTL entre pestañas
 */
export const syncRTLConfig = (callback: (config: RTLConfig) => void): void => {
  const handleStorageChange = (e: StorageEvent) => {
    if (e.key === 'rtl-config' && e.newValue) {
      try {
        const config = JSON.parse(e.newValue);
        callback(config);
      } catch (error) {
        console.warn('Failed to parse RTL config from storage event:', error);
      }
    }
  };

  window.addEventListener('storage', handleStorageChange);
  
  // Cleanup function
  return () => {
    window.removeEventListener('storage', handleStorageChange);
  };
};

// ========================================
// UTILIDADES ADICIONALES
// ========================================

/**
 * Convierte posición relativa RTL/LTR
 */
export const convertPosition = (
  position: string,
  direction: 'ltr' | 'rtl'
): string => {
  const positionMap: Record<string, string> = {
    'left': direction === 'rtl' ? 'right' : 'left',
    'right': direction === 'rtl' ? 'left' : 'right',
    'start': direction === 'rtl' ? 'end' : 'start',
    'end': direction === 'rtl' ? 'start' : 'end'
  };

  return positionMap[position] || position;
};

/**
 * Calcula offset direccional
 */
export const calculateDirectionalOffset = (
  baseOffset: number,
  direction: 'ltr' | 'rtl'
): number => {
  return direction === 'rtl' ? -baseOffset : baseOffset;
};

/**
 * Genera query de medios para direccionalidad
 */
export const createDirectionalMediaQuery = (
  direction: 'ltr' | 'rtl'
): string => {
  return `[dir="${direction}"]`;
};

// Exportar todo el servicio
export const RTLService = {
  // Detección y verificación
  isRTLLanguage,
  getLanguageDirection,
  containsRTLGlyphs,
  detectTextDirection,
  getFontForLanguage,

  // Estilos direccionales
  generateDirectionalStyles,
  getDirectionalClass,
  getRTLFontClass,
  generateRTLStyles,

  // Iconografía
  getDirectionalIcon,
  getDirectionalSeparator,
  generateDirectionalIconSet,

  // Layout y navegación
  generateBreadcrumbClasses,
  generateNavigationClasses,
  generateFormClasses,
  generateTableClasses,

  // Texto mixto
  processMixedText,
  renderMixedText,

  // Compatibilidad
  generateRTLFallback,
  validateRTLConfig,

  // Performance
  getOptimizedDirectionalClass,
  generateCSSClasses,

  // Debugging
  generateDebugInfo,
  logRTLEvent,

  // Integración
  saveRTLConfigToStorage,
  loadRTLConfigFromStorage,
  syncRTLConfig,

  // Utilidades adicionales
  convertPosition,
  calculateDirectionalOffset,
  createDirectionalMediaQuery
};

export default RTLService;
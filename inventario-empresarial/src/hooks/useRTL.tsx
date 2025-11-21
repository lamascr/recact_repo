import { useMemo } from 'react';
import { useDirection } from '@/contexts/DirectionContext';
import { type SupportedLanguage } from '@/i18n/config';

// Mapeo de idiomas a fuentes
const RTL_FONTS = {
  ar: 'font-arabic',
  he: 'font-hebrew',
  fa: 'font-persian',
} as const;

// Mapeo de idiomas a direcciones
const RTL_DIRECTIONS = {
  ar: 'rtl',
  he: 'rtl',
  fa: 'rtl',
} as const;

// Hook para utilidades RTL
export const useRTL = () => {
  const { direction, language, isRTL } = useDirection();

  // Clases CSS para RTL/LTR
  const directionClasses = useMemo(() => ({
    container: isRTL ? 'rtl' : 'ltr',
    text: isRTL ? 'text-right' : 'text-left',
    flex: isRTL ? 'flex-row-reverse' : 'flex-row',
    justify: isRTL ? 'justify-end' : 'justify-start',
    margin: isRTL ? 'mr-auto' : 'ml-auto',
    padding: isRTL ? 'pr-4 pl-0' : 'pl-4 pr-0',
    border: isRTL ? 'border-l-0 border-r' : 'border-r-0 border-l',
    shadow: isRTL ? '-shadow-sm' : 'shadow-sm',
  }), [isRTL]);

  // Función para obtener clases direccionales
  const getDirectionalClasses = (ltrClass: string, rtlClass: string) => {
    return isRTL ? rtlClass : ltrClass;
  };

  // Función para obtener fuente RTL
  const getRTLFontClass = (lang: SupportedLanguage): string => {
    return RTL_FONTS[lang as keyof typeof RTL_FONTS] || '';
  };

  // Función para invertir valores según dirección
  const invertForDirection = <T>(ltrValue: T, rtlValue: T): T => {
    return isRTL ? rtlValue : ltrValue;
  };

  // Función para obtener margen/padding direccional
  const getDirectionalSpacing = (spacing: {
    margin?: string;
    padding?: string;
    marginStart?: string;
    marginEnd?: string;
    paddingStart?: string;
    paddingEnd?: string;
  }) => {
    const { margin, padding, marginStart, marginEnd, paddingStart, paddingEnd } = spacing;
    
    if (isRTL) {
      return {
        margin: marginStart || margin,
        padding: paddingStart || padding,
        marginStart: marginStart || marginEnd,
        marginEnd: marginEnd || marginStart,
        paddingStart: paddingStart || paddingEnd,
        paddingEnd: paddingEnd || paddingStart,
      };
    }
    
    return spacing;
  };

  return {
    direction,
    language,
    isRTL,
    directionClasses,
    getDirectionalClasses,
    getRTLFontClass,
    invertForDirection,
    getDirectionalSpacing,
  };
};

// Hook para obtener icono direccional
export const useDirectionalIcon = () => {
  const { isRTL } = useDirection();

  const directionalIcons = useMemo(() => ({
    arrowLeft: isRTL ? '→' : '←',
    arrowRight: isRTL ? '←' : '→',
    chevronLeft: isRTL ? '❯' : '❮',
    chevronRight: isRTL ? '❮' : '❯',
    angleLeft: isRTL ? '⮕' : '⮔',
    angleRight: isRTL ? '⮔' : '⮕',
  }), [isRTL]);

  return directionalIcons;
};

// Hook para texto RTL
export const useRTLExt = () => {
  const { isRTL } = useDirection();

  // Función para verificar si un texto necesita tratamiento RTL
  const isTextRTL = (text: string): boolean => {
    // Caracteres RTL comunes
    const rtlRegex = /[\u0590-\u08FF\uFB1D-\uFDFD\uFE70-\uFEFC]/;
    return rtlRegex.test(text);
  };

  // Función para obtener clase de dirección de texto
  const getTextDirection = (text?: string): 'rtl' | 'ltr' => {
    if (!text) return isRTL ? 'rtl' : 'ltr';
    return isTextRTL(text) ? 'rtl' : 'ltr';
  };

  // Función para envolver texto con span direccional
  const wrapWithDirection = (text: string, className = ''): JSX.Element => {
    const direction = getTextDirection(text);
    return (
      <span 
        dir={direction}
        className={className}
      >
        {text}
      </span>
    );
  };

  return {
    isTextRTL,
    getTextDirection,
    wrapWithDirection,
  };
};
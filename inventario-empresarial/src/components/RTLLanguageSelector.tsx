import React from 'react';
import { useTranslation } from 'react-i18next';
import { useDirection } from '@/contexts/DirectionContext';
import { SUPPORTED_LANGUAGES, type SupportedLanguage, RTL_LANGUAGES } from '@/i18n/config';
import { useRTL } from '@/hooks/useRTL';
import { Globe, ArrowRight, ArrowLeft } from 'lucide-react';

interface RTLLanguageSelectorProps {
  onLanguageChange?: (language: SupportedLanguage) => void;
  className?: string;
  showRTLIndicator?: boolean;
  variant?: 'detailed' | 'compact' | 'flags-only';
}

export const RTLLanguageSelector: React.FC<RTLLanguageSelectorProps> = ({
  onLanguageChange,
  className = '',
  showRTLIndicator = true,
  variant = 'detailed',
}) => {
  const { i18n } = useTranslation();
  const { language, isRTL, toggleLanguage } = useDirection();
  const { getDirectionalClasses } = useRTL();

  const handleLanguageChange = (newLanguage: SupportedLanguage) => {
    i18n.changeLanguage(newLanguage);
    onLanguageChange?.(newLanguage);
  };

  // Bandera emoji para cada idioma
  const getFlag = (lang: SupportedLanguage): string => {
    const flags: Record<SupportedLanguage, string> = {
      es: '🇪🇸',
      en: '🇺🇸',
      fr: '🇫🇷',
      de: '🇩🇪',
      it: '🇮🇹',
      pt: '🇵🇹',
      zh: '🇨🇳',
      ja: '🇯🇵',
      ar: '🇸🇦',
      he: '🇮🇱',
      fa: '🇮🇷',
      ru: '🇷🇺',
    };
    return flags[lang] || '🌐';
  };

  // Obtener información del idioma
  const getLanguageInfo = (lang: SupportedLanguage) => {
    const isRTL = RTL_LANGUAGES.includes(lang as any);
    return {
      isRTL,
      direction: isRTL ? 'rtl' : 'ltr',
      directionIcon: isRTL ? <ArrowRight className="w-3 h-3" /> : <ArrowLeft className="w-3 h-3" />,
    };
  };

  if (variant === 'compact') {
    return (
      <div className={`relative ${className}`}>
        <select
          value={language}
          onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
          className={`
            appearance-none
            bg-white border border-gray-300 rounded-md px-3 py-2 pr-8
            text-sm font-medium text-gray-700
            focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent
            ${getDirectionalClasses('text-left', 'text-right')}
            ${isRTL ? 'pl-8 pr-3' : 'pr-8 pl-3'}
          `}
          dir="auto"
        >
          {Object.entries(SUPPORTED_LANGUAGES).map(([code, name]) => {
            const info = getLanguageInfo(code as SupportedLanguage);
            return (
              <option key={code} value={code}>
                {getFlag(code as SupportedLanguage)} {name}
                {info.isRTL && ' (RTL)'}
              </option>
            );
          })}
        </select>
        <div 
          className={`
            absolute inset-y-0 ${isRTL ? 'left-0 pl-2' : 'right-0 pr-2'} 
            flex items-center pointer-events-none
          `}
        >
          {isRTL ? '❮' : '❯'}
        </div>
      </div>
    );
  }

  if (variant === 'flags-only') {
    return (
      <div className={`flex gap-2 ${className}`}>
        {Object.entries(SUPPORTED_LANGUAGES).filter(([code]) => 
          RTL_LANGUAGES.includes(code as any)
        ).map(([code, name]) => (
          <button
            key={code}
            onClick={() => handleLanguageChange(code as SupportedLanguage)}
            className={`
              w-10 h-10 rounded-full border-2 flex items-center justify-center
              transition-all duration-200 text-lg
              ${language === code
                ? 'border-blue-500 bg-blue-50 shadow-md scale-110'
                : 'border-gray-300 hover:border-gray-400 hover:scale-105'
              }
            `}
            title={`${name} (${code.toUpperCase()})`}
          >
            {getFlag(code as SupportedLanguage)}
          </button>
        ))}
      </div>
    );
  }

  // Variante detallada (default)
  return (
    <div className={`space-y-4 ${className}`}>
      <div className="flex items-center gap-2 mb-4">
        <Globe className="w-5 h-5 text-blue-600" />
        <h3 className="text-lg font-semibold text-gray-900">Selección de Idioma</h3>
        {showRTLIndicator && (
          <div className={`px-2 py-1 rounded-full text-xs font-medium ${
            isRTL 
              ? 'bg-blue-100 text-blue-800' 
              : 'bg-green-100 text-green-800'
          }`}>
            {isRTL ? 'RTL' : 'LTR'}
          </div>
        )}
      </div>

      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {Object.entries(SUPPORTED_LANGUAGES).map(([code, name]) => {
          const info = getLanguageInfo(code as SupportedLanguage);
          const isSelected = language === code;
          
          return (
            <button
              key={code}
              onClick={() => handleLanguageChange(code as SupportedLanguage)}
              className={`
                p-4 rounded-lg border-2 transition-all duration-200 text-left
                ${isSelected
                  ? 'border-blue-500 bg-blue-50 shadow-md'
                  : 'border-gray-200 hover:border-gray-300 hover:shadow-sm'
                }
                ${getDirectionalClasses('text-left', 'text-right')}
              `}
            >
              <div className="flex items-center gap-3">
                <div className="text-2xl">
                  {getFlag(code as SupportedLanguage)}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-gray-900 text-sm">
                    {name}
                  </div>
                  <div className="text-xs text-gray-500 flex items-center gap-1">
                    {code.toUpperCase()}
                    {showRTLIndicator && info.isRTL && (
                      <span className="px-1 py-0.5 bg-blue-100 text-blue-700 rounded text-xs">
                        RTL
                      </span>
                    )}
                  </div>
                </div>
                {info.isRTL && (
                  <div className="text-blue-500">
                    {info.directionIcon}
                  </div>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {/* Información del idioma actual */}
      <div className="mt-6 p-4 bg-gray-50 rounded-lg">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-sm font-medium text-gray-700">Idioma Actual:</div>
            <div className="flex items-center gap-2 mt-1">
              <span className="text-xl">{getFlag(language)}</span>
              <span className="font-semibold text-gray-900">
                {SUPPORTED_LANGUAGES[language]}
              </span>
              {RTL_LANGUAGES.includes(language as any) && (
                <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                  RTL
                </span>
              )}
            </div>
          </div>
          <div className="text-right">
            <div className="text-sm font-medium text-gray-700">Dirección:</div>
            <div className="mt-1 flex items-center gap-2">
              {isRTL ? <ArrowRight className="w-4 h-4 text-blue-600" /> : <ArrowLeft className="w-4 h-4 text-green-600" />}
              <span className={`font-semibold ${isRTL ? 'text-blue-600' : 'text-green-600'}`}>
                {isRTL ? 'Derecha a Izquierda' : 'Izquierda a Derecha'}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RTLLanguageSelector;
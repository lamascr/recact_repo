import React from 'react';
import { useTranslation } from 'react-i18next';
import { useDirection } from '@/contexts/DirectionContext';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/i18n/config';
import { useRTL } from '@/hooks/useRTL';

interface LanguageSelectorProps {
  onLanguageChange?: (language: SupportedLanguage) => void;
  className?: string;
  showFlags?: boolean;
  variant?: 'dropdown' | 'tabs' | 'list';
}

export const LanguageSelector: React.FC<LanguageSelectorProps> = ({
  onLanguageChange,
  className = '',
  showFlags = true,
  variant = 'dropdown',
}) => {
  const { i18n } = useTranslation();
  const { language, isRTL } = useDirection();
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

  // Variante dropdown
  if (variant === 'dropdown') {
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
          {Object.entries(SUPPORTED_LANGUAGES).map(([code, name]) => (
            <option key={code} value={code}>
              {showFlags ? `${getFlag(code as SupportedLanguage)} ` : ''}{name}
            </option>
          ))}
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

  // Variante tabs
  if (variant === 'tabs') {
    return (
      <div className={`flex ${className}`}>
        {Object.entries(SUPPORTED_LANGUAGES).map(([code, name]) => (
          <button
            key={code}
            onClick={() => handleLanguageChange(code as SupportedLanguage)}
            className={`
              px-4 py-2 text-sm font-medium rounded-md
              transition-colors duration-200
              ${language === code
                ? 'bg-blue-500 text-white'
                : 'text-gray-700 hover:bg-gray-100'
              }
              ${getDirectionalClasses('text-left', 'text-right')}
              ${code !== Object.keys(SUPPORTED_LANGUAGES)[0] ? (isRTL ? 'mr-2' : 'ml-2') : ''}
            `}
            dir="auto"
          >
            <span className="mr-2">{showFlags ? getFlag(code as SupportedLanguage) : ''}</span>
            {name}
          </button>
        ))}
      </div>
    );
  }

  // Variante list (default)
  return (
    <div className={`space-y-2 ${className}`}>
      {Object.entries(SUPPORTED_LANGUAGES).map(([code, name]) => (
        <button
          key={code}
          onClick={() => handleLanguageChange(code as SupportedLanguage)}
          className={`
            w-full ${getDirectionalClasses('text-left', 'text-right')}
            px-3 py-2 text-sm rounded-md transition-colors duration-200
            ${language === code
              ? 'bg-blue-500 text-white'
              : 'text-gray-700 hover:bg-gray-100'
            }
          `}
          dir="auto"
        >
          <span className={isRTL ? 'ml-2' : 'mr-2'}>
            {showFlags ? getFlag(code as SupportedLanguage) : ''}
          </span>
          {name}
        </button>
      ))}
    </div>
  );
};

export default LanguageSelector;
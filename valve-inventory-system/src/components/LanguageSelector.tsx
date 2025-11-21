import React from 'react';
import { useTranslation } from 'react-i18next';
import { SupportedLanguage, SUPPORTED_LANGUAGES } from '../i18n';
import { Button } from '../components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '../components/ui/dropdown-menu';
import { Globe } from 'lucide-react';

// Configuración de banderas para los idiomas
const LANGUAGE_FLAGS: Record<SupportedLanguage, string> = {
  es: '🇪🇸',
  en: '🇺🇸',
  fr: '🇫🇷',
  de: '🇩🇪',
  it: '🇮🇹',
  pt: '🇧🇷',
  zh: '🇨🇳',
  ja: '🇯🇵',
  ar: '🇸🇦',
  ru: '🇷🇺'
};

// Componente selector de idioma
export const LanguageSelector: React.FC = () => {
  const { i18n } = useTranslation();
  const currentLanguage = i18n.language as SupportedLanguage;
  
  const handleLanguageChange = async (language: SupportedLanguage) => {
    if (language !== currentLanguage) {
      await i18n.changeLanguage(language);
      
      // Actualizar atributo lang del documento para RTL/LTR
      document.documentElement.lang = language;
      
      // Actualizar dirección del documento para idiomas RTL
      const rtlLanguages: SupportedLanguage[] = ['ar', 'he', 'fa'];
      document.documentElement.dir = rtlLanguages.includes(language) ? 'rtl' : 'ltr';
    }
  };
  
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="outline"
          size="sm"
          className="flex items-center gap-2"
        >
          <Globe className="h-4 w-4" />
          <span className="hidden sm:inline">
            {LANGUAGE_FLAGS[currentLanguage]} {SUPPORTED_LANGUAGES[currentLanguage]}
          </span>
          <span className="sm:hidden">
            {LANGUAGE_FLAGS[currentLanguage]}
          </span>
        </Button>
      </DropdownMenuTrigger>
      
      <DropdownMenuContent align="end" className="w-56">
        {Object.entries(SUPPORTED_LANGUAGES).map(([code, name]) => (
          <DropdownMenuItem
            key={code}
            onClick={() => handleLanguageChange(code as SupportedLanguage)}
            className={`flex items-center gap-3 cursor-pointer ${
              currentLanguage === code ? 'bg-accent' : ''
            }`}
          >
            <span className="text-lg">{LANGUAGE_FLAGS[code as SupportedLanguage]}</span>
            <span className="flex-1">{name}</span>
            {currentLanguage === code && (
              <span className="text-xs text-muted-foreground">✓</span>
            )}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
};

// Hook personalizado para acceso rápido al selector
export const useLanguageSelector = () => {
  const { i18n } = useTranslation();
  
  const changeLanguage = async (language: SupportedLanguage) => {
    if ((i18n.language as SupportedLanguage) !== language) {
      await i18n.changeLanguage(language);
      document.documentElement.lang = language;
      
      // Manejar idiomas RTL
      const rtlLanguages: SupportedLanguage[] = ['ar', 'he', 'fa'];
      document.documentElement.dir = rtlLanguages.includes(language) ? 'rtl' : 'ltr';
    }
  };
  
  const getCurrentLanguage = (): SupportedLanguage => {
    return i18n.language as SupportedLanguage;
  };
  
  const isRTL = (language?: SupportedLanguage) => {
    const rtlLanguages: SupportedLanguage[] = ['ar', 'he', 'fa'];
    return rtlLanguages.includes(language || getCurrentLanguage());
  };
  
  return {
    changeLanguage,
    getCurrentLanguage,
    isRTL,
    currentLanguage: getCurrentLanguage()
  };
};

// Componente compacto para uso en navegación
export const CompactLanguageSelector: React.FC = () => {
  const { i18n } = useTranslation();
  const currentLanguage = i18n.language as SupportedLanguage;
  
  const handleLanguageChange = async (language: SupportedLanguage) => {
    if (language !== currentLanguage) {
      await i18n.changeLanguage(language);
      document.documentElement.lang = language;
      
      const rtlLanguages: SupportedLanguage[] = ['ar', 'he', 'fa'];
      document.documentElement.dir = rtlLanguages.includes(language) ? 'rtl' : 'ltr';
    }
  };
  
  return (
    <select
      value={currentLanguage}
      onChange={(e) => handleLanguageChange(e.target.value as SupportedLanguage)}
      className="bg-background border border-input rounded-md px-2 py-1 text-sm focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2"
    >
      {Object.entries(SUPPORTED_LANGUAGES).map(([code, name]) => (
        <option key={code} value={code}>
          {LANGUAGE_FLAGS[code as SupportedLanguage]} {name}
        </option>
      ))}
    </select>
  );
};

// HOC para envolver componentes con soporte RTL
export const withRTLSupport = <P extends object>(
  Component: React.ComponentType<P>
) => {
  return (props: P) => {
    const { isRTL } = useLanguageSelector();
    
    React.useEffect(() => {
      // Aplicar estilos RTL cuando sea necesario
      if (isRTL()) {
        document.body.classList.add('rtl');
      } else {
        document.body.classList.remove('rtl');
      }
      
      return () => {
        document.body.classList.remove('rtl');
      };
    }, [isRTL]);
    
    return <Component {...props} />;
  };
};

// Utilidades para formateo de números y fechas según el idioma
export const useLocalizedFormatting = () => {
  const { i18n } = useTranslation();
  const currentLanguage = i18n.language as SupportedLanguage;
  
  const formatNumber = (value: number, options?: Intl.NumberFormatOptions) => {
    return new Intl.NumberFormat(currentLanguage, options).format(value);
  };
  
  const formatDate = (date: Date, options?: Intl.DateTimeFormatOptions) => {
    return new Intl.DateTimeFormat(currentLanguage, options).format(date);
  };
  
  const formatCurrency = (amount: number, currency: string) => {
    return new Intl.NumberFormat(currentLanguage, {
      style: 'currency',
      currency
    }).format(amount);
  };
  
  const formatRelativeTime = (value: number, unit: Intl.RelativeTimeFormatUnit) => {
    return new Intl.RelativeTimeFormat(currentLanguage, { numeric: 'auto' })
      .format(value, unit);
  };
  
  return {
    formatNumber,
    formatDate,
    formatCurrency,
    formatRelativeTime
  };
};

export default LanguageSelector;
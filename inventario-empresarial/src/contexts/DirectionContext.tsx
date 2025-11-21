import React, { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { isRTLLanguage, RTL_LANGUAGES, type RTL_Language, type SupportedLanguage } from '@/i18n/config';

interface DirectionContextType {
  direction: 'ltr' | 'rtl';
  language: SupportedLanguage;
  isRTL: boolean;
  toggleLanguage: (language: SupportedLanguage) => void;
  supportedLanguages: typeof RTL_LANGUAGES;
}

const DirectionContext = createContext<DirectionContextType | undefined>(undefined);

export const useDirection = () => {
  const context = useContext(DirectionContext);
  if (!context) {
    throw new Error('useDirection must be used within a DirectionProvider');
  }
  return context;
};

interface DirectionProviderProps {
  children: ReactNode;
}

export const DirectionProvider: React.FC<DirectionProviderProps> = ({ children }) => {
  const { i18n } = useTranslation();
  
  const [direction, setDirection] = useState<'ltr' | 'rtl'>('ltr');
  const [language, setLanguage] = useState<SupportedLanguage>(
    (i18n.language as SupportedLanguage) || 'es'
  );

  // Efecto para actualizar la dirección cuando cambia el idioma
  useEffect(() => {
    const newDirection = isRTLLanguage(i18n.language) ? 'rtl' : 'ltr';
    setDirection(newDirection);
    setLanguage(i18n.language as SupportedLanguage);
    
    // Aplicar atributos al documento
    document.documentElement.dir = newDirection;
    document.documentElement.lang = i18n.language;
    
    // Aplicar clases CSS específicas para RTL
    if (newDirection === 'rtl') {
      document.documentElement.classList.add('rtl');
      document.documentElement.classList.remove('ltr');
    } else {
      document.documentElement.classList.add('ltr');
      document.documentElement.classList.remove('rtl');
    }
  }, [i18n.language]);

  // Función para cambiar idioma
  const toggleLanguage = (newLanguage: SupportedLanguage) => {
    i18n.changeLanguage(newLanguage);
  };

  const value: DirectionContextType = {
    direction,
    language,
    isRTL: direction === 'rtl',
    toggleLanguage,
    supportedLanguages: RTL_LANGUAGES,
  };

  return (
    <DirectionContext.Provider value={value}>
      {children}
    </DirectionContext.Provider>
  );
};
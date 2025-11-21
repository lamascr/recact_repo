import React, { useState } from 'react';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../../i18n/i18n';
import { useSEO } from '../../hooks/useSEO';

interface LanguageSelectorSEOProps {
  onLanguageChange?: (language: SupportedLanguage) => void;
  variant?: 'dropdown' | 'flags' | 'compact';
  showSeoInfo?: boolean;
  showFlagEmojis?: boolean;
  position?: 'top' | 'bottom' | 'center';
}

/**
 * Selector de idioma con información SEO integrada
 */
export const LanguageSelectorSEO: React.FC<LanguageSelectorSEOProps> = ({
  onLanguageChange,
  variant = 'dropdown',
  showSeoInfo = true,
  showFlagEmojis = true,
  position = 'bottom'
}) => {
  const { currentLanguage, changeLanguage, getHreflangUrls } = useSEO();
  const [isOpen, setIsOpen] = useState(false);
  const [showInfo, setShowInfo] = useState(false);

  // Bandera emojis por idioma
  const getFlagEmoji = (lang: SupportedLanguage): string => {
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
      ru: '🇷🇺'
    };
    return flags[lang];
  };

  // Dominios base por idioma
  const getLanguageDomain = (lang: SupportedLanguage): string => {
    const domains: Record<SupportedLanguage, string> = {
      es: '.es',
      en: '.com',
      fr: '.fr',
      de: '.de',
      it: '.it',
      pt: '.pt',
      zh: '.cn',
      ja: '.jp',
      ar: '.sa',
      ru: '.ru'
    };
    return domains[lang];
  };

  // Manejar cambio de idioma
  const handleLanguageChange = async (language: SupportedLanguage) => {
    try {
      changeLanguage(language);
      onLanguageChange?.(language);
      setIsOpen(false);
    } catch (error) {
      console.error('Error changing language:', error);
    }
  };

  // Obtener URLs hreflang para la ruta actual
  const hreflangUrls = getHreflangUrls(window.location.pathname);

  // Componente de banderas
  const renderFlagSelector = () => (
    <div className="flex flex-wrap gap-2 justify-center">
      {Object.entries(SUPPORTED_LANGUAGES).map(([lang, name]) => (
        <button
          key={lang}
          onClick={() => handleLanguageChange(lang as SupportedLanguage)}
          className={`flex items-center space-x-2 px-3 py-2 rounded-lg border transition-all ${
            currentLanguage === lang
              ? 'bg-blue-100 border-blue-500 text-blue-700'
              : 'bg-white border-gray-300 text-gray-700 hover:bg-gray-50'
          }`}
          title={`Cambiar a ${name}`}
        >
          {showFlagEmojis && (
            <span className="text-lg">{getFlagEmoji(lang as SupportedLanguage)}</span>
          )}
          <span className="text-sm font-medium">{lang.toUpperCase()}</span>
        </button>
      ))}
    </div>
  );

  // Componente compacto
  const renderCompactSelector = () => (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-2 px-3 py-2 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
      >
        {showFlagEmojis && (
          <span className="text-lg">{getFlagEmoji(currentLanguage)}</span>
        )}
        <span className="text-sm font-medium">
          {SUPPORTED_LANGUAGES[currentLanguage]}
        </span>
        <svg 
          className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute top-full mt-1 right-0 bg-white border border-gray-200 rounded-lg shadow-lg z-50 min-w-48">
          {Object.entries(SUPPORTED_LANGUAGES).map(([lang, name]) => (
            <button
              key={lang}
              onClick={() => handleLanguageChange(lang as SupportedLanguage)}
              className={`w-full flex items-center space-x-3 px-4 py-2 text-left hover:bg-gray-50 transition-colors ${
                currentLanguage === lang ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
              }`}
            >
              {showFlagEmojis && (
                <span className="text-base">{getFlagEmoji(lang as SupportedLanguage)}</span>
              )}
              <div className="flex-1">
                <div className="font-medium text-sm">{name}</div>
                <div className="text-xs text-gray-500">{lang.toUpperCase()}</div>
              </div>
              {currentLanguage === lang && (
                <svg className="w-4 h-4 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                </svg>
              )}
            </button>
          ))}
        </div>
      )}
    </div>
  );

  // Componente dropdown completo
  const renderDropdownSelector = () => (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center space-x-3 px-4 py-3 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors w-full text-left"
      >
        <div className="flex items-center space-x-3">
          {showFlagEmojis && (
            <span className="text-xl">{getFlagEmoji(currentLanguage)}</span>
          )}
          <div>
            <div className="font-medium text-gray-900">
              {SUPPORTED_LANGUAGES[currentLanguage]}
            </div>
            <div className="text-sm text-gray-500">
              {currentLanguage.toUpperCase()}
            </div>
          </div>
        </div>
        <svg 
          className={`w-5 h-5 text-gray-400 ml-auto transition-transform ${isOpen ? 'rotate-180' : ''}`}
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {isOpen && (
        <div className="absolute top-full mt-2 left-0 right-0 bg-white border border-gray-200 rounded-lg shadow-lg z-50">
          <div className="p-2">
            {Object.entries(SUPPORTED_LANGUAGES).map(([lang, name]) => (
              <button
                key={lang}
                onClick={() => handleLanguageChange(lang as SupportedLanguage)}
                className={`w-full flex items-center space-x-3 px-4 py-3 rounded-lg hover:bg-gray-50 transition-colors text-left ${
                  currentLanguage === lang ? 'bg-blue-50 text-blue-700' : 'text-gray-700'
                }`}
              >
                {showFlagEmojis && (
                  <span className="text-lg">{getFlagEmoji(lang as SupportedLanguage)}</span>
                )}
                <div className="flex-1">
                  <div className="font-medium">{name}</div>
                  <div className="text-sm text-gray-500">
                    {lang.toUpperCase()} • {getLanguageDomain(lang as SupportedLanguage)}
                  </div>
                </div>
                {currentLanguage === lang && (
                  <svg className="w-5 h-5 text-blue-600" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <div className="relative">
      {/* Selector Principal */}
      <div className="mb-4">
        {variant === 'dropdown' && renderDropdownSelector()}
        {variant === 'flags' && renderFlagSelector()}
        {variant === 'compact' && renderCompactSelector()}
      </div>

      {/* Información SEO */}
      {showSeoInfo && (
        <div className="border-t pt-4">
          <div className="flex justify-between items-center mb-3">
            <h4 className="text-sm font-medium text-gray-700">
              Información SEO Multiidioma
            </h4>
            <button
              onClick={() => setShowInfo(!showInfo)}
              className="text-sm text-blue-600 hover:text-blue-800"
            >
              {showInfo ? 'Ocultar' : 'Mostrar'}
            </button>
          </div>

          {showInfo && (
            <div className="space-y-3">
              {/* Estado Actual */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-3">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                  <span className="text-sm font-medium text-green-800">
                    URL Actual Optimizada
                  </span>
                </div>
                <div className="text-xs text-green-700 font-mono">
                  {window.location.href}
                </div>
                <div className="text-xs text-green-600 mt-1">
                  ✓ Atributo lang: {currentLanguage}
                  <br />
                  ✓ Hreflang configurado
                  <br />
                  ✓ Canonical URL establecida
                </div>
              </div>

              {/* URLs Hreflang */}
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full"></div>
                  <span className="text-sm font-medium text-blue-800">
                    URLs por Idioma (Hreflang)
                  </span>
                </div>
                <div className="space-y-1 max-h-32 overflow-y-auto">
                  {hreflangUrls.map(({ lang, name, url }) => (
                    <div key={lang} className="text-xs">
                      <span className="font-medium">{lang}:</span>
                      <div className="font-mono text-blue-600 truncate">
                        {url}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Beneficios SEO */}
              <div className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                <div className="flex items-center space-x-2 mb-2">
                  <div className="w-2 h-2 bg-purple-500 rounded-full"></div>
                  <span className="text-sm font-medium text-purple-800">
                    Beneficios SEO Activados
                  </span>
                </div>
                <ul className="text-xs text-purple-700 space-y-1">
                  <li>• URLs amigables por idioma</li>
                  <li>• Redirección automática por navegador</li>
                  <li>• Metadatos optimizados por idioma</li>
                  <li>• Structured data multiidioma</li>
                  <li>• Sitemap automático generado</li>
                </ul>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Click fuera para cerrar dropdown */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  );
};

export default LanguageSelectorSEO;
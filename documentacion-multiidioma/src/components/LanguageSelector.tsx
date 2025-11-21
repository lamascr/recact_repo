import React from 'react'
import { Check, Globe } from 'lucide-react'

interface LanguageSelectorProps {
  selected: string[]
  onChange: (languages: string[]) => void
  maxSelections?: number
  allowMultiple?: boolean
  className?: string
}

const AVAILABLE_LANGUAGES = [
  { code: 'es', name: 'Español', flag: '🇪🇸' },
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'fr', name: 'Français', flag: '🇫🇷' },
  { code: 'de', name: 'Deutsch', flag: '🇩🇪' },
  { code: 'it', name: 'Italiano', flag: '🇮🇹' },
  { code: 'pt', name: 'Português', flag: '🇵🇹' },
  { code: 'zh', name: '中文', flag: '🇨🇳' },
  { code: 'ja', name: '日本語', flag: '🇯🇵' },
  { code: 'ar', name: 'العربية', flag: '🇸🇦' },
  { code: 'ru', name: 'Русский', flag: '🇷🇺' },
  { code: 'ko', name: '한국어', flag: '🇰🇷' },
  { code: 'nl', name: 'Nederlands', flag: '🇳🇱' }
]

export function LanguageSelector({ 
  selected, 
  onChange, 
  maxSelections = 10,
  allowMultiple = true,
  className = ""
}: LanguageSelectorProps) {
  const [isOpen, setIsOpen] = React.useState(false)

  const toggleLanguage = (languageCode: string) => {
    if (!allowMultiple) {
      onChange([languageCode])
      return
    }

    if (selected.includes(languageCode)) {
      if (selected.length > 1) { // Siempre mantener al menos un idioma
        onChange(selected.filter(code => code !== languageCode))
      }
    } else {
      if (selected.length < maxSelections) {
        onChange([...selected, languageCode])
      }
    }
  }

  const selectedLanguages = AVAILABLE_LANGUAGES.filter(lang => 
    selected.includes(lang.code)
  )

  return (
    <div className={`relative ${className}`}>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
      >
        <Globe className="h-4 w-4 mr-2 text-gray-400" />
        <span className="mr-2">
          {selectedLanguages.length === 1 
            ? selectedLanguages[0].name
            : `${selectedLanguages.length} idiomas`
          }
        </span>
        {selectedLanguages.length > 0 && (
          <span className="text-xs text-gray-500">
            {selectedLanguages.map(lang => lang.flag).join(' ')}
          </span>
        )}
      </button>

      {isOpen && (
        <div className="absolute right-0 mt-2 w-80 bg-white rounded-md shadow-lg ring-1 ring-black ring-opacity-5 z-50">
          <div className="py-1">
            <div className="px-4 py-2 text-xs font-medium text-gray-500 uppercase tracking-wider border-b border-gray-200">
              Seleccionar idiomas
            </div>
            
            <div className="max-h-64 overflow-y-auto">
              {AVAILABLE_LANGUAGES.map((language) => {
                const isSelected = selected.includes(language.code)
                const isDisabled = !isSelected && selected.length >= maxSelections

                return (
                  <button
                    key={language.code}
                    onClick={() => !isDisabled && toggleLanguage(language.code)}
                    disabled={isDisabled}
                    className={`
                      w-full text-left px-4 py-2 text-sm hover:bg-gray-50 flex items-center justify-between
                      ${isSelected ? 'bg-blue-50 text-blue-700' : 'text-gray-700'}
                      ${isDisabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'}
                    `}
                  >
                    <div className="flex items-center">
                      <span className="mr-3 text-base">{language.flag}</span>
                      <span className="font-medium">{language.name}</span>
                      <span className="ml-2 text-xs text-gray-500">({language.code})</span>
                    </div>
                    
                    {isSelected && (
                      <Check className="h-4 w-4 text-blue-600" />
                    )}
                  </button>
                )
              })}
            </div>

            {selected.length > 0 && (
              <div className="border-t border-gray-200 px-4 py-2">
                <div className="text-xs text-gray-500 mb-2">
                  Seleccionados ({selected.length}/{maxSelections}):
                </div>
                <div className="flex flex-wrap gap-1">
                  {selectedLanguages.map((language) => (
                    <span
                      key={language.code}
                      className="inline-flex items-center px-2 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800"
                    >
                      <span className="mr-1">{language.flag}</span>
                      {language.code}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Overlay para cerrar el dropdown */}
      {isOpen && (
        <div 
          className="fixed inset-0 z-40" 
          onClick={() => setIsOpen(false)}
        />
      )}
    </div>
  )
}
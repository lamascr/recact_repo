import { useEffect, useState } from 'react';
import { useDirection } from '@/contexts/DirectionContext';
import { type SupportedLanguage } from '@/i18n/config';

interface FontConfig {
  family: string;
  weights: number[];
  subsets: string[];
  displayName: string;
}

interface RTLFontHook {
  currentFont: string;
  isFontLoaded: boolean;
  loadFont: (language: SupportedLanguage) => Promise<boolean>;
  preloadFonts: () => void;
  fontStatus: Record<string, boolean>;
}

// Configuración de fuentes RTL
const RTL_FONTS: Record<string, FontConfig> = {
  ar: {
    family: 'Cairo',
    weights: [300, 400, 500, 600, 700],
    subsets: ['arabic', 'latin'],
    displayName: 'Cairo - Fuente Árabe'
  },
  he: {
    family: 'Rubik',
    weights: [300, 400, 500, 600, 700],
    subsets: ['hebrew', 'latin'],
    displayName: 'Rubik - Fuente Hebrea'
  },
  fa: {
    family: 'Vazirmatn',
    weights: [300, 400, 500, 600, 700],
    subsets: ['persian', 'latin'],
    displayName: 'Vazirmatn - Fuente Persa'
  }
};

// Fuente por defecto para idiomas LTR
const DEFAULT_LTR_FONT = 'Inter';

// URLs de Google Fonts para carga dinámica
const FONT_URLS: Record<string, string> = {
  ar: 'https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700&display=swap',
  he: 'https://fonts.googleapis.com/css2?family=Rubik:wght@300;400;500;600;700&display=swap',
  fa: 'https://fonts.googleapis.com/css2?family=Vazirmatn:wght@300;400;500;600;700&display=swap',
  ltr: 'https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap'
};

// Función para cargar una fuente específica
const loadFontFace = async (fontFamily: string, fontUrl: string): Promise<boolean> => {
  return new Promise((resolve, reject) => {
    // Verificar si la fuente ya está cargada
    if (document.fonts && document.fonts.check(`1em ${fontFamily}`)) {
      resolve(true);
      return;
    }

    // Crear elemento link para la fuente
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = fontUrl;
    
    link.onload = () => {
      // Esperar un momento para que la fuente se cargue
      setTimeout(() => {
        if (document.fonts && document.fonts.check(`1em ${fontFamily}`)) {
          resolve(true);
        } else {
          // Intentar cargar la fuente manualmente
          document.fonts.load(`1em ${fontFamily}`).then(() => {
            resolve(true);
          }).catch(() => reject(false));
        }
      }, 100);
    };
    
    link.onerror = () => reject(false);
    
    document.head.appendChild(link);
  });
};

// Función para crear CSS dinámico para una fuente
const createFontCSS = (fontFamily: string, weights: number[]): string => {
  const fontFaceRules = weights.map(weight => `
    @font-face {
      font-family: '${fontFamily}';
      font-style: normal;
      font-weight: ${weight};
      font-display: swap;
      src: url('https://fonts.gstatic.com/s/${fontFamily.toLowerCase()}/v35/*-${weight}.woff2') format('woff2');
    }
  `).join('\n');
  
  return `
    .font-${fontFamily.toLowerCase()} {
      font-family: '${fontFamily}', sans-serif;
    }
    ${fontFaceRules}
  `;
};

// Hook principal para gestión de fuentes RTL
export const useRTLFonts = (): RTLFontHook => {
  const { language, isRTL } = useDirection();
  const [currentFont, setCurrentFont] = useState(DEFAULT_LTR_FONT);
  const [isFontLoaded, setIsFontLoaded] = useState(true);
  const [fontStatus, setFontStatus] = useState<Record<string, boolean>>({});

  // Cargar fuente para un idioma específico
  const loadFont = async (targetLanguage: SupportedLanguage): Promise<boolean> => {
    try {
      setIsFontLoaded(false);

      // Determinar la fuente según el idioma
      let fontFamily = DEFAULT_LTR_FONT;
      let fontUrl = FONT_URLS.ltr;

      if (isRTLLanguage(targetLanguage)) {
        const fontConfig = RTL_FONTS[targetLanguage];
        if (fontConfig) {
          fontFamily = fontConfig.family;
          fontUrl = FONT_URLS[targetLanguage];
        }
      }

      // Cargar la fuente
      const success = await loadFontFace(fontFamily, fontUrl);
      
      if (success) {
        setCurrentFont(fontFamily);
        setFontStatus(prev => ({ ...prev, [targetLanguage]: true }));
        
        // Aplicar la fuente al documento
        applyFontToDocument(fontFamily, targetLanguage);
      }

      setIsFontLoaded(success);
      return success;
    } catch (error) {
      console.warn(`Error loading font for language ${targetLanguage}:`, error);
      setIsFontLoaded(false);
      return false;
    }
  };

  // Precargar todas las fuentes RTL
  const preloadFonts = () => {
    Object.entries(RTL_FONTS).forEach(([lang, config]) => {
      if (!fontStatus[lang]) {
        loadFont(lang as SupportedLanguage).then(success => {
          if (success) {
            console.log(`✅ Font preloaded successfully for ${lang}`);
          } else {
            console.warn(`❌ Failed to preload font for ${lang}`);
          }
        });
      }
    });
  };

  // Aplicar fuente al documento
  const applyFontToDocument = (fontFamily: string, lang: string) => {
    const htmlElement = document.documentElement;
    const bodyElement = document.body;

    // Remover clases de fuente anteriores
    htmlElement.classList.remove(
      'font-cairo', 'font-rubik', 'font-vazirmatn', 'font-inter'
    );

    // Añadir la nueva clase de fuente
    const fontClassName = `font-${fontFamily.toLowerCase()}`;
    htmlElement.classList.add(fontClassName);

    // Aplicar estilos adicionales específicos del idioma
    if (isRTLLanguage(lang)) {
      bodyElement.classList.add('using-rtl-font');
      htmlElement.classList.add('rtl-font-active');
      
      // Configurar CSS específico para el idioma
      const fontConfig = RTL_FONTS[lang];
      if (fontConfig) {
        bodyElement.style.fontFamily = `'${fontConfig.family}', sans-serif`;
      }
    } else {
      bodyElement.classList.remove('using-rtl-font');
      htmlElement.classList.remove('rtl-font-active');
      bodyElement.style.fontFamily = "'Inter', sans-serif";
    }
  };

  // Efecto para cargar fuente cuando cambia el idioma
  useEffect(() => {
    loadFont(language);
  }, [language]);

  // Precargar fuentes en idle time
  useEffect(() => {
    if ('requestIdleCallback' in window) {
      (window as any).requestIdleCallback(() => {
        preloadFonts();
      });
    } else {
      setTimeout(preloadFonts, 1000);
    }
  }, []);

  return {
    currentFont,
    isFontLoaded,
    loadFont,
    preloadFonts,
    fontStatus
  };
};

// Función helper para verificar si un idioma es RTL
const isRTLLanguage = (language: string): boolean => {
  return ['ar', 'he', 'fa'].includes(language);
};

// Hook para font loading con fallback
export const useFontWithFallback = () => {
  const [fontLoaded, setFontLoaded] = useState(false);
  const [fallbackActive, setFallbackActive] = useState(false);

  const loadFontWithFallback = async (primaryFont: string, fallbackFont: string) => {
    try {
      setFallbackActive(false);
      const success = await loadFontFace(primaryFont, FONT_URLS[primaryFont.toLowerCase()] || FONT_URLS.ltr);
      
      if (success) {
        setFontLoaded(true);
        return primaryFont;
      } else {
        // Fallback a fuente del sistema
        setFallbackActive(true);
        setFontLoaded(true);
        return fallbackFont;
      }
    } catch (error) {
      setFallbackActive(true);
      setFontLoaded(true);
      return fallbackFont;
    }
  };

  return {
    fontLoaded,
    fallbackActive,
    loadFontWithFallback
  };
};

// Hook para rendimiento de fuentes
export const useFontPerformance = () => {
  const [loadingMetrics, setLoadingMetrics] = useState<Record<string, number>>({});

  const measureFontLoadTime = async (fontFamily: string): Promise<number> => {
    const startTime = performance.now();
    
    try {
      if (document.fonts) {
        await document.fonts.load(`1em ${fontFamily}`);
      }
      
      const endTime = performance.now();
      const loadTime = endTime - startTime;
      
      setLoadingMetrics(prev => ({ ...prev, [fontFamily]: loadTime }));
      return loadTime;
    } catch (error) {
      console.warn(`Error measuring font load time for ${fontFamily}:`, error);
      return -1;
    }
  };

  const getAverageLoadTime = (): number => {
    const times = Object.values(loadingMetrics);
    if (times.length === 0) return 0;
    return times.reduce((sum, time) => sum + time, 0) / times.length;
  };

  return {
    loadingMetrics,
    measureFontLoadTime,
    getAverageLoadTime
  };
};

// Componente para carga de fuentes
export const FontLoader: React.FC<{ 
  children: React.ReactNode;
  showLoading?: boolean;
}> = ({ children, showLoading = true }) => {
  const { isFontLoaded } = useRTLFonts();

  if (!isFontLoaded && showLoading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
        <span className="ml-2 text-gray-600">Cargando fuentes...</span>
      </div>
    );
  }

  return <>{children}</>;
};

// Utilidades para debugging de fuentes
export const debugFonts = {
  // Mostrar información de fuentes cargadas
  logLoadedFonts: () => {
    if (document.fonts) {
      console.group('🔤 Loaded Fonts');
      document.fonts.forEach(font => {
        console.log(`Font: ${font.family} (${font.weight} ${font.style})`);
      });
      console.groupEnd();
    }
  },

  // Verificar si una fuente específica está cargada
  isFontLoaded: (fontFamily: string): boolean => {
    return document.fonts ? document.fonts.check(`1em ${fontFamily}`) : false;
  },

  // Forzar recargar una fuente
  reloadFont: (fontFamily: string): Promise<void> => {
    return document.fonts ? document.fonts.load(`1em ${fontFamily}`) : Promise.resolve();
  }
};

export default useRTLFonts;
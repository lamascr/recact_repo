import { useEffect, useCallback, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../i18n/i18n';
import { seoManager, type SEOMetadata } from '../lib/seo-manager';

interface UseSEOOptions {
  route?: string;
  customMeta?: Partial<SEOMetadata>;
  updateOnRouteChange?: boolean;
}

/**
 * Hook personalizado para manejar SEO multiidioma en componentes React
 */
export const useSEO = (options: UseSEOOptions = {}) => {
  const location = useLocation();
  const [currentLanguage, setCurrentLanguage] = useState<SupportedLanguage>('es');
  const [seoMetadata, setSeoMetadata] = useState<SEOMetadata | null>(null);
  const [seoAnalysis, setSeoAnalysis] = useState<{
    score: number;
    issues: string[];
    recommendations: string[];
    metadata: Partial<SEOMetadata>;
  } | null>(null);

  // Detectar idioma actual del navegador
  const detectBrowserLanguage = useCallback((): SupportedLanguage => {
    const browserLang = navigator.language.toLowerCase().split('-')[0];
    return (SUPPORTED_LANGUAGES[browserLang as SupportedLanguage] ? browserLang : 'es') as SupportedLanguage;
  }, []);

  // Generar metadatos SEO
  const generateMetadata = useCallback((route: string, language: SupportedLanguage) => {
    const metadata = seoManager.generateSEO(route, language, options.customMeta);
    setSeoMetadata(metadata);
    
    // Aplicar metadatos al documento
    seoManager.applyMetadata(metadata);
    
    return metadata;
  }, [options.customMeta]);

  // Actualizar SEO basado en la ruta actual
  const updateSEO = useCallback((route?: string) => {
    const currentRoute = route || location.pathname;
    const language = detectBrowserLanguage();
    setCurrentLanguage(language);
    
    return generateMetadata(currentRoute, language);
  }, [location.pathname, detectBrowserLanguage, generateMetadata]);

  // Analizar SEO actual
  const analyzeSEO = useCallback(() => {
    const analysis = seoManager.analyzeSEO();
    setSeoAnalysis(analysis);
    return analysis;
  }, []);

  // Redirigir automáticamente por idioma del navegador
  const redirectByBrowserLanguage = useCallback((currentRoute: string = '/') => {
    const browserLanguage = detectBrowserLanguage();
    const currentLang = new URLSearchParams(window.location.search).get('lng') || 
                       localStorage.getItem('i18nextLng') || 
                       browserLanguage;

    // Solo redirigir si el idioma actual es diferente del idioma del navegador
    if (currentLang !== browserLanguage && SUPPORTED_LANGUAGES[browserLanguage]) {
      // Guardar preferencia
      localStorage.setItem('i18nextLng', browserLanguage);
      
      // Redirigir con el idioma correcto
      const newUrl = `/${browserLanguage}${currentRoute}`;
      window.history.replaceState(null, '', newUrl);
      
      // Actualizar SEO
      setTimeout(() => generateMetadata(newUrl, browserLanguage), 100);
    }
  }, [detectBrowserLanguage, generateMetadata]);

  // Función para cambiar idioma y actualizar SEO
  const changeLanguage = useCallback((newLanguage: SupportedLanguage, route?: string) => {
    const targetRoute = route || location.pathname;
    
    // Actualizar URL con prefijo de idioma
    const newPath = `/${newLanguage}${targetRoute}`;
    window.history.pushState(null, '', newPath);
    
    // Actualizar metadatos
    generateMetadata(newPath, newLanguage);
    
    // Actualizar documento HTML lang
    document.documentElement.lang = newLanguage;
    
    // Guardar preferencia
    localStorage.setItem('i18nextLng', newLanguage);
  }, [location.pathname, generateMetadata]);

  // Función para generar sitemap
  const generateSitemap = useCallback(() => {
    return seoManager.generateSitemapXML();
  }, []);

  // Función para obtener URLs hreflang
  const getHreflangUrls = useCallback((route: string) => {
    const baseUrls = Object.entries(SUPPORTED_LANGUAGES).map(([lang, name]) => ({
      lang,
      name,
      url: `/${lang}${route}`
    }));
    return baseUrls;
  }, []);

  // Efectos
  useEffect(() => {
    if (options.updateOnRouteChange !== false) {
      updateSEO();
    }
  }, [location.pathname, updateSEO, options.updateOnRouteChange]);

  // Efecto para redirección automática al cargar
  useEffect(() => {
    if (!location.pathname.startsWith('/')) {
      redirectByBrowserLanguage(location.pathname);
    }
  }, [location.pathname, redirectByBrowserLanguage]);

  // Efecto para aplicar idioma inicial
  useEffect(() => {
    const savedLanguage = localStorage.getItem('i18nextLng');
    const browserLanguage = detectBrowserLanguage();
    const finalLanguage = (savedLanguage && SUPPORTED_LANGUAGES[savedLanguage as SupportedLanguage]) 
                         ? savedLanguage as SupportedLanguage 
                         : browserLanguage;
    
    document.documentElement.lang = finalLanguage;
    setCurrentLanguage(finalLanguage);
  }, [detectBrowserLanguage]);

  return {
    // Estado actual
    currentLanguage,
    seoMetadata,
    seoAnalysis,
    
    // Funciones principales
    updateSEO,
    changeLanguage,
    analyzeSEO,
    generateSitemap,
    redirectByBrowserLanguage,
    
    // Utilidades
    getHreflangUrls,
    
    // Información de idiomas
    supportedLanguages: SUPPORTED_LANGUAGES,
    detectBrowserLanguage
  };
};

export default useSEO;
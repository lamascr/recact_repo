import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../i18n/i18n';

/**
 * Utilidades para manejo de URLs multiidioma y SEO
 */

// Configuración de URLs base por idioma
export const BASE_URLS: Record<SupportedLanguage, string> = {
  es: 'https://valvesystem.es',
  en: 'https://valvesystem.com',
  fr: 'https://valvesystem.fr',
  de: 'https://valvesystem.de',
  it: 'https://valvesystem.it',
  pt: 'https://valvesystem.pt',
  zh: 'https://valvesystem.cn',
  ja: 'https://valvesystem.jp',
  ar: 'https://valvesystem.sa',
  ru: 'https://valvesystem.ru'
};

// Dominios por idioma
export const DOMAINS: Record<SupportedLanguage, string> = {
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

// Códigos de idioma para hreflang
export const HREFLANG_CODES: Record<SupportedLanguage, string> = {
  es: 'es',
  en: 'en',
  fr: 'fr',
  de: 'de',
  it: 'it',
  pt: 'pt',
  zh: 'zh-CN',
  ja: 'ja',
  ar: 'ar',
  ru: 'ru'
};

// Mapear códigos de idioma del navegador a códigos hreflang
export const BROWSER_LANGUAGE_MAP: Record<string, SupportedLanguage> = {
  'es': 'es', 'es-ES': 'es', 'es-MX': 'es', 'es-AR': 'es', 'es-CL': 'es', 'es-CO': 'es', 'es-PE': 'es', 'es-VE': 'es', 'es-UY': 'es', 'es-PY': 'es', 'es-BO': 'es', 'es-EC': 'es', 'es-GT': 'es', 'es-HN': 'es', 'es-SV': 'es', 'es-NI': 'es', 'es-CR': 'es', 'es-PA': 'es', 'es-DO': 'es', 'es-PR': 'es', 'es-CU': 'es',
  'en': 'en', 'en-US': 'en', 'en-GB': 'en', 'en-CA': 'en', 'en-AU': 'en', 'en-NZ': 'en', 'en-IE': 'en', 'en-ZA': 'en', 'en-IN': 'en', 'en-PK': 'en', 'en-BD': 'en', 'en-NG': 'en', 'en-GH': 'en', 'en-KE': 'en', 'en-UG': 'en', 'en-TZ': 'en', 'en-ZM': 'en', 'en-ZW': 'en', 'en-BW': 'en', 'en-NA': 'en', 'en-LS': 'en', 'en-SZ': 'en', 'en-MW': 'en', 'en-MU': 'en', 'en-SG': 'en', 'en-MY': 'en', 'en-PH': 'en', 'en-ID': 'en', 'en-TH': 'en', 'en-VN': 'en', 'en-MM': 'en', 'en-KH': 'en', 'en-LA': 'en', 'en-MV': 'en', 'en-BT': 'en', 'en-NP': 'en', 'en-LK': 'en', 'en-MV': 'en', 'en-MW': 'en', 'en-SD': 'en', 'en-SS': 'en', 'en-ER': 'en', 'en-DJ': 'en', 'en-SO': 'en', 'en-KM': 'en', 'en-MG': 'en', 'en-MU': 'en', 'en-RE': 'en', 'en-YT': 'en', 'en-MF': 'en', 'en-BL': 'en', 'en-GF': 'en', 'en-PF': 'en', 'en-NC': 'en', 'en-WF': 'en', 'en-TV': 'en', 'en-FM': 'en', 'en-MH': 'en', 'en-KI': 'en', 'en-NR': 'en', 'en-PW': 'en', 'en-SB': 'en', 'en-VU': 'en', 'en-TO': 'en', 'en-WS': 'en', 'en-PG': 'en', 'en-FJ': 'en', 'en-NU': 'en', 'en-CK': 'en', 'en-WS': 'en', 'en-AI': 'en', 'en-AG': 'en', 'en-BS': 'en', 'en-BB': 'en', 'en-BZ': 'en', 'en-VG': 'en', 'en-KY': 'en', 'en-DM': 'en', 'en-GD': 'en', 'en-GY': 'en', 'en-HT': 'en', 'en-JM': 'en', 'en-MS': 'en', 'en-KN': 'en', 'en-LC': 'en', 'en-VC': 'en', 'en-TT': 'en',
  'fr': 'fr', 'fr-FR': 'fr', 'fr-CA': 'fr', 'fr-BE': 'fr', 'fr-CH': 'fr', 'fr-LU': 'fr', 'fr-MC': 'fr', 'fr-DZ': 'fr', 'fr-MA': 'fr', 'fr-TN': 'fr', 'fr-ML': 'fr', 'fr-SN': 'fr', 'fr-MR': 'fr', 'fr-ML': 'fr', 'fr-NE': 'fr', 'fr-TD': 'fr', 'fr-CM': 'fr', 'fr-CF': 'fr', 'fr-TG': 'fr', 'fr-BJ': 'fr', 'fr-GH': 'fr', 'fr-CI': 'fr', 'fr-LR': 'fr', 'fr-SL': 'fr', 'fr-GW': 'fr', 'fr-GN': 'fr', 'fr-BF': 'fr', 'fr-NE': 'fr', 'fr-ML': 'fr', 'fr-DJ': 'fr', 'fr-ER': 'fr', 'fr-SO': 'fr', 'fr-KM': 'fr', 'fr-MG': 'fr', 'fr-MU': 'fr', 'fr-RE': 'fr', 'fr-YT': 'fr', 'fr-GF': 'fr', 'fr-PF': 'fr', 'fr-NC': 'fr', 'fr-WF': 'fr', 'fr-VU': 'fr', 'fr-NU': 'fr', 'fr-FJ': 'fr', 'fr-WS': 'fr', 'fr-AR': 'fr', 'fr-UY': 'fr', 'fr-PY': 'fr', 'fr-BO': 'fr', 'fr-PE': 'fr', 'fr-EC': 'fr', 'fr-CO': 'fr', 'fr-VE': 'fr', 'fr-GY': 'fr', 'fr-SR': 'fr', 'fr-GF': 'fr',
  'de': 'de', 'de-DE': 'de', 'de-AT': 'de', 'de-CH': 'de', 'de-LU': 'de', 'de-LI': 'de',
  'it': 'it', 'it-IT': 'it', 'it-CH': 'it', 'it-SM': 'it', 'it-VA': 'it',
  'pt': 'pt', 'pt-BR': 'pt', 'pt-PT': 'pt', 'pt-AO': 'pt', 'pt-MZ': 'pt', 'pt-GW': 'pt', 'pt-ST': 'pt', 'pt-CV': 'pt', 'pt-TL': 'pt',
  'zh': 'zh', 'zh-CN': 'zh', 'zh-TW': 'zh', 'zh-HK': 'zh', 'zh-SG': 'zh', 'zh-MY': 'zh',
  'ja': 'ja', 'ja-JP': 'ja',
  'ar': 'ar', 'ar-SA': 'ar', 'ar-AE': 'ar', 'ar-EG': 'ar', 'ar-MA': 'ar', 'ar-DZ': 'ar', 'ar-TN': 'ar', 'ar-LY': 'ar', 'ar-SD': 'ar', 'ar-SS': 'ar', 'ar-ER': 'ar', 'ar-DJ': 'ar', 'ar-SO': 'ar', 'ar-KM': 'ar', 'ar-YE': 'ar', 'ar-OM': 'ar', 'ar-QA': 'ar', 'ar-BH': 'ar', 'ar-KW': 'ar', 'ar-IQ': 'ar', 'ar-JO': 'ar', 'ar-LB': 'ar', 'ar-SY': 'ar', 'ar-PS': 'ar', 'ar-IL': 'ar', 'ar-MR': 'ar', 'ar-ML': 'ar', 'ar-NE': 'ar', 'ar-TD': 'ar', 'ar-CM': 'ar', 'ar-CF': 'ar', 'ar-CG': 'ar', 'ar-CD': 'ar', 'ar-GA': 'ar', 'ar-GQ': 'ar', 'ar-ST': 'ar', 'ar-AO': 'ar', 'ar-ZM': 'ar', 'ar-ZW': 'ar', 'ar-BW': 'ar', 'ar-NA': 'ar', 'ar-LS': 'ar', 'ar-SZ': 'ar', 'ar-MW': 'ar', 'ar-MZ': 'ar', 'ar-MU': 'ar', 'ar-RE': 'ar', 'ar-YT': 'ar', 'ar-MF': 'ar', 'ar-BL': 'ar', 'ar-GF': 'ar', 'ar-PF': 'ar', 'ar-NC': 'ar', 'ar-WF': 'ar', 'ar-TV': 'ar', 'ar-FM': 'ar', 'ar-MH': 'ar', 'ar-KI': 'ar', 'ar-NR': 'ar', 'ar-PW': 'ar', 'ar-SB': 'ar', 'ar-VU': 'ar', 'ar-TO': 'ar', 'ar-WS': 'ar', 'ar-PG': 'ar', 'ar-FJ': 'ar', 'ar-NU': 'ar', 'ar-CK': 'ar',
  'ru': 'ru', 'ru-RU': 'ru', 'ru-BY': 'ru', 'ru-KZ': 'ru', 'ru-KG': 'ru', 'ru-UZ': 'ru', 'ru-TJ': 'ru', 'ru-AZ': 'ru', 'ru-AM': 'ru', 'ru-GE': 'ru', 'ru-UA': 'ru', 'ru-MD': 'ru'
};

// Clase principal para manejo de URLs multiidioma
export class URLManager {
  private static instance: URLManager;

  public static getInstance(): URLManager {
    if (!URLManager.instance) {
      URLManager.instance = new URLManager();
    }
    return URLManager.instance;
  }

  /**
   * Construye una URL completa con prefijo de idioma
   */
  buildMultilingualUrl(
    routePath: string, 
    language: SupportedLanguage, 
    includeDomain: boolean = false
  ): string {
    const cleanPath = routePath.startsWith('/') ? routePath : `/${routePath}`;
    
    if (includeDomain) {
      const baseUrl = BASE_URLS[language];
      return `${baseUrl}${cleanPath}`;
    }
    
    return `/${language}${cleanPath}`;
  }

  /**
   * Extrae el idioma de una URL
   */
  extractLanguageFromUrl(url: string): SupportedLanguage {
    const path = new URL(url).pathname;
    const segments = path.split('/').filter(Boolean);
    
    if (segments[0] && SUPPORTED_LANGUAGES[segments[0] as SupportedLanguage]) {
      return segments[0] as SupportedLanguage;
    }
    
    return 'es'; // Idioma por defecto
  }

  /**
   * Convierte una URL de un idioma a otro
   */
  translateUrl(url: string, targetLanguage: SupportedLanguage): string {
    const currentLanguage = this.extractLanguageFromUrl(url);
    const urlObj = new URL(url);
    const path = urlObj.pathname;
    
    // Remover prefijo de idioma actual
    const cleanPath = this.removeLanguagePrefix(path);
    const newPath = this.buildMultilingualUrl(cleanPath, targetLanguage);
    
    // Construir nueva URL
    const newUrl = new URL(url);
    newUrl.pathname = newPath;
    
    return newUrl.toString();
  }

  /**
   * Remueve el prefijo de idioma de una ruta
   */
  removeLanguagePrefix(path: string): string {
    const segments = path.split('/').filter(Boolean);
    
    if (segments[0] && SUPPORTED_LANGUAGES[segments[0] as SupportedLanguage]) {
      return '/' + segments.slice(1).join('/');
    }
    
    return path;
  }

  /**
   * Obtiene todas las versiones de una URL en diferentes idiomas
   */
  getAllLanguageVersions(basePath: string): Record<SupportedLanguage, string> {
    const versions: Partial<Record<SupportedLanguage, string>> = {};
    
    Object.keys(SUPPORTED_LANGUAGES).forEach(lang => {
      versions[lang as SupportedLanguage] = this.buildMultilingualUrl(
        basePath, 
        lang as SupportedLanguage
      );
    });
    
    return versions as Record<SupportedLanguage, string>;
  }

  /**
   * Genera el conjunto completo de URLs hreflang para una página
   */
  generateHreflangUrls(
    routePath: string, 
    includeDomain: boolean = true
  ): Record<string, string> {
    const hreflangUrls: Record<string, string> = {};
    
    Object.entries(HREFLANG_CODES).forEach(([lang, hreflangCode]) => {
      const url = includeDomain 
        ? this.buildMultilingualUrl(routePath, lang as SupportedLanguage, true)
        : this.buildMultilingualUrl(routePath, lang as SupportedLanguage, false);
      
      hreflangUrls[hreflangCode] = url;
    });
    
    return hreflangUrls;
  }

  /**
   * Verifica si una URL tiene el formato correcto para SEO multiidioma
   */
  validateMultilingualUrl(url: string): {
    isValid: boolean;
    issues: string[];
    suggestions: string[];
  } {
    const issues: string[] = [];
    const suggestions: string[] = [];
    const urlObj = new URL(url);
    const path = urlObj.pathname;
    
    // Verificar si tiene prefijo de idioma
    const hasLanguagePrefix = path.split('/').filter(Boolean)[0] && 
                             SUPPORTED_LANGUAGES[path.split('/').filter(Boolean)[0] as SupportedLanguage];
    
    if (!hasLanguagePrefix) {
      issues.push('URL no tiene prefijo de idioma');
      suggestions.push('Agregar prefijo de idioma (ej: /es/, /en/, /fr/)');
    }
    
    // Verificar estructura de la URL
    if (path.length === 0 || path === '/') {
      suggestions.push('Considerar usar URLs más descriptivas para mejor SEO');
    }
    
    // Verificar caracteres especiales
    if (encodeURIComponent(path) !== path) {
      suggestions.push('URL contiene caracteres que deben ser codificados');
    }
    
    return {
      isValid: issues.length === 0,
      issues,
      suggestions
    };
  }

  /**
   * Detecta el idioma preferido del usuario
   */
  detectUserPreferredLanguage(): SupportedLanguage {
    // 1. Verificar localStorage
    const savedLanguage = localStorage.getItem('i18nextLng');
    if (savedLanguage && SUPPORTED_LANGUAGES[savedLanguage as SupportedLanguage]) {
      return savedLanguage as SupportedLanguage;
    }
    
    // 2. Verificar cookie
    const cookies = document.cookie.split(';');
    for (const cookie of cookies) {
      const [name, value] = cookie.trim().split('=');
      if (name === 'i18nextLng' && SUPPORTED_LANGUAGES[value as SupportedLanguage]) {
        return value as SupportedLanguage;
      }
    }
    
    // 3. Detectar idioma del navegador
    const browserLang = navigator.language.toLowerCase();
    
    // Mapear idioma del navegador a idioma soportado
    for (const [browserCode, supportedLang] of Object.entries(BROWSER_LANGUAGE_MAP)) {
      if (browserLang.startsWith(browserCode)) {
        return supportedLang;
      }
    }
    
    // 4. Fallback
    return 'es';
  }

  /**
   * Genera breadcrumbs SEO-friendly para una URL multiidioma
   */
  generateBreadcrumbs(url: string): Array<{ name: string; url: string; language: string }> {
    const language = this.extractLanguageFromUrl(url);
    const cleanPath = this.removeLanguagePrefix(new URL(url).pathname);
    const segments = cleanPath.split('/').filter(Boolean);
    
    const breadcrumbs = [];
    
    // Agregar inicio
    breadcrumbs.push({
      name: 'Inicio',
      url: this.buildMultilingualUrl('/', language),
      language
    });
    
    // Construir breadcrumbs progresivamente
    let currentPath = '';
    for (let i = 0; i < segments.length; i++) {
      currentPath += `/${segments[i]}`;
      breadcrumbs.push({
        name: segments[i].charAt(0).toUpperCase() + segments[i].slice(1).replace(/-/g, ' '),
        url: this.buildMultilingualUrl(currentPath, language),
        language
      });
    }
    
    return breadcrumbs;
  }
}

// Instancia singleton
export const urlManager = URLManager.getInstance();

// Utilidades adicionales
export const SEOUtils = {
  /**
   * Formatea una URL para que sea SEO-friendly
   */
  formatUrlForSEO: (text: string): string => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^\w\s-]/g, '')
      .replace(/\s+/g, '-')
      .replace(/-+/g, '-');
  },

  /**
   * Genera un slug SEO-friendly
   */
  generateSlug: (text: string, language: SupportedLanguage): string => {
    const slug = SEOUtils.formatUrlForSEO(text);
    
    // Agregar prefijo de idioma si es necesario
    if (!slug.startsWith(`/${language}/`)) {
      return `/${language}/${slug}`;
    }
    
    return slug;
  },

  /**
   * Verifica si una ruta es una ruta válida del sistema
   */
  isValidSystemRoute: (route: string): boolean => {
    const VALID_ROUTES = [
      '/', '/dashboard', '/inventory', '/categories', '/warehouse-map',
      '/qr-codes', '/advanced-search', '/alerts', '/analytics', '/audit',
      '/api-integration', '/enterprise-apis', '/ml-predictions',
      '/iot-monitoring', '/workflows', '/reports', '/navision', '/settings'
    ];
    
    const cleanRoute = route.split('?')[0]; // Remover query parameters
    const cleanPath = urlManager.removeLanguagePrefix(cleanRoute);
    
    return VALID_ROUTES.includes(cleanPath);
  }
};
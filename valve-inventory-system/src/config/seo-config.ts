// Configuración principal de SEO multiidioma
import { type SupportedLanguage } from '../i18n/i18n';

// Configuración global de SEO
export const SEO_CONFIG = {
  // URLs base por idioma
  BASE_URLS: {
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
  },
  
  // Configuración de redirección automática
  AUTO_REDIRECT: {
    enabled: true,
    showNotification: true,
    fallbackLanguage: 'es' as SupportedLanguage,
    detectionOrder: ['localStorage', 'cookie', 'browser', 'default']
  },
  
  // Configuración de URLs amigables
  URL_CONFIG: {
    enableLanguagePrefix: true,
    defaultLanguage: 'es' as SupportedLanguage,
    structure: 'prefix' as 'prefix' | 'subdomain' | 'domain',
    stripTrailingSlash: false,
    lowercaseUrls: true
  },
  
  // Configuración de metadatos
  METADATA_CONFIG: {
    generateStructuredData: true,
    generateOpenGraph: true,
    generateTwitterCards: true,
    includeCanonical: true,
    includeHreflang: true,
    includeBreadcrumbs: true,
    viewport: 'width=device-width, initial-scale=1.0',
    author: 'Valve Inventory System'
  },
  
  // Configuración de sitemap
  SITEMAP_CONFIG: {
    enabled: true,
    autoGenerate: true,
    updateFrequency: 'weekly',
    includeAllRoutes: true,
    maxUrls: 50000,
    generateRobotsTxt: true,
    compressionEnabled: true
  },
  
  // Configuración de análisis SEO
  ANALYTICS_CONFIG: {
    realTimeMonitoring: true,
    autoAnalyze: true,
    scoreThresholds: {
      excellent: 90,
      good: 70,
      needsImprovement: 50
    },
    checkInterval: 30000 // 30 segundos
  },
  
  // Configuración de performance
  PERFORMANCE_CONFIG: {
    lazyLoadTranslations: true,
    preloadCriticalLanguages: ['es', 'en'],
    cacheSitemaps: true,
    optimizeCoreWebVitals: true,
    preloadHreflangLinks: true
  }
} as const;

// Configuración específica por idioma
export const LANGUAGE_CONFIG: Record<SupportedLanguage, {
  name: string;
  nativeName: string;
  code: string;
  direction: 'ltr' | 'rtl';
  flagEmoji: string;
  region: string;
  currency: string;
  dateFormat: string;
  timeFormat: string;
  googleAnalyticsId?: string;
  googleAdsId?: string;
  facebookPixelId?: string;
  domain: string;
  isDefault: boolean;
  isRTL: boolean;
}> = {
  es: {
    name: 'Spanish',
    nativeName: 'Español',
    code: 'es',
    direction: 'ltr',
    flagEmoji: '🇪🇸',
    region: 'ES',
    currency: 'EUR',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h',
    domain: '.es',
    isDefault: true,
    isRTL: false
  },
  en: {
    name: 'English',
    nativeName: 'English',
    code: 'en',
    direction: 'ltr',
    flagEmoji: '🇺🇸',
    region: 'US',
    currency: 'USD',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h',
    domain: '.com',
    isDefault: false,
    isRTL: false
  },
  fr: {
    name: 'French',
    nativeName: 'Français',
    code: 'fr',
    direction: 'ltr',
    flagEmoji: '🇫🇷',
    region: 'FR',
    currency: 'EUR',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h',
    domain: '.fr',
    isDefault: false,
    isRTL: false
  },
  de: {
    name: 'German',
    nativeName: 'Deutsch',
    code: 'de',
    direction: 'ltr',
    flagEmoji: '🇩🇪',
    region: 'DE',
    currency: 'EUR',
    dateFormat: 'DD.MM.YYYY',
    timeFormat: '24h',
    domain: '.de',
    isDefault: false,
    isRTL: false
  },
  it: {
    name: 'Italian',
    nativeName: 'Italiano',
    code: 'it',
    direction: 'ltr',
    flagEmoji: '🇮🇹',
    region: 'IT',
    currency: 'EUR',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h',
    domain: '.it',
    isDefault: false,
    isRTL: false
  },
  pt: {
    name: 'Portuguese',
    nativeName: 'Português',
    code: 'pt',
    direction: 'ltr',
    flagEmoji: '🇵🇹',
    region: 'PT',
    currency: 'EUR',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h',
    domain: '.pt',
    isDefault: false,
    isRTL: false
  },
  zh: {
    name: 'Chinese',
    nativeName: '中文',
    code: 'zh',
    direction: 'ltr',
    flagEmoji: '🇨🇳',
    region: 'CN',
    currency: 'CNY',
    dateFormat: 'YYYY-MM-DD',
    timeFormat: '24h',
    domain: '.cn',
    isDefault: false,
    isRTL: false
  },
  ja: {
    name: 'Japanese',
    nativeName: '日本語',
    code: 'ja',
    direction: 'ltr',
    flagEmoji: '🇯🇵',
    region: 'JP',
    currency: 'JPY',
    dateFormat: 'YYYY/MM/DD',
    timeFormat: '24h',
    domain: '.jp',
    isDefault: false,
    isRTL: false
  },
  ar: {
    name: 'Arabic',
    nativeName: 'العربية',
    code: 'ar',
    direction: 'rtl',
    flagEmoji: '🇸🇦',
    region: 'SA',
    currency: 'SAR',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h',
    domain: '.sa',
    isDefault: false,
    isRTL: true
  },
  ru: {
    name: 'Russian',
    nativeName: 'Русский',
    code: 'ru',
    direction: 'ltr',
    flagEmoji: '🇷🇺',
    region: 'RU',
    currency: 'RUB',
    dateFormat: 'DD.MM.YYYY',
    timeFormat: '24h',
    domain: '.ru',
    isDefault: false,
    isRTL: false
  }
} as const;

// Configuración de robots.txt por idioma
export const ROBOTS_CONFIG = {
  // Configuración global (aplicable a todos los idiomas)
  GLOBAL: {
    userAgent: '*',
    allow: '/',
    disallow: ['/admin/', '/api/', '/private/', '/_next/', '/node_modules/'],
    sitemap: [
      'https://valvesystem.es/sitemap.xml',
      'https://valvesystem.com/sitemap.xml'
    ]
  },
  
  // Configuración específica por idioma
  LANGUAGE_SPECIFIC: {
    es: {
      sitemap: 'https://valvesystem.es/sitemap.xml'
    },
    en: {
      sitemap: 'https://valvesystem.com/sitemap.xml'
    },
    fr: {
      sitemap: 'https://valvesystem.fr/sitemap.xml'
    },
    de: {
      sitemap: 'https://valvesystem.de/sitemap.xml'
    },
    it: {
      sitemap: 'https://valvesystem.it/sitemap.xml'
    },
    pt: {
      sitemap: 'https://valvesystem.pt/sitemap.xml'
    },
    zh: {
      sitemap: 'https://valvesystem.cn/sitemap.xml'
    },
    ja: {
      sitemap: 'https://valvesystem.jp/sitemap.xml'
    },
    ar: {
      sitemap: 'https://valvesystem.sa/sitemap.xml'
    },
    ru: {
      sitemap: 'https://valvesystem.ru/sitemap.xml'
    }
  }
} as const;

// Configuración de schemas JSON-LD
export const SCHEMA_CONFIG = {
  WEBSITE: {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    name: 'Valve Inventory Management System',
    description: 'Professional valve inventory management system',
    url: 'https://valvesystem.com',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web Browser',
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD'
    },
    potentialAction: {
      '@type': 'SearchAction',
      target: 'https://valvesystem.com/search?q={search_term_string}',
      'query-input': 'required name=search_term_string'
    }
  },
  
  ORGANIZATION: {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Valve Inventory System',
    url: 'https://valvesystem.com',
    logo: 'https://valvesystem.com/images/logo.png',
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+1-555-0123',
      contactType: 'customer service',
      availableLanguage: 'Spanish, English, French, German, Italian, Portuguese, Chinese, Japanese, Arabic, Russian'
    }
  },
  
  BREADCRUMB: {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: []
  }
} as const;

// Configuración de optimización de Core Web Vitals
export const CORE_WEB_VITALS_CONFIG = {
  THRESHOLDS: {
    LCP: 2500, // Largest Contentful Paint
    FID: 100,  // First Input Delay
    CLS: 0.1,  // Cumulative Layout Shift
    FCP: 1800, // First Contentful Paint
    TTFB: 800  // Time to First Byte
  },
  
  OPTIMIZATION_STRATEGIES: {
    LCP: [
      'preload-critical-resources',
      'optimize-images',
      'minimize-css',
      'use-cdn'
    ],
    FID: [
      'minimize-javascript',
      'defer-non-critical-js',
      'use-web-workers'
    ],
    CLS: [
      'set-dimensions-for-images',
      'reserve-space-for-ads',
      'avoid-dynamic-content-shifts'
    ]
  }
} as const;

// Configuración de monitoreo y alertas SEO
export const MONITORING_CONFIG = {
  ENABLED: true,
  CHECK_INTERVAL: 60000, // 1 minuto
  ALERTS: {
    scoreDrop: {
      enabled: true,
      threshold: 80,
      recipients: ['admin@valvesystem.com']
    },
    brokenLinks: {
      enabled: true,
      checkFrequency: 'daily'
    },
    missingMetadata: {
      enabled: true,
      severity: 'warning'
    },
    slowLoading: {
      enabled: true,
      threshold: 3000 // 3 segundos
    }
  },
  
  REPORTING: {
    frequency: 'weekly',
    format: 'html',
    recipients: ['seo@valvesystem.com']
  }
} as const;

export default SEO_CONFIG;
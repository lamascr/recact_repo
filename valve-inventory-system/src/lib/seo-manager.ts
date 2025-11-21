import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../i18n/i18n';

export interface SEOMetadata {
  title: string;
  description: string;
  keywords: string[];
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  ogUrl: string;
  twitterTitle: string;
  twitterDescription: string;
  twitterImage: string;
  canonical: string;
  hreflang: string[];
  structuredData: Record<string, any>;
  robots: string;
  viewport: string;
  author: string;
  language: string;
}

export interface RouteMeta {
  [key: string]: {
    [lang in SupportedLanguage]?: Partial<SEOMetadata>;
  };
}

// Configuración de metadatos SEO por ruta e idioma
export const ROUTE_META: RouteMeta = {
  '/': {
    es: {
      title: 'Sistema de Inventario de Válvulas | Gestión Avanzada',
      description: 'Sistema completo de gestión de inventario de válvulas con análisis avanzado, reportes y integración IoT. Optimizado para la industria hidráulica.',
      keywords: ['válvulas', 'inventario', 'gestión', 'hidráulica', 'industrial'],
      ogTitle: 'Sistema de Inventario de Válvulas',
      ogDescription: 'Gestión avanzada de inventario de válvulas industriales'
    },
    en: {
      title: 'Valve Inventory Management System | Advanced Management',
      description: 'Complete valve inventory management system with advanced analytics, reports and IoT integration. Optimized for hydraulic industry.',
      keywords: ['valves', 'inventory', 'management', 'hydraulic', 'industrial'],
      ogTitle: 'Valve Inventory Management System',
      ogDescription: 'Advanced industrial valve inventory management'
    },
    fr: {
      title: 'Système de Gestion d\'Inventaire de Vannes | Gestion Avancée',
      description: 'Système complet de gestion d\'inventaire de vannes avec analyse avancée, rapports et intégration IoT. Optimisé pour l\'industrie hydraulique.',
      keywords: ['vannes', 'inventaire', 'gestion', 'hydraulique', 'industriel'],
      ogTitle: 'Système de Gestion d\'Inventaire de Vannes',
      ogDescription: 'Gestion avancée d\'inventaire de vannes industrielles'
    },
    de: {
      title: 'Ventilinventar-Verwaltungssystem | Erweiterte Verwaltung',
      description: 'Vollständiges Ventilinventar-Verwaltungssystem mit erweiterten Analysen, Berichten und IoT-Integration. Optimiert für die Hydraulikindustrie.',
      keywords: ['ventile', 'inventar', 'verwaltung', 'hydraulik', 'industriell'],
      ogTitle: 'Ventilinventar-Verwaltungssystem',
      ogDescription: 'Erweiterte industrielle Ventilinventarverwaltung'
    },
    it: {
      title: 'Sistema di Gestione Inventario Valvole | Gestione Avanzata',
      description: 'Sistema completo di gestione inventario valvole con analisi avanzata, report e integrazione IoT. Ottimizzato per l\'industria idraulica.',
      keywords: ['valvole', 'inventario', 'gestione', 'idraulica', 'industriale'],
      ogTitle: 'Sistema di Gestione Inventario Valvole',
      ogDescription: 'Gestione avanzata inventario valvole industriali'
    },
    pt: {
      title: 'Sistema de Gerenciamento de Inventário de Válvulas | Gerenciamento Avançado',
      description: 'Sistema completo de gerenciamento de inventário de válvulas com análise avançada, relatórios e integração IoT. Otimizado para a indústria hidráulica.',
      keywords: ['válvulas', 'inventário', 'gerenciamento', 'hidráulica', 'industrial'],
      ogTitle: 'Sistema de Gerenciamento de Inventário de Válvulas',
      ogDescription: 'Gerenciamento avançado de inventário de válvulas industriais'
    },
    zh: {
      title: '阀门库存管理系统 | 高级管理',
      description: '完整的阀门库存管理系统，具有高级分析、报告和物联网集成。针对液压行业优化。',
      keywords: ['阀门', '库存', '管理', '液压', '工业'],
      ogTitle: '阀门库存管理系统',
      ogDescription: '高级工业阀门库存管理'
    },
    ja: {
      title: 'バルブ在庫管理システム | 高度な管理',
      description: '高度な分析、レポート、IoT統合を備えた完全なバルブ在庫管理システム。液压業界に最適化。',
      keywords: ['バルブ', '在庫', '管理', '水圧', '工業'],
      ogTitle: 'バルブ在庫管理システム',
      ogDescription: '高度な工業バルブ在庫管理'
    },
    ar: {
      title: 'نظام إدارة مخزون الصمامات | إدارة متقدمة',
      description: 'نظام إدارة مخزون صمامات كامل مع تحليل متقدم وتقارير وتكامل إنترنت الأشياء. محسّن لصناعة الهيدروليك.',
      keywords: ['صمامات', 'مخزون', 'إدارة', 'هيدروليكي', 'صناعي'],
      ogTitle: 'نظام إدارة مخزون الصمامات',
      ogDescription: 'إدارة متقدمة لمخزون الصمامات الصناعية'
    },
    ru: {
      title: 'Система Управления Инвентарем Клапанов | Продвинутое Управление',
      description: 'Полная система управления инвентарем клапанов с продвинутым анализом, отчетами и интеграцией IoT. Оптимизирована для гидравлической индустрии.',
      keywords: ['клапаны', 'инвентарь', 'управление', 'гидравлика', 'промышленность'],
      ogTitle: 'Система Управления Инвентарем Клапанов',
      ogDescription: 'Продвинутое управление промышленным инвентарем клапанов'
    }
  },
  '/inventory': {
    es: {
      title: 'Gestión de Inventario | Sistema de Válvulas',
      description: 'Administra tu inventario de válvulas con nuestro sistema avanzado. Categorización, seguimiento en tiempo real y alertas inteligentes.',
      keywords: ['gestión inventario', 'válvulas', 'stock', 'almacén', 'control'],
      ogTitle: 'Gestión de Inventario de Válvulas',
      ogDescription: 'Administra tu inventario con herramientas avanzadas'
    },
    en: {
      title: 'Inventory Management | Valve System',
      description: 'Manage your valve inventory with our advanced system. Categorization, real-time tracking and intelligent alerts.',
      keywords: ['inventory management', 'valves', 'stock', 'warehouse', 'control'],
      ogTitle: 'Valve Inventory Management',
      ogDescription: 'Manage your inventory with advanced tools'
    }
  }
  // ... más rutas se pueden agregar aquí
};

// URLs base por idioma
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

export class SEOManager {
  private static instance: SEOManager;
  
  public static getInstance(): SEOManager {
    if (!SEOManager.instance) {
      SEOManager.instance = new SEOManager();
    }
    return SEOManager.instance;
  }

  /**
   * Genera metadatos SEO completos para una ruta específica
   */
  generateSEO(
    route: string,
    language: SupportedLanguage,
    customMeta?: Partial<SEOMetadata>
  ): SEOMetadata {
    const routeMeta = ROUTE_META[route]?.[language] || {};
    const baseUrl = BASE_URLS[language];
    const canonicalUrl = `${baseUrl}${route}`;

    // Configuración por defecto
    const defaultMeta: SEOMetadata = {
      title: routeMeta.title || 'Valve Inventory System',
      description: routeMeta.description || 'Professional valve inventory management system',
      keywords: routeMeta.keywords || ['valves', 'inventory', 'management'],
      ogTitle: routeMeta.ogTitle || routeMeta.title || 'Valve Inventory System',
      ogDescription: routeMeta.ogDescription || routeMeta.description || 'Professional valve inventory management system',
      ogImage: routeMeta.ogImage || `${baseUrl}/images/og-default.jpg`,
      ogUrl: canonicalUrl,
      twitterTitle: routeMeta.twitterTitle || routeMeta.ogTitle || routeMeta.title || 'Valve Inventory System',
      twitterDescription: routeMeta.twitterDescription || routeMeta.ogDescription || routeMeta.description || 'Professional valve inventory management system',
      twitterImage: routeMeta.twitterImage || routeMeta.ogImage || `${baseUrl}/images/twitter-default.jpg`,
      canonical: customMeta?.canonical || canonicalUrl,
      hreflang: this.generateHreflangUrls(route),
      structuredData: this.generateStructuredData(route, language),
      robots: 'index, follow',
      viewport: 'width=device-width, initial-scale=1.0',
      author: 'Valve Inventory System',
      language
    };

    // Aplicar metadatos personalizados
    return { ...defaultMeta, ...customMeta };
  }

  /**
   * Genera URLs hreflang para todos los idiomas soportados
   */
  private generateHreflangUrls(route: string): string[] {
    return Object.entries(BASE_URLS).map(([lang, baseUrl]) => {
      return `${baseUrl}${route}`;
    });
  }

  /**
   * Genera datos estructurados (JSON-LD) para SEO
   */
  private generateStructuredData(route: string, language: SupportedLanguage): Record<string, any> {
    const baseUrl = BASE_URLS[language];
    
    // Datos estructurados base para aplicaciones web
    const webAppSchema = {
      '@context': 'https://schema.org',
      '@type': 'WebApplication',
      name: 'Valve Inventory Management System',
      description: route.includes('/') && ROUTE_META[route]?.[language]?.description || 'Professional valve inventory management system',
      url: `${baseUrl}${route}`,
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web Browser',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'USD'
      },
      inLanguage: language
    };

    // Schema específico por ruta
    const routeSpecificSchema = this.getRouteSpecificSchema(route, language, baseUrl);
    
    return {
      ...webAppSchema,
      ...routeSpecificSchema
    };
  }

  /**
   * Schema específico por ruta
   */
  private getRouteSpecificSchema(route: string, language: SupportedLanguage, baseUrl: string): Record<string, any> {
    switch (route) {
      case '/':
        return {
          '@type': 'SoftwareApplication',
          name: 'Sistema de Inventario de Válvulas',
          description: 'Sistema completo para la gestión de inventarios de válvulas industriales',
          url: baseUrl
        };
      
      case '/inventory':
        return {
          '@type': 'CollectionPage',
          name: 'Gestión de Inventario',
          description: 'Página de gestión de inventario de válvulas',
          url: `${baseUrl}/inventory`
        };
      
      default:
        return {};
    }
  }

  /**
   * Aplica metadatos SEO al documento
   */
  applyMetadata(metadata: SEOMetadata): void {
    // Título de la página
    document.title = metadata.title;

    // Meta tags básicos
    this.updateMetaTag('description', metadata.description);
    this.updateMetaTag('keywords', metadata.keywords.join(', '));
    this.updateMetaTag('author', metadata.author);
    this.updateMetaTag('robots', metadata.robots);
    this.updateMetaTag('viewport', metadata.viewport);
    this.updateMetaTag('language', metadata.language);

    // Open Graph tags
    this.updateMetaTag('og:title', metadata.ogTitle, 'property');
    this.updateMetaTag('og:description', metadata.ogDescription, 'property');
    this.updateMetaTag('og:image', metadata.ogImage, 'property');
    this.updateMetaTag('og:url', metadata.ogUrl, 'property');
    this.updateMetaTag('og:type', 'website', 'property');
    this.updateMetaTag('og:locale', metadata.language, 'property');

    // Twitter Card tags
    this.updateMetaTag('twitter:card', 'summary_large_image', 'name');
    this.updateMetaTag('twitter:title', metadata.twitterTitle, 'name');
    this.updateMetaTag('twitter:description', metadata.twitterDescription, 'name');
    this.updateMetaTag('twitter:image', metadata.twitterImage, 'name');

    // Canonical URL
    this.updateCanonicalLink(metadata.canonical);

    // Hreflang links
    this.updateHreflangLinks(metadata.hreflang);

    // Structured Data (JSON-LD)
    this.updateStructuredData(metadata.structuredData);
  }

  /**
   * Actualiza o crea un meta tag
   */
  private updateMetaTag(name: string, content: string, attribute: 'name' | 'property' = 'name'): void {
    let meta = document.querySelector(`meta[${attribute}="${name}"]`);
    
    if (!meta) {
      meta = document.createElement('meta');
      meta.setAttribute(attribute, name);
      document.head.appendChild(meta);
    }
    
    meta.setAttribute('content', content);
  }

  /**
   * Actualiza el canonical link
   */
  private updateCanonicalLink(url: string): void {
    let link = document.querySelector('link[rel="canonical"]');
    
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    
    link.setAttribute('href', url);
  }

  /**
   * Actualiza los links hreflang
   */
  private updateHreflangLinks(urls: string[]): void {
    // Remover hreflang links existentes
    document.querySelectorAll('link[rel="alternate"][hreflang]').forEach(link => {
      link.remove();
    });

    // Agregar nuevos hreflang links
    urls.forEach(url => {
      const link = document.createElement('link');
      link.setAttribute('rel', 'alternate');
      link.setAttribute('href', url);
      const langMatch = url.match(/\/([a-z]{2})($|\/)/);
      if (langMatch) {
        link.setAttribute('hreflang', langMatch[1]);
      }
      document.head.appendChild(link);
    });
  }

  /**
   * Actualiza los datos estructurados
   */
  private updateStructuredData(data: Record<string, any>): void {
    // Remover script existente
    const existingScript = document.querySelector('script[type="application/ld+json"]');
    if (existingScript) {
      existingScript.remove();
    }

    // Agregar nuevo script con datos estructurados
    const script = document.createElement('script');
    script.type = 'application/ld+json';
    script.textContent = JSON.stringify(data);
    document.head.appendChild(script);
  }

  /**
   * Genera sitemap XML multiidioma
   */
  generateSitemapXML(): string {
    const urls = Object.keys(ROUTE_META);
    const locales = Object.keys(SUPPORTED_LANGUAGES);
    
    let sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">`;

    urls.forEach(route => {
      locales.forEach(locale => {
        const baseUrl = BASE_URLS[locale as SupportedLanguage];
        const url = `${baseUrl}${route}`;
        const lastmod = new Date().toISOString().split('T')[0];
        
        sitemap += `
  <url>
    <loc>${url}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>0.8</priority>`;
        
        // Agregar versiones alternativas
        locales.forEach(altLocale => {
          const altBaseUrl = BASE_URLS[altLocale as SupportedLanguage];
          const altUrl = `${altBaseUrl}${route}`;
          sitemap += `
    <xhtml:link rel="alternate" hreflang="${altLocale}" href="${altUrl}" />`;
        });
        
        sitemap += `
  </url>`;
      });
    });

    sitemap += `
</urlset>`;
    
    return sitemap;
  }

  /**
   * Analiza y reporta el estado SEO actual
   */
  analyzeSEO(): {
    score: number;
    issues: string[];
    recommendations: string[];
    metadata: Partial<SEOMetadata>;
  } {
    const issues: string[] = [];
    const recommendations: string[] = [];
    let score = 100;

    // Verificar título
    const title = document.title;
    if (!title || title.length === 0) {
      issues.push('Missing page title');
      score -= 10;
    } else if (title.length < 30) {
      recommendations.push('Title could be longer (30-60 characters recommended)');
      score -= 5;
    } else if (title.length > 60) {
      recommendations.push('Title might be too long (keep under 60 characters)');
      score -= 5;
    }

    // Verificar meta description
    const description = document.querySelector('meta[name="description"]')?.getAttribute('content');
    if (!description) {
      issues.push('Missing meta description');
      score -= 15;
    } else if (description.length < 120) {
      recommendations.push('Description could be longer (120-160 characters recommended)');
      score -= 5;
    } else if (description.length > 160) {
      recommendations.push('Description might be too long (keep under 160 characters)');
      score -= 5;
    }

    // Verificar canonical
    const canonical = document.querySelector('link[rel="canonical"]')?.getAttribute('href');
    if (!canonical) {
      issues.push('Missing canonical URL');
      score -= 10;
    }

    // Verificar hreflang
    const hreflangs = document.querySelectorAll('link[rel="alternate"][hreflang]');
    if (hreflangs.length === 0) {
      issues.push('Missing hreflang links for international SEO');
      score -= 15;
    } else if (hreflangs.length < Object.keys(SUPPORTED_LANGUAGES).length) {
      recommendations.push('Consider adding hreflang links for all supported languages');
      score -= 5;
    }

    // Verificar structured data
    const structuredData = document.querySelector('script[type="application/ld+json"]');
    if (!structuredData) {
      issues.push('Missing structured data (JSON-LD)');
      score -= 10;
    }

    return {
      score: Math.max(0, score),
      issues,
      recommendations,
      metadata: {
        title,
        description: description || '',
        canonical: canonical || ''
      }
    };
  }
}

// Instancia singleton del SEO Manager
export const seoManager = SEOManager.getInstance();
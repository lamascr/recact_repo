import React, { useState, useEffect } from 'react';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../../i18n/i18n';
import { seoManager } from '../../lib/seo-manager';

interface SitemapGeneratorProps {
  autoGenerate?: boolean;
  includeAllRoutes?: boolean;
  showPreview?: boolean;
  enableDownload?: boolean;
}

interface SitemapEntry {
  url: string;
  lastmod: string;
  changefreq: 'always' | 'hourly' | 'daily' | 'weekly' | 'monthly' | 'yearly' | 'never';
  priority: string;
  hreflang: string[];
}

/**
 * Generador y visualizador de sitemap multiidioma
 */
export const SitemapGenerator: React.FC<SitemapGeneratorProps> = ({
  autoGenerate = false,
  includeAllRoutes = true,
  showPreview = true,
  enableDownload = true
}) => {
  const [sitemapXml, setSitemapXml] = useState<string>('');
  const [entries, setEntries] = useState<SitemapEntry[]>([]);
  const [isGenerating, setIsGenerating] = useState(false);
  const [showXml, setShowXml] = useState(false);
  const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguage>('es');
  const [stats, setStats] = useState({
    totalUrls: 0,
    languages: 0,
    routes: 0,
    fileSize: 0
  });

  // Rutas del sistema de inventario
  const SYSTEM_ROUTES = [
    '/',
    '/dashboard',
    '/inventory',
    '/categories',
    '/warehouse-map',
    '/qr-codes',
    '/advanced-search',
    '/alerts',
    '/analytics',
    '/audit',
    '/api-integration',
    '/enterprise-apis',
    '/ml-predictions',
    '/iot-monitoring',
    '/workflows',
    '/reports',
    '/navision',
    '/settings'
  ];

  // Generar sitemap completo
  const generateFullSitemap = () => {
    setIsGenerating(true);
    
    try {
      const entries: SitemapEntry[] = [];
      const locales = Object.keys(SUPPORTED_LANGUAGES) as SupportedLanguage[];
      
      // URLs base por idioma
      const baseUrls: Record<SupportedLanguage, string> = {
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

      // Generar entradas para cada combinación idioma-ruta
      SYSTEM_ROUTES.forEach(route => {
        locales.forEach(locale => {
          const baseUrl = baseUrls[locale];
          const url = `${baseUrl}${route}`;
          const lastmod = new Date().toISOString().split('T')[0];
          
          // Generar URLs hreflang para todas las versiones
          const hreflang = locales.map(lang => {
            const hreflangUrl = `${baseUrls[lang]}${route}`;
            return `${lang} - ${hreflangUrl}`;
          });

          // Determinar prioridad basada en la ruta
          let priority = '0.8';
          if (route === '/') {
            priority = '1.0';
          } else if (route.includes('/dashboard') || route.includes('/inventory')) {
            priority = '0.9';
          } else if (route.includes('/settings') || route.includes('/audit')) {
            priority = '0.6';
          }

          entries.push({
            url,
            lastmod,
            changefreq: route === '/' ? 'weekly' : 'monthly',
            priority,
            hreflang
          });
        });
      });

      setEntries(entries);
      
      // Generar XML
      const xml = generateSitemapXML(entries);
      setSitemapXml(xml);
      
      // Calcular estadísticas
      const fileSize = new Blob([xml]).size;
      setStats({
        totalUrls: entries.length,
        languages: locales.length,
        routes: SYSTEM_ROUTES.length,
        fileSize
      });

    } catch (error) {
      console.error('Error generating sitemap:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  // Generar XML del sitemap
  const generateSitemapXML = (sitemapEntries: SitemapEntry[]): string => {
    let xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9"
        xmlns:xhtml="http://www.w3.org/1999/xhtml">`;

    sitemapEntries.forEach(entry => {
      xml += `
  <url>
    <loc>${entry.url}</loc>
    <lastmod>${entry.lastmod}</lastmod>
    <changefreq>${entry.changefreq}</changefreq>
    <priority>${entry.priority}</priority>`;

      // Agregar versiones alternativas (hreflang)
      const locales = Object.keys(SUPPORTED_LANGUAGES) as SupportedLanguage[];
      locales.forEach(locale => {
        const baseUrls: Record<SupportedLanguage, string> = {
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

        const url = new URL(entry.url);
        const route = url.pathname;
        const altUrl = `${baseUrls[locale]}${route}`;
        
        xml += `
    <xhtml:link rel="alternate" hreflang="${locale}" href="${altUrl}" />`;
      });

      xml += `
  </url>`;
    });

    xml += `
</urlset>`;
    
    return xml;
  };

  // Descargar sitemap
  const downloadSitemap = () => {
    if (!sitemapXml) return;
    
    const blob = new Blob([sitemapXml], { type: 'application/xml' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sitemap-multiidioma-${Date.now()}.xml`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Generar sitemap para un idioma específico
  const generateLanguageSpecificSitemap = (language: SupportedLanguage) => {
    setIsGenerating(true);
    
    try {
      const entries: SitemapEntry[] = [];
      const baseUrls: Record<SupportedLanguage, string> = {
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

      const baseUrl = baseUrls[language];

      SYSTEM_ROUTES.forEach(route => {
        const url = `${baseUrl}${route}`;
        const lastmod = new Date().toISOString().split('T')[0];
        
        let priority = '0.8';
        if (route === '/') {
          priority = '1.0';
        }

        entries.push({
          url,
          lastmod,
          changefreq: route === '/' ? 'weekly' : 'monthly',
          priority,
          hreflang: []
        });
      });

      setEntries(entries);
      
      const xml = generateSitemapXML(entries);
      setSitemapXml(xml);

    } catch (error) {
      console.error('Error generating language-specific sitemap:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  // Efectos
  useEffect(() => {
    if (autoGenerate) {
      generateFullSitemap();
    }
  }, [autoGenerate]);

  // Formatear tamaño de archivo
  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">
          Generador de Sitemap Multiidioma
        </h2>
        <div className="flex space-x-2">
          <select
            value={selectedLanguage}
            onChange={(e) => setSelectedLanguage(e.target.value as SupportedLanguage)}
            className="px-3 py-2 border border-gray-300 rounded-lg text-sm"
          >
            {Object.entries(SUPPORTED_LANGUAGES).map(([lang, name]) => (
              <option key={lang} value={lang}>
                {name} ({lang.toUpperCase()})
              </option>
            ))}
          </select>
          <button
            onClick={() => generateLanguageSpecificSitemap(selectedLanguage)}
            disabled={isGenerating}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            {isGenerating ? 'Generando...' : 'Generar Específico'}
          </button>
        </div>
      </div>

      {/* Estadísticas */}
      {stats.totalUrls > 0 && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-blue-800">URLs Totales</h3>
            <p className="text-2xl font-bold text-blue-600">{stats.totalUrls}</p>
          </div>
          <div className="bg-green-50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-green-800">Idiomas</h3>
            <p className="text-2xl font-bold text-green-600">{stats.languages}</p>
          </div>
          <div className="bg-purple-50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-purple-800">Rutas</h3>
            <p className="text-2xl font-bold text-purple-600">{stats.routes}</p>
          </div>
          <div className="bg-orange-50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-orange-800">Tamaño</h3>
            <p className="text-lg font-bold text-orange-600">{formatFileSize(stats.fileSize)}</p>
          </div>
        </div>
      )}

      {/* Acciones */}
      <div className="flex flex-wrap gap-2">
        <button
          onClick={generateFullSitemap}
          disabled={isGenerating}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
        >
          {isGenerating ? 'Generando...' : 'Generar Sitemap Completo'}
        </button>
        
        {enableDownload && sitemapXml && (
          <button
            onClick={downloadSitemap}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            📥 Descargar XML
          </button>
        )}

        {showPreview && sitemapXml && (
          <button
            onClick={() => setShowXml(!showXml)}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
          >
            {showXml ? 'Ocultar XML' : 'Ver XML'}
          </button>
        )}
      </div>

      {/* Vista Previa de Entradas */}
      {entries.length > 0 && showPreview && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Vista Previa de Entradas</h3>
          <div className="border rounded-lg overflow-hidden">
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-200">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      URL
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Última Modificación
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Frecuencia
                    </th>
                    <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                      Prioridad
                    </th>
                  </tr>
                </thead>
                <tbody className="bg-white divide-y divide-gray-200">
                  {entries.slice(0, 10).map((entry, index) => (
                    <tr key={index} className="hover:bg-gray-50">
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900 font-mono truncate max-w-xs">
                          {entry.url}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <div className="text-sm text-gray-900">{entry.lastmod}</div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">
                          {entry.changefreq}
                        </span>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        <span className="text-sm text-gray-900">{entry.priority}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {entries.length > 10 && (
              <div className="bg-gray-50 px-6 py-3 text-center">
                <span className="text-sm text-gray-500">
                  Mostrando 10 de {entries.length} entradas
                </span>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Vista XML */}
      {showXml && sitemapXml && (
        <div>
          <h3 className="text-lg font-semibold mb-4">Código XML del Sitemap</h3>
          <div className="bg-gray-900 rounded-lg p-4 overflow-auto">
            <pre className="text-green-400 text-xs whitespace-pre-wrap">
              {sitemapXml}
            </pre>
          </div>
        </div>
      )}

      {/* Información del Sitemap */}
      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <h4 className="font-medium text-blue-800 mb-2">Información del Sitemap</h4>
        <ul className="text-sm text-blue-700 space-y-1">
          <li>• Genera automáticamente URLs para todos los idiomas soportados</li>
          <li>• Incluye todos los hreflang links necesarios para SEO internacional</li>
          <li>• Configura frecuencias de cambio y prioridades apropiadas</li>
          <li>• Compatible con Google Search Console y otros motores de búsqueda</li>
          <li>• Se puede automatizar para generación periódica</li>
        </ul>
      </div>
    </div>
  );
};

export default SitemapGenerator;
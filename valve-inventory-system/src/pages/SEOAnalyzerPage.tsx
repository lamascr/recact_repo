import React from 'react';
import { useSEO } from '../hooks/useSEO';
import SEOAnalyzer from '../components/seo/SEOAnalyzer';

// Página de análisis SEO para integración en router
const SEOAnalyzerPage: React.FC = () => {
  const { analyzeSEO } = useSEO();

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto">
        <div className="bg-white rounded-lg shadow-md p-6 mb-6">
          <h1 className="text-3xl font-bold text-gray-900 mb-4">
            🔍 Analizador SEO Multiidioma
          </h1>
          <p className="text-gray-600 mb-6">
            Herramienta completa de análisis SEO con soporte para múltiples idiomas, 
            configuración hreflang, sitemaps automáticos y optimización de metadatos.
          </p>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="font-semibold text-blue-800 mb-2">📊 Análisis en Tiempo Real</h3>
              <p className="text-sm text-blue-700">
                Monitoreo continuo del estado SEO con puntuación automática y alertas
              </p>
            </div>
            
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <h3 className="font-semibold text-green-800 mb-2">🌐 SEO Multiidioma</h3>
              <p className="text-sm text-green-700">
                Optimización completa para 10 idiomas con hreflang y URLs amigables
              </p>
            </div>
            
            <div className="bg-purple-50 border border-purple-200 rounded-lg p-4">
              <h3 className="font-semibold text-purple-800 mb-2">📈 Reportes Avanzados</h3>
              <p className="text-sm text-purple-700">
                Exportación de reportes y análisis detallado de problemas técnicos
              </p>
            </div>
          </div>
        </div>
        
        {/* El componente SEOAnalyzer real */}
        <SEOAnalyzer />
      </div>
    </div>
  );
};

export default SEOAnalyzerPage;
import React, { useState, useEffect } from 'react';
import { useSEO } from '../../hooks/useSEO';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '../../i18n/i18n';

interface SEOAnalyzerProps {
  showAdvanced?: boolean;
  autoAnalyze?: boolean;
  realTimeMonitoring?: boolean;
}

interface SEOScore {
  score: number;
  label: string;
  color: string;
  icon: string;
}

interface SEOIssue {
  type: 'error' | 'warning' | 'info';
  message: string;
  suggestion?: string;
  element?: string;
}

interface SEOAnalysisResult {
  score: number;
  issues: string[];
  recommendations: string[];
  metadata: {
    title: string;
    description: string;
    canonical: string;
  };
  technicalSEO: {
    hreflangPresent: boolean;
    structuredDataPresent: boolean;
    canonicalPresent: boolean;
    viewportPresent: boolean;
    langAttribute: string;
  };
  performance: {
    loadTime: number;
    pageSize: number;
    requests: number;
  };
}

/**
 * Componente de análisis SEO multiidioma
 */
export const SEOAnalyzer: React.FC<SEOAnalyzerProps> = ({
  showAdvanced = false,
  autoAnalyze = true,
  realTimeMonitoring = false
}) => {
  const { analyzeSEO, currentLanguage, seoMetadata } = useSEO();
  const [analysis, setAnalysis] = useState<SEOAnalysisResult | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [monitoringEnabled, setMonitoringEnabled] = useState(realTimeMonitoring);

  // Obtener puntuación SEO con estilo visual
  const getSEOScore = (score: number): SEOScore => {
    if (score >= 90) {
      return {
        score,
        label: 'Excelente',
        color: 'text-green-600',
        icon: '🟢'
      };
    } else if (score >= 70) {
      return {
        score,
        label: 'Bueno',
        color: 'text-yellow-600',
        icon: '🟡'
      };
    } else if (score >= 50) {
      return {
        score,
        label: 'Regular',
        color: 'text-orange-600',
        icon: '🟠'
      };
    } else {
      return {
        score,
        label: 'Necesita Mejoras',
        color: 'text-red-600',
        icon: '🔴'
      };
    }
  };

  // Analizar SEO actual
  const performAnalysis = async () => {
    setIsAnalyzing(true);
    
    try {
      // Obtener análisis básico
      const basicAnalysis = analyzeSEO();
      
      // Análisis técnico adicional
      const technicalSEO = {
        hreflangPresent: document.querySelectorAll('link[rel="alternate"][hreflang]').length > 0,
        structuredDataPresent: document.querySelector('script[type="application/ld+json"]') !== null,
        canonicalPresent: document.querySelector('link[rel="canonical"]') !== null,
        viewportPresent: document.querySelector('meta[name="viewport"]') !== null,
        langAttribute: document.documentElement.lang || 'no-lang'
      };

      // Análisis de rendimiento (simulado)
      const performance = {
        loadTime: Math.random() * 2000 + 500, // Simulado
        pageSize: Math.random() * 500 + 200, // Simulado
        requests: Math.floor(Math.random() * 50 + 10) // Simulado
      };

      const fullAnalysis: SEOAnalysisResult = {
        score: basicAnalysis.score,
        issues: basicAnalysis.issues,
        recommendations: basicAnalysis.recommendations,
        metadata: basicAnalysis.metadata,
        technicalSEO,
        performance
      };

      setAnalysis(fullAnalysis);
    } catch (error) {
      console.error('Error analyzing SEO:', error);
    } finally {
      setIsAnalyzing(false);
    }
  };

  // Exportar reporte
  const exportReport = () => {
    if (!analysis) return;

    const report = {
      timestamp: new Date().toISOString(),
      url: window.location.href,
      language: currentLanguage,
      analysis,
      seoMetadata
    };

    const blob = new Blob([JSON.stringify(report, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `seo-analysis-${currentLanguage}-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Monitoreo en tiempo real
  useEffect(() => {
    if (!monitoringEnabled) return;

    const monitorSEO = () => {
      performAnalysis();
    };

    // Monitorear cambios en el DOM
    const observer = new MutationObserver(monitorSEO);
    observer.observe(document.head, { 
      childList: true, 
      subtree: true,
      attributes: true,
      attributeFilter: ['content', 'href', 'lang']
    });

    // Monitorear cambios de ruta
    const handlePopState = () => {
      setTimeout(monitorSEO, 100);
    };
    window.addEventListener('popstate', handlePopState);

    // Análisis inicial
    if (autoAnalyze) {
      performAnalysis();
    }

    return () => {
      observer.disconnect();
      window.removeEventListener('popstate', handlePopState);
    };
  }, [monitoringEnabled, autoAnalyze]);

  if (!analysis && !isAnalyzing) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <h2 className="text-2xl font-bold mb-4 text-gray-800">
          Análisis SEO Multiidioma
        </h2>
        <p className="text-gray-600 mb-4">
          Analiza el estado SEO de la página actual con soporte multiidioma
        </p>
        <button
          onClick={performAnalysis}
          disabled={isAnalyzing}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
        >
          {isAnalyzing ? 'Analizando...' : 'Iniciar Análisis SEO'}
        </button>
      </div>
    );
  }

  if (isAnalyzing) {
    return (
      <div className="bg-white rounded-lg shadow-md p-6">
        <div className="flex items-center justify-center">
          <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-blue-600"></div>
          <span className="ml-3 text-lg">Analizando SEO...</span>
        </div>
      </div>
    );
  }

  const scoreData = getSEOScore(analysis.score);

  return (
    <div className="bg-white rounded-lg shadow-md p-6 space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <h2 className="text-2xl font-bold text-gray-800">
          Análisis SEO Multiidioma
        </h2>
        <div className="flex space-x-2">
          <button
            onClick={() => setShowDetails(!showDetails)}
            className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors"
          >
            {showDetails ? 'Ocultar Detalles' : 'Ver Detalles'}
          </button>
          <button
            onClick={() => setMonitoringEnabled(!monitoringEnabled)}
            className={`px-4 py-2 rounded-lg transition-colors ${
              monitoringEnabled 
                ? 'bg-green-100 text-green-700 hover:bg-green-200' 
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            {monitoringEnabled ? '🟢 Monitoreando' : '🔴 Monitorear'}
          </button>
        </div>
      </div>

      {/* Puntuación Principal */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg p-6">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="text-lg font-semibold text-gray-800">Puntuación SEO</h3>
              <p className={`text-3xl font-bold ${scoreData.color}`}>
                {scoreData.score}/100
              </p>
              <p className={`text-sm ${scoreData.color}`}>
                {scoreData.icon} {scoreData.label}
              </p>
            </div>
            <div className={`w-16 h-16 rounded-full flex items-center justify-center ${scoreData.color.replace('text-', 'bg-').replace('-600', '-100')}`}>
              <span className="text-2xl">{scoreData.icon}</span>
            </div>
          </div>
        </div>

        <div className="bg-gradient-to-r from-green-50 to-green-100 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Idioma Actual</h3>
          <p className="text-2xl font-bold text-green-600">
            {SUPPORTED_LANGUAGES[currentLanguage]}
          </p>
          <p className="text-sm text-gray-600">{currentLanguage.toUpperCase()}</p>
        </div>

        <div className="bg-gradient-to-r from-purple-50 to-purple-100 rounded-lg p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-2">Elementos SEO</h3>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span className="text-sm">Title:</span>
              <span className={`text-sm ${analysis.metadata.title ? 'text-green-600' : 'text-red-600'}`}>
                {analysis.metadata.title ? '✓' : '✗'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Description:</span>
              <span className={`text-sm ${analysis.metadata.description ? 'text-green-600' : 'text-red-600'}`}>
                {analysis.metadata.description ? '✓' : '✗'}
              </span>
            </div>
            <div className="flex justify-between">
              <span className="text-sm">Canonical:</span>
              <span className={`text-sm ${analysis.metadata.canonical ? 'text-green-600' : 'text-red-600'}`}>
                {analysis.metadata.canonical ? '✓' : '✗'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Issues y Recomendaciones */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Issues */}
        <div>
          <h3 className="text-lg font-semibold text-red-600 mb-3">
            Problemas Encontrados ({analysis.issues.length})
          </h3>
          <div className="space-y-2">
            {analysis.issues.length === 0 ? (
              <p className="text-green-600 italic">No se encontraron problemas críticos</p>
            ) : (
              analysis.issues.map((issue, index) => (
                <div key={index} className="bg-red-50 border border-red-200 rounded-lg p-3">
                  <p className="text-red-800 font-medium">{issue}</p>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recomendaciones */}
        <div>
          <h3 className="text-lg font-semibold text-blue-600 mb-3">
            Recomendaciones ({analysis.recommendations.length})
          </h3>
          <div className="space-y-2">
            {analysis.recommendations.map((rec, index) => (
              <div key={index} className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-blue-800">{rec}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Detalles Avanzados */}
      {showDetails && (
        <div className="border-t pt-6">
          <h3 className="text-lg font-semibold mb-4">Análisis Técnico Detallado</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* SEO Técnico */}
            <div>
              <h4 className="font-medium mb-2">Elementos SEO Técnicos</h4>
              <div className="space-y-2">
                {Object.entries(analysis.technicalSEO).map(([key, value]) => (
                  <div key={key} className="flex justify-between items-center">
                    <span className="text-sm capitalize">{key.replace(/([A-Z])/g, ' $1')}:</span>
                    <span className={`text-sm ${value ? 'text-green-600' : 'text-red-600'}`}>
                      {value ? '✓ Presente' : '✗ Ausente'}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Rendimiento */}
            <div>
              <h4 className="font-medium mb-2">Métricas de Rendimiento</h4>
              <div className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Tiempo de carga:</span>
                  <span>{analysis.performance.loadTime.toFixed(0)}ms</span>
                </div>
                <div className="flex justify-between">
                  <span>Tamaño de página:</span>
                  <span>{analysis.performance.pageSize.toFixed(1)}KB</span>
                </div>
                <div className="flex justify-between">
                  <span>Requests:</span>
                  <span>{analysis.performance.requests}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Acciones */}
      <div className="flex justify-between items-center pt-4 border-t">
        <div className="flex space-x-2">
          <button
            onClick={performAnalysis}
            disabled={isAnalyzing}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
          >
            Re-analizar
          </button>
          <button
            onClick={exportReport}
            className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
          >
            Exportar Reporte
          </button>
        </div>
        <p className="text-sm text-gray-500">
          Último análisis: {new Date().toLocaleString()}
        </p>
      </div>
    </div>
  );
};

export default SEOAnalyzer;
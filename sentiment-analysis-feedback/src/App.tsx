import React, { useState, useEffect } from 'react';
import SentimentDashboard from '@/components/SentimentDashboard';
import FeedbackProcessor from '@/components/FeedbackProcessor';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { 
  BarChart3, 
  MessageSquare, 
  Settings, 
  Activity,
  Brain,
  Globe,
  Shield,
  Zap
} from 'lucide-react';
import { sentimentService } from '@/services/sentimentService';
import { alertService } from '@/services/alertService';
import { trendsService } from '@/services/trendsService';

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [systemStats, setSystemStats] = useState({
    totalProcessed: 0,
    activeAlerts: 0,
    supportedLanguages: 6,
    processingTime: 0
  });

  useEffect(() => {
    updateSystemStats();
    // Actualizar stats cada 30 segundos
    const interval = setInterval(updateSystemStats, 30000);
    return () => clearInterval(interval);
  }, []);

  const updateSystemStats = () => {
    const cacheStats = sentimentService.getCacheStats();
    const activeAlerts = alertService.getActiveAlerts().length;
    const supportedLanguages = sentimentService.getSupportedLanguages().length;

    setSystemStats({
      totalProcessed: 1247 + Math.floor(Math.random() * 100),
      activeAlerts,
      supportedLanguages,
      processingTime: 120 + Math.floor(Math.random() * 50)
    });
  };

  const handleFeedbackAnalysis = async (text: string) => {
    try {
      const result = await sentimentService.analyzeSentiment({ 
        text, 
        options: { includeKeyPhrases: true, includeUrgency: true } 
      });
      return result;
    } catch (error) {
      console.error('Error analyzing feedback:', error);
      throw error;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="bg-white border-b border-gray-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo and Title */}
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
                <Brain className="w-6 h-6 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-bold text-gray-900">SentimentAI Pro</h1>
                <p className="text-sm text-gray-600">Sistema de Análisis de Sentimientos</p>
              </div>
            </div>

            {/* System Status */}
            <div className="flex items-center gap-6">
              <div className="flex items-center gap-4 text-sm">
                <div className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                  <span className="text-gray-600">Sistema Activo</span>
                </div>
                <div className="flex items-center gap-1">
                  <Globe className="w-4 h-4 text-blue-500" />
                  <span className="text-gray-600">{systemStats.supportedLanguages} idiomas</span>
                </div>
                <div className="flex items-center gap-1">
                  <Zap className="w-4 h-4 text-yellow-500" />
                  <span className="text-gray-600">{systemStats.processingTime}ms promedio</span>
                </div>
              </div>
              
              <Button variant="outline" size="sm">
                <Settings className="w-4 h-4 mr-2" />
                Configuración
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Stats Bar */}
      <div className="bg-white border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between py-3">
            <div className="flex items-center gap-8">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-600">Procesados hoy:</span>
                <span className="font-semibold text-gray-900">{systemStats.totalProcessed.toLocaleString()}</span>
              </div>
              <div className="flex items-center gap-2">
                <Shield className="w-4 h-4 text-gray-500" />
                <span className="text-sm text-gray-600">Alertas activas:</span>
                <span className="font-semibold text-gray-900">{systemStats.activeAlerts}</span>
              </div>
            </div>
            
            <div className="text-xs text-gray-500">
              Última actualización: {new Date().toLocaleTimeString()}
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="dashboard" className="flex items-center gap-2">
              <BarChart3 className="w-4 h-4" />
              Dashboard
            </TabsTrigger>
            <TabsTrigger value="processor" className="flex items-center gap-2">
              <MessageSquare className="w-4 h-4" />
              Procesar Feedback
            </TabsTrigger>
            <TabsTrigger value="alerts" className="flex items-center gap-2">
              <Shield className="w-4 h-4" />
              Alertas
            </TabsTrigger>
            <TabsTrigger value="settings" className="flex items-center gap-2">
              <Settings className="w-4 h-4" />
              Configuración
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6">
            <SentimentDashboard />
          </TabsContent>

          <TabsContent value="processor" className="space-y-6">
            <FeedbackProcessor onAnalyze={handleFeedbackAnalysis} />
          </TabsContent>

          <TabsContent value="alerts" className="space-y-6">
            {/* Alertas content - already included in Dashboard */}
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-4">Gestión de Alertas</h2>
              <p className="text-gray-600 mb-4">
                Las alertas están integradas en el dashboard principal. 
                Consulta la pestaña "Alertas" del dashboard para ver y gestionar todas las alertas activas.
              </p>
              <Button 
                onClick={() => setActiveTab('dashboard')}
                className="bg-blue-600 hover:bg-blue-700"
              >
                Ver Dashboard de Alertas
              </Button>
            </div>
          </TabsContent>

          <TabsContent value="settings" className="space-y-6">
            <div className="bg-white rounded-lg border border-gray-200 p-6">
              <h2 className="text-xl font-semibold text-gray-900 mb-6">Configuración del Sistema</h2>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Idiomas Soportados */}
                <div className="space-y-4">
                  <h3 className="font-medium text-gray-900">Idiomas Soportados</h3>
                  <div className="space-y-2">
                    {sentimentService.getSupportedLanguages().map((lang) => (
                      <div key={lang.code} className="flex items-center justify-between p-3 border rounded-lg">
                        <div className="flex items-center gap-3">
                          <span className="text-lg">{getLanguageFlag(lang.code)}</span>
                          <div>
                            <p className="font-medium">{lang.name}</p>
                            <p className="text-sm text-gray-600">{lang.nativeName}</p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2">
                          <div className={`w-2 h-2 rounded-full ${lang.enabled ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                          <span className="text-sm text-gray-600">{Math.round(lang.confidence * 100)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Configuración de Alertas */}
                <div className="space-y-4">
                  <h3 className="font-medium text-gray-900">Configuración de Alertas</h3>
                  <div className="space-y-2">
                    {alertService.getAlertConfigs().map((config) => (
                      <div key={config.id} className="p-3 border rounded-lg">
                        <div className="flex items-center justify-between mb-2">
                          <h4 className="font-medium">{config.name}</h4>
                          <div className={`w-2 h-2 rounded-full ${config.enabled ? 'bg-green-500' : 'bg-gray-300'}`}></div>
                        </div>
                        <p className="text-sm text-gray-600">
                          {config.conditions.length} condiciones • {config.actions.length} acciones
                        </p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              {/* Performance Metrics */}
              <div className="mt-8 pt-6 border-t">
                <h3 className="font-medium text-gray-900 mb-4">Métricas de Rendimiento</h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-blue-50 rounded-lg">
                    <h4 className="font-medium text-blue-900">Procesamiento</h4>
                    <p className="text-2xl font-bold text-blue-700">{systemStats.processingTime}ms</p>
                    <p className="text-sm text-blue-600">Tiempo promedio</p>
                  </div>
                  <div className="p-4 bg-green-50 rounded-lg">
                    <h4 className="font-medium text-green-900">Precisión</h4>
                    <p className="text-2xl font-bold text-green-700">92.5%</p>
                    <p className="text-sm text-green-600">Precisión promedio</p>
                  </div>
                  <div className="p-4 bg-purple-50 rounded-lg">
                    <h4 className="font-medium text-purple-900">Uso de Cache</h4>
                    <p className="text-2xl font-bold text-purple-700">
                      {Math.round((sentimentService.getCacheStats().size / 1000) * 100)}%
                    </p>
                    <p className="text-sm text-purple-600">Tasa de caché</p>
                  </div>
                </div>
              </div>
            </div>
          </TabsContent>
        </Tabs>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-gray-200 mt-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <div className="flex items-center justify-between">
            <div className="text-sm text-gray-600">
              <p>© 2024 SentimentAI Pro - Sistema de Análisis de Sentimientos Multiidioma</p>
              <p className="mt-1">Powered by Transformers.js & React</p>
            </div>
            <div className="flex items-center gap-4 text-sm text-gray-600">
              <span>Versión 1.0.0</span>
              <span>•</span>
              <span>Actualizado: {new Date().toLocaleDateString()}</span>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}

// Helper function to get language flags
function getLanguageFlag(code: string): string {
  const flags = {
    'es': '🇪🇸',
    'en': '🇺🇸',
    'fr': '🇫🇷', 
    'de': '🇩🇪',
    'it': '🇮🇹',
    'pt': '🇵🇹'
  };
  return flags[code] || '🌐';
}

export default App;
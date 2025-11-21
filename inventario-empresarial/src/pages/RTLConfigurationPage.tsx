/**
 * Página completa de configuración RTL
 * Integra todas las funcionalidades RTL en una interfaz unificada
 */

import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAdvancedRTL } from '@/hooks/useAdvancedRTL';
import { RTLNavigation } from '@/components/RTLNavigation';
import { RTLLanguageSelector } from '@/components/RTLLanguageSelector';
import { AdvancedRTLTestSuite } from '@/components/AdvancedRTLTestSuite';
import { DirectionalFlex, DirectionalLayout, RTLContainer } from '@/components/DirectionalComponents';
import { Button } from '@/components/Button';
import { Input } from '@/components/Input';
import { 
  Globe, 
  Languages, 
  TestTube, 
  Settings, 
  Eye, 
  Download, 
  Upload,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Info,
  Zap,
  Palette,
  Type,
  Layout,
  Smartphone,
  Monitor
} from 'lucide-react';

interface RTLTestResults {
  layoutDirection: boolean;
  textAlignment: boolean;
  flexDirection: boolean;
  marginPadding: boolean;
  iconPosition: boolean;
  fontLoading: boolean;
  formElements: boolean;
  navigationElements: boolean;
  visualConsistency: boolean;
  overall: boolean;
}

export const RTLConfigurationPage: React.FC = () => {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<'overview' | 'language' | 'fonts' | 'layout' | 'testing' | 'advanced'>('overview');
  const [testResults, setTestResults] = useState<RTLTestResults | null>(null);
  const [showDebugInfo, setShowDebugInfo] = useState(false);

  // Hook avanzado de RTL
  const {
    direction,
    language,
    isRTL,
    config,
    configErrors,
    setLanguage,
    getDirectionalClass,
    getDirectionalIcon,
    getDirectionalSeparator,
    getDirectionalStyles,
    getOptimizedClasses,
    processMixedText,
    renderMixedText,
    isFontLoaded,
    currentFont,
    loadingMetrics,
    debugInfo,
    getBreadcrumbClasses,
    getNavigationClasses,
    getFormClasses,
    getTableClasses
  } = useAdvancedRTL({
    enableDebug: true,
    enableAutoSave: true,
    enableSync: true
  });

  // Datos de ejemplo para demostración
  const demoTexts = {
    spanish: "Sistema de Inventario - Gestión Empresarial",
    arabic: "نظام المخزون - إدارة المؤسسة",
    hebrew: "מערכת מלאי - ניהול ארגוני",
    persian: "سیستم انبارداری - مدیریت سازمانی"
  };

  const tabs = [
    { id: 'overview', name: 'Resumen', icon: Eye },
    { id: 'language', name: 'Idiomas', icon: Languages },
    { id: 'fonts', name: 'Fuentes', icon: Type },
    { id: 'layout', name: 'Layout', icon: Layout },
    { id: 'testing', name: 'Pruebas', icon: TestTube },
    { id: 'advanced', name: 'Avanzado', icon: Settings },
  ];

  // Funciones utilitarias
  const exportConfiguration = () => {
    const exportData = {
      config,
      debugInfo,
      testResults,
      timestamp: new Date().toISOString(),
      version: '1.0.0'
    };
    
    const blob = new Blob([JSON.stringify(exportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rtl-config-${language}-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // ========================================
  // RENDERIZADO DE TABS
  // ========================================

  const renderOverview = () => (
    <div className="space-y-6">
      {/* Estado actual */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border">
        <div className="flex items-center gap-3 mb-4">
          <Info className="w-6 h-6 text-blue-600" />
          <h3 className="text-xl font-semibold text-gray-900">Estado Actual del Sistema RTL</h3>
        </div>
        
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="text-center p-4 bg-white rounded-lg border">
            <div className="text-3xl mb-2">🌐</div>
            <div className="text-sm font-medium text-gray-600">Idioma</div>
            <div className="text-lg font-bold text-gray-900">{language.toUpperCase()}</div>
            <div className="text-xs text-gray-500">{direction.toUpperCase()}</div>
          </div>
          
          <div className="text-center p-4 bg-white rounded-lg border">
            <div className="text-3xl mb-2">{isRTL ? '↔️' : '↔️'}</div>
            <div className="text-sm font-medium text-gray-600">Dirección</div>
            <div className={`text-lg font-bold ${isRTL ? 'text-blue-600' : 'text-green-600'}`}>
              {isRTL ? 'RTL' : 'LTR'}
            </div>
            <div className="text-xs text-gray-500">
              {isRTL ? 'Derecha a Izquierda' : 'Izquierda a Derecha'}
            </div>
          </div>
          
          <div className="text-center p-4 bg-white rounded-lg border">
            <div className="text-3xl mb-2">🔤</div>
            <div className="text-sm font-medium text-gray-600">Fuente</div>
            <div className="text-lg font-bold text-gray-900">{currentFont}</div>
            <div className="text-xs text-gray-500">
              {isFontLoaded ? '✅ Cargada' : '⏳ Cargando'}
            </div>
          </div>
          
          <div className="text-center p-4 bg-white rounded-lg border">
            <div className="text-3xl mb-2">🧪</div>
            <div className="text-sm font-medium text-gray-600">Estado Tests</div>
            <div className="text-lg font-bold text-gray-900">
              {testResults ? (testResults.overall ? '✅' : '❌') : '—'}
            </div>
            <div className="text-xs text-gray-500">
              {testResults ? 'Ejecutados' : 'Pendientes'}
            </div>
          </div>
        </div>
      </div>

      {/* Vista previa en tiempo real */}
      <div className="bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold mb-4">Vista Previa en Tiempo Real</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Demo de navegación */}
          <div className="space-y-3">
            <h4 className="font-medium">Navegación</h4>
            <div className={`p-4 bg-gray-50 rounded-lg ${getDirectionalClass('text-left', 'text-right')}`}>
              <div className={`flex items-center gap-2 ${getDirectionalClass('justify-start', 'justify-end')}`}>
                <span className="text-sm text-gray-600">Inicio</span>
                <span className="text-gray-400">{getDirectionalIcon('chevron', 'right')}</span>
                <span className="text-sm text-gray-600">Inventario</span>
                <span className="text-gray-400">{getDirectionalIcon('chevron', 'right')}</span>
                <span className="text-sm font-medium text-gray-900">Productos</span>
              </div>
            </div>
          </div>

          {/* Demo de formularios */}
          <div className="space-y-3">
            <h4 className="font-medium">Formulario</h4>
            <div className="space-y-2">
              <div>
                <label className={`block text-sm font-medium mb-1 ${getDirectionalClass('text-left', 'text-right')}`}>
                  Nombre:
                </label>
                <Input 
                  placeholder="Campo de entrada LTR"
                  className={getOptimizedClasses(['w-full'])}
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-1 ${getDirectionalClass('text-left', 'text-right')}`}>
                  العربية:
                </label>
                <Input 
                  placeholder="مدخل النص العربي"
                  className={getOptimizedClasses(['w-full text-right'])}
                  dir="rtl"
                />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Iconografía direccional */}
      <div className="bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold mb-4">Iconografía Direccional</h3>
        
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {Object.entries({
            'Flechas': { left: 'arrow', right: 'arrow' },
            'Chevron': { left: 'chevron', right: 'chevron' },
            'Ángulos': { left: 'angle', right: 'angle' },
            'Caret': { left: 'caret', right: 'caret' }
          }).map(([name, config]) => (
            <div key={name} className="text-center p-3 bg-gray-50 rounded-lg">
              <div className="text-sm font-medium mb-2">{name}</div>
              <div className="flex items-center justify-center gap-2">
                <span className="text-lg">{getDirectionalIcon(config.left as any, 'left')}</span>
                <span className="text-lg">{getDirectionalIcon(config.right as any, 'right')}</span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );

  const renderLanguageTab = () => (
    <div className="space-y-6">
      <RTLLanguageSelector
        onLanguageChange={setLanguage}
        variant="detailed"
        showRTLIndicator={true}
      />
      
      {/* Comparación de idiomas */}
      <div className="bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold mb-4">Comparación de Idiomas</h3>
        
        <div className="space-y-4">
          {Object.entries(demoTexts).map(([lang, text]) => {
            const isRTL = ['arabic', 'hebrew', 'persian'].includes(lang);
            const langName = {
              spanish: 'Español (LTR)',
              arabic: 'العربية (RTL)',
              hebrew: 'עברית (RTL)',
              persian: 'فارسی (RTL)'
            }[lang];
            
            return (
              <div key={lang} className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-medium mb-2">{langName}</h4>
                <div 
                  className={`text-sm p-3 rounded ${
                    isRTL ? 'bg-blue-50' : 'bg-green-50'
                  }`}
                  dir={isRTL ? 'rtl' : 'ltr'}
                >
                  {text}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );

  const renderFontsTab = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold mb-4">Configuración de Fuentes</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <h4 className="font-medium mb-2">Fuente Actual</h4>
              <div className="text-xl font-bold" style={{ fontFamily: currentFont }}>
                {currentFont}
              </div>
              <div className="text-sm text-gray-600 mt-1">
                {isFontLoaded ? '✅ Cargada correctamente' : '⏳ Cargando...'}
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium">Métricas de Rendimiento</h4>
              {Object.entries(loadingMetrics).map(([font, time]) => (
                <div key={font} className="flex justify-between text-sm">
                  <span>{font}:</span>
                  <span className="font-mono">{time.toFixed(2)}ms</span>
                </div>
              ))}
            </div>
          </div>
          
          <div className="space-y-4">
            <div className="p-4 bg-gray-50 rounded-lg">
              <h4 className="font-medium mb-2">Fuentes RTL Disponibles</h4>
              <div className="space-y-3">
                <div>
                  <div className="text-sm font-medium">Árabe</div>
                  <div className="text-lg" style={{ fontFamily: 'Cairo, sans-serif' }}>
                    نظام المخزون
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium">Hebreo</div>
                  <div className="text-lg" style={{ fontFamily: 'Rubik, sans-serif' }}>
                    מערכת מלאי
                  </div>
                </div>
                <div>
                  <div className="text-sm font-medium">Persa</div>
                  <div className="text-lg" style={{ fontFamily: 'Vazirmatn, sans-serif' }}>
                    سیستم انبارداری
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderLayoutTab = () => (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold mb-4">Pruebas de Layout</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {/* Flexbox direccional */}
          <div className="space-y-3">
            <h4 className="font-medium">Flexbox Direccional</h4>
            <DirectionalFlex className="gap-2 p-3 bg-gray-50 rounded">
              <div className="w-12 h-12 bg-blue-500 text-white flex items-center justify-center text-sm font-bold">1</div>
              <div className="w-12 h-12 bg-green-500 text-white flex items-center justify-center text-sm font-bold">2</div>
              <div className="w-12 h-12 bg-red-500 text-white flex items-center justify-center text-sm font-bold">3</div>
            </DirectionalFlex>
            <p className="text-xs text-gray-600">
              Los elementos deben ordenarse según la dirección {direction}
            </p>
          </div>

          {/* Layout principal */}
          <div className="space-y-3">
            <h4 className="font-medium">Layout Principal</h4>
            <DirectionalLayout className="h-20 gap-2 p-3 bg-gray-50 rounded">
              <div className="w-16 h-16 bg-blue-500 rounded flex items-center justify-center text-white text-xs">
                {getDirectionalIcon('arrow', 'left')}
              </div>
              <div className="flex-1 p-2 bg-gray-200 rounded text-xs flex items-center justify-center">
                Contenido {isRTL ? 'RTL' : 'LTR'}
              </div>
            </DirectionalLayout>
            <p className="text-xs text-gray-600">
              Layout adaptativo a la dirección de lectura
            </p>
          </div>
        </div>
      </div>

      {/* Formularios y elementos UI */}
      <div className="bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold mb-4">Elementos de Formulario</h3>
        
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-3">
              <h4 className="font-medium">Campos de Entrada</h4>
              <div>
                <label className={`block text-sm font-medium mb-1 ${getDirectionalClass('text-left', 'text-right')}`}>
                  Campo LTR
                </label>
                <Input 
                  placeholder="Texto de izquierda a derecha"
                  className="w-full"
                />
              </div>
              <div>
                <label className={`block text-sm font-medium mb-1 ${getDirectionalClass('text-left', 'text-right')}`}>
                  Campo RTL
                </label>
                <Input 
                  placeholder="نص من اليمين إلى اليسار"
                  className="w-full text-right"
                  dir="rtl"
                />
              </div>
            </div>
            
            <div className="space-y-3">
              <h4 className="font-medium">Botones</h4>
              <div className={`flex gap-2 ${getDirectionalClass('justify-start', 'justify-end')}`}>
                <Button variant="outline" className="flex items-center gap-2">
                  {getDirectionalIcon('arrow', 'left')} Anterior
                </Button>
                <Button variant="outline" className="flex items-center gap-2">
                  Siguiente {getDirectionalIcon('arrow', 'right')}
                </Button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderTestingTab = () => (
    <AdvancedRTLTestSuite
      onTestComplete={setTestResults}
      showAdvancedTests={true}
    />
  );

  const renderAdvancedTab = () => (
    <div className="space-y-6">
      {/* Debug Info */}
      {showDebugInfo && debugInfo && (
        <div className="bg-gray-900 text-green-400 p-6 rounded-lg font-mono text-sm">
          <h3 className="text-white font-semibold mb-4">Información de Debug</h3>
          <pre className="whitespace-pre-wrap">
            {JSON.stringify(debugInfo, null, 2)}
          </pre>
        </div>
      )}

      {/* Configuraciones avanzadas */}
      <div className="bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold mb-4">Configuraciones Avanzadas</h3>
        
        <div className="space-y-4">
          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <h4 className="font-medium">Modo de Depuración</h4>
              <p className="text-sm text-gray-600">Muestra información adicional para debugging</p>
            </div>
            <Button
              variant={showDebugInfo ? "primary" : "outline"}
              onClick={() => setShowDebugInfo(!showDebugInfo)}
            >
              {showDebugInfo ? 'Desactivar' : 'Activar'}
            </Button>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <h4 className="font-medium">Sincronización entre Pestañas</h4>
              <p className="text-sm text-gray-600">Sincroniza la configuración RTL entre múltiples pestañas</p>
            </div>
            <span className="text-sm text-green-600 font-medium">✅ Activado</span>
          </div>

          <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
            <div>
              <h4 className="font-medium">Auto-guardado</h4>
              <p className="text-sm text-gray-600">Guarda automáticamente la configuración RTL</p>
            </div>
            <span className="text-sm text-green-600 font-medium">✅ Activado</span>
          </div>
        </div>
      </div>

      {/* Exportar/Importar */}
      <div className="bg-white rounded-lg border p-6">
        <h3 className="text-lg font-semibold mb-4">Gestión de Configuración</h3>
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <Button
            onClick={exportConfiguration}
            className="flex items-center gap-2 justify-center"
            variant="outline"
          >
            <Download className="w-4 h-4" />
            Exportar Configuración
          </Button>
          
          <Button
            className="flex items-center gap-2 justify-center"
            variant="outline"
          >
            <Upload className="w-4 h-4" />
            Importar Configuración
          </Button>
        </div>
      </div>

      {/* Errores de configuración */}
      {configErrors.length > 0 && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4">
          <div className="flex items-center gap-2 mb-2">
            <XCircle className="w-5 h-5 text-red-600" />
            <h4 className="font-medium text-red-800">Errores de Configuración</h4>
          </div>
          <ul className="text-sm text-red-700 space-y-1">
            {configErrors.map((error, index) => (
              <li key={index}>• {error}</li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );

  // ========================================
  // RENDERIZADO PRINCIPAL
  // ========================================

  return (
    <div className="min-h-screen bg-gray-50 p-6" dir={direction}>
      <div className="max-w-7xl mx-auto">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">
                Configuración Completa RTL
              </h1>
              <p className="text-gray-600">
                Sistema completo de soporte para idiomas RTL (Right-to-Left)
              </p>
            </div>
            
            <div className={`flex items-center gap-2 px-3 py-2 rounded-lg ${
              isRTL ? 'bg-blue-100 text-blue-800' : 'bg-green-100 text-green-800'
            }`}>
              <Globe className="w-4 h-4" />
              <span className="font-medium">{direction.toUpperCase()}</span>
              {isRTL ? <ArrowRight className="w-4 h-4" /> : <ArrowLeft className="w-4 h-4" />}
            </div>
          </div>
        </div>

        {/* Tabs */}
        <div className="bg-white rounded-lg shadow-sm border mb-6">
          <div className="border-b border-gray-200">
            <nav className="flex space-x-8 px-6">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    onClick={() => setActiveTab(tab.id as any)}
                    className={`
                      flex items-center gap-2 py-4 px-1 border-b-2 font-medium text-sm
                      ${activeTab === tab.id
                        ? 'border-blue-500 text-blue-600'
                        : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                      }
                    `}
                  >
                    <Icon className="w-4 h-4" />
                    {tab.name}
                  </button>
                );
              })}
            </nav>
          </div>

          {/* Content */}
          <div className="p-6">
            {activeTab === 'overview' && renderOverview()}
            {activeTab === 'language' && renderLanguageTab()}
            {activeTab === 'fonts' && renderFontsTab()}
            {activeTab === 'layout' && renderLayoutTab()}
            {activeTab === 'testing' && renderTestingTab()}
            {activeTab === 'advanced' && renderAdvancedTab()}
          </div>
        </div>

        {/* Status Footer */}
        <div className="bg-white rounded-lg shadow-sm border p-4">
          <div className="flex items-center justify-between text-sm text-gray-600">
            <div className="flex items-center gap-4">
              <span>Estado: {configErrors.length === 0 ? '✅ Configuración válida' : '⚠️ Errores detectados'}</span>
              <span>Idioma: {language.toUpperCase()}</span>
              <span>Fuente: {currentFont}</span>
            </div>
            <div className="flex items-center gap-2">
              <span>Última actualización: {new Date().toLocaleTimeString()}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default RTLConfigurationPage;
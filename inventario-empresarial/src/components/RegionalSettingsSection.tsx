/**
 * Componente de configuración regional completo con soporte RTL
 */
import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDirection } from '@/contexts/DirectionContext';
import { SUPPORTED_LANGUAGES, type SupportedLanguage, RTL_LANGUAGES } from '@/i18n/config';
import { useRTL, useDirectionalIcon } from '@/hooks/useRTL';
import { useRTLFonts } from '@/hooks/useRTLFonts';
import { Button } from '@/components/Button';
import { RTLLanguageSelector } from '@/components/RTLLanguageSelector';
import { AdvancedRTLTestSuite } from '@/components/AdvancedRTLTestSuite';
import { 
  Globe, 
  Languages, 
  TestTube, 
  ArrowRight, 
  ArrowLeft, 
  Settings, 
  Eye,
  Download,
  Upload
} from 'lucide-react';

interface RTLTestResults {
  layoutDirection: boolean;
  textAlignment: boolean;
  flexDirection: boolean;
  marginPadding: boolean;
  iconPosition: boolean;
  fontLoading: boolean;
  overall: boolean;
}

export const RegionalSettingsSection: React.FC = () => {
  const { t } = useTranslation();
  const { direction, language, isRTL, toggleLanguage } = useDirection();
  const { getDirectionalClasses } = useRTL();
  const { currentFont, isFontLoaded, preloadFonts } = useRTLFonts();
  const directionalIcons = useDirectionalIcon();

  const [activeTab, setActiveTab] = useState<'basic' | 'advanced' | 'testing'>('basic');
  const [testResults, setTestResults] = useState<RTLTestResults | null>(null);
  const [showAdvanced, setShowAdvanced] = useState(false);

  const [settings, setSettings] = useState({
    autoDetect: true,
    rememberLanguage: true,
    showFlags: true,
    dateFormat: 'DD/MM/YYYY',
    numberFormat: '1,234.56',
    currency: 'USD',
    preloadFonts: true,
    showFontLoadingIndicator: true,
    enableSmoothTransitions: true,
    debugMode: false,
  });

  const handleLanguageChange = (newLanguage: SupportedLanguage) => {
    toggleLanguage(newLanguage);
  };

  const handleSettingsChange = (key: string, value: any) => {
    setSettings(prev => ({ ...prev, [key]: value }));
    
    // Si se cambia preloadFonts, actuar en consecuencia
    if (key === 'preloadFonts' && value) {
      preloadFonts();
    }
  };

  const exportRTLConfig = () => {
    const config = {
      language,
      direction,
      settings,
      currentFont,
      timestamp: new Date().toISOString(),
    };
    
    const blob = new Blob([JSON.stringify(config, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rtl-config-${language}-${Date.now()}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const tabs = [
    { id: 'basic', name: 'Básica', icon: Globe },
    { id: 'advanced', name: 'Avanzada', icon: Settings },
    { id: 'testing', name: 'Pruebas', icon: TestTube },
  ];

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-neutral-900 mb-2">
            Configuración Regional y RTL
          </h2>
          <p className="text-base text-neutral-700">
            Personalización completa de idioma, formato de fechas, números y dirección del texto
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            onClick={() => setShowAdvanced(!showAdvanced)}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Eye className="w-4 h-4" />
            {showAdvanced ? 'Ocultar' : 'Mostrar'} Avanzado
          </Button>
          <Button
            onClick={exportRTLConfig}
            variant="outline"
            size="sm"
            className="flex items-center gap-2"
          >
            <Download className="w-4 h-4" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Current Status */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 rounded-lg p-6 border">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="text-center">
            <div className="text-2xl mb-2">{SUPPORTED_LANGUAGES[language]?.charAt(0) || '🌐'}</div>
            <div className="text-sm font-medium text-gray-700">Idioma Actual</div>
            <div className="text-lg font-bold text-gray-900">{SUPPORTED_LANGUAGES[language]}</div>
          </div>
          <div className="text-center">
            <div className="text-2xl mb-2">
              {isRTL ? <ArrowRight className="w-6 h-6 text-blue-600 mx-auto" /> : <ArrowLeft className="w-6 h-6 text-green-600 mx-auto" />}
            </div>
            <div className="text-sm font-medium text-gray-700">Dirección</div>
            <div className={`text-lg font-bold ${isRTL ? 'text-blue-600' : 'text-green-600'}`}>
              {direction.toUpperCase()}
            </div>
          </div>
          <div className="text-center">
            <div className="text-2xl mb-2">🔤</div>
            <div className="text-sm font-medium text-gray-700">Fuente</div>
            <div className="text-lg font-bold text-gray-900">{currentFont}</div>
            {!isFontLoaded && (
              <div className="text-xs text-orange-600 mt-1">Cargando...</div>
            )}
          </div>
          <div className="text-center">
            <div className="text-2xl mb-2">{directionalIcons.arrowLeft}{directionalIcons.arrowRight}</div>
            <div className="text-sm font-medium text-gray-700">Iconos</div>
            <div className="text-lg font-bold text-gray-900">Direccionales</div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <nav className="-mb-px flex space-x-8">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`
                  flex items-center gap-2 py-2 px-1 border-b-2 font-medium text-sm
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

      {/* Basic Settings Tab */}
      {activeTab === 'basic' && (
        <div className="space-y-6">
          {/* Selector de Idioma */}
          <div className="bg-gray-50 rounded-lg p-6">
            <h3 className="text-lg font-semibold mb-4">Selección de Idioma</h3>
            
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Selector RTL */}
              <div>
                <label className="block text-sm font-medium text-neutral-700 mb-2">
                  {t('settings.language')}
                </label>
                <RTLLanguageSelector
                  onLanguageChange={handleLanguageChange}
                  variant="detailed"
                  showRTLIndicator={true}
                />
              </div>

              {/* Indicador de Estado */}
              <div className="space-y-4">
                <div className="text-center p-4 bg-white rounded-lg border">
                  <div className="text-sm text-neutral-600 mb-1">Estado RTL/LTR</div>
                  <div className={`text-xl font-bold ${direction === 'rtl' ? 'text-blue-600' : 'text-green-600'}`}>
                    {direction.toUpperCase()}
                  </div>
                  <div className="text-xs text-neutral-500 mt-1">
                    {isRTL ? 'Derecha a Izquierda' : 'Izquierda a Derecha'}
                  </div>
                </div>

                {/* Configuraciones rápidas */}
                <div className="space-y-2">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={settings.rememberLanguage}
                      onChange={(e) => handleSettingsChange('rememberLanguage', e.target.checked)}
                      className="rounded"
                    />
                    Recordar idioma seleccionado
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="checkbox"
                      checked={settings.autoDetect}
                      onChange={(e) => handleSettingsChange('autoDetect', e.target.checked)}
                      className="rounded"
                    />
                    Detectar idioma del navegador
                  </label>
                </div>
              </div>
            </div>
          </div>

          {/* Vista Previa en Tiempo Real */}
          <div className="bg-white rounded-lg border p-6">
            <h3 className="text-lg font-semibold mb-4">Vista Previa</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-3">
                <h4 className="font-medium">Español (LTR)</h4>
                <div className="p-3 bg-blue-50 rounded text-sm">
                  <div className="flex items-center gap-2 mb-2">
                    <ArrowLeft className="w-4 h-4" />
                    <span className="font-medium">Botón Anterior</span>
                  </div>
                  <div className="text-gray-700">
                    Este es un texto de ejemplo en español que debe alinearse correctamente.
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-medium">العربية (RTL)</h4>
                <div className="p-3 bg-green-50 rounded text-sm" dir="rtl">
                  <div className="flex items-center gap-2 justify-end">
                    <span className="font-medium">زر السابق</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                  <div className="text-gray-700 text-right">
                    هذا نص تجريبي باللغة العربية يجب أن يتناسق مع الاتجاه.
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <h4 className="font-medium">עברית (RTL)</h4>
                <div className="p-3 bg-purple-50 rounded text-sm" dir="rtl">
                  <div className="flex items-center gap-2 justify-end">
                    <span className="font-medium">כפתור קודם</span>
                    <ArrowRight className="w-4 h-4" />
                  </div>
                  <div className="text-gray-700 text-right">
                    זהו טקסט ניסוי בעברית שצריך להתאים לכיוון.
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Advanced Settings Tab */}
      {activeTab === 'advanced' && (
        <div className="space-y-6">
          {/* Font Settings */}
          <div className="bg-white rounded-lg border p-6">
            <h3 className="text-lg font-semibold mb-4">Configuración de Fuentes</h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={settings.preloadFonts}
                    onChange={(e) => handleSettingsChange('preloadFonts', e.target.checked)}
                    className="rounded"
                  />
                  <span className="text-sm font-medium">Precarregar fuentes RTL</span>
                </label>
                
                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={settings.showFontLoadingIndicator}
                    onChange={(e) => handleSettingsChange('showFontLoadingIndicator', e.target.checked)}
                    className="rounded"
                  />
                  <span className="text-sm font-medium">Mostrar indicador de carga</span>
                </label>

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={settings.enableSmoothTransitions}
                    onChange={(e) => handleSettingsChange('enableSmoothTransitions', e.target.checked)}
                    className="rounded"
                  />
                  <span className="text-sm font-medium">Transiciones suaves</span>
                </label>
              </div>

              <div className="space-y-3">
                <div className="p-3 bg-gray-50 rounded">
                  <div className="text-sm font-medium mb-1">Fuente Actual:</div>
                  <div className="text-lg font-bold">{currentFont}</div>
                  <div className="text-xs text-gray-600">
                    {isFontLoaded ? '✅ Cargada' : '⏳ Cargando...'}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Advanced RTL Options */}
          <div className="bg-white rounded-lg border p-6">
            <h3 className="text-lg font-semibold mb-4">Opciones RTL Avanzadas</h3>
            
            <div className="space-y-4">
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  checked={settings.debugMode}
                  onChange={(e) => handleSettingsChange('debugMode', e.target.checked)}
                  className="rounded"
                />
                <span className="text-sm font-medium">Modo de depuración RTL</span>
                <span className="text-xs text-gray-500">(Muestra información de debugging)</span>
              </label>
            </div>

            {/* Información de Debug */}
            {settings.debugMode && (
              <div className="mt-4 p-4 bg-gray-100 rounded-lg">
                <h4 className="font-medium mb-2">Información de Debug:</h4>
                <div className="text-xs font-mono space-y-1">
                  <div>Document dir: {document.documentElement.dir}</div>
                  <div>Language: {language}</div>
                  <div>Is RTL: {isRTL.toString()}</div>
                  <div>Font loaded: {isFontLoaded.toString()}</div>
                  <div>Current font: {currentFont}</div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Testing Tab */}
      {activeTab === 'testing' && (
        <div className="space-y-6">
          <AdvancedRTLTestSuite
            onTestComplete={(results) => setTestResults(results)}
            showAdvancedTests={true}
          />
        </div>
      )}

      {/* Actions */}
      <div className="flex justify-between items-center pt-6 border-t">
        <div className="text-sm text-gray-600">
          Última actualización: {new Date().toLocaleString()}
        </div>
        <div className="flex gap-3">
          <Button variant="outline">
            Restablecer Defaults
          </Button>
          <Button variant="primary">
            {t('common.save')} Configuración
          </Button>
        </div>
      </div>
    </div>
  );
};
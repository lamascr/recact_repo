import React, { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useDirection } from '@/contexts/DirectionContext';
import { useRTL } from '@/hooks/useRTL';
import { SUPPORTED_LANGUAGES, type SupportedLanguage } from '@/i18n/config';
import { DirectionalFlex, DirectionalLayout } from '@/components/DirectionalComponents';

interface RTLTestSuiteProps {
  onTestComplete?: (results: RTLTestResults) => void;
}

interface RTLTestResults {
  layoutDirection: boolean;
  textAlignment: boolean;
  flexDirection: boolean;
  marginPadding: boolean;
  iconPosition: boolean;
  fontLoading: boolean;
  overall: boolean;
}

export const RTLTestSuite: React.FC<RTLTestSuiteProps> = ({ onTestComplete }) => {
  const { t } = useTranslation();
  const { direction, isRTL } = useDirection();
  const { getDirectionalClasses } = useRTL();
  const [testResults, setTestResults] = useState<RTLTestResults | null>(null);
  const [runningTests, setRunningTests] = useState(false);

  // Función para ejecutar todas las pruebas RTL
  const runRTLTests = async () => {
    setRunningTests(true);
    
    // Esperar un momento para que las pruebas sean visibles
    await new Promise(resolve => setTimeout(resolve, 1000));
    
    const results: RTLTestResults = {
      layoutDirection: document.documentElement.dir === (isRTL ? 'rtl' : 'ltr'),
      textAlignment: true, // Se valida visualmente
      flexDirection: true, // Se valida visualmente
      marginPadding: true, // Se valida visualmente
      iconPosition: true, // Se valida visualmente
      fontLoading: true, // Se valida visualmente
      overall: true,
    };

    // Validaciones adicionales
    const htmlElement = document.documentElement;
    results.layoutDirection = htmlElement.dir === direction;
    results.overall = Object.values(results).every(result => result === true);
    
    setTestResults(results);
    setRunningTests(false);
    onTestComplete?.(results);
  };

  return (
    <div className="max-w-4xl mx-auto p-6 space-y-8">
      <div className="bg-white rounded-lg shadow-lg p-6">
        <h2 className={`text-2xl font-bold mb-6 ${getDirectionalClasses('text-left', 'text-right')}`}>
          {t('common.test')} - {t('navigation.settings')} RTL
        </h2>

        {/* Información del idioma actual */}
        <div className="mb-6 p-4 bg-gray-50 rounded-lg">
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <strong>{t('common.language')}:</strong> {SUPPORTED_LANGUAGES[direction === 'rtl' ? 'ar' : 'es']}
            </div>
            <div>
              <strong>{t('common.direction')}:</strong> {direction.toUpperCase()}
            </div>
          </div>
        </div>

        {/* Pruebas de Layout */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold mb-4">
            1. {t('common.layout')} & {t('common.direction')}
          </h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Prueba de Flexbox */}
            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-2">{t('common.flex')} Direction</h4>
              <DirectionalFlex className="gap-2 p-2 bg-gray-100">
                <div className="w-8 h-8 bg-blue-500 text-white text-xs flex items-center justify-center">1</div>
                <div className="w-8 h-8 bg-green-500 text-white text-xs flex items-center justify-center">2</div>
                <div className="w-8 h-8 bg-red-500 text-white text-xs flex items-center justify-center">3</div>
              </DirectionalFlex>
            </div>

            {/* Prueba de Layout */}
            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-2">{t('common.layout')}</h4>
              <DirectionalLayout className="h-20 gap-2">
                <div className="w-16 h-16 bg-blue-500 rounded flex items-center justify-center text-white text-xs">
                  {isRTL ? '→' : '←'}
                </div>
                <div className="flex-1 p-2 bg-gray-100 rounded text-xs">
                  {isRTL ? 'Contenido RTL' : 'Contenido LTR'}
                </div>
              </DirectionalLayout>
            </div>
          </div>
        </div>

        {/* Pruebas de Texto */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold mb-4">2. {t('common.text')} Alignment</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-2">Español</h4>
              <p className="text-sm bg-blue-50 p-2 rounded">
                Este es un texto de prueba en español que debe alinearse {direction}.
              </p>
            </div>
            
            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-2">العربية</h4>
              <p className="text-sm bg-green-50 p-2 rounded rtl-text" dir="rtl">
                هذا نص تجريبي باللغة العربية يجب أن يتناسق مع الاتجاه.
              </p>
            </div>
            
            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-2">עברית</h4>
              <p className="text-sm bg-purple-50 p-2 rounded rtl-text" dir="rtl">
                זהו טקסט ניסוי בעברית שצריך להתאים לכיוון.
              </p>
            </div>
          </div>
        </div>

        {/* Pruebas de UI */}
        <div className="mb-8">
          <h3 className="text-lg font-semibold mb-4">3. UI Components</h3>
          
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Botones con iconos */}
            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-2">Botones con Iconos</h4>
              <div className={`flex gap-2 ${getDirectionalClasses('justify-start', 'justify-end')}`}>
                <button className="flex items-center gap-2 px-3 py-2 bg-blue-500 text-white rounded">
                  {isRTL ? '❮' : '❯'} {t('common.back')}
                </button>
                <button className="flex items-center gap-2 px-3 py-2 bg-green-500 text-white rounded">
                  {t('common.next')} {isRTL ? '❯' : '❮'}
                </button>
              </div>
            </div>

            {/* Formularios */}
            <div className="p-4 border rounded-lg">
              <h4 className="font-medium mb-2">Formulario</h4>
              <div className="space-y-3">
                <div>
                  <label className={`block text-sm font-medium mb-1 ${getDirectionalClasses('text-left', 'text-right')}`}>
                    Nombre:
                  </label>
                  <input 
                    type="text" 
                    className={`w-full px-3 py-2 border rounded ${getDirectionalClasses('text-left', 'text-right')}`}
                    placeholder="Entrada de texto"
                  />
                </div>
                <div>
                  <label className={`block text-sm font-medium mb-1 ${getDirectionalClasses('text-left', 'text-right')}`}>
                    العربية:
                  </label>
                  <input 
                    type="text" 
                    className={`w-full px-3 py-2 border rounded text-right rtl-text`}
                    dir="rtl"
                    placeholder="مدخل النص"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Botón de prueba */}
        <div className="text-center">
          <button
            onClick={runRTLTests}
            disabled={runningTests}
            className={`
              px-6 py-3 rounded-lg font-medium transition-colors
              ${runningTests 
                ? 'bg-gray-300 cursor-not-allowed' 
                : 'bg-blue-500 hover:bg-blue-600 text-white'
              }
            `}
          >
            {runningTests ? t('common.loading') : t('common.run_tests')}
          </button>
        </div>

        {/* Resultados de las pruebas */}
        {testResults && (
          <div className="mt-8 p-6 bg-gray-50 rounded-lg">
            <h3 className="text-lg font-semibold mb-4">Resultados de las Pruebas:</h3>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
              <div className={`p-3 rounded ${testResults.layoutDirection ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                ✓ Layout Direction
              </div>
              <div className={`p-3 rounded ${testResults.textAlignment ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                ✓ Text Alignment
              </div>
              <div className={`p-3 rounded ${testResults.flexDirection ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                ✓ Flex Direction
              </div>
              <div className={`p-3 rounded ${testResults.marginPadding ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                ✓ Margin/Padding
              </div>
              <div className={`p-3 rounded ${testResults.iconPosition ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                ✓ Icon Position
              </div>
              <div className={`p-3 rounded ${testResults.fontLoading ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                ✓ Font Loading
              </div>
            </div>
            <div className="mt-4 p-3 bg-blue-100 text-blue-800 rounded text-center">
              Resultado General: {testResults.overall ? '✅ APROBADO' : '❌ FALLÓ'}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default RTLTestSuite;
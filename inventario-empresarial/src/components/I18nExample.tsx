import React from 'react';
import { 
  useTranslation, 
  useInventoryTranslation, 
  useI18nContext,
  LANGUAGE_INFO 
} from '@/i18n';
import { LanguageSelector } from '@/components/LanguageSelector';

/**
 * Componente de ejemplo que demuestra el uso completo del sistema i18n
 */
export const I18nExample: React.FC = () => {
  // Hook principal para traducciones generales
  const { 
    t, 
    currentLanguage, 
    changeLanguage, 
    formatCurrency, 
    formatNumber, 
    formatDate,
    isRTL 
  } = useTranslation();

  // Hook específico para namespace de inventario
  const { t: inventoryT } = useInventoryTranslation();

  // Contexto i18n para funcionalidades avanzadas
  const { 
    preloadNamespace, 
    loadedNamespaces, 
    getCurrentLanguageInfo 
  } = useI18nContext();

  // Datos de ejemplo
  const samplePrice = 1234.56;
  const sampleDate = new Date();
  const sampleNumber = 9876543;

  // Función para cambiar idioma
  const handleLanguageChange = async (language: any) => {
    console.log(`🌍 Cambiando idioma a: ${language}`);
    await changeLanguage(language);
    
    // Precargar namespace de inventario si no está cargado
    if (!loadedNamespaces.has('inventory')) {
      console.log('📦 Precargando namespace: inventory');
      await preloadNamespace('inventory');
    }
  };

  // Información del idioma actual
  const currentLangInfo = getCurrentLanguageInfo();

  return (
    <div className={`
      min-h-screen p-8 bg-gray-50
      ${isRTL ? 'rtl' : 'ltr'}
    `}>
      <div className="max-w-4xl mx-auto space-y-8">
        
        {/* Header */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h1 className="text-3xl font-bold text-gray-800 mb-4">
            {t('app.title')}
          </h1>
          <p className="text-gray-600 mb-4">
            {t('app.description')}
          </p>
          
          {/* Información del idioma actual */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center space-x-4">
              <span className="text-2xl">{currentLangInfo.flag}</span>
              <div>
                <p className="font-semibold text-blue-900">
                  {currentLangInfo.name} ({currentLangInfo.nativeName})
                </p>
                <p className="text-sm text-blue-700">
                  Código: {currentLanguage} | 
                  RTL: {isRTL ? 'Sí' : 'No'} | 
                  Formato fecha: {currentLangInfo.dateFormat}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Selector de idioma */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            {t('settings.language')}
          </h2>
          <div className="flex flex-wrap gap-4">
            <LanguageSelector 
              variant="tabs"
              showFlags={true}
              onLanguageChange={handleLanguageChange}
            />
          </div>
        </div>

        {/* Traducciones comunes */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            {t('navigation.dashboard')} - {t('common.welcome')}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <button className="btn btn-primary">
              {t('common.save')}
            </button>
            <button className="btn btn-secondary">
              {t('common.cancel')}
            </button>
            <button className="btn btn-outline">
              {t('common.edit')}
            </button>
            <button className="btn btn-danger">
              {t('common.delete')}
            </button>
            <button className="btn btn-info">
              {t('common.add')}
            </button>
            <button className="btn btn-warning">
              {t('common.search')}
            </button>
          </div>
        </div>

        {/* Formateo de datos */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Formateo de Datos Cultural
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            
            {/* Formateo de moneda */}
            <div className="bg-green-50 p-4 rounded-lg">
              <h3 className="font-semibold text-green-800 mb-2">💰 Moneda</h3>
              <p className="text-2xl font-bold text-green-900">
                {formatCurrency(samplePrice, 'USD')}
              </p>
              <p className="text-sm text-green-700 mt-1">
                Formato automático por idioma
              </p>
            </div>

            {/* Formateo de números */}
            <div className="bg-purple-50 p-4 rounded-lg">
              <h3 className="font-semibold text-purple-800 mb-2">🔢 Números</h3>
              <p className="text-2xl font-bold text-purple-900">
                {formatNumber(sampleNumber)}
              </p>
              <p className="text-sm text-purple-700 mt-1">
                Separadores locales
              </p>
            </div>

            {/* Formateo de fechas */}
            <div className="bg-orange-50 p-4 rounded-lg">
              <h3 className="font-semibold text-orange-800 mb-2">📅 Fechas</h3>
              <p className="text-2xl font-bold text-orange-900">
                {formatDate(sampleDate)}
              </p>
              <p className="text-sm text-orange-700 mt-1">
                Formato cultural
              </p>
            </div>
          </div>
        </div>

        {/* Namespaces específicos */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            {t('inventory.title')} - Namespace Específico
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">📦 Productos</h3>
              <p className="text-gray-700">{inventoryT('inventory.products')}</p>
              <p className="text-gray-700">{inventoryT('inventory.add_product')}</p>
              <p className="text-gray-700">{inventoryT('inventory.edit_product')}</p>
            </div>
            
            <div className="bg-gray-50 p-4 rounded-lg">
              <h3 className="font-semibold text-gray-800 mb-2">📊 Estados</h3>
              <p className="text-gray-700">{inventoryT('inventory.available')}</p>
              <p className="text-gray-700">{inventoryT('inventory.reserved')}</p>
              <p className="text-gray-700">{inventoryT('inventory.low_stock')}</p>
            </div>
          </div>
        </div>

        {/* Estados y validaciones */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold text-gray-800 mb-4">
            Estados y Validaciones
          </h2>
          <div className="space-y-4">
            <div className="bg-red-50 border border-red-200 p-4 rounded-lg">
              <h3 className="font-semibold text-red-800 mb-2">❌ Errores</h3>
              <p className="text-red-700">{t('validation.required')}</p>
              <p className="text-red-700">{t('validation.email_invalid')}</p>
            </div>
            
            <div className="bg-yellow-50 border border-yellow-200 p-4 rounded-lg">
              <h3 className="font-semibold text-yellow-800 mb-2">⚠️ Advertencias</h3>
              <p className="text-yellow-700">{t('warnings.unsaved_changes')}</p>
              <p className="text-yellow-700">{t('warnings.delete_confirmation')}</p>
            </div>
            
            <div className="bg-green-50 border border-green-200 p-4 rounded-lg">
              <h3 className="font-semibold text-green-800 mb-2">✅ Éxitos</h3>
              <p className="text-green-700">{t('success.operation_completed')}</p>
              <p className="text-green-700">{t('success.data_saved')}</p>
            </div>
          </div>
        </div>

        {/* Información técnica */}
        <div className="bg-gray-800 text-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4">
            🔧 Información Técnica del Sistema i18n
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-sm">
            <div>
              <h3 className="font-semibold mb-2">📊 Estado Actual</h3>
              <ul className="space-y-1">
                <li>• Idioma activo: <code className="bg-gray-700 px-2 py-1 rounded">{currentLanguage}</code></li>
                <li>• Dirección: <code className="bg-gray-700 px-2 py-1 rounded">{isRTL ? 'RTL' : 'LTR'}</code></li>
                <li>• Namespaces cargados: <code className="bg-gray-700 px-2 py-1 rounded">{loadedNamespaces.size}</code></li>
              </ul>
            </div>
            
            <div>
              <h3 className="font-semibold mb-2">🌍 Idiomas Disponibles</h3>
              <div className="flex flex-wrap gap-2">
                {Object.entries(LANGUAGE_INFO).map(([code, info]) => (
                  <span 
                    key={code}
                    className={`
                      px-2 py-1 rounded text-xs
                      ${code === currentLanguage 
                        ? 'bg-blue-600 text-white' 
                        : 'bg-gray-600 text-gray-300'
                      }
                    `}
                  >
                    {info.flag} {code.toUpperCase()}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center text-gray-500 text-sm">
          <p>
            Sistema i18n Completo - React i18next | 
            <span className="font-semibold"> {Object.keys(LANGUAGE_INFO).length } idiomas</span> | 
            <span className="font-semibold"> 16 namespaces</span> | 
            <span className="font-semibold"> Lazy loading</span>
          </p>
        </div>

      </div>
    </div>
  );
};

export default I18nExample;
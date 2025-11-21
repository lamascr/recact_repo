import React, { useState } from 'react';
import {
  useCulturalSystem,
  useCulturalColors,
  useCulturalSymbols,
  useRegionalWorkingHours,
  useCulturalFormatting,
  useCulturalMetrics
} from '../hooks/useCulturalSystem';
import RegionSelector from './RegionSelector';
import ColorPalette from './ColorPalette';
import WorkingHoursDisplay from './WorkingHoursDisplay';

interface CulturalSystemDashboardProps {
  compact?: boolean;
  showMetrics?: boolean;
  showAdvanced?: boolean;
  className?: string;
}

const CulturalSystemDashboard: React.FC<CulturalSystemDashboardProps> = ({
  compact = false,
  showMetrics = true,
  showAdvanced = true,
  className = ''
}) => {
  const { config, state, setRegion, loading, error } = useCulturalSystem();
  const colors = useCulturalColors();
  const symbols = useCulturalSymbols();
  const workingHours = useRegionalWorkingHours();
  const formatting = useCulturalFormatting();
  const { metrics, auditLog } = useCulturalMetrics();
  
  const [activeTab, setActiveTab] = useState<'overview' | 'colors' | 'working-hours' | 'symbols' | 'formatting' | 'metrics'>('overview');

  if (!config) {
    return (
      <div className={`cultural-dashboard-loading ${className}`}>
        <div className="animate-pulse">
          <div className="h-8 bg-gray-200 rounded w-1/3 mb-4"></div>
          <div className="space-y-3">
            <div className="h-4 bg-gray-200 rounded"></div>
            <div className="h-4 bg-gray-200 rounded w-5/6"></div>
            <div className="h-4 bg-gray-200 rounded w-4/6"></div>
          </div>
        </div>
      </div>
    );
  }

  const tabs = [
    { id: 'overview', name: 'Resumen', icon: '📊' },
    { id: 'colors', name: 'Colores', icon: '🎨' },
    { id: 'working-hours', name: 'Horarios', icon: '⏰' },
    { id: 'symbols', name: 'Símbolos', icon: '🔣' },
    { id: 'formatting', name: 'Formato', icon: '🔤' },
    ...(showMetrics ? [{ id: 'metrics', name: 'Métricas', icon: '📈' }] : [])
  ];

  if (compact) {
    return (
      <div className={`cultural-dashboard-compact ${className}`}>
        <div className="bg-white rounded-lg border border-gray-200 p-4">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-lg font-semibold text-gray-900">
              Adaptación Cultural
            </h3>
            <span className="text-sm text-gray-500">
              {config.name} ({config.id})
            </span>
          </div>
          
          <RegionSelector compact={true} />
          
          {error && (
            <div className="mt-2 text-sm text-red-600 bg-red-50 p-2 rounded">
              {error}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className={`cultural-dashboard ${className}`}>
      <div className="max-w-7xl mx-auto p-6">
        {/* Header */}
        <div className="mb-8">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold text-gray-900">
                Sistema de Adaptación Cultural
              </h1>
              <p className="text-gray-600 mt-1">
                Configuración cultural específica por región
              </p>
            </div>
            
            {loading && (
              <div className="flex items-center space-x-2 text-blue-600">
                <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
                <span className="text-sm">Cargando...</span>
              </div>
            )}
          </div>

          {/* Error display */}
          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
              <div className="flex items-center space-x-2">
                <svg className="w-5 h-5 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                </svg>
                <span className="text-red-800 font-medium">Error del sistema</span>
              </div>
              <p className="text-red-700 mt-1">{error}</p>
            </div>
          )}

          {/* Region selector */}
          <div className="bg-white rounded-lg border border-gray-200 p-6 mb-6">
            <RegionSelector onRegionChange={(region) => setRegion(region)} />
          </div>
        </div>

        {/* Tabs */}
        <div className="mb-6">
          <div className="border-b border-gray-200">
            <nav className="-mb-px flex space-x-8">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`py-2 px-1 border-b-2 font-medium text-sm ${
                    activeTab === tab.id
                      ? 'border-blue-500 text-blue-600'
                      : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
                  }`}
                >
                  <span className="mr-2">{tab.icon}</span>
                  {tab.name}
                </button>
              ))}
            </nav>
          </div>
        </div>

        {/* Tab content */}
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          {activeTab === 'overview' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Información básica */}
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-gray-900">
                    Información Regional
                  </h3>
                  
                  <div className="bg-gray-50 rounded-lg p-4 space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-600">País:</span>
                      <span className="font-medium">{config.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Código:</span>
                      <span className="font-medium">{config.id}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Zona horaria:</span>
                      <span className="font-medium">{config.timezone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Moneda:</span>
                      <span className="font-medium">{config.currency}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-600">Idioma:</span>
                      <span className="font-medium">{config.language.name}</span>
                    </div>
                  </div>

                  {/* Preferencias culturales */}
                  <div className="bg-blue-50 rounded-lg p-4">
                    <h4 className="font-semibold text-blue-900 mb-2">
                      Preferencias Culturales
                    </h4>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-blue-700">Jerarquía:</span>
                        <span className="font-medium text-blue-900">
                          {config.culturalPreferences.hierarchyLevel}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-blue-700">Individualismo:</span>
                        <span className="font-medium text-blue-900">
                          {config.culturalPreferences.individualismLevel}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-blue-700">Tolerancia a incertidumbre:</span>
                        <span className="font-medium text-blue-900">
                          {config.culturalPreferences.uncertaintyTolerance}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Formato de datos */}
                <div className="space-y-4">
                  <h3 className="text-xl font-semibold text-gray-900">
                    Formato de Datos
                  </h3>
                  
                  <div className="space-y-4">
                    {/* Ejemplos de formato */}
                    <div className="bg-gray-50 rounded-lg p-4">
                      <h4 className="font-medium text-gray-900 mb-2">
                        Ejemplos de Formato
                      </h4>
                      <div className="space-y-2 text-sm">
                        <div className="flex justify-between">
                          <span className="text-gray-600">Fecha actual:</span>
                          <span className="font-medium">
                            {formatting.formatDate(new Date())}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Número:</span>
                          <span className="font-medium">
                            {formatting.formatNumber(1234567.89)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Moneda:</span>
                          <span className="font-medium">
                            {formatting.formatCurrency(999.99)}
                          </span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-gray-600">Hora:</span>
                          <span className="font-medium">
                            {formatting.formatTime(new Date())}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Horarios */}
                    <div className="bg-green-50 rounded-lg p-4">
                      <h4 className="font-medium text-green-900 mb-2">
                        Horarios Laborales
                      </h4>
                      <div className="text-sm space-y-1">
                        <div className="text-green-700">
                          {workingHours?.getWorkingStatus()?.message || 'No disponible'}
                        </div>
                        <div className="text-green-600">
                          {workingHours?.getWorkingStatus()?.status === 'working' ? '🟢' : 
                           workingHours?.getWorkingStatus()?.status === 'break' ? '🟡' :
                           workingHours?.getWorkingStatus()?.status === 'off-work' ? '🔴' : '🎉'}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'colors' && (
            <ColorPalette showColors={[true, true, true, true, true, true]} />
          )}

          {activeTab === 'working-hours' && (
            <WorkingHoursDisplay showStatus={true} showBusinessDays={true} />
          )}

          {activeTab === 'symbols' && symbols && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-4">
                  Símbolos Culturales - {config.name}
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  {/* Números */}
                  <div className="bg-white rounded-lg border border-gray-200 p-4">
                    <h4 className="font-semibold text-gray-800 mb-3">Números</h4>
                    <div className="space-y-3">
                      <div>
                        <span className="text-sm text-green-600 font-medium">Afortunados:</span>
                        <div className="flex space-x-1 mt-1">
                          {symbols.numbers.lucky.map(num => (
                            <span key={num} className="px-2 py-1 bg-green-100 text-green-800 rounded text-sm">
                              {num}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="text-sm text-red-600 font-medium">Desafortunados:</span>
                        <div className="flex space-x-1 mt-1">
                          {symbols.numbers.unlucky.map(num => (
                            <span key={num} className="px-2 py-1 bg-red-100 text-red-800 rounded text-sm">
                              {num}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="text-sm text-gray-600 font-medium">Tabú:</span>
                        <div className="flex space-x-1 mt-1">
                          {symbols.numbers.taboo.map(num => (
                            <span key={num} className="px-2 py-1 bg-gray-100 text-gray-800 rounded text-sm">
                              {num}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Colores */}
                  <div className="bg-white rounded-lg border border-gray-200 p-4">
                    <h4 className="font-semibold text-gray-800 mb-3">Colores</h4>
                    <div className="space-y-3">
                      <div>
                        <span className="text-sm text-green-600 font-medium">Positivos:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {symbols.colors.positive.map((color, index) => (
                            <span key={index} className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                              {color}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="text-sm text-red-600 font-medium">Negativos:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {symbols.colors.negative.map((color, index) => (
                            <span key={index} className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs">
                              {color}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Iconografía */}
                  <div className="bg-white rounded-lg border border-gray-200 p-4">
                    <h4 className="font-semibold text-gray-800 mb-3">Iconografía</h4>
                    <div className="space-y-3">
                      <div>
                        <span className="text-sm text-green-600 font-medium">Positivos:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {symbols.iconography.positive.map((icon, index) => (
                            <span key={index} className="px-2 py-1 bg-green-100 text-green-800 rounded text-xs">
                              {icon}
                            </span>
                          ))}
                        </div>
                      </div>
                      <div>
                        <span className="text-sm text-red-600 font-medium">Negativos:</span>
                        <div className="flex flex-wrap gap-1 mt-1">
                          {symbols.iconography.negative.map((icon, index) => (
                            <span key={index} className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs">
                              {icon}
                            </span>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'formatting' && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-4">
                  Formato de Datos Cultural
                </h3>
                
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {/* Formato de fecha */}
                  <div className="bg-white rounded-lg border border-gray-200 p-4">
                    <h4 className="font-semibold text-gray-800 mb-3">Fecha y Hora</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Formato:</span>
                        <span className="font-mono text-sm">{config.dateFormat}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Hora:</span>
                        <span className="font-mono text-sm">{config.timeFormat}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Primer día:</span>
                        <span className="font-medium">
                          {config.firstDayOfWeek === 1 ? 'Lunes' : 'Domingo'}
                        </span>
                      </div>
                      <div className="pt-2 border-t border-gray-100">
                        <span className="text-sm text-gray-500">Ejemplo:</span>
                        <div className="font-mono text-sm text-blue-600">
                          {formatting.formatDate(new Date())}
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Formato de números */}
                  <div className="bg-white rounded-lg border border-gray-200 p-4">
                    <h4 className="font-semibold text-gray-800 mb-3">Números y Moneda</h4>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Número:</span>
                        <span className="font-mono text-sm">
                          {formatting.formatNumber(1234567.89)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Moneda:</span>
                        <span className="font-mono text-sm">
                          {formatting.formatCurrency(999.99)}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Locale:</span>
                        <span className="font-medium">{config.locale}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Moneda:</span>
                        <span className="font-medium">{config.currency}</span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'metrics' && showMetrics && (
            <div className="space-y-6">
              <div>
                <h3 className="text-xl font-semibold text-gray-900 mb-4">
                  Métricas del Sistema
                </h3>
                
                {/* Métricas principales */}
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
                  <div className="bg-blue-50 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-blue-600">{metrics.regionChanges}</div>
                    <div className="text-sm text-blue-700">Cambios de región</div>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-green-600">{metrics.customizations}</div>
                    <div className="text-sm text-green-700">Personalizaciones</div>
                  </div>
                  <div className="bg-yellow-50 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-yellow-600">{metrics.errorRate}%</div>
                    <div className="text-sm text-yellow-700">Tasa de errores</div>
                  </div>
                  <div className="bg-purple-50 rounded-lg p-4 text-center">
                    <div className="text-2xl font-bold text-purple-600">{metrics.userSatisfaction}%</div>
                    <div className="text-sm text-purple-700">Satisfacción</div>
                  </div>
                </div>

                {/* Log de auditoría reciente */}
                <div className="bg-white rounded-lg border border-gray-200">
                  <div className="px-4 py-3 border-b border-gray-200">
                    <h4 className="font-semibold text-gray-800">Actividad Reciente</h4>
                  </div>
                  <div className="divide-y divide-gray-200 max-h-64 overflow-y-auto">
                    {auditLog.slice(-10).reverse().map((entry, index) => (
                      <div key={index} className="px-4 py-3 text-sm">
                        <div className="flex items-center justify-between">
                          <span className="font-medium">{entry.action}</span>
                          <span className={`px-2 py-1 rounded text-xs ${
                            entry.success ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'
                          }`}>
                            {entry.success ? 'Éxito' : 'Error'}
                          </span>
                        </div>
                        <div className="text-gray-600 mt-1">
                          {entry.timestamp.toLocaleString()} - {entry.region} 
                          {entry.duration > 0 && ` (${entry.duration}ms)`}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CulturalSystemDashboard;
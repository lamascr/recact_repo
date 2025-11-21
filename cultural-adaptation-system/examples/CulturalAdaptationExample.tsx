import React, { useState, useEffect } from 'react';
import { useCulturalSystem, useCulturalColors, useCulturalFormatting } from '../hooks/useCulturalSystem';
import { culturalSystem } from '../services/CulturalSystemService';
import { isCulturallyAppropriateColor, getCulturalGreeting, formatPhoneNumber } from '../utils/culturalUtils';

/**
 * Ejemplo completo de uso del sistema de adaptación cultural
 */
const CulturalAdaptationExample: React.FC = () => {
  const { config, state, setRegion } = useCulturalSystem();
  const colors = useCulturalColors();
  const formatting = useCulturalFormatting();
  
  const [userName, setUserName] = useState('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [meetingDate, setMeetingDate] = useState('');
  const [colorChoice, setColorChoice] = useState('#3B82F6');
  const [businessScenario, setBusinessScenario] = useState('meeting');
  const [showCulturalAnalysis, setShowCulturalAnalysis] = useState(false);

  // Saludo dinámico basado en la hora y cultura
  const getCurrentTimeOfDay = (): 'morning' | 'afternoon' | 'evening' | 'night' => {
    const hour = new Date().getHours();
    if (hour < 12) return 'morning';
    if (hour < 18) return 'afternoon';
    if (hour < 22) return 'evening';
    return 'night';
  };

  const culturalGreeting = config ? getCulturalGreeting(getCurrentTimeOfDay(), config.id) : 'Hola';
  const formattedPhone = config ? formatPhoneNumber(phoneNumber, config.id) : phoneNumber;

  // Verificar si el color elegido es apropiado
  const isColorAppropriate = config ? isCulturallyAppropriateColor(colorChoice, config.id, 'positive') : true;

  const handleRegionChange = async (regionId: string) => {
    try {
      await setRegion(regionId);
      console.log(`Región cambiada a: ${regionId}`);
    } catch (error) {
      console.error('Error al cambiar región:', error);
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setShowCulturalAnalysis(true);
  };

  if (!config) {
    return (
      <div className="cultural-example-loading">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
        <p className="text-center mt-4 text-gray-600">Cargando sistema de adaptación cultural...</p>
      </div>
    );
  }

  return (
    <div className="cultural-example" style={{ 
      fontFamily: config.language.direction === 'rtl' ? 'Arial, sans-serif' : 'inherit',
      direction: config.language.direction 
    }}>
      <div className="max-w-4xl mx-auto p-6 bg-white rounded-lg shadow-lg">
        {/* Header con información cultural */}
        <div 
          className="mb-8 p-6 rounded-lg text-white"
          style={{ backgroundColor: colors.primary }}
        >
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">
                {culturalGreeting}, {userName || 'Usuario'}
              </h1>
              <p className="text-lg opacity-90">
                Bienvenido al Sistema de Adaptación Cultural - {config.name}
              </p>
              <p className="text-sm opacity-75 mt-1">
                Región: {config.id} | Moneda: {config.currency} | Idioma: {config.language.name}
              </p>
            </div>
            <div className="text-right">
              <div className="text-2xl mb-2">
                {config.country === 'ES' && '🇪🇸'}
                {config.country === 'US' && '🇺🇸'}
                {config.country === 'CN' && '🇨🇳'}
                {config.country === 'SA' && '🇸🇦'}
                {config.country === 'JP' && '🇯🇵'}
              </div>
              <div className="text-sm opacity-75">
                Zona horaria: {config.timezone}
              </div>
            </div>
          </div>
        </div>

        {/* Selector de región */}
        <div className="mb-8">
          <h2 className="text-xl font-semibold mb-4">Seleccionar Región</h2>
          <div className="grid grid-cols-1 md:grid-cols-5 gap-3">
            {Object.entries(culturalSystem.getInstance().getAvailableRegions()).map(([id, region]) => (
              <button
                key={id}
                onClick={() => handleRegionChange(id)}
                className={`p-3 rounded-lg border-2 transition-all ${
                  state.currentRegion === id
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <div className="text-lg mb-1">
                  {region.country === 'ES' && '🇪🇸'}
                  {region.country === 'US' && '🇺🇸'}
                  {region.country === 'CN' && '🇨🇳'}
                  {region.country === 'SA' && '🇸🇦'}
                  {region.country === 'JP' && '🇯🇵'}
                </div>
                <div className="font-medium text-sm">{region.name}</div>
              </button>
            ))}
          </div>
        </div>

        {/* Formulario con adaptación cultural */}
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Información personal */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">Información Personal</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nombre
                </label>
                <input
                  type="text"
                  value={userName}
                  onChange={(e) => setUserName(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Ingrese su nombre"
                  style={{ direction: config.language.direction }}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Teléfono
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="Número de teléfono"
                />
                {formattedPhone && formattedPhone !== phoneNumber && (
                  <p className="text-sm text-green-600 mt-1">
                    Formateado: {formattedPhone}
                  </p>
                )}
              </div>
            </div>

            {/* Configuración de negocio */}
            <div className="space-y-4">
              <h3 className="text-lg font-semibold text-gray-800">Configuración de Negocio</h3>
              
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fecha de Reunión
                </label>
                <input
                  type="date"
                  value={meetingDate}
                  onChange={(e) => setMeetingDate(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                />
                <p className="text-sm text-gray-500 mt-1">
                  Formato: {config.dateFormat}
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tipo de Escenario
                </label>
                <select
                  value={businessScenario}
                  onChange={(e) => setBusinessScenario(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                >
                  <option value="meeting">Reunión de Negocios</option>
                  <option value="presentation">Presentación</option>
                  <option value="negotiation">Negociación</option>
                  <option value="celebration">Celebración</option>
                </select>
              </div>
            </div>
          </div>

          {/* Selección de color con validación cultural */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Color para Presentación
            </label>
            <div className="flex items-center space-x-4">
              <input
                type="color"
                value={colorChoice}
                onChange={(e) => setColorChoice(e.target.value)}
                className="w-16 h-10 border border-gray-300 rounded cursor-pointer"
              />
              <div className="flex-1">
                <input
                  type="text"
                  value={colorChoice}
                  onChange={(e) => setColorChoice(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
                  placeholder="#3B82F6"
                />
              </div>
            </div>
            {!isColorAppropriate && (
              <div className="mt-2 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
                <div className="flex items-center space-x-2">
                  <svg className="w-5 h-5 text-yellow-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-2.5L13.732 4c-.77-.833-1.964-.833-2.732 0L3.732 16.5c-.77.833.192 2.5 1.732 2.5z" />
                  </svg>
                  <span className="text-yellow-800 text-sm">
                    Este color puede no ser culturalmente apropiado para {config.name}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Ejemplos de formateo */}
          <div className="bg-gray-50 p-4 rounded-lg">
            <h4 className="font-semibold text-gray-800 mb-3">Ejemplos de Formateo Cultural</h4>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
              <div>
                <span className="text-gray-600">Fecha actual:</span>
                <div className="font-mono text-blue-600">{formatting.formatDate(new Date())}</div>
              </div>
              <div>
                <span className="text-gray-600">Hora actual:</span>
                <div className="font-mono text-blue-600">{formatting.formatTime(new Date())}</div>
              </div>
              <div>
                <span className="text-gray-600">Número grande:</span>
                <div className="font-mono text-blue-600">{formatting.formatNumber(1234567.89)}</div>
              </div>
            </div>
          </div>

          {/* Horarios laborales */}
          <div className="bg-blue-50 p-4 rounded-lg">
            <h4 className="font-semibold text-blue-800 mb-3">Horarios Laborales Actuales</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-blue-700">Horario estándar:</span>
                <div className="font-mono text-blue-900">
                  {config.workingHours.standard.start} - {config.workingHours.standard.end}
                </div>
              </div>
              <div>
                <span className="text-blue-700">Descanso:</span>
                <div className="font-mono text-blue-900">
                  {config.workingHours.breakTime.start} - {config.workingHours.breakTime.end}
                </div>
              </div>
            </div>
          </div>

          {/* Botón de envío */}
          <div className="flex justify-center">
            <button
              type="submit"
              disabled={state.isLoading}
              className="px-8 py-3 text-white font-semibold rounded-lg transition-all duration-200 transform hover:scale-105 disabled:opacity-50 disabled:cursor-not-allowed"
              style={{ 
                backgroundColor: isColorAppropriate ? colors.primary : colors.secondary,
                opacity: state.isLoading ? 0.7 : 1
              }}
            >
              {state.isLoading ? (
                <div className="flex items-center space-x-2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                  <span>Procesando...</span>
                </div>
              ) : (
                'Analizar Adaptación Cultural'
              )}
            </button>
          </div>
        </form>

        {/* Análisis cultural */}
        {showCulturalAnalysis && (
          <div className="mt-8 p-6 bg-green-50 border border-green-200 rounded-lg">
            <h3 className="text-lg font-semibold text-green-800 mb-4">
              Análisis de Adaptación Cultural
            </h3>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <h4 className="font-semibold text-green-700 mb-2">Recomendaciones</h4>
                <ul className="text-sm text-green-700 space-y-1">
                  <li>• Saludo apropiado: {culturalGreeting}</li>
                  <li>• Color {isColorAppropriate ? 'apropiado' : 'revisar'} para la cultura</li>
                  <li>• Formato de teléfono: {config.locale}</li>
                  <li>• Horario de reunión: {config.workingHours.standard.start}-{config.workingHours.standard.end}</li>
                </ul>
              </div>
              
              <div>
                <h4 className="font-semibold text-green-700 mb-2">Configuración Cultural</h4>
                <ul className="text-sm text-green-700 space-y-1">
                  <li>• Estilo de negocio: {config.businessConfig.businessStyle}</li>
                  <li>• Comunicación: {config.businessConfig.communicationStyle}</li>
                  <li>• Jerarquía: {config.culturalPreferences.hierarchyLevel}</li>
                  <li>• Individualismo: {config.culturalPreferences.individualismLevel}</li>
                </ul>
              </div>
            </div>

            <div className="mt-4 p-4 bg-white rounded border border-green-200">
              <h5 className="font-semibold text-green-800 mb-2">Números Culturales</h5>
              <div className="text-sm text-green-700">
                <span className="mr-4">
                  <strong>Afortunados:</strong> {config.symbols.numbers.lucky.join(', ')}
                </span>
                <span className="mr-4">
                  <strong>Desafortunados:</strong> {config.symbols.numbers.unlucky.join(', ')}
                </span>
                <span>
                  <strong>Tabú:</strong> {config.symbols.numbers.taboo.join(', ')}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CulturalAdaptationExample;
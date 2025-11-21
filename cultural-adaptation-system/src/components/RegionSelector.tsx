import React, { useState, useEffect } from 'react';
import { useCulturalSystem, useRegionDetection } from '../hooks/useCulturalSystem';
import { RegionalConfig } from '../types';

interface RegionSelectorProps {
  onRegionChange?: (region: string) => void;
  showAutoDetect?: boolean;
  compact?: boolean;
  className?: string;
}

const RegionSelector: React.FC<RegionSelectorProps> = ({
  onRegionChange,
  showAutoDetect = true,
  compact = false,
  className = ''
}) => {
  const { state, setRegion, loading } = useCulturalSystem();
  const { detectedRegion, isAutoDetected, detectAndSet } = useRegionDetection();
  const [availableRegions, setAvailableRegions] = useState<Array<{ id: string; name: string; country: string }>>([]);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    // Obtener regiones disponibles
    const system = require('../services/CulturalSystemService').culturalSystem.getInstance();
    setAvailableRegions(system.getAvailableRegions());
  }, []);

  const handleRegionChange = async (regionId: string) => {
    try {
      await setRegion(regionId);
      onRegionChange?.(regionId);
      setIsOpen(false);
    } catch (error) {
      console.error('Error al cambiar región:', error);
    }
  };

  const handleAutoDetect = async () => {
    const detected = await detectAndSet();
    if (detected !== state.currentRegion) {
      onRegionChange?.(detected);
    }
  };

  const currentConfig = availableRegions.find(region => region.id === state.currentRegion);

  if (compact) {
    return (
      <div className={`region-selector-compact ${className}`}>
        <select
          value={state.currentRegion}
          onChange={(e) => handleRegionChange(e.target.value)}
          disabled={loading}
          className="text-sm border rounded px-2 py-1"
        >
          {availableRegions.map(region => (
            <option key={region.id} value={region.id}>
              {region.name}
            </option>
          ))}
        </select>
        
        {showAutoDetect && isAutoDetected && (
          <div className="text-xs text-gray-500 mt-1">
            Detectado: {detectedRegion}
          </div>
        )}
      </div>
    );
  }

  return (
    <div className={`region-selector ${className}`}>
      <div className="relative">
        {/* Botón principal */}
        <button
          onClick={() => setIsOpen(!isOpen)}
          disabled={loading}
          className="flex items-center justify-between w-full px-4 py-2 text-left bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500 disabled:opacity-50"
        >
          <div className="flex items-center space-x-3">
            <span className="text-2xl">
              {currentConfig?.country === 'ES' && '🇪🇸'}
              {currentConfig?.country === 'US' && '🇺🇸'}
              {currentConfig?.country === 'CN' && '🇨🇳'}
              {currentConfig?.country === 'SA' && '🇸🇦'}
              {currentConfig?.country === 'JP' && '🇯🇵'}
            </span>
            <div>
              <div className="font-medium text-gray-900">
                {currentConfig?.name || 'Seleccionar región'}
              </div>
              <div className="text-sm text-gray-500">
                {state.currentRegion}
                {isAutoDetected && detectedRegion && detectedRegion !== state.currentRegion && (
                  <span className="text-blue-600 ml-2">(Detectado: {detectedRegion})</span>
                )}
              </div>
            </div>
          </div>
          <div className="flex items-center space-x-2">
            {loading && (
              <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-blue-500"></div>
            )}
            <svg
              className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`}
              fill="none"
              stroke="currentColor"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </button>

        {/* Detección automática */}
        {showAutoDetect && isAutoDetected && (
          <div className="mt-2 text-sm text-gray-600">
            <div className="flex items-center space-x-2">
              <svg className="w-4 h-4 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              <span>Región detectada automáticamente</span>
            </div>
          </div>
        )}

        {/* Dropdown */}
        {isOpen && (
          <div className="absolute z-10 w-full mt-1 bg-white border border-gray-300 rounded-lg shadow-lg max-h-64 overflow-y-auto">
            {availableRegions.map(region => (
              <button
                key={region.id}
                onClick={() => handleRegionChange(region.id)}
                className={`w-full px-4 py-3 text-left hover:bg-gray-50 flex items-center space-x-3 ${
                  region.id === state.currentRegion ? 'bg-blue-50 border-l-4 border-blue-500' : ''
                }`}
              >
                <span className="text-2xl">
                  {region.country === 'ES' && '🇪🇸'}
                  {region.country === 'US' && '🇺🇸'}
                  {region.country === 'CN' && '🇨🇳'}
                  {region.country === 'SA' && '🇸🇦'}
                  {region.country === 'JP' && '🇯🇵'}
                </span>
                <div className="flex-1">
                  <div className="font-medium text-gray-900">{region.name}</div>
                  <div className="text-sm text-gray-500">{region.id}</div>
                </div>
                {region.id === state.currentRegion && (
                  <svg className="w-5 h-5 text-blue-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                )}
              </button>
            ))}
          </div>
        )}

        {/* Overlay para cerrar dropdown */}
        {isOpen && (
          <div
            className="fixed inset-0 z-0"
            onClick={() => setIsOpen(false)}
          />
        )}
      </div>

      {/* Botón de detección automática */}
      {showAutoDetect && (
        <div className="mt-3">
          <button
            onClick={handleAutoDetect}
            disabled={loading}
            className="flex items-center space-x-2 px-3 py-2 text-sm text-blue-600 hover:text-blue-800 hover:bg-blue-50 rounded-lg transition-colors disabled:opacity-50"
          >
            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
            </svg>
            <span>Detectar región automáticamente</span>
          </button>
        </div>
      )}
    </div>
  );
};

export default RegionSelector;
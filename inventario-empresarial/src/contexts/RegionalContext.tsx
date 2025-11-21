/**
 * Contexto de localización regional
 */
import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { RegionCode, RegionContext, RegionalConfig, RegionalFallback } from '../types/regional';
import {
  getRegionalConfig,
  formatCurrency,
  formatDate,
  formatNumber,
  formatAddress,
  formatPhone,
  convertTemperature,
  convertDistance,
  detectRegionByBrowser,
  detectRegionByTimezone
} from './regional-utils';

interface RegionalProviderProps {
  children: React.ReactNode;
  initialRegion?: RegionCode;
  fallback?: RegionalFallback;
  enableAutoDetection?: boolean;
}

const RegionalContext = createContext<RegionContext | null>(null);

export function RegionalProvider({
  children,
  initialRegion,
  fallback,
  enableAutoDetection = true
}: RegionalProviderProps) {
  const [currentRegion, setCurrentRegion] = useState<RegionCode>(() => {
    // Prioridad: initialRegion > localStorage > auto-detección
    const savedRegion = localStorage.getItem('regional-preference') as RegionCode;
    
    if (initialRegion) {
      return initialRegion;
    }
    
    if (savedRegion) {
      return savedRegion;
    }
    
    if (enableAutoDetection) {
      // Intentar detectar por navegador primero
      const browserRegion = detectRegionByBrowser();
      if (browserRegion) {
        return browserRegion;
      }
      
      // Fallback a zona horaria
      return detectRegionByTimezone();
    }
    
    return 'es-ES'; // Default
  });

  // Lista de regiones disponibles
  const availableRegions: RegionalConfig[] = useMemo(() => {
    const configs = [
      'es-ES', 'es-MX', 'es-AR', 'es-CO', 'es-CL', 'es-PE', 'es-VE',
      'en-US', 'en-GB', 'en-CA', 'en-AU', 'en-IN',
      'fr-FR', 'fr-CA', 'de-DE',
      'ja-JP'
    ];
    
    return configs.map(code => getRegionalConfig(code, fallback));
  }, [fallback]);

  // Guardar preferencia en localStorage cuando cambie la región
  useEffect(() => {
    localStorage.setItem('regional-preference', currentRegion);
  }, [currentRegion]);

  // Función para cambiar región
  const setRegion = (region: RegionCode) => {
    setCurrentRegion(region);
  };

  // Obtener configuración actual
  const currentConfig = useMemo(() => 
    getRegionalConfig(currentRegion, fallback), 
    [currentRegion, fallback]
  );

  // Funciones de formateo memoizadas
  const formatCurrencyMemo = useMemo(() => 
    (amount: number, options?: any) => 
      formatCurrency(amount, currentRegion, options),
    [currentRegion]
  );

  const formatDateMemo = useMemo(() => 
    (date: Date | string | number, format?: 'short' | 'long' | 'custom', customFormat?: string) => 
      formatDate(date, currentRegion, format, customFormat),
    [currentRegion]
  );

  const formatNumberMemo = useMemo(() => 
    (number: number, options?: any) => 
      formatNumber(number, currentRegion, options),
    [currentRegion]
  );

  const formatAddressMemo = useMemo(() => 
    (address: any) => 
      formatAddress(address, currentRegion),
    [currentRegion]
  );

  const formatPhoneMemo = useMemo(() => 
    (phone: string, type?: 'local' | 'international') => 
      formatPhone(phone, currentRegion, type),
    [currentRegion]
  );

  const convertTemperatureMemo = useMemo(() => 
    (value: number, from: 'celsius' | 'fahrenheit' | 'kelvin', to: 'celsius' | 'fahrenheit' | 'kelvin') => 
      convertTemperature(value, from, to),
    []
  );

  const convertDistanceMemo = useMemo(() => 
    (value: number, from: 'metric' | 'imperial', to: 'metric' | 'imperial') => 
      convertDistance(value, from, to),
    []
  );

  // Detección automática de región
  const detectRegion = useMemo(() => () => {
    if (enableAutoDetection) {
      const browserRegion = detectRegionByBrowser();
      if (browserRegion) {
        return browserRegion;
      }
      return detectRegionByTimezone();
    }
    return currentRegion;
  }, [enableAutoDetection, currentRegion]);

  const contextValue: RegionContext = {
    currentRegion,
    availableRegions,
    setRegion,
    formatCurrency: formatCurrencyMemo,
    formatDate: formatDateMemo,
    formatNumber: formatNumberMemo,
    formatAddress: formatAddressMemo,
    formatPhone: formatPhoneMemo,
    convertTemperature: convertTemperatureMemo,
    convertDistance: convertDistanceMemo,
    detectRegion
  };

  return (
    <RegionalContext.Provider value={contextValue}>
      {children}
    </RegionalContext.Provider>
  );
}

export function useRegional(): RegionContext {
  const context = useContext(RegionalContext);
  if (!context) {
    throw new Error('useRegional debe ser usado dentro de un RegionalProvider');
  }
  return context;
}
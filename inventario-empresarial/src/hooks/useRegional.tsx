/**
 * Hooks personalizados para localización regional
 */
import { useMemo } from 'react';
import { useRegional } from '../contexts/RegionalContext';
import { AddressData } from '../types/regional';

// Hook para obtener funciones de formateo específicas
export function useFormatters() {
  const { 
    formatCurrency, 
    formatDate, 
    formatNumber, 
    formatAddress, 
    formatPhone 
  } = useRegional();
  
  return useMemo(() => ({
    formatCurrency,
    formatDate,
    formatNumber,
    formatAddress,
    formatPhone
  }), [formatCurrency, formatDate, formatNumber, formatAddress, formatPhone]);
}

// Hook para obtener información de la región actual
export function useCurrentRegion() {
  const { currentRegion, availableRegions } = useRegional();
  
  const currentConfig = useMemo(() => 
    availableRegions.find(region => region.code === currentRegion),
    [availableRegions, currentRegion]
  );
  
  return {
    code: currentRegion,
    config: currentConfig,
    availableRegions
  };
}

// Hook para formatear valores monetarios con opciones avanzadas
export function useCurrencyFormatter() {
  const { formatCurrency } = useRegional();
  
  return useMemo(() => ({
    format: (amount: number, options?: {
      showSymbol?: boolean;
      code?: string;
      position?: 'prefix' | 'suffix';
      space?: boolean;
    }) => {
      return formatCurrency(amount, options);
    },
    
    // Formateo rápido para diferentes casos de uso
    price: (amount: number) => formatCurrency(amount, { showSymbol: true }),
    amount: (amount: number) => formatCurrency(amount, { showSymbol: false }),
    code: (amount: number, currencyCode: string) => formatCurrency(amount, { 
      showSymbol: true,
      code: currencyCode 
    })
  }), [formatCurrency]);
}

// Hook para formatear fechas con opciones avanzadas
export function useDateFormatter() {
  const { formatDate, formatDate: formatDateRange } = useRegional();
  
  return useMemo(() => ({
    short: (date: Date | string | number) => formatDate(date, 'short'),
    long: (date: Date | string | number) => formatDate(date, 'long'),
    relative: (date: Date | string | number) => formatDate(date, 'relative'),
    custom: (date: Date | string | number, pattern: string) => formatDate(date, 'custom', pattern),
    range: (start: Date | string | number, end: Date | string | number, type: 'short' | 'long' = 'short') => {
      const startFormatted = formatDate(start, type);
      const endFormatted = formatDate(end, type);
      return `${startFormatted} - ${endFormatted}`;
    },
    iso: (date: Date | string | number) => {
      const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
      return dateObj.toISOString();
    },
    time: (date: Date | string | number) => {
      const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
      return dateObj.toLocaleTimeString();
    }
  }), [formatDate, formatDateRange]);
}

// Hook para formatear números con opciones avanzadas
export function useNumberFormatter() {
  const { formatNumber } = useRegional();
  
  return useMemo(() => ({
    decimal: (value: number, decimals = 2) => formatNumber(value, { decimalPlaces: decimals }),
    integer: (value: number) => formatNumber(value, { decimalPlaces: 0 }),
    percentage: (value: number, decimals = 1) => {
      const formatted = formatNumber(value * 100, { decimalPlaces: decimals });
      return `${formatted}%`;
    },
    scientific: (value: number) => {
      return new Intl.NumberFormat('en-US', { 
        notation: 'scientific',
        maximumFractionDigits: 2 
      }).format(value);
    },
    withSign: (value: number, decimals = 2) => formatNumber(value, { 
      decimalPlaces: decimals,
      showSign: true 
    }),
    compact: (value: number) => {
      return new Intl.NumberFormat('en-US', { 
        notation: 'compact',
        compactDisplay: 'short'
      }).format(value);
    }
  }), [formatNumber]);
}

// Hook para formatear unidades de medida
export function useUnitFormatter() {
  const { convertTemperature, convertDistance } = useRegional();
  
  return useMemo(() => ({
    temperature: {
      celsius: (value: number, from: 'celsius' | 'fahrenheit' | 'kelvin' = 'celsius') => 
        convertTemperature(value, from, 'celsius'),
      fahrenheit: (value: number, from: 'celsius' | 'fahrenheit' | 'kelvin' = 'celsius') => 
        convertTemperature(value, from, 'fahrenheit'),
      kelvin: (value: number, from: 'celsius' | 'fahrenheit' | 'kelvin' = 'celsius') => 
        convertTemperature(value, from, 'kelvin')
    },
    
    distance: {
      metric: (value: number, from: 'metric' | 'imperial' = 'metric') => 
        convertDistance(value, from, 'metric'),
      imperial: (value: number, from: 'metric' | 'imperial' = 'metric') => 
        convertDistance(value, from, 'imperial'),
      toMeters: (value: number, from: 'metric' | 'imperial') => 
        convertDistance(value, from, 'metric'),
      toFeet: (value: number, from: 'metric' | 'imperial') => 
        convertDistance(value, from, 'imperial')
    },
    
    weight: {
      kg: (value: number, from: 'metric' | 'imperial' = 'metric') => {
        if (from === 'imperial') return value / 2.20462; // lb to kg
        return value;
      },
      lb: (value: number, from: 'metric' | 'imperial' = 'metric') => {
        if (from === 'metric') return value * 2.20462; // kg to lb
        return value;
      }
    },
    
    volume: {
      liters: (value: number, from: 'metric' | 'imperial' = 'metric') => {
        if (from === 'imperial') return value * 3.78541; // gal to L
        return value;
      },
      gallons: (value: number, from: 'metric' | 'imperial' = 'metric') => {
        if (from === 'metric') return value * 0.264172; // L to gal
        return value;
      }
    }
  }), [convertTemperature, convertDistance]);
}

// Hook para formatear direcciones y teléfonos
export function useFormatUtilities() {
  const { formatAddress, formatPhone } = useRegional();
  
  return useMemo(() => ({
    address: {
      full: (address: AddressData) => formatAddress(address),
      withoutCountry: (address: AddressData) => formatAddress({ ...address, country: '' }),
      cityState: (address: AddressData) => {
        const parts = [address.city];
        if (address.state) parts.push(address.state);
        return parts.join(', ');
      },
      street: (address: AddressData) => address.street
    },
    
    phone: {
      local: (phone: string) => formatPhone(phone, 'local'),
      international: (phone: string) => formatPhone(phone, 'international'),
      clickable: (phone: string) => `tel:${phone.replace(/\D/g, '')}`
    }
  }), [formatAddress, formatPhone]);
}

// Hook para validar y detectar región
export function useRegionDetection() {
  const { currentRegion, setRegion, detectRegion } = useRegional();
  
  return useMemo(() => ({
    current: currentRegion,
    set: setRegion,
    detect: detectRegion,
    
    // Funciones de validación
    isSupported: (region: string): boolean => {
      const supportedRegions = [
        'es-ES', 'es-MX', 'es-AR', 'es-CO', 'es-CL', 'es-PE', 'es-VE',
        'en-US', 'en-GB', 'en-CA', 'en-AU', 'en-IN',
        'fr-FR', 'fr-CA', 'de-DE',
        'ja-JP'
      ];
      return supportedRegions.includes(region);
    },
    
    getLanguage: (region: string = currentRegion): string => {
      return region.split('-')[0];
    },
    
    isRightToLeft: (region: string = currentRegion): boolean => {
      const rtlRegions = ['ar-SA', 'he-IL', 'fa-IR', 'ur-PK'];
      return rtlRegions.includes(region);
    },
    
    getTimeZone: (region: string = currentRegion): string => {
      // Mapeo básico de regiones a zonas horarias
      const timezoneMap: Record<string, string> = {
        'es-ES': 'Europe/Madrid',
        'es-MX': 'America/Mexico_City',
        'en-US': 'America/New_York',
        'en-GB': 'Europe/London',
        'ja-JP': 'Asia/Tokyo'
      };
      return timezoneMap[region] || 'UTC';
    }
  }), [currentRegion, setRegion, detectRegion]);
}

// Hook para prefijar clases CSS según la región (para RTL)
export function useRegionClasses() {
  const { isRightToLeft } = useRegionDetection();
  
  return useMemo(() => ({
    direction: isRightToLeft() ? 'rtl' : 'ltr',
    textAlign: isRightToLeft() ? 'text-right' : 'text-left',
    marginStart: isRightToLeft() ? 'mr-2' : 'ml-2',
    marginEnd: isRightToLeft() ? 'ml-2' : 'mr-2',
    paddingStart: isRightToLeft() ? 'pr-2' : 'pl-2',
    paddingEnd: isRightToLeft() ? 'pl-2' : 'pr-2',
    
    // Función para invertir direcciones si es necesario
    flip: (classes: string, condition: boolean = true) => {
      if (!condition || !isRightToLeft()) return classes;
      return classes
        .replace(/left/g, 'tmp-left')
        .replace(/right/g, 'left')
        .replace(/tmp-left/g, 'right');
    }
  }), [isRightToLeft]);
}
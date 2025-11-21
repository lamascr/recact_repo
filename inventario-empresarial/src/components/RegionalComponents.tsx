/**
 * Componentes para formateo regional
 */
import React from 'react';
import { useRegional } from '../contexts/RegionalContext';
import { AddressData } from '../types/regional';

// Componente para formatear moneda
export interface CurrencyDisplayProps {
  amount: number;
  showSymbol?: boolean;
  className?: string;
  options?: any;
}

export function CurrencyDisplay({ 
  amount, 
  showSymbol = true, 
  className = '',
  options 
}: CurrencyDisplayProps) {
  const { formatCurrency } = useRegional();
  
  const formatted = formatCurrency(amount, { showSymbol, ...options });
  
  return (
    <span className={className}>
      {formatted}
    </span>
  );
}

// Componente para formatear fechas
export interface DateDisplayProps {
  date: Date | string | number;
  format?: 'short' | 'long' | 'relative' | 'custom';
  customFormat?: string;
  className?: string;
}

export function DateDisplay({ 
  date, 
  format = 'short', 
  customFormat,
  className = '' 
}: DateDisplayProps) {
  const { formatDate } = useRegional();
  
  const formatted = formatDate(date, format, customFormat);
  
  return (
    <time className={className} dateTime={typeof date === 'string' || typeof date === 'number' ? date : undefined}>
      {formatted}
    </time>
  );
}

// Componente para formatear números
export interface NumberDisplayProps {
  value: number;
  decimals?: number;
  showSign?: boolean;
  className?: string;
  options?: any;
}

export function NumberDisplay({ 
  value, 
  decimals, 
  showSign = false,
  className = '',
  options 
}: NumberDisplayProps) {
  const { formatNumber } = useRegional();
  
  const formatted = formatNumber(value, { 
    decimalPlaces: decimals,
    showSign,
    ...options 
  });
  
  return (
    <span className={className}>
      {formatted}
    </span>
  );
}

// Componente para mostrar rangos de fechas
export interface DateRangeDisplayProps {
  startDate: Date | string | number;
  endDate: Date | string | number;
  format?: 'short' | 'long';
  className?: string;
}

export function DateRangeDisplay({ 
  startDate, 
  endDate, 
  format = 'short',
  className = '' 
}: DateRangeDisplayProps) {
  const { formatDate } = useRegional();
  
  const startFormatted = formatDate(startDate, format);
  const endFormatted = formatDate(endDate, format);
  
  return (
    <span className={className}>
      {startFormatted} - {endFormatted}
    </span>
  );
}

// Componente para mostrar direcciones
export interface AddressDisplayProps {
  address: AddressData;
  className?: string;
  showCountry?: boolean;
}

export function AddressDisplay({ 
  address, 
  className = '',
  showCountry = true 
}: AddressDisplayProps) {
  const { formatAddress } = useRegional();
  
  // Si showCountry es false, ocultar el país del objeto
  const addressToFormat = showCountry 
    ? address 
    : { ...address, country: '' };
  
  const formatted = formatAddress(addressToFormat);
  
  return (
    <address className={className}>
      {formatted}
    </address>
  );
}

// Componente para mostrar teléfonos
export interface PhoneDisplayProps {
  phone: string;
  type?: 'local' | 'international';
  className?: string;
  showIcon?: boolean;
}

export function PhoneDisplay({ 
  phone, 
  type = 'local',
  className = '',
  showIcon = true 
}: PhoneDisplayProps) {
  const { formatPhone } = useRegional();
  
  const formatted = formatPhone(phone, type);
  
  return (
    <span className={className}>
      {showIcon && (
        <svg 
          className="inline w-4 h-4 mr-1" 
          fill="none" 
          stroke="currentColor" 
          viewBox="0 0 24 24"
        >
          <path 
            strokeLinecap="round" 
            strokeLinejoin="round" 
            strokeWidth={2} 
            d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" 
          />
        </svg>
      )}
      <a 
        href={`tel:${phone}`}
        className="hover:underline"
        title={`Llamar a ${formatted}`}
      >
        {formatted}
      </a>
    </span>
  );
}

// Componente para unidades de medida
export interface UnitDisplayProps {
  value: number;
  unitType: 'temperature' | 'distance' | 'weight' | 'volume' | 'pressure' | 'speed';
  fromSystem: 'metric' | 'imperial';
  toSystem?: 'metric' | 'imperial';
  className?: string;
  decimals?: number;
  showUnits?: boolean;
}

export function UnitDisplay({ 
  value, 
  unitType, 
  fromSystem,
  toSystem,
  className = '',
  decimals,
  showUnits = true 
}: UnitDisplayProps) {
  const { formatNumber, convertTemperature, convertDistance } = useRegional();
  
  const targetSystem = toSystem || fromSystem;
  let convertedValue: number;
  let unitSymbol = '';
  
  // Convertir valor
  switch (unitType) {
    case 'temperature':
      convertedValue = convertTemperature(value, fromSystem === 'metric' ? 'celsius' : 'fahrenheit', targetSystem === 'metric' ? 'celsius' : 'fahrenheit');
      unitSymbol = targetSystem === 'metric' ? '°C' : '°F';
      break;
    case 'distance':
      convertedValue = convertDistance(value, fromSystem, targetSystem);
      unitSymbol = targetSystem === 'metric' ? 'm' : 'ft';
      break;
    case 'weight':
      // Conversión básica kg <-> lb
      convertedValue = targetSystem === 'imperial' ? value * 2.20462 : value / 2.20462;
      unitSymbol = targetSystem === 'metric' ? 'kg' : 'lb';
      break;
    case 'volume':
      // Conversión básica L <-> gal
      convertedValue = targetSystem === 'imperial' ? value * 0.264172 : value * 3.78541;
      unitSymbol = targetSystem === 'metric' ? 'L' : 'gal';
      break;
    case 'pressure':
      // Conversión básica bar <-> PSI
      convertedValue = targetSystem === 'imperial' ? value * 14.5038 : value / 14.5038;
      unitSymbol = targetSystem === 'metric' ? 'bar' : 'PSI';
      break;
    case 'speed':
      // Conversión básica km/h <-> mph
      convertedValue = targetSystem === 'imperial' ? value * 0.621371 : value / 0.621371;
      unitSymbol = targetSystem === 'metric' ? 'km/h' : 'mph';
      break;
    default:
      convertedValue = value;
  }
  
  const formattedValue = formatNumber(convertedValue, { 
    decimalPlaces: decimals ?? 2 
  });
  
  if (!showUnits) {
    return <span className={className}>{formattedValue}</span>;
  }
  
  return (
    <span className={className}>
      {formattedValue} {unitSymbol}
    </span>
  );
}

// Componente para cambiar región
export interface RegionSelectorProps {
  onRegionChange?: (region: string) => void;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export function RegionSelector({ 
  onRegionChange,
  className = '',
  size = 'md'
}: RegionSelectorProps) {
  const { currentRegion, availableRegions, setRegion } = useRegional();
  
  const handleChange = (event: React.ChangeEvent<HTMLSelectElement>) => {
    const newRegion = event.target.value;
    setRegion(newRegion as any);
    onRegionChange?.(newRegion);
  };
  
  const sizeClasses = {
    sm: 'px-2 py-1 text-sm',
    md: 'px-3 py-2',
    lg: 'px-4 py-3 text-lg'
  };
  
  return (
    <select
      value={currentRegion}
      onChange={handleChange}
      className={`
        ${sizeClasses[size]}
        border border-gray-300 rounded-md
        focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-blue-500
        ${className}
      `}
    >
      {availableRegions.map((region) => (
        <option key={region.code} value={region.code}>
          {region.country} ({region.language})
        </option>
      ))}
    </select>
  );
}

// Componente para mostrar información regional completa
export interface RegionalInfoProps {
  className?: string;
  showFlags?: boolean;
}

export function RegionalInfo({ 
  className = '',
  showFlags = true 
}: RegionalInfoProps) {
  const { currentRegion, availableRegions } = useRegional();
  const currentConfig = availableRegions.find(r => r.code === currentRegion);
  
  if (!currentConfig) return null;
  
  const flagEmojis: Record<string, string> = {
    'es-ES': '🇪🇸',
    'es-MX': '🇲🇽',
    'es-AR': '🇦🇷',
    'es-CO': '🇨🇴',
    'es-CL': '🇨🇱',
    'es-PE': '🇵🇪',
    'es-VE': '🇻🇪',
    'en-US': '🇺🇸',
    'en-GB': '🇬🇧',
    'en-CA': '🇨🇦',
    'en-AU': '🇦🇺',
    'en-IN': '🇮🇳',
    'fr-FR': '🇫🇷',
    'fr-CA': '🇨🇦',
    'de-DE': '🇩🇪',
    'ja-JP': '🇯🇵'
  };
  
  return (
    <div className={`p-4 bg-gray-50 rounded-lg ${className}`}>
      <div className="flex items-center gap-2 mb-2">
        {showFlags && (
          <span className="text-xl">{flagEmojis[currentRegion] || '🌍'}</span>
        )}
        <h3 className="font-semibold">Configuración Regional</h3>
      </div>
      
      <div className="space-y-1 text-sm">
        <div><strong>Región:</strong> {currentConfig.name}</div>
        <div><strong>Idioma:</strong> {currentConfig.language}</div>
        <div><strong>Moneda:</strong> {currentConfig.currency.name} ({currentConfig.currency.symbol})</div>
        <div><strong>Fecha:</strong> {currentConfig.dateTime.dateFormat}</div>
        <div><strong>Números:</strong> Decimal: "{currentConfig.number.decimalSeparator}", Miles: "{currentConfig.number.thousandsSeparator}"</div>
      </div>
    </div>
  );
}
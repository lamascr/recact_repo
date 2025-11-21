/**
 * Utilidades para formateo regional
 */
import { format, parseISO, formatDistanceToNow } from 'date-fns';
import { es, enUS, fr, de, ja } from 'date-fns/locale';
import {
  RegionalConfig,
  RegionCode,
  RegionalFallback,
  CurrencyConfig,
  NumberConfig,
  AddressData,
  FormatterOptions
} from '../types/regional';
import { REGIONAL_CONFIGS, DEFAULT_REGION } from './regional-configs';

// Mapeo de locales para date-fns
const DATE_FNS_LOCALES: Record<string, any> = {
  'es-ES': es,
  'es-MX': es,
  'es-AR': es,
  'es-CO': es,
  'es-CL': es,
  'es-PE': es,
  'es-VE': es,
  'en-US': enUS,
  'en-GB': enUS,
  'en-CA': enUS,
  'en-AU': enUS,
  'en-IN': enUS,
  'fr-FR': fr,
  'fr-CA': fr,
  'de-DE': de,
  'ja-JP': ja
};

/**
 * Obtiene la configuración regional, con fallback si es necesario
 */
export function getRegionalConfig(regionCode: RegionCode, fallback?: RegionalFallback): RegionalConfig {
  const config = REGIONAL_CONFIGS[regionCode];
  
  if (config) {
    return config;
  }

  // Sistema de fallback
  if (fallback) {
    for (const fallbackRegion of fallback.priority) {
      const fallbackConfig = REGIONAL_CONFIGS[fallbackRegion];
      if (fallbackConfig) {
        return fallbackConfig;
      }
    }
  }

  // Fallback por coincidencia parcial de idioma
  if (fallback?.partialMatch) {
    const language = regionCode.split('-')[0];
    for (const [key, config] of Object.entries(REGIONAL_CONFIGS)) {
      if (key.startsWith(language)) {
        return config;
      }
    }
  }

  // Fallback final
  return REGIONAL_CONFIGS[DEFAULT_REGION];
}

/**
 * Formatea un monto de moneda
 */
export function formatCurrency(
  amount: number,
  regionCode: RegionCode,
  options?: Partial<CurrencyConfig> & { showSymbol?: boolean }
): string {
  const config = getRegionalConfig(regionCode);
  const currencyConfig = { ...config.currency, ...options };
  
  const absoluteAmount = Math.abs(amount);
  const isNegative = amount < 0;
  
  // Formatear número
  const formattedNumber = formatNumber(absoluteAmount, regionCode, {
    decimalPlaces: currencyConfig.decimalPlaces
  });

  // Aplicar signo negativo
  const numberWithSign = isNegative 
    ? `${config.number.minusSign}${formattedNumber}`
    : formattedNumber;

  // Agregar símbolo de moneda
  if (options?.showSymbol !== false) {
    const space = currencyConfig.spaceBetween ? ' ' : '';
    
    if (currencyConfig.currencyPosition === 'prefix') {
      return `${currencyConfig.symbol}${space}${numberWithSign}`;
    } else {
      return `${numberWithSign}${space}${currencyConfig.symbol}`;
    }
  }

  return numberWithSign;
}

/**
 * Formatea un número
 */
export function formatNumber(
  number: number,
  regionCode: RegionCode,
  options?: Partial<NumberConfig>
): string {
  const config = getRegionalConfig(regionCode);
  const numberConfig = { ...config.number, ...options };
  
  const isNegative = number < 0;
  const absoluteNumber = Math.abs(number);
  
  // Separar parte entera y decimal
  const [integerPart, decimalPart = ''] = absoluteNumber.toString().split('.');
  
  // Formatear parte entera con separadores de miles
  const formattedInteger = integerPart.replace(
    new RegExp(`\\B(?=(\\d{${numberConfig.groupSize}})+(?!\\d))`, 'g'),
    numberConfig.thousandsSeparator
  );
  
  // Formatear parte decimal
  const formattedDecimal = decimalPart
    ? numberConfig.decimalSeparator + 
      decimalPart.padEnd(numberConfig.decimalPlaces, '0').slice(0, numberConfig.decimalPlaces)
    : '';

  // Combinar partes
  let result = formattedInteger + formattedDecimal;
  
  // Aplicar formato negativo
  if (isNegative) {
    switch (numberConfig.negativeFormat) {
      case 'minus':
        result = `${numberConfig.minusSign}${result}`;
        break;
      case 'parentheses':
        result = `(${result})`;
        break;
      case 'minus-space':
        result = `${numberConfig.minusSign} ${result}`;
        break;
    }
  }
  
  // Aplicar signo positivo si es necesario
  if (!isNegative && number > 0 && options?.showSign) {
    result = `${numberConfig.plusSign}${result}`;
  }
  
  return result;
}

/**
 * Formatea una fecha
 */
export function formatDate(
  date: Date | string | number,
  regionCode: RegionCode,
  formatType: 'short' | 'long' | 'relative' | 'custom' = 'short',
  customFormat?: string
): string {
  const config = getRegionalConfig(regionCode);
  const locale = DATE_FNS_LOCALES[regionCode] || es;
  
  let dateObj: Date;
  if (typeof date === 'string') {
    dateObj = parseISO(date);
  } else if (typeof date === 'number') {
    dateObj = new Date(date);
  } else {
    dateObj = date;
  }

  switch (formatType) {
    case 'relative':
      return formatDistanceToNow(dateObj, { addSuffix: true, locale });
    
    case 'long':
      return format(dateObj, config.dateTime.longDateFormat, { locale });
    
    case 'custom':
      if (customFormat) {
        return format(dateObj, customFormat, { locale });
      }
      // Fallback a formato largo si no se proporciona formato personalizado
      return format(dateObj, config.dateTime.longDateFormat, { locale });
    
    case 'short':
    default:
      return format(dateObj, config.dateTime.shortDateFormat, { locale });
  }
}

/**
 * Formatea un rango de fechas
 */
export function formatDateRange(
  startDate: Date | string | number,
  endDate: Date | string | number,
  regionCode: RegionCode,
  formatType: 'short' | 'long' = 'short'
): string {
  const config = getRegionalConfig(regionCode);
  const startFormatted = formatDate(startDate, regionCode, formatType);
  const endFormatted = formatDate(endDate, regionCode, formatType);
  
  return `${startFormatted} - ${endFormatted}`;
}

/**
 * Formatea una dirección
 */
export function formatAddress(address: AddressData, regionCode: RegionCode): string {
  const config = getRegionalConfig(regionCode);
  const parts: string[] = [];

  // Agregar cada parte según el orden configurado
  for (const field of config.address.lineOrder) {
    let value = '';
    
    switch (field) {
      case 'name':
        value = address.name || '';
        break;
      case 'street':
        value = address.street || '';
        break;
      case 'city':
        value = address.city || '';
        break;
      case 'state':
        if (address.state) {
          value = config.address.stateFormat === 'abbreviation' 
            ? address.state.substring(0, 3) 
            : address.state;
        }
        break;
      case 'zip':
        value = address.postalCode || '';
        break;
      case 'country':
        value = config.address.includeCountry ? (address.country || '') : '';
        break;
    }
    
    if (value) {
      parts.push(value);
    }
  }

  return parts.join(config.address.separator);
}

/**
 * Formatea un número de teléfono
 */
export function formatPhone(phone: string, regionCode: RegionCode, type: 'local' | 'international' = 'local'): string {
  const config = getRegionalConfig(regionCode);
  
  // Limpiar número (solo dígitos)
  const cleanPhone = phone.replace(/\D/g, '');
  
  if (type === 'international') {
    return config.phone.internationalFormat.replace(/0/g, (match, offset) => {
      const digitIndex = Math.floor(offset / 4);
      return cleanPhone[digitIndex] || match;
    });
  } else {
    return config.phone.localFormat.replace(/0/g, (match, offset) => {
      const digitIndex = Math.floor(offset / 4);
      return cleanPhone[digitIndex] || match;
    });
  }
}

/**
 * Convierte temperatura entre unidades
 */
export function convertTemperature(
  value: number,
  from: 'celsius' | 'fahrenheit' | 'kelvin',
  to: 'celsius' | 'fahrenheit' | 'kelvin'
): number {
  if (from === to) return value;
  
  let celsius: number;
  
  // Convertir a Celsius como unidad intermedia
  switch (from) {
    case 'celsius':
      celsius = value;
      break;
    case 'fahrenheit':
      celsius = (value - 32) * 5/9;
      break;
    case 'kelvin':
      celsius = value - 273.15;
      break;
  }
  
  // Convertir de Celsius a la unidad destino
  switch (to) {
    case 'celsius':
      return celsius;
    case 'fahrenheit':
      return celsius * 9/5 + 32;
    case 'kelvin':
      return celsius + 273.15;
  }
}

/**
 * Convierte distancia entre sistemas
 */
export function convertDistance(
  value: number,
  from: 'metric' | 'imperial',
  to: 'metric' | 'imperial'
): number {
  if (from === to) return value;
  
  // Métrico a Imperial
  if (from === 'metric' && to === 'imperial') {
    return value * 3.28084; // metros a pies
  }
  
  // Imperial a Métrico
  if (from === 'imperial' && to === 'metric') {
    return value / 3.28084; // pies a metros
  }
  
  return value;
}

/**
 * Convierte peso entre sistemas
 */
export function convertWeight(
  value: number,
  from: 'metric' | 'imperial',
  to: 'metric' | 'imperial'
): number {
  if (from === to) return value;
  
  // Métrico a Imperial (kg a libras)
  if (from === 'metric' && to === 'imperial') {
    return value * 2.20462;
  }
  
  // Imperial a Métrico (libras a kg)
  if (from === 'imperial' && to === 'metric') {
    return value / 2.20462;
  }
  
  return value;
}

/**
 * Detecta la región basada en el navegador
 */
export function detectRegionByBrowser(): RegionCode {
  const lang = navigator.language || navigator.userLanguage;
  return lang as RegionCode;
}

/**
 * Detecta la región basada en la zona horaria
 */
export function detectRegionByTimezone(): RegionCode {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  
  // Mapeo básico de zonas horarias a regiones
  const timezoneMap: Record<string, RegionCode> = {
    'Europe/Madrid': 'es-ES',
    'Europe/Paris': 'fr-FR',
    'Europe/Berlin': 'de-DE',
    'America/New_York': 'en-US',
    'America/Los_Angeles': 'en-US',
    'America/Mexico_City': 'es-MX',
    'America/Argentina/Buenos_Aires': 'es-AR',
    'Asia/Tokyo': 'ja-JP',
    'Europe/London': 'en-GB'
  };
  
  return timezoneMap[timezone] || DEFAULT_REGION;
}

/**
 * Formatea una unidad de medida según el sistema configurado
 */
export function formatUnit(
  value: number,
  unitType: 'temperature' | 'distance' | 'weight' | 'volume' | 'pressure' | 'speed',
  fromSystem: 'metric' | 'imperial',
  toSystem: 'metric' | 'imperial',
  regionCode: RegionCode,
  decimals?: number
): { value: number; unit: string } {
  const convertedValue = convertUnit(value, unitType, fromSystem, toSystem);
  const formattedValue = formatNumber(convertedValue, regionCode, { 
    decimalPlaces: decimals ?? 2 
  });
  
  const config = getRegionalConfig(regionCode);
  const unit = getUnitSymbol(unitType, toSystem, regionCode);
  
  return { 
    value: convertedValue, 
    unit: `${formattedValue} ${unit}`.trim() 
  };
}

/**
 * Convierte unidades de medida
 */
function convertUnit(
  value: number,
  unitType: 'temperature' | 'distance' | 'weight' | 'volume' | 'pressure' | 'speed',
  fromSystem: 'metric' | 'imperial',
  toSystem: 'metric' | 'imperial'
): number {
  switch (unitType) {
    case 'temperature':
      return convertTemperature(value, fromSystem === 'metric' ? 'celsius' : 'fahrenheit', toSystem === 'metric' ? 'celsius' : 'fahrenheit');
    case 'distance':
      return convertDistance(value, fromSystem, toSystem);
    case 'weight':
      return convertWeight(value, fromSystem, toSystem);
    case 'volume':
      // Conversión básica para litros/galones
      if (fromSystem === 'metric' && toSystem === 'imperial') {
        return value * 0.264172; // litros a galones US
      } else if (fromSystem === 'imperial' && toSystem === 'metric') {
        return value * 3.78541; // galones US a litros
      }
      return value;
    case 'pressure':
      // Conversión básica para PSI/bar
      if (fromSystem === 'metric' && toSystem === 'imperial') {
        return value * 14.5038; // bar a PSI
      } else if (fromSystem === 'imperial' && toSystem === 'metric') {
        return value / 14.5038; // PSI a bar
      }
      return value;
    case 'speed':
      // Conversión básica para km/h/mph
      if (fromSystem === 'metric' && toSystem === 'imperial') {
        return value * 0.621371; // km/h a mph
      } else if (fromSystem === 'imperial' && toSystem === 'metric') {
        return value / 0.621371; // mph a km/h
      }
      return value;
    default:
      return value;
  }
}

/**
 * Obtiene el símbolo de la unidad
 */
function getUnitSymbol(
  unitType: 'temperature' | 'distance' | 'weight' | 'volume' | 'pressure' | 'speed',
  system: 'metric' | 'imperial',
  regionCode: RegionCode
): string {
  const symbols = {
    temperature: {
      metric: '°C',
      imperial: '°F'
    },
    distance: {
      metric: 'm',
      imperial: 'ft'
    },
    weight: {
      metric: 'kg',
      imperial: 'lb'
    },
    volume: {
      metric: 'L',
      imperial: 'gal'
    },
    pressure: {
      metric: 'bar',
      imperial: 'PSI'
    },
    speed: {
      metric: 'km/h',
      imperial: 'mph'
    }
  };
  
  return symbols[unitType][system];
}
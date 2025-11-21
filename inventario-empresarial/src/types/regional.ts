/**
 * Tipos para la localización y formatos regionales
 */

// Regiones soportadas
export type RegionCode = 
  | 'es-ES' | 'es-MX' | 'es-AR' | 'es-CO' | 'es-CL' | 'es-PE' | 'es-VE'
  | 'en-US' | 'en-GB' | 'en-CA' | 'en-AU' | 'en-IN'
  | 'fr-FR' | 'fr-CA'
  | 'de-DE' | 'it-IT' | 'pt-BR' | 'pt-PT'
  | 'ja-JP' | 'zh-CN' | 'ko-KR'
  | 'ar-SA' | 'he-IL' | 'ru-RU';

// Configuración regional completa
export interface RegionalConfig {
  code: RegionCode;
  name: string;
  country: string;
  language: string;
  currency: CurrencyConfig;
  dateTime: DateTimeConfig;
  number: NumberConfig;
  units: UnitsConfig;
  address: AddressFormat;
  phone: PhoneFormat;
}

// Configuración de moneda
export interface CurrencyConfig {
  symbol: string;
  code: string;
  name: string;
  decimalPlaces: number;
  decimalSeparator: string;
  thousandsSeparator: string;
  currencyPosition: 'prefix' | 'suffix';
  spaceBetween: boolean;
}

// Configuración de fecha y hora
export interface DateTimeConfig {
  calendar: 'gregorian' | 'hijri' | 'jalali';
  timeFormat: '12h' | '24h';
  dateFormat: string; // patrón como 'DD/MM/YYYY'
  shortDateFormat: string;
  longDateFormat: string;
  timeSeparator: string;
  dateSeparator: string;
  firstDayOfWeek: number; // 0 = Domingo, 1 = Lunes, etc.
  monthNames: string[];
  shortMonthNames: string[];
  dayNames: string[];
  shortDayNames: string[];
}

// Configuración de números
export interface NumberConfig {
  decimalSeparator: string;
  thousandsSeparator: string;
  decimalPlaces: number;
  groupSize: number;
  negativeFormat: 'minus' | 'parentheses' | 'minus-space';
  plusSign: string;
  minusSign: string;
}

// Configuración de unidades de medida
export interface UnitsConfig {
  temperature: 'celsius' | 'fahrenheit' | 'kelvin';
  distance: 'metric' | 'imperial';
  weight: 'metric' | 'imperial';
  volume: 'metric' | 'imperial';
  pressure: 'metric' | 'imperial';
  speed: 'metric' | 'imperial';
}

// Formato de direcciones
export interface AddressFormat {
  lineOrder: ('name' | 'street' | 'city' | 'state' | 'zip' | 'country')[];
  separator: string;
  postalCodeFormat: string;
  stateFormat: 'full' | 'abbreviation';
  includeCountry: boolean;
}

// Formato de teléfonos
export interface PhoneFormat {
  countryCode: string;
  areaCode: string;
  localFormat: string;
  internationalFormat: string;
  extensionFormat: string;
}

// Sistema de fallbacks
export interface RegionalFallback {
  priority: RegionCode[];
  defaultRegion: RegionCode;
  partialMatch: boolean;
}

// Utilidades de formateo
export interface FormatterOptions {
  locale: RegionCode;
  fallback?: RegionalFallback;
  customConfig?: Partial<RegionalConfig>;
}

// Contexto de región
export interface RegionContext {
  currentRegion: RegionCode;
  availableRegions: RegionConfig[];
  setRegion: (region: RegionCode) => void;
  formatCurrency: (amount: number, options?: Partial<CurrencyConfig>) => string;
  formatDate: (date: Date | string | number, format?: 'short' | 'long' | 'custom', customFormat?: string) => string;
  formatNumber: (number: number, options?: Partial<NumberConfig>) => string;
  formatAddress: (address: AddressData) => string;
  formatPhone: (phone: string, type?: 'local' | 'international') => string;
  convertTemperature: (value: number, from: 'celsius' | 'fahrenheit' | 'kelvin', to: 'celsius' | 'fahrenheit' | 'kelvin') => number;
  convertDistance: (value: number, from: 'metric' | 'imperial', to: 'metric' | 'imperial') => number;
  detectRegion: () => RegionCode;
}

// Datos de dirección
export interface AddressData {
  name?: string;
  street: string;
  city: string;
  state?: string;
  postalCode?: string;
  country: string;
  additionalInfo?: string;
}

// Función de detección de región
export interface RegionDetector {
  detectByBrowser: () => RegionCode;
  detectByTimezone: () => RegionCode;
  detectByNavigator: () => RegionCode;
  detectByIP: () => Promise<RegionCode>;
}
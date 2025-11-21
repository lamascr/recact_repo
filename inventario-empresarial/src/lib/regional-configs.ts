/**
 * Configuraciones regionales predefinidas
 */
import { RegionalConfig } from '../types/regional';

export const REGIONAL_CONFIGS: Record<string, RegionalConfig> = {
  'es-ES': {
    code: 'es-ES',
    name: 'España',
    country: 'España',
    language: 'Español',
    currency: {
      symbol: '€',
      code: 'EUR',
      name: 'Euro',
      decimalPlaces: 2,
      decimalSeparator: ',',
      thousandsSeparator: '.',
      currencyPosition: 'suffix',
      spaceBetween: true
    },
    dateTime: {
      calendar: 'gregorian',
      timeFormat: '24h',
      dateFormat: 'DD/MM/YYYY',
      shortDateFormat: 'DD/MM/YY',
      longDateFormat: 'DD [de] MMMM [de] YYYY',
      timeSeparator: ':',
      dateSeparator: '/',
      firstDayOfWeek: 1,
      monthNames: [
        'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
        'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
      ],
      shortMonthNames: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
      dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
      shortDayNames: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
    },
    number: {
      decimalSeparator: ',',
      thousandsSeparator: '.',
      decimalPlaces: 2,
      groupSize: 3,
      negativeFormat: 'minus',
      plusSign: '+',
      minusSign: '−'
    },
    units: {
      temperature: 'celsius',
      distance: 'metric',
      weight: 'metric',
      volume: 'metric',
      pressure: 'metric',
      speed: 'metric'
    },
    address: {
      lineOrder: ['name', 'street', 'city', 'state', 'zip', 'country'],
      separator: ', ',
      postalCodeFormat: '00000',
      stateFormat: 'full',
      includeCountry: true
    },
    phone: {
      countryCode: '34',
      areaCode: '',
      localFormat: '000 000 000',
      internationalFormat: '+34 000 000 000',
      extensionFormat: 'ext. 0000'
    }
  },

  'es-MX': {
    code: 'es-MX',
    name: 'México',
    country: 'México',
    language: 'Español',
    currency: {
      symbol: '$',
      code: 'MXN',
      name: 'Peso Mexicano',
      decimalPlaces: 2,
      decimalSeparator: '.',
      thousandsSeparator: ',',
      currencyPosition: 'prefix',
      spaceBetween: false
    },
    dateTime: {
      calendar: 'gregorian',
      timeFormat: '12h',
      dateFormat: 'DD/MM/YYYY',
      shortDateFormat: 'DD/MM/YY',
      longDateFormat: 'DD [de] MMMM [de] YYYY',
      timeSeparator: ':',
      dateSeparator: '/',
      firstDayOfWeek: 0,
      monthNames: [
        'enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio',
        'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'
      ],
      shortMonthNames: ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'],
      dayNames: ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'],
      shortDayNames: ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb']
    },
    number: {
      decimalSeparator: '.',
      thousandsSeparator: ',',
      decimalPlaces: 2,
      groupSize: 3,
      negativeFormat: 'minus',
      plusSign: '+',
      minusSign: '−'
    },
    units: {
      temperature: 'celsius',
      distance: 'metric',
      weight: 'metric',
      volume: 'metric',
      pressure: 'metric',
      speed: 'metric'
    },
    address: {
      lineOrder: ['name', 'street', 'city', 'state', 'zip', 'country'],
      separator: ', ',
      postalCodeFormat: '00000',
      stateFormat: 'full',
      includeCountry: true
    },
    phone: {
      countryCode: '52',
      areaCode: '',
      localFormat: '0000 0000',
      internationalFormat: '+52 0000 0000',
      extensionFormat: 'ext. 0000'
    }
  },

  'en-US': {
    code: 'en-US',
    name: 'Estados Unidos',
    country: 'Estados Unidos',
    language: 'Inglés',
    currency: {
      symbol: '$',
      code: 'USD',
      name: 'Dólar Estadounidense',
      decimalPlaces: 2,
      decimalSeparator: '.',
      thousandsSeparator: ',',
      currencyPosition: 'prefix',
      spaceBetween: false
    },
    dateTime: {
      calendar: 'gregorian',
      timeFormat: '12h',
      dateFormat: 'MM/DD/YYYY',
      shortDateFormat: 'MM/DD/YY',
      longDateFormat: 'MMMM DD, YYYY',
      timeSeparator: ':',
      dateSeparator: '/',
      firstDayOfWeek: 0,
      monthNames: [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ],
      shortMonthNames: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      shortDayNames: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    },
    number: {
      decimalSeparator: '.',
      thousandsSeparator: ',',
      decimalPlaces: 2,
      groupSize: 3,
      negativeFormat: 'minus',
      plusSign: '+',
      minusSign: '−'
    },
    units: {
      temperature: 'fahrenheit',
      distance: 'imperial',
      weight: 'imperial',
      volume: 'imperial',
      pressure: 'imperial',
      speed: 'imperial'
    },
    address: {
      lineOrder: ['name', 'street', 'city', 'state', 'zip', 'country'],
      separator: ', ',
      postalCodeFormat: '00000',
      stateFormat: 'abbreviation',
      includeCountry: false
    },
    phone: {
      countryCode: '1',
      areaCode: '(000) ',
      localFormat: '000-0000',
      internationalFormat: '+1 (000) 000-0000',
      extensionFormat: 'ext. 0000'
    }
  },

  'en-GB': {
    code: 'en-GB',
    name: 'Reino Unido',
    country: 'Reino Unido',
    language: 'Inglés',
    currency: {
      symbol: '£',
      code: 'GBP',
      name: 'Libra Esterlina',
      decimalPlaces: 2,
      decimalSeparator: '.',
      thousandsSeparator: ',',
      currencyPosition: 'prefix',
      spaceBetween: false
    },
    dateTime: {
      calendar: 'gregorian',
      timeFormat: '24h',
      dateFormat: 'DD/MM/YYYY',
      shortDateFormat: 'DD/MM/YY',
      longDateFormat: 'DD MMMM YYYY',
      timeSeparator: ':',
      dateSeparator: '/',
      firstDayOfWeek: 1,
      monthNames: [
        'January', 'February', 'March', 'April', 'May', 'June',
        'July', 'August', 'September', 'October', 'November', 'December'
      ],
      shortMonthNames: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'],
      dayNames: ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
      shortDayNames: ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
    },
    number: {
      decimalSeparator: '.',
      thousandsSeparator: ',',
      decimalPlaces: 2,
      groupSize: 3,
      negativeFormat: 'minus',
      plusSign: '+',
      minusSign: '−'
    },
    units: {
      temperature: 'celsius',
      distance: 'metric',
      weight: 'metric',
      volume: 'metric',
      pressure: 'metric',
      speed: 'metric'
    },
    address: {
      lineOrder: ['name', 'street', 'city', 'state', 'zip', 'country'],
      separator: ', ',
      postalCodeFormat: 'AA9A 9AA',
      stateFormat: 'full',
      includeCountry: false
    },
    phone: {
      countryCode: '44',
      areaCode: '',
      localFormat: '0000 000 000',
      internationalFormat: '+44 0000 000 000',
      extensionFormat: 'ext. 0000'
    }
  },

  'fr-FR': {
    code: 'fr-FR',
    name: 'Francia',
    country: 'Francia',
    language: 'Francés',
    currency: {
      symbol: '€',
      code: 'EUR',
      name: 'Euro',
      decimalPlaces: 2,
      decimalSeparator: ',',
      thousandsSeparator: ' ',
      currencyPosition: 'suffix',
      spaceBetween: true
    },
    dateTime: {
      calendar: 'gregorian',
      timeFormat: '24h',
      dateFormat: 'DD/MM/YYYY',
      shortDateFormat: 'DD/MM/YY',
      longDateFormat: 'DD MMMM YYYY',
      timeSeparator: ':',
      dateSeparator: '/',
      firstDayOfWeek: 1,
      monthNames: [
        'janvier', 'février', 'mars', 'avril', 'mai', 'juin',
        'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'
      ],
      shortMonthNames: ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'],
      dayNames: ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'],
      shortDayNames: ['dim.', 'lun.', 'mar.', 'mer.', 'jeu.', 'ven.', 'sam.']
    },
    number: {
      decimalSeparator: ',',
      thousandsSeparator: ' ',
      decimalPlaces: 2,
      groupSize: 3,
      negativeFormat: 'minus',
      plusSign: '+',
      minusSign: '−'
    },
    units: {
      temperature: 'celsius',
      distance: 'metric',
      weight: 'metric',
      volume: 'metric',
      pressure: 'metric',
      speed: 'metric'
    },
    address: {
      lineOrder: ['name', 'street', 'city', 'zip', 'country'],
      separator: ', ',
      postalCodeFormat: '00000',
      stateFormat: 'full',
      includeCountry: true
    },
    phone: {
      countryCode: '33',
      areaCode: '',
      localFormat: '00 00 00 00 00',
      internationalFormat: '+33 0 00 00 00 00',
      extensionFormat: 'poste 0000'
    }
  },

  'de-DE': {
    code: 'de-DE',
    name: 'Alemania',
    country: 'Alemania',
    language: 'Alemán',
    currency: {
      symbol: '€',
      code: 'EUR',
      name: 'Euro',
      decimalPlaces: 2,
      decimalSeparator: ',',
      thousandsSeparator: '.',
      currencyPosition: 'suffix',
      spaceBetween: true
    },
    dateTime: {
      calendar: 'gregorian',
      timeFormat: '24h',
      dateFormat: 'DD.MM.YYYY',
      shortDateFormat: 'DD.MM.YY',
      longDateFormat: 'DD. MMMM YYYY',
      timeSeparator: ':',
      dateSeparator: '.',
      firstDayOfWeek: 1,
      monthNames: [
        'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
        'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
      ],
      shortMonthNames: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'],
      dayNames: ['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'],
      shortDayNames: ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa']
    },
    number: {
      decimalSeparator: ',',
      thousandsSeparator: '.',
      decimalPlaces: 2,
      groupSize: 3,
      negativeFormat: 'minus',
      plusSign: '+',
      minusSign: '−'
    },
    units: {
      temperature: 'celsius',
      distance: 'metric',
      weight: 'metric',
      volume: 'metric',
      pressure: 'metric',
      speed: 'metric'
    },
    address: {
      lineOrder: ['name', 'street', 'city', 'zip', 'country'],
      separator: ', ',
      postalCodeFormat: '00000',
      stateFormat: 'full',
      includeCountry: true
    },
    phone: {
      countryCode: '49',
      areaCode: '',
      localFormat: '000 000000',
      internationalFormat: '+49 000 000000',
      extensionFormat: 'Durchwahl 0000'
    }
  },

  'ja-JP': {
    code: 'ja-JP',
    name: 'Japón',
    country: 'Japón',
    language: 'Japonés',
    currency: {
      symbol: '¥',
      code: 'JPY',
      name: 'Yen Japonés',
      decimalPlaces: 0,
      decimalSeparator: '.',
      thousandsSeparator: ',',
      currencyPosition: 'prefix',
      spaceBetween: false
    },
    dateTime: {
      calendar: 'gregorian',
      timeFormat: '24h',
      dateFormat: 'YYYY/MM/DD',
      shortDateFormat: 'YY/MM/DD',
      longDateFormat: 'YYYY年M月D日',
      timeSeparator: ':',
      dateSeparator: '/',
      firstDayOfWeek: 0,
      monthNames: [
        '1月', '2月', '3月', '4月', '5月', '6月',
        '7月', '8月', '9月', '10月', '11月', '12月'
      ],
      shortMonthNames: ['1月', '2月', '3月', '4月', '5月', '6月', '7月', '8月', '9月', '10月', '11月', '12月'],
      dayNames: ['日曜日', '月曜日', '火曜日', '水曜日', '木曜日', '金曜日', '土曜日'],
      shortDayNames: ['日', '月', '火', '水', '木', '金', '土']
    },
    number: {
      decimalSeparator: '.',
      thousandsSeparator: ',',
      decimalPlaces: 0,
      groupSize: 3,
      negativeFormat: 'minus',
      plusSign: '+',
      minusSign: '−'
    },
    units: {
      temperature: 'celsius',
      distance: 'metric',
      weight: 'metric',
      volume: 'metric',
      pressure: 'metric',
      speed: 'metric'
    },
    address: {
      lineOrder: ['name', 'street', 'city', 'state', 'zip', 'country'],
      separator: '、 ',
      postalCodeFormat: '000-0000',
      stateFormat: 'full',
      includeCountry: false
    },
    phone: {
      countryCode: '81',
      areaCode: '',
      localFormat: '0000-0000',
      internationalFormat: '+81 0 0000-0000',
      extensionFormat: '内線 0000'
    }
  }
};

// Configuración por defecto
export const DEFAULT_REGION = 'es-ES';
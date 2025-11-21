export interface RegionalConfig {
  id: string;
  name: string;
  locale: string;
  country: string;
  timezone: string;
  currency: string;
  dateFormat: string;
  timeFormat: '12h' | '24h';
  firstDayOfWeek: number; // 0 = Sunday, 1 = Monday
  businessConfig: BusinessConfig;
  colorScheme: ColorScheme;
  symbols: CulturalSymbols;
  workingHours: WorkingHours;
  culturalPreferences: CulturalPreferences;
  language: LanguageConfig;
}

export interface BusinessConfig {
  fiscalYearStart: number; // Month (1-12)
  businessDays: number[]; // Array of days (0-6)
  publicHolidays: PublicHoliday[];
  businessStyle: 'formal' | 'casual' | 'mixed';
  communicationStyle: 'direct' | 'indirect';
}

export interface ColorScheme {
  primary: string;
  secondary: string;
  accent: string;
  success: string;
  warning: string;
  error: string;
  neutral: {
    50: string;
    100: string;
    200: string;
    300: string;
    400: string;
    500: string;
    600: string;
    700: string;
    800: string;
    900: string;
  };
  culturalColors: {
    lucky: string;
    unlucky: string;
    celebration: string;
    mourning: string;
  };
  accessibility: {
    contrast: 'high' | 'medium' | 'low';
    darkMode: boolean;
  };
}

export interface CulturalSymbols {
  numbers: {
    lucky: number[];
    unlucky: number[];
    taboo: number[];
  };
  colors: {
    positive: string[];
    negative: string[];
    neutral: string[];
  };
  patterns: string[];
  iconography: {
    positive: string[];
    negative: string[];
    neutral: string[];
  };
}

export interface WorkingHours {
  standard: {
    start: string;
    end: string;
  };
  extended?: {
    start: string;
    end: string;
  };
  breakTime: {
    start: string;
    end: string;
  };
  overtimeRules: {
    maxHours: number;
    maxConsecutiveDays: number;
    requiredBreaks: number; // minutes
  };
}

export interface CulturalPreferences {
  hierarchyLevel: 'high' | 'medium' | 'low';
  individualismLevel: 'individualistic' | 'collectivistic';
  uncertaintyTolerance: 'high' | 'medium' | 'low';
  timeOrientation: 'past' | 'present' | 'future';
  contextDependency: 'high' | 'medium' | 'low';
}

export interface LanguageConfig {
  code: string;
  name: string;
  direction: 'ltr' | 'rtl';
  pluralRules: string[];
  numberFormat: string;
  currencyFormat: string;
  greetingStyle: 'formal' | 'casual' | 'mixed';
}

export interface PublicHoliday {
  name: string;
  date: string;
  type: 'fixed' | 'variable';
  significance: 'national' | 'regional' | 'religious' | 'commercial';
}

// Configuraciones regionales predefinidas
export const regionalConfigs: Record<string, RegionalConfig> = {
  'es-ES': {
    id: 'es-ES',
    name: 'España',
    locale: 'es-ES',
    country: 'ES',
    timezone: 'Europe/Madrid',
    currency: 'EUR',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h',
    firstDayOfWeek: 1,
    businessConfig: {
      fiscalYearStart: 1,
      businessDays: [1, 2, 3, 4, 5],
      publicHolidays: [],
      businessStyle: 'formal',
      communicationStyle: 'indirect'
    },
    colorScheme: {
      primary: '#1E40AF',
      secondary: '#7C3AED',
      accent: '#DC2626',
      success: '#059669',
      warning: '#D97706',
      error: '#DC2626',
      neutral: {
        50: '#F8FAFC',
        100: '#F1F5F9',
        200: '#E2E8F0',
        300: '#CBD5E1',
        400: '#94A3B8',
        500: '#64748B',
        600: '#475569',
        700: '#334155',
        800: '#1E293B',
        900: '#0F172A'
      },
      culturalColors: {
        lucky: '#FFD700',
        unlucky: '#000000',
        celebration: '#FF6B6B',
        mourning: '#2C3E50'
      },
      accessibility: {
        contrast: 'high',
        darkMode: true
      }
    },
    symbols: {
      numbers: {
        lucky: [3, 7],
        unlucky: [13],
        taboo: [666]
      },
      colors: {
        positive: ['red', 'gold', 'white'],
        negative: ['black', 'dark'],
        neutral: ['blue', 'green']
      },
      patterns: ['geometric', 'floral', 'abstract'],
      iconography: {
        positive: ['sun', 'flower', 'star'],
        negative: ['skull', 'broken_heart'],
        neutral: ['house', 'car']
      }
    },
    workingHours: {
      standard: {
        start: '09:00',
        end: '18:00'
      },
      breakTime: {
        start: '14:00',
        end: '15:00'
      },
      overtimeRules: {
        maxHours: 40,
        maxConsecutiveDays: 6,
        requiredBreaks: 30
      }
    },
    culturalPreferences: {
      hierarchyLevel: 'medium',
      individualismLevel: 'collectivistic',
      uncertaintyTolerance: 'medium',
      timeOrientation: 'past',
      contextDependency: 'high'
    },
    language: {
      code: 'es',
      name: 'Español',
      direction: 'ltr',
      pluralRules: ['n != 1'],
      numberFormat: '#,###.##',
      currencyFormat: '#,###.## €',
      greetingStyle: 'formal'
    }
  },

  'en-US': {
    id: 'en-US',
    name: 'Estados Unidos',
    locale: 'en-US',
    country: 'US',
    timezone: 'America/New_York',
    currency: 'USD',
    dateFormat: 'MM/DD/YYYY',
    timeFormat: '12h',
    firstDayOfWeek: 0,
    businessConfig: {
      fiscalYearStart: 1,
      businessDays: [1, 2, 3, 4, 5],
      publicHolidays: [],
      businessStyle: 'casual',
      communicationStyle: 'direct'
    },
    colorScheme: {
      primary: '#1E40AF',
      secondary: '#059669',
      accent: '#DC2626',
      success: '#059669',
      warning: '#D97706',
      error: '#DC2626',
      neutral: {
        50: '#F9FAFB',
        100: '#F3F4F6',
        200: '#E5E7EB',
        300: '#D1D5DB',
        400: '#9CA3AF',
        500: '#6B7280',
        600: '#4B5563',
        700: '#374151',
        800: '#1F2937',
        900: '#111827'
      },
      culturalColors: {
        lucky: '#FFD700',
        unlucky: '#FF4500',
        celebration: '#FF6B6B',
        mourning: '#2C3E50'
      },
      accessibility: {
        contrast: 'high',
        darkMode: true
      }
    },
    symbols: {
      numbers: {
        lucky: [7, 8],
        unlucky: [13],
        taboo: [666]
      },
      colors: {
        positive: ['red', 'white', 'blue'],
        negative: ['brown'],
        neutral: ['gray', 'black']
      },
      patterns: ['stripes', 'stars', 'geometric'],
      iconography: {
        positive: ['star', 'heart', 'tree'],
        negative: ['skull', 'broken_heart'],
        neutral: ['home', 'car', 'computer']
      }
    },
    workingHours: {
      standard: {
        start: '09:00',
        end: '17:00'
      },
      breakTime: {
        start: '12:00',
        end: '13:00'
      },
      overtimeRules: {
        maxHours: 40,
        maxConsecutiveDays: 6,
        requiredBreaks: 15
      }
    },
    culturalPreferences: {
      hierarchyLevel: 'low',
      individualismLevel: 'individualistic',
      uncertaintyTolerance: 'high',
      timeOrientation: 'future',
      contextDependency: 'low'
    },
    language: {
      code: 'en',
      name: 'English',
      direction: 'ltr',
      pluralRules: ['n != 1'],
      numberFormat: '#,###.##',
      currencyFormat: '$#,###.##',
      greetingStyle: 'casual'
    }
  },

  'zh-CN': {
    id: 'zh-CN',
    name: 'China',
    locale: 'zh-CN',
    country: 'CN',
    timezone: 'Asia/Shanghai',
    currency: 'CNY',
    dateFormat: 'YYYY-MM-DD',
    timeFormat: '24h',
    firstDayOfWeek: 1,
    businessConfig: {
      fiscalYearStart: 1,
      businessDays: [1, 2, 3, 4, 5],
      publicHolidays: [],
      businessStyle: 'formal',
      communicationStyle: 'indirect'
    },
    colorScheme: {
      primary: '#DC2626',
      secondary: '#FFD700',
      accent: '#000000',
      success: '#059669',
      warning: '#D97706',
      error: '#DC2626',
      neutral: {
        50: '#FEF7F0',
        100: '#FEFCF8',
        200: '#FCF2E8',
        300: '#F5E6D3',
        400: '#EDCBAF',
        500: '#E0AB7B',
        600: '#D18C47',
        700: '#B87129',
        800: '#915820',
        900: '#74481D'
      },
      culturalColors: {
        lucky: '#FFD700',
        unlucky: '#444444',
        celebration: '#DC2626',
        mourning: '#FFFFFF'
      },
      accessibility: {
        contrast: 'high',
        darkMode: false
      }
    },
    symbols: {
      numbers: {
        lucky: [6, 8, 9],
        unlucky: [4],
        taboo: [4, 666]
      },
      colors: {
        positive: ['red', 'gold', 'white'],
        negative: ['black', 'white', 'blue'],
        neutral: ['green', 'purple', 'orange']
      },
      patterns: ['dragon', 'phoenix', 'cloud', 'geometric'],
      iconography: {
        positive: ['dragon', 'phoenix', 'peony'],
        negative: ['owl', 'crow'],
        neutral: ['bamboo', 'jade']
      }
    },
    workingHours: {
      standard: {
        start: '09:00',
        end: '18:00'
      },
      extended: {
        start: '08:00',
        end: '20:00'
      },
      breakTime: {
        start: '12:00',
        end: '13:30'
      },
      overtimeRules: {
        maxHours: 44,
        maxConsecutiveDays: 6,
        requiredBreaks: 60
      }
    },
    culturalPreferences: {
      hierarchyLevel: 'high',
      individualismLevel: 'collectivistic',
      uncertaintyTolerance: 'low',
      timeOrientation: 'past',
      contextDependency: 'high'
    },
    language: {
      code: 'zh',
      name: '中文',
      direction: 'ltr',
      pluralRules: [],
      numberFormat: '#,###.##',
      currencyFormat: '¥#,###.##',
      greetingStyle: 'formal'
    }
  },

  'ar-SA': {
    id: 'ar-SA',
    name: 'Arabia Saudí',
    locale: 'ar-SA',
    country: 'SA',
    timezone: 'Asia/Riyadh',
    currency: 'SAR',
    dateFormat: 'DD/MM/YYYY',
    timeFormat: '24h',
    firstDayOfWeek: 6,
    businessConfig: {
      fiscalYearStart: 1,
      businessDays: [6, 0, 1, 2, 3],
      publicHolidays: [],
      businessStyle: 'formal',
      communicationStyle: 'indirect'
    },
    colorScheme: {
      primary: '#006C35',
      secondary: '#FFFFFF',
      accent: '#000000',
      success: '#059669',
      warning: '#D97706',
      error: '#DC2626',
      neutral: {
        50: '#F0F9FF',
        100: '#E0F2FE',
        200: '#BAE6FD',
        300: '#7DD3FC',
        400: '#38BDF8',
        500: '#0EA5E9',
        600: '#0284C7',
        700: '#0369A1',
        800: '#075985',
        900: '#0C4A6E'
      },
      culturalColors: {
        lucky: '#FFD700',
        unlucky: '#000000',
        celebration: '#006C35',
        mourning: '#FFFFFF'
      },
      accessibility: {
        contrast: 'high',
        darkMode: false
      }
    },
    symbols: {
      numbers: {
        lucky: [7, 8],
        unlucky: [13],
        taboo: [666]
      },
      colors: {
        positive: ['green', 'white', 'gold'],
        negative: ['black', 'dark'],
        neutral: ['blue', 'silver']
      },
      patterns: ['geometric', 'calligraphy', 'arabesque'],
      iconography: {
        positive: ['crescent', 'star', 'palm'],
        negative: ['cross', 'dog'],
        neutral: ['sword', 'crown']
      }
    },
    workingHours: {
      standard: {
        start: '08:00',
        end: '12:00'
      },
      extended: {
        start: '08:00',
        end: '16:00'
      },
      breakTime: {
        start: '12:00',
        end: '13:00'
      },
      overtimeRules: {
        maxHours: 48,
        maxConsecutiveDays: 6,
        requiredBreaks: 30
      }
    },
    culturalPreferences: {
      hierarchyLevel: 'high',
      individualismLevel: 'collectivistic',
      uncertaintyTolerance: 'low',
      timeOrientation: 'past',
      contextDependency: 'high'
    },
    language: {
      code: 'ar',
      name: 'العربية',
      direction: 'rtl',
      pluralRules: ['n == 0', 'n == 1', 'n >= 2'],
      numberFormat: '#,###.##',
      currencyFormat: '#,###.## ر.س',
      greetingStyle: 'formal'
    }
  },

  'ja-JP': {
    id: 'ja-JP',
    name: 'Japón',
    locale: 'ja-JP',
    country: 'JP',
    timezone: 'Asia/Tokyo',
    currency: 'JPY',
    dateFormat: 'YYYY/MM/DD',
    timeFormat: '24h',
    firstDayOfWeek: 0,
    businessConfig: {
      fiscalYearStart: 4,
      businessDays: [1, 2, 3, 4, 5],
      publicHolidays: [],
      businessStyle: 'formal',
      communicationStyle: 'indirect'
    },
    colorScheme: {
      primary: '#DC2626',
      secondary: '#FFFFFF',
      accent: '#000000',
      success: '#059669',
      warning: '#D97706',
      error: '#DC2626',
      neutral: {
        50: '#FEF2F2',
        100: '#FEE2E2',
        200: '#FECACA',
        300: '#FCA5A5',
        400: '#F87171',
        500: '#EF4444',
        600: '#DC2626',
        700: '#B91C1C',
        800: '#991B1B',
        900: '#7F1D1D'
      },
      culturalColors: {
        lucky: '#DC2626',
        unlucky: '#444444',
        celebration: '#FFD700',
        mourning: '#000000'
      },
      accessibility: {
        contrast: 'high',
        darkMode: true
      }
    },
    symbols: {
      numbers: {
        lucky: [3, 8],
        unlucky: [4, 9],
        taboo: [666]
      },
      colors: {
        positive: ['red', 'white', 'gold'],
        negative: ['dark', 'brown'],
        neutral: ['blue', 'green']
      },
      patterns: ['sakura', 'torii', 'geometric', 'wave'],
      iconography: {
        positive: ['sakura', 'torii', 'crane'],
        negative: ['owl', 'broken_item'],
        neutral: ['mountain', 'sun', 'moon']
      }
    },
    workingHours: {
      standard: {
        start: '09:00',
        end: '18:00'
      },
      breakTime: {
        start: '12:00',
        end: '13:00'
      },
      overtimeRules: {
        maxHours: 40,
        maxConsecutiveDays: 6,
        requiredBreaks: 45
      }
    },
    culturalPreferences: {
      hierarchyLevel: 'high',
      individualismLevel: 'collectivistic',
      uncertaintyTolerance: 'low',
      timeOrientation: 'past',
      contextDependency: 'high'
    },
    language: {
      code: 'ja',
      name: '日本語',
      direction: 'ltr',
      pluralRules: ['n == 1', 'n >= 2'],
      numberFormat: '#,###',
      currencyFormat: '¥#,###',
      greetingStyle: 'formal'
    }
  }
};
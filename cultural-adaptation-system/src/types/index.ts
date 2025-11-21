// Tipos principales del sistema de adaptación cultural
export * from '../data/regional-configs';

// Configuración del sistema
export interface CulturalSystemConfig {
  enabledRegions: string[];
  defaultRegion: string;
  fallbackRegion: string;
  autoDetect: boolean;
  cacheEnabled: boolean;
  cacheExpiry: number; // minutos
  debugMode: boolean;
}

// Estado del sistema
export interface CulturalSystemState {
  currentRegion: string;
  userPreference?: string;
  detectedRegion?: string;
  isLoading: boolean;
  error?: string;
  lastUpdated: Date;
}

// Preferencias del usuario
export interface UserCulturalPreferences {
  preferredRegion: string;
  favoriteColors: string[];
  preferredLanguage: string;
  accessibilitySettings: AccessibilitySettings;
  customOverrides: Partial<RegionalConfig>;
}

export interface AccessibilitySettings {
  highContrast: boolean;
  largeFonts: boolean;
  reducedMotion: boolean;
  screenReader: boolean;
  colorBlindness: {
    type: 'protanopia' | 'deuteranopia' | 'tritanopia' | 'achromatopsia' | null;
    enhancedColors: boolean;
  };
}

// Eventos del sistema
export interface CulturalSystemEvent {
  type: 'region-changed' | 'preferences-updated' | 'error' | 'loaded';
  region?: string;
  data?: any;
  timestamp: Date;
}

// Hooks del sistema
export interface UseCulturalSystem {
  config: RegionalConfig | null;
  state: CulturalSystemState;
  setRegion: (region: string) => void;
  updatePreferences: (preferences: Partial<UserCulturalPreferences>) => void;
  reset: () => void;
  loading: boolean;
  error: string | null;
}

// Props para componentes adaptativos
export interface AdaptiveComponentProps {
  region: string;
  config: RegionalConfig;
  children?: React.ReactNode;
  fallback?: React.ReactNode;
}

// Configuración de temas dinámicos
export interface DynamicTheme {
  id: string;
  name: string;
  region: string;
  colors: ColorScheme;
  typography: TypographyConfig;
  spacing: SpacingConfig;
  borders: BorderConfig;
  shadows: ShadowConfig;
  animations: AnimationConfig;
}

export interface TypographyConfig {
  fontFamily: {
    primary: string;
    secondary: string;
    mono: string;
  };
  fontSize: {
    xs: string;
    sm: string;
    base: string;
    lg: string;
    xl: string;
    '2xl': string;
    '3xl': string;
    '4xl': string;
  };
  lineHeight: {
    tight: number;
    normal: number;
    relaxed: number;
  };
  fontWeight: {
    normal: number;
    medium: number;
    semibold: number;
    bold: number;
  };
}

export interface SpacingConfig {
  scale: number[];
  unit: 'px' | 'rem' | 'em' | 'vh' | 'vw';
  responsive: boolean;
}

export interface BorderConfig {
  width: {
    none: string;
    sm: string;
    base: string;
    md: string;
    lg: string;
    xl: string;
  };
  radius: {
    none: string;
    sm: string;
    base: string;
    md: string;
    lg: string;
    xl: string;
    full: string;
  };
  style: 'solid' | 'dashed' | 'dotted';
}

export interface ShadowConfig {
  none: string;
  sm: string;
  base: string;
  md: string;
  lg: string;
  xl: string;
  inner: string;
}

export interface AnimationConfig {
  duration: {
    fast: string;
    normal: string;
    slow: string;
  };
  easing: {
    easeIn: string;
    easeOut: string;
    easeInOut: string;
  };
  transform: boolean;
  opacity: boolean;
  scale: boolean;
}

// Configuración de horarios laborales extendida
export interface ExtendedWorkingHours extends WorkingHours {
  shifts: WorkShift[];
  holidays: RegionalHoliday[];
  breaks: WorkBreak[];
  flexTime: {
    start: string;
    end: string;
    core: {
      start: string;
      end: string;
    };
  };
}

export interface WorkShift {
  id: string;
  name: string;
  start: string;
  end: string;
  description: string;
}

export interface WorkBreak {
  id: string;
  type: 'lunch' | 'coffee' | 'rest' | 'personal';
  start: string;
  end: string;
  duration: number; // minutos
  required: boolean;
}

export interface RegionalHoliday extends PublicHoliday {
  businessImpact: 'full' | 'partial' | 'none';
  advanceNotice: number; // días
}

// Configuración de red neuronal cultural
export interface CulturalMLConfig {
  enabled: boolean;
  model: 'basic' | 'advanced' | 'custom';
  trainingData: string[];
  confidenceThreshold: number;
  retrainInterval: number; // días
}

export interface CulturalPrediction {
  region: string;
  confidence: number;
  factors: {
    timezone: number;
    language: number;
    currency: number;
    colors: number;
    symbols: number;
  };
}

// Eventos y métricas
export interface CulturalMetrics {
  regionChanges: number;
  userSatisfaction: number;
  performanceImpact: number;
  customizations: number;
  errorRate: number;
}

export interface CulturalAudit {
  timestamp: Date;
  region: string;
  action: string;
  duration: number;
  success: boolean;
  details?: any;
}
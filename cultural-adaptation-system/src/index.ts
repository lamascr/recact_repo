/**
 * Sistema de Adaptación Cultural por Región
 * 
 * Exportaciones principales del sistema para facilitar la integración
 */

// Servicios principales
export { CulturalSystemService, culturalSystem } from './services/CulturalSystemService';

// Tipos principales
export * from './types';

// Datos de configuración regional
export * from './data/regional-configs';

// Utilidades
export * from './utils/culturalUtils';

// Hooks de React
export {
  useCulturalSystem,
  useCulturalColors,
  useCulturalSymbols,
  useRegionalWorkingHours,
  useCulturalFormatting,
  useUserCulturalPreferences,
  useRegionDetection,
  useCulturalMetrics
} from './hooks/useCulturalSystem';

// Componentes React
export { default as RegionSelector } from './components/RegionSelector';
export { default as ColorPalette } from './components/ColorPalette';
export { default as WorkingHoursDisplay } from './components/WorkingHoursDisplay';
export { default as CulturalSystemDashboard } from './components/CulturalSystemDashboard';

// Ejemplos
export { default as CulturalAdaptationExample } from './examples/CulturalAdaptationExample';

// Configuración y utilidades de utilidad
export const CulturalSystem = {
  // Versión del sistema
  version: '1.0.0',
  
  // Crear instancia del servicio
  createService: () => CulturalSystemService.getInstance(),
  
  // Configuración por defecto
  defaultConfig: {
    enabledRegions: ['es-ES', 'en-US', 'zh-CN', 'ar-SA', 'ja-JP'],
    defaultRegion: 'es-ES',
    fallbackRegion: 'en-US',
    autoDetect: true,
    cacheEnabled: true,
    cacheExpiry: 60,
    debugMode: false
  },
  
  // Regiones disponibles
  availableRegions: [
    { id: 'es-ES', name: 'España', country: 'ES' },
    { id: 'en-US', name: 'Estados Unidos', country: 'US' },
    { id: 'zh-CN', name: 'China', country: 'CN' },
    { id: 'ar-SA', name: 'Arabia Saudí', country: 'SA' },
    { id: 'ja-JP', name: 'Japón', country: 'JP' }
  ],
  
  // Funciones de utilidad rápida
  utils: {
    // Verificar si una región es válida
    isValidRegion: (regionId: string): boolean => {
      const validRegions = ['es-ES', 'en-US', 'zh-CN', 'ar-SA', 'ja-JP'];
      return validRegions.includes(regionId);
    },
    
    // Obtener el país por región
    getCountryByRegion: (regionId: string): string => {
      const regionCountryMap: Record<string, string> = {
        'es-ES': 'ES',
        'en-US': 'US',
        'zh-CN': 'CN',
        'ar-SA': 'SA',
        'ja-JP': 'JP'
      };
      return regionCountryMap[regionId] || 'UN';
    },
    
    // Obtener bandera emoji por región
    getFlagEmoji: (regionId: string): string => {
      const flagMap: Record<string, string> = {
        'es-ES': '🇪🇸',
        'en-US': '🇺🇸',
        'zh-CN': '🇨🇳',
        'ar-SA': '🇸🇦',
        'ja-JP': '🇯🇵'
      };
      return flagMap[regionId] || '🌍';
    },
    
    // Verificar si un idioma es RTL
    isRTL: (regionId: string): boolean => {
      const rtlRegions = ['ar-SA', 'he-IL', 'fa-IR', 'ur-PK'];
      return rtlRegions.includes(regionId);
    }
  }
};

// Re-exportación de configuraciones para uso directo
export const regionalConfigs = require('./data/regional-configs').regionalConfigs;

// Instancia global del sistema (para uso simple)
export const system = CulturalSystemService.getInstance();

// Hook simplificado para casos de uso básicos
export const useSystem = () => {
  const { config, state, setRegion, loading, error } = useCulturalSystem();
  return {
    config,
    state,
    setRegion,
    loading,
    error,
    // Utilidades adicionales
    utils: CulturalSystem.utils,
    // Formato rápido
    format: {
      currency: (amount: number) => system.formatCurrency(amount),
      date: (date: Date) => system.formatDate(date),
      number: (num: number) => system.formatNumber(num)
    }
  };
};

// Función de inicialización rápida
export const initializeCulturalSystem = (config?: any) => {
  const system = CulturalSystemService.getInstance();
  if (config) {
    system.updateConfig(config);
  }
  return system;
};

// Función de cambio de región simplificada
export const changeRegion = async (regionId: string) => {
  const system = CulturalSystemService.getInstance();
  await system.setRegion(regionId);
  return system.getRegionConfig(regionId);
};

// Función para obtener configuración regional
export const getRegionalConfig = (regionId?: string) => {
  const system = CulturalSystemService.getInstance();
  return system.getRegionConfig(regionId);
};

// Función para verificar si es día laboral
export const isBusinessDay = (date?: Date, regionId?: string) => {
  const system = CulturalSystemService.getInstance();
  return system.isBusinessDay(date, regionId);
};

// Función para obtener el próximo día laboral
export const getNextBusinessDay = (regionId?: string) => {
  const system = CulturalSystemService.getInstance();
  return system.getNextBusinessDay(regionId);
};

// Información del sistema
export const getSystemInfo = () => {
  const system = CulturalSystemService.getInstance();
  return {
    version: CulturalSystem.version,
    currentRegion: system.getCurrentRegion(),
    availableRegions: CulturalSystem.availableRegions,
    config: system.getConfig(),
    metrics: system.getMetrics()
  };
};

export default CulturalSystem;
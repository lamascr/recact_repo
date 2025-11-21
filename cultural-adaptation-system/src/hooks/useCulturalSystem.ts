import { useState, useEffect, useCallback, useMemo } from 'react';
import { culturalSystem } from '../services/CulturalSystemService';
import {
  UseCulturalSystem,
  RegionalConfig,
  UserCulturalPreferences,
  CulturalSystemEvent
} from '../types';

// Hook principal del sistema de adaptación cultural
export const useCulturalSystem = (): UseCulturalSystem => {
  const [config, setConfig] = useState<RegionalConfig | null>(null);
  const [state, setState] = useState(culturalSystem.getInstance().getState());

  useEffect(() => {
    const system = culturalSystem.getInstance();
    const updateState = () => {
      setState(system.getState());
      setConfig(system.getRegionConfig());
    };

    // Configuración inicial
    updateState();

    // Listener para cambios de región
    const handleRegionChange = (event: CulturalSystemEvent) => {
      if (event.type === 'region-changed') {
        updateState();
      }
    };

    system.on('region-changed', handleRegionChange);
    system.on('config-changed', updateState);
    system.on('preferences-updated', updateState);

    return () => {
      system.off('region-changed', handleRegionChange);
      system.off('config-changed', updateState);
      system.off('preferences-updated', updateState);
    };
  }, []);

  const setRegion = useCallback(async (region: string) => {
    await culturalSystem.getInstance().setRegion(region);
  }, []);

  const updatePreferences = useCallback((preferences: Partial<UserCulturalPreferences>) => {
    culturalSystem.getInstance().updateUserPreferences(preferences);
  }, []);

  const reset = useCallback(() => {
    culturalSystem.getInstance().reset();
  }, []);

  return {
    config,
    state,
    setRegion,
    updatePreferences,
    reset,
    loading: state.isLoading,
    error: state.error || null
  };
};

// Hook para colores culturalmente adaptados
export const useCulturalColors = () => {
  const { config } = useCulturalSystem();

  const colors = useMemo(() => {
    if (!config) return {};

    return {
      primary: config.colorScheme.primary,
      secondary: config.colorScheme.secondary,
      accent: config.colorScheme.accent,
      success: config.colorScheme.success,
      warning: config.colorScheme.warning,
      error: config.colorScheme.error,
      neutral: config.colorScheme.neutral,
      cultural: {
        lucky: config.colorScheme.culturalColors.lucky,
        unlucky: config.colorScheme.culturalColors.unlucky,
        celebration: config.colorScheme.culturalColors.celebration,
        mourning: config.colorScheme.culturalColors.mourning
      },
      // Funciones para obtener colores adaptativos
      getColorByType: (type: 'positive' | 'negative' | 'neutral') => {
        if (!config.symbols.colors) return config.colorScheme.primary;
        
        const colorMap = {
          positive: config.symbols.colors.positive,
          negative: config.symbols.colors.negative,
          neutral: config.symbols.colors.neutral
        };
        
        return colorMap[type] || config.colorScheme.primary;
      },
      getAccessibleColor: (color: string, contrastLevel: 'high' | 'medium' | 'low') => {
        // Implementar lógica de accesibilidad basada en la configuración regional
        return color;
      }
    };
  }, [config]);

  return colors;
};

// Hook para símbolos culturales
export const useCulturalSymbols = () => {
  const { config } = useCulturalSystem();

  const symbols = useMemo(() => {
    if (!config) return null;

    return {
      numbers: {
        lucky: config.symbols.numbers.lucky,
        unlucky: config.symbols.numbers.unlucky,
        taboo: config.symbols.numbers.taboo,
        isLucky: (num: number) => config.symbols.numbers.lucky.includes(num),
        isUnlucky: (num: number) => config.symbols.numbers.unlucky.includes(num),
        isTaboo: (num: number) => config.symbols.numbers.taboo.includes(num)
      },
      colors: {
        positive: config.symbols.colors.positive,
        negative: config.symbols.colors.negative,
        neutral: config.symbols.colors.neutral,
        getPositiveColor: () => config.symbols.colors.positive[0] || config.colorScheme.primary,
        getNegativeColor: () => config.symbols.colors.negative[0] || config.colorScheme.error,
        getNeutralColor: () => config.symbols.colors.neutral[0] || config.colorScheme.secondary
      },
      patterns: config.symbols.patterns,
      iconography: {
        positive: config.symbols.iconography.positive,
        negative: config.symbols.iconography.negative,
        neutral: config.symbols.iconography.neutral,
        getPositiveIcon: () => config.symbols.iconography.positive[0] || 'star',
        getNegativeIcon: () => config.symbols.iconography.negative[0] || 'warning',
        getNeutralIcon: () => config.symbols.iconography.neutral[0] || 'circle'
      }
    };
  }, [config]);

  return symbols;
};

// Hook para horarios laborales regionales
export const useRegionalWorkingHours = () => {
  const { config } = useCulturalSystem();

  const workingHours = useMemo(() => {
    if (!config) return null;

    return {
      standard: config.workingHours.standard,
      extended: config.workingHours.extended,
      breakTime: config.workingHours.breakTime,
      overtime: config.workingHours.overtimeRules,
      // Funciones de utilidad
      isWorkingTime: (time?: Date) => {
        if (!time) time = new Date();
        const hour = time.getHours();
        const minute = time.getMinutes();
        const currentTime = hour + minute / 60;

        const startHour = parseInt(config.workingHours.standard.start.split(':')[0]);
        const startMinute = parseInt(config.workingHours.standard.start.split(':')[1]);
        const endHour = parseInt(config.workingHours.standard.end.split(':')[0]);
        const endMinute = parseInt(config.workingHours.standard.end.split(':')[1]);

        const startTime = startHour + startMinute / 60;
        const endTime = endHour + endMinute / 60;

        return currentTime >= startTime && currentTime <= endTime;
      },
      getWorkingStatus: (time?: Date) => {
        if (!time) time = new Date();
        
        if (!culturalSystem.getInstance().isBusinessDay(time)) {
          return { status: 'weekend', message: 'Fin de semana' };
        }

        const isWorking = workingHours?.isWorkingTime(time);
        
        if (isWorking) {
          return { status: 'working', message: 'Horario laboral' };
        }

        // Verificar si está en hora de descanso
        const breakStartHour = parseInt(config.workingHours.breakTime.start.split(':')[0]);
        const breakStartMinute = parseInt(config.workingHours.breakTime.start.split(':')[1]);
        const breakEndHour = parseInt(config.workingHours.breakTime.end.split(':')[0]);
        const breakEndMinute = parseInt(config.workingHours.breakTime.end.split(':')[1]);

        const breakStartTime = breakStartHour + breakStartMinute / 60;
        const breakEndTime = breakEndHour + breakEndMinute / 60;
        const currentTime = time.getHours() + time.getMinutes() / 60;

        if (currentTime >= breakStartTime && currentTime <= breakEndTime) {
          return { status: 'break', message: 'Hora de descanso' };
        }

        return { status: 'off-work', message: 'Fuera del horario laboral' };
      }
    };
  }, [config]);

  return workingHours;
};

// Hook para formateo cultural
export const useCulturalFormatting = () => {
  const { config } = useCulturalSystem();

  const formatters = useMemo(() => {
    if (!config) return {};

    return {
      formatCurrency: (amount: number) => {
        return culturalSystem.getInstance().formatCurrency(amount);
      },
      formatDate: (date: Date | string | number) => {
        const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
        return culturalSystem.getInstance().formatDate(dateObj);
      },
      formatNumber: (number: number) => {
        return culturalSystem.getInstance().formatNumber(number);
      },
      formatTime: (date: Date | string | number) => {
        const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
        return new Intl.DateTimeFormat(config.locale, {
          hour: '2-digit',
          minute: '2-digit',
          hour12: config.timeFormat === '12h'
        }).format(dateObj);
      },
      getRelativeTime: (date: Date | string | number) => {
        const dateObj = typeof date === 'string' || typeof date === 'number' ? new Date(date) : date;
        return new Intl.RelativeTimeFormat(config.locale, { numeric: 'auto' })
          .format(Math.round((dateObj.getTime() - Date.now()) / (1000 * 60 * 60 * 24)), 'day');
      }
    };
  }, [config]);

  return formatters;
};

// Hook para preferencias culturales del usuario
export const useUserCulturalPreferences = () => {
  const { updatePreferences } = useCulturalSystem();
  const [preferences, setPreferences] = useState<UserCulturalPreferences | null>(null);

  useEffect(() => {
    const system = culturalSystem.getInstance();
    setPreferences(system.getUserPreferences());
  }, []);

  const savePreferences = useCallback((newPreferences: Partial<UserCulturalPreferences>) => {
    updatePreferences(newPreferences);
    setPreferences(prev => prev ? { ...prev, ...newPreferences } : newPreferences as UserCulturalPreferences);
  }, [updatePreferences]);

  const resetPreferences = useCallback(() => {
    culturalSystem.getInstance().updateUserPreferences({
      preferredRegion: culturalSystem.getInstance().getCurrentRegion(),
      favoriteColors: [],
      preferredLanguage: 'es',
      accessibilitySettings: {
        highContrast: false,
        largeFonts: false,
        reducedMotion: false,
        screenReader: false,
        colorBlindness: {
          type: null,
          enhancedColors: false
        }
      },
      customOverrides: {}
    });
    setPreferences(null);
  }, []);

  return {
    preferences,
    savePreferences,
    resetPreferences
  };
};

// Hook para detección automática de región
export const useRegionDetection = () => {
  const { setRegion, state } = useCulturalSystem();

  const detectAndSet = useCallback(async () => {
    try {
      // Simular detección (en un caso real, esto podría usar geolocalización, IP, etc.)
      const browserLang = navigator.language;
      const detectedRegion = browserLang.includes('es') ? 'es-ES' : 'en-US';
      
      if (detectedRegion !== state.currentRegion) {
        await setRegion(detectedRegion);
        return detectedRegion;
      }
    } catch (error) {
      console.warn('Error en detección de región:', error);
    }
    
    return state.currentRegion;
  }, [setRegion, state.currentRegion]);

  return {
    detectedRegion: state.detectedRegion,
    isAutoDetected: !!state.detectedRegion,
    detectAndSet
  };
};

// Hook para métricas del sistema
export const useCulturalMetrics = () => {
  const [metrics, setMetrics] = useState(culturalSystem.getInstance().getMetrics());
  const [auditLog, setAuditLog] = useState(culturalSystem.getInstance().getAuditLog());

  useEffect(() => {
    const system = culturalSystem.getInstance();
    
    const updateMetrics = () => {
      setMetrics(system.getMetrics());
      setAuditLog(system.getAuditLog());
    };

    const events = ['region-changed', 'preferences-updated', 'error', 'config-changed'];
    events.forEach(event => {
      system.on(event, updateMetrics);
    });

    return () => {
      events.forEach(event => {
        system.off(event, updateMetrics);
      });
    };
  }, []);

  return {
    metrics,
    auditLog,
    getRegionChanges: () => metrics.regionChanges,
    getUserSatisfaction: () => metrics.userSatisfaction,
    getErrorRate: () => metrics.errorRate
  };
};
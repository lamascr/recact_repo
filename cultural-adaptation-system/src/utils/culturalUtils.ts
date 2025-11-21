import { RegionalConfig } from '../types';
import { regionalConfigs } from '../data/regional-configs';

/**
 * Utilidades para el sistema de adaptación cultural
 */

/**
 * Verifica si un color es culturalmente apropiado para una región específica
 */
export const isCulturallyAppropriateColor = (
  color: string,
  regionId: string,
  context: 'positive' | 'negative' | 'neutral' = 'neutral'
): boolean => {
  const config = regionalConfigs[regionId];
  if (!config) return true;

  const appropriateColors = config.symbols.colors[context] || [];
  return appropriateColors.includes(color.toLowerCase());
};

/**
 * Obtiene el número más apropiado culturalmente de una lista
 */
export const getCulturallyAppropriateNumber = (
  numbers: number[],
  regionId: string,
  preference: 'lucky' | 'neutral' | 'avoid-unlucky' = 'neutral'
): number | null => {
  const config = regionalConfigs[regionId];
  if (!config) return numbers[0] || null;

  const { lucky, unlucky } = config.symbols.numbers;

  switch (preference) {
    case 'lucky':
      const luckyNumbers = numbers.filter(n => lucky.includes(n));
      return luckyNumbers.length > 0 ? luckyNumbers[0] : null;

    case 'avoid-unlucky':
      const safeNumbers = numbers.filter(n => !unlucky.includes(n));
      return safeNumbers.length > 0 ? safeNumbers[0] : null;

    default:
      return numbers[0] || null;
  }
};

/**
 * Calcula si una fecha es apropiada para actividades importantes
 */
export const isCulturallyAppropriateDate = (
  date: Date,
  regionId: string,
  activity: 'business' | 'celebration' | 'important-decision'
): boolean => {
  const config = regionalConfigs[regionId];
  if (!config) return true;

  // Verificar si es día laboral
  const dayOfWeek = date.getDay();
  const isBusinessDay = config.businessConfig.businessDays.includes(dayOfWeek);
  
  // Verificar si es fin de semana en regiones que lo consideran inapropiado
  const weekendDays = [0, 6]; // Domingo y Sábado
  const isWeekend = weekendDays.includes(dayOfWeek);
  
  // Verificar números desafortunados en la fecha
  const day = date.getDate();
  const hasUnluckyNumber = config.symbols.numbers.unlucky.includes(day);

  switch (activity) {
    case 'business':
      return isBusinessDay && !hasUnluckyNumber;
    
    case 'celebration':
      return !hasUnluckyNumber;
    
    case 'important-decision':
      return isBusinessDay && !hasUnluckyNumber && !isWeekend;
    
    default:
      return true;
  }
};

/**
 * Obtiene el mejor horario para una reunión basado en preferencias culturales
 */
export const getOptimalMeetingTime = (
  date: Date,
  regionId: string,
  duration: number = 60
): Date => {
  const config = regionalConfigs[regionId];
  if (!config) return date;

  const workingHours = config.workingHours.standard;
  const breakTime = config.workingHours.breakTime;
  
  // Crear una nueva fecha con la hora de inicio
  const meetingDate = new Date(date);
  
  // Configurar hora de inicio del horario laboral
  const [startHour, startMinute] = workingHours.start.split(':').map(Number);
  meetingDate.setHours(startHour, startMinute, 0, 0);
  
  // Evitar horarios de descanso
  const [breakStartHour] = breakTime.start.split(':').map(Number);
  if (meetingDate.getHours() >= breakStartHour) {
    // Mover después del descanso
    const [breakEndHour, breakEndMinute] = breakTime.end.split(':').map(Number);
    meetingDate.setHours(breakEndHour, breakEndMinute, 0, 0);
  }
  
  return meetingDate;
};

/**
 * Formatea un número de teléfono según la región
 */
export const formatPhoneNumber = (
  phoneNumber: string,
  regionId: string
): string => {
  const config = regionalConfigs[regionId];
  if (!config) return phoneNumber;

  // Formateo básico por región (se puede expandir)
  const formatters: Record<string, (phone: string) => string> = {
    'es-ES': (phone) => {
      // Formato español: +34 123 456 789
      const cleaned = phone.replace(/\D/g, '');
      if (cleaned.startsWith('34')) {
        return `+34 ${cleaned.slice(2, 5)} ${cleaned.slice(5, 8)} ${cleaned.slice(8)}`;
      }
      return phone;
    },
    'en-US': (phone) => {
      // Formato estadounidense: (123) 456-7890
      const cleaned = phone.replace(/\D/g, '');
      if (cleaned.length === 10) {
        return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
      }
      return phone;
    },
    'zh-CN': (phone) => {
      // Formato chino: +86 138 0013 8000
      const cleaned = phone.replace(/\D/g, '');
      if (cleaned.startsWith('86')) {
        return `+86 ${cleaned.slice(2, 5)} ${cleaned.slice(5, 9)} ${cleaned.slice(9)}`;
      }
      return phone;
    }
  };

  const formatter = formatters[regionId];
  return formatter ? formatter(phoneNumber) : phoneNumber;
};

/**
 * Obtiene el saludo apropiado según la cultura
 */
export const getCulturalGreeting = (
  timeOfDay: 'morning' | 'afternoon' | 'evening' | 'night',
  regionId: string,
  formality: 'formal' | 'casual' = 'formal'
): string => {
  const config = regionalConfigs[regionId];
  if (!config) {
    const greetings = {
      formal: {
        morning: 'Buenos días',
        afternoon: 'Buenas tardes',
        evening: 'Buenas tardes',
        night: 'Buenas noches'
      },
      casual: {
        morning: '¡Hola!',
        afternoon: '¡Hola!',
        evening: '¡Hola!',
        night: '¡Hola!'
      }
    };
    return greetings[formality][timeOfDay];
  }

  // Saludos culturalmente específicos
  const culturalGreetings: Record<string, Record<string, Record<string, string>>> = {
    'es-ES': {
      formal: {
        morning: 'Buenos días',
        afternoon: 'Buenas tardes',
        evening: 'Buenas tardes',
        night: 'Buenas noches'
      },
      casual: {
        morning: '¡Hola! ¿Qué tal?',
        afternoon: '¡Hola! ¿Cómo estás?',
        evening: '¡Hola! ¿Todo bien?',
        night: '¡Buenas noches!'
      }
    },
    'ja-JP': {
      formal: {
        morning: 'おはようございます',
        afternoon: 'こんにちは',
        evening: 'こんばんは',
        night: 'おやすみなさい'
      },
      casual: {
        morning: 'おはよう',
        afternoon: 'やあ',
        evening: 'やあ',
        night: 'おやすみ'
      }
    },
    'zh-CN': {
      formal: {
        morning: '早上好',
        afternoon: '下午好',
        evening: '晚上好',
        night: '晚安'
      },
      casual: {
        morning: '嗨',
        afternoon: '嗨',
        evening: '嗨',
        night: '晚安'
      }
    },
    'ar-SA': {
      formal: {
        morning: 'صباح الخير',
        afternoon: 'مساء الخير',
        evening: 'مساء الخير',
        night: 'تصبح على خير'
      },
      casual: {
        morning: 'أهلاً',
        afternoon: 'أهلاً',
        evening: 'أهلاً',
        night: 'تصبح على خير'
      }
    }
  };

  const greetings = culturalGreetings[regionId] || culturalGreetings['es-ES'];
  return greetings[formality]?.[timeOfDay] || greetings.formal.morning;
};

/**
 * Valida si una acción es culturalmente apropiada
 */
export const validateCulturalAppropriateness = (
  action: string,
  regionId: string,
  context?: any
): { appropriate: boolean; reason?: string; suggestions?: string[] } => {
  const config = regionalConfigs[regionId];
  if (!config) return { appropriate: true };

  const suggestions: string[] = [];

  switch (action) {
    case 'business-meeting':
      const dayOfWeek = new Date().getDay();
      if (!config.businessConfig.businessDays.includes(dayOfWeek)) {
        return {
          appropriate: false,
          reason: 'Las reuniones de negocios no son apropiadas en días no laborables',
          suggestions: ['Programar para un día laborable', 'Considerar una videollamada']
        };
      }
      break;

    case 'color-choice':
      if (context?.color && context?.type) {
        const isAppropriate = isCulturallyAppropriateColor(
          context.color,
          regionId,
          context.type
        );
        if (!isAppropriate) {
          return {
            appropriate: false,
            reason: `El color ${context.color} puede no ser apropiado para contextos ${context.type}`,
            suggestions: [
              'Consultar la paleta cultural de la región',
              'Usar colores neutrales como alternativa'
            ]
          };
        }
      }
      break;

    case 'number-choice':
      if (context?.number) {
        const config = regionalConfigs[regionId];
        if (config?.symbols.numbers.unlucky.includes(context.number)) {
          return {
            appropriate: false,
            reason: `El número ${context.number} es considerado desafortunado en esta región`,
            suggestions: [
              `Considerar números afortunados: ${config.symbols.numbers.lucky.join(', ')}`,
              'Usar números neutrales como alternativa'
            ]
          };
        }
      }
      break;

    case 'gift-giving':
      // Validaciones específicas para regalos según la cultura
      if (context?.gift) {
        // Ejemplo: evitar ciertos colores o números en regalos
        if (context.gift.color && !isCulturallyAppropriateColor(context.gift.color, regionId, 'positive')) {
          suggestions.push('Considerar usar colores con connotaciones positivas en esta cultura');
        }
      }
      break;
  }

  return {
    appropriate: suggestions.length === 0,
    suggestions: suggestions.length > 0 ? suggestions : undefined
  };
};

/**
 * Obtiene métricas de rendimiento cultural
 */
export const getCulturalPerformanceMetrics = (
  regionId: string,
  actions: Array<{ action: string; timestamp: Date; success: boolean }>
) => {
  const config = regionalConfigs[regionId];
  if (!config) return null;

  const totalActions = actions.length;
  const successfulActions = actions.filter(a => a.success).length;
  const failedActions = totalActions - successfulActions;

  // Calcular métricas específicas por cultura
  const metrics = {
    totalActions,
    successRate: totalActions > 0 ? (successfulActions / totalActions) * 100 : 0,
    failureRate: totalActions > 0 ? (failedActions / totalActions) * 100 : 0,
    culturalAdaptationScore: calculateCulturalAdaptationScore(actions, regionId),
    recommendations: getCulturalRecommendations(actions, regionId)
  };

  return metrics;
};

/**
 * Calcula un puntaje de adaptación cultural
 */
const calculateCulturalAdaptationScore = (
  actions: Array<{ action: string; success: boolean }>,
  regionId: string
): number => {
  let score = 0;
  let totalScore = 0;

  actions.forEach(action => {
    const validation = validateCulturalAppropriateness(action.action, regionId);
    totalScore += 10; // Puntaje máximo por acción

    if (action.success && validation.appropriate) {
      score += 10; // Acción exitosa y culturalmente apropiada
    } else if (action.success) {
      score += 7; // Acción exitosa pero no culturalmente óptima
    } else {
      score += 2; // Acción fallida
    }
  });

  return totalScore > 0 ? Math.round((score / totalScore) * 100) : 0;
};

/**
 * Obtiene recomendaciones basadas en el análisis cultural
 */
const getCulturalRecommendations = (
  actions: Array<{ action: string; success: boolean }>,
  regionId: string
): string[] => {
  const recommendations: string[] = [];
  const config = regionalConfigs[regionId];

  if (!config) return recommendations;

  const failedActions = actions.filter(a => !a.success);
  const culturallyInappropriateActions = actions.filter(a => 
    !validateCulturalAppropriateness(a.action, regionId).appropriate
  );

  if (failedActions.length > actions.length * 0.3) {
    recommendations.push('Considere revisar la estrategia de adaptación cultural');
  }

  if (culturallyInappropriateActions.length > 0) {
    recommendations.push('Algunas acciones no son culturalmente apropiadas para esta región');
  }

  // Recomendaciones específicas por cultura
  switch (regionId) {
    case 'zh-CN':
      recommendations.push('Considere usar colores rojos para ocasiones importantes');
      recommendations.push('Evite el número 4 en precios y fechas importantes');
      break;
    case 'ar-SA':
      recommendations.push('Considere los horarios de oración en la programación');
      recommendations.push('Use texto de derecha a izquierda cuando sea apropiado');
      break;
    case 'ja-JP':
      recommendations.push('Considere la importancia de la puntualidad en esta cultura');
      recommendations.push('Use presentaciones formales para reuniones de negocios');
      break;
  }

  return recommendations;
};

/**
 * Exporta configuraciones culturales para análisis
 */
export const exportCulturalConfig = (regionId: string) => {
  const config = regionalConfigs[regionId];
  if (!config) return null;

  return {
    region: config.name,
    id: config.id,
    currency: config.currency,
    timezone: config.timezone,
    workingHours: config.workingHours,
    culturalPreferences: config.culturalPreferences,
    symbols: config.symbols,
    businessConfig: config.businessConfig,
    colors: config.colorScheme,
    exportedAt: new Date().toISOString()
  };
};

/**
 * Compara dos configuraciones culturales
 */
export const compareCulturalConfigs = (
  regionId1: string,
  regionId2: string
) => {
  const config1 = regionalConfigs[regionId1];
  const config2 = regionalConfigs[regionId2];

  if (!config1 || !config2) return null;

  return {
    regions: [config1.name, config2.name],
    similarities: {
      currency: config1.currency === config2.currency,
      timezone: config1.timezone === config2.timezone,
      timeFormat: config1.timeFormat === config2.timeFormat,
      businessDays: JSON.stringify(config1.businessConfig.businessDays) === 
                   JSON.stringify(config2.businessConfig.businessDays)
    },
    differences: {
      currency: config1.currency !== config2.currency,
      timezone: config1.timezone !== config2.timezone,
      businessStyle: config1.businessConfig.businessStyle !== config2.businessConfig.businessStyle,
      communicationStyle: config1.businessConfig.communicationStyle !== config2.businessConfig.communicationStyle
    },
    compatibilityScore: calculateCompatibilityScore(config1, config2)
  };
};

/**
 * Calcula un puntaje de compatibilidad entre dos culturas
 */
const calculateCompatibilityScore = (config1: RegionalConfig, config2: RegionalConfig): number => {
  let score = 0;
  let maxScore = 0;

  // Factores de compatibilidad
  const factors = [
    { key: 'currency', weight: 20 },
    { key: 'businessStyle', weight: 15 },
    { key: 'communicationStyle', weight: 15 },
    { key: 'timeFormat', weight: 10 },
    { key: 'firstDayOfWeek', weight: 10 },
    { key: 'hierarchyLevel', weight: 15 },
    { key: 'individualismLevel', weight: 15 }
  ];

  factors.forEach(factor => {
    maxScore += factor.weight;
    
    switch (factor.key) {
      case 'currency':
        if (config1.currency === config2.currency) score += factor.weight;
        break;
      case 'businessStyle':
        if (config1.businessConfig.businessStyle === config2.businessConfig.businessStyle) {
          score += factor.weight;
        } else if (
          (config1.businessConfig.businessStyle === 'formal' && config2.businessConfig.businessStyle === 'mixed') ||
          (config1.businessConfig.businessStyle === 'mixed' && config2.businessConfig.businessStyle === 'formal')
        ) {
          score += factor.weight * 0.7; // Parcialmente compatible
        }
        break;
      case 'communicationStyle':
        if (config1.businessConfig.communicationStyle === config2.businessConfig.communicationStyle) {
          score += factor.weight;
        }
        break;
      case 'timeFormat':
        if (config1.timeFormat === config2.timeFormat) score += factor.weight;
        break;
      case 'firstDayOfWeek':
        if (config1.firstDayOfWeek === config2.firstDayOfWeek) score += factor.weight;
        break;
      case 'hierarchyLevel':
        if (config1.culturalPreferences.hierarchyLevel === config2.culturalPreferences.hierarchyLevel) {
          score += factor.weight;
        } else if (
          Math.abs(config1.culturalPreferences.hierarchyLevel.length - config2.culturalPreferences.hierarchyLevel.length) <= 1
        ) {
          score += factor.weight * 0.7;
        }
        break;
      case 'individualismLevel':
        if (config1.culturalPreferences.individualismLevel === config2.culturalPreferences.individualismLevel) {
          score += factor.weight;
        }
        break;
    }
  });

  return Math.round((score / maxScore) * 100);
};
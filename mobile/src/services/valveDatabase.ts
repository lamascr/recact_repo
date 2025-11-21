import { supabase } from './supabase';
import { Valve, ValveSpecifications, ValveVisualProperties } from '../types';

export interface ValveSearchCriteria {
  type?: string;
  material?: string;
  diameter?: { min: number; max: number };
  pressure_rating?: number;
  temperature_range?: string;
  manufacturer?: string;
  model?: string;
  brand?: string;
  visualProperties?: ValveVisualProperties;
  location?: string;
  status?: string;
}

export interface ValveMatch {
  valve: Valve;
  matchScore: number;
  matchDetails: {
    type: number;
    material: number;
    dimensions: number;
    visual: number;
    location: number;
  };
}

class ValveDatabaseService {
  // Búsqueda avanzada por especificaciones
  async searchValveBySpecifications(criteria: Partial<ValveSpecifications>): Promise<ValveMatch | null> {
    try {
      let query = supabase
        .from('valves')
        .select('*');

      // Aplicar filtros
      if (criteria.type) {
        query = query.ilike('type', `%${criteria.type}%`);
      }

      if (criteria.material) {
        query = query.ilike('specifications->>material', `%${criteria.material}%`);
      }

      if (criteria.diameter) {
        const { min, max } = criteria.diameter;
        query = query.gte('specifications->>diameter', min)
                    .lte('specifications->>diameter', max);
      }

      if (criteria.pressure_rating) {
        query = query.gte('specifications->>pressure_rating', criteria.pressure_rating);
      }

      if (criteria.temperature_range) {
        query = query.ilike('specifications->>temperature_range', `%${criteria.temperature_range}%`);
      }

      if (criteria.manufacturer) {
        query = query.ilike('manufacturer', `%${criteria.manufacturer}%`);
      }

      if (criteria.model) {
        query = query.ilike('model', `%${criteria.model}%`);
      }

      if (criteria.brand) {
        query = query.ilike('specifications->>brand', `%${criteria.brand}%`);
      }

      const { data, error } = await query;

      if (error) {
        console.error('Error en búsqueda de válvulas:', error);
        throw error;
      }

      if (!data || data.length === 0) {
        return null;
      }

      // Calcular score de coincidencia
      const bestMatch = this.calculateMatchScore(data[0], criteria);
      return bestMatch;

    } catch (error) {
      console.error('Error buscando válvula por especificaciones:', error);
      throw error;
    }
  }

  // Búsqueda por propiedades visuales detectadas
  async searchValveByVisualProperties(visualProps: ValveVisualProperties): Promise<ValveMatch | null> {
    try {
      // Mapear propiedades visuales a especificaciones técnicas
      const mappedSpecs = this.mapVisualToSpecs(visualProps);
      
      return await this.searchValveBySpecifications(mappedSpecs);
    } catch (error) {
      console.error('Error en búsqueda visual:', error);
      throw error;
    }
  }

  // Búsqueda por código QR
  async searchValveByQRCode(qrCode: string): Promise<Valve | null> {
    try {
      const { data, error } = await supabase
        .from('valves')
        .select('*')
        .eq('qr_code', qrCode)
        .single();

      if (error && error.code !== 'PGRST116') { // PGRST116 = no rows found
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Error buscando válvula por QR:', error);
      throw error;
    }
  }

  // Búsqueda por código de barras
  async searchValveByBarcode(barcode: string): Promise<Valve | null> {
    try {
      const { data, error } = await supabase
        .from('valves')
        .select('*')
        .eq('barcode', barcode)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw error;
      }

      return data;
    } catch (error) {
      console.error('Error buscando válvula por código de barras:', error);
      throw error;
    }
  }

  // Búsqueda combinada por múltiples criterios
  async searchValvesAdvanced(criteria: ValveSearchCriteria, limit: number = 10): Promise<ValveMatch[]> {
    try {
      let query = supabase
        .from('valves')
        .select('*');

      // Filtros básicos
      if (criteria.type) {
        query = query.ilike('type', `%${criteria.type}%`);
      }

      if (criteria.manufacturer) {
        query = query.ilike('manufacturer', `%${criteria.manufacturer}%`);
      }

      if (criteria.status) {
        query = query.eq('status', criteria.status);
      }

      if (criteria.location) {
        query = query.ilike('location->>building', `%${criteria.location}%`);
      }

      const { data, error } = await query.limit(limit * 3); // Obtener más resultados para calcular scores

      if (error) {
        throw error;
      }

      if (!data || data.length === 0) {
        return [];
      }

      // Calcular scores y ordenar
      const matches = data.map(valve => this.calculateValveMatch(valve, criteria))
                         .filter(match => match.matchScore > 0.3) // Filtrar coincidencias muy bajas
                         .sort((a, b) => b.matchScore - a.matchScore)
                         .slice(0, limit);

      return matches;

    } catch (error) {
      console.error('Error en búsqueda avanzada:', error);
      throw error;
    }
  }

  // Mapear propiedades visuales a especificaciones técnicas
  private mapVisualToSpecs(visualProps: ValveVisualProperties): Partial<ValveSpecifications> {
    const specs: Partial<ValveSpecifications> = {};

    // Determinar tipo basado en forma
    if (visualProps.shape.includes('sphere') || visualProps.shape.includes('ball')) {
      specs.type = 'ball';
    } else if (visualProps.shape.includes('disc') || visualProps.shape.includes('plate')) {
      specs.type = 'butterfly';
    } else if (visualProps.shape.includes('gate')) {
      specs.type = 'gate';
    } else if (visualProps.shape.includes('globe')) {
      specs.type = 'globe';
    }

    // Determinar material basado en color y textura
    if (visualProps.color) {
      const color = visualProps.color.toLowerCase();
      if (color.includes('silver') || color.includes('metallic') || color.includes('steel')) {
        specs.material = 'steel';
      } else if (color.includes('black') || color.includes('dark')) {
        specs.material = 'iron';
      } else if (color.includes('bronze') || color.includes('copper')) {
        specs.material = 'bronze';
      } else if (color.includes('white') || color.includes('light')) {
        specs.material = 'brass';
      }
    }

    // Estimar diámetro basado en tamaño aproximado
    if (visualProps.approximateSize) {
      const size = visualProps.approximateSize;
      if (size < 0.05) {
        specs.diameter = { min: 15, max: 25 };
      } else if (size < 0.1) {
        specs.diameter = { min: 25, max: 50 };
      } else if (size < 0.2) {
        specs.diameter = { min: 50, max: 100 };
      } else {
        specs.diameter = { min: 100, max: 300 };
      }
    }

    // Estimar presión basada en tamaño y material
    if (specs.diameter && specs.material) {
      const diameter = specs.diameter.min;
      const material = specs.material;
      
      if (material === 'steel') {
        specs.pressure_rating = Math.min(40, diameter / 2);
      } else if (material === 'iron') {
        specs.pressure_rating = Math.min(25, diameter / 3);
      } else if (material === 'bronze' || material === 'brass') {
        specs.pressure_rating = Math.min(16, diameter / 4);
      } else {
        specs.pressure_rating = 10;
      }
    }

    // Estimar rango de temperatura
    if (visualProps.operatingConditions?.temperature) {
      const temp = visualProps.operatingConditions.temperature;
      if (temp < 50) {
        specs.temperature_range = '-10°C a 80°C';
      } else if (temp < 150) {
        specs.temperature_range = '0°C a 150°C';
      } else if (temp < 300) {
        specs.temperature_range = '-50°C a 300°C';
      } else {
        specs.temperature_range = '-100°C a 500°C';
      }
    }

    return specs;
  }

  // Calcular score de coincidencia
  private calculateMatchScore(valve: Valve, criteria: Partial<ValveSpecifications>): ValveMatch {
    let totalScore = 0;
    const maxScore = 5; // Total de criterios evaluados
    const details = {
      type: 0,
      material: 0,
      dimensions: 0,
      visual: 0,
      location: 0
    };

    // Coincidencia de tipo
    if (criteria.type && valve.type) {
      const typeMatch = valve.type.toLowerCase().includes(criteria.type.toLowerCase()) ? 1 : 0;
      details.type = typeMatch;
      totalScore += typeMatch;
    }

    // Coincidencia de material
    if (criteria.material && valve.specifications) {
      const valveMaterial = (valve.specifications as any).material;
      if (valveMaterial) {
        const materialMatch = valveMaterial.toLowerCase().includes(criteria.material.toLowerCase()) ? 1 : 0;
        details.material = materialMatch;
        totalScore += materialMatch;
      }
    }

    // Coincidencia de dimensiones
    if (criteria.diameter && valve.specifications) {
      const valveDiameter = (valve.specifications as any).diameter;
      if (valveDiameter && valveDiameter >= criteria.diameter.min && valveDiameter <= criteria.diameter.max) {
        details.dimensions = 1;
        totalScore += 1;
      }
    }

    // Coincidencia de rango de temperatura
    if (criteria.temperature_range && valve.specifications) {
      const valveTemp = (valve.specifications as any).temperature_range;
      if (valveTemp && valveTemp.includes(criteria.temperature_range.split(' ')[0])) {
        details.visual = 1;
        totalScore += 1;
      }
    }

    // Coincidencia de presión
    if (criteria.pressure_rating && valve.specifications) {
      const valvePressure = (valve.specifications as any).pressure_rating;
      if (valvePressure && valvePressure >= criteria.pressure_rating) {
        details.visual += 0.5;
        totalScore += 0.5;
      }
    }

    return {
      valve,
      matchScore: totalScore / maxScore,
      matchDetails: details
    };
  }

  // Calcular match específico para búsqueda avanzada
  private calculateValveMatch(valve: Valve, criteria: ValveSearchCriteria): ValveMatch {
    let totalScore = 0;
    let maxScore = 0;
    const details = {
      type: 0,
      material: 0,
      dimensions: 0,
      visual: 0,
      location: 0
    };

    // Evaluar tipo
    if (criteria.type) {
      maxScore += 1;
      if (valve.type.toLowerCase().includes(criteria.type.toLowerCase())) {
        details.type = 1;
        totalScore += 1;
      }
    }

    // Evaluar material
    if (criteria.material && valve.specifications) {
      maxScore += 1;
      const valveMaterial = (valve.specifications as any).material;
      if (valveMaterial && valveMaterial.toLowerCase().includes(criteria.material.toLowerCase())) {
        details.material = 1;
        totalScore += 1;
      }
    }

    // Evaluar diámetro
    if (criteria.diameter && valve.specifications) {
      maxScore += 1;
      const valveDiameter = (valve.specifications as any).diameter;
      if (valveDiameter && valveDiameter >= criteria.diameter.min && valveDiameter <= criteria.diameter.max) {
        details.dimensions = 1;
        totalScore += 1;
      }
    }

    // Evaluar fabricante
    if (criteria.manufacturer) {
      maxScore += 1;
      if (valve.manufacturer && valve.manufacturer.toLowerCase().includes(criteria.manufacturer.toLowerCase())) {
        details.visual = 1;
        totalScore += 1;
      }
    }

    // Evaluar ubicación
    if (criteria.location && valve.location) {
      maxScore += 1;
      const valveLocation = valve.location as any;
      if (valveLocation.building && valveLocation.building.toLowerCase().includes(criteria.location.toLowerCase())) {
        details.location = 1;
        totalScore += 1;
      }
    }

    return {
      valve,
      matchScore: maxScore > 0 ? totalScore / maxScore : 0,
      matchDetails: details
    };
  }

  // Obtener historial de detecciones AR
  async getARDetectionHistory(userId: string): Promise<any[]> {
    try {
      const { data, error } = await supabase
        .from('ar_detections')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
        .limit(50);

      if (error) {
        throw error;
      }

      return data || [];
    } catch (error) {
      console.error('Error obteniendo historial AR:', error);
      throw error;
    }
  }

  // Registrar nueva detección AR
  async recordARDetection(userId: string, valveId: string, detectionData: any): Promise<void> {
    try {
      const { error } = await supabase
        .from('ar_detections')
        .insert({
          user_id: userId,
          valve_id: valveId,
          detection_data: detectionData,
          confidence_score: detectionData.confidence || 0.8,
          created_at: new Date().toISOString(),
        });

      if (error) {
        throw error;
      }
    } catch (error) {
      console.error('Error registrando detección AR:', error);
      throw error;
    }
  }

  // Obtener estadísticas de detecciones
  async getARDetectionStats(userId: string): Promise<any> {
    try {
      const { data, error } = await supabase
        .from('ar_detections')
        .select('detection_type, confidence_score, created_at')
        .eq('user_id', userId);

      if (error) {
        throw error;
      }

      // Procesar estadísticas
      const stats = {
        totalDetections: data?.length || 0,
        avgConfidence: 0,
        byType: {
          qr: 0,
          barcode: 0,
          ar: 0
        },
        byDay: {} as { [key: string]: number }
      };

      if (data && data.length > 0) {
        stats.avgConfidence = data.reduce((sum, detection) => sum + detection.confidence_score, 0) / data.length;
        
        data.forEach(detection => {
          // Contar por tipo
          const type = detection.detection_type || 'unknown';
          if (stats.byType[type as keyof typeof stats.byType] !== undefined) {
            stats.byType[type as keyof typeof stats.byType]++;
          }

          // Contar por día
          const day = new Date(detection.created_at).toDateString();
          stats.byDay[day] = (stats.byDay[day] || 0) + 1;
        });
      }

      return stats;
    } catch (error) {
      console.error('Error obteniendo estadísticas AR:', error);
      throw error;
    }
  }
}

export const valveDatabaseService = new ValveDatabaseService();
export default valveDatabaseService;
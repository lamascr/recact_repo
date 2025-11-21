import { LatencyMeasurement, NetworkCondition, PerformanceMetrics, RegionalMetrics, LatencyTrend } from '../types';
import { measureLatency, calculateLatencyStats, detectLatencyAnomalies, runSpeedTest } from '../utils/networkUtils';
import { getAllRegions, simulateNetworkConditions } from '../utils/geoUtils';

export class LatencyAnalyzer {
  private measurements: Map<string, LatencyMeasurement[]> = new Map();
  private conditions: Map<string, NetworkCondition> = new Map();
  private lastAnalysis: Map<string, Date> = new Map();
  private analysisInterval: number = 30000; // 30 segundos
  private isAnalyzing: boolean = false;
  private callbacks: {
    onNewMeasurement?: (measurement: LatencyMeasurement) => void;
    onAnomalyDetected?: (anomalies: LatencyMeasurement[]) => void;
    onConditionChange?: (condition: NetworkCondition) => void;
    onAnalysisComplete?: (metrics: PerformanceMetrics) => void;
  } = {};

  constructor() {
    this.initializeRegions();
  }

  /**
   * Inicializa las mediciones para todas las regiones
   */
  private async initializeRegions() {
    const regions = getAllRegions();
    
    for (const region of regions) {
      await this.startRegionMonitoring(region.id);
    }
  }

  /**
   * Inicia el monitoreo de una región específica
   */
  async startRegionMonitoring(regionId: string): Promise<void> {
    if (this.measurements.has(regionId)) {
      return; // Ya está siendo monitoreada
    }

    this.measurements.set(regionId, []);
    this.lastAnalysis.set(regionId, new Date());
    
    // Simular mediciones iniciales
    await this.performLatencyMeasurement(regionId);
    
    // Iniciar monitoreo continuo
    this.startContinuousMonitoring(regionId);
  }

  /**
   * Detiene el monitoreo de una región
   */
  stopRegionMonitoring(regionId: string): void {
    this.measurements.delete(regionId);
    this.conditions.delete(regionId);
    this.lastAnalysis.delete(regionId);
  }

  /**
   * Realiza una medición de latencia para una región
   */
  async performLatencyMeasurement(regionId: string): Promise<LatencyMeasurement> {
    const region = getAllRegions().find(r => r.id === regionId);
    if (!region) {
      throw new Error(`Región no encontrada: ${regionId}`);
    }

    // Simular medición para cada servidor en la región
    const measurements: LatencyMeasurement[] = [];
    
    for (const server of region.serverLocations) {
      try {
        const serverMeasurements = await measureLatency(server.ip, 3);
        for (const measurement of serverMeasurements) {
          measurement.regionId = regionId;
          measurement.serverId = server.id;
          measurements.push(measurement);
        }
      } catch (error) {
        console.error(`Error midiendo latencia para servidor ${server.id}:`, error);
      }
    }

    // Combinar mediciones
    const allMeasurements = measurements.flat();
    const avgMeasurement = this.combineMeasurements(allMeasurements);

    // Actualizar storage
    const regionMeasurements = this.measurements.get(regionId) || [];
    regionMeasurements.push(avgMeasurement);
    
    // Mantener solo las últimas 100 mediciones por región
    if (regionMeasurements.length > 100) {
      regionMeasurements.splice(0, regionMeasurements.length - 100);
    }
    
    this.measurements.set(regionId, regionMeasurements);
    
    // Actualizar condiciones de red
    const condition = this.updateNetworkCondition(regionId, avgMeasurement);
    this.conditions.set(regionId, condition);

    // Detectar anomalías
    const anomalies = detectLatencyAnomalies(regionMeasurements.slice(-20));
    if (anomalies.length > 0 && this.callbacks.onAnomalyDetected) {
      this.callbacks.onAnomalyDetected(anomalies);
    }

    // Notificar nueva medición
    if (this.callbacks.onNewMeasurement) {
      this.callbacks.onNewMeasurement(avgMeasurement);
    }

    // Actualizar condiciones si cambió significativamente
    if (this.callbacks.onConditionChange) {
      this.callbacks.onConditionChange(condition);
    }

    return avgMeasurement;
  }

  /**
   * Combina múltiples mediciones en una promedio ponderado
   */
  private combineMeasurements(measurements: LatencyMeasurement[]): LatencyMeasurement {
    if (measurements.length === 0) {
      throw new Error('No hay mediciones para combinar');
    }

    const avgLatency = measurements.reduce((sum, m) => sum + m.latency, 0) / measurements.length;
    const avgBandwidth = {
      upload: measurements.reduce((sum, m) => sum + m.bandwidth.upload, 0) / measurements.length,
      download: measurements.reduce((sum, m) => sum + m.bandwidth.download, 0) / measurements.length
    };
    const avgPacketLoss = measurements.reduce((sum, m) => sum + m.packetLoss, 0) / measurements.length;
    const avgJitter = measurements.reduce((sum, m) => sum + m.jitter, 0) / measurements.length;
    const avgHops = Math.round(measurements.reduce((sum, m) => sum + m.hops, 0) / measurements.length);

    return {
      id: `combined-${Date.now()}`,
      timestamp: new Date(),
      regionId: measurements[0].regionId,
      serverId: 'combined',
      latency: Math.round(avgLatency),
      bandwidth: {
        upload: Math.round(avgBandwidth.upload),
        download: Math.round(avgBandwidth.download)
      },
      packetLoss: Math.round(avgPacketLoss * 100) / 100,
      jitter: Math.round(avgJitter * 100) / 100,
      hops: avgHops,
      path: measurements[0].path // Usar el path de la primera medición
    };
  }

  /**
   * Actualiza las condiciones de red basadas en la nueva medición
   */
  private updateNetworkCondition(regionId: string, measurement: LatencyMeasurement): NetworkCondition {
    const existingCondition = this.conditions.get(regionId);
    const region = getAllRegions().find(r => r.id === regionId);
    
    if (!region) {
      throw new Error(`Región no encontrada: ${regionId}`);
    }

    // Simular condiciones de red
    const newCondition: NetworkCondition = {
      regionId,
      timestamp: new Date(),
      bandwidth: {
        upload: measurement.bandwidth.upload,
        download: measurement.bandwidth.download
      },
      latency: measurement.latency,
      packetLoss: measurement.packetLoss,
      jitter: measurement.jitter,
      connectionType: 'wifi', // Simulado
      signalStrength: Math.max(30, Math.min(100, 100 - (measurement.packetLoss * 10))),
      quality: this.calculateQuality(measurement)
    };

    // Si existe una condición anterior, hacer un promedio ponderado para suavizar
    if (existingCondition) {
      const alpha = 0.7; // Factor de suavizado
      newCondition.bandwidth.upload = Math.round(
        existingCondition.bandwidth.upload * alpha + newCondition.bandwidth.upload * (1 - alpha)
      );
      newCondition.bandwidth.download = Math.round(
        existingCondition.bandwidth.download * alpha + newCondition.bandwidth.download * (1 - alpha)
      );
      newCondition.latency = Math.round(
        existingCondition.latency * alpha + newCondition.latency * (1 - alpha)
      );
      newCondition.packetLoss = Math.round(
        (existingCondition.packetLoss * alpha + newCondition.packetLoss * (1 - alpha)) * 100
      ) / 100;
    }

    return newCondition;
  }

  /**
   * Calcula la calidad de conexión basada en la medición
   */
  private calculateQuality(measurement: LatencyMeasurement): NetworkCondition['quality'] {
    const latencyScore = measurement.latency < 50 ? 100 : 
                        measurement.latency < 100 ? 80 :
                        measurement.latency < 200 ? 60 :
                        measurement.latency < 500 ? 40 : 20;
    
    const lossScore = measurement.packetLoss < 1 ? 100 :
                     measurement.packetLoss < 2 ? 80 :
                     measurement.packetLoss < 5 ? 60 :
                     measurement.packetLoss < 10 ? 40 : 20;
    
    const overallScore = (latencyScore + lossScore) / 2;
    
    if (overallScore >= 80) return 'excellent';
    if (overallScore >= 60) return 'good';
    if (overallScore >= 40) return 'fair';
    if (overallScore >= 20) return 'poor';
    return 'critical';
  }

  /**
   * Inicia el monitoreo continuo de una región
   */
  private startContinuousMonitoring(regionId: string): void {
    const interval = setInterval(async () => {
      try {
        await this.performLatencyMeasurement(regionId);
      } catch (error) {
        console.error(`Error en monitoreo continuo de ${regionId}:`, error);
      }
    }, this.analysisInterval);

    // Limpiar cuando se detiene el monitoreo
    const originalStop = this.stopRegionMonitoring.bind(this);
    this.stopRegionMonitoring = (id: string) => {
      if (id === regionId) {
        clearInterval(interval);
      }
      originalStop(id);
    };
  }

  /**
   * Obtiene las métricas actuales de una región
   */
  getRegionalMetrics(regionId: string): PerformanceMetrics | null {
    const measurements = this.measurements.get(regionId);
    if (!measurements || measurements.length === 0) {
      return null;
    }

    return calculateLatencyStats(measurements);
  }

  /**
   * Obtiene las condiciones actuales de red de una región
   */
  getNetworkCondition(regionId: string): NetworkCondition | null {
    return this.conditions.get(regionId) || null;
  }

  /**
   * Obtiene las métricas de todas las regiones
   */
  getAllRegionalMetrics(): Map<string, PerformanceMetrics> {
    const metrics = new Map<string, PerformanceMetrics>();
    
    for (const [regionId, measurements] of this.measurements) {
      metrics.set(regionId, calculateLatencyStats(measurements));
    }
    
    return metrics;
  }

  /**
   * Obtiene el historial de mediciones de una región
   */
  getMeasurementHistory(regionId: string, limit: number = 50): LatencyMeasurement[] {
    const measurements = this.measurements.get(regionId) || [];
    return measurements.slice(-limit);
  }

  /**
   * Analiza tendencias de latencia para una región
   */
  analyzeLatencyTrend(regionId: string, timeframe: '1h' | '24h' | '7d' | '30d'): LatencyTrend | null {
    const measurements = this.measurements.get(regionId);
    if (!measurements || measurements.length === 0) {
      return null;
    }

    // Calcular ventana de tiempo
    const now = new Date();
    let timeWindow: number;
    
    switch (timeframe) {
      case '1h':
        timeWindow = 60 * 60 * 1000; // 1 hora
        break;
      case '24h':
        timeWindow = 24 * 60 * 60 * 1000; // 24 horas
        break;
      case '7d':
        timeWindow = 7 * 24 * 60 * 60 * 1000; // 7 días
        break;
      case '30d':
        timeWindow = 30 * 24 * 60 * 60 * 1000; // 30 días
        break;
      default:
        timeWindow = 60 * 60 * 1000; // Default 1 hora
    }

    // Filtrar mediciones dentro del timeframe
    const filteredMeasurements = measurements.filter(m => 
      now.getTime() - m.timestamp.getTime() <= timeWindow
    );

    // Agrupar datos por intervalos (cada 5% del timeframe)
    const intervalSize = timeWindow / 20; // 20 puntos de datos
    const groupedData: Array<{ timestamp: Date; latency: number; count: number }> = [];

    for (let i = 0; i < 20; i++) {
      const startTime = new Date(now.getTime() - (i + 1) * intervalSize);
      const endTime = new Date(now.getTime() - i * intervalSize);
      
      const intervalMeasurements = filteredMeasurements.filter(m => 
        m.timestamp >= startTime && m.timestamp < endTime
      );

      if (intervalMeasurements.length > 0) {
        const avgLatency = intervalMeasurements.reduce((sum, m) => sum + m.latency, 0) / intervalMeasurements.length;
        groupedData.push({
          timestamp: new Date(startTime.getTime() + intervalSize / 2),
          latency: Math.round(avgLatency),
          count: intervalMeasurements.length
        });
      }
    }

    // Calcular tendencia
    let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (groupedData.length >= 3) {
      const first = groupedData[0].latency;
      const last = groupedData[groupedData.length - 1].latency;
      const change = (last - first) / first;
      
      if (change > 0.1) {
        trend = 'increasing';
      } else if (change < -0.1) {
        trend = 'decreasing';
      }
    }

    const data = groupedData.reverse().map(d => ({
      timestamp: d.timestamp,
      latency: d.latency,
      sampleSize: d.count
    }));

    return {
      regionId,
      timeframe,
      data,
      trend,
      averageChange: 0 // Simplificado
    };
  }

  /**
   * Ejecuta un test de velocidad para una región
   */
  async runSpeedTest(regionId: string): Promise<{
    downloadSpeed: number;
    uploadSpeed: number;
    latency: number;
    jitter: number;
  }> {
    const region = getAllRegions().find(r => r.id === regionId);
    if (!region) {
      throw new Error(`Región no encontrada: ${regionId}`);
    }

    const result = await runSpeedTest(region.serverLocations[0]?.ip || 'localhost');
    
    // Actualizar métricas con el resultado del test
    await this.performLatencyMeasurement(regionId);
    
    return result;
  }

  /**
   * Configura callbacks para eventos
   */
  setCallbacks(callbacks: typeof this.callbacks): void {
    this.callbacks = { ...this.callbacks, ...callbacks };
  }

  /**
   * Limpia todos los datos almacenados
   */
  clearData(): void {
    this.measurements.clear();
    this.conditions.clear();
    this.lastAnalysis.clear();
  }

  /**
   * Obtiene estadísticas generales del analizador
   */
  getAnalyzerStats(): {
    monitoredRegions: number;
    totalMeasurements: number;
    lastAnalysis: Date | null;
    isAnalyzing: boolean;
  } {
    return {
      monitoredRegions: this.measurements.size,
      totalMeasurements: Array.from(this.measurements.values()).reduce((sum, measurements) => sum + measurements.length, 0),
      lastAnalysis: this.lastAnalysis.size > 0 ? 
        new Date(Math.max(...Array.from(this.lastAnalysis.values()).map(d => d.getTime()))) : 
        null,
      isAnalyzing: this.isAnalyzing
    };
  }
}

// Instancia singleton
export const latencyAnalyzer = new LatencyAnalyzer();
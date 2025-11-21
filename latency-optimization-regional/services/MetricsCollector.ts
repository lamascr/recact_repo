import { 
  PerformanceMetrics, 
  RegionalMetrics, 
  LatencyTrend, 
  PerformanceAlert, 
  OptimizationReport, 
  NetworkCondition,
  Region 
} from '../types';
import { getAllRegions, simulateNetworkConditions } from '../utils/geoUtils';

export interface PerformanceThreshold {
  metric: keyof PerformanceMetrics;
  warning: number;
  critical: number;
  operator: 'greater' | 'less' | 'equal';
}

export interface MetricPoint {
  timestamp: Date;
  value: number;
  region: string;
}

export class MetricsCollector {
  private metricsHistory: Map<string, MetricPoint[]> = new Map(); // metric -> points
  private alerts: PerformanceAlert[] = [];
  private thresholds: PerformanceThreshold[] = [];
  private reports: Map<string, OptimizationReport> = new Map();
  private realTimeMetrics: Map<string, PerformanceMetrics> = new Map();
  private collectionInterval: NodeJS.Timeout | null = null;
  private isCollecting: boolean = false;

  // Umbrales por defecto
  private defaultThresholds: PerformanceThreshold[] = [
    { metric: 'averageLatency', warning: 200, critical: 500, operator: 'greater' },
    { metric: 'p95Latency', warning: 500, critical: 1000, operator: 'greater' },
    { metric: 'p99Latency', warning: 1000, critical: 2000, operator: 'greater' },
    { metric: 'successRate', warning: 95, critical: 90, operator: 'less' },
    { metric: 'errorRate', warning: 5, critical: 10, operator: 'greater' },
    { metric: 'bandwidthUtilization', warning: 80, critical: 90, operator: 'greater' },
    { metric: 'cacheHitRate', warning: 70, critical: 60, operator: 'less' }
  ];

  constructor() {
    this.thresholds = [...this.defaultThresholds];
    this.startRealTimeCollection();
  }

  /**
   * Inicia la recolección de métricas en tiempo real
   */
  private startRealTimeCollection(): void {
    if (this.collectionInterval) return;

    this.isCollecting = true;
    this.collectionInterval = setInterval(() => {
      this.collectMetrics().catch(error => {
        console.error('Error collecting metrics:', error);
      });
    }, 30000); // Cada 30 segundos
  }

  /**
   * Detiene la recolección de métricas
   */
  stopRealTimeCollection(): void {
    if (this.collectionInterval) {
      clearInterval(this.collectionInterval);
      this.collectionInterval = null;
    }
    this.isCollecting = false;
  }

  /**
   * Recolecta métricas de todas las regiones
   */
  private async collectMetrics(): Promise<void> {
    const regions = getAllRegions();

    for (const region of regions) {
      try {
        const metrics = await this.generateRegionalMetrics(region.id);
        this.realTimeMetrics.set(region.id, metrics);

        // Guardar en historial
        this.updateMetricsHistory(region.id, metrics);

        // Verificar umbrales y generar alertas
        await this.checkThresholds(region.id, metrics);

      } catch (error) {
        console.error(`Error collecting metrics for region ${region.id}:`, error);
      }
    }
  }

  /**
   * Genera métricas regionales simuladas
   */
  private async generateRegionalMetrics(regionId: string): Promise<PerformanceMetrics> {
    const condition = simulateNetworkConditions(regionId);
    
    // Simular métricas basadas en condiciones de red
    const baseLatency = condition.latency;
    const baseBandwidth = condition.bandwidth.download;
    
    const metrics: PerformanceMetrics = {
      averageLatency: Math.round(baseLatency + (Math.random() - 0.5) * baseLatency * 0.2),
      p95Latency: Math.round(baseLatency * 2 + (Math.random() - 0.5) * baseLatency * 0.5),
      p99Latency: Math.round(baseLatency * 3 + (Math.random() - 0.5) * baseLatency * 0.8),
      throughput: Math.round(baseBandwidth * 10 + (Math.random() - 0.5) * baseBandwidth * 2),
      successRate: Math.max(85, Math.min(99.9, 100 - condition.packetLoss * 2)),
      errorRate: Math.min(10, condition.packetLoss + Math.random() * 2),
      bandwidthUtilization: Math.min(95, Math.max(10, 70 + (Math.random() - 0.5) * 30)),
      cacheHitRate: Math.min(95, Math.max(50, 80 + (Math.random() - 0.5) * 20)),
      compressionRatio: Math.min(90, Math.max(40, 65 + (Math.random() - 0.5) * 20)),
      lastUpdated: new Date()
    };

    return metrics;
  }

  /**
   * Actualiza el historial de métricas
   */
  private updateMetricsHistory(regionId: string, metrics: PerformanceMetrics): void {
    const now = new Date();
    
    // Actualizar cada métrica
    Object.entries(metrics).forEach(([key, value]) => {
      if (typeof value === 'number' && key !== 'lastUpdated') {
        const metricKey = `${key}-${regionId}`;
        const history = this.metricsHistory.get(metricKey) || [];
        
        history.push({
          timestamp: now,
          value,
          region: regionId
        });

        // Mantener solo las últimas 1000 mediciones
        if (history.length > 1000) {
          history.splice(0, history.length - 1000);
        }

        this.metricsHistory.set(metricKey, history);
      }
    });
  }

  /**
   * Verifica umbrales y genera alertas
   */
  private async checkThresholds(regionId: string, metrics: PerformanceMetrics): Promise<void> {
    const newAlerts: PerformanceAlert[] = [];

    for (const threshold of this.thresholds) {
      const value = metrics[threshold.metric];
      let thresholdBreached = false;

      switch (threshold.operator) {
        case 'greater':
          thresholdBreached = value > threshold.critical;
          break;
        case 'less':
          thresholdBreached = value < threshold.critical;
          break;
        case 'equal':
          thresholdBreached = Math.abs(value - threshold.critical) < 0.01;
          break;
      }

      if (thresholdBreached) {
        // Verificar si ya existe una alerta activa para este threshold
        const existingAlert = this.alerts.find(a => 
          a.regionId === regionId && 
          a.type === this.mapMetricToAlertType(threshold.metric) &&
          !a.resolved
        );

        if (!existingAlert) {
          const alert: PerformanceAlert = {
            id: `alert-${regionId}-${threshold.metric}-${Date.now()}`,
            regionId,
            severity: value > threshold.critical ? 'critical' : 'warning',
            type: this.mapMetricToAlertType(threshold.metric),
            message: this.generateAlertMessage(threshold.metric, value, threshold),
            threshold: threshold.critical,
            actualValue: value,
            timestamp: now,
            resolved: false
          };

          newAlerts.push(alert);
        }
      } else {
        // Resolver alertas si el threshold ya no se viola
        const activeAlerts = this.alerts.filter(a => 
          a.regionId === regionId && 
          a.type === this.mapMetricToAlertType(threshold.metric) &&
          !a.resolved
        );

        for (const alert of activeAlerts) {
          // Verificar si el valor está por debajo del umbral de warning
          const warningBreached = this.checkThreshold(value, threshold, threshold.warning);
          if (!warningBreached) {
            alert.resolved = true;
            alert.resolvedAt = new Date();
          }
        }
      }
    }

    // Agregar nuevas alertas
    this.alerts.push(...newAlerts);
  }

  /**
   * Mapea métricas a tipos de alerta
   */
  private mapMetricToAlertType(metric: keyof PerformanceMetrics): PerformanceAlert['type'] {
    const mapping: Record<keyof PerformanceMetrics, PerformanceAlert['type']> = {
      averageLatency: 'latency',
      p95Latency: 'latency',
      p99Latency: 'latency',
      throughput: 'availability',
      successRate: 'availability',
      errorRate: 'errors',
      bandwidthUtilization: 'bandwidth',
      cacheHitRate: 'availability',
      compressionRatio: 'availability',
      lastUpdated: 'availability'
    };

    return mapping[metric] || 'availability';
  }

  /**
   * Verifica si se viola un threshold
   */
  private checkThreshold(value: number, threshold: PerformanceThreshold, limit: number): boolean {
    switch (threshold.operator) {
      case 'greater':
        return value > limit;
      case 'less':
        return value < limit;
      case 'equal':
        return Math.abs(value - limit) < 0.01;
      default:
        return false;
    }
  }

  /**
   * Genera mensaje de alerta
   */
  private generateAlertMessage(
    metric: keyof PerformanceMetrics, 
    value: number, 
    threshold: PerformanceThreshold
  ): string {
    const severity = value > threshold.critical ? 'CRÍTICA' : 'ADVERTENCIA';
    const operator = threshold.operator === 'greater' ? '>' : 
                    threshold.operator === 'less' ? '<' : '=';
    
    return `${severity}: ${metric} = ${value} (umbral ${operator} ${threshold.critical}) en región`;
  }

  /**
   * Obtiene métricas en tiempo real de una región
   */
  getRealTimeMetrics(regionId: string): PerformanceMetrics | null {
    return this.realTimeMetrics.get(regionId) || null;
  }

  /**
   * Obtiene métricas de todas las regiones
   */
  getAllRealTimeMetrics(): Map<string, PerformanceMetrics> {
    return new Map(this.realTimeMetrics);
  }

  /**
   * Obtiene tendencias de una métrica específica
   */
  getMetricTrend(
    metric: keyof PerformanceMetrics,
    regionId: string,
    timeframe: '1h' | '6h' | '24h' | '7d' | '30d'
  ): LatencyTrend | null {
    const metricKey = `${metric}-${regionId}`;
    const history = this.metricsHistory.get(metricKey);
    
    if (!history || history.length === 0) return null;

    // Filtrar por timeframe
    const now = new Date();
    let timeWindow: number;
    
    switch (timeframe) {
      case '1h':
        timeWindow = 60 * 60 * 1000;
        break;
      case '6h':
        timeWindow = 6 * 60 * 60 * 1000;
        break;
      case '24h':
        timeWindow = 24 * 60 * 60 * 1000;
        break;
      case '7d':
        timeWindow = 7 * 24 * 60 * 60 * 1000;
        break;
      case '30d':
        timeWindow = 30 * 24 * 60 * 60 * 1000;
        break;
      default:
        timeWindow = 60 * 60 * 1000;
    }

    const filtered = history.filter(point => 
      now.getTime() - point.timestamp.getTime() <= timeWindow
    );

    if (filtered.length === 0) return null;

    // Agrupar datos por intervalos
    const intervals = this.groupDataByIntervals(filtered, 20); // 20 puntos
    const values = intervals.map(interval => 
      interval.reduce((sum, point) => sum + point.value, 0) / interval.length
    );

    // Calcular tendencia
    let trend: 'increasing' | 'decreasing' | 'stable' = 'stable';
    if (values.length >= 3) {
      const first = values[0];
      const last = values[values.length - 1];
      const change = Math.abs(last - first) / first;

      if (change > 0.1) {
        trend = last > first ? 'increasing' : 'decreasing';
      }
    }

    return {
      regionId,
      timeframe,
      data: intervals.map(interval => ({
        timestamp: interval[0].timestamp,
        latency: Math.round(interval.reduce((sum, p) => sum + p.value, 0) / interval.length),
        sampleSize: interval.length
      })),
      trend,
      averageChange: 0 // Simplificado
    };
  }

  /**
   * Agrupa datos en intervalos
   */
  private groupDataByIntervals(data: MetricPoint[], intervals: number): MetricPoint[][] {
    if (data.length === 0) return [];
    if (data.length <= intervals) return [data];

    const result: MetricPoint[][] = [];
    const intervalSize = Math.ceil(data.length / intervals);

    for (let i = 0; i < data.length; i += intervalSize) {
      result.push(data.slice(i, i + intervalSize));
    }

    return result;
  }

  /**
   * Obtiene alertas activas
   */
  getActiveAlerts(severity?: PerformanceAlert['severity']): PerformanceAlert[] {
    let alerts = this.alerts.filter(alert => !alert.resolved);
    
    if (severity) {
      alerts = alerts.filter(alert => alert.severity === severity);
    }

    return alerts.sort((a, b) => {
      // Priorizar críticas, luego por timestamp
      if (a.severity !== b.severity) {
        const severityOrder = { 'critical': 3, 'error': 2, 'warning': 1, 'info': 0 };
        return (severityOrder[b.severity] || 0) - (severityOrder[a.severity] || 0);
      }
      return b.timestamp.getTime() - a.timestamp.getTime();
    });
  }

  /**
   * Resuelve una alerta manualmente
   */
  resolveAlert(alertId: string): boolean {
    const alert = this.alerts.find(a => a.id === alertId);
    if (alert) {
      alert.resolved = true;
      alert.resolvedAt = new Date();
      return true;
    }
    return false;
  }

  /**
   * Genera un reporte de optimización
   */
  async generateOptimizationReport(
    regionId: string,
    period: { start: Date; end: Date }
  ): Promise<OptimizationReport | null> {
    const metrics = this.getRealTimeMetrics(regionId);
    if (!metrics) return null;

    // Obtener métricas históricas para el período
    const historicalMetrics = this.getHistoricalMetrics(regionId, period);
    
    if (historicalMetrics.length === 0) return null;

    // Calcular mejoras
    const baselineMetrics = historicalMetrics[0];
    const currentMetrics = historicalMetrics[historicalMetrics.length - 1];

    const improvements = {
      latencyReduction: baselineMetrics.averageLatency > 0 ?
        ((baselineMetrics.averageLatency - currentMetrics.averageLatency) / baselineMetrics.averageLatency) * 100 : 0,
      bandwidthSavings: 0, // Calculado basado en utilización
      cacheHitImprovement: currentMetrics.cacheHitRate - baselineMetrics.cacheHitRate,
      errorReduction: baselineMetrics.errorRate - currentMetrics.errorRate
    };

    // Generar recomendaciones
    const recommendations = this.generateRecommendations(currentMetrics);

    const report: OptimizationReport = {
      id: `report-${regionId}-${Date.now()}`,
      regionId,
      generatedAt: new Date(),
      period,
      improvements,
      recommendations,
      metrics: currentMetrics
    };

    this.reports.set(report.id, report);
    return report;
  }

  /**
   * Obtiene métricas históricas
   */
  private getHistoricalMetrics(regionId: string, period: { start: Date; end: Date }): PerformanceMetrics[] {
    const metrics: PerformanceMetrics[] = [];
    
    // Obtener puntos de datos para cada métrica en el período
    const allMetrics = ['averageLatency', 'p95Latency', 'p99Latency', 'throughput', 
                       'successRate', 'errorRate', 'bandwidthUtilization', 'cacheHitRate', 'compressionRatio'];
    
    for (let time = period.start.getTime(); time <= period.end.getTime(); time += 5 * 60 * 1000) { // Cada 5 minutos
      const timestamp = new Date(time);
      const pointMetrics: any = { lastUpdated: timestamp };
      
      // Obtener el valor más cercano para cada métrica
      for (const metric of allMetrics) {
        const metricKey = `${metric}-${regionId}`;
        const history = this.metricsHistory.get(metricKey);
        
        if (history) {
          const closestPoint = history.reduce((closest, current) => {
            const closestDiff = Math.abs(closest.timestamp.getTime() - timestamp.getTime());
            const currentDiff = Math.abs(current.timestamp.getTime() - timestamp.getTime());
            return currentDiff < closestDiff ? current : closest;
          });
          
          pointMetrics[metric] = closestPoint.value;
        }
      }
      
      if (Object.keys(pointMetrics).length > 1) {
        metrics.push(pointMetrics as PerformanceMetrics);
      }
    }

    return metrics;
  }

  /**
   * Genera recomendaciones basadas en métricas
   */
  private generateRecommendations(metrics: PerformanceMetrics): string[] {
    const recommendations: string[] = [];

    // Recomendaciones de latencia
    if (metrics.averageLatency > 300) {
      recommendations.push('Considerar implementar edge caching para reducir latencia');
      recommendations.push('Evaluar optimización de routing geográfico');
    }

    // Recomendaciones de éxito
    if (metrics.successRate < 95) {
      recommendations.push('Revisar configuración de retry automático');
      recommendations.push('Implementar circuit breakers para mejorar resiliencia');
    }

    // Recomendaciones de ancho de banda
    if (metrics.bandwidthUtilization > 85) {
      recommendations.push('Considerar aumento de capacidad de red');
      recommendations.push('Implementar throttling de requests');
    }

    // Recomendaciones de cache
    if (metrics.cacheHitRate < 70) {
      recommendations.push('Optimizar estrategia de invalidación de cache');
      recommendations.push('Aumentar TTL de contenido estático');
    }

    // Recomendaciones de compresión
    if (metrics.compressionRatio < 40) {
      recommendations.push('Habilitar compresión avanzada (Brotli/Gzip)');
      recommendations.push('Optimizar formatos de contenido');
    }

    return recommendations;
  }

  /**
   * Configura umbrales personalizados
   */
  setCustomThresholds(thresholds: PerformanceThreshold[]): void {
    this.thresholds = [...this.defaultThresholds, ...thresholds];
  }

  /**
   * Obtiene estadísticas generales
   */
  getOverallStats(): {
    monitoredRegions: number;
    activeAlerts: number;
    totalMetrics: number;
    collectionActive: boolean;
    averageLatency: number;
    overallSuccessRate: number;
  } {
    const allMetrics = Array.from(this.realTimeMetrics.values());
    
    return {
      monitoredRegions: this.realTimeMetrics.size,
      activeAlerts: this.getActiveAlerts().length,
      totalMetrics: this.metricsHistory.size,
      collectionActive: this.isCollecting,
      averageLatency: allMetrics.length > 0 ?
        Math.round(allMetrics.reduce((sum, m) => sum + m.averageLatency, 0) / allMetrics.length) : 0,
      overallSuccessRate: allMetrics.length > 0 ?
        Math.round(allMetrics.reduce((sum, m) => sum + m.successRate, 0) / allMetrics.length * 100) / 100 : 0
    };
  }

  /**
   * Limpia datos antiguos
   */
  cleanOldData(maxAge: number = 24 * 60 * 60 * 1000): number { // Default: 24 horas
    const cutoff = new Date(Date.now() - maxAge);
    let cleanedCount = 0;

    for (const [metricKey, history] of this.metricsHistory) {
      const beforeCount = history.length;
      const filtered = history.filter(point => point.timestamp >= cutoff);
      cleanedCount += beforeCount - filtered.length;
      this.metricsHistory.set(metricKey, filtered);
    }

    // Limpiar alertas resueltas antiguas
    const beforeAlerts = this.alerts.length;
    this.alerts = this.alerts.filter(alert => 
      !alert.resolved || alert.timestamp >= cutoff
    );
    cleanedCount += beforeAlerts - this.alerts.length;

    // Limpiar reportes antiguos
    const beforeReports = this.reports.size;
    this.reports.forEach((report, id) => {
      if (report.generatedAt < cutoff) {
        this.reports.delete(id);
      }
    });
    cleanedCount += beforeReports - this.reports.size;

    return cleanedCount;
  }
}

// Instancia singleton
export const metricsCollector = new MetricsCollector();
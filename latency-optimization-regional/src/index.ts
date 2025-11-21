/**
 * Sistema de Optimización de Latencia por Región
 * 
 * Este archivo indexa todos los componentes principales del sistema y proporciona
 * una API unificada para su uso.
 */

export { LatencyAnalyzer, latencyAnalyzer } from './services/LatencyAnalyzer';
export { SmartRouter, smartRouter } from './services/SmartRouter';
export { RegionalCache, regionalCache } from './services/RegionalCache';
export { EdgeOptimizer, edgeOptimizer } from './services/EdgeOptimizer';
export { CDNManager, cdnManager } from './services/CDNManager';
export { CompressionEngine, compressionEngine } from './services/CompressionEngine';
export { MetricsCollector, metricsCollector } from './services/MetricsCollector';

// Utilidades
export * from './utils/geoUtils';
export * from './utils/networkUtils';
export * from './utils/latencyUtils';

// Tipos
export * from './types';

// Hooks para React
export {
  useLatencyMonitoring,
  useRegionalOptimization,
  useRegionalCache,
  usePerformanceMetrics,
  useCDNManager,
  useAdaptiveCompression
} from './hooks/useLatencyMonitoring';

export {
  useEdgeFunctions,
  useLatencyOptimization,
  useLatencyOptimizationDashboard
} from './hooks/useRegionalOptimization';

// Componentes de React
export { default as LatencyOptimizationDashboard } from './components/LatencyOptimizationDashboard';

// Función principal para inicializar el sistema
export async function initializeLatencyOptimizationSystem(options?: {
  regions?: string[];
  enableRealTimeMonitoring?: boolean;
  autoOptimization?: boolean;
  performanceLevel?: 'minimal' | 'balanced' | 'aggressive';
}): Promise<{
  analyzer: LatencyAnalyzer;
  router: SmartRouter;
  cache: RegionalCache;
  edge: EdgeOptimizer;
  cdn: CDNManager;
  compression: CompressionEngine;
  metrics: MetricsCollector;
  status: 'initialized' | 'error';
  message?: string;
}> {
  try {
    const {
      regions = ['us-east', 'us-west', 'europe-west', 'asia-pacific'],
      enableRealTimeMonitoring = true,
      autoOptimization = false,
      performanceLevel = 'balanced'
    } = options || {};

    console.log('🚀 Inicializando Sistema de Optimización de Latencia Regional...');

    // Configurar nivel de performance
    const performanceConfig = {
      minimal: {
        analysisInterval: 60000, // 1 minuto
        cachingTTL: 1800, // 30 minutos
        compressionLevel: 3,
        edgeConcurrency: 1
      },
      balanced: {
        analysisInterval: 30000, // 30 segundos
        cachingTTL: 3600, // 1 hora
        compressionLevel: 6,
        edgeConcurrency: 3
      },
      aggressive: {
        analysisInterval: 10000, // 10 segundos
        cachingTTL: 7200, // 2 horas
        compressionLevel: 9,
        edgeConcurrency: 10
      }
    };

    const config = performanceConfig[performanceLevel];

    // Inicializar servicios
    const analyzer = latencyAnalyzer;
    const router = smartRouter;
    const cache = regionalCache;
    const edge = edgeOptimizer;
    const cdn = cdnManager;
    const compression = compressionEngine;
    const metrics = metricsCollector;

    // Iniciar monitoreo en regiones especificadas
    if (enableRealTimeMonitoring) {
      for (const region of regions) {
        await analyzer.startRegionMonitoring(region);
      }
    }

    // Configurar optimización automática si está habilitada
    if (autoOptimization) {
      setInterval(async () => {
        try {
          await Promise.all([
            router.optimizeRouting(),
            cache.optimizeCache(regions[0]), // Optimizar primera región como ejemplo
            cdn.optimizeCDN(),
            compression.optimizeCompression()
          ]);
        } catch (error) {
          console.warn('Error en optimización automática:', error);
        }
      }, config.analysisInterval * 2); // Ejecutar cada 2 intervalos de análisis
    }

    console.log('✅ Sistema inicializado exitosamente');
    console.log(`📊 Configuración: ${performanceLevel} performance`);
    console.log(`🌍 Regiones monitoreadas: ${regions.join(', ')}`);
    console.log(`⏱️ Intervalo de análisis: ${config.analysisInterval}ms`);

    return {
      analyzer,
      router,
      cache,
      edge,
      cdn,
      compression,
      metrics,
      status: 'initialized',
      message: `Sistema optimizado para nivel ${performanceLevel} en regiones: ${regions.join(', ')}`
    };

  } catch (error) {
    console.error('❌ Error al inicializar el sistema:', error);
    return {
      analyzer: latencyAnalyzer,
      router: smartRouter,
      cache: regionalCache,
      edge: edgeOptimizer,
      cdn: cdnManager,
      compression: compressionEngine,
      metrics: metricsCollector,
      status: 'error',
      message: error instanceof Error ? error.message : 'Error desconocido'
    };
  }
}

// Clase principal del sistema
export class LatencyOptimizationSystem {
  private services: {
    analyzer: LatencyAnalyzer;
    router: SmartRouter;
    cache: RegionalCache;
    edge: EdgeOptimizer;
    cdn: CDNManager;
    compression: CompressionEngine;
    metrics: MetricsCollector;
  };
  private initialized: boolean = false;

  constructor() {
    this.services = {
      analyzer: latencyAnalyzer,
      router: smartRouter,
      cache: regionalCache,
      edge: edgeOptimizer,
      cdn: cdnManager,
      compression: compressionEngine,
      metrics: metricsCollector
    };
  }

  async initialize(options?: Parameters<typeof initializeLatencyOptimizationSystem>[0]) {
    const result = await initializeLatencyOptimizationSystem(options);
    this.initialized = result.status === 'initialized';
    return result;
  }

  // Métodos de conveniencia
  async optimizeRequest(request: any) {
    if (!this.initialized) {
      throw new Error('Sistema no inicializado. Llama a initialize() primero.');
    }

    const [routing, cache, cdn, compression] = await Promise.all([
      this.services.router.findBestRoute(request),
      this.services.cache.getCacheStats(request.regionId),
      this.services.cdn.getCDNStats(),
      this.services.compression.compressAdaptive(request as any, { timeout: 5000 })
    ]);

    return { routing, cache, cdn, compression };
  }

  async getRegionalStatus(regionId: string) {
    const [metrics, conditions, cacheStats] = await Promise.all([
      this.services.metrics.getRealTimeMetrics(regionId),
      this.services.analyzer.getNetworkCondition(regionId),
      this.services.cache.getCacheStats(regionId)
    ]);

    return { metrics, conditions, cacheStats };
  }

  async generatePerformanceReport(regionId: string, period: { start: Date; end: Date }) {
    return await this.services.metrics.generateOptimizationReport(regionId, period);
  }

  getServices() {
    return this.services;
  }

  isInitialized(): boolean {
    return this.initialized;
  }
}

// Instancia singleton por defecto
export const latencyOptimizationSystem = new LatencyOptimizationSystem();
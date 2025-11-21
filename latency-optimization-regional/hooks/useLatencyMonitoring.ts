import { useState, useEffect, useCallback, useRef } from 'react';
import { LatencyAnalyzer, latencyAnalyzer } from '../services/LatencyAnalyzer';
import { SmartRouter, smartRouter } from '../services/SmartRouter';
import { RegionalCache, regionalCache } from '../services/RegionalCache';
import { EdgeOptimizer, edgeOptimizer } from '../services/EdgeOptimizer';
import { CDNManager, cdnManager } from '../services/CDNManager';
import { CompressionEngine, compressionEngine } from '../services/CompressionEngine';
import { MetricsCollector, metricsCollector } from '../services/MetricsCollector';

import { 
  LatencyMeasurement, 
  NetworkCondition, 
  PerformanceMetrics, 
  OptimizationRequest, 
  CacheEntry,
  CDNContent,
  PerformanceAlert,
  RegionalMetrics,
  LatencyTrend
} from '../types';

/**
 * Hook para monitoreo de latencia en tiempo real
 */
export function useLatencyMonitoring(regionId?: string) {
  const [measurements, setMeasurements] = useState<LatencyMeasurement[]>([]);
  const [networkConditions, setNetworkConditions] = useState<Map<string, NetworkCondition>>(new Map());
  const [metrics, setMetrics] = useState<Map<string, PerformanceMetrics>>(new Map());
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const analyzer = useRef(latencyAnalyzer);

  const fetchData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      if (regionId) {
        // Datos específicos de región
        const regionMetrics = analyzer.current.getRegionalMetrics(regionId);
        const regionCondition = analyzer.current.getNetworkCondition(regionId);
        const regionHistory = analyzer.current.getMeasurementHistory(regionId, 50);

        if (regionMetrics) {
          setMetrics(prev => new Map(prev).set(regionId, regionMetrics));
        }
        if (regionCondition) {
          setNetworkConditions(prev => new Map(prev).set(regionId, regionCondition));
        }
        setMeasurements(regionHistory);
      } else {
        // Todas las regiones
        const allMetrics = analyzer.current.getAllRegionalMetrics();
        const allConditions = new Map<string, NetworkCondition>();
        
        for (const [rid] of allMetrics) {
          const condition = analyzer.current.getNetworkCondition(rid);
          if (condition) {
            allConditions.set(rid, condition);
          }
        }

        setMetrics(allMetrics);
        setNetworkConditions(allConditions);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error desconocido');
    } finally {
      setLoading(false);
    }
  }, [regionId]);

  const startMonitoring = useCallback(async () => {
    if (regionId) {
      await analyzer.current.startRegionMonitoring(regionId);
    }
    setIsAnalyzing(true);
  }, [regionId]);

  const stopMonitoring = useCallback((rid?: string) => {
    if (rid) {
      analyzer.current.stopRegionMonitoring(rid);
    } else if (regionId) {
      analyzer.current.stopRegionMonitoring(regionId);
    }
    setIsAnalyzing(false);
  }, [regionId]);

  const performMeasurement = useCallback(async () => {
    if (!regionId) return null;
    return await analyzer.current.performLatencyMeasurement(regionId);
  }, [regionId]);

  const runSpeedTest = useCallback(async () => {
    if (!regionId) return null;
    return await analyzer.current.runSpeedTest(regionId);
  }, [regionId]);

  const getLatencyTrend = useCallback((timeframe: '1h' | '24h' | '7d' | '30d') => {
    if (!regionId) return null;
    return analyzer.current.analyzeLatencyTrend(regionId, timeframe);
  }, [regionId]);

  useEffect(() => {
    fetchData();

    // Configurar callbacks para actualizaciones en tiempo real
    analyzer.current.setCallbacks({
      onNewMeasurement: (measurement) => {
        if (!regionId || measurement.regionId === regionId) {
          setMeasurements(prev => [...prev.slice(-49), measurement]);
        }
      },
      onConditionChange: (condition) => {
        if (!regionId || condition.regionId === regionId) {
          setNetworkConditions(prev => new Map(prev).set(condition.regionId, condition));
        }
      },
      onAnalysisComplete: (metrics) => {
        if (!regionId) return;
        setMetrics(prev => new Map(prev).set(regionId, metrics));
      }
    });

    return () => {
      if (regionId) {
        analyzer.current.stopRegionMonitoring(regionId);
      }
    };
  }, [fetchData, regionId]);

  return {
    measurements,
    networkConditions,
    metrics: regionId ? metrics.get(regionId) || null : metrics,
    loading,
    error,
    isAnalyzing,
    startMonitoring,
    stopMonitoring,
    performMeasurement,
    runSpeedTest,
    getLatencyTrend,
    analyzer: analyzer.current
  };
}

/**
 * Hook para optimización regional
 */
export function useRegionalOptimization(userLocation?: { lat: number; lon: number }) {
  const [optimizationResults, setOptimizationResults] = useState<{
    routing: any;
    caching: any;
    cdn: any;
    compression: any;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRef(smartRouter);
  const cache = useRef(regionalCache);
  const cdn = useRef(cdnManager);
  const compression = useRef(compressionEngine);

  const optimizeForRequest = useCallback(async (request: OptimizationRequest) => {
    try {
      setLoading(true);
      setError(null);

      const [routing, cacheStats, cdnStats, compressionResult] = await Promise.all([
        router.current.findBestRoute(request),
        cache.current.getCacheStats(request.regionId),
        cdn.current.getCDNStats(),
        compression.current.compressAdaptive(request as any, {
          networkCondition: undefined,
          timeout: 5000
        })
      ]);

      setOptimizationResults({
        routing,
        caching: cacheStats,
        cdn: cdnStats,
        compression: compressionResult
      });

      return {
        routing,
        caching: cacheStats,
        cdn: cdnStats,
        compression: compressionResult
      };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Error de optimización';
      setError(errorMsg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getOptimalRoute = useCallback(async (request: OptimizationRequest) => {
    return await router.current.findBestRoute(request);
  }, []);

  const getCacheStatus = useCallback((regionId?: string) => {
    return cache.current.getCacheStats(regionId);
  }, []);

  const getCDNStatus = useCallback(() => {
    return cdn.current.getCDNStats();
  }, []);

  const getCompressionStats = useCallback(() => {
    return compression.current.getCompressionStats();
  }, []);

  return {
    optimizationResults,
    loading,
    error,
    optimizeForRequest,
    getOptimalRoute,
    getCacheStatus,
    getCDNStatus,
    getCompressionStats,
    services: {
      router: router.current,
      cache: cache.current,
      cdn: cdn.current,
      compression: compression.current
    }
  };
}

/**
 * Hook para gestión de cache regional
 */
export function useRegionalCache(regionId?: string) {
  const [cacheStats, setCacheStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cache = useRef(regionalCache);

  const get = useCallback(async (
    key: string, 
    userLocation?: { lat: number; lon: number }
  ) => {
    return await cache.current.get(key, regionId, userLocation);
  }, [regionId]);

  const set = useCallback(async (
    key: string,
    value: any,
    options?: {
      ttl?: number;
      priority?: 'low' | 'normal' | 'high';
      compression?: boolean;
      contentType?: 'static' | 'dynamic' | 'user-specific' | 'api-response' | 'real-time';
    }
  ) => {
    return await cache.current.set(key, value, { regionId, ...options });
  }, [regionId]);

  const invalidate = useCallback(async (pattern: string) => {
    return await cache.current.invalidate(pattern, regionId);
  }, [regionId]);

  const cleanExpired = useCallback(async () => {
    return await cache.current.cleanExpiredEntries(regionId);
  }, [regionId]);

  const optimize = useCallback(async () => {
    if (!regionId) return null;
    return await cache.current.optimizeCache(regionId);
  }, [regionId]);

  const getMostAccessed = useCallback((limit: number = 10) => {
    if (!regionId) return [];
    return cache.current.getMostAccessed(regionId, limit);
  }, [regionId]);

  const refreshStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const stats = cache.current.getCacheStats(regionId);
      setCacheStats(stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al obtener estadísticas');
    } finally {
      setLoading(false);
    }
  }, [regionId]);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  return {
    cacheStats,
    loading,
    error,
    get,
    set,
    invalidate,
    cleanExpired,
    optimize,
    getMostAccessed,
    refreshStats,
    service: cache.current
  };
}

/**
 * Hook para métricas de performance
 */
export function usePerformanceMetrics(regionId?: string) {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [alerts, setAlerts] = useState<PerformanceAlert[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const metricsCollector = useRef(metricsCollector);

  const getMetrics = useCallback(() => {
    if (regionId) {
      return metricsCollector.current.getRealTimeMetrics(regionId);
    }
    return metricsCollector.current.getAllRealTimeMetrics();
  }, [regionId]);

  const getTrends = useCallback((
    metric: keyof PerformanceMetrics,
    timeframe: '1h' | '6h' | '24h' | '7d' | '30d'
  ) => {
    if (!regionId) return null;
    return metricsCollector.current.getMetricTrend(metric, regionId, timeframe);
  }, [regionId]);

  const getAlerts = useCallback((severity?: PerformanceAlert['severity']) => {
    return metricsCollector.current.getActiveAlerts(severity);
  }, []);

  const resolveAlert = useCallback((alertId: string) => {
    return metricsCollector.current.resolveAlert(alertId);
  }, []);

  const generateReport = useCallback(async (
    period: { start: Date; end: Date }
  ) => {
    if (!regionId) return null;
    return await metricsCollector.current.generateOptimizationReport(regionId, period);
  }, [regionId]);

  const getOverallStats = useCallback(() => {
    return metricsCollector.current.getOverallStats();
  }, []);

  const refreshData = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      if (regionId) {
        const regionMetrics = metricsCollector.current.getRealTimeMetrics(regionId);
        setMetrics(regionMetrics);
      }

      const activeAlerts = metricsCollector.current.getActiveAlerts();
      setAlerts(activeAlerts);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar métricas');
    } finally {
      setLoading(false);
    }
  }, [regionId]);

  useEffect(() => {
    refreshData();

    // Actualizar datos cada 30 segundos
    const interval = setInterval(refreshData, 30000);
    return () => clearInterval(interval);
  }, [refreshData]);

  return {
    metrics: regionId ? metrics : metricsCollector.current.getAllRealTimeMetrics(),
    alerts,
    loading,
    error,
    getMetrics,
    getTrends,
    getAlerts,
    resolveAlert,
    generateReport,
    getOverallStats,
    refreshData,
    service: metricsCollector.current
  };
}

/**
 * Hook para gestión de CDN
 */
export function useCDNManager(regionId?: string) {
  const [cdnStats, setCdnStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cdn = useRef(cdnManager);

  const deliverContent = useCallback(async (
    contentId: string,
    networkCondition: NetworkCondition,
    userPreferences?: {
      quality?: 'low' | 'medium' | 'high' | 'ultra';
      bandwidthSaving?: boolean;
    }
  ) => {
    if (!regionId) throw new Error('Region ID required');
    return await cdn.current.deliverContent(contentId, regionId, networkCondition, userPreferences);
  }, [regionId]);

  const preloadContent = useCallback(async (
    contentId: string,
    targetRegions: string[]
  ) => {
    return await cdn.current.preloadContent(contentId, targetRegions);
  }, []);

  const getStats = useCallback(() => {
    return cdn.current.getCDNStats();
  }, []);

  const optimizeCDN = useCallback(async () => {
    return await cdn.current.optimizeCDN();
  }, []);

  const getBestNode = useCallback((contentType: CDNContent['type']) => {
    if (!regionId) return null;
    return cdn.current.getBestCDNNode(regionId, contentType);
  }, [regionId]);

  const refreshStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const stats = cdn.current.getCDNStats();
      setCdnStats(stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al obtener estadísticas de CDN');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  return {
    cdnStats,
    loading,
    error,
    deliverContent,
    preloadContent,
    getStats,
    optimizeCDN,
    getBestNode,
    refreshStats,
    service: cdn.current
  };
}

/**
 * Hook para compresión adaptativa
 */
export function useAdaptiveCompression() {
  const [compressionStats, setCompressionStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const compression = useRef(compressionEngine);

  const compress = useCallback(async (
    data: any,
    options?: {
      mimeType?: string;
      targetQuality?: 'low' | 'medium' | 'high' | 'ultra';
      networkCondition?: NetworkCondition;
      maxSize?: number;
      timeout?: number;
    }
  ) => {
    return await compression.current.compressAdaptive(data, options);
  }, []);

  const compressBatch = useCallback(async (
    items: Array<{
      data: any;
      options?: {
        mimeType?: string;
        targetQuality?: 'low' | 'medium' | 'high' | 'ultra';
        networkCondition?: NetworkCondition;
        maxSize?: number;
      };
    }>,
    options?: {
      parallel?: boolean;
      timeout?: number;
      priority?: 'low' | 'normal' | 'high';
    }
  ) => {
    return await compression.current.compressBatch(items, options);
  }, []);

  const optimize = useCallback(async () => {
    return await compression.current.optimizeCompression();
  }, []);

  const getStats = useCallback(() => {
    return compression.current.getCompressionStats();
  }, []);

  const updateConfig = useCallback((config: any) => {
    compression.current.updateConfig(config);
  }, []);

  const getConfig = useCallback(() => {
    return compression.current.getConfig();
  }, []);

  const refreshStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const stats = compression.current.getCompressionStats();
      setCompressionStats(stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al obtener estadísticas de compresión');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshStats();
  }, [refreshStats]);

  return {
    compressionStats,
    loading,
    error,
    compress,
    compressBatch,
    optimize,
    getStats,
    updateConfig,
    getConfig,
    refreshStats,
    service: compression.current
  };
}
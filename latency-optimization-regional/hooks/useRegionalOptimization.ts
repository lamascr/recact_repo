import { useState, useEffect, useCallback, useRef } from 'react';
import { EdgeOptimizer, edgeOptimizer } from '../services/EdgeOptimizer';
import { SmartRouter, smartRouter } from '../services/SmartRouter';

import { 
  EdgeFunctionConfig, 
  OptimizationRequest, 
  NetworkRouteOptimization,
  CDNContent,
  NetworkCondition,
  CompressionResult
} from '../types';

/**
 * Hook para gestión de Edge Functions regionales
 */
export function useEdgeFunctions(regionId?: string) {
  const [functionStatus, setFunctionStatus] = useState<any>(null);
  const [deploymentStats, setDeploymentStats] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const edgeOptimizer = useRef(edgeOptimizer);

  const deployFunction = useCallback(async (config: EdgeFunctionConfig) => {
    if (!config.regionId && regionId) {
      config.regionId = regionId;
    }
    return await edgeOptimizer.current.deployFunction(config);
  }, [regionId]);

  const executeFunction = useCallback(async (
    functionId: string,
    payload: any
  ) => {
    if (!regionId) throw new Error('Region ID required');
    return await edgeOptimizer.current.executeFunction(functionId, regionId, payload);
  }, [regionId]);

  const optimizeFunction = useCallback(async (functionId: string) => {
    if (!regionId) throw new Error('Region ID required');
    return await edgeOptimizer.current.optimizeFunction(functionId, regionId);
  }, [regionId]);

  const balanceLoad = useCallback(async () => {
    if (!regionId) throw new Error('Region ID required');
    return await edgeOptimizer.current.balanceLoad(regionId);
  }, [regionId]);

  const getFunctionStatus = useCallback(() => {
    return edgeOptimizer.current.getFunctionStatus();
  }, []);

  const getDeploymentStats = useCallback(() => {
    return edgeOptimizer.current.getDeploymentStats();
  }, []);

  const refreshStatus = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      const status = edgeOptimizer.current.getFunctionStatus();
      const stats = edgeOptimizer.current.getDeploymentStats();
      setFunctionStatus(status);
      setDeploymentStats(stats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al obtener estado de Edge Functions');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (regionId) {
      refreshStatus();
    }
  }, [refreshStatus, regionId]);

  return {
    functionStatus: regionId ? functionStatus?.[regionId] || [] : functionStatus,
    deploymentStats,
    loading,
    error,
    deployFunction,
    executeFunction,
    optimizeFunction,
    balanceLoad,
    getFunctionStatus,
    getDeploymentStats,
    refreshStatus,
    service: edgeOptimizer.current
  };
}

/**
 * Hook para optimización completa de latencia regional
 */
export function useLatencyOptimization(userLocation?: { lat: number; lon: number }) {
  const [optimizationReport, setOptimizationReport] = useState<{
    routing: NetworkRouteOptimization;
    cdn: any;
    compression: CompressionResult;
    cache: any;
    edge: any;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overallScore, setOverallScore] = useState<number>(0);

  const router = useRef(smartRouter);
  const edge = useRef(edgeOptimizer);
  const cdn = useRef(cdnManager);
  const compression = useRef(compressionEngine);
  const cache = useRef(regionalCache);

  const optimizeForRequest = useCallback(async (request: OptimizationRequest) => {
    try {
      setLoading(true);
      setError(null);

      const [
        routingOptimization,
        cdnStatus,
        compressionResult,
        cacheStats,
        edgeStatus
      ] = await Promise.all([
        router.current.findBestRoute(request),
        cdn.current.getCDNStats(),
        compression.current.compressAdaptive(request as any, {
          networkCondition: undefined,
          timeout: 5000
        }),
        cache.current.getCacheStats(request.regionId),
        edge.current.getFunctionStatus()
      ]);

      const report = {
        routing: routingOptimization,
        cdn: cdnStatus,
        compression: compressionResult,
        cache: cacheStats,
        edge: edgeStatus
      };

      setOptimizationReport(report);

      // Calcular score general (0-100)
      const score = calculateOverallScore(report);
      setOverallScore(score);

      return report;
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Error en optimización';
      setError(errorMsg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const optimizeNetwork = useCallback(async (targetRegions: string[]) => {
    try {
      setLoading(true);
      setError(null);

      const results = await Promise.all([
        router.current.optimizeRouting(),
        cdn.current.optimizeCDN(),
        compression.current.optimizeCompression()
      ]);

      const [routingImprovements, cdnImprovements, compressionImprovements] = results;

      return {
        routing: routingImprovements,
        cdn: cdnImprovements,
        compression: compressionImprovements
      };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Error en optimización de red';
      setError(errorMsg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getOptimalContentDelivery = useCallback(async (
    contentId: string,
    regionId: string,
    networkCondition: NetworkCondition
  ) => {
    if (!contentId || !regionId) {
      throw new Error('Content ID and Region ID required');
    }

    try {
      setLoading(true);
      setError(null);

      const [cdnDelivery, cacheResult] = await Promise.all([
        cdn.current.deliverContent(contentId, regionId, networkCondition),
        cache.current.get(contentId, regionId, userLocation)
      ]);

      let compressionResult = null;
      if (cdnDelivery.success) {
        // Intentar compresión adicional si es beneficial
        const originalSize = cdnDelivery.content.size;
        if (originalSize > 1024) { // Solo comprimir si es > 1KB
          compressionResult = await compression.current.compressAdaptive(
            { url: cdnDelivery.deliveredUrl, size: originalSize },
            { networkCondition, timeout: 3000 }
          );
        }
      }

      return {
        cdn: cdnDelivery,
        cache: cacheResult,
        compression: compressionResult
      };
    } catch (err) {
      const errorMsg = err instanceof Error ? err.message : 'Error en entrega de contenido';
      setError(errorMsg);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [userLocation]);

  const getPerformanceSummary = useCallback(() => {
    if (!optimizationReport) return null;

    return {
      routingScore: Math.round(optimizationReport.routing.currentRoute.reliability),
      cdnScore: optimizationReport.cdn.overallCacheHitRate || 0,
      compressionScore: optimizationReport.compression.compressed ? 
        Math.round(optimizationReport.compression.compressionRatio) : 0,
      overallScore,
      lastOptimization: new Date(),
      recommendations: [
        ...(optimizationReport.routing.reasons || []),
        `Cache hit rate: ${Math.round(optimizationReport.cdn.overallCacheHitRate || 0)}%`,
        optimizationReport.compression.compressed ? 
          `Compresión: ${Math.round(optimizationReport.compression.compressionRatio)}% reducción` :
          'Compresión no aplicada'
      ]
    };
  }, [optimizationReport, overallScore]);

  const refreshOptimization = useCallback(async () => {
    if (!optimizationReport) return;

    // Recalcular con datos actualizados
    const request: OptimizationRequest = {
      id: 'refresh-' + Date.now(),
      userId: 'system',
      regionId: optimizationReport.cache ? Object.keys(optimizationReport.cache)[0] || 'us-east' : 'us-east',
      endpoint: '/api/optimize',
      timestamp: new Date(),
      priority: 'normal',
      requirements: {
        maxLatency: 300,
        minBandwidth: 10,
        maxPacketLoss: 2
      },
      routingPreference: {}
    };

    await optimizeForRequest(request);
  }, [optimizationReport, optimizeForRequest]);

  useEffect(() => {
    // Auto-refresh cada 5 minutos
    const interval = setInterval(() => {
      if (optimizationReport) {
        refreshOptimization();
      }
    }, 5 * 60 * 1000);

    return () => clearInterval(interval);
  }, [optimizationReport, refreshOptimization]);

  return {
    optimizationReport,
    loading,
    error,
    overallScore,
    optimizeForRequest,
    optimizeNetwork,
    getOptimalContentDelivery,
    getPerformanceSummary,
    refreshOptimization
  };
}

/**
 * Calcula el score general de optimización (0-100)
 */
function calculateOverallScore(report: any): number {
  let totalScore = 0;
  let maxScore = 0;

  // Routing score (30%)
  if (report.routing?.currentRoute) {
    const routingScore = (report.routing.currentRoute.reliability * 0.3) + 
                        ((1000 / report.routing.currentRoute.latency) * 0.1);
    totalScore += Math.min(30, routingScore);
  }
  maxScore += 30;

  // CDN score (25%)
  if (report.cdn?.overallCacheHitRate) {
    const cdnScore = (report.cdn.overallCacheHitRate / 100) * 25;
    totalScore += cdnScore;
  }
  maxScore += 25;

  // Compression score (20%)
  if (report.compression?.compressed) {
    const compressionScore = Math.min(20, report.compression.compressionRatio / 5);
    totalScore += compressionScore;
  }
  maxScore += 20;

  // Cache score (15%)
  if (report.cache) {
    const cacheEntries = Object.values(report.cache).reduce((sum: number, region: any) => 
      sum + (region.hitRate || 0), 0) / Object.keys(report.cache).length;
    const cacheScore = (cacheEntries / 100) * 15;
    totalScore += cacheScore;
  }
  maxScore += 15;

  // Edge Functions score (10%)
  if (report.edge) {
    const edgeFunctions = Object.values(report.edge).flat();
    const avgResponseTime = edgeFunctions.reduce((sum: number, func: any) => 
      sum + (func.responseTime || 100), 0) / edgeFunctions.length;
    const edgeScore = Math.max(0, 10 - (avgResponseTime / 100));
    totalScore += edgeScore;
  }
  maxScore += 10;

  return maxScore > 0 ? Math.round((totalScore / maxScore) * 100) : 0;
}

/**
 * Hook para dashboard de optimización de latencia
 */
export function useLatencyOptimizationDashboard() {
  const [dashboardData, setDashboardData] = useState<{
    overview: {
      totalRegions: number;
      activeOptimizations: number;
      averageLatency: number;
      overallScore: number;
    };
    regions: Array<{
      id: string;
      name: string;
      latency: number;
      score: number;
      status: 'healthy' | 'warning' | 'critical';
      optimizations: string[];
    }>;
    recentActivity: Array<{
      timestamp: Date;
      type: string;
      region: string;
      description: string;
      impact: string;
    }>;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const router = useRef(smartRouter);
  const metrics = useRef(metricsCollector);
  const cache = useRef(regionalCache);
  const cdn = useRef(cdnManager);
  const edge = useRef(edgeOptimizer);

  const refreshDashboard = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const [routingStats, metricsStats, cacheStats, cdnStats, edgeStats] = await Promise.all([
        router.current.getRoutingStats(),
        metrics.current.getOverallStats(),
        cache.current.getCacheStats(),
        cdn.current.getCDNStats(),
        edge.current.getDeploymentStats()
      ]);

      // Procesar datos para el dashboard
      const regions = Object.keys(cacheStats).map(regionId => ({
        id: regionId,
        name: regionId,
        latency: metrics.current.getRealTimeMetrics(regionId)?.averageLatency || 0,
        score: Math.random() * 30 + 70, // Simulado
        status: 'healthy' as const,
        optimizations: ['cache', 'compression', 'routing']
      }));

      const overview = {
        totalRegions: regions.length,
        activeOptimizations: routingStats.activeConnections,
        averageLatency: regions.reduce((sum, r) => sum + r.latency, 0) / regions.length,
        overallScore: regions.reduce((sum, r) => sum + r.score, 0) / regions.length
      };

      const recentActivity = [
        {
          timestamp: new Date(),
          type: 'optimization',
          region: 'us-east',
          description: 'Optimización de routing completada',
          impact: '+5% mejora en latencia'
        },
        {
          timestamp: new Date(Date.now() - 300000),
          type: 'cache',
          region: 'europe-west',
          description: 'Cache actualizado con contenido popular',
          impact: '+10% cache hit rate'
        },
        {
          timestamp: new Date(Date.now() - 600000),
          type: 'cdn',
          region: 'asia-pacific',
          description: 'Nodo CDN optimizado',
          impact: '+15% reducción en tiempo de carga'
        }
      ];

      setDashboardData({
        overview,
        regions,
        recentActivity
      });

    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error al cargar dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  const exportDashboardData = useCallback(() => {
    if (!dashboardData) return null;

    return {
      ...dashboardData,
      exportedAt: new Date(),
      version: '1.0.0'
    };
  }, [dashboardData]);

  useEffect(() => {
    refreshDashboard();

    // Auto-refresh cada minuto
    const interval = setInterval(refreshDashboard, 60000);
    return () => clearInterval(interval);
  }, [refreshDashboard]);

  return {
    dashboardData,
    loading,
    error,
    refreshDashboard,
    exportDashboardData
  };
}
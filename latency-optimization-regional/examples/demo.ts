/**
 * Ejemplo de uso del Sistema de Optimización de Latencia Regional
 */

import { 
  LatencyAnalyzer, 
  SmartRouter, 
  RegionalCache, 
  EdgeOptimizer,
  CDNManager,
  CompressionEngine,
  MetricsCollector
} from '../src/services';

import { 
  OptimizationRequest, 
  NetworkCondition 
} from '../src/types';

// Ejemplo 1: Monitoreo de latencia en tiempo real
async function ejemploMonitoreoLatencia() {
  console.log('=== Ejemplo 1: Monitoreo de Latencia ===');
  
  const analyzer = new LatencyAnalyzer();
  
  // Iniciar monitoreo de región
  await analyzer.startRegionMonitoring('us-east');
  
  // Realizar mediciones
  const measurement = await analyzer.performLatencyMeasurement('us-east');
  console.log('Medición:', measurement);
  
  // Obtener métricas
  const metrics = analyzer.getRegionalMetrics('us-east');
  console.log('Métricas:', metrics);
  
  // Análisis de tendencias
  const trend = analyzer.analyzeLatencyTrend('us-east', '1h');
  console.log('Tendencia:', trend);
}

// Ejemplo 2: Routing inteligente
async function ejemploRoutingInteligente() {
  console.log('\n=== Ejemplo 2: Routing Inteligente ===');
  
  const router = new SmartRouter();
  
  const request: OptimizationRequest = {
    id: 'req-001',
    userId: 'user-123',
    regionId: 'us-east',
    endpoint: '/api/data',
    timestamp: new Date(),
    priority: 'high',
    requirements: {
      maxLatency: 200,
      minBandwidth: 10,
      maxPacketLoss: 1
    },
    routingPreference: {
      loadBalancing: true,
      failoverEnabled: true
    }
  };
  
  // Encontrar mejor ruta
  const bestRoute = await router.findBestRoute(request);
  console.log('Mejor ruta:', bestRoute);
  
  // Enrutar solicitud
  const routing = await router.routeRequest(request);
  console.log('Resultado routing:', routing);
  
  // Obtener estadísticas
  const stats = router.getRoutingStats();
  console.log('Estadísticas:', stats);
}

// Ejemplo 3: Caching regional
async function ejemploCachingRegional() {
  console.log('\n=== Ejemplo 3: Caching Regional ===');
  
  const cache = new RegionalCache();
  
  // Almacenar contenido
  const setResult = await cache.set(
    'user-profile-123',
    { name: 'Juan', email: 'juan@example.com', preferences: { theme: 'dark' } },
    {
      regionId: 'us-east',
      ttl: 3600,
      priority: 'high',
      contentType: 'user-specific'
    }
  );
  console.log('Almacenamiento:', setResult);
  
  // Recuperar contenido
  const getResult = await cache.get('user-profile-123', 'us-east', { lat: 40.7128, lon: -74.0060 });
  console.log('Recuperación:', getResult);
  
  // Estadísticas
  const stats = cache.getCacheStats('us-east');
  console.log('Estadísticas cache:', stats);
  
  // Optimización
  const optimization = await cache.optimizeCache('us-east');
  console.log('Optimización:', optimization);
}

// Ejemplo 4: Edge Functions
async function ejemploEdgeFunctions() {
  console.log('\n=== Ejemplo 4: Edge Functions ===');
  
  const edgeOptimizer = new EdgeOptimizer();
  
  // Desplegar función
  const deployResult = await edgeOptimizer.deployFunction({
    id: 'data-processor-001',
    name: 'Procesador de Datos',
    regionId: 'us-east',
    code: 'console.log("Processing data...");',
    timeout: 30,
    memory: 512,
    concurrency: 5,
    coldStartTime: 0,
    responseTime: 0,
    errorRate: 0,
    version: '1.0.0',
    status: 'active'
  });
  console.log('Deploy:', deployResult);
  
  // Ejecutar función
  const executionResult = await edgeOptimizer.executeFunction(
    'data-processor-001',
    'us-east',
    { data: [1, 2, 3, 4, 5] }
  );
  console.log('Ejecución:', executionResult);
  
  // Optimizar función
  const optimization = await edgeOptimizer.optimizeFunction('data-processor-001', 'us-east');
  console.log('Optimización:', optimization);
  
  // Balancear carga
  const loadBalance = await edgeOptimizer.balanceLoad('us-east');
  console.log('Balance de carga:', loadBalance);
}

// Ejemplo 5: CDN Regional
async function ejemploCDNRegional() {
  console.log('\n=== Ejemplo 5: CDN Regional ===');
  
  const cdn = new CDNManager();
  
  // Simular condiciones de red
  const networkCondition: NetworkCondition = {
    regionId: 'us-east',
    timestamp: new Date(),
    bandwidth: { upload: 50, download: 100 },
    latency: 50,
    packetLoss: 0.5,
    jitter: 5,
    connectionType: 'wifi',
    signalStrength: 85,
    quality: 'excellent'
  };
  
  // Entregar contenido
  const delivery = await cdn.deliverContent(
    'hero-image-001',
    'us-east',
    networkCondition,
    { quality: 'high' }
  );
  console.log('Entrega CDN:', delivery);
  
  // Pre-cargar contenido
  const preload = await cdn.preloadContent('api-js-lib', ['us-east', 'europe-west']);
  console.log('Pre-carga:', preload);
  
  // Estadísticas CDN
  const stats = cdn.getCDNStats();
  console.log('Estadísticas CDN:', stats);
  
  // Optimización CDN
  const optimization = await cdn.optimizeCDN();
  console.log('Optimización CDN:', optimization);
}

// Ejemplo 6: Compresión adaptativa
async function ejemploCompresionAdaptativa() {
  console.log('\n=== Ejemplo 6: Compresión Adaptativa ===');
  
  const compression = new CompressionEngine();
  
  const networkCondition: NetworkCondition = {
    regionId: 'us-east',
    timestamp: new Date(),
    bandwidth: { upload: 20, download: 50 },
    latency: 100,
    packetLoss: 1,
    jitter: 10,
    connectionType: 'cellular',
    signalStrength: 60,
    quality: 'fair'
  };
  
  // Comprimir datos
  const result = await compression.compressAdaptive(
    { users: [{ id: 1, name: 'Juan' }, { id: 2, name: 'Maria' }] },
    {
      mimeType: 'application/json',
      targetQuality: 'medium',
      networkCondition,
      timeout: 5000
    }
  );
  console.log('Compresión:', result);
  
  // Compresión en lote
  const batchResult = await compression.compressBatch([
    { data: 'texto largo...' },
    { data: 'otro texto...' },
    { data: 'más datos...' }
  ], {
    parallel: true,
    timeout: 10000
  });
  console.log('Compresión en lote:', batchResult);
  
  // Optimización
  const optimization = await compression.optimizeCompression();
  console.log('Optimización:', optimization);
  
  // Estadísticas
  const stats = compression.getCompressionStats();
  console.log('Estadísticas:', stats);
}

// Ejemplo 7: Métricas de performance
async function ejemploMetricasPerformance() {
  console.log('\n=== Ejemplo 7: Métricas de Performance ===');
  
  const metrics = new MetricsCollector();
  
  // Obtener métricas en tiempo real
  const realTimeMetrics = metrics.getRealTimeMetrics('us-east');
  console.log('Métricas tiempo real:', realTimeMetrics);
  
  // Obtener tendencias
  const latencyTrend = metrics.getMetricTrend('averageLatency', 'us-east', '24h');
  console.log('Tendencia latencia:', latencyTrend);
  
  // Obtener alertas activas
  const alerts = metrics.getActiveAlerts('warning');
  console.log('Alertas:', alerts);
  
  // Generar reporte
  const report = await metrics.generateOptimizationReport('us-east', {
    start: new Date(Date.now() - 24 * 60 * 60 * 1000),
    end: new Date()
  });
  console.log('Reporte:', report);
  
  // Estadísticas generales
  const overallStats = metrics.getOverallStats();
  console.log('Estadísticas generales:', overallStats);
}

// Ejemplo 8: Sistema completo integrado
async function ejemploSistemaCompleto() {
  console.log('\n=== Ejemplo 8: Sistema Completo Integrado ===');
  
  // Inicializar todos los servicios
  const analyzer = new LatencyAnalyzer();
  const router = new SmartRouter();
  const cache = new RegionalCache();
  const edge = new EdgeOptimizer();
  const cdn = new CDNManager();
  const compression = new CompressionEngine();
  const metrics = new MetricsCollector();
  
  try {
    // Paso 1: Análisis inicial
    console.log('Paso 1: Análisis de latencia...');
    await analyzer.startRegionMonitoring('us-east');
    const initialMetrics = analyzer.getRegionalMetrics('us-east');
    console.log('Métricas iniciales:', initialMetrics);
    
    // Paso 2: Optimización de routing
    console.log('\nPaso 2: Optimización de routing...');
    const request: OptimizationRequest = {
      id: 'full-opt-001',
      userId: 'user-456',
      regionId: 'us-east',
      endpoint: '/api/optimized-endpoint',
      timestamp: new Date(),
      priority: 'critical',
      requirements: {
        maxLatency: 150,
        minBandwidth: 20,
        maxPacketLoss: 0.5
      },
      routingPreference: {
        loadBalancing: true,
        failoverEnabled: true
      }
    };
    
    const routingResult = await router.findBestRoute(request);
    console.log('Routing optimizado:', routingResult);
    
    // Paso 3: Preparación de contenido
    console.log('\nPaso 3: Preparación de contenido...');
    await cache.set(
      'critical-data',
      { critical: true, data: 'important content' },
      { 
        regionId: 'us-east', 
        priority: 'high', 
        ttl: 7200,
        contentType: 'api-response' 
      }
    );
    
    // Paso 4: Despliegue de Edge Function
    console.log('\nPaso 4: Edge Function...');
    await edge.deployFunction({
      id: 'critical-processor',
      name: 'Procesador Crítico',
      regionId: 'us-east',
      code: 'processCriticalData()',
      timeout: 15,
      memory: 1024,
      concurrency: 10,
      coldStartTime: 0,
      responseTime: 0,
      errorRate: 0,
      version: '1.0.0',
      status: 'active'
    });
    
    // Paso 5: Configuración de CDN
    console.log('\nPaso 5: CDN...');
    await cdn.preloadContent('hero-image-001', ['us-east', 'europe-west', 'asia-pacific']);
    
    // Paso 6: Análisis de performance
    console.log('\nPaso 6: Métricas...');
    const performanceReport = await metrics.generateOptimizationReport('us-east', {
      start: new Date(Date.now() - 60 * 60 * 1000), // 1 hora
      end: new Date()
    });
    console.log('Reporte de performance:', performanceReport);
    
    // Resultado final
    console.log('\n✅ Sistema completo optimizado exitosamente');
    console.log('📊 Métricas finales:', {
      latencia: initialMetrics?.averageLatency,
      cacheHit: initialMetrics?.cacheHitRate,
      compression: initialMetrics?.compressionRatio,
      routingScore: routingResult.currentRoute.reliability
    });
    
  } catch (error) {
    console.error('❌ Error en optimización completa:', error);
  }
}

// Función principal para ejecutar ejemplos
async function main() {
  console.log('🚀 Sistema de Optimización de Latencia Regional - Ejemplos\n');
  
  const examples = [
    { name: 'Monitoreo de Latencia', func: ejemploMonitoreoLatencia },
    { name: 'Routing Inteligente', func: ejemploRoutingInteligente },
    { name: 'Caching Regional', func: ejemploCachingRegional },
    { name: 'Edge Functions', func: ejemploEdgeFunctions },
    { name: 'CDN Regional', func: ejemploCDNRegional },
    { name: 'Compresión Adaptativa', func: ejemploCompresionAdaptativa },
    { name: 'Métricas de Performance', func: ejemploMetricasPerformance },
    { name: 'Sistema Completo', func: ejemploSistemaCompleto }
  ];
  
  for (const example of examples) {
    try {
      await example.func();
      console.log(`\n✅ ${example.name} completado\n`);
      await new Promise(resolve => setTimeout(resolve, 1000)); // Pausa entre ejemplos
    } catch (error) {
      console.error(`❌ Error en ${example.name}:`, error);
    }
  }
  
  console.log('🎉 Todos los ejemplos completados');
}

// Ejecutar ejemplos si se llama directamente
if (require.main === module) {
  main().catch(console.error);
}

export {
  ejemploMonitoreoLatencia,
  ejemploRoutingInteligente,
  ejemploCachingRegional,
  ejemploEdgeFunctions,
  ejemploCDNRegional,
  ejemploCompresionAdaptativa,
  ejemploMetricasPerformance,
  ejemploSistemaCompleto,
  main
};
import { LatencyMeasurement, NetworkCondition, Region, Route, OptimizationRequest, RegionalSettings } from '../types';

/**
 * Utilidades para optimización de latencia y performance
 */

/**
 * Optimiza el routing basado en múltiples factores
 */
export function optimizeRouting(
  source: { lat: number; lon: number },
  destinations: Region[],
  currentConditions: NetworkCondition[]
): Route[] {
  const routes: Route[] = [];
  
  for (const destination of destinations) {
    // Calcular métricas para esta ruta
    const route: Route = {
      id: `route-${source.lat}-${source.lon}-${destination.id}`,
      from: 'user-location',
      to: destination.id,
      path: generateOptimalPath(source, destination),
      latency: estimateRouteLatency(source, destination, currentConditions),
      bandwidth: calculateRouteBandwidth(destination, currentConditions),
      reliability: calculateRouteReliability(destination, currentConditions),
      cost: calculateRoutingCost(destination),
      active: true,
      lastChecked: new Date()
    };
    
    routes.push(route);
  }
  
  // Ordenar por score combinado (latencia, confiabilidad, costo)
  return routes.sort((a, b) => {
    const scoreA = (1000 / a.latency) * a.reliability * (1 - a.cost / 100);
    const scoreB = (1000 / b.latency) * b.reliability * (1 - b.cost / 100);
    return scoreB - scoreA;
  });
}

/**
 * Genera el path óptimo para una ruta
 */
function generateOptimalPath(source: { lat: number; lon: number }, destination: Region): string[] {
  const path: string[] = [];
  
  // Agregar puntos intermedios basados en la distancia
  const distance = calculateDistance(source, destination.coordinates);
  
  if (distance > 5000) { // Rutas intercontinentales
    path.push('user-device');
    path.push('local-router');
    path.push('isp-gateway');
    path.push('regional-peering-point');
    path.push('transoceanic-cable');
    path.push('destination-gateway');
    path.push('regional-datacenter');
    path.push('destination-server');
  } else if (distance > 1000) { // Rutas nacionales/large regional
    path.push('user-device');
    path.push('local-network');
    path.push('isp-pop');
    path.push('regional-hub');
    path.push('destination-datacenter');
    path.push('destination-server');
  } else { // Rutas locales
    path.push('user-device');
    path.push('local-router');
    path.push('isp-pop');
    path.push('destination-server');
  }
  
  return path;
}

/**
 * Estima la latencia de una ruta
 */
function estimateRouteLatency(
  source: { lat: number; lon: number },
  destination: Region,
  conditions: NetworkCondition[]
): number {
  const baseLatency = destination.performance.averageLatency;
  const distance = calculateDistance(source, destination.coordinates);
  
  // Agregar latencia por distancia
  const distanceLatency = Math.min(distance / 1000 * 10, 500); // 10ms por 1000km, max 500ms
  
  // Agregar latencia por condiciones de red actuales
  const conditionPenalty = conditions.length > 0 ? 
    conditions.reduce((sum, c) => sum + (c.latency - destination.bandwidth.latency), 0) / conditions.length : 0;
  
  // Factor de congestión de la red
  const congestionFactor = Math.random() * 0.3 + 0.85; // 85-115%
  
  return Math.round((baseLatency + distanceLatency + Math.max(0, conditionPenalty)) * congestionFactor);
}

/**
 * Calcula el ancho de banda de la ruta
 */
function calculateRouteBandwidth(destination: Region, conditions: NetworkCondition[]): number {
  const baseBandwidth = destination.bandwidth.download;
  
  if (conditions.length === 0) return baseBandwidth;
  
  // Usar el peor caso de las condiciones actuales
  const minBandwidth = conditions.reduce((min, c) => 
    Math.min(min, c.bandwidth.download), baseBandwidth);
  
  return Math.round(minBandwidth * 0.8); // Factor de seguridad del 80%
}

/**
 * Calcula la confiabilidad de la ruta
 */
function calculateRouteReliability(destination: Region, conditions: NetworkCondition[]): number {
  let reliability = destination.performance.successRate;
  
  // Ajustar por condiciones actuales
  for (const condition of conditions) {
    if (condition.packetLoss > 5) {
      reliability -= 10;
    } else if (condition.packetLoss > 1) {
      reliability -= 5;
    }
    
    if (condition.jitter > 100) {
      reliability -= 5;
    }
  }
  
  return Math.max(0, Math.min(100, reliability));
}

/**
 * Calcula el costo relativo del routing
 */
function calculateRoutingCost(destination: Region): number {
  // Costos base por región
  const baseCosts = {
    'us-east': 10,
    'us-west': 12,
    'europe-west': 15,
    'asia-pacific': 25,
    'south-america': 30,
    'africa': 40
  };
  
  let cost = baseCosts[destination.id as keyof typeof baseCosts] || 20;
  
  // Ajustar por uso actual del servidor
  const serverLoad = destination.serverLocations.reduce((sum, server) => sum + server.load, 0) / destination.serverLocations.length;
  cost += (serverLoad / 100) * 20; // Hasta +20 por alta carga
  
  return Math.min(100, cost);
}

/**
 * Genera recomendaciones de optimización
 */
export function generateOptimizationRecommendations(
  request: OptimizationRequest,
  availableRegions: Region[],
  currentConditions: NetworkCondition[]
): string[] {
  const recommendations: string[] = [];
  
  // Análisis de latencia
  const optimalLatency = request.requirements.maxLatency;
  const currentBestLatency = Math.min(...availableRegions.map(r => r.performance.averageLatency));
  
  if (currentBestLatency > optimalLatency) {
    recommendations.push(`La mejor latencia disponible (${currentBestLatency}ms) excede el requerimiento (${optimalLatency}ms)`);
    recommendations.push('Considerar implementar edge caching o CDN más cercano');
  }
  
  // Análisis de ancho de banda
  const optimalBandwidth = request.requirements.minBandwidth;
  const currentBestBandwidth = Math.max(...availableRegions.map(r => r.bandwidth.download));
  
  if (currentBestBandwidth < optimalBandwidth) {
    recommendations.push(`El ancho de banda máximo disponible (${currentBestBandwidth}Mbps) es insuficiente (${optimalBandwidth}Mbps requerido)`);
    recommendations.push('Implementar compresión adaptativa y streaming progresivo');
  }
  
  // Análisis de pérdida de paquetes
  const acceptableLoss = request.requirements.maxPacketLoss;
  const regionsWithLowLoss = availableRegions.filter(r => {
    const avgLoss = r.serverLocations.reduce((sum, s) => sum + (s.responseTime > 100 ? 2 : 0.5), 0) / r.serverLocations.length;
    return avgLoss < acceptableLoss;
  });
  
  if (regionsWithLowLoss.length === 0) {
    recommendations.push('Ninguna región cumple con los requisitos de pérdida de paquetes');
    recommendations.push('Implementar retry automático y corrección de errores');
  }
  
  // Recomendaciones específicas por prioridad
  switch (request.priority) {
    case 'critical':
      recommendations.push('Priorizar baja latencia sobre ancho de banda');
      recommendations.push('Habilitar prefetching agresivo');
      recommendations.push('Usar el servidor más cercano disponible');
      break;
    case 'high':
      recommendations.push('Balancear latencia y confiabilidad');
      recommendations.push('Habilitar caching inteligente');
      break;
    case 'normal':
      recommendations.push('Optimizar para eficiencia de recursos');
      recommendations.push('Usar compresión adaptativa');
      break;
    case 'low':
      recommendations.push('Priorizar costo sobre performance');
      recommendations.push('Usar el servidor más económico disponible');
      break;
  }
  
  return recommendations;
}

/**
 * Calcula la distancia entre dos puntos
 */
function calculateDistance(
  point1: { lat: number; lon: number },
  point2: { lat: number; lon: number }
): number {
  const R = 6371; // Radio de la Tierra en km
  const dLat = (point2.lat - point1.lat) * Math.PI / 180;
  const dLon = (point2.lon - point1.lon) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(point1.lat * Math.PI / 180) * Math.cos(point2.lat * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * Optimiza las configuraciones regionales
 */
export function optimizeRegionalSettings(
  region: Region,
  conditions: NetworkCondition[],
  request: OptimizationRequest
): RegionalSettings {
  const avgLatency = conditions.reduce((sum, c) => sum + c.latency, 0) / conditions.length;
  const avgBandwidth = conditions.reduce((sum, c) => sum + c.bandwidth.download, 0) / conditions.length;
  const avgPacketLoss = conditions.reduce((sum, c) => sum + c.packetLoss, 0) / conditions.length;
  
  let optimizationLevel: 'minimal' | 'balanced' | 'aggressive';
  let features: RegionalSettings['features'];
  
  // Determinar nivel de optimización basado en condiciones
  if (avgLatency > 500 || avgBandwidth < 5 || avgPacketLoss > 5) {
    optimizationLevel = 'aggressive';
    features = {
      prefetching: true,
      compression: true,
      caching: true,
      edgeProcessing: true,
      realTimeOptimization: true
    };
  } else if (avgLatency > 200 || avgBandwidth < 20 || avgPacketLoss > 2) {
    optimizationLevel = 'balanced';
    features = {
      prefetching: true,
      compression: true,
      caching: true,
      edgeProcessing: false,
      realTimeOptimization: true
    };
  } else {
    optimizationLevel = 'minimal';
    features = {
      prefetching: false,
      compression: true,
      caching: true,
      edgeProcessing: false,
      realTimeOptimization: false
    };
  }
  
  return {
    regionId: region.id,
    enabled: true,
    priority: request.priority === 'critical' ? 10 : 
              request.priority === 'high' ? 8 :
              request.priority === 'normal' ? 5 : 3,
    optimizationLevel,
    features,
    limits: {
      maxCacheSize: optimizationLevel === 'aggressive' ? 1024 * 1024 * 1024 : // 1GB
                     optimizationLevel === 'balanced' ? 512 * 1024 * 1024 : // 512MB
                     256 * 1024 * 1024, // 256MB
      maxBandwidth: avgBandwidth * 0.8, // 80% del ancho de banda promedio
      maxConcurrentRequests: request.priority === 'critical' ? 100 :
                             request.priority === 'high' ? 50 : 25,
      timeoutMs: Math.min(avgLatency * 10, 30000) // Max 30 segundos
    }
  };
}

/**
 * Predice la latencia futura basada en tendencias
 */
export function predictFutureLatency(
  historicalData: LatencyMeasurement[],
  timeHorizon: number = 60 // minutos
): { predicted: number; confidence: number; trend: 'increasing' | 'decreasing' | 'stable' } {
  if (historicalData.length < 5) {
    return {
      predicted: 0,
      confidence: 0,
      trend: 'stable'
    };
  }
  
  // Análisis de tendencia simple
  const recent = historicalData.slice(-10);
  const older = historicalData.slice(-20, -10);
  
  const recentAvg = recent.reduce((sum, m) => sum + m.latency, 0) / recent.length;
  const olderAvg = older.reduce((sum, m) => sum + m.latency, 0) / older.length;
  
  let trend: 'increasing' | 'decreasing' | 'stable';
  if (recentAvg > olderAvg * 1.1) {
    trend = 'increasing';
  } else if (recentAvg < olderAvg * 0.9) {
    trend = 'decreasing';
  } else {
    trend = 'stable';
  }
  
  // Predicción basada en tendencia
  const changeRate = trend === 'increasing' ? 0.02 :
                     trend === 'decreasing' ? -0.02 : 0;
  
  const predicted = Math.max(0, recentAvg * (1 + changeRate * timeHorizon / 60));
  
  // Calcular confianza basada en variabilidad
  const variance = recent.reduce((sum, m) => sum + Math.pow(m.latency - recentAvg, 2), 0) / recent.length;
  const confidence = Math.max(0, 1 - Math.sqrt(variance) / recentAvg);
  
  return {
    predicted: Math.round(predicted),
    confidence: Math.round(confidence * 100) / 100,
    trend
  };
}

/**
 * Optimiza el prefetching basado en patrones de uso
 */
export function optimizePrefetching(
  requestHistory: OptimizationRequest[],
  timeWindow: number = 3600 // 1 hora en segundos
): { suggestedContent: string[]; priority: Record<string, number> } {
  const now = new Date();
  const recentRequests = requestHistory.filter(r => 
    (now.getTime() - r.timestamp.getTime()) / 1000 < timeWindow
  );
  
  // Analizar patrones de acceso
  const contentUsage: Record<string, number> = {};
  const endpointPopularity: Record<string, number> = {};
  
  for (const request of recentRequests) {
    contentUsage[request.endpoint] = (contentUsage[request.endpoint] || 0) + 1;
    endpointPopularity[request.endpoint] = (endpointPopularity[request.endpoint] || 0) + 1;
  }
  
  // Generar sugerencias de prefetching
  const suggestedContent = Object.entries(contentUsage)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 10)
    .map(([endpoint]) => endpoint);
  
  // Calcular prioridades (normalizadas 0-100)
  const maxUsage = Math.max(...Object.values(contentUsage));
  const priority: Record<string, number> = {};
  
  Object.entries(contentUsage).forEach(([endpoint, usage]) => {
    priority[endpoint] = Math.round((usage / maxUsage) * 100);
  });
  
  return { suggestedContent, priority };
}

/**
 * Calcula el ROI de las optimizaciones aplicadas
 */
export function calculateOptimizationROI(
  beforeMetrics: PerformanceMetrics,
  afterMetrics: PerformanceMetrics,
  costs: { computational: number; bandwidth: number; storage: number }
): { 
  savings: number; 
  roi: number; 
  improvements: {
    latencyReduction: number;
    bandwidthSavings: number;
    reliabilityImprovement: number;
  };
} {
  // Calcular mejoras en performance
  const latencyReduction = ((beforeMetrics.averageLatency - afterMetrics.averageLatency) / beforeMetrics.averageLatency) * 100;
  const bandwidthSavings = ((afterMetrics.bandwidthUtilization - beforeMetrics.bandwidthUtilization) / 100) * 100; // Asumiendo optimización de uso
  const reliabilityImprovement = afterMetrics.successRate - beforeMetrics.successRate;
  
  // Calcular ahorros estimados (en unidades monetarias relativas)
  const latencySavings = Math.max(0, latencyReduction * 0.1); // $0.10 por % de reducción
  const bandwidthSavingsAmount = bandwidthSavings * 0.05; // $0.05 por % de ahorro
  const reliabilitySavings = reliabilityImprovement * 0.2; // $0.20 por % de mejora
  
  const totalSavings = latencySavings + bandwidthSavingsAmount + reliabilitySavings;
  const totalCosts = costs.computational + costs.bandwidth + costs.storage;
  const roi = ((totalSavings - totalCosts) / totalCosts) * 100;
  
  return {
    savings: Math.round(totalSavings * 100) / 100,
    roi: Math.round(roi * 100) / 100,
    improvements: {
      latencyReduction: Math.round(latencyReduction * 100) / 100,
      bandwidthSavings: Math.round(bandwidthSavings * 100) / 100,
      reliabilityImprovement: Math.round(reliabilityImprovement * 100) / 100
    }
  };
}
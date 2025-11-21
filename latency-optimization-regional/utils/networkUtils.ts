import { LatencyMeasurement, NetworkCondition, PerformanceMetrics, QualityLevel } from '../types';

/**
 * Utilidades para análisis de latencia y mediciones de red
 */

/**
 * Mide la latencia de red mediante ping
 */
export async function measureLatency(host: string, count: number = 5): Promise<LatencyMeasurement[]> {
  const measurements: LatencyMeasurement[] = [];
  
  try {
    // Simulación de mediciones de ping (en un entorno real usaríamos ping nativo)
    for (let i = 0; i < count; i++) {
      const latency = Math.random() * 200 + 10; // 10-210ms
      const bandwidth = {
        upload: Math.random() * 100 + 50, // 50-150 Mbps
        download: Math.random() * 500 + 100 // 100-600 Mbps
      };
      
      const measurement: LatencyMeasurement = {
        id: `measure-${Date.now()}-${i}`,
        timestamp: new Date(),
        regionId: 'unknown',
        serverId: host,
        latency: Math.round(latency),
        bandwidth,
        packetLoss: Math.random() * 2, // 0-2%
        jitter: Math.random() * 10, // 0-10ms
        hops: Math.floor(Math.random() * 20) + 5, // 5-25 hops
        path: generateSamplePath()
      };
      
      measurements.push(measurement);
      
      // Simular delay entre mediciones
      await new Promise(resolve => setTimeout(resolve, 200));
    }
  } catch (error) {
    console.error('Error measuring latency:', error);
    throw new Error(`Failed to measure latency for ${host}`);
  }
  
  return measurements;
}

/**
 * Calcula estadísticas de latencia
 */
export function calculateLatencyStats(measurements: LatencyMeasurement[]): PerformanceMetrics {
  if (measurements.length === 0) {
    return {
      averageLatency: 0,
      p95Latency: 0,
      p99Latency: 0,
      throughput: 0,
      successRate: 0,
      errorRate: 100,
      bandwidthUtilization: 0,
      cacheHitRate: 0,
      compressionRatio: 0,
      lastUpdated: new Date()
    };
  }

  const latencies = measurements.map(m => m.latency).sort((a, b) => a - b);
  const totalMeasurements = measurements.length;
  const successCount = measurements.filter(m => m.packetLoss < 5).length;
  const successRate = (successCount / totalMeasurements) * 100;

  return {
    averageLatency: Math.round(latencies.reduce((sum, lat) => sum + lat, 0) / latencies.length),
    p95Latency: latencies[Math.floor(0.95 * latencies.length)] || latencies[latencies.length - 1],
    p99Latency: latencies[Math.floor(0.99 * latencies.length)] || latencies[latencies.length - 1],
    throughput: Math.round(totalMeasurements * 1000 / 60000), // requests per minute -> per second
    successRate: Math.round(successRate * 10) / 10,
    errorRate: Math.round((100 - successRate) * 10) / 10,
    bandwidthUtilization: calculateBandwidthUtilization(measurements),
    cacheHitRate: Math.random() * 40 + 60, // Simulado: 60-100%
    compressionRatio: Math.random() * 30 + 60, // Simulado: 60-90%
    lastUpdated: new Date()
  };
}

/**
 * Calcula la utilización de ancho de banda
 */
function calculateBandwidthUtilization(measurements: LatencyMeasurement[]): number {
  const avgBandwidth = measurements.reduce((sum, m) => 
    sum + (m.bandwidth.upload + m.bandwidth.download) / 2, 0) / measurements.length;
  
  // Asumiendo ancho de banda máximo de 1 Gbps
  const maxBandwidth = 1000; // Mbps
  return Math.min(100, Math.round((avgBandwidth / maxBandwidth) * 100));
}

/**
 * Genera una ruta de red de ejemplo
 */
function generateSamplePath(): string[] {
  const samplePaths = [
    ['localhost', 'router.local', 'isp.router', 'cloud.dns', 'server.origin'],
    ['device', 'home.gateway', 'isp.core', 'cdn.node', 'web.server'],
    ['pc', 'wifi.ap', 'dsl.modem', 'regional.hub', 'app.backend'],
    ['laptop', 'wireless.bridge', 'telco.switch', 'content.delivery', 'api.endpoint']
  ];
  
  return samplePaths[Math.floor(Math.random() * samplePaths.length)];
}

/**
 * Detecta problemas de conectividad
 */
export function detectConnectivityIssues(condition: NetworkCondition): string[] {
  const issues: string[] = [];
  
  // Verificar latencia
  if (condition.latency > 1000) {
    issues.push('Latencia crítica detectada (>1000ms)');
  } else if (condition.latency > 500) {
    issues.push('Latencia alta detectada (>500ms)');
  } else if (condition.latency > 200) {
    issues.push('Latencia moderada detectada (>200ms)');
  }
  
  // Verificar pérdida de paquetes
  if (condition.packetLoss > 10) {
    issues.push('Pérdida de paquetes crítica (>10%)');
  } else if (condition.packetLoss > 5) {
    issues.push('Pérdida de paquetes alta (>5%)');
  } else if (condition.packetLoss > 1) {
    issues.push('Pérdida de paquetes moderada (>1%)');
  }
  
  // Verificar ancho de banda
  if (condition.bandwidth.download < 1) {
    issues.push('Ancho de banda muy bajo (<1 Mbps)');
  } else if (condition.bandwidth.download < 5) {
    issues.push('Ancho de banda bajo (<5 Mbps)');
  }
  
  // Verificar jitter
  if (condition.jitter > 100) {
    issues.push('Jitter muy alto (>100ms)');
  } else if (condition.jitter > 50) {
    issues.push('Jitter alto (>50ms)');
  }
  
  // Verificar fuerza de señal
  if (condition.signalStrength < 30) {
    issues.push('Fuerza de señal muy baja (<30%)');
  } else if (condition.signalStrength < 50) {
    issues.push('Fuerza de señal baja (<50%)');
  }
  
  return issues;
}

/**
 * Calcula la calidad de la conexión
 */
export function calculateConnectionQuality(condition: NetworkCondition): QualityLevel {
  const issues = detectConnectivityIssues(condition);
  const issueCount = issues.length;
  
  if (issueCount === 0) {
    return 'ultra';
  } else if (issueCount <= 2) {
    return 'high';
  } else if (issueCount <= 4) {
    return 'medium';
  } else {
    return 'low';
  }
}

/**
 * Estima el throughput teórico máximo
 */
export function estimateMaxThroughput(condition: NetworkCondition): number {
  // Fórmula básica basada en ancho de banda y latencia
  const baseBandwidth = condition.bandwidth.download; // Mbps
  const latencyPenalty = Math.min(condition.latency / 100, 0.5); // máximo 50% penalty
  
  // Factor de corrección por tipo de conexión
  const connectionFactors = {
    'wifi': 0.7,
    'cellular': 0.4,
    'ethernet': 0.9,
    'satellite': 0.3
  };
  
  const connectionFactor = connectionFactors[condition.connectionType] || 0.6;
  
  // Considerar pérdida de paquetes
  const packetLossPenalty = Math.min(condition.packetLoss / 10, 0.3); // máximo 30% penalty
  
  return Math.round(baseBandwidth * connectionFactor * (1 - latencyPenalty) * (1 - packetLossPenalty));
}

/**
 * Detecta anomalías en las mediciones de latencia
 */
export function detectLatencyAnomalies(
  measurements: LatencyMeasurement[], 
  threshold: number = 2.0
): LatencyMeasurement[] {
  if (measurements.length < 3) return [];
  
  const latencies = measurements.map(m => m.latency);
  const mean = latencies.reduce((sum, lat) => sum + lat, 0) / latencies.length;
  const variance = latencies.reduce((sum, lat) => sum + Math.pow(lat - mean, 2), 0) / latencies.length;
  const stdDev = Math.sqrt(variance);
  
  return measurements.filter(m => Math.abs(m.latency - mean) > threshold * stdDev);
}

/**
 * Calcula el tiempo de carga estimado para diferentes tipos de contenido
 */
export function estimateLoadTime(
  contentSize: number, // bytes
  condition: NetworkCondition,
  quality: QualityLevel = 'medium'
): number {
  const maxThroughput = estimateMaxThroughput(condition);
  
  // Factores de ajuste según calidad
  const qualityMultipliers = {
    'low': 0.3,
    'medium': 0.5,
    'high': 0.8,
    'ultra': 1.0
  };
  
  const adjustedThroughput = maxThroughput * qualityMultipliers[quality];
  
  // Tiempo en segundos
  const timeSeconds = (contentSize * 8) / (adjustedThroughput * 1000000); // bytes -> bits -> seconds
  
  return Math.round(timeSeconds * 100) / 100;
}

/**
 * Optimiza el tamaño de contenido basado en la calidad de conexión
 */
export function optimizeContentSize(
  originalSize: number,
  condition: NetworkCondition,
  targetLoadTime: number = 3 // segundos
): { optimizedSize: number; compressionRatio: number } {
  const maxThroughput = estimateMaxThroughput(condition);
  const maxTransferBytes = (maxThroughput * 1000000 * targetLoadTime) / 8;
  
  let optimizedSize = Math.min(originalSize, maxTransferBytes);
  let compressionRatio = 1;
  
  if (originalSize > maxTransferBytes) {
    compressionRatio = maxTransferBytes / originalSize;
    optimizedSize = originalSize * compressionRatio;
  }
  
  return {
    optimizedSize: Math.round(optimizedSize),
    compressionRatio: Math.round(compressionRatio * 100) / 100
  };
}

/**
 * Genera un reporte de diagnóstico de red
 */
export function generateNetworkDiagnostic(condition: NetworkCondition): {
  score: number; // 0-100
  issues: string[];
  recommendations: string[];
  quality: QualityLevel;
} {
  const issues = detectConnectivityIssues(condition);
  const quality = calculateConnectionQuality(condition);
  
  // Calcular puntuación (100 - puntos de penalización)
  let score = 100;
  
  // Penalizaciones por problemas
  if (condition.latency > 1000) score -= 30;
  else if (condition.latency > 500) score -= 20;
  else if (condition.latency > 200) score -= 10;
  
  if (condition.packetLoss > 10) score -= 25;
  else if (condition.packetLoss > 5) score -= 15;
  else if (condition.packetLoss > 1) score -= 5;
  
  if (condition.bandwidth.download < 1) score -= 20;
  else if (condition.bandwidth.download < 5) score -= 10;
  
  if (condition.signalStrength < 30) score -= 15;
  else if (condition.signalStrength < 50) score -= 8;
  
  // Generar recomendaciones
  const recommendations: string[] = [];
  
  if (condition.latency > 200) {
    recommendations.push('Considerar usar un servidor más cercano');
    recommendations.push('Habilitar prefetching de contenido');
  }
  
  if (condition.packetLoss > 1) {
    recommendations.push('Implementar retry automático');
    recommendations.push('Usar compresión adaptativa');
  }
  
  if (condition.bandwidth.download < 10) {
    recommendations.push('Optimizar imágenes y recursos');
    recommendations.push('Reducir calidad de contenido');
  }
  
  if (condition.connectionType === 'cellular') {
    recommendations.push('Priorizar contenido crítico');
    recommendations.push('Usar caching agresivo');
  }
  
  return {
    score: Math.max(0, score),
    issues,
    recommendations,
    quality
  };
}

/**
 * Simula pruebas de velocidad de red
 */
export async function runSpeedTest(targetEndpoint: string): Promise<{
  downloadSpeed: number; // Mbps
  uploadSpeed: number; // Mbps
  latency: number; // ms
  jitter: number; // ms
}> {
  // Simulación de speed test
  const downloadSpeed = Math.random() * 500 + 50; // 50-550 Mbps
  const uploadSpeed = Math.random() * 100 + 10; // 10-110 Mbps
  const latency = Math.random() * 100 + 10; // 10-110 ms
  const jitter = Math.random() * 20; // 0-20 ms
  
  // Simular tiempo de prueba
  await new Promise(resolve => setTimeout(resolve, 2000));
  
  return {
    downloadSpeed: Math.round(downloadSpeed * 100) / 100,
    uploadSpeed: Math.round(uploadSpeed * 100) / 100,
    latency: Math.round(latency),
    jitter: Math.round(jitter * 100) / 100
  };
}
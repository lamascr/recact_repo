import { AdaptiveCompressionConfig, CompressionSettings, CompressionStrategy, NetworkCondition, QualityLevel } from '../types';

export interface CompressionResult {
  compressed: boolean;
  originalSize: number;
  compressedSize: number;
  compressionRatio: number;
  algorithm: 'gzip' | 'brotli' | 'deflate' | 'none';
  quality: QualityLevel;
  timeTaken: number;
  strategy: string;
}

export interface CompressionJob {
  id: string;
  inputData: any;
  targetSize?: number;
  qualityPreference?: QualityLevel;
  networkCondition?: NetworkCondition;
  timeout?: number;
  priority: 'low' | 'normal' | 'high';
}

export class CompressionEngine {
  private config: AdaptiveCompressionConfig;
  private activeJobs: Map<string, CompressionJob> = new Map();
  private compressionStats: Map<string, {
    totalCompressed: number;
    totalSizeReduction: number;
    averageCompressionRatio: number;
    algorithmUsage: Record<string, number>;
  }> = new Map();
  private algorithms = {
    gzip: {
      name: 'gzip',
      supportedLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      bestFor: ['text', 'json', 'html', 'css', 'js'],
      speed: 'medium',
      compression: 'good'
    },
    brotli: {
      name: 'brotli',
      supportedLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
      bestFor: ['json', 'html', 'css', 'js', 'text'],
      speed: 'slow',
      compression: 'excellent'
    },
    deflate: {
      name: 'deflate',
      supportedLevels: [1, 2, 3, 4, 5, 6, 7, 8, 9],
      bestFor: ['text', 'binary'],
      speed: 'fast',
      compression: 'medium'
    }
  };
  private mimeTypeOptimization: Record<string, {
    preferredAlgorithm: string;
    optimalLevel: number;
    threshold: number; // Minimum size to compress
  }> = {
    'application/json': { preferredAlgorithm: 'brotli', optimalLevel: 6, threshold: 1024 },
    'text/html': { preferredAlgorithm: 'gzip', optimalLevel: 6, threshold: 512 },
    'text/css': { preferredAlgorithm: 'gzip', optimalLevel: 6, threshold: 512 },
    'application/javascript': { preferredAlgorithm: 'brotli', optimalLevel: 7, threshold: 1024 },
    'text/plain': { preferredAlgorithm: 'gzip', optimalLevel: 5, threshold: 256 },
    'image/jpeg': { preferredAlgorithm: 'none', optimalLevel: 0, threshold: 0 },
    'image/png': { preferredAlgorithm: 'none', optimalLevel: 0, threshold: 0 },
    'application/pdf': { preferredAlgorithm: 'none', optimalLevel: 0, threshold: 0 }
  };

  constructor(config?: Partial<AdaptiveCompressionConfig>) {
    this.config = {
      enabled: true,
      strategy: 'balanced',
      qualityLevels: {
        low: { format: 'jpeg', quality: 60, progressive: false, optimize: true, lossless: false },
        medium: { format: 'jpeg', quality: 75, progressive: true, optimize: true, lossless: false },
        high: { format: 'webp', quality: 85, progressive: true, optimize: true, lossless: false },
        ultra: { format: 'avif', quality: 95, progressive: true, optimize: true, lossless: true }
      },
      thresholds: {
        bandwidth: { low: 1, medium: 10, high: 50 },
        latency: { low: 500, medium: 200, high: 100 }
      },
      ...config
    };
  }

  /**
   * Comprime datos usando estrategia adaptativa
   */
  async compressAdaptive(
    data: any,
    options: {
      mimeType?: string;
      targetQuality?: QualityLevel;
      networkCondition?: NetworkCondition;
      maxSize?: number;
      timeout?: number;
    } = {}
  ): Promise<CompressionResult> {
    const {
      mimeType = 'application/octet-stream',
      targetQuality,
      networkCondition,
      maxSize,
      timeout = 30000
    } = options;

    const startTime = Date.now();

    // Determinar estrategia óptima
    const strategy = this.selectCompressionStrategy(data, {
      mimeType,
      targetQuality,
      networkCondition,
      maxSize
    });

    // Verificar si debe comprimirse
    if (!this.shouldCompress(data, strategy)) {
      return {
        compressed: false,
        originalSize: this.calculateSize(data),
        compressedSize: this.calculateSize(data),
        compressionRatio: 0,
        algorithm: 'none',
        quality: targetQuality || 'medium',
        timeTaken: Date.now() - startTime,
        strategy: 'no-compression'
      };
    }

    // Ejecutar compresión
    const result = await this.executeCompression(data, strategy, timeout);
    
    // Actualizar estadísticas
    this.updateCompressionStats(result.algorithm, result.compressionRatio, result.originalSize, result.compressedSize);

    return result;
  }

  /**
   * Selecciona la estrategia de compresión óptima
   */
  private selectCompressionStrategy(
    data: any,
    context: {
      mimeType: string;
      targetQuality?: QualityLevel;
      networkCondition?: NetworkCondition;
      maxSize?: number;
    }
  ): CompressionStrategy {
    const { mimeType, targetQuality, networkCondition, maxSize } = context;

    // Determinar algoritmo basado en tipo MIME
    let algorithm = this.mimeTypeOptimization[mimeType]?.preferredAlgorithm || 'gzip';
    let level = this.mimeTypeOptimization[mimeType]?.optimalLevel || 6;

    // Ajustar basado en condiciones de red
    if (networkCondition) {
      const strategy = this.adjustStrategyForNetwork(networkCondition, targetQuality);
      if (strategy.algorithm && strategy.level) {
        algorithm = strategy.algorithm;
        level = strategy.level;
      }
    }

    // Considerar tamaño objetivo
    if (maxSize) {
      const targetRatio = maxSize / this.calculateSize(data);
      if (targetRatio < 0.5) {
        // Necesita compresión agresiva
        level = Math.min(level + 2, 9);
      } else if (targetRatio > 0.8) {
        // Puede usar compresión más rápida
        level = Math.max(level - 1, 1);
      }
    }

    return {
      type: algorithm as any,
      level,
      threshold: this.mimeTypeOptimization[mimeType]?.threshold || 1024,
      mimeTypes: [mimeType],
      enabled: true
    };
  }

  /**
   * Ajusta la estrategia basada en condiciones de red
   */
  private adjustStrategyForNetwork(
    condition: NetworkCondition,
    targetQuality?: QualityLevel
  ): { algorithm?: string; level?: number } {
    const bandwidth = condition.bandwidth.download;
    const latency = condition.latency;
    const quality = calculateConnectionQuality(condition);

    // Estrategia basada en estrategia configurada
    switch (this.config.strategy) {
      case 'throughput':
        // Priorizar velocidad sobre ratio de compresión
        if (quality === 'poor' || quality === 'critical') {
          return { algorithm: 'deflate', level: 3 };
        } else if (latency > 200) {
          return { algorithm: 'gzip', level: 4 };
        } else {
          return { algorithm: 'gzip', level: 6 };
        }

      case 'latency':
        // Priorizar baja latencia
        if (latency > 500) {
          return { algorithm: 'deflate', level: 2 };
        } else if (latency > 200) {
          return { algorithm: 'gzip', level: 4 };
        } else {
          return { algorithm: 'gzip', level: 6 };
        }

      case 'bandwidth':
        // Priorizar ahorro de ancho de banda
        if (bandwidth < 5) {
          return { algorithm: 'brotli', level: 8 };
        } else if (bandwidth < 20) {
          return { algorithm: 'gzip', level: 7 };
        } else {
          return { algorithm: 'gzip', level: 5 };
        }

      case 'balanced':
      default:
        // Balance óptimo
        if (quality === 'poor' || quality === 'critical') {
          return { algorithm: 'deflate', level: 4 };
        } else if (quality === 'fair') {
          return { algorithm: 'gzip', level: 6 };
        } else {
          // Buena calidad de conexión - usar brotli si está disponible
          return { algorithm: 'brotli', level: 6 };
        }
    }
  }

  /**
   * Determina si los datos deben comprimirse
   */
  private shouldCompress(data: any, strategy: CompressionStrategy): boolean {
    const size = this.calculateSize(data);
    
    // No comprimir si es muy pequeño
    if (size < strategy.threshold) {
      return false;
    }

    // No comprimir si está deshabilitado
    if (!this.config.enabled || !strategy.enabled) {
      return false;
    }

    // No comprimir datos que ya están comprimidos
    const alreadyCompressed = this.isAlreadyCompressed(data);
    if (alreadyCompressed) {
      return false;
    }

    return true;
  }

  /**
   * Verifica si los datos ya están comprimidos
   */
  private isAlreadyCompressed(data: any): boolean {
    if (typeof data !== 'string') return false;
    
    // Verificar headers de compresión comunes
    const compressedHeaders = [
      'x-compressed',
      'content-encoding',
      'x-gzip'
    ];
    
    return compressedHeaders.some(header => 
      typeof data === 'string' && data.includes(header)
    );
  }

  /**
   * Calcula el tamaño de los datos
   */
  private calculateSize(data: any): number {
    try {
      if (typeof data === 'string') {
        return data.length * 2; // UTF-16 = 2 bytes por caracter
      }
      return JSON.stringify(data).length * 2;
    } catch {
      return 100; // Tamaño por defecto si no se puede calcular
    }
  }

  /**
   * Ejecuta la compresión
   */
  private async executeCompression(
    data: any,
    strategy: CompressionStrategy,
    timeout: number
  ): Promise<CompressionResult> {
    const startTime = Date.now();
    const originalSize = this.calculateSize(data);

    let compressedData: any;
    let algorithm = strategy.type;

    try {
      // Simular compresión con timeout
      compressedData = await this.simulateCompression(data, strategy, timeout);
      
      const compressedSize = this.calculateSize(compressedData);
      const compressionRatio = originalSize > 0 ? 
        (1 - compressedSize / originalSize) * 100 : 0;

      return {
        compressed: true,
        originalSize,
        compressedSize,
        compressionRatio: Math.round(compressionRatio * 100) / 100,
        algorithm: strategy.type as any,
        quality: this.determineQualityLevel(compressionRatio),
        timeTaken: Date.now() - startTime,
        strategy: `adaptive-${algorithm}-level${strategy.level}`
      };

    } catch (error) {
      console.error('Compression failed:', error);
      return {
        compressed: false,
        originalSize,
        compressedSize: originalSize,
        compressionRatio: 0,
        algorithm: 'none',
        quality: 'medium',
        timeTaken: Date.now() - startTime,
        strategy: 'failed'
      };
    }
  }

  /**
   * Simula la compresión (en implementación real usar algoritmos de compresión)
   */
  private async simulateCompression(
    data: any,
    strategy: CompressionStrategy,
    timeout: number
  ): Promise<any> {
    const compressionTime = Math.min(this.estimateCompressionTime(data, strategy), timeout - 100);
    
    // Simular tiempo de compresión
    await new Promise(resolve => setTimeout(resolve, compressionTime));

    // Simular datos comprimidos
    const originalString = typeof data === 'string' ? data : JSON.stringify(data);
    const compressionFactor = this.getCompressionFactor(strategy);
    const compressedString = originalString.substring(0, Math.floor(originalString.length * (1 - compressionFactor)));

    return {
      compressed: true,
      data: compressedString,
      algorithm: strategy.type,
      level: strategy.level,
      originalSize: originalString.length,
      compressedSize: compressedString.length
    };
  }

  /**
   * Estima el tiempo de compresión
   */
  private estimateCompressionTime(data: any, strategy: CompressionStrategy): number {
    const size = this.calculateSize(data);
    const baseTime = size / 10000; // Base time proportional to size
    const algorithmMultiplier = {
      'deflate': 0.5,
      'gzip': 1.0,
      'brotli': 2.0
    }[strategy.type] || 1.0;

    const levelMultiplier = strategy.level / 6; // Normalize level
    return Math.round(baseTime * algorithmMultiplier * levelMultiplier);
  }

  /**
   * Obtiene el factor de compresión estimado
   */
  private getCompressionFactor(strategy: CompressionStrategy): number {
    const baseRatios = {
      'deflate': 0.3,
      'gzip': 0.4,
      'brotli': 0.5
    };

    const baseRatio = baseRatios[strategy.type as keyof typeof baseRatios] || 0.35;
    const levelBonus = strategy.level * 0.05; // 5% per level
    
    return Math.min(0.8, baseRatio + levelBonus); // Max 80% compression
  }

  /**
   * Determina el nivel de calidad basado en el ratio de compresión
   */
  private determineQualityLevel(compressionRatio: number): QualityLevel {
    if (compressionRatio >= 70) return 'ultra';
    if (compressionRatio >= 50) return 'high';
    if (compressionRatio >= 30) return 'medium';
    return 'low';
  }

  /**
   * Actualiza estadísticas de compresión
   */
  private updateCompressionStats(
    algorithm: string,
    ratio: number,
    originalSize: number,
    compressedSize: number
  ): void {
    const stats = this.compressionStats.get(algorithm) || {
      totalCompressed: 0,
      totalSizeReduction: 0,
      averageCompressionRatio: 0,
      algorithmUsage: {}
    };

    stats.totalCompressed++;
    stats.totalSizeReduction += (originalSize - compressedSize);
    stats.averageCompressionRatio = 
      ((stats.averageCompressionRatio * (stats.totalCompressed - 1)) + ratio) / stats.totalCompressed;
    stats.algorithmUsage[algorithm] = (stats.algorithmUsage[algorithm] || 0) + 1;

    this.compressionStats.set(algorithm, stats);
  }

  /**
   * Comprime múltiples elementos en paralelo
   */
  async compressBatch(
    items: Array<{
      data: any;
      options?: {
        mimeType?: string;
        targetQuality?: QualityLevel;
        networkCondition?: NetworkCondition;
        maxSize?: number;
      };
    }>,
    options: {
      parallel?: boolean;
      timeout?: number;
      priority?: 'low' | 'normal' | 'high';
    } = {}
  ): Promise<CompressionResult[]> {
    const { parallel = true, timeout = 30000, priority = 'normal' } = options;
    
    if (parallel) {
      // Compresión en paralelo
      const promises = items.map(item => 
        this.compressAdaptive(item.data, { ...item.options, timeout })
      );
      return Promise.all(promises);
    } else {
      // Compresión secuencial
      const results: CompressionResult[] = [];
      for (const item of items) {
        const result = await this.compressAdaptive(item.data, { ...item.options, timeout });
        results.push(result);
      }
      return results;
    }
  }

  /**
   * Optimiza compresión basada en patrones de uso
   */
  async optimizeCompression(): Promise<{
    optimized: boolean;
    recommendations: string[];
    expectedSavings: number;
  }> {
    const recommendations: string[] = [];
    let expectedSavings = 0;

    // Analizar uso de algoritmos
    for (const [algorithm, stats] of this.compressionStats) {
      if (stats.totalCompressed < 10) {
        recommendations.push(`${algorithm}: insuficiente uso para optimización`);
        continue;
      }

      // Recomendaciones basadas en performance
      if (algorithm === 'brotli' && stats.averageCompressionRatio > 60) {
        recommendations.push(`${algorithm}: excelente ratio - considerar uso más frecuente`);
        expectedSavings += 5;
      }

      if (algorithm === 'deflate' && stats.averageCompressionRatio < 30) {
        recommendations.push(`${algorithm}: bajo ratio - considerar gzip para mejor compresión`);
      }

      if (algorithm === 'gzip' && stats.totalCompressed > stats.averageCompressionRatio * 10) {
        recommendations.push(`${algorithm}: uso frecuente - optimizar configuración de niveles`);
        expectedSavings += 2;
      }
    }

    // Análisis de red
    if (this.config.strategy === 'balanced') {
      recommendations.push('Estrategia balanceada: evaluar condiciones de red específicas para optimización');
    }

    return {
      optimized: recommendations.length > 0,
      recommendations,
      expectedSavings: Math.round(expectedSavings * 100) / 100
    };
  }

  /**
   * Obtiene estadísticas de compresión
   */
  getCompressionStats(): {
    totalCompressed: number;
    totalSizeReduction: number;
    averageCompressionRatio: number;
    algorithmDistribution: Record<string, number>;
    averageTimePerMB: number;
  } {
    const totalStats = {
      totalCompressed: 0,
      totalSizeReduction: 0,
      totalOriginalSize: 0,
      totalTime: 0
    };

    const algorithmDistribution: Record<string, number> = {};

    for (const stats of this.compressionStats.values()) {
      totalStats.totalCompressed += stats.totalCompressed;
      totalStats.totalSizeReduction += stats.totalSizeReduction;
      
      for (const [algorithm, count] of Object.entries(stats.algorithmUsage)) {
        algorithmDistribution[algorithm] = (algorithmDistribution[algorithm] || 0) + count;
      }
    }

    const averageCompressionRatio = totalStats.totalCompressed > 0 ?
      (totalStats.totalSizeReduction / totalStats.totalOriginalSize) * 100 : 0;

    return {
      totalCompressed: totalStats.totalCompressed,
      totalSizeReduction: totalStats.totalSizeReduction,
      averageCompressionRatio: Math.round(averageCompressionRatio * 100) / 100,
      algorithmDistribution,
      averageTimePerMB: totalStats.totalCompressed > 0 ? 
        Math.round((totalStats.totalTime / totalStats.totalCompressed) * 100) / 100 : 0
    };
  }

  /**
   * Actualiza configuración de compresión
   */
  updateConfig(newConfig: Partial<AdaptiveCompressionConfig>): void {
    this.config = { ...this.config, ...newConfig };
  }

  /**
   * Obtiene configuración actual
   */
  getConfig(): AdaptiveCompressionConfig {
    return { ...this.config };
  }
}

/**
 * Calcula la calidad de conexión
 */
function calculateConnectionQuality(condition: NetworkCondition): QualityLevel {
  const latency = condition.latency;
  const bandwidth = condition.bandwidth.download;
  const packetLoss = condition.packetLoss;

  if (latency < 100 && bandwidth > 50 && packetLoss < 1) return 'excellent' as any;
  if (latency < 200 && bandwidth > 20 && packetLoss < 2) return 'good' as any;
  if (latency < 500 && bandwidth > 5 && packetLoss < 5) return 'fair' as any;
  if (latency < 1000 && bandwidth > 1) return 'poor' as any;
  return 'critical' as any;
}

// Instancia singleton
export const compressionEngine = new CompressionEngine();
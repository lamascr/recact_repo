import { CDNNode, NetworkCondition, PerformanceMetrics, Region } from '../types';
import { getAllRegions, generateCDNNodes } from '../utils/geoUtils';

export interface CDNContent {
  id: string;
  url: string;
  type: 'image' | 'video' | 'audio' | 'document' | 'script' | 'style';
  size: number; // bytes
  regions: string[]; // Regiones donde está disponible
  lastUpdated: Date;
  compressionEnabled: boolean;
  adaptiveQuality: boolean;
  versions: Array<{
    quality: 'low' | 'medium' | 'high' | 'ultra';
    url: string;
    size: number;
    compression: 'gzip' | 'brotli' | 'none';
  }>;
}

export class CDNManager {
  private contentCache: Map<string, CDNContent> = new Map();
  private regionalNodes: Map<string, CDNNode[]> = new Map();
  private deliveryStats: Map<string, {
    requests: number;
    cacheHits: number;
    bandwidth: number;
    averageLatency: number;
  }> = new Map();
  private contentPopularity: Map<string, {
    requests: number;
    lastAccessed: Date;
    popularityScore: number;
  }> = new Map();
  private optimizationRules = {
    // Reglas de optimización por tipo de contenido
    contentOptimization: {
      'image': {
        formats: ['webp', 'avif', 'jpeg'],
        qualityLevels: [60, 80, 95],
        compression: 'auto'
      },
      'video': {
        formats: ['mp4', 'webm', 'av1'],
        qualityLevels: ['480p', '720p', '1080p', '4k'],
        compression: 'adaptive'
      },
      'audio': {
        formats: ['mp3', 'aac', 'opus'],
        qualityLevels: ['low', 'medium', 'high'],
        compression: 'high'
      },
      'document': {
        formats: ['pdf', 'docx', 'html'],
        qualityLevels: ['compressed', 'original'],
        compression: 'gzip'
      },
      'script': {
        formats: ['js', 'min.js'],
        qualityLevels: ['minified', 'source'],
        compression: 'gzip'
      },
      'style': {
        formats: ['css', 'min.css'],
        qualityLevels: ['minified', 'source'],
        compression: 'gzip'
      }
    },
    // Umbrales de latencia para optimización
    latencyThresholds: {
      'excellent': 50,   // ms
      'good': 100,       // ms
      'fair': 200,       // ms
      'poor': 500        // ms
    }
  };

  constructor() {
    this.initializeRegionalCDNs();
    this.populateSampleContent();
  }

  /**
   * Inicializa los nodos CDN regionales
   */
  private initializeRegionalCDNs(): void {
    const regions = getAllRegions();
    
    for (const region of regions) {
      const nodes = generateCDNNodes(region.id);
      this.regionalNodes.set(region.id, nodes);
      this.deliveryStats.set(region.id, {
        requests: 0,
        cacheHits: 0,
        bandwidth: 0,
        averageLatency: 0
      });
    }
  }

  /**
   * Pobla contenido de ejemplo
   */
  private populateSampleContent(): void {
    const sampleContent: CDNContent[] = [
      {
        id: 'hero-image-001',
        url: '/images/hero-ultra.jpg',
        type: 'image',
        size: 1024 * 1024, // 1MB
        regions: ['us-east', 'us-west', 'europe-west'],
        lastUpdated: new Date(),
        compressionEnabled: true,
        adaptiveQuality: true,
        versions: [
          { quality: 'low', url: '/images/hero-low.webp', size: 50 * 1024, compression: 'webp' },
          { quality: 'medium', url: '/images/hero-medium.webp', size: 150 * 1024, compression: 'webp' },
          { quality: 'high', url: '/images/hero-high.jpg', size: 500 * 1024, compression: 'jpeg' },
          { quality: 'ultra', url: '/images/hero-ultra.jpg', size: 1024 * 1024, compression: 'jpeg' }
        ]
      },
      {
        id: 'api-js-lib',
        url: '/scripts/api-client.min.js',
        type: 'script',
        size: 256 * 1024, // 256KB
        regions: ['us-east', 'us-west', 'europe-west', 'asia-pacific'],
        lastUpdated: new Date(),
        compressionEnabled: true,
        adaptiveQuality: false,
        versions: [
          { quality: 'source', url: '/scripts/api-client.js', size: 1024 * 1024, compression: 'none' },
          { quality: 'minified', url: '/scripts/api-client.min.js', size: 256 * 1024, compression: 'gzip' }
        ]
      },
      {
        id: 'main-video-demo',
        url: '/videos/demo-1080p.mp4',
        type: 'video',
        size: 50 * 1024 * 1024, // 50MB
        regions: ['us-east', 'us-west', 'europe-west'],
        lastUpdated: new Date(),
        compressionEnabled: true,
        adaptiveQuality: true,
        versions: [
          { quality: '480p', url: '/videos/demo-480p.mp4', size: 10 * 1024 * 1024, compression: 'mp4' },
          { quality: '720p', url: '/videos/demo-720p.mp4', size: 25 * 1024 * 1024, compression: 'mp4' },
          { quality: '1080p', url: '/videos/demo-1080p.mp4', size: 50 * 1024 * 1024, compression: 'mp4' }
        ]
      },
      {
        id: 'documentation-pdf',
        url: '/docs/user-guide.pdf',
        type: 'document',
        size: 5 * 1024 * 1024, // 5MB
        regions: ['us-east', 'us-west', 'europe-west', 'asia-pacific', 'south-america', 'africa'],
        lastUpdated: new Date(),
        compressionEnabled: true,
        adaptiveQuality: false,
        versions: [
          { quality: 'compressed', url: '/docs/user-guide.pdf.gz', size: 1024 * 1024, compression: 'gzip' },
          { quality: 'original', url: '/docs/user-guide.pdf', size: 5 * 1024 * 1024, compression: 'none' }
        ]
      }
    ];

    for (const content of sampleContent) {
      this.contentCache.set(content.id, content);
      this.contentPopularity.set(content.id, {
        requests: 0,
        lastAccessed: new Date(),
        popularityScore: 0
      });
    }
  }

  /**
   * Obtiene el mejor nodo CDN para una región y tipo de contenido
   */
  getBestCDNNode(regionId: string, contentType: CDNContent['type']): CDNNode | null {
    const nodes = this.regionalNodes.get(regionId);
    if (!nodes || nodes.length === 0) return null;

    // Filtrar nodos activos
    const activeNodes = nodes.filter(node => node.status === 'active');
    if (activeNodes.length === 0) return null;

    // Ordenar por latencia y cache hit rate
    return activeNodes.sort((a, b) => {
      // Priorizar menor latencia
      if (Math.abs(a.averageLatency - b.averageLatency) > 10) {
        return a.averageLatency - b.averageLatency;
      }
      
      // Si latencias similares, priorizar mayor cache hit rate
      return b.cacheHitRate - a.cacheHitRate;
    })[0];
  }

  /**
   * Entrega contenido optimizado basado en condiciones de red
   */
  async deliverContent(
    contentId: string,
    regionId: string,
    networkCondition: NetworkCondition,
    userPreferences: {
      quality?: 'low' | 'medium' | 'high' | 'ultra';
      bandwidthSaving?: boolean;
    } = {}
  ): Promise<{
    success: boolean;
    content: CDNContent;
    deliveredUrl: string;
    latency: number;
    bandwidth: number;
    compression: string;
    optimization: string;
  }> {
    const content = this.contentCache.get(contentId);
    if (!content) {
      throw new Error(`Contenido no encontrado: ${contentId}`);
    }

    // Verificar si el contenido está disponible en la región
    if (!content.regions.includes(regionId)) {
      throw new Error(`Contenido no disponible en región: ${regionId}`);
    }

    const bestNode = this.getBestCDNNode(regionId, content.type);
    if (!bestNode) {
      throw new Error(`No hay nodos CDN disponibles en región: ${regionId}`);
    }

    // Simular entrega de contenido
    const deliveryTime = await this.simulateContentDelivery(content, bestNode, networkCondition);
    
    // Seleccionar la mejor versión del contenido
    const selectedVersion = this.selectOptimalVersion(
      content,
      networkCondition,
      userPreferences
    );

    // Actualizar estadísticas
    this.updateDeliveryStats(regionId, {
      latency: deliveryTime,
      bandwidth: selectedVersion.size,
      cacheHit: Math.random() > 0.2 // 80% cache hit rate simulado
    });

    // Actualizar popularidad
    this.updateContentPopularity(contentId);

    const optimization = this.generateOptimizationReport(
      content,
      selectedVersion,
      networkCondition
    );

    return {
      success: true,
      content,
      deliveredUrl: selectedVersion.url,
      latency: deliveryTime,
      bandwidth: selectedVersion.size,
      compression: selectedVersion.compression,
      optimization
    };
  }

  /**
   * Selecciona la versión óptima del contenido
   */
  private selectOptimalVersion(
    content: CDNContent,
    networkCondition: NetworkCondition,
    userPreferences: any
  ): CDNContent['versions'][0] {
    // Si el usuario tiene preferencias específicas
    if (userPreferences.quality) {
      const userVersion = content.versions.find(v => v.quality === userPreferences.quality);
      if (userVersion) return userVersion;
    }

    // Selección automática basada en condiciones de red
    const bandwidth = networkCondition.bandwidth.download;
    const latency = networkCondition.latency;
    const connectionType = networkCondition.connectionType;

    // Determinar calidad objetivo
    let targetQuality: CDNContent['versions'][0]['quality'];
    
    if (bandwidth > 50 && latency < 100 && connectionType !== 'cellular') {
      targetQuality = 'high'; // Conexión buena - alta calidad
    } else if (bandwidth > 10 && latency < 300) {
      targetQuality = 'medium'; // Conexión moderada - calidad media
    } else if (bandwidth > 2) {
      targetQuality = 'low'; // Conexión limitada - baja calidad
    } else {
      // Conexión muy limitada - usar la versión más pequeña
      return content.versions.reduce((smallest, current) => 
        current.size < smallest.size ? current : smallest
      );
    }

    // Encontrar la versión más cercana a la calidad objetivo
    const qualityOrder: Array<CDNContent['versions'][0]['quality']> = ['low', 'medium', 'high', 'ultra'];
    const targetIndex = qualityOrder.indexOf(targetQuality);
    
    // Buscar la mejor versión disponible
    for (let i = targetIndex; i >= 0; i--) {
      const version = content.versions.find(v => v.quality === qualityOrder[i]);
      if (version) return version;
    }

    // Fallback a la primera versión disponible
    return content.versions[0];
  }

  /**
   * Simula la entrega de contenido
   */
  private async simulateContentDelivery(
    content: CDNContent,
    node: CDNNode,
    condition: NetworkCondition
  ): Promise<number> {
    // Tiempo base = latencia del nodo + tiempo de transferencia
    const baseLatency = node.averageLatency;
    const transferTime = (content.size * 8) / (condition.bandwidth.download * 1000000) * 1000; // ms
    
    // Factor de pérdida de paquetes
    const packetLossFactor = 1 + (condition.packetLoss / 100);
    
    const totalLatency = (baseLatency + transferTime) * packetLossFactor;
    
    // Simular tiempo de entrega
    await new Promise(resolve => setTimeout(resolve, Math.min(totalLatency / 10, 100)));
    
    return Math.round(totalLatency);
  }

  /**
   * Actualiza estadísticas de entrega
   */
  private updateDeliveryStats(regionId: string, stats: {
    latency: number;
    bandwidth: number;
    cacheHit: boolean;
  }): void {
    const currentStats = this.deliveryStats.get(regionId);
    if (!currentStats) return;

    currentStats.requests++;
    currentStats.bandwidth += stats.bandwidth;
    
    if (stats.cacheHit) {
      currentStats.cacheHits++;
    }
    
    // Actualizar latencia promedio
    currentStats.averageLatency = 
      ((currentStats.averageLatency * (currentStats.requests - 1)) + stats.latency) / currentStats.requests;
  }

  /**
   * Actualiza la popularidad del contenido
   */
  private updateContentPopularity(contentId: string): void {
    const popularity = this.contentPopularity.get(contentId);
    if (!popularity) return;

    popularity.requests++;
    popularity.lastAccessed = new Date();
    
    // Calcular score de popularidad basado en recencia y frecuencia
    const hoursSinceLastAccess = (Date.now() - popularity.lastAccessed.getTime()) / (1000 * 60 * 60);
    const frequencyFactor = Math.log(popularity.requests + 1);
    const recencyFactor = Math.max(0, 1 - (hoursSinceLastAccess / 24)); // Decrece en 24 horas
    
    popularity.popularityScore = frequencyFactor * recencyFactor;
  }

  /**
   * Genera un reporte de optimización
   */
  private generateOptimizationReport(
    content: CDNContent,
    version: CDNContent['versions'][0],
    condition: NetworkCondition
  ): string {
    const optimizations: string[] = [];

    // Compresión aplicada
    if (version.compression !== 'none') {
      const compressionRatio = (1 - version.size / content.size) * 100;
      optimizations.push(`Compresión ${version.compression} reduce tamaño en ${Math.round(compressionRatio)}%`);
    }

    // Calidad adaptativa
    if (content.adaptiveQuality) {
      optimizations.push(`Calidad adaptativa: ${version.quality}`);
    }

    // Optimización de red
    if (condition.latency < 100) {
      optimizations.push('Entrega desde CDN cercano optimiza latencia');
    }

    // Caching
    optimizations.push('Content cacheado para entregas posteriores más rápidas');

    return optimizations.join('. ');
  }

  /**
   * Pre-carga contenido en nodos CDN
   */
  async preloadContent(contentId: string, targetRegions: string[]): Promise<{
    success: boolean;
    preloaded: string[];
    errors: string[];
  }> {
    const content = this.contentCache.get(contentId);
    if (!content) {
      return { success: false, preloaded: [], errors: [`Contenido no encontrado: ${contentId}`] };
    }

    const preloaded: string[] = [];
    const errors: string[] = [];

    for (const regionId of targetRegions) {
      if (!content.regions.includes(regionId)) {
        errors.push(`Región no soportada: ${regionId}`);
        continue;
      }

      try {
        const bestNode = this.getBestCDNNode(regionId, content.type);
        if (bestNode) {
          // Simular pre-carga
          await this.simulateContentPreload(content, bestNode);
          preloaded.push(`${regionId}:${bestNode.id}`);
        } else {
          errors.push(`No hay nodos disponibles en región: ${regionId}`);
        }
      } catch (error) {
        errors.push(`Error en ${regionId}: ${error}`);
      }
    }

    return {
      success: preloaded.length > 0,
      preloaded,
      errors
    };
  }

  /**
   * Simula la pre-carga de contenido
   */
  private async simulateContentPreload(content: CDNContent, node: CDNNode): Promise<void> {
    // Simular tiempo de pre-carga proporcional al tamaño
    const preloadTime = Math.min(content.size / (100 * 1024), 5000); // Max 5 segundos
    await new Promise(resolve => setTimeout(resolve, preloadTime));
  }

  /**
   * Obtiene estadísticas de CDN
   */
  getCDNStats(): {
    totalNodes: number;
    activeNodes: number;
    totalContent: number;
    totalRequests: number;
    overallCacheHitRate: number;
    regionalStats: {
      [regionId: string]: {
        nodes: number;
        requests: number;
        cacheHitRate: number;
        bandwidth: number;
        averageLatency: number;
      };
    };
    topContent: Array<{
      id: string;
      requests: number;
      popularity: number;
    }>;
  } {
    let totalNodes = 0;
    let activeNodes = 0;
    let totalRequests = 0;
    let totalCacheHits = 0;
    let totalBandwidth = 0;

    const regionalStats: any = {};
    const allContent = Array.from(this.contentCache.values());

    // Estadísticas por región
    for (const [regionId, nodes] of this.regionalNodes) {
      const activeNodesCount = nodes.filter(n => n.status === 'active').length;
      activeNodes += activeNodesCount;
      totalNodes += nodes.length;

      const stats = this.deliveryStats.get(regionId);
      if (stats) {
        totalRequests += stats.requests;
        totalCacheHits += stats.cacheHits;
        totalBandwidth += stats.bandwidth;

        regionalStats[regionId] = {
          nodes: nodes.length,
          requests: stats.requests,
          cacheHitRate: stats.requests > 0 ? (stats.cacheHits / stats.requests) * 100 : 0,
          bandwidth: Math.round(stats.bandwidth / (1024 * 1024) * 100) / 100, // MB
          averageLatency: Math.round(stats.averageLatency)
        };
      }
    }

    const overallCacheHitRate = totalRequests > 0 ? (totalCacheHits / totalRequests) * 100 : 0;

    // Top contenido por popularidad
    const topContent = Array.from(this.contentPopularity.entries())
      .map(([id, popularity]) => ({
        id,
        requests: popularity.requests,
        popularity: Math.round(popularity.popularityScore * 100) / 100
      }))
      .sort((a, b) => b.popularity - a.popularity)
      .slice(0, 10);

    return {
      totalNodes,
      activeNodes,
      totalContent: allContent.length,
      totalRequests,
      overallCacheHitRate: Math.round(overallCacheHitRate * 100) / 100,
      regionalStats,
      topContent
    };
  }

  /**
   * Optimiza el CDN basado en patrones de uso
   */
  async optimizeCDN(): Promise<{
    optimized: boolean;
    improvements: string[];
    expectedImprovement: number;
  }> {
    const improvements: string[] = [];
    let expectedImprovement = 0;

    // Optimizar distribución de contenido
    for (const [contentId, popularity] of this.contentPopularity) {
      if (popularity.popularityScore > 10) { // Contenido muy popular
        const content = this.contentCache.get(contentId);
        if (!content) continue;

        // Encontrar regiones donde falta el contenido popular
        const supportedRegions = content.regions;
        const allRegions = Array.from(this.regionalNodes.keys());
        const missingRegions = allRegions.filter(r => !supportedRegions.includes(r));

        if (missingRegions.length > 0) {
          improvements.push(`Expandir ${contentId} a ${missingRegions.length} regiones adicionales`);
          expectedImprovement += 5;
        }
      }
    }

    // Optimizar nodos con bajo rendimiento
    for (const [regionId, nodes] of this.regionalNodes) {
      const underperformingNodes = nodes.filter(n => 
        n.averageLatency > 100 || n.cacheHitRate < 70
      );

      for (const node of underperformingNodes) {
        improvements.push(`Optimizar nodo ${node.id} en ${regionId} (latencia: ${node.averageLatency}ms)`);
        expectedImprovement += 2;
      }
    }

    return {
      optimized: improvements.length > 0,
      improvements,
      expectedImprovement: Math.round(expectedImprovement)
    };
  }

  /**
   * Actualiza las métricas de un nodo CDN
   */
  updateNodeMetrics(regionId: string, nodeId: string, metrics: {
    latency: number;
    cacheHitRate: number;
    bandwidth: number;
  }): void {
    const nodes = this.regionalNodes.get(regionId);
    const node = nodes?.find(n => n.id === nodeId);
    
    if (node) {
      node.averageLatency = metrics.latency;
      node.cacheHitRate = metrics.cacheHitRate;
      node.bandwidth = metrics.bandwidth;
    }
  }

  /**
   * Obtiene información de un nodo CDN específico
   */
  getCDNNode(regionId: string, nodeId: string): CDNNode | null {
    const nodes = this.regionalNodes.get(regionId);
    return nodes?.find(n => n.id === nodeId) || null;
  }
}

// Instancia singleton
export const cdnManager = new CDNManager();
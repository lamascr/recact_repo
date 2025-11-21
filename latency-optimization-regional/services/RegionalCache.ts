import { CacheEntry, Region, RegionalSettings } from '../types';
import { getAllRegions, generateGeoHash } from '../utils/geoUtils';

export class RegionalCache {
  private caches: Map<string, Map<string, CacheEntry>> = new Map(); // regionId -> cacheKey -> entry
  private accessStats: Map<string, {
    hits: number;
    misses: number;
    lastAccess: Date;
    size: number;
  }> = new Map();
  private globalSettings: RegionalSettings[] = [];
  private cacheStrategies = {
    // TTL por tipo de contenido (en segundos)
    contentTTL: {
      'static': 86400,        // 24 horas
      'dynamic': 3600,        // 1 hora
      'user-specific': 1800,  // 30 minutos
      'api-response': 300,    // 5 minutos
      'real-time': 30         // 30 segundos
    },
    // Prioridades de cache
    priorities: {
      'high': 3,
      'normal': 2,
      'low': 1
    }
  };

  constructor() {
    this.initializeRegionalCaches();
  }

  /**
   * Inicializa los caches regionales con configuraciones por defecto
   */
  private initializeRegionalCaches(): void {
    const regions = getAllRegions();
    
    for (const region of regions) {
      const cache = new Map<string, CacheEntry>();
      this.caches.set(region.id, cache);
      
      // Configuración regional por defecto
      const settings: RegionalSettings = {
        regionId: region.id,
        enabled: true,
        priority: 5,
        optimizationLevel: 'balanced',
        features: {
          prefetching: true,
          compression: true,
          caching: true,
          edgeProcessing: false,
          realTimeOptimization: true
        },
        limits: {
          maxCacheSize: 512 * 1024 * 1024, // 512MB por defecto
          maxBandwidth: region.bandwidth.download * 0.8,
          maxConcurrentRequests: 50,
          timeoutMs: 5000
        }
      };
      
      this.globalSettings.push(settings);
    }
  }

  /**
   * Obtiene un elemento del cache regional
   */
  async get(key: string, regionId?: string, userLocation?: { lat: number; lon: number }): Promise<{
    found: boolean;
    value: any;
    region: string;
    hit: boolean;
    fromCache: boolean;
  }> {
    const effectiveRegion = regionId || this.getOptimalRegionForCache(userLocation);
    const cache = this.caches.get(effectiveRegion);
    
    if (!cache) {
      return { found: false, value: null, region: effectiveRegion, hit: false, fromCache: false };
    }

    const cacheKey = this.generateCacheKey(key, effectiveRegion);
    const entry = cache.get(cacheKey);

    if (!entry || entry.expiresAt < new Date()) {
      // Cache miss
      this.updateAccessStats(effectiveRegion, false, 0);
      return { found: false, value: null, region: effectiveRegion, hit: false, fromCache: false };
    }

    // Actualizar estadísticas
    entry.accessCount++;
    entry.lastAccessed = new Date();
    this.updateAccessStats(effectiveRegion, true, entry.size);

    return {
      found: true,
      value: entry.value,
      region: effectiveRegion,
      hit: true,
      fromCache: true
    };
  }

  /**
   * Almacena un elemento en el cache regional
   */
  async set(
    key: string, 
    value: any, 
    options: {
      regionId?: string;
      userLocation?: { lat: number; lon: number };
      ttl?: number;
      priority?: 'low' | 'normal' | 'high';
      compression?: boolean;
      contentType?: 'static' | 'dynamic' | 'user-specific' | 'api-response' | 'real-time';
    } = {}
  ): Promise<{
    success: boolean;
    region: string;
    compressed: boolean;
    actualSize: number;
  }> {
    const {
      regionId,
      userLocation,
      ttl,
      priority = 'normal',
      compression = true,
      contentType = 'dynamic'
    } = options;

    const effectiveRegion = regionId || this.getOptimalRegionForCache(userLocation);
    const cache = this.caches.get(effectiveRegion);
    
    if (!cache) {
      return { success: false, region: effectiveRegion, compressed: false, actualSize: 0 };
    }

    // Verificar límites de la región
    const regionSettings = this.getRegionSettings(effectiveRegion);
    if (!regionSettings.enabled) {
      return { success: false, region: effectiveRegion, compressed: false, actualSize: 0 };
    }

    let finalValue = value;
    let compressed = false;
    let size = this.calculateSize(value);

    // Aplicar compresión si está habilitada
    if (compression && size > 1024) { // Solo comprimir si es > 1KB
      finalValue = await this.compressData(value);
      compressed = true;
      size = this.calculateSize(finalValue);
    }

    // Verificar límite de tamaño
    if (size > regionSettings.limits.maxCacheSize) {
      // Intentar liberar espacio
      await this.evictEntries(effectiveRegion, size - regionSettings.limits.maxCacheSize);
    }

    const cacheKey = this.generateCacheKey(key, effectiveRegion);
    const ttlSeconds = ttl || this.cacheStrategies.contentTTL[contentType];
    
    const entry: CacheEntry = {
      key: cacheKey,
      value: finalValue,
      regionId: effectiveRegion,
      expiresAt: new Date(Date.now() + ttlSeconds * 1000),
      accessCount: 0,
      lastAccessed: new Date(),
      size,
      compressionRatio: compressed ? size / this.calculateSize(value) : 1,
      priority: this.cacheStrategies.priorities[priority] > 2 ? priority : 'normal'
    };

    // Verificar nuevamente después de limpieza
    if (this.getCurrentCacheSize(effectiveRegion) + size > regionSettings.limits.maxCacheSize) {
      // Si aún no cabe, eliminar entradas menos importantes
      await this.evictEntries(effectiveRegion, size);
    }

    try {
      cache.set(cacheKey, entry);
      return {
        success: true,
        region: effectiveRegion,
        compressed,
        actualSize: size
      };
    } catch (error) {
      console.error('Error storing in cache:', error);
      return { success: false, region: effectiveRegion, compressed, actualSize: 0 };
    }
  }

  /**
   * Obtiene la región óptima para cache basada en ubicación
   */
  private getOptimalRegionForCache(userLocation?: { lat: number; lon: number }): string {
    if (!userLocation) {
      return 'us-east'; // Default
    }

    const regions = getAllRegions();
    let bestRegion = regions[0];
    let minDistance = Infinity;

    for (const region of regions) {
      const distance = this.calculateDistance(
        userLocation.lat,
        userLocation.lon,
        region.coordinates.latitude,
        region.coordinates.longitude
      );

      if (distance < minDistance) {
        minDistance = distance;
        bestRegion = region;
      }
    }

    return bestRegion.id;
  }

  /**
   * Genera una clave de cache que incluye la región
   */
  private generateCacheKey(originalKey: string, regionId: string): string {
    return `${regionId}:${originalKey}`;
  }

  /**
   * Calcula el tamaño de los datos en bytes
   */
  private calculateSize(data: any): number {
    try {
      return JSON.stringify(data).length * 2; // UTF-16 = 2 bytes por caracter
    } catch {
      return 100; // Tamaño por defecto si no se puede calcular
    }
  }

  /**
   * Comprime datos usando JSON string (simulación de compresión)
   */
  private async compressData(data: any): Promise<string> {
    try {
      const json = JSON.stringify(data);
      // Simulación de compresión - en implementación real usaríamos gzip/brotli
      const compressed = json.replace(/\s+/g, '').replace(/"/g, "'");
      return compressed;
    } catch {
      return JSON.stringify(data);
    }
  }

  /**
   * Elimina entradas del cache para liberar espacio
   */
  private async evictEntries(regionId: string, bytesToFree: number): Promise<number> {
    const cache = this.caches.get(regionId);
    if (!cache) return 0;

    const entries = Array.from(cache.entries());
    // Ordenar por: prioridad baja, menos accesos, expiración más próxima
    entries.sort((a, b) => {
      const aPriority = this.cacheStrategies.priorities[a[1].priority as keyof typeof this.cacheStrategies.priorities] || 1;
      const bPriority = this.cacheStrategies.priorities[b[1].priority as keyof typeof this.cacheStrategies.priorities] || 1;
      
      if (aPriority !== bPriority) return aPriority - bPriority; // Menor prioridad primero
      
      if (a[1].accessCount !== b[1].accessCount) return a[1].accessCount - b[1].accessCount; // Menos accesos primero
      
      return a[1].expiresAt.getTime() - b[1].expiresAt.getTime(); // Expira primero
    });

    let freed = 0;
    for (const [key, entry] of entries) {
      if (freed >= bytesToFree) break;
      
      cache.delete(key);
      freed += entry.size;
      
      // Actualizar estadísticas de acceso
      this.accessStats.delete(`${regionId}:${key}`);
    }

    return freed;
  }

  /**
   * Obtiene el tamaño actual del cache
   */
  private getCurrentCacheSize(regionId: string): number {
    const cache = this.caches.get(regionId);
    if (!cache) return 0;

    return Array.from(cache.values()).reduce((total, entry) => total + entry.size, 0);
  }

  /**
   * Actualiza estadísticas de acceso
   */
  private updateAccessStats(regionId: string, hit: boolean, size: number): void {
    const key = regionId;
    const stats = this.accessStats.get(key) || {
      hits: 0,
      misses: 0,
      lastAccess: new Date(),
      size: 0
    };

    if (hit) {
      stats.hits++;
    } else {
      stats.misses++;
    }

    stats.lastAccess = new Date();
    stats.size = size;
    this.accessStats.set(key, stats);
  }

  /**
   * Obtiene configuración de región
   */
  private getRegionSettings(regionId: string): RegionalSettings {
    return this.globalSettings.find(s => s.regionId === regionId) || {
      regionId,
      enabled: true,
      priority: 5,
      optimizationLevel: 'balanced',
      features: {
        prefetching: true,
        compression: true,
        caching: true,
        edgeProcessing: false,
        realTimeOptimization: true
      },
      limits: {
        maxCacheSize: 256 * 1024 * 1024,
        maxBandwidth: 100,
        maxConcurrentRequests: 25,
        timeoutMs: 5000
      }
    };
  }

  /**
   * Calcula distancia entre dos puntos
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radio de la Tierra en km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  }

  /**
   * Obtiene estadísticas del cache por región
   */
  getCacheStats(regionId?: string): {
    [regionId: string]: {
      entries: number;
      size: number;
      hitRate: number;
      cacheEfficiency: number;
      oldestEntry: Date | null;
      newestEntry: Date | null;
    };
  } {
    const result: any = {};

    const regionsToAnalyze = regionId ? [regionId] : Array.from(this.caches.keys());

    for (const rid of regionsToAnalyze) {
      const cache = this.caches.get(rid);
      const stats = this.accessStats.get(rid);

      if (!cache) continue;

      const entries = Array.from(cache.values());
      const totalEntries = entries.length;
      const totalSize = entries.reduce((sum, e) => sum + e.size, 0);
      
      const hitRate = stats ? 
        (stats.hits / (stats.hits + stats.misses)) * 100 : 0;

      const oldestEntry = entries.length > 0 ? 
        entries.reduce((oldest, current) => 
          current.expiresAt < oldest.expiresAt ? current : oldest
        ).expiresAt : null;

      const newestEntry = entries.length > 0 ?
        entries.reduce((newest, current) => 
          current.expiresAt > newest.expiresAt ? current : newest
        ).expiresAt : null;

      result[rid] = {
        entries: totalEntries,
        size: totalSize,
        hitRate: Math.round(hitRate * 100) / 100,
        cacheEfficiency: Math.min(100, (totalSize / (1024 * 1024)) * 10), // Simplificado
        oldestEntry,
        newestEntry
      };
    }

    return result;
  }

  /**
   * Limpia entradas expiradas
   */
  async cleanExpiredEntries(regionId?: string): Promise<{ cleaned: number; bytesFreed: number }> {
    const regionsToClean = regionId ? [regionId] : Array.from(this.caches.keys());
    let totalCleaned = 0;
    let totalBytesFreed = 0;

    const now = new Date();

    for (const rid of regionsToClean) {
      const cache = this.caches.get(rid);
      if (!cache) continue;

      const expiredEntries: Array<{ key: string; entry: CacheEntry }> = [];

      for (const [key, entry] of cache.entries()) {
        if (entry.expiresAt < now) {
          expiredEntries.push({ key, entry });
        }
      }

      for (const { key, entry } of expiredEntries) {
        cache.delete(key);
        this.accessStats.delete(`${rid}:${key}`);
        totalCleaned++;
        totalBytesFreed += entry.size;
      }
    }

    return { cleaned: totalCleaned, bytesFreed: totalBytesFreed };
  }

  /**
   * Invalida entradas por patrón
   */
  async invalidate(pattern: string, regionId?: string): Promise<number> {
    const regionsToInvalidate = regionId ? [regionId] : Array.from(this.caches.keys());
    let invalidated = 0;

    for (const rid of regionsToInvalidate) {
      const cache = this.caches.get(rid);
      if (!cache) continue;

      const regex = new RegExp(pattern.replace(/\*/g, '.*'));
      const keysToDelete: string[] = [];

      for (const key of cache.keys()) {
        if (regex.test(key)) {
          keysToDelete.push(key);
        }
      }

      for (const key of keysToDelete) {
        cache.delete(key);
        this.accessStats.delete(`${rid}:${key}`);
        invalidated++;
      }
    }

    return invalidated;
  }

  /**
   * Obtiene el contenido más accedido
   */
  getMostAccessed(regionId: string, limit: number = 10): Array<{
    key: string;
    accesses: number;
    size: number;
    lastAccessed: Date;
  }> {
    const cache = this.caches.get(regionId);
    if (!cache) return [];

    return Array.from(cache.entries())
      .map(([key, entry]) => ({
        key,
        accesses: entry.accessCount,
        size: entry.size,
        lastAccessed: entry.lastAccessed
      }))
      .sort((a, b) => b.accesses - a.accesses)
      .slice(0, limit);
  }

  /**
   * Optimiza el cache para una región
   */
  async optimizeCache(regionId: string): Promise<{
    reorganized: boolean;
    entriesOptimized: number;
    spaceSaved: number;
  }> {
    const cache = this.caches.get(regionId);
    if (!cache) {
      return { reorganized: false, entriesOptimized: 0, spaceSaved: 0 };
    }

    // Reorganizar por prioridad y acceso
    const entries = Array.from(cache.entries());
    let spaceSaved = 0;
    let optimized = 0;

    // Comprimir entradas grandes no accedidas recientemente
    for (const [key, entry] of entries) {
      if (entry.size > 10240 && entry.accessCount < 5) { // >10KB, <5 accesos
        const compressed = await this.compressData(entry.value);
        const oldSize = entry.size;
        entry.value = compressed;
        entry.size = this.calculateSize(compressed);
        entry.compressionRatio = entry.size / oldSize;
        spaceSaved += (oldSize - entry.size);
        optimized++;
      }
    }

    return {
      reorganized: true,
      entriesOptimized: optimized,
      spaceSaved
    };
  }

  /**
   * Sincroniza caches entre regiones
   */
  async synchronizeRegions(sourceRegion: string, targetRegions: string[]): Promise<{
    synchronized: number;
    errors: string[];
  }> {
    const sourceCache = this.caches.get(sourceRegion);
    if (!sourceCache) {
      return { synchronized: 0, errors: [`Cache source ${sourceRegion} not found`] };
    }

    const synchronized: string[] = [];
    const errors: string[] = [];

    for (const targetRegion of targetRegions) {
      if (targetRegion === sourceRegion) continue;

      const targetCache = this.caches.get(targetRegion);
      if (!targetCache) {
        errors.push(`Target cache ${targetRegion} not found`);
        continue;
      }

      // Sincronizar entradas importantes (alta prioridad o muchos accesos)
      for (const [key, entry] of sourceCache.entries()) {
        if (this.cacheStrategies.priorities[entry.priority as keyof typeof this.cacheStrategies.priorities] > 2 || 
            entry.accessCount > 10) {
          
          try {
            const targetKey = key.replace(`${sourceRegion}:`, `${targetRegion}:`);
            const clonedEntry = { ...entry, regionId: targetRegion };
            targetCache.set(targetKey, clonedEntry);
            synchronized.push(targetKey);
          } catch (error) {
            errors.push(`Failed to sync ${key} to ${targetRegion}: ${error}`);
          }
        }
      }
    }

    return { synchronized: synchronized.length, errors };
  }
}

// Instancia singleton
export const regionalCache = new RegionalCache();
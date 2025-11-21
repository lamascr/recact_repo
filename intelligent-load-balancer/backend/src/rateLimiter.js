import { config } from './config.js';
import winston from 'winston';

/**
 * Sistema de Rate Limiting por Región
 */
export class RateLimitManager {
  constructor() {
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message }) => {
          return `${timestamp} [${level.toUpperCase()}] RateLimitManager: ${message}`;
        })
      ),
      transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'logs/rate-limit.log' })
      ]
    });

    this.rateLimits = new Map(); // region -> Map(clientIp -> requests)
    this.blockedClients = new Map(); // clientIp -> { region, until, reason }
    this.metrics = {
      totalRequests: 0,
      allowedRequests: 0,
      rateLimitedRequests: 0,
      blockedRequests: 0
    };

    // Inicializar rate limits para cada región
    for (const regionName of Object.keys(config.regions)) {
      this.rateLimits.set(regionName, new Map());
    }
  }

  /**
   * Verificar si una request está permitida
   */
  checkRateLimit(clientIp, regionName, endpoint = '/') {
    this.metrics.totalRequests++;

    // Verificar si el cliente está bloqueado
    if (this.isBlocked(clientIp)) {
      this.metrics.blockedRequests++;
      this.logger.warn(`🚫 Request bloqueada para cliente bloqueado: ${clientIp}`);
      return {
        allowed: false,
        reason: 'client_blocked',
        retryAfter: this.getUnblockTime(clientIp)
      };
    }

    const regionConfig = config.regions[regionName];
    if (!regionConfig) {
      this.logger.warn(`⚠️ Región no encontrada: ${regionName}`);
      return {
        allowed: true,
        reason: 'unknown_region'
      };
    }

    const rateLimitConfig = config.rateLimit[regionName] || { requests: 1000, window: 60000 };
    const key = `${clientIp}:${endpoint}`;
    
    const regionLimits = this.rateLimits.get(regionName);
    const clientRequests = regionLimits.get(key) || [];

    // Limpiar requests expiradas
    const now = Date.now();
    const validRequests = clientRequests.filter(timestamp => now - timestamp < rateLimitConfig.window);

    if (validRequests.length >= rateLimitConfig.requests) {
      this.metrics.rateLimitedRequests++;
      this.logger.warn(`⏳ Rate limit excedido para ${clientIp} en región ${regionName}: ${validRequests.length}/${rateLimitConfig.requests}`);
      
      // Implementar circuit breaker para rate limiting extremo
      if (validRequests.length > rateLimitConfig.requests * 1.5) {
        this.blockClient(clientIp, regionName, 'excessive_rate_limit', 300000); // 5 minutos
      }

      return {
        allowed: false,
        reason: 'rate_limit_exceeded',
        retryAfter: Math.ceil((validRequests[0] + rateLimitConfig.window - now) / 1000)
      };
    }

    // Registrar request
    validRequests.push(now);
    regionLimits.set(key, validRequests);
    
    this.metrics.allowedRequests++;
    
    if (this.metrics.totalRequests % 100 === 0) {
      this.reportMetrics();
    }

    return {
      allowed: true,
      reason: 'allowed',
      currentCount: validRequests.length,
      limit: rateLimitConfig.requests
    };
  }

  /**
   * Verificar si un cliente está bloqueado
   */
  isBlocked(clientIp) {
    const blockInfo = this.blockedClients.get(clientIp);
    if (!blockInfo) return false;

    if (Date.now() > blockInfo.until) {
      // Tiempo de bloqueo expirado
      this.unblockClient(clientIp);
      return false;
    }

    return true;
  }

  /**
   * Obtener tiempo restante de bloqueo
   */
  getUnblockTime(clientIp) {
    const blockInfo = this.blockedClients.get(clientIp);
    if (!blockInfo) return 0;
    
    const remaining = Math.ceil((blockInfo.until - Date.now()) / 1000);
    return Math.max(0, remaining);
  }

  /**
   * Bloquear cliente
   */
  blockClient(clientIp, regionName, reason, duration = 300000) {
    const until = Date.now() + duration;
    
    this.blockedClients.set(clientIp, {
      region: regionName,
      reason,
      until,
      blockedAt: new Date()
    });

    this.logger.warn(`🔒 Cliente bloqueado: ${clientIp} en región ${regionName} por ${reason} (${duration}ms)`);
  }

  /**
   * Desbloquear cliente
   */
  unblockClient(clientIp) {
    const blockInfo = this.blockedClients.get(clientIp);
    if (blockInfo) {
      this.logger.info(`🔓 Cliente desbloqueado: ${clientIp}`);
      this.blockedClients.delete(clientIp);
    }
  }

  /**
   * Obtener estadísticas de rate limiting por región
   */
  getRegionStats(regionName) {
    const regionLimits = this.rateLimits.get(regionName);
    if (!regionLimits) return null;

    const stats = {
      region: regionName,
      totalKeys: regionLimits.size,
      totalRequests: 0,
      uniqueClients: new Set(),
      endpoints: {},
      avgRequestsPerClient: 0,
      topClients: []
    };

    const clientRequestCounts = new Map();

    for (const [key, requests] of regionLimits.entries()) {
      const [clientIp, endpoint] = key.split(':');
      
      stats.totalRequests += requests.length;
      stats.uniqueClients.add(clientIp);
      
      if (!stats.endpoints[endpoint]) {
        stats.endpoints[endpoint] = { count: 0, clients: new Set() };
      }
      stats.endpoints[endpoint].count += requests.length;
      stats.endpoints[endpoint].clients.add(clientIp);

      // Contar requests por cliente
      clientRequestCounts.set(clientIp, (clientRequestCounts.get(clientIp) || 0) + requests.length);
    }

    // Calcular promedio
    if (stats.uniqueClients.size > 0) {
      stats.avgRequestsPerClient = stats.totalRequests / stats.uniqueClients.size;
    }

    // Top clientes
    stats.topClients = Array.from(clientRequestCounts.entries())
      .sort((a, b) => b[1] - a[1])
      .slice(0, 10)
      .map(([clientIp, count]) => ({ clientIp, requests: count }));

    // Convertir Set a Array para JSON serialization
    stats.uniqueClients = Array.from(stats.uniqueClients);
    for (const endpoint in stats.endpoints) {
      stats.endpoints[endpoint].clients = Array.from(stats.endpoints[endpoint].clients);
    }

    return stats;
  }

  /**
   * Obtener estadísticas globales
   */
  getGlobalStats() {
    const regionStats = {};
    let totalUniqueClients = new Set();
    let totalEndpoints = new Set();

    for (const regionName of Object.keys(config.regions)) {
      const stats = this.getRegionStats(regionName);
      if (stats) {
        regionStats[regionName] = stats;
        totalUniqueClients = new Set([...totalUniqueClients, ...stats.uniqueClients]);
        totalEndpoints = new Set([...totalEndpoints, ...Object.keys(stats.endpoints)]);
      }
    }

    return {
      metrics: { ...this.metrics },
      global: {
        totalRegions: Object.keys(config.regions).length,
        activeRegions: Object.keys(regionStats).length,
        totalUniqueClients: totalUniqueClients.size,
        totalEndpoints: totalEndpoints.size,
        blockedClients: this.blockedClients.size
      },
      regions: regionStats
    };
  }

  /**
   * Limpiar datos expirados
   */
  cleanupExpiredData() {
    const now = Date.now();
    let cleanedRegions = 0;
    let cleanedRequests = 0;

    for (const [regionName, regionLimits] of this.rateLimits.entries()) {
      let regionCleaned = 0;
      
      for (const [key, requests] of regionLimits.entries()) {
        const validRequests = requests.filter(timestamp => now - timestamp < 3600000); // 1 hora
        
        if (validRequests.length < requests.length) {
          cleanedRequests += (requests.length - validRequests.length);
          regionCleaned += (requests.length - validRequests.length);
        }
        
        if (validRequests.length === 0) {
          regionLimits.delete(key);
        } else {
          regionLimits.set(key, validRequests);
        }
      }
      
      if (regionCleaned > 0) {
        cleanedRegions++;
        this.logger.info(`🧹 Región ${regionName}: limpiadas ${regionCleaned} requests expiradas`);
      }
    }

    // Limpiar bloqueos expirados
    const expiredBlocks = [];
    for (const [clientIp, blockInfo] of this.blockedClients.entries()) {
      if (now > blockInfo.until) {
        expiredBlocks.push(clientIp);
      }
    }
    
    expiredBlocks.forEach(clientIp => {
      this.unblockClient(clientIp);
    });

    if (cleanedRequests > 0 || expiredBlocks.length > 0) {
      this.logger.info(`🧹 Limpieza completada: ${cleanedRequests} requests, ${expiredBlocks.length} bloqueos expirados`);
    }
  }

  /**
   * Configurar rate limit personalizado para región
   */
  setCustomRateLimit(regionName, requests, window) {
    if (!config.regions[regionName]) {
      throw new Error(`Región ${regionName} no encontrada`);
    }

    config.rateLimit[regionName] = { requests, window };
    this.logger.info(`📊 Rate limit personalizado para ${regionName}: ${requests} requests/${window}ms`);
  }

  /**
   * Resetear estadísticas
   */
  resetStats() {
    this.metrics = {
      totalRequests: 0,
      allowedRequests: 0,
      rateLimitedRequests: 0,
      blockedRequests: 0
    };
    
    for (const regionLimits of this.rateLimits.values()) {
      regionLimits.clear();
    }
    
    this.logger.info('📊 Estadísticas de rate limiting reiniciadas');
  }

  /**
   * Reportar métricas
   */
  reportMetrics() {
    const globalStats = this.getGlobalStats();
    
    this.logger.info(`📊 Rate Limit Metrics:`);
    this.logger.info(`   Total Requests: ${this.metrics.totalRequests}`);
    this.logger.info(`   Allowed: ${this.metrics.allowedRequests}`);
    this.logger.info(`   Rate Limited: ${this.metrics.rateLimitedRequests}`);
    this.logger.info(`   Blocked: ${this.metrics.blockedRequests}`);
    this.logger.info(`   Blocked Clients: ${this.blockedClients.size}`);
  }

  /**
   * Iniciar limpieza automática
   */
  startCleanup() {
    setInterval(() => {
      this.cleanupExpiredData();
    }, 300000); // Cada 5 minutos
  }
}
import axios from 'axios';
import { config } from './config.js';
import winston from 'winston';

/**
 * Sistema de Health Checks para monitoreo de servidores
 */
export class HealthChecker {
  constructor() {
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message }) => {
          return `${timestamp} [${level.toUpperCase()}] HealthChecker: ${message}`;
        })
      ),
      transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'logs/health-check.log' })
      ]
    });

    this.checkResults = new Map();
    this.circuitBreakers = new Map();
    this.metrics = {
      totalChecks: 0,
      successfulChecks: 0,
      failedChecks: 0,
      lastCheckTime: null
    };
  }

  /**
   * Iniciar health checks automáticos
   */
  startHealthChecks() {
    this.logger.info('🏥 Iniciando sistema de health checks...');

    setInterval(async () => {
      await this.performAllHealthChecks();
    }, config.healthCheck.interval);

    // Primer check inmediato
    this.performAllHealthChecks();
  }

  /**
   * Ejecutar health checks para todas las regiones
   */
  async performAllHealthChecks() {
    this.logger.info('🔍 Ejecutando health checks...');
    this.metrics.totalChecks++;

    for (const [regionName, regionConfig] of Object.entries(config.regions)) {
      await this.checkRegion(regionName, regionConfig);
    }

    this.metrics.lastCheckTime = new Date();
    this.reportMetrics();
  }

  /**
   * Verificar salud de una región específica
   */
  async checkRegion(regionName, regionConfig) {
    for (const server of regionConfig.servers) {
      await this.checkServer(regionName, server);
    }
  }

  /**
   * Verificar salud de un servidor específico
   */
  async checkServer(regionName, server) {
    const startTime = Date.now();
    
    try {
      this.logger.info(`🔍 Verificando servidor ${server.id} en región ${regionName}`);
      
      const response = await axios({
        method: 'GET',
        url: `${server.url}${config.healthCheck.endpoint}`,
        timeout: config.healthCheck.timeout,
        validateStatus: (status) => status >= 200 && status < 500 // No lanzar error para 4xx/5xx
      });

      const responseTime = Date.now() - startTime;
      const isHealthy = response.status === 200;

      this.updateServerHealth(regionName, server, isHealthy, responseTime);
      
      if (isHealthy) {
        this.logger.info(`✅ Servidor ${server.id} saludable - ${responseTime}ms`);
        this.metrics.successfulChecks++;
        this.resetCircuitBreaker(server.id);
      } else {
        this.logger.warn(`⚠️ Servidor ${server.id} respondió con código ${response.status}`);
        this.metrics.failedChecks++;
        this.updateCircuitBreaker(server.id);
      }

    } catch (error) {
      const responseTime = Date.now() - startTime;
      this.metrics.failedChecks++;
      
      this.logger.error(`❌ Error verificando servidor ${server.id}: ${error.message}`);
      this.updateServerHealth(regionName, server, false, responseTime);
      this.updateCircuitBreaker(server.id);
    }
  }

  /**
   * Actualizar estado de salud del servidor
   */
  updateServerHealth(regionName, server, isHealthy, responseTime) {
    server.health = isHealthy;
    server.lastCheck = new Date();
    server.responseTime = responseTime;

    // Actualizar promedio de tiempo de respuesta
    if (!server.avgResponseTime) {
      server.avgResponseTime = responseTime;
    } else {
      server.avgResponseTime = (server.avgResponseTime * 0.8) + (responseTime * 0.2);
    }

    // Actualizar métricas
    this.updateMetrics(regionName, server, isHealthy);
  }

  /**
   * Gestionar circuit breaker para prevenir sobrecarga de servidores fallidos
   */
  updateCircuitBreaker(serverId) {
    if (!this.circuitBreakers.has(serverId)) {
      this.circuitBreakers.set(serverId, {
        failures: 0,
        state: 'CLOSED', // CLOSED, OPEN, HALF_OPEN
        lastFailureTime: null
      });
    }

    const circuitBreaker = this.circuitBreakers.get(serverId);
    
    if (circuitBreaker.state === 'CLOSED') {
      circuitBreaker.failures++;
      circuitBreaker.lastFailureTime = new Date();
      
      if (circuitBreaker.failures >= config.failover.circuitBreakerThreshold) {
        circuitBreaker.state = 'OPEN';
        this.logger.warn(`🔴 Circuit breaker ABIERTO para servidor ${serverId}`);
      }
    } else if (circuitBreaker.state === 'HALF_OPEN') {
      circuitBreaker.failures = config.failover.circuitBreakerThreshold;
      circuitBreaker.state = 'OPEN';
    }
  }

  /**
   * Resetear circuit breaker cuando un servidor se recupera
   */
  resetCircuitBreaker(serverId) {
    if (this.circuitBreakers.has(serverId)) {
      const circuitBreaker = this.circuitBreakers.get(serverId);
      circuitBreaker.failures = 0;
      circuitBreaker.state = 'CLOSED';
      circuitBreaker.lastFailureTime = null;
    }
  }

  /**
   * Verificar si un servidor está disponible según circuit breaker
   */
  isServerAvailable(serverId) {
    if (!this.circuitBreakers.has(serverId)) {
      return true;
    }

    const circuitBreaker = this.circuitBreakers.get(serverId);
    
    if (circuitBreaker.state === 'OPEN') {
      // Verificar si es tiempo de intentar half-open
      const timeSinceLastFailure = Date.now() - circuitBreaker.lastFailureTime;
      if (timeSinceLastFailure > 60000) { // 1 minuto
        circuitBreaker.state = 'HALF_OPEN';
        return true;
      }
      return false;
    }

    return true;
  }

  /**
   * Actualizar métricas por región
   */
  updateMetrics(regionName, server, isHealthy) {
    const regionMetrics = this.checkResults.get(regionName) || {
      servers: [],
      totalServers: 0,
      healthyServers: 0,
      unhealthyServers: 0,
      avgResponseTime: 0,
      lastUpdate: null
    };

    const existingServerIndex = regionMetrics.servers.findIndex(s => s.id === server.id);
    
    if (existingServerIndex >= 0) {
      regionMetrics.servers[existingServerIndex] = {
        ...server,
        available: this.isServerAvailable(server.id)
      };
    } else {
      regionMetrics.servers.push({
        ...server,
        available: this.isServerAvailable(server.id)
      });
    }

    regionMetrics.totalServers = regionMetrics.servers.length;
    regionMetrics.healthyServers = regionMetrics.servers.filter(s => s.health && s.available).length;
    regionMetrics.unhealthyServers = regionMetrics.servers.filter(s => !s.health || !s.available).length;
    
    const healthyServersWithTime = regionMetrics.servers.filter(s => s.health && s.avgResponseTime);
    regionMetrics.avgResponseTime = healthyServersWithTime.length > 0 
      ? healthyServersWithTime.reduce((sum, s) => sum + s.avgResponseTime, 0) / healthyServersWithTime.length
      : 0;
    
    regionMetrics.lastUpdate = new Date();

    this.checkResults.set(regionName, regionMetrics);
  }

  /**
   * Obtener métricas de salud
   */
  getHealthMetrics() {
    const result = {
      overall: {
        totalRegions: Object.keys(config.regions).length,
        totalServers: 0,
        healthyServers: 0,
        unhealthyServers: 0,
        avgResponseTime: 0
      },
      regions: {},
      circuitBreakers: Object.fromEntries(this.circuitBreakers),
      systemMetrics: { ...this.metrics }
    };

    for (const [regionName, metrics] of this.checkResults.entries()) {
      result.regions[regionName] = metrics;
      result.overall.totalServers += metrics.totalServers;
      result.overall.healthyServers += metrics.healthyServers;
      result.overall.unhealthyServers += metrics.unhealthyServers;
    }

    // Calcular promedio general de tiempo de respuesta
    const regionsWithResponseTime = Object.values(result.regions).filter(r => r.avgResponseTime > 0);
    if (regionsWithResponseTime.length > 0) {
      result.overall.avgResponseTime = regionsWithResponseTime.reduce(
        (sum, r) => sum + r.avgResponseTime, 0
      ) / regionsWithResponseTime.length;
    }

    return result;
  }

  /**
   * Reportar métricas
   */
  reportMetrics() {
    const metrics = this.getHealthMetrics();
    
    this.logger.info(`📊 Health Check Report:`);
    this.logger.info(`   Total Servidores: ${metrics.overall.totalServers}`);
    this.logger.info(`   Saludables: ${metrics.overall.healthyServers}`);
    this.logger.info(`   No Saludables: ${metrics.overall.unhealthyServers}`);
    this.logger.info(`   Tiempo Promedio: ${metrics.overall.avgResponseTime.toFixed(2)}ms`);
  }

  /**
   * Verificación manual de un servidor
   */
  async checkServerManually(regionName, serverId) {
    const regionConfig = config.regions[regionName];
    if (!regionConfig) {
      throw new Error(`Región ${regionName} no encontrada`);
    }

    const server = regionConfig.servers.find(s => s.id === serverId);
    if (!server) {
      throw new Error(`Servidor ${serverId} no encontrado en región ${regionName}`);
    }

    this.logger.info(`🔍 Verificación manual de servidor ${serverId}`);
    await this.checkServer(regionName, server);
    
    return this.getHealthMetrics();
  }
}
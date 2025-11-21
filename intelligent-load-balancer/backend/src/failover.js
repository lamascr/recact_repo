import { config } from './config.js';
import winston from 'winston';

/**
 * Sistema de Failover Automático
 */
export class FailoverManager {
  constructor(healthChecker) {
    this.healthChecker = healthChecker;
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message }) => {
          return `${timestamp} [${level.toUpperCase()}] FailoverManager: ${message}`;
        })
      ),
      transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'logs/failover.log' })
      ]
    });

    this.failoverHistory = [];
    this.activeFailovers = new Map();
  }

  /**
   * Ejecutar failover automático cuando un servidor falla
   */
  async executeFailover(regionName, failedServerId, reason = 'health_check_failed') {
    const failoverId = `${regionName}_${failedServerId}_${Date.now()}`;
    
    this.logger.warn(`🚨 Iniciando failover para servidor ${failedServerId} en región ${regionName}`);
    
    try {
      const failoverPlan = await this.createFailoverPlan(regionName, failedServerId);
      
      const failoverRecord = {
        id: failoverId,
        regionName,
        failedServerId,
        reason,
        startTime: new Date(),
        plan: failoverPlan,
        status: 'in_progress',
        steps: []
      };

      this.activeFailovers.set(failoverId, failoverRecord);

      // Ejecutar steps del plan de failover
      for (const step of failoverPlan.steps) {
        await this.executeFailoverStep(failoverRecord, step);
      }

      failoverRecord.status = 'completed';
      failoverRecord.endTime = new Date();
      failoverRecord.duration = failoverRecord.endTime - failoverRecord.startTime;

      this.failoverHistory.unshift(failoverRecord);
      
      // Mantener solo los últimos 100 registros
      if (this.failoverHistory.length > 100) {
        this.failoverHistory = this.failoverHistory.slice(0, 100);
      }

      this.logger.info(`✅ Failover completado en ${failoverRecord.duration}ms`);
      return failoverRecord;

    } catch (error) {
      this.logger.error(`❌ Error durante failover: ${error.message}`);
      const failoverRecord = this.activeFailovers.get(failoverId);
      if (failoverRecord) {
        failoverRecord.status = 'failed';
        failoverRecord.error = error.message;
        failoverRecord.endTime = new Date();
      }
      throw error;
    }
  }

  /**
   * Crear plan de failover
   */
  async createFailoverPlan(regionName, failedServerId) {
    const regionConfig = config.regions[regionName];
    const availableRegions = Object.entries(config.regions)
      .filter(([name, config]) => name !== regionName);

    const plan = {
      primary: {
        region: regionName,
        action: 'redistribute_load',
        servers: regionConfig.servers.filter(s => s.id !== failedServerId && s.health)
      },
      fallback: {
        regions: [],
        preferred: null
      },
      steps: []
    };

    // Si hay otros servidores saludables en la misma región, redistribuir carga
    if (plan.primary.servers.length > 0) {
      plan.steps.push({
        type: 'redistribute_local',
        description: 'Redistribuir carga a otros servidores de la región',
        servers: plan.primary.servers
      });
    }

    // Buscar región de fallback preferida
    const fallbackRegion = await this.selectFallbackRegion(availableRegions);
    if (fallbackRegion) {
      plan.fallback.preferred = fallbackRegion.name;
      plan.fallback.regions = [fallbackRegion];
      
      plan.steps.push({
        type: 'activate_fallback_region',
        description: `Activar región de respaldo ${fallbackRegion.name}`,
        region: fallbackRegion
      });
    }

    // Si no hay fallback, notificar alertas
    if (plan.fallback.regions.length === 0) {
      plan.steps.push({
        type: 'alert_no_fallback',
        description: 'No hay regiones de respaldo disponibles - generar alertas críticas'
      });
    }

    return plan;
  }

  /**
   * Seleccionar mejor región de fallback
   */
  async selectFallbackRegion(availableRegions) {
    let bestRegion = null;
    let bestScore = -1;

    for (const [regionName, regionConfig] of availableRegions) {
      const healthMetrics = this.healthChecker.checkResults.get(regionName);
      if (!healthMetrics || healthMetrics.healthyServers === 0) continue;

      // Calcular score basado en capacidad disponible y latencia
      const capacity = healthMetrics.healthyServers / healthMetrics.totalServers;
      const responseTime = healthMetrics.avgResponseTime || 1000;
      
      // Score más alto es mejor
      const score = (capacity * 100) - (responseTime / 10);

      if (score > bestScore) {
        bestScore = score;
        bestRegion = { name: regionName, ...regionConfig };
      }
    }

    return bestRegion;
  }

  /**
   * Ejecutar step individual del failover
   */
  async executeFailoverStep(failoverRecord, step) {
    this.logger.info(`🔄 Ejecutando: ${step.description}`);
    
    const stepRecord = {
      type: step.type,
      description: step.description,
      startTime: new Date(),
      status: 'in_progress'
    };

    try {
      switch (step.type) {
        case 'redistribute_local':
          await this.redistributeLoadLocally(step.servers);
          break;
        
        case 'activate_fallback_region':
          await this.activateFallbackRegion(step.region);
          break;
        
        case 'alert_no_fallback':
          await this.generateCriticalAlert(failoverRecord);
          break;
        
        default:
          throw new Error(`Tipo de step desconocido: ${step.type}`);
      }

      stepRecord.status = 'completed';
      stepRecord.endTime = new Date();
      stepRecord.duration = stepRecord.endTime - stepRecord.startTime;

    } catch (error) {
      stepRecord.status = 'failed';
      stepRecord.error = error.message;
      stepRecord.endTime = new Date();
      throw error;
    }

    failoverRecord.steps.push(stepRecord);
  }

  /**
   * Redistribuir carga localmente
   */
  async redistributeLoadLocally(servers) {
    // Simulación de redistribución de carga
    // En un sistema real, esto involucraría actualizar configuraciones de load balancer
    this.logger.info(`📈 Redistribuyendo carga entre ${servers.length} servidores`);
    
    for (const server of servers) {
      // Aumentar peso temporal para manejar más carga
      const originalWeight = server.weight;
      server.weight = Math.min(server.weight * 1.5, 200);
      
      this.logger.info(`📊 Servidor ${server.id}: peso ${originalWeight} → ${server.weight}`);
      
      // Restaurar peso después de 5 minutos
      setTimeout(() => {
        server.weight = originalWeight;
        this.logger.info(`📉 Servidor ${server.id}: peso restaurado a ${originalWeight}`);
      }, 300000); // 5 minutos
    }
  }

  /**
   * Activar región de fallback
   */
  async activateFallbackRegion(region) {
    this.logger.info(`🌍 Activando región de fallback: ${region.name}`);
    
    // Marcar región como de alta prioridad
    region.priority = 'high';
    
    // Activar servidores de respaldo
    const backupServers = region.servers.filter(s => s.id.includes('backup'));
    for (const server of backupServers) {
      server.active = true;
      server.priority = 'fallback';
      this.logger.info(`✅ Servidor de respaldo ${server.id} activado en ${region.name}`);
    }
  }

  /**
   * Generar alerta crítica
   */
  async generateCriticalAlert(failoverRecord) {
    const alert = {
      level: 'CRITICAL',
      type: 'NO_FAILOVER_AVAILABLE',
      message: `No hay regiones de respaldo disponibles para ${failoverRecord.regionName}`,
      failoverId: failoverRecord.id,
      timestamp: new Date(),
      serversAffected: [failoverRecord.failedServerId]
    };

    this.logger.error(`🚨 ALERTA CRÍTICA: ${alert.message}`);
    
    // En un sistema real, esto enviaría notificaciones a sistemas de monitoreo/alertas
    return alert;
  }

  /**
   * Obtener historial de failovers
   */
  getFailoverHistory() {
    return {
      active: Array.from(this.activeFailovers.values()),
      history: this.failoverHistory,
      summary: {
        total: this.failoverHistory.length,
        completed: this.failoverHistory.filter(f => f.status === 'completed').length,
        failed: this.failoverHistory.filter(f => f.status === 'failed').length,
        avgDuration: this.failoverHistory
          .filter(f => f.status === 'completed' && f.duration)
          .reduce((sum, f) => sum + f.duration, 0) / 
          Math.max(1, this.failoverHistory.filter(f => f.status === 'completed' && f.duration).length)
      }
    };
  }

  /**
   * Verificar si se necesita failover
   */
  shouldTriggerFailover(serverId, regionName) {
    const circuitBreaker = this.healthChecker.circuitBreakers.get(serverId);
    if (!circuitBreaker) return false;

    // Trigger si el circuit breaker está abierto
    if (circuitBreaker.state === 'OPEN') {
      return true;
    }

    // Trigger si hay demasiados fallos consecutivos
    if (circuitBreaker.failures >= config.failover.circuitBreakerThreshold) {
      return true;
    }

    return false;
  }
}

/**
 * Sistema de Session Affinity
 */
export class SessionAffinityManager {
  constructor() {
    this.sessions = new Map();
    this.stickySessions = new Map();
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message }) => {
          return `${timestamp} [${level.toUpperCase()}] SessionAffinity: ${message}`;
        })
      ),
      transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'logs/session-affinity.log' })
      ]
    });
  }

  /**
   * Crear sticky session
   */
  createStickySession(clientId, serverId, regionName, metadata = {}) {
    const sessionId = this.generateSessionId();
    const session = {
      id: sessionId,
      clientId,
      serverId,
      regionName,
      createdAt: new Date(),
      lastAccessed: new Date(),
      metadata,
      ttl: config.session.ttl
    };

    this.sessions.set(sessionId, session);
    this.stickySessions.set(clientId, sessionId);

    this.logger.info(`🔗 Sticky session creada: ${sessionId} → ${serverId}`);
    
    // Configurar limpieza automática
    setTimeout(() => {
      this.cleanupExpiredSession(sessionId);
    }, session.ttl);

    return session;
  }

  /**
   * Obtener servidor para cliente
   */
  getServerForClient(clientId) {
    const sessionId = this.stickySessions.get(clientId);
    if (!sessionId) return null;

    const session = this.sessions.get(sessionId);
    if (!session) {
      this.stickySessions.delete(clientId);
      return null;
    }

    // Verificar TTL
    const now = new Date();
    const age = now - session.createdAt;
    if (age > session.ttl) {
      this.cleanupExpiredSession(sessionId);
      return null;
    }

    // Actualizar último acceso
    session.lastAccessed = now;
    
    this.logger.info(`🎯 Session affinity: ${clientId} → ${session.serverId}`);
    return {
      serverId: session.serverId,
      regionName: session.regionName,
      sessionId: session.id
    };
  }

  /**
   * Actualizar sticky session
   */
  updateStickySession(sessionId, metadata = {}) {
    const session = this.sessions.get(sessionId);
    if (session) {
      session.lastAccessed = new Date();
      session.metadata = { ...session.metadata, ...metadata };
      this.logger.info(`🔄 Session actualizada: ${sessionId}`);
      return true;
    }
    return false;
  }

  /**
   * Eliminar sticky session
   */
  removeStickySession(clientId) {
    const sessionId = this.stickySessions.get(clientId);
    if (sessionId) {
      this.sessions.delete(sessionId);
      this.stickySessions.delete(clientId);
      this.logger.info(`🗑️ Session eliminada para cliente: ${clientId}`);
      return true;
    }
    return false;
  }

  /**
   * Obtener estadísticas de sessions
   */
  getSessionStats() {
    const sessions = Array.from(this.sessions.values());
    const now = new Date();
    
    return {
      totalSessions: sessions.length,
      activeSessions: sessions.filter(s => now - s.lastAccessed < 60000).length, // Último minuto
      expiredSessions: sessions.filter(s => now - s.createdAt > s.ttl).length,
      regions: this.getSessionsByRegion(sessions),
      avgLifetime: sessions.length > 0 
        ? sessions.reduce((sum, s) => sum + (now - s.createdAt), 0) / sessions.length
        : 0
    };
  }

  /**
   * Obtener sesiones por región
   */
  getSessionsByRegion(sessions) {
    const regions = {};
    sessions.forEach(session => {
      if (!regions[session.regionName]) {
        regions[session.regionName] = 0;
      }
      regions[session.regionName]++;
    });
    return regions;
  }

  /**
   * Limpiar sesión expirada
   */
  cleanupExpiredSession(sessionId) {
    const session = this.sessions.get(sessionId);
    if (session) {
      this.sessions.delete(sessionId);
      this.stickySessions.delete(session.clientId);
      this.logger.info(`🧹 Sesión expirada limpiada: ${sessionId}`);
    }
  }

  /**
   * Limpiar sesiones expiradas
   */
  cleanupExpiredSessions() {
    const now = new Date();
    const expiredSessions = [];
    
    for (const [sessionId, session] of this.sessions.entries()) {
      if (now - session.createdAt > session.ttl) {
        expiredSessions.push(sessionId);
      }
    }
    
    expiredSessions.forEach(sessionId => {
      this.cleanupExpiredSession(sessionId);
    });
    
    if (expiredSessions.length > 0) {
      this.logger.info(`🧹 Limpiadas ${expiredSessions.length} sesiones expiradas`);
    }
  }

  /**
   * Generar ID de sesión único
   */
  generateSessionId() {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  /**
   * Iniciar limpieza automática de sesiones
   */
  startSessionCleanup() {
    setInterval(() => {
      this.cleanupExpiredSessions();
    }, 300000); // Cada 5 minutos
  }
}
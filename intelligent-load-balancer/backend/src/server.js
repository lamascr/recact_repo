import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import { WebSocketServer } from 'ws';
import winston from 'winston';
import { config } from './config.js';
import { LoadBalancerFactory } from './loadBalancer.js';
import { HealthChecker } from './healthChecker.js';
import { FailoverManager, SessionAffinityManager } from './failover.js';
import { RateLimitManager } from './rateLimiter.js';

class IntelligentLoadBalancer {
  constructor() {
    this.app = express();
    this.server = null;
    this.wss = null;
    
    this.logger = winston.createLogger({
      level: 'info',
      format: winston.format.combine(
        winston.format.timestamp(),
        winston.format.printf(({ timestamp, level, message }) => {
          return `${timestamp} [${level.toUpperCase()}] ${message}`;
        })
      ),
      transports: [
        new winston.transports.Console(),
        new winston.transports.File({ filename: 'logs/load-balancer.log' })
      ]
    });

    // Inicializar componentes
    this.healthChecker = new HealthChecker();
    this.failoverManager = new FailoverManager(this.healthChecker);
    this.sessionManager = new SessionAffinityManager();
    this.rateLimitManager = new RateLimitManager();
    
    this.requestMetrics = new Map(); // endpoint -> { count, avgResponseTime, errors }
    this.realTimeMetrics = {
      totalRequests: 0,
      activeConnections: 0,
      requestsPerSecond: 0,
      avgResponseTime: 0,
      errorRate: 0,
      lastUpdate: new Date()
    };

    this.setupMiddleware();
    this.setupRoutes();
    this.setupWebSocket();
    this.startMetricsCollection();
  }

  setupMiddleware() {
    this.app.use(helmet());
    this.app.use(cors({
      origin: '*',
      methods: ['GET', 'POST', 'PUT', 'DELETE'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Client-IP', 'X-Algorithm']
    }));
    this.app.use(express.json({ limit: '10mb' }));

    // Rate limiting para la API
    const apiLimiter = rateLimit({
      windowMs: 60000, // 1 minuto
      max: 100, // 100 requests por minuto
      message: { error: 'Demasiadas requests a la API' }
    });
    this.app.use('/api', apiLimiter);

    // Logging de requests
    this.app.use((req, res, next) => {
      const startTime = Date.now();
      
      res.on('finish', () => {
        const responseTime = Date.now() - startTime;
        this.updateMetrics(req.path, responseTime, res.statusCode);
      });
      
      next();
    });
  }

  setupRoutes() {
    // Health check principal
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        timestamp: new Date(),
        components: {
          healthChecker: 'active',
          failoverManager: 'active',
          sessionManager: 'active',
          rateLimitManager: 'active'
        },
        metrics: this.realTimeMetrics
      });
    });

    // Obtener configuración de regiones
    this.app.get('/api/regions', (req, res) => {
      res.json({
        regions: config.regions,
        algorithms: config.algorithms
      });
    });

    // Endpoint principal de load balancing
    this.app.all('/api/proxy/*', async (req, res) => {
      try {
        const startTime = Date.now();
        const clientIp = req.ip || req.connection.remoteAddress;
        const algorithm = req.headers['x-algorithm'] || config.algorithms.WEIGHTED_ROUND_ROBIN;
        
        this.logger.info(`🔄 Request recibida: ${req.method} ${req.path} desde ${clientIp} (${algorithm})`);

        // Rate limiting
        const rateLimitCheck = this.rateLimitManager.checkRateLimit(clientIp, 'us_east');
        if (!rateLimitCheck.allowed) {
          return res.status(429).json({
            error: 'Rate limit exceeded',
            retryAfter: rateLimitCheck.retryAfter
          });
        }

        // Session affinity
        let targetServer = this.sessionManager.getServerForClient(clientIp);
        if (!targetServer) {
          // Seleccionar servidor usando algoritmo de load balancing
          const balancer = LoadBalancerFactory.createBalancer(algorithm, config.regions.us_east, clientIp);
          targetServer = balancer.getNextServer();
          
          // Crear sticky session si está habilitada
          if (config.session.affinity) {
            this.sessionManager.createStickySession(clientIp, targetServer.id, 'us_east', {
              algorithm,
              firstRequest: startTime
            });
          }
        }

        // Verificar health del servidor target
        if (!this.healthChecker.isServerAvailable(targetServer.serverId)) {
          this.logger.warn(`⚠️ Servidor ${targetServer.serverId} no disponible, intentando failover`);
          
          // Trigger failover si es necesario
          if (this.failoverManager.shouldTriggerFailover(targetServer.serverId, targetServer.regionName)) {
            await this.failoverManager.executeFailover(targetServer.regionName, targetServer.serverId);
            // Re-seleccionar servidor después del failover
            const balancer = LoadBalancerFactory.createBalancer(algorithm, config.regions.us_east, clientIp);
            targetServer = balancer.getNextServer();
          }
        }

        // Proxy request al servidor seleccionado
        const proxyUrl = `${targetServer.url}${req.path.replace('/api/proxy', '')}`;
        const response = await this.proxyRequest(req, proxyUrl);

        this.realTimeMetrics.totalRequests++;
        
        res.json({
          ...response,
          loadBalancer: {
            algorithm,
            selectedServer: targetServer.serverId,
            region: targetServer.regionName,
            responseTime: Date.now() - startTime,
            sessionAffinity: !!targetServer.sessionId
          }
        });

      } catch (error) {
        this.logger.error(`❌ Error en proxy: ${error.message}`);
        res.status(500).json({
          error: 'Load balancer error',
          message: error.message
        });
      }
    });

    // Métricas de health checks
    this.app.get('/api/health-metrics', (req, res) => {
      res.json(this.healthChecker.getHealthMetrics());
    });

    // Métricas de failover
    this.app.get('/api/failover-history', (req, res) => {
      res.json(this.failoverManager.getFailoverHistory());
    });

    // Métricas de sesiones
    this.app.get('/api/session-stats', (req, res) => {
      res.json(this.sessionManager.getSessionStats());
    });

    // Métricas de rate limiting
    this.app.get('/api/rate-limit-stats', (req, res) => {
      res.json(this.rateLimitManager.getGlobalStats());
    });

    // Métricas en tiempo real
    this.app.get('/api/realtime-metrics', (req, res) => {
      res.json(this.realTimeMetrics);
    });

    // WebSocket para métricas en tiempo real
    this.app.get('/api/ws-test', (req, res) => {
      res.json({ message: 'WebSocket endpoint disponible en /ws' });
    });

    // Test de algoritmos
    this.app.post('/api/test-algorithm', (req, res) => {
      const { algorithm, clientIp = '127.0.0.1' } = req.body;
      
      try {
        const balancer = LoadBalancerFactory.createBalancer(algorithm, config.regions.us_east, clientIp);
        const server = balancer.getNextServer();
        
        res.json({
          algorithm,
          selectedServer: server,
          healthyServers: balancer.getHealthyServers().length
        });
      } catch (error) {
        res.status(400).json({
          error: 'Algorithm test failed',
          message: error.message
        });
      }
    });

    // Configuración manual
    this.app.post('/api/config/rate-limit', (req, res) => {
      const { regionName, requests, window } = req.body;
      
      try {
        this.rateLimitManager.setCustomRateLimit(regionName, requests, window);
        res.json({ message: 'Rate limit actualizado', regionName, requests, window });
      } catch (error) {
        res.status(400).json({ error: error.message });
      }
    });

    // Health check manual
    this.app.post('/api/health-check/manual', async (req, res) => {
      const { regionName, serverId } = req.body;
      
      try {
        const result = await this.healthChecker.checkServerManually(regionName, serverId);
        res.json(result);
      } catch (error) {
        res.status(400).json({ error: error.message });
      }
    });
  }

  setupWebSocket() {
    this.wss = new WebSocketServer({ port: 8080 });
    
    this.wss.on('connection', (ws) => {
      this.logger.info('📡 Cliente WebSocket conectado');
      this.realTimeMetrics.activeConnections++;

      // Enviar métricas iniciales
      ws.send(JSON.stringify({
        type: 'initial_metrics',
        data: this.realTimeMetrics
      }));

      // Manejar mensajes del cliente
      ws.on('message', (message) => {
        try {
          const data = JSON.parse(message);
          this.handleWebSocketMessage(ws, data);
        } catch (error) {
          ws.send(JSON.stringify({ type: 'error', message: 'Invalid message format' }));
        }
      });

      // Desconexión
      ws.on('close', () => {
        this.logger.info('📡 Cliente WebSocket desconectado');
        this.realTimeMetrics.activeConnections--;
      });
    });
  }

  handleWebSocketMessage(ws, data) {
    switch (data.type) {
      case 'subscribe_metrics':
        ws.send(JSON.stringify({
          type: 'metrics_subscription',
          message: 'Suscrito a métricas en tiempo real'
        }));
        break;
      
      case 'get_health_data':
        ws.send(JSON.stringify({
          type: 'health_data',
          data: this.healthChecker.getHealthMetrics()
        }));
        break;
      
      default:
        ws.send(JSON.stringify({ type: 'error', message: 'Unknown message type' }));
    }
  }

  async proxyRequest(req, proxyUrl) {
    // Simulación de proxy - en un sistema real usarías axios o similar
    return {
      success: true,
      data: { message: 'Proxy request processed', url: proxyUrl, method: req.method },
      timestamp: new Date(),
      headers: req.headers
    };
  }

  updateMetrics(endpoint, responseTime, statusCode) {
    if (!this.requestMetrics.has(endpoint)) {
      this.requestMetrics.set(endpoint, {
        count: 0,
        totalResponseTime: 0,
        errors: 0,
        success: 0
      });
    }

    const metrics = this.requestMetrics.get(endpoint);
    metrics.count++;
    metrics.totalResponseTime += responseTime;

    if (statusCode >= 200 && statusCode < 300) {
      metrics.success++;
    } else {
      metrics.errors++;
    }

    // Actualizar métricas globales
    this.realTimeMetrics.avgResponseTime = metrics.totalResponseTime / metrics.count;
    this.realTimeMetrics.errorRate = (metrics.errors / metrics.count) * 100;
  }

  startMetricsCollection() {
    // Limpiar métricas cada minuto
    setInterval(() => {
      this.requestMetrics.clear();
      this.realTimeMetrics.lastUpdate = new Date();
    }, 60000);

    // Enviar métricas por WebSocket cada 5 segundos
    setInterval(() => {
      if (this.wss) {
        const metricsData = {
          type: 'realtime_metrics',
          data: {
            ...this.realTimeMetrics,
            endpointMetrics: Object.fromEntries(this.requestMetrics)
          }
        };

        this.wss.clients.forEach(client => {
          if (client.readyState === 1) { // WebSocket.OPEN
            client.send(JSON.stringify(metricsData));
          }
        });
      }
    }, 5000);

    // Inicializar health checks
    this.healthChecker.startHealthChecks();
    
    // Inicializar limpieza de sesiones
    this.sessionManager.startSessionCleanup();
    
    // Inicializar limpieza de rate limiting
    this.rateLimitManager.startCleanup();
  }

  async start() {
    try {
      this.server = this.app.listen(config.port, () => {
        this.logger.info(`🚀 Load Balancer iniciado en puerto ${config.port}`);
        this.logger.info(`📡 WebSocket disponible en ws://localhost:8080`);
        this.logger.info(`🏥 Health check en http://localhost:${config.port}/health`);
      });
    } catch (error) {
      this.logger.error(`❌ Error iniciando servidor: ${error.message}`);
      throw error;
    }
  }

  async stop() {
    if (this.server) {
      this.server.close();
      this.logger.info('🛑 Load Balancer detenido');
    }
    
    if (this.wss) {
      this.wss.close();
    }
  }
}

// Iniciar servidor si se ejecuta directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  const balancer = new IntelligentLoadBalancer();
  balancer.start().catch(error => {
    console.error('Failed to start load balancer:', error);
    process.exit(1);
  });

  // Manejo graceful de shutdown
  process.on('SIGTERM', async () => {
    await balancer.stop();
    process.exit(0);
  });

  process.on('SIGINT', async () => {
    await balancer.stop();
    process.exit(0);
  });
}

export default IntelligentLoadBalancer;
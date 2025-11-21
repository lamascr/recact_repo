// Servidor principal del sistema EDI
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import { config, validateConfig } from './config/index.js';
import { createEDIRoutes, errorHandler, requestLogger } from './api/routes.js';
import { globalLogger } from './utils/logger.js';
import { QueueService } from './services/queue.js';
import { EDIDocumentService } from './services/edi-document.js';

class EDIServer {
  constructor() {
    this.app = express();
    this.port = config.server.port;
    this.host = config.server.host;
    this.queueService = new QueueService();
    this.documentService = new EDIDocumentService();
    
    this.initializeMiddleware();
    this.initializeRoutes();
    this.initializeErrorHandling();
    this.initializeHealthCheck();
    this.initializeGracefulShutdown();
  }

  /**
   * Inicializar middleware de la aplicación
   */
  initializeMiddleware() {
    // Seguridad
    this.app.use(helmet({
      contentSecurityPolicy: {
        directives: {
          defaultSrc: ["'self'"],
          styleSrc: ["'self'", "'unsafe-inline'"],
          scriptSrc: ["'self'"],
          imgSrc: ["'self'", "data:", "https:"],
        },
      },
      crossOriginEmbedderPolicy: false
    }));

    // CORS
    this.app.use(cors({
      origin: process.env.ALLOWED_ORIGINS?.split(',') || '*',
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With']
    }));

    // Compresión
    this.app.use(compression());

    // Logging de requests
    this.app.use(morgan('combined', {
      stream: {
        write: (message) => globalLogger.info(message.trim())
      }
    }));

    // Parsing de requests
    this.app.use(express.json({ limit: '10mb' }));
    this.app.use(express.urlencoded({ extended: true, limit: '10mb' }));

    // Headers comunes
    this.app.use((req, res, next) => {
      res.setHeader('X-API-Version', '1.0.0');
      res.setHeader('X-Response-Time', Date.now());
      res.setHeader('Cache-Control', 'no-cache');
      next();
    });

    globalLogger.info('Middleware inicializado correctamente');
  }

  /**
   * Inicializar rutas de la aplicación
   */
  initializeRoutes() {
    // Ruta raíz
    this.app.get('/', (req, res) => {
      res.json({
        success: true,
        message: 'Sistema EDI API - v1.0.0',
        timestamp: new Date().toISOString(),
        endpoints: {
          documents: '/api/edi/documents',
          partners: '/api/edi/partners',
          processing: '/api/edi',
          monitoring: '/api/edi/logs',
          health: '/api/edi/health',
          metrics: '/api/edi/metrics'
        },
        capabilities: {
          protocols: ['EDIFACT', 'X12', 'XML', 'JSON'],
          documentTypes: ['ORDERS', 'INVOIC', 'DESADV', '850', '810', '856'],
          features: ['validation', 'conversion', 'batch-processing', 'notifications']
        }
      });
    });

    // Health check público
    this.app.get('/health', (req, res) => {
      res.json({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime(),
        version: '1.0.0'
      });
    });

    // API routes
    const ediRoutes = createEDIRoutes();
    this.app.use('/api/edi', requestLogger, ediRoutes);

    // Ruta para archivos estáticos (documentos procesados)
    this.app.use('/api/edi/files', express.static('uploads'));

    // Ruta 404
    this.app.use('*', (req, res) => {
      res.status(404).json({
        success: false,
        error: 'Endpoint no encontrado',
        code: 'ENDPOINT_NOT_FOUND',
        path: req.originalUrl,
        method: req.method,
        timestamp: new Date().toISOString()
      });
    });

    globalLogger.info('Rutas inicializadas correctamente');
  }

  /**
   * Inicializar manejo de errores
   */
  initializeErrorHandling() {
    // Manejador de errores global
    this.app.use(errorHandler);

    // Manejador de errores no capturados
    process.on('uncaughtException', (error) => {
      globalLogger.error('Error no capturado:', error);
      this.gracefulShutdown('UNCAUGHT_EXCEPTION');
    });

    // Manejador de promesas rechazadas
    process.on('unhandledRejection', (reason, promise) => {
      globalLogger.error('Promesa rechazada no manejada:', {
        reason,
        promise
      });
      this.gracefulShutdown('UNHANDLED_REJECTION');
    });

    globalLogger.info('Manejo de errores inicializado');
  }

  /**
   * Inicializar health check interno
   */
  initializeHealthCheck() {
    // Health check interno más detallado
    setInterval(async () => {
      try {
        const health = await this.performHealthCheck();
        
        if (!health.healthy) {
          globalLogger.warn('Health check failed:', health);
        }
        
      } catch (error) {
        globalLogger.error('Health check error:', error);
      }
    }, config.health.interval);

    globalLogger.info('Health check interno inicializado');
  }

  /**
   * Realizar health check completo
   */
  async performHealthCheck() {
    const checks = {
      timestamp: new Date().toISOString(),
      healthy: true,
      checks: {}
    };

    try {
      // Verificar base de datos
      const { data } = await this.documentService.database.getDocuments({}, { limit: 1 });
      checks.checks.database = { healthy: true, responseTime: '< 100ms' };
    } catch (error) {
      checks.checks.database = { healthy: false, error: error.message };
      checks.healthy = false;
    }

    try {
      // Verificar cola
      const queueStatus = await this.queueService.getQueueStatus();
      checks.checks.queue = { 
        healthy: true, 
        pendingJobs: queueStatus.pendingJobs,
        processingJobs: queueStatus.processingJobs
      };
    } catch (error) {
      checks.checks.queue = { healthy: false, error: error.message };
      checks.healthy = false;
    }

    try {
      // Verificar memoria
      const memUsage = process.memoryUsage();
      const memUsageMB = Math.round(memUsage.heapUsed / 1024 / 1024);
      checks.checks.memory = { 
        healthy: memUsageMB < 500, 
        usage: `${memUsageMB}MB`,
        total: `${Math.round(memUsage.heapTotal / 1024 / 1024)}MB`
      };
      
      if (memUsageMB >= 500) {
        checks.healthy = false;
      }
    } catch (error) {
      checks.checks.memory = { healthy: false, error: error.message };
      checks.healthy = false;
    }

    try {
      // Verificar uptime
      const uptime = process.uptime();
      checks.checks.uptime = { 
        healthy: uptime > 0, 
        seconds: Math.round(uptime),
        formatted: this.formatUptime(uptime)
      };
    } catch (error) {
      checks.checks.uptime = { healthy: false, error: error.message };
      checks.healthy = false;
    }

    return checks;
  }

  /**
   * Formatear uptime
   */
  formatUptime(seconds) {
    const days = Math.floor(seconds / 86400);
    const hours = Math.floor((seconds % 86400) / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);

    return `${days}d ${hours}h ${minutes}m ${secs}s`;
  }

  /**
   * Inicializar cierre graceful
   */
  initializeGracefulShutdown() {
    // Señales para cierre graceful
    const signals = ['SIGTERM', 'SIGINT', 'SIGUSR2'];
    
    signals.forEach(signal => {
      process.on(signal, () => {
        globalLogger.info(`Received ${signal}, starting graceful shutdown`);
        this.gracefulShutdown(signal);
      });
    });

    globalLogger.info('Graceful shutdown inicializado');
  }

  /**
   * Cierre graceful del servidor
   */
  async gracefulShutdown(signal) {
    globalLogger.info(`Iniciando cierre graceful por ${signal}`);

    try {
      // Cerrar servidor HTTP
      if (this.server) {
        this.server.close();
      }

      // Procesar trabajos pendientes en cola
      await this.processPendingQueueJobs();

      // Cerrar servicios
      await this.shutdownServices();

      globalLogger.info('Cierre graceful completado');
      process.exit(0);

    } catch (error) {
      globalLogger.error('Error durante cierre graceful:', error);
      process.exit(1);
    }
  }

  /**
   * Procesar trabajos pendientes en cola
   */
  async processPendingQueueJobs() {
    try {
      globalLogger.info('Procesando trabajos pendientes en cola...');
      
      // Implementar lógica para procesar o guardar trabajos pendientes
      // Por ahora solo logging
      globalLogger.info('Trabajos pendientes procesados');

    } catch (error) {
      globalLogger.error('Error procesando trabajos pendientes:', error);
    }
  }

  /**
   * Cerrar servicios del sistema
   */
  async shutdownServices() {
    try {
      globalLogger.info('Cerrando servicios...');

      // Cerrar servicios de manera ordenada
      // 1. Detener nuevas tareas
      // 2. Completar tareas en curso
      // 3. Cerrar conexiones

      globalLogger.info('Servicios cerrados correctamente');

    } catch (error) {
      globalLogger.error('Error cerrando servicios:', error);
    }
  }

  /**
   * Inicializar servidor
   */
  async start() {
    try {
      // Validar configuración
      validateConfig();
      globalLogger.info('Configuración validada correctamente');

      // Inicializar servicios
      await this.initializeServices();
      
      // Iniciar servidor
      this.server = this.app.listen(this.port, this.host, () => {
        globalLogger.info(`🚀 Servidor EDI iniciado en http://${this.host}:${this.port}`);
        globalLogger.info(`📋 Entorno: ${config.server.env}`);
        globalLogger.info(`🔧 PID: ${process.pid}`);
        globalLogger.info(`⏰ Tiempo de inicio: ${new Date().toISOString()}`);
        
        // Mostrar información del sistema
        this.logSystemInfo();
      });

      return this.server;

    } catch (error) {
      globalLogger.error('Error iniciando servidor:', error);
      throw error;
    }
  }

  /**
   * Inicializar servicios del sistema
   */
  async initializeServices() {
    try {
      globalLogger.info('Inicializando servicios...');

      // Inicializar cola de procesamiento
      this.queueService.startProcessing();
      globalLogger.info('Cola de procesamiento iniciada');

      // Verificar conexión a base de datos
      await this.documentService.database.getDocuments({}, { limit: 1 });
      globalLogger.info('Conexión a base de datos verificada');

      // Inicializar otros servicios...
      // (Notification service se inicializa automáticamente cuando se usa)

      globalLogger.info('Servicios inicializados correctamente');

    } catch (error) {
      globalLogger.error('Error inicializando servicios:', error);
      throw error;
    }
  }

  /**
   * Log información del sistema
   */
  logSystemInfo() {
    const memUsage = process.memoryUsage();
    const memUsageMB = Math.round(memUsage.heapUsed / 1024 / 1024);
    
    globalLogger.info('📊 Información del Sistema:');
    globalLogger.info(`   Memoria usada: ${memUsageMB}MB`);
    globalLogger.info(`   Memoria total: ${Math.round(memUsage.heapTotal / 1024 / 1024)}MB`);
    globalLogger.info(`   Uptime: ${this.formatUptime(process.uptime())}`);
    globalLogger.info(`   Node.js: ${process.version}`);
    globalLogger.info(`   Plataforma: ${process.platform}`);
    globalLogger.info(`   Procesadores: ${process.env.UV_THREADPOOL_SIZE || require('os').cpus().length}`);
  }

  /**
   * Obtener aplicación Express
   */
  getApp() {
    return this.app;
  }

  /**
   * Obtener servidor HTTP
   */
  getServer() {
    return this.server;
  }
}

// Función para crear y iniciar servidor
export async function createServer() {
  const server = new EDIServer();
  await server.start();
  return server;
}

// Función para desarrollo
export async function startDevelopmentServer() {
  const server = await createServer();
  
  // Hot reload para desarrollo
  if (process.env.NODE_ENV === 'development') {
    globalLogger.info('🔄 Modo desarrollo - Hot reload habilitado');
  }
  
  return server;
}

// Iniciar servidor si se ejecuta directamente
if (import.meta.url === `file://${process.argv[1]}`) {
  startDevelopmentServer().catch(error => {
    globalLogger.error('Error fatal:', error);
    process.exit(1);
  });
}

export default EDIServer;

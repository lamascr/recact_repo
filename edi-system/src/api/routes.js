// Rutas principales del sistema EDI
import express from 'express';
import { EDIDocumentController } from './document-controller.js';
import { EDIPartnerController } from './partner-controller.js';
import { QueueService } from '../services/queue.js';
import { NotificationService } from '../services/notification.js';
import { DatabaseService } from '../services/database.js';
import { EDIProcessor } from '../protocols/index.js';

export function createEDIRoutes() {
  const router = express.Router();
  
  // Crear controladores
  const documentController = new EDIDocumentController();
  const partnerController = new EDIPartnerController();
  const queueService = new QueueService();
  const notificationService = new NotificationService();
  const database = new DatabaseService();
  const ediProcessor = new EDIProcessor();

  // === RUTAS DE DOCUMENTOS ===

  // Crear documento
  router.post('/documents', documentController.createDocument.bind(documentController));

  // Obtener documento
  router.get('/documents/:id', documentController.getDocument.bind(documentController));

  // Listar documentos
  router.get('/documents', documentController.getDocuments.bind(documentController));

  // Actualizar documento
  router.put('/documents/:id', documentController.updateDocument.bind(documentController));

  // Eliminar documento
  router.delete('/documents/:id', documentController.deleteDocument.bind(documentController));

  // Procesar documento
  router.post('/documents/:id/process', documentController.processDocument.bind(documentController));

  // Convertir documento
  router.post('/documents/:id/convert', documentController.convertDocument.bind(documentController));

  // Estadísticas de documentos
  router.get('/documents/stats', documentController.getDocumentStats.bind(documentController));

  // === RUTAS DE PROCESAMIENTO ===

  // Procesar mensaje directamente
  router.post('/process', documentController.processMessage.bind(documentController));

  // Generar documento
  router.post('/generate', documentController.generateDocument.bind(documentController));

  // Validar mensaje
  router.post('/validate', documentController.validateMessage.bind(documentController));

  // Convertir formatos
  router.post('/convert', documentController.convertFormats.bind(documentController));

  // Obtener formatos soportados
  router.get('/formats', documentController.getSupportedFormats.bind(documentController));

  // === RUTAS DE PARTNERS ===

  // Crear partner
  router.post('/partners', partnerController.createPartner.bind(partnerController));

  // Obtener partner
  router.get('/partners/:id', partnerController.getPartner.bind(partnerController));

  // Listar partners
  router.get('/partners', partnerController.getPartners.bind(partnerController));

  // Actualizar partner
  router.put('/partners/:id', partnerController.updatePartner.bind(partnerController));

  // Eliminar partner
  router.delete('/partners/:id', partnerController.deletePartner.bind(partnerController));

  // Probar conexión con partner
  router.post('/partners/:id/test-connection', partnerController.testConnection.bind(partnerController));

  // Configuración EDI del partner
  router.get('/partners/:id/edi-config', partnerController.getEDIConfig.bind(partnerController));
  router.put('/partners/:id/edi-config', partnerController.updateEDIConfig.bind(partnerController));

  // Estadísticas del partner
  router.get('/partners/:id/stats', partnerController.getPartnerStats.bind(partnerController));

  // Tipos y estados de partners
  router.get('/partners/types', partnerController.getPartnerTypes.bind(partnerController));
  router.get('/partners/statuses', partnerController.getPartnerStatuses.bind(partnerController));

  // === RUTAS DE MONITOREO Y LOGS ===

  // Obtener logs del sistema
  router.get('/logs', async (req, res) => {
    try {
      const {
        level,
        documentId,
        partnerId,
        dateFrom,
        dateTo,
        limit = 50,
        offset = 0
      } = req.query;

      const filters = {};
      if (level) filters.level = level;
      if (documentId) filters.documentId = documentId;
      if (partnerId) filters.partnerId = partnerId;
      if (dateFrom) filters.dateFrom = dateFrom;
      if (dateTo) filters.dateTo = dateTo;

      const options = {
        limit: parseInt(limit),
        offset: parseInt(offset)
      };

      const logs = await database.getLogs(filters, options);

      res.json({
        success: true,
        data: logs.logs,
        pagination: {
          total: logs.total,
          limit: logs.limit || parseInt(limit),
          offset: logs.offset || parseInt(offset)
        }
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_LOGS_ERROR'
      });
    }
  });

  // Obtener métricas de procesamiento
  router.get('/metrics', async (req, res) => {
    try {
      // Métricas generales del sistema
      const [documents, partners, queueStatus] = await Promise.all([
        database.getDocuments({}, { limit: 1000 }),
        database.getPartners(),
        queueService.getQueueStatus()
      ]);

      const metrics = {
        documents: {
          total: documents.total,
          byStatus: {},
          byProtocol: {},
          byType: {}
        },
        partners: {
          total: partners.length,
          byType: {},
          byStatus: {}
        },
        queue: queueStatus,
        system: {
          uptime: process.uptime(),
          memory: process.memoryUsage(),
          timestamp: new Date().toISOString()
        }
      };

      // Calcular métricas de documentos
      documents.documents.forEach(doc => {
        metrics.documents.byStatus[doc.status] = (metrics.documents.byStatus[doc.status] || 0) + 1;
        metrics.documents.byProtocol[doc.protocol] = (metrics.documents.byProtocol[doc.protocol] || 0) + 1;
        metrics.documents.byType[doc.type] = (metrics.documents.byType[doc.type] || 0) + 1;
      });

      // Calcular métricas de partners
      partners.forEach(partner => {
        metrics.partners.byType[partner.type] = (metrics.partners.byType[partner.type] || 0) + 1;
        metrics.partners.byStatus[partner.status] = (metrics.partners.byStatus[partner.status] || 0) + 1;
      });

      res.json({
        success: true,
        data: metrics
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_METRICS_ERROR'
      });
    }
  });

  // Obtener estado de salud del sistema
  router.get('/health', async (req, res) => {
    try {
      const checks = {
        database: await checkDatabase(),
        queue: await checkQueue(),
        processor: await checkProcessor(),
        notifications: await checkNotifications()
      };

      const healthStatus = {
        status: Object.values(checks).every(check => check.healthy) ? 'healthy' : 'unhealthy',
        timestamp: new Date().toISOString(),
        checks
      };

      const statusCode = healthStatus.status === 'healthy' ? 200 : 503;
      
      res.status(statusCode).json({
        success: healthStatus.status === 'healthy',
        data: healthStatus
      });

    } catch (error) {
      res.status(503).json({
        success: false,
        error: error.message,
        code: 'HEALTH_CHECK_ERROR',
        data: {
          status: 'unhealthy',
          timestamp: new Date().toISOString()
        }
      });
    }
  });

  // === RUTAS DE CONFIGURACIÓN ===

  // Obtener configuraciones
  router.get('/config', async (req, res) => {
    try {
      const { type } = req.query;
      const configurations = await database.getConfigurations(type);

      res.json({
        success: true,
        data: configurations
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_CONFIG_ERROR'
      });
    }
  });

  // Actualizar configuración
  router.put('/config/:key', async (req, res) => {
    try {
      const { key } = req.params;
      const { value, description, type = 'general' } = req.body;

      if (!value) {
        return res.status(400).json({
          success: false,
          error: 'Valor de configuración requerido',
          code: 'MISSING_CONFIG_VALUE'
        });
      }

      const config = await database.saveConfiguration({
        key,
        value,
        description,
        type
      });

      res.json({
        success: true,
        data: config,
        message: 'Configuración actualizada exitosamente'
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'UPDATE_CONFIG_ERROR'
      });
    }
  });

  // === RUTAS DE COLA ===

  // Obtener estado de cola
  router.get('/queue/status', async (req, res) => {
    try {
      const status = await queueService.getQueueStatus();
      
      res.json({
        success: true,
        data: status
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_QUEUE_STATUS_ERROR'
      });
    }
  });

  // Limpiar cola
  router.delete('/queue/clear', async (req, res) => {
    try {
      const { status = 'completed' } = req.body;
      const cleared = await queueService.clearQueue(status);

      res.json({
        success: true,
        message: `Cola limpiada: ${cleared} trabajos eliminados`,
        data: { clearedCount: cleared }
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'CLEAR_QUEUE_ERROR'
      });
    }
  });

  // === RUTAS DE NOTIFICACIONES ===

  // Obtener estadísticas de notificaciones
  router.get('/notifications/stats', async (req, res) => {
    try {
      const stats = await notificationService.getNotificationStats();
      
      res.json({
        success: true,
        data: stats
      });

    } catch (error) {
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_NOTIFICATION_STATS_ERROR'
      });
    }
  });

  // === FUNCIONES AUXILIARES ===

  async function checkDatabase() {
    try {
      await database.getDocuments({}, { limit: 1 });
      return { healthy: true, message: 'Database connection OK' };
    } catch (error) {
      return { healthy: false, message: `Database error: ${error.message}` };
    }
  }

  async function checkQueue() {
    try {
      const status = await queueService.getQueueStatus();
      return { 
        healthy: true, 
        message: 'Queue system OK',
        details: status
      };
    } catch (error) {
      return { healthy: false, message: `Queue error: ${error.message}` };
    }
  }

  async function checkProcessor() {
    try {
      const capabilities = ediProcessor.getCapabilities();
      const protocols = ediProcessor.getSupportedProtocols();
      return { 
        healthy: protocols.length > 0, 
        message: `Processor OK with ${protocols.length} protocols`,
        details: capabilities
      };
    } catch (error) {
      return { healthy: false, message: `Processor error: ${error.message}` };
    }
  }

  async function checkNotifications() {
    try {
      const stats = await notificationService.getNotificationStats();
      return { 
        healthy: true, 
        message: 'Notifications system OK',
        details: stats
      };
    } catch (error) {
      return { healthy: false, message: `Notifications error: ${error.message}` };
    }
  }

  return router;
}

// Middleware para manejo de errores
export function errorHandler(err, req, res, next) {
  console.error('EDI API Error:', err);

  // Error de validación
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      success: false,
      error: 'Datos de entrada inválidos',
      details: err.details || err.message,
      code: 'VALIDATION_ERROR'
    });
  }

  // Error de base de datos
  if (err.code && err.code.startsWith('23')) { // PostgreSQL error codes
    return res.status(400).json({
      success: false,
      error: 'Error en la base de datos',
      code: 'DATABASE_ERROR'
    });
  }

  // Error genérico
  res.status(500).json({
    success: false,
    error: 'Error interno del servidor',
    code: 'INTERNAL_SERVER_ERROR',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Algo salió mal'
  });
}

// Middleware para logging de requests
export function requestLogger(req, res, next) {
  const start = Date.now();
  
  res.on('finish', () => {
    const duration = Date.now() - start;
    const logData = {
      method: req.method,
      url: req.url,
      status: res.statusCode,
      duration: `${duration}ms`,
      ip: req.ip,
      userAgent: req.get('User-Agent')
    };
    
    console.log('EDI API Request:', logData);
  });
  
  next();
}

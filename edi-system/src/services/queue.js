// Servicio de colas para procesamiento asíncrono EDI
import { DatabaseService } from './database.js';
import { EDIDocumentService } from './edi-document.js';
import { logger } from '../utils/logger.js';

export class QueueService {
  constructor() {
    this.database = new DatabaseService();
    this.documentService = new EDIDocumentService();
    this.isProcessing = false;
    this.workers = new Map();
    this.jobProcessors = new Map();
    
    // Registrar procesadores de trabajos
    this.registerJobProcessors();
  }

  /**
   * Registrar procesadores de trabajos
   */
  registerJobProcessors() {
    // Procesamiento EDI
    this.jobProcessors.set('edi-processing', this.processEDIDocument.bind(this));
    
    // Validación EDI
    this.jobProcessors.set('edi-validation', this.validateEDIDocument.bind(this));
    
    // Conversión de formatos
    this.jobProcessors.set('edi-conversion', this.convertEDIDocument.bind(this));
    
    // Envío de documentos
    this.jobProcessors.set('edi-send', this.sendEDIDocument.bind(this));
    
    // Envío de acuses de recibo
    this.jobProcessors.set('edi-ack', this.sendEDIAcknowledgment.bind(this));
    
    // Limpieza y mantenimiento
    this.jobProcessors.set('edi-cleanup', this.cleanupOldDocuments.bind(this));
  }

  /**
   * Encolar trabajo para procesamiento
   * @param {string} jobType - Tipo de trabajo
   * @param {Object} jobData - Datos del trabajo
   * @param {Object} options - Opciones del trabajo
   * @returns {Promise<Object>} Trabajo encolado
   */
  async enqueue(jobType, jobData, options = {}) {
    try {
      logger.info(`Enqueuing job: ${jobType}`);
      
      const job = {
        id: this.generateJobId(),
        type: jobType,
        data: jobData,
        priority: options.priority || 0,
        scheduledAt: options.scheduledAt || new Date().toISOString(),
        retries: 0,
        maxRetries: options.maxRetries || 3,
        timeout: options.timeout || 30000,
        createdAt: new Date().toISOString()
      };

      // Guardar en base de datos
      const savedJob = await this.database.addToQueue({
        jobType: job.type,
        jobData: job.data,
        priority: job.priority,
        scheduledAt: job.scheduledAt
      });

      job.id = savedJob.id;
      
      logger.info(`Job enqueued successfully: ${job.id}`);
      
      // Iniciar procesamiento si no está en curso
      this.startProcessing();
      
      return job;

    } catch (error) {
      logger.error('Error enqueueing job:', error);
      throw new Error(`Error encolando trabajo: ${error.message}`);
    }
  }

  /**
   * Iniciar procesamiento de cola
   */
  startProcessing() {
    if (this.isProcessing) {
      return;
    }

    this.isProcessing = true;
    logger.info('Starting queue processing');
    
    // Procesar trabajos pendientes
    this.processQueue();
    
    // Programar procesamiento periódico
    setInterval(() => {
      this.processQueue();
    }, 5000); // Cada 5 segundos
  }

  /**
   * Procesar cola de trabajos
   */
  async processQueue() {
    try {
      // Obtener trabajos pendientes
      const pendingJobs = await this.database.getPendingJobs(null, 5);
      
      if (pendingJobs.length === 0) {
        return;
      }

      logger.info(`Processing ${pendingJobs.length} pending jobs`);

      for (const job of pendingJobs) {
        try {
          await this.processJob(job);
        } catch (error) {
          logger.error(`Error processing job ${job.id}:`, error);
          await this.handleJobError(job, error);
        }
      }

    } catch (error) {
      logger.error('Error in processQueue:', error);
    }
  }

  /**
   * Procesar trabajo individual
   * @param {Object} job - Trabajo a procesar
   */
  async processJob(job) {
    try {
      logger.info(`Processing job: ${job.id} (${job.job_type})`);
      
      const processor = this.jobProcessors.get(job.job_type);
      if (!processor) {
        throw new Error(`Procesador no encontrado para tipo: ${job.job_type}`);
      }

      // Marcar trabajo como en progreso
      await this.database.updateQueueJob(job.id, {
        status: 'processing',
        started_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

      // Ejecutar procesador con timeout
      const result = await Promise.race([
        processor(job.job_data),
        new Promise((_, reject) => 
          setTimeout(() => reject(new Error('Job timeout')), job.timeout || 30000)
        )
      ]);

      // Marcar trabajo como completado
      await this.database.updateQueueJob(job.id, {
        status: 'completed',
        result: result,
        completed_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

      logger.info(`Job completed successfully: ${job.id}`);

    } catch (error) {
      logger.error(`Job processing failed: ${job.id}`, error);
      throw error;
    }
  }

  /**
   * Manejar error de trabajo
   * @param {Object} job - Trabajo que falló
   * @param {Error} error - Error ocurrido
   */
  async handleJobError(job, error) {
    try {
      const retries = job.retries + 1;
      
      if (retries < job.max_retries) {
        // Reintentar
        await this.database.updateQueueJob(job.id, {
          status: 'pending',
          retries: retries,
          last_error: error.message,
          updated_at: new Date().toISOString()
        });
        
        logger.info(`Job ${job.id} will be retried (attempt ${retries}/${job.max_retries})`);
        
      } else {
        // Marcar como fallido
        await this.database.updateQueueJob(job.id, {
          status: 'failed',
          error: error.message,
          failed_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        });
        
        logger.error(`Job ${job.id} failed after ${retries} attempts: ${error.message}`);
      }

    } catch (handlingError) {
      logger.error(`Error handling job failure: ${job.id}`, handlingError);
    }
  }

  // === PROCESADORES DE TRABAJOS ===

  /**
   * Procesar documento EDI
   * @param {Object} jobData - Datos del trabajo
   */
  async processEDIDocument(jobData) {
    try {
      const { documentId, message, protocol, documentType, options } = jobData;
      
      logger.info(`Processing EDI document: ${documentId}`);
      
      // Obtener información del partner si existe
      let partnerInfo = null;
      if (documentId) {
        const document = await this.database.getDocument(documentId);
        if (document && document.partner_id) {
          const partner = await this.database.getPartner(document.partner_id);
          partnerInfo = {
            partnerId: partner.id,
            partnerName: partner.name,
            connectionConfig: partner.connection_config,
            ediConfig: partner.edi_config
          };
        }
      }

      // Procesar mensaje
      const result = await this.documentService.processMessage(
        message,
        protocol,
        documentType,
        partnerInfo
      );

      // Actualizar estado del documento original si existe
      if (documentId) {
        await this.documentService.updateDocumentStatus(
          documentId,
          result.status === 'success' ? 'processed' : 'error'
        );
      }

      return {
        documentId,
        status: result.status,
        validation: result.validation,
        messageId: result.processedMessage?.messageId
      };

    } catch (error) {
      logger.error('Error in processEDIDocument:', error);
      throw error;
    }
  }

  /**
   * Validar documento EDI
   * @param {Object} jobData - Datos del trabajo
   */
  async validateEDIDocument(jobData) {
    try {
      const { message, protocol, documentType } = jobData;
      
      logger.info(`Validating EDI document`);
      
      // Aquí usaríamos el procesador EDI para validar
      // (implementación similar a processMessage pero solo validación)
      
      return {
        validationResult: { valid: true, errors: [], warnings: [] },
        validatedAt: new Date().toISOString()
      };

    } catch (error) {
      logger.error('Error in validateEDIDocument:', error);
      throw error;
    }
  }

  /**
   * Convertir documento EDI
   * @param {Object} jobData - Datos del trabajo
   */
  async convertEDIDocument(jobData) {
    try {
      const { documentId, targetProtocol } = jobData;
      
      logger.info(`Converting EDI document: ${documentId} to ${targetProtocol}`);
      
      const result = await this.documentService.convertDocument(documentId, targetProtocol);
      
      return {
        convertedDocumentId: result.convertedDocument.id,
        compatibility: result.compatibility
      };

    } catch (error) {
      logger.error('Error in convertEDIDocument:', error);
      throw error;
    }
  }

  /**
   * Enviar documento EDI
   * @param {Object} jobData - Datos del trabajo
   */
  async sendEDIDocument(jobData) {
    try {
      const { documentId, partnerId } = jobData;
      
      logger.info(`Sending EDI document: ${documentId} to partner: ${partnerId}`);
      
      // Obtener documento y partner
      const document = await this.database.getDocument(documentId);
      const partner = await this.database.getPartner(partnerId);
      
      if (!document || !partner) {
        throw new Error('Documento o partner no encontrado');
      }

      // Enviar según configuración del partner
      const deliveryMethod = partner.connection_config?.delivery_method || 'edi';
      
      switch (deliveryMethod) {
        case 'ftp':
          await this.sendViaFTP(document.content, partner.connection_config);
          break;
        case 'as2':
          await this.sendViaAS2(document.content, partner.connection_config);
          break;
        case 'api':
          await this.sendViaAPI(document.content, partner.connection_config);
          break;
        default:
          throw new Error(`Método de entrega no soportado: ${deliveryMethod}`);
      }

      // Actualizar estado del documento
      await this.database.updateDocument(documentId, {
        status: 'sent',
        sent_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });

      return {
        documentId,
        partnerId,
        sentAt: new Date().toISOString(),
        method: deliveryMethod
      };

    } catch (error) {
      logger.error('Error in sendEDIDocument:', error);
      throw error;
    }
  }

  /**
   * Enviar acuse de recibo EDI
   * @param {Object} jobData - Datos del trabajo
   */
  async sendEDIAcknowledgment(jobData) {
    try {
      const { originalDocumentId, partnerId } = jobData;
      
      logger.info(`Sending EDI acknowledgment for document: ${originalDocumentId}`);
      
      // Obtener documento original
      const document = await this.database.getDocument(originalDocumentId);
      
      if (!document) {
        throw new Error('Documento original no encontrado');
      }

      // Generar y enviar acuse de recibo
      const partner = await this.database.getPartner(partnerId);
      const ackMessage = await this.documentService.generateAcknowledgment(
        document,
        partner
      );

      // Enviar acuse
      await this.sendEDIMessage(ackMessage, partner);

      return {
        originalDocumentId,
        partnerId,
        acknowledgmentSent: true
      };

    } catch (error) {
      logger.error('Error in sendEDIAcknowledgment:', error);
      throw error;
    }
  }

  /**
   * Limpiar documentos antiguos
   * @param {Object} jobData - Datos del trabajo
   */
  async cleanupOldDocuments(jobData) {
    try {
      const { retentionDays = 90 } = jobData;
      
      logger.info(`Starting cleanup of documents older than ${retentionDays} days`);
      
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - retentionDays);
      cutoffDate.toISOString();

      // Obtener documentos antiguos
      const oldDocuments = await this.database.getDocuments(
        { dateTo: cutoffDate.toISOString() },
        { limit: 1000 } // Procesar en lotes
      );

      let cleanedCount = 0;
      for (const doc of oldDocuments.documents) {
        try {
          // Solo eliminar documentos completados o fallidos
          if (['completed', 'failed', 'error'].includes(doc.status)) {
            await this.database.deleteDocument(doc.id);
            cleanedCount++;
          }
        } catch (error) {
          logger.warn(`Failed to delete document ${doc.id}:`, error);
        }
      }

      return {
        checkedDocuments: oldDocuments.total,
        cleanedDocuments: cleanedCount,
        cleanupDate: new Date().toISOString()
      };

    } catch (error) {
      logger.error('Error in cleanupOldDocuments:', error);
      throw error;
    }
  }

  // === MÉTODOS DE ENVÍO ===

  /**
   * Enviar documento via FTP
   * @param {string} content - Contenido del documento
   * @param {Object} config - Configuración FTP
   */
  async sendViaFTP(content, config) {
    // Implementar envío FTP
    logger.info('Sending document via FTP');
  }

  /**
   * Enviar documento via AS2
   * @param {string} content - Contenido del documento
   * @param {Object} config - Configuración AS2
   */
  async sendViaAS2(content, config) {
    // Implementar envío AS2
    logger.info('Sending document via AS2');
  }

  /**
   * Enviar documento via API
   * @param {string} content - Contenido del documento
   * @param {Object} config - Configuración API
   */
  async sendViaAPI(content, config) {
    // Implementar envío API
    logger.info('Sending document via API');
  }

  /**
   * Enviar mensaje EDI genérico
   * @param {string} message - Mensaje
   * @param {Object} partner - Información del partner
   */
  async sendEDIMessage(message, partner) {
    // Implementar envío EDI genérico
    logger.info(`Sending EDI message to ${partner.name}`);
  }

  // === UTILIDADES ===

  /**
   * Obtener estado de la cola
   * @returns {Promise<Object>} Estado de la cola
   */
  async getQueueStatus() {
    try {
      // Obtener estadísticas de trabajos
      const { data: pending } = await this.database
        .from('edi_processing_queue')
        .select('*', { count: 'exact' })
        .eq('status', 'pending');

      const { data: processing } = await this.database
        .from('edi_processing_queue')
        .select('*', { count: 'exact' })
        .eq('status', 'processing');

      const { data: failed } = await this.database
        .from('edi_processing_queue')
        .select('*', { count: 'exact' })
        .eq('status', 'failed');

      return {
        isProcessing: this.isProcessing,
        pendingJobs: pending?.length || 0,
        processingJobs: processing?.length || 0,
        failedJobs: failed?.length || 0,
        workers: Array.from(this.workers.keys()),
        processors: Array.from(this.jobProcessors.keys())
      };

    } catch (error) {
      logger.error('Error getting queue status:', error);
      throw error;
    }
  }

  /**
   * Limpiar cola
   * @param {string} status - Estado de trabajos a limpiar
   * @returns {Promise<number>} Número de trabajos limpiados
   */
  async clearQueue(status = 'completed') {
    try {
      // Implementar limpieza de cola
      const { error } = await this.database
        .from('edi_processing_queue')
        .delete()
        .eq('status', status);

      if (error) {
        throw error;
      }

      logger.info(`Cleared queue jobs with status: ${status}`);
      return 0; // Retornar número real de trabajos eliminados

    } catch (error) {
      logger.error('Error clearing queue:', error);
      throw error;
    }
  }

  /**
   * Generar ID único para trabajo
   * @returns {string} ID único
   */
  generateJobId() {
    return `JOB_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  }
}

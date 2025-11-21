// Servicio principal de gestión de documentos EDI
import { EDIProcessor } from '../protocols/index.js';
import { DocumentStatuses, Protocols } from '../documents/schemas.js';
import { logger } from '../utils/logger.js';
import { DatabaseService } from './database.js';
import { QueueService } from './queue.js';
import { NotificationService } from './notification.js';

export class EDIDocumentService {
  constructor() {
    this.ediProcessor = new EDIProcessor();
    this.database = new DatabaseService();
    this.queue = new QueueService();
    this.notification = new NotificationService();
  }

  /**
   * Crear nuevo documento EDI
   * @param {Object} documentData - Datos del documento
   * @returns {Promise<Object>} Documento creado
   */
  async createDocument(documentData) {
    try {
      logger.info('Creating new EDI document');
      
      // Validar datos básicos
      this.validateDocumentData(documentData);
      
      // Crear documento en base de datos
      const document = await this.database.createDocument({
        ...documentData,
        id: this.generateId(),
        status: DocumentStatuses.DRAFT,
        createdAt: new Date().toISOString(),
        version: '1.0'
      });

      logger.info(`EDI document created: ${document.id}`);
      return document;

    } catch (error) {
      logger.error('Error creating EDI document:', error);
      throw new Error(`Error creando documento EDI: ${error.message}`);
    }
  }

  /**
   * Procesar documento EDI
   * @param {string} documentId - ID del documento
   * @param {Object} options - Opciones de procesamiento
   * @returns {Promise<Object>} Resultado del procesamiento
   */
  async processDocument(documentId, options = {}) {
    try {
      logger.info(`Processing EDI document: ${documentId}`);
      
      // Obtener documento de base de datos
      const document = await this.database.getDocument(documentId);
      if (!document) {
        throw new Error(`Documento no encontrado: ${documentId}`);
      }

      // Actualizar estado
      await this.updateDocumentStatus(documentId, DocumentStatuses.PENDING);

      // Procesar según configuración
      const result = await this.queue.enqueue('edi-processing', {
        documentId,
        message: document.content,
        protocol: document.protocol,
        documentType: document.type,
        options
      });

      logger.info(`EDI document processing queued: ${documentId}`);
      return {
        documentId,
        status: 'queued',
        queueId: result.id,
        message: 'Documento en cola para procesamiento'
      };

    } catch (error) {
      logger.error('Error processing EDI document:', error);
      await this.updateDocumentStatus(documentId, DocumentStatuses.ERROR, error.message);
      throw error;
    }
  }

  /**
   * Procesamiento directo de mensaje EDI
   * @param {string} message - Mensaje EDI
   * @param {string} protocol - Protocolo
   * @param {string} documentType - Tipo de documento
   * @param {Object} partnerInfo - Información del partner
   * @returns {Promise<Object>} Resultado del procesamiento
   */
  async processMessage(message, protocol, documentType, partnerInfo = {}) {
    try {
      logger.info(`Processing EDI message: ${protocol} - ${documentType}`);
      
      // Validar entrada
      if (!message || !protocol) {
        throw new Error('Mensaje y protocolo son requeridos');
      }

      // Procesar mensaje
      const processedMessage = await this.ediProcessor.process(
        message, 
        protocol, 
        documentType
      );

      // Guardar resultado en base de datos
      const document = await this.createDocument({
        content: message,
        protocol,
        type: documentType,
        partnerId: partnerInfo.partnerId,
        partnerName: partnerInfo.partnerName,
        processedContent: JSON.stringify(processedMessage),
        validationResult: processedMessage.validation,
        status: processedMessage.validation.valid ? DocumentStatuses.VALIDATED : DocumentStatuses.ERROR,
        metadata: {
          processingStats: this.ediProcessor.getProcessingStats(processedMessage),
          partnerInfo,
          processedAt: new Date().toISOString()
        }
      });

      // Enviar notificaciones si hay errores
      if (!processedMessage.validation.valid) {
        await this.notification.sendErrorNotification({
          documentId: document.id,
          type: 'EDI_PROCESSING_ERROR',
          message: 'Documento EDI contiene errores de validación',
          errors: processedMessage.validation.errors,
          partnerInfo
        });
      }

      // Enviar acuse de recibo si aplica
      if (partnerInfo.acknowledgeRequired) {
        await this.sendAcknowledgment(processedMessage, partnerInfo);
      }

      logger.info(`EDI message processed successfully: ${document.id}`);
      return {
        document,
        processedMessage,
        status: processedMessage.validation.valid ? 'success' : 'error',
        validation: processedMessage.validation
      };

    } catch (error) {
      logger.error('Error processing EDI message:', error);
      throw new Error(`Error procesando mensaje EDI: ${error.message}`);
    }
  }

  /**
   * Generar documento EDI
   * @param {Object} data - Datos del documento
   * @param {string} protocol - Protocolo
   * @param {string} documentType - Tipo de documento
   * @returns {Promise<string>} Mensaje EDI generado
   */
  async generateDocument(data, protocol, documentType) {
    try {
      logger.info(`Generating EDI document: ${protocol} - ${documentType}`);
      
      // Validar datos
      this.validateDocumentData(data);
      
      // Generar mensaje
      const message = await this.ediProcessor.generate(data, protocol, documentType);
      
      // Crear documento
      const document = await this.createDocument({
        content: message,
        protocol,
        type: documentType,
        metadata: {
          sourceData: data,
          generatedAt: new Date().toISOString()
        }
      });

      logger.info(`EDI document generated successfully: ${document.id}`);
      return {
        document,
        message
      };

    } catch (error) {
      logger.error('Error generating EDI document:', error);
      throw new Error(`Error generando documento EDI: ${error.message}`);
    }
  }

  /**
   * Convertir documento entre protocolos
   * @param {string} documentId - ID del documento
   * @param {string} targetProtocol - Protocolo destino
   * @returns {Promise<Object>} Documento convertido
   */
  async convertDocument(documentId, targetProtocol) {
    try {
      logger.info(`Converting EDI document: ${documentId} to ${targetProtocol}`);
      
      // Obtener documento original
      const document = await this.database.getDocument(documentId);
      if (!document) {
        throw new Error(`Documento no encontrado: ${documentId}`);
      }

      // Verificar compatibilidad
      const compatibility = this.ediProcessor.checkCompatibility(
        document.protocol,
        targetProtocol,
        document.type
      );

      if (!compatibility.compatible) {
        throw new Error(`Conversión no soportada de ${document.protocol} a ${targetProtocol}`);
      }

      // Convertir mensaje
      const convertedMessage = await this.ediProcessor.convert(
        document.content,
        document.protocol,
        targetProtocol,
        document.type
      );

      // Crear nuevo documento convertido
      const convertedDocument = await this.createDocument({
        content: convertedMessage,
        protocol: targetProtocol,
        type: document.type,
        partnerId: document.partnerId,
        metadata: {
          originalDocumentId: documentId,
          originalProtocol: document.protocol,
          convertedAt: new Date().toISOString(),
          compatibility
        }
      });

      logger.info(`EDI document converted successfully: ${convertedDocument.id}`);
      return {
        originalDocument: document,
        convertedDocument,
        compatibility
      };

    } catch (error) {
      logger.error('Error converting EDI document:', error);
      throw error;
    }
  }

  /**
   * Enviar acuse de recibo EDI
   * @param {Object} processedMessage - Mensaje procesado
   * @param {Object} partnerInfo - Información del partner
   * @returns {Promise<void>}
   */
  async sendAcknowledgment(processedMessage, partnerInfo) {
    try {
      logger.info(`Sending EDI acknowledgment to partner: ${partnerInfo.partnerName}`);
      
      // Generar acuse de recibo
      const ackMessage = await this.generateAcknowledgment(processedMessage, partnerInfo);
      
      // Enviar según método del partner
      switch (partnerInfo.deliveryMethod) {
        case 'edi':
          // Enviar por canal EDI
          await this.sendEDIMessage(ackMessage, partnerInfo);
          break;
        case 'email':
          // Enviar por email
          await this.notification.sendEmail({
            to: partnerInfo.email,
            subject: `Acuse de recibo EDI - ${processedMessage.messageId}`,
            text: ackMessage
          });
          break;
        case 'api':
          // Enviar por API
          await this.sendAPIMessage(ackMessage, partnerInfo);
          break;
        default:
          throw new Error(`Método de entrega no soportado: ${partnerInfo.deliveryMethod}`);
      }

      // Guardar acuse de recibo
      await this.createDocument({
        content: ackMessage,
        protocol: processedMessage.protocol,
        type: 'ACK',
        partnerId: partnerInfo.partnerId,
        metadata: {
          originalMessageId: processedMessage.messageId,
          type: 'acknowledgment',
          sentAt: new Date().toISOString()
        }
      });

      logger.info('EDI acknowledgment sent successfully');

    } catch (error) {
      logger.error('Error sending EDI acknowledgment:', error);
      throw error;
    }
  }

  /**
   * Generar mensaje de acuse de recibo
   * @param {Object} processedMessage - Mensaje original
   * @param {Object} partnerInfo - Información del partner
   * @returns {Promise<string>} Mensaje de acuse
   */
  async generateAcknowledgment(processedMessage, partnerInfo) {
    // Generar acuse según protocolo
    switch (processedMessage.protocol) {
      case Protocols.EDIFACT:
        return this.generateEDIFACTAck(processedMessage);
      case Protocols.X12:
        return this.generateX12Ack(processedMessage);
      default:
        return this.generateGenericAck(processedMessage);
    }
  }

  /**
   * Generar acuse de recibo EDIFACT
   * @param {Object} message - Mensaje original
   * @returns {string} Acuse de recibo EDIFACT
   */
  generateEDIFACTAck(message) {
    const lines = [
      `UNH+${message.controlReference}+CONTRL:D:96A:UN`,
      `UCI+${message.controlReference}+${message.sender || 'PARTNER'}+${message.recipient || 'SYSTEM'}+${message.validation.valid ? 'AE' : 'AR'}`,
      `UNT+2+${message.controlReference}`
    ];
    return lines.join('\n');
  }

  /**
   * Generar acuse de recibo X12
   * @param {Object} message - Mensaje original
   * @returns {string} Acuse de recibo X12
   */
  generateX12Ack(message) {
    const controlNumber = `ACK${Date.now()}`;
    const dateTime = this.getCurrentDateTime();
    
    const lines = [
      `ISA*00*${' '.repeat(10)}*00*${' '.repeat(10)}*ZZ*${message.receiver || 'RECEIVER'}*ZZ*${message.sender || 'SENDER'}*${dateTime.date.slice(2)}*${dateTime.time}*U*00501*${controlNumber}*0*P*:`,
      `GS*FA*${message.receiver || 'RECEIVER'}*${message.sender || 'SENDER'}*${dateTime.date}*${dateTime.time}*${controlNumber}*005010*X`,
      `ST*997*${controlNumber}`,
      `AK1*${message.type}*${message.controlNumber}`,
      message.validation.valid ? 
        `AK2*${message.type}*${message.controlNumber}*1` : 
        `AK2*${message.type}*${message.controlNumber}`,
      message.validation.valid ? 
        `AK5*A` : 
        `AK5*R*${message.validation.errors.length}`,
      `SE*${4}*${controlNumber}`,
      `GE*1*${controlNumber}`,
      `IEA*1*${controlNumber}`
    ];
    return lines.join('\n');
  }

  /**
   * Generar acuse de recibo genérico
   * @param {Object} message - Mensaje original
   * @returns {string} Acuse de recibo genérico
   */
  generateGenericAck(message) {
    return JSON.stringify({
      type: 'EDI_ACK',
      originalMessageId: message.messageId,
      status: message.validation.valid ? 'ACCEPTED' : 'REJECTED',
      timestamp: new Date().toISOString(),
      errors: message.validation.errors || [],
      warnings: message.validation.warnings || []
    });
  }

  /**
   * Obtener documentos con filtros
   * @param {Object} filters - Filtros de búsqueda
   * @returns {Promise<Array>} Lista de documentos
   */
  async getDocuments(filters = {}) {
    try {
      return await this.database.getDocuments(filters);
    } catch (error) {
      logger.error('Error getting documents:', error);
      throw error;
    }
  }

  /**
   * Obtener documento por ID
   * @param {string} documentId - ID del documento
   * @returns {Promise<Object|null>} Documento encontrado
   */
  async getDocument(documentId) {
    try {
      return await this.database.getDocument(documentId);
    } catch (error) {
      logger.error('Error getting document:', error);
      throw error;
    }
  }

  /**
   * Actualizar estado de documento
   * @param {string} documentId - ID del documento
   * @param {string} status - Nuevo estado
   * @param {string} error - Error opcional
   * @returns {Promise<void>}
   */
  async updateDocumentStatus(documentId, status, error = null) {
    try {
      const updateData = {
        status,
        updatedAt: new Date().toISOString()
      };

      if (error) {
        updateData.error = error;
      }

      await this.database.updateDocument(documentId, updateData);
      
      logger.info(`Document status updated: ${documentId} -> ${status}`);
    } catch (error) {
      logger.error('Error updating document status:', error);
      throw error;
    }
  }

  /**
   * Validar datos de documento
   * @param {Object} documentData - Datos a validar
   * @returns {void}
   */
  validateDocumentData(documentData) {
    if (!documentData) {
      throw new Error('Datos del documento requeridos');
    }

    if (!documentData.type) {
      throw new Error('Tipo de documento requerido');
    }

    if (!documentData.protocol) {
      throw new Error('Protocolo requerido');
    }

    // Validar protocolo soportado
    const supportedProtocols = this.ediProcessor.getSupportedProtocols();
    if (!supportedProtocols.includes(documentData.protocol.toLowerCase())) {
      throw new Error(`Protocolo no soportado: ${documentData.protocol}`);
    }
  }

  /**
   * Generar ID único
   * @returns {string} ID único
   */
  generateId() {
    return `EDI_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
  }

  /**
   * Obtener fecha y hora actual
   * @returns {Object} Fecha y hora
   */
  getCurrentDateTime() {
    const now = new Date();
    return {
      date: now.toISOString().slice(0, 10).replace(/-/g, ''),
      time: now.toTimeString().slice(0, 8).replace(/:/g, '')
    };
  }

  /**
   * Enviar mensaje EDI (placeholder para implementación)
   * @param {string} message - Mensaje
   * @param {Object} partnerInfo - Información del partner
   * @returns {Promise<void>}
   */
  async sendEDIMessage(message, partnerInfo) {
    // Implementar según configuración del partner
    logger.info(`Sending EDI message to partner: ${partnerInfo.partnerName}`);
  }

  /**
   * Enviar mensaje por API (placeholder)
   * @param {string} message - Mensaje
   * @param {Object} partnerInfo - Información del partner
   * @returns {Promise<void>}
   */
  async sendAPIMessage(message, partnerInfo) {
    // Implementar envío por API
    logger.info(`Sending API message to partner: ${partnerInfo.partnerName}`);
  }
}

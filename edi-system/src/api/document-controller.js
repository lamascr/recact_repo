// Controlador de API para documentos EDI
import { EDIDocumentService } from '../services/edi-document.js';
import { EDIProcessor } from '../protocols/index.js';
import { logger } from '../utils/logger.js';
import { DocumentTypes, Protocols } from '../documents/schemas.js';

export class EDIDocumentController {
  constructor() {
    this.documentService = new EDIDocumentService();
    this.ediProcessor = new EDIProcessor();
  }

  /**
   * Crear nuevo documento EDI
   * POST /api/edi/documents
   */
  async createDocument(req, res) {
    try {
      const { body } = req;
      
      // Validar datos de entrada
      this.validateCreateData(body);

      const document = await this.documentService.createDocument({
        type: body.type,
        protocol: body.protocol,
        content: body.content,
        partnerId: body.partnerId,
        partnerName: body.partnerName,
        metadata: body.metadata || {}
      });

      logger.info(`Document created via API: ${document.id}`);
      
      res.status(201).json({
        success: true,
        data: document,
        message: 'Documento EDI creado exitosamente'
      });

    } catch (error) {
      logger.error('Error creating document via API:', error);
      res.status(400).json({
        success: false,
        error: error.message,
        code: 'CREATE_DOCUMENT_ERROR'
      });
    }
  }

  /**
   * Obtener documento por ID
   * GET /api/edi/documents/:id
   */
  async getDocument(req, res) {
    try {
      const { id } = req.params;
      
      if (!id) {
        return res.status(400).json({
          success: false,
          error: 'ID del documento requerido',
          code: 'MISSING_DOCUMENT_ID'
        });
      }

      const document = await this.documentService.getDocument(id);
      
      if (!document) {
        return res.status(404).json({
          success: false,
          error: 'Documento no encontrado',
          code: 'DOCUMENT_NOT_FOUND'
        });
      }

      res.json({
        success: true,
        data: document
      });

    } catch (error) {
      logger.error('Error getting document via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_DOCUMENT_ERROR'
      });
    }
  }

  /**
   * Obtener lista de documentos con filtros
   * GET /api/edi/documents
   */
  async getDocuments(req, res) {
    try {
      const {
        type,
        protocol,
        status,
        partnerId,
        dateFrom,
        dateTo,
        search,
        limit = 10,
        offset = 0,
        sortBy = 'created_at',
        ascending = false
      } = req.query;

      const filters = {};
      if (type) filters.type = type;
      if (protocol) filters.protocol = protocol;
      if (status) filters.status = status;
      if (partnerId) filters.partnerId = partnerId;
      if (dateFrom) filters.dateFrom = dateFrom;
      if (dateTo) filters.dateTo = dateTo;
      if (search) filters.search = search;

      const options = {
        limit: parseInt(limit),
        offset: parseInt(offset),
        sortBy,
        ascending: ascending === 'true'
      };

      const result = await this.documentService.getDocuments(filters, options);

      res.json({
        success: true,
        data: result.documents,
        pagination: {
          total: result.total,
          limit: result.limit,
          offset: result.offset,
          hasMore: result.offset + result.limit < result.total
        }
      });

    } catch (error) {
      logger.error('Error getting documents via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_DOCUMENTS_ERROR'
      });
    }
  }

  /**
   * Actualizar documento
   * PUT /api/edi/documents/:id
   */
  async updateDocument(req, res) {
    try {
      const { id } = req.params;
      const { body } = req;

      if (!id) {
        return res.status(400).json({
          success: false,
          error: 'ID del documento requerido',
          code: 'MISSING_DOCUMENT_ID'
        });
      }

      // Verificar que el documento existe
      const existingDocument = await this.documentService.getDocument(id);
      if (!existingDocument) {
        return res.status(404).json({
          success: false,
          error: 'Documento no encontrado',
          code: 'DOCUMENT_NOT_FOUND'
        });
      }

      // Solo permitir actualizar ciertos campos
      const allowedFields = ['status', 'metadata', 'processed_content'];
      const updateData = {};
      
      for (const field of allowedFields) {
        if (body[field] !== undefined) {
          updateData[field] = body[field];
        }
      }

      updateData.updatedAt = new Date().toISOString();

      const updatedDocument = await this.documentService.database.updateDocument(id, updateData);

      logger.info(`Document updated via API: ${id}`);
      
      res.json({
        success: true,
        data: updatedDocument,
        message: 'Documento actualizado exitosamente'
      });

    } catch (error) {
      logger.error('Error updating document via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'UPDATE_DOCUMENT_ERROR'
      });
    }
  }

  /**
   * Eliminar documento
   * DELETE /api/edi/documents/:id
   */
  async deleteDocument(req, res) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          success: false,
          error: 'ID del documento requerido',
          code: 'MISSING_DOCUMENT_ID'
        });
      }

      // Verificar que el documento existe
      const existingDocument = await this.documentService.getDocument(id);
      if (!existingDocument) {
        return res.status(404).json({
          success: false,
          error: 'Documento no encontrado',
          code: 'DOCUMENT_NOT_FOUND'
        });
      }

      await this.documentService.database.deleteDocument(id);

      logger.info(`Document deleted via API: ${id}`);
      
      res.json({
        success: true,
        message: 'Documento eliminado exitosamente'
      });

    } catch (error) {
      logger.error('Error deleting document via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'DELETE_DOCUMENT_ERROR'
      });
    }
  }

  /**
   * Procesar documento EDI
   * POST /api/edi/documents/:id/process
   */
  async processDocument(req, res) {
    try {
      const { id } = req.params;
      const { options = {} } = req.body;

      if (!id) {
        return res.status(400).json({
          success: false,
          error: 'ID del documento requerido',
          code: 'MISSING_DOCUMENT_ID'
        });
      }

      const result = await this.documentService.processDocument(id, options);

      res.json({
        success: true,
        data: result,
        message: 'Documento enviado para procesamiento'
      });

    } catch (error) {
      logger.error('Error processing document via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'PROCESS_DOCUMENT_ERROR'
      });
    }
  }

  /**
   * Procesar mensaje EDI directamente
   * POST /api/edi/process
   */
  async processMessage(req, res) {
    try {
      const { body } = req;
      
      // Validar datos requeridos
      this.validateProcessData(body);

      const {
        message,
        protocol,
        documentType,
        partnerInfo = {}
      } = body;

      const result = await this.documentService.processMessage(
        message,
        protocol,
        documentType,
        partnerInfo
      );

      res.json({
        success: true,
        data: result,
        message: 'Mensaje EDI procesado exitosamente'
      });

    } catch (error) {
      logger.error('Error processing message via API:', error);
      res.status(400).json({
        success: false,
        error: error.message,
        code: 'PROCESS_MESSAGE_ERROR'
      });
    }
  }

  /**
   * Generar documento EDI
   * POST /api/edi/generate
   */
  async generateDocument(req, res) {
    try {
      const { body } = req;
      
      // Validar datos requeridos
      this.validateGenerateData(body);

      const {
        data,
        protocol,
        documentType
      } = body;

      const result = await this.documentService.generateDocument(
        data,
        protocol,
        documentType
      );

      res.status(201).json({
        success: true,
        data: result,
        message: 'Documento EDI generado exitosamente'
      });

    } catch (error) {
      logger.error('Error generating document via API:', error);
      res.status(400).json({
        success: false,
        error: error.message,
        code: 'GENERATE_DOCUMENT_ERROR'
      });
    }
  }

  /**
   * Convertir documento entre protocolos
   * POST /api/edi/documents/:id/convert
   */
  async convertDocument(req, res) {
    try {
      const { id } = req.params;
      const { targetProtocol } = req.body;

      if (!id) {
        return res.status(400).json({
          success: false,
          error: 'ID del documento requerido',
          code: 'MISSING_DOCUMENT_ID'
        });
      }

      if (!targetProtocol) {
        return res.status(400).json({
          success: false,
          error: 'Protocolo destino requerido',
          code: 'MISSING_TARGET_PROTOCOL'
        });
      }

      const result = await this.documentService.convertDocument(id, targetProtocol);

      res.json({
        success: true,
        data: result,
        message: 'Documento convertido exitosamente'
      });

    } catch (error) {
      logger.error('Error converting document via API:', error);
      res.status(400).json({
        success: false,
        error: error.message,
        code: 'CONVERT_DOCUMENT_ERROR'
      });
    }
  }

  /**
   * Validar mensaje EDI
   * POST /api/edi/validate
   */
  async validateMessage(req, res) {
    try {
      const { body } = req;
      
      this.validateValidationData(body);

      const {
        message,
        protocol,
        documentType
      } = body;

      const validation = await this.ediProcessor.validate(message, protocol, documentType);

      res.json({
        success: true,
        data: {
          valid: validation.valid,
          errors: validation.errors,
          warnings: validation.warnings,
          validatedAt: validation.validatedAt,
          protocol,
          documentType
        }
      });

    } catch (error) {
      logger.error('Error validating message via API:', error);
      res.status(400).json({
        success: false,
        error: error.message,
        code: 'VALIDATION_ERROR'
      });
    }
  }

  /**
   * Obtener formatos soportados
   * GET /api/edi/formats
   */
  async getSupportedFormats(req, res) {
    try {
      const protocols = this.ediProcessor.getSupportedProtocols();
      const formats = {};

      for (const protocol of protocols) {
        formats[protocol] = {
          documentTypes: this.ediProcessor.getSupportedDocumentTypes(protocol),
          capabilities: this.getProtocolCapabilities(protocol)
        };
      }

      res.json({
        success: true,
        data: {
          protocols,
          formats,
          capabilities: this.ediProcessor.getCapabilities()
        }
      });

    } catch (error) {
      logger.error('Error getting supported formats via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_FORMATS_ERROR'
      });
    }
  }

  /**
   * Convertir entre formatos
   * POST /api/edi/convert
   */
  async convertFormats(req, res) {
    try {
      const { body } = req;
      
      this.validateConversionData(body);

      const {
        message,
        fromProtocol,
        toProtocol,
        documentType
      } = body;

      const convertedMessage = await this.ediProcessor.convert(
        message,
        fromProtocol,
        toProtocol,
        documentType
      );

      res.json({
        success: true,
        data: {
          originalMessage: message,
          convertedMessage,
          fromProtocol,
          toProtocol,
          documentType,
          convertedAt: new Date().toISOString()
        }
      });

    } catch (error) {
      logger.error('Error converting formats via API:', error);
      res.status(400).json({
        success: false,
        error: error.message,
        code: 'CONVERSION_ERROR'
      });
    }
  }

  /**
   * Obtener estadísticas de documentos
   * GET /api/edi/documents/stats
   */
  async getDocumentStats(req, res) {
    try {
      const { dateFrom, dateTo } = req.query;
      
      const dateRange = {};
      if (dateFrom) dateRange.from = dateFrom;
      if (dateTo) dateRange.to = dateTo;

      const stats = await this.documentService.database.getDocumentStats(dateRange);

      res.json({
        success: true,
        data: stats
      });

    } catch (error) {
      logger.error('Error getting document stats via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_STATS_ERROR'
      });
    }
  }

  // === MÉTODOS DE VALIDACIÓN ===

  /**
   * Validar datos para crear documento
   */
  validateCreateData(data) {
    if (!data.type) {
      throw new Error('Tipo de documento requerido');
    }

    if (!data.protocol) {
      throw new Error('Protocolo requerido');
    }

    if (!data.content) {
      throw new Error('Contenido del documento requerido');
    }

    // Validar tipos soportados
    if (!Object.values(Protocols).includes(data.protocol.toLowerCase())) {
      throw new Error(`Protocolo no soportado: ${data.protocol}`);
    }
  }

  /**
   * Validar datos para procesar mensaje
   */
  validateProcessData(data) {
    if (!data.message) {
      throw new Error('Mensaje requerido');
    }

    if (!data.protocol) {
      throw new Error('Protocolo requerido');
    }

    if (!data.documentType) {
      throw new Error('Tipo de documento requerido');
    }
  }

  /**
   * Validar datos para generar documento
   */
  validateGenerateData(data) {
    if (!data.data) {
      throw new Error('Datos del documento requeridos');
    }

    if (!data.protocol) {
      throw new Error('Protocolo requerido');
    }

    if (!data.documentType) {
      throw new Error('Tipo de documento requerido');
    }
  }

  /**
   * Validar datos para validación
   */
  validateValidationData(data) {
    if (!data.message) {
      throw new Error('Mensaje requerido');
    }

    if (!data.protocol) {
      throw new Error('Protocolo requerido');
    }
  }

  /**
   * Validar datos para conversión
   */
  validateConversionData(data) {
    if (!data.message) {
      throw new Error('Mensaje requerido');
    }

    if (!data.fromProtocol) {
      throw new Error('Protocolo origen requerido');
    }

    if (!data.toProtocol) {
      throw new Error('Protocolo destino requerido');
    }
  }

  /**
   * Obtener capacidades del protocolo
   */
  getProtocolCapabilities(protocol) {
    const capabilities = {
      validation: true,
      conversion: true,
      batchProcessing: true,
      acknowledgments: true
    };

    switch (protocol.toLowerCase()) {
      case Protocols.EDIFACT:
        capabilities.version = 'D:96A';
        capabilities.segments = ['UNH', 'BGM', 'DTM', 'NAD', 'LIN', 'QTY', 'UNT'];
        break;
      case Protocols.X12:
        capabilities.version = '005010';
        capabilities.segments = ['ISA', 'GS', 'ST', 'SE', 'GE', 'IEA'];
        break;
      case Protocols.XML:
      case Protocols.JSON:
        capabilities.schemaValidation = true;
        capabilities.transformation = true;
        break;
    }

    return capabilities;
  }
}

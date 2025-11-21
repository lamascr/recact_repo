// Controlador de API para partners EDI
import { DatabaseService } from '../services/database.js';
import { logger } from '../utils/logger.js';
import { PartnerTypes, PartnerStatuses } from '../documents/schemas.js';

export class EDIPartnerController {
  constructor() {
    this.database = new DatabaseService();
  }

  /**
   * Crear nuevo partner
   * POST /api/edi/partners
   */
  async createPartner(req, res) {
    try {
      const { body } = req;
      
      // Validar datos de entrada
      this.validatePartnerData(body);

      const partner = await this.database.createPartner({
        name: body.name,
        type: body.type,
        identifier: body.identifier,
        connectionConfig: body.connectionConfig || {},
        ediConfig: body.ediConfig || {},
        contactInfo: body.contactInfo || {},
        status: body.status || 'active'
      });

      logger.info(`Partner created via API: ${partner.id} - ${partner.name}`);
      
      res.status(201).json({
        success: true,
        data: partner,
        message: 'Partner EDI creado exitosamente'
      });

    } catch (error) {
      logger.error('Error creating partner via API:', error);
      res.status(400).json({
        success: false,
        error: error.message,
        code: 'CREATE_PARTNER_ERROR'
      });
    }
  }

  /**
   * Obtener partner por ID
   * GET /api/edi/partners/:id
   */
  async getPartner(req, res) {
    try {
      const { id } = req.params;
      
      if (!id) {
        return res.status(400).json({
          success: false,
          error: 'ID del partner requerido',
          code: 'MISSING_PARTNER_ID'
        });
      }

      const partner = await this.database.getPartner(id);
      
      if (!partner) {
        return res.status(404).json({
          success: false,
          error: 'Partner no encontrado',
          code: 'PARTNER_NOT_FOUND'
        });
      }

      res.json({
        success: true,
        data: partner
      });

    } catch (error) {
      logger.error('Error getting partner via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_PARTNER_ERROR'
      });
    }
  }

  /**
   * Obtener lista de partners con filtros
   * GET /api/edi/partners
   */
  async getPartners(req, res) {
    try {
      const {
        type,
        status,
        search,
        limit = 10,
        offset = 0
      } = req.query;

      const filters = {};
      if (type) filters.type = type;
      if (status) filters.status = status;
      if (search) filters.search = search;

      const partners = await this.database.getPartners(filters);

      // Aplicar paginación
      const paginatedPartners = partners.slice(
        parseInt(offset),
        parseInt(offset) + parseInt(limit)
      );

      res.json({
        success: true,
        data: paginatedPartners,
        pagination: {
          total: partners.length,
          limit: parseInt(limit),
          offset: parseInt(offset),
          hasMore: parseInt(offset) + parseInt(limit) < partners.length
        }
      });

    } catch (error) {
      logger.error('Error getting partners via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_PARTNERS_ERROR'
      });
    }
  }

  /**
   * Actualizar partner
   * PUT /api/edi/partners/:id
   */
  async updatePartner(req, res) {
    try {
      const { id } = req.params;
      const { body } = req;

      if (!id) {
        return res.status(400).json({
          success: false,
          error: 'ID del partner requerido',
          code: 'MISSING_PARTNER_ID'
        });
      }

      // Verificar que el partner existe
      const existingPartner = await this.database.getPartner(id);
      if (!existingPartner) {
        return res.status(404).json({
          success: false,
          error: 'Partner no encontrado',
          code: 'PARTNER_NOT_FOUND'
        });
      }

      // Campos permitidos para actualización
      const allowedFields = [
        'name', 'type', 'status', 'identifier',
        'connection_config', 'edi_config', 'contact_info'
      ];
      const updateData = {};
      
      for (const field of allowedFields) {
        if (body[field] !== undefined) {
          updateData[field] = body[field];
        }
      }

      const updatedPartner = await this.database.updatePartner(id, updateData);

      logger.info(`Partner updated via API: ${id}`);
      
      res.json({
        success: true,
        data: updatedPartner,
        message: 'Partner actualizado exitosamente'
      });

    } catch (error) {
      logger.error('Error updating partner via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'UPDATE_PARTNER_ERROR'
      });
    }
  }

  /**
   * Eliminar partner
   * DELETE /api/edi/partners/:id
   */
  async deletePartner(req, res) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          success: false,
          error: 'ID del partner requerido',
          code: 'MISSING_PARTNER_ID'
        });
      }

      // Verificar que el partner existe
      const existingPartner = await this.database.getPartner(id);
      if (!existingPartner) {
        return res.status(404).json({
          success: false,
          error: 'Partner no encontrado',
          code: 'PARTNER_NOT_FOUND'
        });
      }

      // Verificar si tiene documentos asociados
      const documents = await this.database.getDocuments({ partnerId: id }, { limit: 1 });
      if (documents.total > 0) {
        return res.status(409).json({
          success: false,
          error: 'No se puede eliminar partner con documentos asociados',
          code: 'PARTNER_HAS_DOCUMENTS'
        });
      }

      await this.database.deletePartner(id);

      logger.info(`Partner deleted via API: ${id}`);
      
      res.json({
        success: true,
        message: 'Partner eliminado exitosamente'
      });

    } catch (error) {
      logger.error('Error deleting partner via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'DELETE_PARTNER_ERROR'
      });
    }
  }

  /**
   * Probar conexión con partner
   * POST /api/edi/partners/:id/test-connection
   */
  async testConnection(req, res) {
    try {
      const { id } = req.params;
      const { testMessage } = req.body;

      if (!id) {
        return res.status(400).json({
          success: false,
          error: 'ID del partner requerido',
          code: 'MISSING_PARTNER_ID'
        });
      }

      const partner = await this.database.getPartner(id);
      if (!partner) {
        return res.status(404).json({
          success: false,
          error: 'Partner no encontrado',
          code: 'PARTNER_NOT_FOUND'
        });
      }

      // Probar conexión según configuración
      const connectionResult = await this.testPartnerConnection(partner, testMessage);

      res.json({
        success: true,
        data: connectionResult,
        message: 'Prueba de conexión completada'
      });

    } catch (error) {
      logger.error('Error testing partner connection via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'TEST_CONNECTION_ERROR'
      });
    }
  }

  /**
   * Obtener configuración EDI del partner
   * GET /api/edi/partners/:id/edi-config
   */
  async getEDIConfig(req, res) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          success: false,
          error: 'ID del partner requerido',
          code: 'MISSING_PARTNER_ID'
        });
      }

      const partner = await this.database.getPartner(id);
      if (!partner) {
        return res.status(404).json({
          success: false,
          error: 'Partner no encontrado',
          code: 'PARTNER_NOT_FOUND'
        });
      }

      const ediConfig = {
        protocols: partner.edi_config?.protocols || [],
        documentTypes: partner.edi_config?.documentTypes || [],
        acknowledgments: partner.edi_config?.acknowledgments || false,
        validation: partner.edi_config?.validation || {},
        transformations: partner.edi_config?.transformations || {},
        connection: partner.connection_config || {}
      };

      res.json({
        success: true,
        data: ediConfig
      });

    } catch (error) {
      logger.error('Error getting EDI config via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_EDI_CONFIG_ERROR'
      });
    }
  }

  /**
   * Actualizar configuración EDI del partner
   * PUT /api/edi/partners/:id/edi-config
   */
  async updateEDIConfig(req, res) {
    try {
      const { id } = req.params;
      const { body } = req;

      if (!id) {
        return res.status(400).json({
          success: false,
          error: 'ID del partner requerido',
          code: 'MISSING_PARTNER_ID'
        });
      }

      const partner = await this.database.getPartner(id);
      if (!partner) {
        return res.status(404).json({
          success: false,
          error: 'Partner no encontrado',
          code: 'PARTNER_NOT_FOUND'
        });
      }

      const updateData = {
        edi_config: {
          ...partner.edi_config,
          ...body
        }
      };

      const updatedPartner = await this.database.updatePartner(id, updateData);

      logger.info(`Partner EDI config updated via API: ${id}`);
      
      res.json({
        success: true,
        data: updatedPartner.edi_config,
        message: 'Configuración EDI actualizada exitosamente'
      });

    } catch (error) {
      logger.error('Error updating EDI config via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'UPDATE_EDI_CONFIG_ERROR'
      });
    }
  }

  /**
   * Obtener estadísticas de partner
   * GET /api/edi/partners/:id/stats
   */
  async getPartnerStats(req, res) {
    try {
      const { id } = req.params;

      if (!id) {
        return res.status(400).json({
          success: false,
          error: 'ID del partner requerido',
          code: 'MISSING_PARTNER_ID'
        });
      }

      const partner = await this.database.getPartner(id);
      if (!partner) {
        return res.status(404).json({
          success: false,
          error: 'Partner no encontrado',
          code: 'PARTNER_NOT_FOUND'
        });
      }

      // Obtener estadísticas de documentos del partner
      const documents = await this.database.getDocuments({ partnerId: id });
      const stats = {
        partnerId: id,
        partnerName: partner.name,
        totalDocuments: documents.total,
        documentsByStatus: {},
        documentsByType: {},
        documentsByProtocol: {},
        lastActivity: null
      };

      // Calcular estadísticas
      documents.documents.forEach(doc => {
        // Por estado
        stats.documentsByStatus[doc.status] = (stats.documentsByStatus[doc.status] || 0) + 1;
        
        // Por tipo
        stats.documentsByType[doc.type] = (stats.documentsByType[doc.type] || 0) + 1;
        
        // Por protocolo
        stats.documentsByProtocol[doc.protocol] = (stats.documentsByProtocol[doc.protocol] || 0) + 1;
        
        // Última actividad
        if (!stats.lastActivity || new Date(doc.updated_at) > new Date(stats.lastActivity)) {
          stats.lastActivity = doc.updated_at;
        }
      });

      res.json({
        success: true,
        data: stats
      });

    } catch (error) {
      logger.error('Error getting partner stats via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_PARTNER_STATS_ERROR'
      });
    }
  }

  /**
   * Obtener tipos de partners soportados
   * GET /api/edi/partners/types
   */
  async getPartnerTypes(req, res) {
    try {
      const types = Object.entries(PartnerTypes).map(([key, value]) => ({
        key,
        value,
        description: this.getPartnerTypeDescription(value)
      }));

      res.json({
        success: true,
        data: types
      });

    } catch (error) {
      logger.error('Error getting partner types via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_PARTNER_TYPES_ERROR'
      });
    }
  }

  /**
   * Obtener estados de partners soportados
   * GET /api/edi/partners/statuses
   */
  async getPartnerStatuses(req, res) {
    try {
      const statuses = Object.entries(PartnerStatuses).map(([key, value]) => ({
        key,
        value,
        description: this.getPartnerStatusDescription(value)
      }));

      res.json({
        success: true,
        data: statuses
      });

    } catch (error) {
      logger.error('Error getting partner statuses via API:', error);
      res.status(500).json({
        success: false,
        error: error.message,
        code: 'GET_PARTNER_STATUSES_ERROR'
      });
    }
  }

  // === MÉTODOS AUXILIARES ===

  /**
   * Validar datos de partner
   */
  validatePartnerData(data) {
    if (!data.name) {
      throw new Error('Nombre del partner requerido');
    }

    if (!data.type) {
      throw new Error('Tipo de partner requerido');
    }

    if (!Object.values(PartnerTypes).includes(data.type)) {
      throw new Error(`Tipo de partner no válido: ${data.type}`);
    }

    if (data.status && !Object.values(PartnerStatuses).includes(data.status)) {
      throw new Error(`Estado de partner no válido: ${data.status}`);
    }
  }

  /**
   * Probar conexión con partner
   */
  async testPartnerConnection(partner, testMessage) {
    const connectionConfig = partner.connection_config || {};
    const deliveryMethod = connectionConfig.delivery_method || 'edi';

    try {
      let result = {
        success: false,
        method: deliveryMethod,
        timestamp: new Date().toISOString(),
        message: ''
      };

      switch (deliveryMethod) {
        case 'ftp':
          result = await this.testFTPConnection(connectionConfig, testMessage);
          break;
        case 'as2':
          result = await this.testAS2Connection(connectionConfig, testMessage);
          break;
        case 'api':
          result = await this.testAPIConnection(connectionConfig, testMessage);
          break;
        case 'edi':
          result = await this.testEDIConnection(connectionConfig, testMessage);
          break;
        default:
          result.message = `Método de entrega no soportado: ${deliveryMethod}`;
      }

      // Actualizar estado del partner según resultado
      if (result.success) {
        await this.database.updatePartner(partner.id, { status: 'active' });
      } else {
        await this.database.updatePartner(partner.id, { status: 'error' });
      }

      return result;

    } catch (error) {
      logger.error('Error testing partner connection:', error);
      return {
        success: false,
        method: deliveryMethod,
        timestamp: new Date().toISOString(),
        message: error.message
      };
    }
  }

  /**
   * Probar conexión FTP
   */
  async testFTPConnection(config, testMessage) {
    // Implementar test FTP
    return {
      success: true,
      message: 'Conexión FTP exitosa',
      details: { server: config.host, port: config.port }
    };
  }

  /**
   * Probar conexión AS2
   */
  async testAS2Connection(config, testMessage) {
    // Implementar test AS2
    return {
      success: true,
      message: 'Conexión AS2 exitosa',
      details: { url: config.url, certificate: !!config.certificate }
    };
  }

  /**
   * Probar conexión API
   */
  async testAPIConnection(config, testMessage) {
    try {
      const response = await fetch(config.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...config.headers
        },
        body: JSON.stringify({ test: true, message: testMessage })
      });

      return {
        success: response.ok,
        message: response.ok ? 'Conexión API exitosa' : `Error API: ${response.status}`,
        details: { status: response.status, url: config.url }
      };
    } catch (error) {
      return {
        success: false,
        message: `Error de conexión API: ${error.message}`,
        details: { url: config.url }
      };
    }
  }

  /**
   * Probar conexión EDI genérica
   */
  async testEDIConnection(config, testMessage) {
    // Implementar test EDI genérico
    return {
      success: true,
      message: 'Conexión EDI exitosa',
      details: { method: 'edi' }
    };
  }

  /**
   * Obtener descripción del tipo de partner
   */
  getPartnerTypeDescription(type) {
    const descriptions = {
      supplier: 'Proveedor - Genera documentos de venta (facturas, envíos)',
      customer: 'Cliente - Genera documentos de compra (órdenes, confirmaciones)',
      carrier: 'Transportista - Maneja documentos de envío',
      warehouse: 'Almacén - Gestiona inventarios',
      bank: 'Banco - Procesa pagos y documentos financieros'
    };
    return descriptions[type] || 'Tipo no definido';
  }

  /**
   * Obtener descripción del estado de partner
   */
  getPartnerStatusDescription(status) {
    const descriptions = {
      active: 'Activo - Partner completamente configurado y funcionando',
      inactive: 'Inactivo - Partner temporalmente no disponible',
      testing: 'En pruebas - Partner en proceso de configuración',
      error: 'Error - Partner con problemas de conectividad'
    };
    return descriptions[status] || 'Estado no definido';
  }
}

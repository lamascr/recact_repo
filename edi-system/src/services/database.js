// Servicio de base de datos para el sistema EDI
import { createClient } from '@supabase/supabase-js';
import { config } from '../config/index.js';
import { logger } from '../utils/logger.js';
import { DocumentStatuses } from '../documents/schemas.js';

export class DatabaseService {
  constructor() {
    this.supabase = createClient(
      config.supabase.url,
      config.supabase.serviceKey
    );
    
    this.tables = {
      documents: 'edi_documents',
      partners: 'edi_partners',
      configurations: 'edi_configurations',
      logs: 'edi_logs',
      processing_queue: 'edi_processing_queue'
    };
  }

  // === DOCUMENTOS EDI ===

  /**
   * Crear nuevo documento EDI
   * @param {Object} documentData - Datos del documento
   * @returns {Promise<Object>} Documento creado
   */
  async createDocument(documentData) {
    try {
      logger.info('Creating document in database');
      
      const { data, error } = await this.supabase
        .from(this.tables.documents)
        .insert([{
          id: documentData.id,
          type: documentData.type,
          protocol: documentData.protocol,
          status: documentData.status || DocumentStatuses.DRAFT,
          content: documentData.content,
          processed_content: documentData.processedContent || null,
          partner_id: documentData.partnerId || null,
          partner_name: documentData.partnerName || null,
          validation_result: documentData.validationResult || null,
          metadata: documentData.metadata || {},
          created_at: documentData.createdAt || new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        throw new Error(`Error creando documento: ${error.message}`);
      }

      logger.info(`Document created successfully: ${data.id}`);
      return data;

    } catch (error) {
      logger.error('Error in createDocument:', error);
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
      const { data, error } = await this.supabase
        .from(this.tables.documents)
        .select('*')
        .eq('id', documentId)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw new Error(`Error obteniendo documento: ${error.message}`);
      }

      return data || null;

    } catch (error) {
      logger.error('Error in getDocument:', error);
      throw error;
    }
  }

  /**
   * Obtener documentos con filtros
   * @param {Object} filters - Filtros de búsqueda
   * @param {Object} options - Opciones de paginación
   * @returns {Promise<Object>} Lista de documentos
   */
  async getDocuments(filters = {}, options = {}) {
    try {
      let query = this.supabase
        .from(this.tables.documents)
        .select('*', { count: 'exact' });

      // Aplicar filtros
      if (filters.type) {
        query = query.eq('type', filters.type);
      }
      if (filters.protocol) {
        query = query.eq('protocol', filters.protocol);
      }
      if (filters.status) {
        query = query.eq('status', filters.status);
      }
      if (filters.partnerId) {
        query = query.eq('partner_id', filters.partnerId);
      }
      if (filters.dateFrom) {
        query = query.gte('created_at', filters.dateFrom);
      }
      if (filters.dateTo) {
        query = query.lte('created_at', filters.dateTo);
      }
      if (filters.search) {
        query = query.or(`content.ilike.%${filters.search}%,metadata->>documentNumber.ilike.%${filters.search}%`);
      }

      // Aplicar ordenamiento
      if (options.sortBy) {
        query = query.order(options.sortBy, { ascending: options.ascending || false });
      } else {
        query = query.order('created_at', { ascending: false });
      }

      // Aplicar paginación
      if (options.limit) {
        query = query.limit(options.limit);
      }
      if (options.offset) {
        query = query.range(options.offset, options.offset + (options.limit || 10) - 1);
      }

      const { data, error, count } = await query;

      if (error) {
        throw new Error(`Error obteniendo documentos: ${error.message}`);
      }

      return {
        documents: data || [],
        total: count || 0,
        limit: options.limit || 10,
        offset: options.offset || 0
      };

    } catch (error) {
      logger.error('Error in getDocuments:', error);
      throw error;
    }
  }

  /**
   * Actualizar documento
   * @param {string} documentId - ID del documento
   * @param {Object} updateData - Datos a actualizar
   * @returns {Promise<Object>} Documento actualizado
   */
  async updateDocument(documentId, updateData) {
    try {
      const { data, error } = await this.supabase
        .from(this.tables.documents)
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('id', documentId)
        .select()
        .single();

      if (error) {
        throw new Error(`Error actualizando documento: ${error.message}`);
      }

      logger.info(`Document updated successfully: ${documentId}`);
      return data;

    } catch (error) {
      logger.error('Error in updateDocument:', error);
      throw error;
    }
  }

  /**
   * Eliminar documento
   * @param {string} documentId - ID del documento
   * @returns {Promise<boolean>} Resultado de la eliminación
   */
  async deleteDocument(documentId) {
    try {
      const { error } = await this.supabase
        .from(this.tables.documents)
        .delete()
        .eq('id', documentId);

      if (error) {
        throw new Error(`Error eliminando documento: ${error.message}`);
      }

      logger.info(`Document deleted successfully: ${documentId}`);
      return true;

    } catch (error) {
      logger.error('Error in deleteDocument:', error);
      throw error;
    }
  }

  // === PARTNERS EDI ===

  /**
   * Crear partner EDI
   * @param {Object} partnerData - Datos del partner
   * @returns {Promise<Object>} Partner creado
   */
  async createPartner(partnerData) {
    try {
      logger.info('Creating partner in database');
      
      const { data, error } = await this.supabase
        .from(this.tables.partners)
        .insert([{
          name: partnerData.name,
          type: partnerData.type,
          status: partnerData.status || 'active',
          identifier: partnerData.identifier,
          connection_config: partnerData.connectionConfig || {},
          edi_config: partnerData.ediConfig || {},
          contact_info: partnerData.contactInfo || {},
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        throw new Error(`Error creando partner: ${error.message}`);
      }

      logger.info(`Partner created successfully: ${data.id}`);
      return data;

    } catch (error) {
      logger.error('Error in createPartner:', error);
      throw error;
    }
  }

  /**
   * Obtener partners
   * @param {Object} filters - Filtros de búsqueda
   * @returns {Promise<Array>} Lista de partners
   */
  async getPartners(filters = {}) {
    try {
      let query = this.supabase
        .from(this.tables.partners)
        .select('*');

      if (filters.type) {
        query = query.eq('type', filters.type);
      }
      if (filters.status) {
        query = query.eq('status', filters.status);
      }
      if (filters.search) {
        query = query.or(`name.ilike.%${filters.search}%,identifier.ilike.%${filters.search}%`);
      }

      const { data, error } = await query.order('created_at', { ascending: false });

      if (error) {
        throw new Error(`Error obteniendo partners: ${error.message}`);
      }

      return data || [];

    } catch (error) {
      logger.error('Error in getPartners:', error);
      throw error;
    }
  }

  /**
   * Obtener partner por ID
   * @param {string} partnerId - ID del partner
   * @returns {Promise<Object|null>} Partner encontrado
   */
  async getPartner(partnerId) {
    try {
      const { data, error } = await this.supabase
        .from(this.tables.partners)
        .select('*')
        .eq('id', partnerId)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw new Error(`Error obteniendo partner: ${error.message}`);
      }

      return data || null;

    } catch (error) {
      logger.error('Error in getPartner:', error);
      throw error;
    }
  }

  /**
   * Actualizar partner
   * @param {string} partnerId - ID del partner
   * @param {Object} updateData - Datos a actualizar
   * @returns {Promise<Object>} Partner actualizado
   */
  async updatePartner(partnerId, updateData) {
    try {
      const { data, error } = await this.supabase
        .from(this.tables.partners)
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('id', partnerId)
        .select()
        .single();

      if (error) {
        throw new Error(`Error actualizando partner: ${error.message}`);
      }

      logger.info(`Partner updated successfully: ${partnerId}`);
      return data;

    } catch (error) {
      logger.error('Error in updatePartner:', error);
      throw error;
    }
  }

  /**
   * Eliminar partner
   * @param {string} partnerId - ID del partner
   * @returns {Promise<boolean>} Resultado de la eliminación
   */
  async deletePartner(partnerId) {
    try {
      const { error } = await this.supabase
        .from(this.tables.partners)
        .delete()
        .eq('id', partnerId);

      if (error) {
        throw new Error(`Error eliminando partner: ${error.message}`);
      }

      logger.info(`Partner deleted successfully: ${partnerId}`);
      return true;

    } catch (error) {
      logger.error('Error in deletePartner:', error);
      throw error;
    }
  }

  // === CONFIGURACIONES EDI ===

  /**
   * Guardar configuración EDI
   * @param {Object} configData - Datos de configuración
   * @returns {Promise<Object>} Configuración guardada
   */
  async saveConfiguration(configData) {
    try {
      const { data, error } = await this.supabase
        .from(this.tables.configurations)
        .upsert({
          key: configData.key,
          value: configData.value,
          description: configData.description,
          type: configData.type || 'general',
          updated_at: new Date().toISOString()
        })
        .select()
        .single();

      if (error) {
        throw new Error(`Error guardando configuración: ${error.message}`);
      }

      logger.info(`Configuration saved: ${configData.key}`);
      return data;

    } catch (error) {
      logger.error('Error in saveConfiguration:', error);
      throw error;
    }
  }

  /**
   * Obtener configuración por clave
   * @param {string} key - Clave de configuración
   * @returns {Promise<Object|null>} Configuración encontrada
   */
  async getConfiguration(key) {
    try {
      const { data, error } = await this.supabase
        .from(this.tables.configurations)
        .select('*')
        .eq('key', key)
        .single();

      if (error && error.code !== 'PGRST116') {
        throw new Error(`Error obteniendo configuración: ${error.message}`);
      }

      return data || null;

    } catch (error) {
      logger.error('Error in getConfiguration:', error);
      throw error;
    }
  }

  /**
   * Obtener todas las configuraciones
   * @param {string} type - Tipo de configuración
   * @returns {Promise<Array>} Lista de configuraciones
   */
  async getConfigurations(type = null) {
    try {
      let query = this.supabase
        .from(this.tables.configurations)
        .select('*');

      if (type) {
        query = query.eq('type', type);
      }

      const { data, error } = await query.order('key');

      if (error) {
        throw new Error(`Error obteniendo configuraciones: ${error.message}`);
      }

      return data || [];

    } catch (error) {
      logger.error('Error in getConfigurations:', error);
      throw error;
    }
  }

  // === LOGS Y MONITOREO ===

  /**
   * Guardar log
   * @param {Object} logData - Datos del log
   * @returns {Promise<Object>} Log guardado
   */
  async saveLog(logData) {
    try {
      const { data, error } = await this.supabase
        .from(this.tables.logs)
        .insert([{
          level: logData.level || 'info',
          message: logData.message,
          document_id: logData.documentId || null,
          partner_id: logData.partnerId || null,
          metadata: logData.metadata || {},
          timestamp: logData.timestamp || new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        throw new Error(`Error guardando log: ${error.message}`);
      }

      return data;

    } catch (error) {
      logger.error('Error in saveLog:', error);
      throw error;
    }
  }

  /**
   * Obtener logs
   * @param {Object} filters - Filtros de búsqueda
   * @param {Object} options - Opciones de paginación
   * @returns {Promise<Object>} Lista de logs
   */
  async getLogs(filters = {}, options = {}) {
    try {
      let query = this.supabase
        .from(this.tables.logs)
        .select('*', { count: 'exact' });

      if (filters.level) {
        query = query.eq('level', filters.level);
      }
      if (filters.documentId) {
        query = query.eq('document_id', filters.documentId);
      }
      if (filters.partnerId) {
        query = query.eq('partner_id', filters.partnerId);
      }
      if (filters.dateFrom) {
        query = query.gte('timestamp', filters.dateFrom);
      }
      if (filters.dateTo) {
        query = query.lte('timestamp', filters.dateTo);
      }

      query = query.order('timestamp', { ascending: false });

      if (options.limit) {
        query = query.limit(options.limit);
      }
      if (options.offset) {
        query = query.range(options.offset, options.offset + (options.limit || 50) - 1);
      }

      const { data, error, count } = await query;

      if (error) {
        throw new Error(`Error obteniendo logs: ${error.message}`);
      }

      return {
        logs: data || [],
        total: count || 0
      };

    } catch (error) {
      logger.error('Error in getLogs:', error);
      throw error;
    }
  }

  // === COLA DE PROCESAMIENTO ===

  /**
   * Agregar trabajo a la cola
   * @param {Object} jobData - Datos del trabajo
   * @returns {Promise<Object>} Trabajo agregado
   */
  async addToQueue(jobData) {
    try {
      const { data, error } = await this.supabase
        .from(this.tables.processing_queue)
        .insert([{
          job_type: jobData.jobType,
          job_data: jobData.jobData,
          priority: jobData.priority || 0,
          status: 'pending',
          scheduled_at: jobData.scheduledAt || new Date().toISOString(),
          created_at: new Date().toISOString()
        }])
        .select()
        .single();

      if (error) {
        throw new Error(`Error agregando trabajo a cola: ${error.message}`);
      }

      logger.info(`Job added to queue: ${data.id}`);
      return data;

    } catch (error) {
      logger.error('Error in addToQueue:', error);
      throw error;
    }
  }

  /**
   * Obtener trabajos pendientes
   * @param {string} jobType - Tipo de trabajo
   * @param {number} limit - Límite de trabajos
   * @returns {Promise<Array>} Lista de trabajos pendientes
   */
  async getPendingJobs(jobType = null, limit = 10) {
    try {
      let query = this.supabase
        .from(this.tables.processing_queue)
        .select('*')
        .eq('status', 'pending')
        .lte('scheduled_at', new Date().toISOString())
        .order('priority', { ascending: false })
        .order('created_at', { ascending: true })
        .limit(limit);

      if (jobType) {
        query = query.eq('job_type', jobType);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Error obteniendo trabajos pendientes: ${error.message}`);
      }

      return data || [];

    } catch (error) {
      logger.error('Error in getPendingJobs:', error);
      throw error;
    }
  }

  /**
   * Actualizar trabajo en cola
   * @param {string} jobId - ID del trabajo
   * @param {Object} updateData - Datos a actualizar
   * @returns {Promise<Object>} Trabajo actualizado
   */
  async updateQueueJob(jobId, updateData) {
    try {
      const { data, error } = await this.supabase
        .from(this.tables.processing_queue)
        .update({
          ...updateData,
          updated_at: new Date().toISOString()
        })
        .eq('id', jobId)
        .select()
        .single();

      if (error) {
        throw new Error(`Error actualizando trabajo en cola: ${error.message}`);
      }

      return data;

    } catch (error) {
      logger.error('Error in updateQueueJob:', error);
      throw error;
    }
  }

  // === ESTADÍSTICAS ===

  /**
   * Obtener estadísticas de documentos
   * @param {Object} dateRange - Rango de fechas
   * @returns {Promise<Object>} Estadísticas
   */
  async getDocumentStats(dateRange = {}) {
    try {
      let query = this.supabase
        .from(this.tables.documents)
        .select('type, protocol, status, created_at');

      if (dateRange.from) {
        query = query.gte('created_at', dateRange.from);
      }
      if (dateRange.to) {
        query = query.lte('created_at', dateRange.to);
      }

      const { data, error } = await query;

      if (error) {
        throw new Error(`Error obteniendo estadísticas: ${error.message}`);
      }

      // Calcular estadísticas
      const stats = {
        total: data.length,
        byType: {},
        byProtocol: {},
        byStatus: {},
        byDay: {}
      };

      data.forEach(doc => {
        // Por tipo
        stats.byType[doc.type] = (stats.byType[doc.type] || 0) + 1;
        
        // Por protocolo
        stats.byProtocol[doc.protocol] = (stats.byProtocol[doc.protocol] || 0) + 1;
        
        // Por estado
        stats.byStatus[doc.status] = (stats.byStatus[doc.status] || 0) + 1;
        
        // Por día
        const day = doc.created_at.split('T')[0];
        stats.byDay[day] = (stats.byDay[day] || 0) + 1;
      });

      return stats;

    } catch (error) {
      logger.error('Error in getDocumentStats:', error);
      throw error;
    }
  }
}

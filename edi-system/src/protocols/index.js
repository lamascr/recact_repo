// Procesador principal EDI - Unifica todos los protocolos
import { EDIFACTProcessor } from './edifact.js';
import { X12Processor } from './x12.js';
import { XMLJSONProcessor } from './xml-json.js';
import { DocumentSchemas, DocumentTypes, Protocols } from '../documents/schemas.js';
import { logger } from '../utils/logger.js';

export class EDIProcessor {
  constructor() {
    this.edifactProcessor = new EDIFACTProcessor();
    this.x12Processor = new X12Processor();
    this.xmlJsonProcessor = new XMLJSONProcessor();
    
    // Mapeo de tipos de documento a procesadores
    this.processors = {
      [Protocols.EDIFACT]: this.edifactProcessor,
      [Protocols.X12]: this.x12Processor,
      [Protocols.XML]: this.xmlJsonProcessor,
      [Protocols.JSON]: this.xmlJsonProcessor
    };
  }

  /**
   * Procesar mensaje EDI de cualquier protocolo
   * @param {string} message - Mensaje EDI sin procesar
   * @param {string} protocol - Protocolo ('edifact', 'x12', 'xml', 'json')
   * @param {string} documentType - Tipo de documento
   * @returns {Object} Mensaje procesado
   */
  async process(message, protocol, documentType = 'GENERIC') {
    try {
      logger.info(`Processing EDI message with protocol: ${protocol}`);
      
      const processor = this.getProcessor(protocol);
      if (!processor) {
        throw new Error(`Protocolo no soportado: ${protocol}`);
      }

      const result = await this.executeWithTimeout(() => {
        if (protocol === Protocols.EDIFACT) {
          return processor.parse(message, documentType);
        } else if (protocol === Protocols.X12) {
          return processor.parse(message, documentType);
        } else if (protocol === Protocols.XML) {
          return processor.parseXML(message, documentType);
        } else if (protocol === Protocols.JSON) {
          return processor.parseJSON(message, documentType);
        }
      });

      // Enriquecer resultado con metadatos adicionales
      result.processedAt = new Date().toISOString();
      result.messageId = this.generateMessageId();
      result.protocol = protocol;
      result.documentType = documentType;
      
      logger.info(`EDI message processed successfully: ${result.messageId}`);
      return result;

    } catch (error) {
      logger.error('Error processing EDI message:', error);
      throw new Error(`Error procesando mensaje EDI: ${error.message}`);
    }
  }

  /**
   * Generar mensaje EDI en formato específico
   * @param {Object} data - Datos del documento
   * @param {string} protocol - Protocolo destino
   * @param {string} documentType - Tipo de documento
   * @returns {string} Mensaje EDI generado
   */
  async generate(data, protocol, documentType = 'GENERIC') {
    try {
      logger.info(`Generating EDI message with protocol: ${protocol}`);
      
      const processor = this.getProcessor(protocol);
      if (!processor) {
        throw new Error(`Protocolo no soportado: ${protocol}`);
      }

      const result = await this.executeWithTimeout(() => {
        if (protocol === Protocols.EDIFACT) {
          return processor.generate(data, documentType);
        } else if (protocol === Protocols.X12) {
          return processor.generate(data, documentType);
        } else if (protocol === Protocols.XML) {
          return processor.generateXML(data, documentType);
        } else if (protocol === Protocols.JSON) {
          return processor.generateJSON(data, documentType);
        }
      });

      logger.info(`EDI message generated successfully`);
      return result;

    } catch (error) {
      logger.error('Error generating EDI message:', error);
      throw new Error(`Error generando mensaje EDI: ${error.message}`);
    }
  }

  /**
   * Validar mensaje EDI
   * @param {string} message - Mensaje EDI
   * @param {string} protocol - Protocolo
   * @param {string} documentType - Tipo de documento
   * @returns {Object} Resultado de validación
   */
  async validate(message, protocol, documentType = 'GENERIC') {
    try {
      logger.info(`Validating EDI message with protocol: ${protocol}`);
      
      const processor = this.getProcessor(protocol);
      if (!processor) {
        throw new Error(`Protocolo no soportado: ${protocol}`);
      }

      let validationResult;
      
      if (protocol === Protocols.EDIFACT) {
        const parsed = processor.parse(message, documentType);
        validationResult = parsed.validation;
      } else if (protocol === Protocols.X12) {
        const parsed = processor.parse(message, documentType);
        validationResult = parsed.validation;
      } else if (protocol === Protocols.XML) {
        const parsed = processor.parseXML(message, documentType);
        validationResult = parsed.validation;
      } else if (protocol === Protocols.JSON) {
        const parsed = processor.parseJSON(message, documentType);
        validationResult = parsed.validation;
      }

      validationResult.validatedAt = new Date().toISOString();
      validationResult.protocol = protocol;
      validationResult.documentType = documentType;
      
      logger.info(`EDI message validation completed: ${validationResult.valid}`);
      return validationResult;

    } catch (error) {
      logger.error('Error validating EDI message:', error);
      return {
        valid: false,
        errors: [`Error validando mensaje EDI: ${error.message}`],
        warnings: [],
        validatedAt: new Date().toISOString(),
        protocol,
        documentType
      };
    }
  }

  /**
   * Convertir entre protocolos EDI
   * @param {string} message - Mensaje origen
   * @param {string} fromProtocol - Protocolo origen
   * @param {string} toProtocol - Protocolo destino
   * @param {string} documentType - Tipo de documento
   * @returns {string} Mensaje convertido
   */
  async convert(message, fromProtocol, toProtocol, documentType = 'GENERIC') {
    try {
      logger.info(`Converting EDI from ${fromProtocol} to ${toProtocol}`);
      
      // Parsear mensaje origen
      const sourceData = await this.process(message, fromProtocol, documentType);
      
      // Preparar datos para conversión
      const normalizedData = this.normalizeForConversion(sourceData, documentType);
      
      // Generar mensaje en formato destino
      const convertedMessage = await this.generate(normalizedData, toProtocol, documentType);
      
      logger.info(`EDI conversion completed successfully`);
      return convertedMessage;

    } catch (error) {
      logger.error('Error converting EDI message:', error);
      throw new Error(`Error convirtiendo mensaje EDI: ${error.message}`);
    }
  }

  /**
   * Obtener procesador por protocolo
   * @param {string} protocol - Protocolo
   * @returns {Object|null} Procesador o null
   */
  getProcessor(protocol) {
    return this.processors[protocol.toLowerCase()] || null;
  }

  /**
   * Obtener tipos de documento soportados por protocolo
   * @param {string} protocol - Protocolo
   * @returns {Array} Array de tipos de documento
   */
  getSupportedDocumentTypes(protocol) {
    switch (protocol?.toLowerCase()) {
      case Protocols.EDIFACT:
        return Object.keys(DocumentSchemas.EDIFACT);
      case Protocols.X12:
        return Object.keys(DocumentSchemas.X12);
      case Protocols.XML:
      case Protocols.JSON:
        return ['GENERIC', 'ORDERS', 'INVOICE', 'PURCHASE_ORDER'];
      default:
        return [];
    }
  }

  /**
   * Obtener protocolos soportados
   * @returns {Array} Array de protocolos
   */
  getSupportedProtocols() {
    return Object.values(Protocols);
  }

  /**
   * Normalizar datos para conversión entre protocolos
   * @param {Object} sourceData - Datos del mensaje origen
   * @param {string} documentType - Tipo de documento
   * @returns {Object} Datos normalizados
   */
  normalizeForConversion(sourceData, documentType) {
    const normalized = {
      documentNumber: '',
      date: '',
      type: documentType,
      parties: {},
      items: [],
      totals: {},
      metadata: {}
    };

    // Extraer datos comunes según el protocolo
    if (sourceData.controlReference || sourceData.documentNumber) {
      normalized.documentNumber = sourceData.controlReference || sourceData.documentNumber;
    }

    if (sourceData.date) {
      normalized.date = sourceData.date;
    }

    // Extraer partes
    if (sourceData.sender || sourceData.buyer || sourceData.supplier) {
      normalized.parties.sender = sourceData.sender || sourceData.buyer || {};
      normalized.parties.receiver = sourceData.receiver || sourceData.supplier || {};
    }

    // Extraer items
    if (sourceData.segments) {
      const items = sourceData.segments
        .filter(seg => seg.tag === 'LIN' || seg.tag === 'PO1' || seg.tag === 'IT1')
        .map((seg, index) => ({
          lineNumber: index + 1,
          productCode: seg.elements?.[1] || seg.productCode || '',
          description: seg.elements?.[2] || seg.description || '',
          quantity: seg.quantity?.value || seg.elements?.[2] || seg.quantity || 0,
          unit: seg.quantity?.unit || seg.elements?.[3] || seg.unit || 'EA',
          unitPrice: seg.elements?.[4] || seg.unitPrice || 0
        }));
      normalized.items = items;
    } else if (sourceData.data?.items || sourceData.items) {
      normalized.items = sourceData.data?.items || sourceData.items;
    }

    // Extraer totales
    if (sourceData.totalAmount) {
      normalized.totals = {
        total: sourceData.totalAmount.amount || 0,
        currency: sourceData.totalAmount.currency || 'EUR'
      };
    } else if (sourceData.totals) {
      normalized.totals = sourceData.totals;
    }

    return normalized;
  }

  /**
   * Extraer estadísticas del procesamiento
   * @param {Object} processedMessage - Mensaje procesado
   * @returns {Object} Estadísticas
   */
  getProcessingStats(processedMessage) {
    return {
      protocol: processedMessage.protocol,
      documentType: processedMessage.documentType,
      segmentCount: processedMessage.segments?.length || processedMessage.parsed?.segments?.length || 0,
      itemCount: processedMessage.data?.items?.length || processedMessage.metadata?.items?.length || 0,
      validationStatus: processedMessage.validation?.valid ? 'valid' : 'invalid',
      errorCount: processedMessage.validation?.errors?.length || 0,
      warningCount: processedMessage.validation?.warnings?.length || 0,
      processedAt: processedMessage.processedAt,
      processingTime: 0 // Se calcularía desde timestamp interno
    };
  }

  /**
   * Generar ID único para mensaje
   * @returns {string} ID único
   */
  generateMessageId() {
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 8);
    return `EDI_${timestamp}_${random}`.toUpperCase();
  }

  /**
   * Ejecutar función con timeout
   * @param {Function} fn - Función a ejecutar
   * @param {number} timeout - Timeout en ms (por defecto 30 segundos)
   * @returns {Promise} Resultado de la función
   */
  executeWithTimeout(fn, timeout = 30000) {
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        reject(new Error('Operación EDI excedió el timeout'));
      }, timeout);

      try {
        const result = fn();
        if (result && typeof result.then === 'function') {
          result
            .then(resolve)
            .catch(reject)
            .finally(() => clearTimeout(timer));
        } else {
          clearTimeout(timer);
          resolve(result);
        }
      } catch (error) {
        clearTimeout(timer);
        reject(error);
      }
    });
  }

  /**
   * Analizar compatibilidad entre protocolos
   * @param {string} fromProtocol - Protocolo origen
   * @param {string} toProtocol - Protocolo destino
   * @param {string} documentType - Tipo de documento
   * @returns {Object} Información de compatibilidad
   */
  checkCompatibility(fromProtocol, toProtocol, documentType) {
    const compatibility = {
      compatible: false,
      level: 'none',
      notes: []
    };

    // Conversión XML/JSON siempre compatible
    if ([Protocols.XML, Protocols.JSON].includes(fromProtocol) && 
        [Protocols.XML, Protocols.JSON].includes(toProtocol)) {
      compatibility.compatible = true;
      compatibility.level = 'full';
      return compatibility;
    }

    // EDIFACT <-> X12 para ciertos tipos de documento
    const convertibleTypes = ['ORDERS', 'INVOIC', 'DESADV', '850', '810', '856'];
    if (convertibleTypes.includes(documentType)) {
      if ([Protocols.EDIFACT, Protocols.X12].includes(fromProtocol) && 
          [Protocols.EDIFACT, Protocols.X12].includes(toProtocol)) {
        compatibility.compatible = true;
        compatibility.level = 'partial';
        compatibility.notes.push('Conversión manual requerida para algunos campos');
      }
    }

    return compatibility;
  }

  /**
   * Obtener resumen de capacidades del procesador
   * @returns {Object} Capacidades del sistema
   */
  getCapabilities() {
    return {
      protocols: {
        edifact: {
          supported: true,
          documentTypes: this.getSupportedDocumentTypes(Protocols.EDIFACT),
          version: 'D:96A'
        },
        x12: {
          supported: true,
          documentTypes: this.getSupportedDocumentTypes(Protocols.X12),
          version: '005010'
        },
        xml: {
          supported: true,
          documentTypes: this.getSupportedDocumentTypes(Protocols.XML),
          features: ['Namespaces', 'Validation', 'Transformation']
        },
        json: {
          supported: true,
          documentTypes: this.getSupportedDocumentTypes(Protocols.JSON),
          features: ['Schema validation', 'Transformation']
        }
      },
      features: {
        validation: true,
        conversion: true,
        batchProcessing: true,
        asynchronous: true,
        errorHandling: true
      },
      limitations: {
        maxMessageSize: '10MB',
        supportedEncodings: ['UTF-8', 'ISO-8859-1'],
        timeouts: '30 segundos por defecto'
      }
    };
  }
}

// Procesador EDIFACT (UN/EDIFACT)
import { DocumentSchemas } from '../documents/schemas.js';
import { logger } from '../utils/logger.js';
import { v4 as uuidv4 } from 'uuid';

export class EDIFACTProcessor {
  constructor() {
    this.schemas = DocumentSchemas.EDIFACT;
  }

  /**
   * Parse un mensaje EDIFACT
   * @param {string} message - Mensaje EDIFACT sin procesar
   * @param {string} messageType - Tipo de mensaje (ORDERS, INVOIC, etc.)
   * @returns {Object} Mensaje parseado
   */
  parse(message, messageType) {
    try {
      logger.info(`Parsing EDIFACT message type: ${messageType}`);
      
      const schema = this.schemas[messageType];
      if (!schema) {
        throw new Error(`Tipo de mensaje EDIFACT no soportado: ${messageType}`);
      }

      const segments = this.parseSegments(message);
      const parsed = {
        type: messageType,
        schema: schema,
        controlReference: '',
        sender: '',
        recipient: '',
        date: '',
        time: '',
        interchangeControlNumber: '',
        segments: [],
        groups: [],
        validation: {
          valid: false,
          errors: [],
          warnings: []
        }
      };

      // Procesar segmentos
      for (const segment of segments) {
        const tag = segment.tag;
        
        // Header (UNH)
        if (tag === 'UNH' && segment.elements.length > 1) {
          parsed.controlReference = segment.elements[0];
          parsed.type = segment.elements[1];
        }
        
        // Beginning (BGM)
        else if (tag === 'BGM') {
          parsed.documentNumber = segment.elements[0];
          if (segment.elements.length > 2) {
            parsed.functionCode = segment.elements[2];
          }
        }
        
        // Date/Time (DTM)
        else if (tag === 'DTM') {
          if (segment.elements[0] === '137') { // Document/Message Date
            parsed.date = this.parseDate(segment.elements[1]);
          }
        }
        
        // Name and Address (NAD)
        else if (tag === 'NAD') {
          const nad = {
            qualifier: segment.elements[0],
            id: segment.elements[1] || '',
            name: segment.elements[2] || ''
          };
          
          if (nad.qualifier === 'SE') parsed.sender = nad;
          else if (nad.qualifier === 'BY') parsed.buyer = nad;
          else if (nad.qualifier === 'SU') parsed.supplier = nad;
          else if (nad.qualifier === 'ST') parsed.shipTo = nad;
        }
        
        // Line Item (LIN)
        else if (tag === 'LIN') {
          const lineItem = {
            lineNumber: segment.elements[0],
            productCode: segment.elements[1] || '',
            itemDescription: ''
          };
          
          // Buscar descripción en segmentos siguientes
          const descSegments = segments.slice(
            segments.indexOf(segment) + 1
          ).find(s => s.tag === 'MEA' || s.tag === 'DTM');
          
          parsed.segments.push({
            tag: tag,
            elements: segment.elements,
            lineItem: lineItem
          });
        }
        
        // Quantity (QTY)
        else if (tag === 'QTY') {
          const qty = {
            qualifier: segment.elements[0],
            value: parseFloat(segment.elements[1]) || 0,
            unit: segment.elements[2] || ''
          };
          
          parsed.segments.push({
            tag: tag,
            elements: segment.elements,
            quantity: qty
          });
        }
        
        // Monetary Amount (MOA)
        else if (tag === 'MOA') {
          const moa = {
            segmentGroup: segment.elements[0],
            amount: parseFloat(segment.elements[1]) || 0,
            currency: segment.elements[2] || ''
          };
          
          parsed.segments.push({
            tag: tag,
            elements: segment.elements,
            amount: moa
          });
        }
        
        // Trailer (UNT)
        else if (tag === 'UNT' && segments.length > 0) {
          parsed.segmentCount = parseInt(segment.elements[0]) || segments.length;
        }
        
        // Otro segmento válido
        else if (schema.structure[tag]) {
          parsed.segments.push({
            tag: tag,
            elements: segment.elements,
            required: schema.structure[tag].required
          });
        } else {
          // Segmento no reconocido
          parsed.validation.warnings.push(
            `Segmento no reconocido: ${tag}`
          );
        }
      }

      // Validar mensaje
      parsed.validation = this.validate(parsed);
      
      logger.info(`EDIFACT message parsed successfully: ${parsed.controlReference}`);
      return parsed;

    } catch (error) {
      logger.error('Error parsing EDIFACT message:', error);
      throw new Error(`Error procesando mensaje EDIFACT: ${error.message}`);
    }
  }

  /**
   * Crear mensaje EDIFACT desde datos estructurados
   * @param {Object} data - Datos del documento
   * @param {string} messageType - Tipo de mensaje
   * @returns {string} Mensaje EDIFACT formateado
   */
  generate(data, messageType) {
    try {
      logger.info(`Generating EDIFACT message type: ${messageType}`);
      
      const schema = this.schemas[messageType];
      if (!schema) {
        throw new Error(`Tipo de mensaje EDIFACT no soportado: ${messageType}`);
      }

      const lines = [];
      const controlRef = data.controlReference || `MSG${Date.now()}`;
      const dateTime = this.getCurrentDateTime();

      // Header (UNH)
      lines.push(`UNH+${controlRef}+${messageType}:D:96A:UN'`);

      // Beginning (BGM)
      const bgm = data.documentNumber || `DOC${Date.now()}`;
      lines.push(`BGM+220+${bgm}+9'`);

      // Date/Time (DTM)
      const docDate = data.date || this.getCurrentDate();
      lines.push(`DTM+137:${docDate}:102'`);

      // Name and Address (NAD)
      if (data.sender) {
        lines.push(`NAD+SE++${data.sender.name || ''}'`);
      }
      
      if (data.supplier) {
        lines.push(`NAD+SU++${data.supplier.name || ''}'`);
      }
      
      if (data.buyer) {
        lines.push(`NAD+BY++${data.buyer.name || ''}'`);
      }

      // Line Items
      if (data.items && Array.isArray(data.items)) {
        data.items.forEach((item, index) => {
          const lineNum = index + 1;
          
          // Line Item (LIN)
          lines.push(`LIN+${lineNum}++${item.productCode || ''}'`);
          
          // Quantity (QTY)
          if (item.quantity) {
            const qtyVal = item.quantity.value || item.quantity || 0;
            const qtyCode = item.quantity.unit || 'EA';
            lines.push(`QTY+21:${qtyVal}:${qtyCode}'`);
          }
          
          // Unit Price (PRI)
          if (item.unitPrice) {
            const price = item.unitPrice.amount || item.unitPrice || 0;
            const currency = item.unitPrice.currency || 'EUR';
            lines.push(`PRI+AEX:${price}:${currency}'`);
          }
          
          // Description (IMD)
          if (item.description) {
            lines.push(`IMD+++::${item.description}'`);
          }
        });
      }

      // Total (CNT)
      if (data.totalAmount) {
        lines.push(`CNT+2:${data.totalAmount.value}:${data.totalAmount.currency || 'EUR'}'`);
      }

      // Trailer (UNT)
      const segmentCount = lines.length;
      lines.push(`UNT+${segmentCount}+${controlRef}'`);

      const message = lines.join('\n');
      
      logger.info(`EDIFACT message generated successfully: ${controlRef}`);
      return message;

    } catch (error) {
      logger.error('Error generating EDIFACT message:', error);
      throw new Error(`Error generando mensaje EDIFACT: ${error.message}`);
    }
  }

  /**
   * Parsear segmentos de un mensaje EDIFACT
   * @param {string} message - Mensaje EDIFACT
   * @returns {Array} Array de segmentos parseados
   */
  parseSegments(message) {
    const lines = message.split('\n').filter(line => line.trim());
    const segments = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith("'")) {
        const elements = trimmed.split('+');
        const segment = {
          tag: elements[0],
          elements: elements.slice(1).map(el => el.replace("'", ''))
        };
        segments.push(segment);
      }
    }

    return segments;
  }

  /**
   * Validar mensaje EDIFACT
   * @param {Object} message - Mensaje parseado
   * @returns {Object} Resultado de validación
   */
  validate(message) {
    const validation = {
      valid: true,
      errors: [],
      warnings: []
    };

    try {
      const schema = this.schemas[message.type];
      if (!schema) {
        validation.errors.push(`Esquema no encontrado para tipo: ${message.type}`);
        validation.valid = false;
        return validation;
      }

      // Verificar segmentos requeridos
      for (const reqSegment of schema.required) {
        const found = message.segments.find(seg => seg.tag === reqSegment);
        if (!found) {
          validation.errors.push(`Segmento requerido faltante: ${reqSegment}`);
        }
      }

      // Verificar control reference
      if (!message.controlReference) {
        validation.errors.push('Control Reference (UNH) requerido');
      }

      // Verificar fecha
      if (!message.date) {
        validation.errors.push('Fecha del documento requerida');
      }

      // Advertencias
      if (message.segments.length === 0) {
        validation.warnings.push('No se encontraron segmentos de datos');
      }

      validation.valid = validation.errors.length === 0;

    } catch (error) {
      validation.errors.push(`Error durante validación: ${error.message}`);
      validation.valid = false;
    }

    return validation;
  }

  /**
   * Formatear fecha en formato EDIFACT (YYYYMMDD)
   * @param {string|Date} date - Fecha a formatear
   * @returns {string} Fecha formateada
   */
  formatDate(date) {
    if (!date) return this.getCurrentDate();
    
    if (date instanceof Date) {
      return date.toISOString().slice(0, 10).replace(/-/g, '');
    }
    
    if (typeof date === 'string') {
      // Convertir various formats to YYYYMMDD
      if (date.includes('/')) {
        const [day, month, year] = date.split('/');
        return `${year}${month.padStart(2, '0')}${day.padStart(2, '0')}`;
      }
      if (date.includes('-')) {
        const [year, month, day] = date.split('-');
        return `${year}${month}${day}`;
      }
    }
    
    return date;
  }

  /**
   * Parsear fecha EDIFACT
   * @param {string} dateStr - Fecha en formato EDIFACT
   * @returns {string} Fecha parseada
   */
  parseDate(dateStr) {
    if (!dateStr || dateStr.length !== 8) {
      return new Date().toISOString().split('T')[0];
    }
    
    const year = dateStr.slice(0, 4);
    const month = dateStr.slice(4, 6);
    const day = dateStr.slice(6, 8);
    
    return `${year}-${month}-${day}`;
  }

  /**
   * Obtener fecha actual en formato EDIFACT
   * @returns {string} Fecha actual formateada
   */
  getCurrentDate() {
    return new Date().toISOString().slice(0, 10).replace(/-/g, '');
  }

  /**
   * Obtener fecha y hora actual
   * @returns {Object} Objeto con fecha y hora
   */
  getCurrentDateTime() {
    const now = new Date();
    return {
      date: now.toISOString().slice(0, 10).replace(/-/g, ''),
      time: now.toTimeString().slice(0, 8).replace(/:/g, '')
    };
  }

  /**
   * Extraer segmentos de control de intercambio
   * @param {string} interchangeData - Datos de intercambio
   * @returns {Object} Información de control
   */
  extractControlInfo(interchangeData) {
    // Implementar extracción de información de control EDI
    // (ISA, GS, etc. para X12 o UNB, UNG para EDIFACT)
    return {
      sender: '',
      recipient: '',
      date: '',
      controlNumber: '',
      version: ''
    };
  }
}

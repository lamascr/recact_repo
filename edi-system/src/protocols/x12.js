// Procesador X12 (ANSI X12)
import { DocumentSchemas } from '../documents/schemas.js';
import { logger } from '../utils/logger.js';

export class X12Processor {
  constructor() {
    this.schemas = DocumentSchemas.X12;
  }

  /**
   * Parse un mensaje X12
   * @param {string} message - Mensaje X12 sin procesar
   * @param {string} transactionType - Tipo de transacción (850, 810, etc.)
   * @returns {Object} Mensaje parseado
   */
  parse(message, transactionType) {
    try {
      logger.info(`Parsing X12 transaction type: ${transactionType}`);
      
      const schema = this.schemas[transactionType];
      if (!schema) {
        throw new Error(`Tipo de transacción X12 no soportado: ${transactionType}`);
      }

      const segments = this.parseSegments(message);
      const parsed = {
        type: transactionType,
        schema: schema,
        controlNumber: '',
        version: '',
        sender: '',
        recipient: '',
        date: '',
        time: '',
        interchange: {},
        functionalGroups: [],
        transactions: [],
        validation: {
          valid: false,
          errors: [],
          warnings: []
        }
      };

      let currentGroup = null;
      let currentTransaction = null;

      // Procesar segmentos
      for (const segment of segments) {
        const tag = segment.tag;
        
        // Interchange Control Header (ISA)
        if (tag === 'ISA') {
          parsed.interchange = {
            sender: segment.elements[6],
            receiver: segment.elements[8],
            date: segment.elements[9],
            time: segment.elements[10],
            controlNumber: segment.elements[13],
            version: segment.elements[12]
          };
          parsed.sender = segment.elements[6];
          parsed.recipient = segment.elements[8];
          parsed.controlNumber = segment.elements[13];
          parsed.version = segment.elements[12];
        }
        
        // Functional Group Header (GS)
        else if (tag === 'GS') {
          if (currentGroup) {
            parsed.functionalGroups.push(currentGroup);
          }
          
          currentGroup = {
            type: segment.elements[1],
            sender: segment.elements[2],
            receiver: segment.elements[3],
            date: segment.elements[4],
            time: segment.elements[5],
            controlNumber: segment.elements[6],
            version: segment.elements[8],
            transactions: []
          };
        }
        
        // Transaction Set Header (ST)
        else if (tag === 'ST') {
          if (currentTransaction && currentGroup) {
            currentGroup.transactions.push(currentTransaction);
          }
          
          currentTransaction = {
            type: segment.elements[1],
            controlNumber: segment.elements[2],
            segments: [],
            data: {}
          };
          parsed.transactions.push(currentTransaction);
        }
        
        // Beginning Segment for Purchase Order (BEG)
        else if (tag === 'BEG') {
          currentTransaction.data = {
            purchaseOrderNumber: segment.elements[2],
            date: segment.elements[4],
            purchaseOrderType: segment.elements[1],
            securityLevel: segment.elements[5]
          };
          if (transactionType === '850') {
            parsed.date = segment.elements[4];
          }
        }
        
        // Beginning Segment for Invoice (BIG)
        else if (tag === 'BIG') {
          currentTransaction.data = {
            invoiceDate: segment.elements[2],
            invoiceNumber: segment.elements[3],
            purchaseOrderNumber: segment.elements[4],
            transactionSetPurpose: segment.elements[1]
          };
          if (transactionType === '810') {
            parsed.date = segment.elements[2];
          }
        }
        
        // Date/Time Reference (DTM)
        else if (tag === 'DTM') {
          const date = {
            qualifier: segment.elements[0],
            date: segment.elements[1],
            time: segment.elements[2] || ''
          };
          
          currentTransaction.data.dates = currentTransaction.data.dates || [];
          currentTransaction.data.dates.push(date);
        }
        
        // Baseline Item Data (IT1)
        else if (tag === 'IT1') {
          const item = {
            lineNumber: segment.elements[0],
            quantity: parseFloat(segment.elements[2]) || 0,
            unit: segment.elements[3] || '',
            unitPrice: parseFloat(segment.elements[4]) || 0,
            productCode: segment.elements[7] || ''
          };
          
          currentTransaction.data.items = currentTransaction.data.items || [];
          currentTransaction.data.items.push(item);
        }
        
        // Quantity (QTY)
        else if (tag === 'QTY') {
          const quantity = {
            qualifier: segment.elements[0],
            quantity: parseFloat(segment.elements[1]) || 0,
            unit: segment.elements[2] || ''
          };
          
          currentTransaction.data.quantities = currentTransaction.data.quantities || [];
          currentTransaction.data.quantities.push(quantity);
        }
        
        // Total Monetary Amount Summary (TDS)
        else if (tag === 'TDS') {
          currentTransaction.data.totalAmount = {
            amount: parseFloat(segment.elements[1]) || 0,
            quantity: parseFloat(segment.elements[2]) || 0,
            amountQualifier: segment.elements[0]
          };
        }
        
        // Name and Address (N1)
        else if (tag === 'N1') {
          const nameAddress = {
            entityIdentifier: segment.elements[0],
            name: segment.elements[1] || '',
            idQualifier: segment.elements[2] || '',
            id: segment.elements[3] || ''
          };
          
          currentTransaction.data.parties = currentTransaction.data.parties || [];
          currentTransaction.data.parties.push(nameAddress);
        }
        
        // Address Information (N3)
        else if (tag === 'N3') {
          const address = {
            address: segment.elements[0],
            additionalInfo: segment.elements[1] || ''
          };
          
          currentTransaction.data.addresses = currentTransaction.data.addresses || [];
          currentTransaction.data.addresses.push(address);
        }
        
        // City, State, ZIP Code (N4)
        else if (tag === 'N4') {
          const location = {
            city: segment.elements[0],
            state: segment.elements[1],
            zip: segment.elements[2],
            country: segment.elements[3] || ''
          };
          
          currentTransaction.data.locations = currentTransaction.data.locations || [];
          currentTransaction.data.locations.push(location);
        }
        
        // Transaction Set Trailer (SE)
        else if (tag === 'SE') {
          currentTransaction.segmentCount = parseInt(segment.elements[1]);
          currentTransaction.ended = true;
        }
        
        // Functional Group Trailer (GE)
        else if (tag === 'GE') {
          if (currentGroup) {
            currentGroup.transactionCount = parseInt(segment.elements[1]);
            currentGroup.ended = true;
          }
        }
        
        // Interchange Control Trailer (IEA)
        else if (tag === 'IEA') {
          parsed.interchange.groupCount = parseInt(segment.elements[1]);
          parsed.interchange.ended = true;
        }
        
        // Otros segmentos válidos
        else if (schema.structure[tag]) {
          if (currentTransaction) {
            currentTransaction.segments.push({
              tag: tag,
              elements: segment.elements,
              required: schema.structure[tag].required
            });
          }
        } else {
          // Segmento no reconocido
          if (currentTransaction) {
            currentTransaction.validation = currentTransaction.validation || {
              warnings: []
            };
            currentTransaction.validation.warnings.push(
              `Segmento no reconocido: ${tag}`
            );
          }
        }
      }

      // Cerrar último grupo y transacción
      if (currentTransaction) {
        parsed.transactions.push(currentTransaction);
      }
      if (currentGroup) {
        parsed.functionalGroups.push(currentGroup);
      }

      // Validar mensaje
      parsed.validation = this.validate(parsed);
      
      logger.info(`X12 message parsed successfully: ${parsed.controlNumber}`);
      return parsed;

    } catch (error) {
      logger.error('Error parsing X12 message:', error);
      throw new Error(`Error procesando mensaje X12: ${error.message}`);
    }
  }

  /**
   * Crear mensaje X12 desde datos estructurados
   * @param {Object} data - Datos del documento
   * @param {string} transactionType - Tipo de transacción
   * @returns {string} Mensaje X12 formateado
   */
  generate(data, transactionType) {
    try {
      logger.info(`Generating X12 transaction type: ${transactionType}`);
      
      const schema = this.schemas[transactionType];
      if (!schema) {
        throw new Error(`Tipo de transacción X12 no soportado: ${transactionType}`);
      }

      const lines = [];
      const controlRef = `T${Date.now()}`;
      const interchangeControl = `I${Date.now()}`;
      const groupControl = `G${Date.now()}`;
      const dateTime = this.getCurrentDateTime();

      // Interchange Control Header (ISA)
      lines.push(this.formatISA({
        sender: data.sender || 'SENDER',
        receiver: data.receiver || 'RECEIVER',
        date: dateTime.date,
        time: dateTime.time,
        controlNumber: interchangeControl,
        version: '005010'
      }));

      // Functional Group Header (GS)
      lines.push(this.formatGS({
        type: transactionType,
        sender: data.sender || 'SENDER',
        receiver: data.receiver || 'RECEIVER',
        date: dateTime.date,
        time: dateTime.time,
        controlNumber: groupControl,
        version: '005010'
      }));

      // Transaction Set Header (ST)
      lines.push(`ST*${transactionType}*${controlRef}`);

      // Transaction specific segments
      if (transactionType === '850') {
        // Purchase Order
        const po = data.purchaseOrder || {};
        lines.push(`BEG*${po.type || '00'}*${po.number || 'PO123'}**${po.date || dateTime.date}*${po.special || ''}`);
        
        if (data.terms) {
          lines.push(`ITD*${data.terms.type || '01'}*${data.terms.discount || ''}*${data.terms.netDays || ''}`);
        }
      } else if (transactionType === '810') {
        // Invoice
        const invoice = data.invoice || {};
        lines.push(`BIG*${invoice.purpose || '00'}*${invoice.date || dateTime.date}*${invoice.number || 'INV123'}*${invoice.orderNumber || ''}`);
      }

      // Date/Time Reference (DTM)
      if (data.dates) {
        data.dates.forEach(date => {
          lines.push(`DTM*${date.qualifier || '010'}*${date.date || dateTime.date}*${date.time || ''}`);
        });
      } else {
        lines.push(`DTM*010*${dateTime.date}*${dateTime.time}`);
      }

      // Items (Loop 1000 for PO1)
      if (data.items && Array.isArray(data.items)) {
        data.items.forEach((item, index) => {
          const lineNum = index + 1;
          
          // Baseline Item Data (IT1)
          lines.push(`IT1*${lineNum}*${item.quantity || 1}*${item.unit || 'EA'}*${item.unitPrice || 0}**${item.productCode || ''}`);
          
          // Item Detail Attributes (PID) - optional
          if (item.description) {
            lines.push(`PID*F****${item.description}`);
          }
          
          // Service, Promotion, Allowance/Charge (SAC) - optional
          if (item.allowances) {
            item.allowances.forEach(allowance => {
              lines.push(`SAC*${allowance.type || 'C'}*${allowance.amount || 0}`);
            });
          }
        });
      }

      // Transaction Totals (CTT)
      const itemCount = data.items ? data.items.length : 0;
      lines.push(`CTT*${itemCount}`);

      // Transaction Set Trailer (SE)
      lines.push(`SE*${lines.length}*${controlRef}`);

      // Functional Group Trailer (GE)
      lines.push(`GE*1*${groupControl}`);

      // Interchange Control Trailer (IEA)
      lines.push(`IEA*1*${interchangeControl}`);

      const message = lines.join('\n');
      
      logger.info(`X12 message generated successfully: ${controlRef}`);
      return message;

    } catch (error) {
      logger.error('Error generating X12 message:', error);
      throw new Error(`Error generando mensaje X12: ${error.message}`);
    }
  }

  /**
   * Parsear segmentos de un mensaje X12
   * @param {string} message - Mensaje X12
   * @returns {Array} Array de segmentos parseados
   */
  parseSegments(message) {
    const lines = message.split('\n').filter(line => line.trim());
    const segments = [];

    for (const line of lines) {
      const trimmed = line.trim();
      if (trimmed && !trimmed.startsWith('~')) {
        const elements = trimmed.split('*');
        const segment = {
          tag: elements[0],
          elements: elements.slice(1)
        };
        segments.push(segment);
      }
    }

    return segments;
  }

  /**
   * Formatear ISA (Interchange Control Header)
   * @param {Object} config - Configuración ISA
   * @returns {string} Segmento ISA formateado
   */
  formatISA(config) {
    return [
      `ISA*00*${' '.repeat(10)}*00*${' '.repeat(10)}*ZZ*${config.sender.padEnd(15)}*ZZ*${config.receiver.padEnd(15)}`,
      `${config.date.slice(2)}*${config.time}*U*00501*${config.controlNumber.padEnd(9)}*0*P*:`
    ].join('');
  }

  /**
   * Formatear GS (Functional Group Header)
   * @param {Object} config - Configuración GS
   * @returns {string} Segmento GS formateado
   */
  formatGS(config) {
    return `GS*${config.type}*${config.sender}*${config.receiver}*${config.date}*${config.time}*${config.controlNumber}*${config.version}*${config.type === '850' ? 'X' : ''}`;
  }

  /**
   * Validar mensaje X12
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

      // Verificar estructura de intercambio
      if (!message.interchange.sender) {
        validation.errors.push('Remitente de intercambio requerido');
      }
      if (!message.interchange.receiver) {
        validation.errors.push('Receptor de intercambio requerido');
      }
      if (!message.interchange.controlNumber) {
        validation.errors.push('Número de control de intercambio requerido');
      }

      // Verificar grupos funcionales
      if (!message.functionalGroups || message.functionalGroups.length === 0) {
        validation.errors.push('No se encontraron grupos funcionales');
      }

      // Verificar transacciones
      if (!message.transactions || message.transactions.length === 0) {
        validation.errors.push('No se encontraron transacciones');
      }

      // Verificar segmentos requeridos
      for (const transaction of message.transactions) {
        for (const reqSegment of schema.required) {
          const found = transaction.segments.find(seg => seg.tag === reqSegment);
          if (!found) {
            validation.errors.push(`Segmento requerido faltante en transacción: ${reqSegment}`);
          }
        }
      }

      validation.valid = validation.errors.length === 0;

    } catch (error) {
      validation.errors.push(`Error durante validación: ${error.message}`);
      validation.valid = false;
    }

    return validation;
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
}

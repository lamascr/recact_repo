// Procesador XML y JSON para documentos EDI
import { logger } from '../utils/logger.js';
import { XMLParser, XMLBuilder } from 'fast-xml-parser';

export class XMLJSONProcessor {
  constructor() {
    this.xmlParser = new XMLParser({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      textNodeName: '#text',
      parseAttributeValue: true,
      trimValues: true
    });
    
    this.xmlBuilder = new XMLBuilder({
      ignoreAttributes: false,
      attributeNamePrefix: '@_',
      format: true,
      suppressBooleanAttributes: false
    });
  }

  /**
   * Parse un documento XML EDI
   * @param {string} xml - Documento XML
   * @param {string} documentType - Tipo de documento
   * @returns {Object} Documento parseado
   */
  parseXML(xml, documentType = 'GENERIC') {
    try {
      logger.info(`Parsing XML document type: ${documentType}`);
      
      const parsed = this.xmlParser.parse(xml);
      
      // Extraer metadatos
      const metadata = this.extractMetadata(parsed);
      
      const document = {
        type: documentType,
        protocol: 'XML',
        format: 'xml',
        raw: xml,
        parsed: parsed,
        metadata: metadata,
        data: this.normalizeXMLData(parsed),
        validation: {
          valid: true,
          errors: [],
          warnings: []
        }
      };

      // Validar documento
      document.validation = this.validateXML(document);
      
      logger.info(`XML document parsed successfully: ${metadata.documentNumber || 'N/A'}`);
      return document;

    } catch (error) {
      logger.error('Error parsing XML:', error);
      throw new Error(`Error procesando documento XML: ${error.message}`);
    }
  }

  /**
   * Crear documento XML desde datos estructurados
   * @param {Object} data - Datos del documento
   * @param {string} documentType - Tipo de documento
   * @returns {string} Documento XML formateado
   */
  generateXML(data, documentType = 'EDI_DOCUMENT') {
    try {
      logger.info(`Generating XML document type: ${documentType}`);
      
      const xmlStructure = this.createXMLStructure(data, documentType);
      const xml = this.xmlBuilder.build(xmlStructure);
      
      logger.info(`XML document generated successfully: ${data.documentNumber || 'N/A'}`);
      return xml;

    } catch (error) {
      logger.error('Error generating XML:', error);
      throw new Error(`Error generando documento XML: ${error.message}`);
    }
  }

  /**
   * Parse un documento JSON EDI
   * @param {string|Object} json - Documento JSON (string u objeto)
   * @param {string} documentType - Tipo de documento
   * @returns {Object} Documento parseado
   */
  parseJSON(json, documentType = 'GENERIC') {
    try {
      logger.info(`Parsing JSON document type: ${documentType}`);
      
      const data = typeof json === 'string' ? JSON.parse(json) : json;
      
      const document = {
        type: documentType,
        protocol: 'JSON',
        format: 'json',
        raw: typeof json === 'string' ? json : JSON.stringify(json),
        data: data,
        metadata: this.extractMetadata(data),
        validation: {
          valid: true,
          errors: [],
          warnings: []
        }
      };

      // Validar documento
      document.validation = this.validateJSON(document);
      
      logger.info(`JSON document parsed successfully: ${document.metadata.documentNumber || 'N/A'}`);
      return document;

    } catch (error) {
      logger.error('Error parsing JSON:', error);
      throw new Error(`Error procesando documento JSON: ${error.message}`);
    }
  }

  /**
   * Crear documento JSON desde datos estructurados
   * @param {Object} data - Datos del documento
   * @param {string} documentType - Tipo de documento
   * @returns {Object} Documento JSON
   */
  generateJSON(data, documentType = 'EDI_DOCUMENT') {
    try {
      logger.info(`Generating JSON document type: ${documentType}`);
      
      const jsonStructure = this.createJSONStructure(data, documentType);
      
      logger.info(`JSON document generated successfully: ${data.documentNumber || 'N/A'}`);
      return jsonStructure;

    } catch (error) {
      logger.error('Error generating JSON:', error);
      throw new Error(`Error generando documento JSON: ${error.message}`);
    }
  }

  /**
   * Extraer metadatos del documento
   * @param {Object} data - Datos del documento
   * @returns {Object} Metadatos extraídos
   */
  extractMetadata(data) {
    const metadata = {
      documentNumber: '',
      documentDate: '',
      documentType: '',
      version: '',
      parties: {
        sender: {},
        receiver: {}
      },
      totals: {},
      items: [],
      createdAt: new Date().toISOString()
    };

    // Extraer según estructura XML
    if (data.document) {
      const doc = data.document;
      metadata.documentNumber = doc.documentNumber || doc.documentId || '';
      metadata.documentDate = doc.documentDate || doc.date || '';
      metadata.documentType = doc.documentType || doc.type || '';
      metadata.version = doc.version || '1.0';
      
      if (doc.parties) {
        metadata.parties.sender = doc.parties.sender || {};
        metadata.parties.receiver = doc.parties.receiver || {};
      }
      
      if (doc.items && Array.isArray(doc.items)) {
        metadata.items = doc.items;
      }
      
      if (doc.totals) {
        metadata.totals = doc.totals;
      }
    }
    
    // Extraer según estructura JSON
    else if (data.documentNumber || data.id) {
      metadata.documentNumber = data.documentNumber || data.id;
      metadata.documentDate = data.date || data.documentDate || '';
      metadata.documentType = data.type || data.documentType || '';
      metadata.version = data.version || '1.0';
      
      if (data.sender || data.buyer) {
        metadata.parties.sender = data.sender || data.buyer || {};
      }
      
      if (data.receiver || data.supplier) {
        metadata.parties.receiver = data.receiver || data.supplier || {};
      }
      
      if (data.items && Array.isArray(data.items)) {
        metadata.items = data.items;
      }
      
      if (data.total || data.totals) {
        metadata.totals = data.total || data.totals;
      }
    }

    return metadata;
  }

  /**
   * Normalizar datos XML a estructura estándar
   * @param {Object} xmlData - Datos XML parseados
   * @returns {Object} Datos normalizados
   */
  normalizeXMLData(xmlData) {
    const normalized = {};

    // Extraer datos según patrones comunes EDI
    if (xmlData.ORDERS) {
      const orders = xmlData.ORDERS;
      normalized.document = {
        type: 'ORDERS',
        number: this.getValue(orders.ORDERHEADER?.ORDERNO) || this.getValue(orders.Header?.OrderNumber),
        date: this.getValue(orders.ORDERHEADER?.ORDERDATE) || this.getValue(orders.Header?.OrderDate),
        parties: {
          buyer: this.extractParty(orders.ORDERHEADER?.BUYER),
          supplier: this.extractParty(orders.ORDERHEADER?.SUPPLIER)
        },
        items: this.extractItems(orders.ORDERLINE)
      };
    } else if (xmlData.INVOICE) {
      const invoice = xmlData.INVOICE;
      normalized.document = {
        type: 'INVOICE',
        number: this.getValue(invoice.HEADER?.INVOICENO) || this.getValue(invoice.Header?.InvoiceNumber),
        date: this.getValue(invoice.HEADER?.INVOICEDATE) || this.getValue(invoice.Header?.InvoiceDate),
        parties: {
          seller: this.extractParty(invoice.HEADER?.SELLER),
          buyer: this.extractParty(invoice.HEADER?.BUYER)
        },
        items: this.extractItems(invoice.LINE),
        totals: this.extractTotals(invoice.HEADER)
      };
    } else if (xmlData.PURCHASE_ORDER) {
      const po = xmlData.PURCHASE_ORDER;
      normalized.document = {
        type: 'PURCHASE_ORDER',
        number: this.getValue(po.PO_NUMBER),
        date: this.getValue(po.PO_DATE),
        parties: {
          buyer: this.extractParty(po.BUYER),
          supplier: this.extractParty(po.SUPPLIER)
        },
        items: this.extractItems(po.ITEMS?.ITEM)
      };
    } else {
      // Estructura genérica
      normalized.document = this.extractGenericStructure(xmlData);
    }

    return normalized;
  }

  /**
   * Extraer valor de un nodo XML (manejando arrays y objetos)
   * @param {any} value - Valor a extraer
   * @returns {string} Valor extraído
   */
  getValue(value) {
    if (!value) return '';
    if (typeof value === 'string') return value;
    if (typeof value === 'object') {
      if (value['#text']) return value['#text'];
      if (Array.isArray(value) && value.length > 0) {
        return this.getValue(value[0]);
      }
      return JSON.stringify(value);
    }
    return String(value);
  }

  /**
   * Extraer información de una parte (party)
   * @param {any} partyData - Datos de la parte
   * @returns {Object} Información de la parte
   */
  extractParty(partyData) {
    if (!partyData) return {};
    
    return {
      id: this.getValue(partyData.ID || partyData.id),
      name: this.getValue(partyData.NAME || partyData.name),
      address: this.getValue(partyData.ADDRESS || partyData.address),
      city: this.getValue(partyData.CITY || partyData.city),
      country: this.getValue(partyData.COUNTRY || partyData.country)
    };
  }

  /**
   * Extraer items de un documento
   * @param {any} itemsData - Datos de los items
   * @returns {Array} Array de items
   */
  extractItems(itemsData) {
    if (!itemsData) return [];
    
    const items = Array.isArray(itemsData) ? itemsData : [itemsData];
    
    return items.map(item => ({
      number: this.getValue(item.LINENO || item.number),
      productCode: this.getValue(item.PRODUCTCODE || item.productCode),
      description: this.getValue(item.DESCRIPTION || item.description),
      quantity: parseFloat(this.getValue(item.QUANTITY || item.quantity)) || 0,
      unit: this.getValue(item.UNIT || item.unit),
      unitPrice: parseFloat(this.getValue(item.PRICE || item.unitPrice)) || 0,
      currency: this.getValue(item.CURRENCY || item.currency)
    }));
  }

  /**
   * Extraer totales
   * @param {any} headerData - Datos del header
   * @returns {Object} Totales
   */
  extractTotals(headerData) {
    if (!headerData) return {};
    
    return {
      subtotal: parseFloat(this.getValue(headerData.SUBTOTAL || headerData.subtotal)) || 0,
      tax: parseFloat(this.getValue(headerData.TAX || headerData.tax)) || 0,
      total: parseFloat(this.getValue(headerData.TOTAL || headerData.total)) || 0,
      currency: this.getValue(headerData.CURRENCY || headerData.currency) || 'EUR'
    };
  }

  /**
   * Extraer estructura genérica
   * @param {Object} xmlData - Datos XML
   * @returns {Object} Estructura genérica
   */
  extractGenericStructure(xmlData) {
    const keys = Object.keys(xmlData);
    const mainKey = keys[0];
    
    if (!mainKey) return {};
    
    return {
      type: mainKey.toUpperCase(),
      raw: xmlData[mainKey]
    };
  }

  /**
   * Crear estructura XML desde datos
   * @param {Object} data - Datos del documento
   * @param {string} documentType - Tipo de documento
   * @returns {Object} Estructura XML
   */
  createXMLStructure(data, documentType) {
    const structure = {};
    
    switch (documentType.toUpperCase()) {
      case 'ORDERS':
        structure.ORDERS = {
          '@_version': '1.0',
          '@_xmlns': 'http://edi.com/schema/ORDERS',
          ORDERHEADER: {
            ORDERNO: data.documentNumber || data.number,
            ORDERDATE: data.date || new Date().toISOString().split('T')[0],
            BUYER: this.createPartyXML(data.buyer || data.sender),
            SUPPLIER: this.createPartyXML(data.supplier || data.receiver)
          },
          ORDERLINE: data.items ? data.items.map(item => ({
            LINENO: item.lineNumber || item.number,
            PRODUCTCODE: item.productCode,
            DESCRIPTION: item.description,
            QUANTITY: item.quantity,
            UNIT: item.unit || 'EA',
            PRICE: item.unitPrice,
            CURRENCY: item.currency || 'EUR'
          })) : []
        };
        break;
        
      case 'INVOICE':
        structure.INVOICE = {
          '@_version': '1.0',
          '@_xmlns': 'http://edi.com/schema/INVOICE',
          HEADER: {
            INVOICENO: data.documentNumber || data.number,
            INVOICEDATE: data.date || new Date().toISOString().split('T')[0],
            SELLER: this.createPartyXML(data.seller || data.supplier),
            BUYER: this.createPartyXML(data.buyer || data.sender),
            SUBTOTAL: data.subtotal || 0,
            TAX: data.tax || 0,
            TOTAL: data.total || 0,
            CURRENCY: data.currency || 'EUR'
          },
          LINE: data.items ? data.items.map(item => ({
            LINENO: item.lineNumber || item.number,
            PRODUCTCODE: item.productCode,
            DESCRIPTION: item.description,
            QUANTITY: item.quantity,
            UNIT: item.unit || 'EA',
            PRICE: item.unitPrice,
            CURRENCY: item.currency || 'EUR',
            AMOUNT: (item.quantity * item.unitPrice).toFixed(2)
          })) : []
        };
        break;
        
      default:
        structure.EDI_DOCUMENT = {
          '@_version': '1.0',
          '@_xmlns': 'http://edi.com/schema/GENERIC',
          DOCUMENT: {
            TYPE: documentType,
            NUMBER: data.documentNumber || data.number,
            DATE: data.date || new Date().toISOString().split('T')[0],
            DATA: data
          }
        };
    }
    
    return structure;
  }

  /**
   * Crear estructura XML para una parte (party)
   * @param {Object} party - Datos de la parte
   * @returns {Object} Estructura XML
   */
  createPartyXML(party) {
    if (!party) return {};
    
    return {
      ID: party.id || party.code,
      NAME: party.name,
      ADDRESS: party.address,
      CITY: party.city,
      COUNTRY: party.country
    };
  }

  /**
   * Crear estructura JSON desde datos
   * @param {Object} data - Datos del documento
   * @param {string} documentType - Tipo de documento
   * @returns {Object} Estructura JSON
   */
  createJSONStructure(data, documentType) {
    return {
      document: {
        type: documentType,
        number: data.documentNumber || data.number,
        date: data.date || new Date().toISOString().split('T')[0],
        version: data.version || '1.0',
        parties: {
          sender: data.sender || data.buyer,
          receiver: data.receiver || data.supplier
        },
        items: data.items || [],
        totals: data.totals || {
          subtotal: data.subtotal || 0,
          tax: data.tax || 0,
          total: data.total || 0,
          currency: data.currency || 'EUR'
        },
        metadata: {
          createdAt: new Date().toISOString(),
          createdBy: 'EDI_SYSTEM',
          format: 'JSON'
        }
      }
    };
  }

  /**
   * Validar documento XML
   * @param {Object} document - Documento parseado
   * @returns {Object} Resultado de validación
   */
  validateXML(document) {
    const validation = {
      valid: true,
      errors: [],
      warnings: []
    };

    try {
      // Validaciones básicas
      if (!document.parsed || typeof document.parsed !== 'object') {
        validation.errors.push('Documento XML inválido o vacío');
        validation.valid = false;
      }

      // Validar estructura esperada
      if (document.type === 'ORDERS' && !document.parsed.ORDERS) {
        validation.errors.push('Estructura ORDERS no encontrada');
      }

      if (document.type === 'INVOICE' && !document.parsed.INVOICE) {
        validation.errors.push('Estructura INVOICE no encontrada');
      }

    } catch (error) {
      validation.errors.push(`Error durante validación XML: ${error.message}`);
      validation.valid = false;
    }

    return validation;
  }

  /**
   * Validar documento JSON
   * @param {Object} document - Documento parseado
   * @returns {Object} Resultado de validación
   */
  validateJSON(document) {
    const validation = {
      valid: true,
      errors: [],
      warnings: []
    };

    try {
      // Validaciones básicas
      if (!document.data || typeof document.data !== 'object') {
        validation.errors.push('Documento JSON inválido o vacío');
        validation.valid = false;
        return validation;
      }

      // Validar campos requeridos
      const required = ['documentNumber', 'type'];
      for (const field of required) {
        if (!document.data[field]) {
          validation.errors.push(`Campo requerido faltante: ${field}`);
        }
      }

      // Validar items si existen
      if (document.data.items && !Array.isArray(document.data.items)) {
        validation.errors.push('Items debe ser un array');
      }

      validation.valid = validation.errors.length === 0;

    } catch (error) {
      validation.errors.push(`Error durante validación JSON: ${error.message}`);
      validation.valid = false;
    }

    return validation;
  }

  /**
   * Convertir entre formatos
   * @param {string|Object} data - Datos a convertir
   * @param {string} fromFormat - Formato origen ('xml', 'json')
   * @param {string} toFormat - Formato destino ('xml', 'json')
   * @param {string} documentType - Tipo de documento
   * @returns {string|Object} Datos convertidos
   */
  convertFormat(data, fromFormat, toFormat, documentType = 'GENERIC') {
    try {
      let parsed;
      
      // Parsear según formato origen
      if (fromFormat === 'xml') {
        parsed = typeof data === 'string' ? this.parseXML(data, documentType) : data;
      } else if (fromFormat === 'json') {
        parsed = typeof data === 'string' ? this.parseJSON(data, documentType) : data;
      }

      // Convertir al formato destino
      if (toFormat === 'xml') {
        return this.generateXML(parsed.data, documentType);
      } else if (toFormat === 'json') {
        return this.generateJSON(parsed.data, documentType);
      }

      throw new Error(`Conversión de ${fromFormat} a ${toFormat} no soportada`);

    } catch (error) {
      logger.error('Error converting formats:', error);
      throw new Error(`Error convirtiendo formatos: ${error.message}`);
    }
  }
}

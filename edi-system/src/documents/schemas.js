// Modelos de datos del sistema EDI
import { DataTypes } from 'sequelize';

// Esquemas de documentos EDI
export const DocumentSchemas = {
  // EDIFACT schemas
  EDIFACT: {
    ORDERS: {
      required: ['UNH', 'BGM', 'DTM', 'NAD', 'LIN', 'QTY', 'UNT'],
      structure: {
        UNH: { segment: 'Header', required: true },
        BGM: { segment: 'Beginning of message', required: true },
        DTM: { segment: 'Date/time/period', required: true },
        NAD: { segment: 'Name and address', required: true, repeatable: true },
        LIN: { segment: 'Line item', required: true },
        QTY: { segment: 'Quantity details', required: true },
        UNT: { segment: 'Trailer', required: true }
      }
    },
    INVOIC: {
      required: ['UNH', 'BGM', 'DTM', 'NAD', 'LIN', 'MOA', 'UNT'],
      structure: {
        UNH: { segment: 'Header', required: true },
        BGM: { segment: 'Beginning of message', required: true },
        DTM: { segment: 'Date/time/period', required: true },
        NAD: { segment: 'Name and address', required: true, repeatable: true },
        LIN: { segment: 'Line item', required: true },
        MOA: { segment: 'Monetary amount', required: true },
        UNT: { segment: 'Trailer', required: true }
      }
    },
    DESADV: {
      required: ['UNH', 'BGM', 'DTM', 'NAD', 'LIN', 'QTY', 'UNT'],
      structure: {
        UNH: { segment: 'Header', required: true },
        BGM: { segment: 'Beginning of message', required: true },
        DTM: { segment: 'Date/time/period', required: true },
        NAD: { segment: 'Name and address', required: true, repeatable: true },
        LIN: { segment: 'Line item', required: true },
        QTY: { segment: 'Quantity details', required: true },
        UNT: { segment: 'Trailer', required: true }
      }
    },
    CONTRL: {
      required: ['UNH', 'UCI', 'AGR', 'UNT'],
      structure: {
        UNH: { segment: 'Header', required: true },
        UCI: { segment: 'Interchange control', required: true },
        AGR: { segment: 'Agreement details', required: true },
        UNT: { segment: 'Trailer', required: true }
      }
    }
  },

  // X12 schemas
  X12: {
    '850': { // Purchase Order
      required: ['ISA', 'GS', 'ST', 'BEG', 'DTM', 'PO1', 'CTT', 'SE', 'GE', 'IEA'],
      structure: {
        ISA: { segment: 'Interchange Control Header', required: true },
        GS: { segment: 'Functional Group Header', required: true },
        ST: { segment: 'Transaction Set Header', required: true },
        BEG: { segment: 'Beginning Segment for Purchase Order', required: true },
        DTM: { segment: 'Date/Time Reference', required: true },
        PO1: { segment: 'Baseline Item Data', required: true },
        CTT: { segment: 'Transaction Totals', required: true },
        SE: { segment: 'Transaction Set Trailer', required: true },
        GE: { segment: 'Functional Group Trailer', required: true },
        IEA: { segment: 'Interchange Control Trailer', required: true }
      }
    },
    '810': { // Invoice
      required: ['ISA', 'GS', 'ST', 'BIG', 'IT1', 'TDS', 'CTT', 'SE', 'GE', 'IEA'],
      structure: {
        ISA: { segment: 'Interchange Control Header', required: true },
        GS: { segment: 'Functional Group Header', required: true },
        ST: { segment: 'Transaction Set Header', required: true },
        BIG: { segment: 'Beginning Segment for Invoice', required: true },
        IT1: { segment: 'Baseline Item Data', required: true },
        TDS: { segment: 'Total Monetary Amount Summary', required: true },
        CTT: { segment: 'Transaction Totals', required: true },
        SE: { segment: 'Transaction Set Trailer', required: true },
        GE: { segment: 'Functional Group Trailer', required: true },
        IEA: { segment: 'Interchange Control Trailer', required: true }
      }
    }
  }
};

// Tipos de documentos EDI
export const DocumentTypes = {
  // EDIFACT
  ORDERS: 'ORDERS',
  INVOIC: 'INVOIC',
  DESADV: 'DESADV',
  CONTRL: 'CONTRL',
  PRICAT: 'PRICAT',
  STATEMENT: 'STATEMENT',
  
  // X12
  X12_850: '850', // Purchase Order
  X12_810: '810', // Invoice
  X12_856: '856', // Ship Notice
  X12_997: '997'  // Functional ACK
};

// Estados de documentos
export const DocumentStatuses = {
  DRAFT: 'draft',
  PENDING: 'pending',
  VALIDATED: 'validated',
  SENT: 'sent',
  RECEIVED: 'received',
  PROCESSED: 'processed',
  ERROR: 'error',
  REJECTED: 'rejected'
};

// Protocolos soportados
export const Protocols = {
  EDIFACT: 'edifact',
  X12: 'x12',
  JSON: 'json',
  XML: 'xml',
  CSV: 'csv'
};

// Estados de partners
export const PartnerStatuses = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  TESTING: 'testing',
  ERROR: 'error'
};

// Tipos de partners
export const PartnerTypes = {
  SUPPLIER: 'supplier',
  CUSTOMER: 'customer',
  CARRIER: 'carrier',
  WAREHOUSE: 'warehouse',
  BANK: 'bank'
};

// Configuraciones por defecto
export const DefaultConfigs = {
  edi: {
    timeout: 30000,
    retries: 3,
    batchSize: 100
  },
  validation: {
    strict: true,
    ignoreUnknownSegments: false
  },
  processing: {
    async: true,
    queueName: 'edi-processing'
  }
};

// Sistema de logging para el proyecto EDI
import winston from 'winston';
import { config } from '../config/index.js';
import { join } from 'path';
import { existsSync, mkdirSync } from 'fs';

// Crear directorio de logs si no existe
const logDir = join(process.cwd(), 'logs');
if (!existsSync(logDir)) {
  mkdirSync(logDir, { recursive: true });
}

// Configuración de colores para la consola
const colors = {
  error: 'red',
  warn: 'yellow',
  info: 'cyan',
  debug: 'green'
};

// Personalizar format para consola
const consoleFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.colorize({ all: true }),
  winston.format.printf(({ level, message, timestamp, ...meta }) => {
    const metaStr = Object.keys(meta).length ? JSON.stringify(meta, null, 2) : '';
    return `${timestamp} [${level}] ${message} ${metaStr}`;
  })
);

// Configuración de formatos para archivo
const fileFormat = winston.format.combine(
  winston.format.timestamp({ format: 'YYYY-MM-DD HH:mm:ss' }),
  winston.format.errors({ stack: true }),
  winston.format.json()
);

// Configuración de transports
const transports = [];

// Console transport
transports.push(
  new winston.transports.Console({
    level: config.logging.level,
    format: consoleFormat,
    handleExceptions: true,
    handleRejections: true
  })
);

// File transport para errores
transports.push(
  new winston.transports.File({
    filename: join(logDir, 'edi-errors.log'),
    level: 'error',
    format: fileFormat,
    maxsize: 10485760, // 10MB
    maxFiles: 5,
    tailable: true
  })
);

// File transport para logs generales
transports.push(
  new winston.transports.File({
    filename: join(logDir, 'edi-system.log'),
    level: config.logging.level,
    format: fileFormat,
    maxsize: 10485760, // 10MB
    maxFiles: 10,
    tailable: true
  })
);

// File transport para logs de EDI específicos
transports.push(
  new winston.transports.File({
    filename: join(logDir, 'edi-processing.log'),
    level: 'info',
    format: fileFormat,
    maxsize: 20971520, // 20MB
    maxFiles: 20,
    tailable: true
  })
);

// Crear logger principal
const logger = winston.createLogger({
  level: config.logging.level,
  format: fileFormat,
  transports,
  exitOnError: false,
  exceptionHandlers: [
    new winston.transports.File({
      filename: join(logDir, 'edi-exceptions.log'),
      maxsize: 10485760,
      maxFiles: 5
    })
  ],
  rejectionHandlers: [
    new winston.transports.File({
      filename: join(logDir, 'edi-rejections.log'),
      maxsize: 10485760,
      maxFiles: 5
    })
  ]
});

// Logger específico para documentos EDI
const ediDocumentLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({
      filename: join(logDir, 'edi-documents.log'),
      maxsize: 20971520,
      maxFiles: 30
    })
  ]
});

// Logger para transacciones EDI
const transactionLogger = winston.createLogger({
  level: 'debug',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({
      filename: join(logDir, 'edi-transactions.log'),
      maxsize: 20971520,
      maxFiles: 20
    })
  ]
});

// Logger para auditoría
const auditLogger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.File({
      filename: join(logDir, 'edi-audit.log'),
      maxsize: 52428800, // 50MB
      maxFiles: 100,
      tailable: true
    })
  ]
});

// Clase wrapper para facilitar el uso
export class EDILogger {
  constructor(component = 'EDI_SYSTEM') {
    this.component = component;
    this.baseLogger = logger;
    this.documentLogger = ediDocumentLogger;
    this.transactionLogger = transactionLogger;
    this.auditLogger = auditLogger;
  }

  // Logging general
  info(message, meta = {}) {
    this.baseLogger.info(message, { component: this.component, ...meta });
  }

  warn(message, meta = {}) {
    this.baseLogger.warn(message, { component: this.component, ...meta });
  }

  error(message, error = null, meta = {}) {
    const errorMeta = error ? { error: error.message, stack: error.stack } : {};
    this.baseLogger.error(message, { component: this.component, ...errorMeta, ...meta });
  }

  debug(message, meta = {}) {
    this.baseLogger.debug(message, { component: this.component, ...meta });
  }

  // Logging específico de documentos
  documentInfo(documentId, message, meta = {}) {
    this.documentLogger.info(message, { 
      documentId, 
      component: this.component, 
      ...meta 
    });
  }

  documentError(documentId, message, error = null, meta = {}) {
    const errorMeta = error ? { error: error.message, stack: error.stack } : {};
    this.documentLogger.error(message, { 
      documentId, 
      component: this.component, 
      ...errorMeta, 
      ...meta 
    });
  }

  documentWarn(documentId, message, meta = {}) {
    this.documentLogger.warn(message, { 
      documentId, 
      component: this.component, 
      ...meta 
    });
  }

  // Logging de transacciones
  transactionStart(transactionId, documentId, type, meta = {}) {
    this.transactionLogger.info('Transaction started', {
      transactionId,
      documentId,
      type,
      component: this.component,
      ...meta
    });
  }

  transactionComplete(transactionId, documentId, status, meta = {}) {
    this.transactionLogger.info('Transaction completed', {
      transactionId,
      documentId,
      status,
      component: this.component,
      ...meta
    });
  }

  transactionError(transactionId, documentId, error, meta = {}) {
    this.transactionLogger.error('Transaction failed', {
      transactionId,
      documentId,
      error: error.message,
      stack: error.stack,
      component: this.component,
      ...meta
    });
  }

  // Logging de auditoría
  audit(userId, action, resource, result = 'success', meta = {}) {
    this.auditLogger.info('Audit log', {
      userId,
      action,
      resource,
      result,
      component: this.component,
      timestamp: new Date().toISOString(),
      ...meta
    });
  }

  // Logging de performance
  performance(operation, duration, meta = {}) {
    this.info(`Performance: ${operation} took ${duration}ms`, {
      operation,
      duration,
      ...meta
    });
  }

  // Logging de métricas
  metric(name, value, unit = '', meta = {}) {
    this.info(`Metric: ${name} = ${value} ${unit}`, {
      metricName: name,
      metricValue: value,
      metricUnit: unit,
      ...meta
    });
  }

  // Logging contextual
  context(contextId, message, level = 'info', meta = {}) {
    const logMethod = this[level] || this.info;
    logMethod.call(this, `[Context: ${contextId}] ${message}`, { contextId, ...meta });
  }

  // Logging de validación
  validationError(documentId, errors, meta = {}) {
    this.documentError(documentId, 'Validation failed', null, {
      validationErrors: errors,
      ...meta
    });
  }

  validationWarning(documentId, warnings, meta = {}) {
    this.documentWarn(documentId, 'Validation warnings', {
      validationWarnings: warnings,
      ...meta
    });
  }

  validationSuccess(documentId, meta = {}) {
    this.documentInfo(documentId, 'Validation successful', meta);
  }

  // Logging de partner
  partnerActivity(partnerId, activity, meta = {}) {
    this.info(`Partner ${partnerId}: ${activity}`, {
      partnerId,
      activity,
      component: this.component,
      ...meta
    });
  }

  partnerError(partnerId, message, error, meta = {}) {
    this.error(`Partner ${partnerId}: ${message}`, error, {
      partnerId,
      component: this.component,
      ...meta
    });
  }

  // Logging de protocolo
  protocolActivity(protocol, documentType, activity, meta = {}) {
    this.info(`Protocol ${protocol} (${documentType}): ${activity}`, {
      protocol,
      documentType,
      activity,
      component: this.component,
      ...meta
    });
  }

  protocolError(protocol, documentType, message, error, meta = {}) {
    this.error(`Protocol ${protocol} (${documentType}): ${message}`, error, {
      protocol,
      documentType,
      component: this.component,
      ...meta
    });
  }

  // Logging de cola
  queueActivity(jobType, jobId, activity, meta = {}) {
    this.info(`Queue ${jobType} (${jobId}): ${activity}`, {
      jobType,
      jobId,
      activity,
      component: this.component,
      ...meta
    });
  }

  queueError(jobType, jobId, message, error, meta = {}) {
    this.error(`Queue ${jobType} (${jobId}): ${message}`, error, {
      jobType,
      jobId,
      component: this.component,
      ...meta
    });
  }

  // Crear logger hijo con contexto
  child(context) {
    const childLogger = new EDILogger(`${this.component}:${context}`);
    return childLogger;
  }

  // Obtener estadísticas de logs
  getStats() {
    return {
      component: this.component,
      level: this.baseLogger.level,
      transports: this.baseLogger.transports.length,
      timestamp: new Date().toISOString()
    };
  }

  // Cerrar logger
  close() {
    this.baseLogger.end();
    this.documentLogger.end();
    this.transactionLogger.end();
    this.auditLogger.end();
  }
}

// Crear logger global
export const globalLogger = new EDILogger('EDI_SYSTEM');

// Wrapper para logging estructurado
export class StructuredLogger {
  constructor(logger) {
    this.logger = logger;
  }

  createLogEntry(level, message, context = {}) {
    return {
      timestamp: new Date().toISOString(),
      level,
      message,
      context,
      component: 'EDI_SYSTEM'
    };
  }

  log(level, message, context = {}) {
    const logEntry = this.createLogEntry(level, message, context);
    
    switch (level) {
      case 'error':
        this.logger.error(message, context);
        break;
      case 'warn':
        this.logger.warn(message, context);
        break;
      case 'info':
        this.logger.info(message, context);
        break;
      case 'debug':
        this.logger.debug(message, context);
        break;
      default:
        this.logger.info(message, context);
    }
    
    return logEntry;
  }

  info(message, context = {}) {
    return this.log('info', message, context);
  }

  warn(message, context = {}) {
    return this.log('warn', message, context);
  }

  error(message, context = {}) {
    return this.log('error', message, context);
  }

  debug(message, context = {}) {
    return this.log('debug', message, context);
  }
}

// Funciones utilitarias
export const logUtils = {
  // Extraer información relevante de errores
  extractErrorInfo(error) {
    return {
      name: error.name,
      message: error.message,
      stack: error.stack,
      code: error.code
    };
  },

  // Formatear mensaje de log para EDI
  formatEDIMessage(type, action, data) {
    return `[EDI:${type}] ${action} - ${JSON.stringify(data)}`;
  },

  // Crear contexto de log
  createLogContext(requestId, userId, partnerId, documentId) {
    return {
      requestId,
      userId,
      partnerId,
      documentId,
      timestamp: new Date().toISOString()
    };
  },

  // Sanitizar datos sensibles para logs
  sanitizeForLog(data) {
    const sanitized = JSON.parse(JSON.stringify(data));
    
    // Lista de campos sensibles
    const sensitiveFields = [
      'password', 'token', 'secret', 'key', 'private',
      'ssn', 'credit_card', 'account_number'
    ];

    const sanitize = (obj) => {
      if (typeof obj === 'object' && obj !== null) {
        for (const key in obj) {
          if (sensitiveFields.some(field => key.toLowerCase().includes(field))) {
            obj[key] = '[REDACTED]';
          } else if (typeof obj[key] === 'object') {
            sanitize(obj[key]);
          }
        }
      }
    };

    sanitize(sanitized);
    return sanitized;
  }
};

// Exportar logger por defecto
export { logger };

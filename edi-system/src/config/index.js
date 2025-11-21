import dotenv from 'dotenv';

dotenv.config();

export const config = {
  // Servidor
  server: {
    port: parseInt(process.env.PORT) || 3000,
    host: process.env.HOST || 'localhost',
    env: process.env.NODE_ENV || 'development'
  },

  // Base de datos
  database: {
    url: process.env.DATABASE_URL,
    host: process.env.DB_HOST || 'localhost',
    port: parseInt(process.env.DB_PORT) || 5432,
    name: process.env.DB_NAME || 'edi_system',
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    dialect: 'postgres',
    logging: process.env.NODE_ENV === 'development'
  },

  // Supabase
  supabase: {
    url: process.env.SUPABASE_URL,
    anonKey: process.env.SUPABASE_ANON_KEY,
    serviceKey: process.env.SUPABASE_SERVICE_ROLE_KEY
  },

  // JWT
  jwt: {
    secret: process.env.JWT_SECRET || 'edi-system-secret-key',
    expiresIn: process.env.JWT_EXPIRES_IN || '24h'
  },

  // Redis
  redis: {
    url: process.env.REDIS_URL,
    host: process.env.REDIS_HOST || 'localhost',
    port: parseInt(process.env.REDIS_PORT) || 6379
  },

  // EDI Configuration
  edi: {
    defaultProtocols: (process.env.EDI_DEFAULT_PROTOCOLS || 'edifact,x12,json,xml').split(','),
    strictValidation: process.env.EDI_VALIDATION_STRICT === 'true',
    processingTimeout: parseInt(process.env.EDI_PROCESSING_TIMEOUT) || 30000,
    maxFileSize: parseInt(process.env.EDI_MAX_FILE_SIZE) || 10485760,
    batchSize: 100
  },

  // Partners
  partners: {
    maxPartners: parseInt(process.env.MAX_PARTNERS) || 100,
    defaultTimeout: parseInt(process.env.DEFAULT_PARTNER_TIMEOUT) || 60
  },

  // Email
  email: {
    smtp: {
      host: process.env.SMTP_HOST,
      port: parseInt(process.env.SMTP_PORT) || 587,
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
      secure: false
    },
    from: process.env.SMTP_FROM || 'edi-system@empresa.com'
  },

  // Logs
  logging: {
    level: process.env.LOG_LEVEL || 'info',
    file: process.env.LOG_FILE || 'logs/edi-system.log'
  },

  // Archivos
  files: {
    uploadDir: process.env.UPLOAD_DIR || 'uploads',
    maxSize: parseInt(process.env.MAX_FILE_SIZE_MB) || 10 * 1024 * 1024
  },

  // Health Check
  health: {
    interval: parseInt(process.env.HEALTH_CHECK_INTERVAL) || 30000
  }
};

// Validar configuración requerida
export function validateConfig() {
  const required = ['jwt.secret', 'database.url'];
  
  for (const key of required) {
    const value = key.split('.').reduce((obj, k) => obj?.[k], config);
    if (!value) {
      throw new Error(`Configuración requerida faltante: ${key}`);
    }
  }
  
  return true;
}

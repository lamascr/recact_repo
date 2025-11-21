// API Endpoints
export const API_ENDPOINTS = {
  AUTH: '/auth',
  VALVES: '/valves',
  INVENTORY: '/inventory',
  REPORTS: '/reports',
  USERS: '/users',
  NOTIFICATIONS: '/notifications',
} as const;

// Storage Keys
export const STORAGE_KEYS = {
  USER_TOKEN: 'user_token',
  USER_PROFILE: 'user_profile',
  APP_SETTINGS: 'app_settings',
  OFFLINE_DATA: 'offline_data',
  LAST_SYNC: 'last_sync',
} as const;

// Validation Rules
export const VALIDATION = {
  PASSWORD_MIN_LENGTH: 8,
  EMAIL_REGEX: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE_REGEX: /^\+?[\d\s\-\(\)]{10,}$/,
  VALVE_CODE_REGEX: /^[A-Z0-9\-]{3,20}$/,
} as const;

// App Configuration
export const APP_CONFIG = {
  NAME: 'ValveInventoryMobile',
  VERSION: '1.0.0',
  BUILD_NUMBER: '1',
  SUPPORT_EMAIL: 'soporte@valveinventory.com',
  SUPPORT_PHONE: '+1-800-VALVE-APP',
  WEBSITE: 'https://valveinventory.com',
} as const;

// Feature Flags
export const FEATURES = {
  OFFLINE_MODE: true,
  BARCODE_SCANNER: true,
  QR_CODE_SCANNER: true,
  PUSH_NOTIFICATIONS: true,
  BIOMETRIC_AUTH: true,
  ANALYTICS: true,
  CRASH_REPORTING: true,
  DARK_MODE: true,
} as const;

// Sync Configuration
export const SYNC_CONFIG = {
  AUTO_SYNC_INTERVAL: 5 * 60 * 1000, // 5 minutes
  MAX_OFFLINE_RECORDS: 1000,
  SYNC_TIMEOUT: 30000, // 30 seconds
} as const;

// Camera Configuration
export const CAMERA_CONFIG = {
  QUALITY: 0.8,
  MAX_WIDTH: 1920,
  MAX_HEIGHT: 1080,
  BARCODE_TYPES: ['qr', 'code128', 'code39', 'ean13', 'upc_a'],
} as const;

// Notification Channels
export const NOTIFICATION_CHANNELS = {
  INVENTORY_ALERTS: 'inventory_alerts',
  MAINTENANCE_REMINDERS: 'maintenance_reminders',
  SYSTEM_NOTIFICATIONS: 'system_notifications',
} as const;

// Date Formats
export const DATE_FORMATS = {
  DISPLAY: 'DD/MM/YYYY',
  DISPLAY_WITH_TIME: 'DD/MM/YYYY HH:mm',
  API: 'YYYY-MM-DD',
  API_WITH_TIME: 'YYYY-MM-DD HH:mm:ss',
  SHORT: 'DD/MM',
} as const;

// Error Messages
export const ERROR_MESSAGES = {
  NETWORK_ERROR: 'Error de conexión. Verifica tu conexión a internet.',
  AUTH_FAILED: 'Error de autenticación. Verifica tus credenciales.',
  VALVE_NOT_FOUND: 'Válvula no encontrada.',
  INVALID_DATA: 'Datos inválidos.',
  UNKNOWN_ERROR: 'Ha ocurrido un error inesperado.',
  SYNC_FAILED: 'Error al sincronizar datos.',
  CAMERA_PERMISSION_DENIED: 'Permiso de cámara denegado.',
  STORAGE_FULL: 'Almacenamiento lleno.',
} as const;

// Success Messages
export const SUCCESS_MESSAGES = {
  LOGIN_SUCCESS: 'Inicio de sesión exitoso.',
  LOGOUT_SUCCESS: 'Sesión cerrada correctamente.',
  DATA_SAVED: 'Datos guardados correctamente.',
  SYNC_SUCCESS: 'Sincronización completada.',
  PASSWORD_CHANGED: 'Contraseña cambiada exitosamente.',
} as const;

// Valve Status
export const VALVE_STATUS = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  MAINTENANCE: 'maintenance',
  WARNING: 'warning',
  CRITICAL: 'critical',
} as const;

export const VALVE_STATUS_LABELS = {
  [VALVE_STATUS.ACTIVE]: 'Activa',
  [VALVE_STATUS.INACTIVE]: 'Inactiva',
  [VALVE_STATUS.MAINTENANCE]: 'Mantenimiento',
  [VALVE_STATUS.WARNING]: 'Advertencia',
  [VALVE_STATUS.CRITICAL]: 'Crítico',
} as const;
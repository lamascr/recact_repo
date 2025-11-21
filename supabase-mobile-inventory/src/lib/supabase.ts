import { createClient, SupabaseClient } from '@supabase/supabase-js';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { Database } from '../types/supabase';

// Configuración de Supabase
const SUPABASE_URL = process.env.EXPO_PUBLIC_SUPABASE_URL || 'https://your-project.supabase.co';
const SUPABASE_ANON_KEY = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY || 'your-anon-key';

// Configuración de cliente móvil
const supabaseConfig = {
  auth: {
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    storage: AsyncStorage,
    flowType: 'pkce',
  },
  db: {
    schema: 'public',
  },
  global: {
    headers: {
      'x-application-name': 'inventory-mobile',
    },
  },
  realtime: {
    params: {
      eventsPerSecond: 10,
    },
  },
};

// Cliente de Supabase para móvil
export const supabase = createClient<Database>(
  SUPABASE_URL,
  SUPABASE_ANON_KEY,
  supabaseConfig
);

// Utilidades de configuración
export const getSupabaseConfig = () => ({
  url: SUPABASE_URL,
  anonKey: SUPABASE_ANON_KEY,
  config: supabaseConfig,
});

// Configuración de Edge Functions
export const EDGE_FUNCTIONS = {
  // Análisis predictivo
  PREDICTIVE_ANALYTICS: 'predictive-alert-analysis',
  ADVANCED_ANALYTICS: 'advanced-analytics',
  
  // Alertas y notificaciones
  ALERT_AUTOMATION: 'alert-automation',
  STOCK_ALERT_PROCESSOR: 'stock-alert-processor',
  NOTIFICATION_MANAGER: 'notification-manager',
  SEND_ALERT: 'send-alert',
  
  // Reportes
  GENERATE_REPORT: 'generate-report',
  ADVANCED_REPORT: 'generate-advanced-report',
  VALVE_REPORT: 'valve-report-generator',
  
  // Búsqueda inteligente
  INTELLIGENT_SEARCH: 'intelligent-search',
  VOICE_SEARCH: 'voice-search-processing',
  SUGGEST_COMPLETIONS: 'suggest-completions',
  
  // Utilidades
  BARCODE_GENERATOR: 'barcode-generator',
  GENERATE_QR_CODE: 'generate-qr-code',
  CALCULATE_STATS: 'calculate-stats',
  CALCULATE_VALVE_STATS: 'calculate-valve-stats',
  
  // Gestión de usuarios
  MANAGE_USERS: 'manage-users',
  CREATE_ADMIN_USER: 'create-admin-user',
  
  // Integración
  NAVISON_SYNC: 'navison-sync',
  SYNC_NAVISION: 'sync-navision',
  CHECK_LICENSE: 'check-license',
};

// Configuración de tablas críticas para sincronización offline
export const OFFLINE_SYNC_TABLES = [
  'products',
  'inventory_stock',
  'inventory_movements',
  'categories',
  'alerts',
  'notifications',
  'user_profiles',
  'valve_products',
  'predictions',
];

// Configuración de real-time subscriptions
export const REALTIME_CHANNELS = {
  PRODUCTS: 'products',
  INVENTORY: 'inventory_stock',
  ALERTS: 'alerts',
  NOTIFICATIONS: 'notifications',
  MOVEMENTS: 'inventory_movements',
  PREDICTIONS: 'predictions',
};

// Configuración de almacenamiento local
export const STORAGE_KEYS = {
  SESSION: 'supabase_session',
  OFFLINE_CHANGES: 'offline_changes',
  SYNC_STATUS: 'sync_status',
  USER_PREFERENCES: 'user_preferences',
  DEVICE_INFO: 'device_info',
};

// Configuración de red
export const NETWORK_CONFIG = {
  RETRY_ATTEMPTS: 3,
  RETRY_DELAY: 1000,
  REQUEST_TIMEOUT: 30000,
  BATCH_SIZE: 50,
};

export default supabase;
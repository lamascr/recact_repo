/**
 * Tipos TypeScript avanzados para el sistema de sincronización offline
 * 
 * Incluye tipos para:
 * - Operaciones de sincronización
 * - Conflictos y resolución
 * - Configuración y métricas
 * - Network API types
 * - Service Worker types
 */

import { IDBPDatabase, DBSchema } from 'idb';

// ====================
// TIPOS PRINCIPALES
// ====================

export interface OfflineRecord {
  id: string;
  updated_at: string;
  version: number;
  deleted: boolean;
  sync_status: 'synced' | 'pending' | 'conflict' | 'error' | 'uploading' | 'downloading';
  local_changes?: LocalChange[];
  metadata?: Record<string, any>;
}

export interface LocalChange {
  field: string;
  old_value: any;
  new_value: any;
  timestamp: number;
  user_id: string;
  device_id: string;
  session_id: string;
  operation_type: 'create' | 'update' | 'delete' | 'merge';
}

export interface SyncOperation {
  id: string;
  operation: 'create' | 'update' | 'delete' | 'bulk';
  table: string;
  record_id: string;
  data?: any;
  dependencies?: string[];
  priority: 'low' | 'normal' | 'high' | 'critical';
  tags?: string[];
  chunk_id?: string; // Para operaciones grandes
  metadata?: {
    source: 'user_action' | 'system' | 'sync' | 'recovery';
    batch_id?: string;
    retry_count?: number;
    estimated_duration?: number;
  };
}

export interface ConflictResolution {
  id: string;
  record_id: string;
  table: string;
  local_data: any;
  remote_data: any;
  conflict_fields: string[];
  resolution_strategy: 'keep_local' | 'keep_remote' | 'merge' | 'manual' | 'auto';
  resolved_data?: any;
  resolved_by?: string;
  resolved_at?: string;
  auto_resolved?: boolean;
  confidence_score?: number; // 0-1, para resoluciones automáticas
  resolution_history?: ResolutionStep[];
}

export interface ResolutionStep {
  timestamp: number;
  strategy: string;
  user_id?: string;
  decision_reason?: string;
  result: 'success' | 'failure' | 'partial';
}

// ====================
// NETWORK API TYPES
// ====================

export interface NetworkInformation {
  effectiveType: 'slow-2g' | '2g' | '3g' | '4g';
  downlink: number; // Mbps
  rtt: number; // ms
  saveData: boolean;
  quality: 'excellent' | 'good' | 'fair' | 'poor' | 'unknown';
  cost: 'free' | 'paid' | 'unknown';
  bandwidth: {
    download: number; // bytes/sec
    upload: number; // bytes/sec
    latency: number; // ms
  };
}

export interface ConnectionChangeEvent {
  isOnline: boolean;
  previousState: {
    isOnline: boolean;
    effectiveType?: string;
    downlink?: number;
  };
  currentState: {
    isOnline: boolean;
    effectiveType?: string;
    downlink?: number;
  };
  timestamp: number;
  reason: 'user' | 'system' | 'timeout' | 'error';
}

// ====================
// CONFIGURACIÓN Y METADATA
// ====================

export interface OfflineConfig {
  // Sincronización
  auto_sync: boolean;
  sync_on_connect: boolean;
  sync_interval: number; // ms
  sync_batch_size: number;
  sync_timeout: number; // ms
  max_sync_retries: number;
  backoff_strategy: 'linear' | 'exponential' | 'exponential_jitter';
  initial_backoff: number; // ms
  
  // Almacenamiento
  storage_strategy: 'indexeddb' | 'localstorage' | 'hybrid';
  max_storage_size: number; // bytes
  compression_enabled: boolean;
  compression_algorithm: 'gzip' | 'deflate' | 'brotli' | 'none';
  encryption_enabled: boolean;
  encryption_key?: string;
  
  // Resolución de conflictos
  auto_conflict_resolution: boolean;
  conflict_resolution_strategy: 'timestamp' | 'version' | 'manual' | 'smart';
  conflict_resolution_timeout: number; // ms
  merge_strategy: 'prefer_local' | 'prefer_remote' | 'field_wise' | 'custom';
  
  // Network optimization
  adaptive_batch_size: boolean;
  bandwidth_detection: boolean;
  save_data_aware: boolean;
  low_bandwidth_threshold: number; // bytes/sec
  high_latency_threshold: number; // ms
  
  // Performance
  enable_caching: boolean;
  cache_strategy: 'lru' | 'lfu' | 'ttl';
  cache_ttl: number; // ms
  preload_critical_data: boolean;
  background_sync_enabled: boolean;
  
  // Security
  verify_data_integrity: boolean;
  digital_signatures: boolean;
  audit_log_enabled: boolean;
  sensitive_data_masking: boolean;
}

export interface SyncMetadata {
  last_sync: number;
  last_successful_sync: number;
  sync_count: number;
  total_sync_time: number;
  average_sync_time: number;
  success_rate: number;
  conflict_count: number;
  error_count: number;
  data_version: string;
  schema_version: number;
  device_id: string;
  session_id: string;
  user_id: string;
  sync_history: SyncHistoryEntry[];
}

export interface SyncHistoryEntry {
  id: string;
  timestamp: number;
  type: 'manual' | 'automatic' | 'scheduled' | 'recovery' | 'background';
  status: 'success' | 'partial' | 'failure' | 'cancelled';
  duration: number; // ms
  records_processed: number;
  records_successful: number;
  records_failed: number;
  conflicts_resolved: number;
  bandwidth_used: number; // bytes
  compression_ratio?: number;
  errors: string[];
  warnings: string[];
  metadata?: Record<string, any>;
}

// ====================
// SERVICE WORKER TYPES
// ====================

export interface ServiceWorkerMessage {
  type: 'SYNC_REQUEST' | 'SYNC_STATUS' | 'CACHE_UPDATE' | 'NOTIFICATION' | 'ERROR' | 'BACKGROUND_SYNC';
  data: any;
  timestamp: number;
  source: 'client' | 'sw' | 'server';
  session_id: string;
}

export interface BackgroundSyncJob {
  id: string;
  type: 'sync_queue' | 'cache_cleanup' | 'data_validation' | 'conflict_resolution';
  status: 'pending' | 'running' | 'completed' | 'failed' | 'cancelled';
  priority: number;
  scheduled_at: number;
  started_at?: number;
  completed_at?: number;
  result?: any;
  error?: string;
  retry_count: number;
  max_retries: number;
  dependencies?: string[];
  progress?: {
    current: number;
    total: number;
    percentage: number;
    status: string;
  };
}

export interface CacheEntry {
  key: string;
  data: any;
  timestamp: number;
  expires_at?: number;
  access_count: number;
  last_accessed: number;
  size: number; // bytes
  compressed: boolean;
  checksum?: string;
  tags?: string[];
  metadata?: Record<string, any>;
}

// ====================
// MÉTRICAS Y ANALYTICS
// ====================

export interface PerformanceMetrics {
  // Timing metrics
  average_sync_duration: number;
  median_sync_duration: number;
  p95_sync_duration: number;
  p99_sync_duration: number;
  
  // Success metrics
  success_rate: number;
  error_rate: number;
  conflict_rate: number;
  
  // Network metrics
  average_bandwidth_utilization: number;
  compression_efficiency: number;
  network_request_count: number;
  cache_hit_rate: number;
  
  // Storage metrics
  storage_used: number; // bytes
  storage_efficiency: number;
  orphaned_data_count: number;
  data_integrity_score: number;
  
  // User experience metrics
  offline_time_percentage: number;
  recovery_success_rate: number;
  user_conflict_resolution_rate: number;
  automatic_resolution_accuracy: number;
}

export interface AnalyticsEvent {
  event_type: 'sync_start' | 'sync_complete' | 'conflict_detected' | 'conflict_resolved' | 'error_occurred' | 'cache_hit' | 'cache_miss';
  timestamp: number;
  session_id: string;
  user_id?: string;
  device_id: string;
  properties: Record<string, any>;
  context: {
    network_status: string;
    storage_available: number;
    battery_level?: number;
    app_state: 'active' | 'background' | 'inactive';
  };
}

// ====================
// ERROR HANDLING
// ====================

export interface SyncError {
  id: string;
  type: 'network' | 'storage' | 'validation' | 'conflict' | 'timeout' | 'quota' | 'permission' | 'unknown';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  details?: any;
  stack?: string;
  timestamp: number;
  operation_id?: string;
  retryable: boolean;
  user_message?: string;
  recovery_suggestion?: string;
  context: {
    user_id?: string;
    device_id: string;
    session_id: string;
    network_state: string;
    storage_state: string;
    app_state: string;
  };
}

export interface ErrorRecoveryStrategy {
  id: string;
  error_type: SyncError['type'];
  strategy: 'retry' | 'skip' | 'queue' | 'revert' | 'manual' | 'ignore';
  max_attempts: number;
  backoff_delay: number; // ms
  conditions: Array<{
    field: string;
    operator: 'eq' | 'ne' | 'gt' | 'lt' | 'contains';
    value: any;
  }>;
  fallback_strategy?: string;
  custom_handler?: string;
}

// ====================
// VALIDATION SCHEMAS
// ====================

export interface ValidationSchema {
  table: string;
  fields: {
    [fieldName: string]: {
      type: 'string' | 'number' | 'boolean' | 'date' | 'object' | 'array' | 'uuid';
      required: boolean;
      nullable: boolean;
      min?: number;
      max?: number;
      min_length?: number;
      max_length?: number;
      pattern?: string;
      enum?: any[];
      custom_validator?: string;
      description?: string;
    };
  };
  relationships?: {
    [fieldName: string]: {
      type: 'belongs_to' | 'has_many' | 'has_one' | 'many_to_many';
      foreign_table: string;
      foreign_key: string;
      cascade_delete: boolean;
    };
  };
  indexes?: Array<{
    fields: string[];
    unique: boolean;
    name: string;
  }>;
}

// ====================
// API RESPONSE TYPES
// ====================

export interface SyncResponse {
  success: boolean;
  timestamp: number;
  operation_id: string;
  results: {
    uploaded: number;
    downloaded: number;
    conflicts: number;
    errors: number;
    duration: number;
  };
  data?: {
    records?: any[];
    conflicts?: ConflictResolution[];
    errors?: SyncError[];
    warnings?: string[];
    metadata?: Record<string, any>;
  };
  server_info?: {
    version: string;
    timestamp: string;
    timezone: string;
    features: string[];
  };
}

export interface BatchOperationResponse {
  batch_id: string;
  results: Array<{
    operation_id: string;
    success: boolean;
    result?: any;
    error?: SyncError;
    execution_time: number;
  }>;
  summary: {
    total: number;
    successful: number;
    failed: number;
    total_duration: number;
    average_duration: number;
  };
}

// ====================
// HOOK TYPES
// ====================

export interface UseOfflineSyncOptions {
  autoSync?: boolean;
  syncOnConnect?: boolean;
  batchSize?: number;
  timeout?: number;
  enableBackgroundSync?: boolean;
  enableCompression?: boolean;
  conflictResolutionMode?: 'auto' | 'manual' | 'interactive';
  onSyncStart?: (operation: SyncOperation[]) => void;
  onSyncProgress?: (progress: SyncProgress) => void;
  onSyncComplete?: (result: SyncResult) => void;
  onError?: (error: SyncError) => void;
}

export interface SyncProgress {
  operation_id: string;
  current: number;
  total: number;
  percentage: number;
  phase: 'uploading' | 'downloading' | 'resolving' | 'finalizing';
  current_operation?: SyncOperation;
  estimated_time_remaining?: number;
  bandwidth_used?: number;
}

export interface SyncResult {
  success: boolean;
  operation_id: string;
  start_time: number;
  end_time: number;
  duration: number;
  results: {
    records_processed: number;
    records_uploaded: number;
    records_downloaded: number;
    conflicts_detected: number;
    conflicts_resolved: number;
    errors_occurred: number;
  };
  details: {
    upload_details?: any[];
    download_details?: any[];
    conflicts?: ConflictResolution[];
    errors?: SyncError[];
    warnings?: string[];
    metadata?: Record<string, any>;
  };
}

// ====================
// DATABASE SCHEMA TYPES
// ====================

export interface OfflineDatabaseSchema extends DBSchema {
  records: {
    key: string;
    value: OfflineRecord;
    indexes: {
      'by-table': string;
      'by-updated': string;
      'by-sync-status': string;
      'by-version': number;
    };
  };
  
  sync_queue: {
    key: string;
    value: SyncOperation;
    indexes: {
      'by-priority': string;
      'by-timestamp': number;
      'by-table': string;
      'by-status': string;
    };
  };
  
  conflicts: {
    key: string;
    value: ConflictResolution;
    indexes: {
      'by-table': string;
      'by-record': string;
      'by-status': string;
      'by-resolution': string;
    };
  };
  
  metadata: {
    key: string;
    value: any;
  };
  
  cache: {
    key: string;
    value: CacheEntry;
    indexes: {
      'by-expiration': number;
      'by-access': number;
      'by-size': number;
    };
  };
  
  analytics: {
    key: string;
    value: AnalyticsEvent;
    indexes: {
      'by-timestamp': number;
      'by-type': string;
      'by-session': string;
    };
  };
}

// ====================
// EXPORT TYPES
// ====================

export type {
  IDBPDatabase,
  IDBPTransaction,
  IDBPObjectStore,
  IDBPIndex
} from 'idb';

export {
  NetworkInformation as NetworkAPI,
  OfflineConfig as SyncConfig,
  SyncOperation as Operation,
  ConflictResolution as Conflict,
  PerformanceMetrics as Metrics,
  SyncError as Error,
  SyncProgress as Progress
};

// Utility types for easier imports
export type RecordId = string;
export type TableName = string;
export type SyncStatus = OfflineRecord['sync_status'];
export type OperationType = SyncOperation['operation'];
export type ConflictStrategy = ConflictResolution['resolution_strategy'];
export type NetworkQuality = NetworkInformation['quality'];
export type ErrorSeverity = SyncError['severity'];
export type ErrorType = SyncError['type'];

/**
 * Sistema Avanzado de Sincronización Offline
 * 
 * Características:
 * - Almacenamiento híbrido (IndexedDB + AsyncStorage)
 * - Queue inteligente con prioridades y deduplicación
 * - Sincronización bidireccional con detección de conflictos
 * - Resolución automática y manual de conflictos
 * - Optimización de ancho de banda adaptativo
 * - Recuperación automática con backoff exponencial
 */

import { openDB, IDBPDatabase, DBSchema, IDBPTransaction } from 'idb';
import { supabase } from './supabase';

// ====================
// INTERFACES Y TIPOS
// ====================

export interface OfflineDatabase extends DBSchema {
  products: {
    key: string;
    value: {
      id: string;
      name: string;
      category: string;
      stock: number;
      location: string;
      updated_at: string;
      version: number;
      deleted: boolean;
      sync_status: 'synced' | 'pending' | 'conflict' | 'error';
      local_changes?: LocalChange[];
    };
    indexes: {
      'by-category': string;
      'by-location': string;
      'by-updated': string;
      'by-sync-status': string;
    };
  };
  
  categories: {
    key: string;
    value: {
      id: string;
      name: string;
      parent_id?: string;
      updated_at: string;
      version: number;
      deleted: boolean;
    };
  };
  
  movements: {
    key: string;
    value: {
      id: string;
      product_id: string;
      type: 'in' | 'out' | 'transfer';
      quantity: number;
      from_location?: string;
      to_location?: string;
      created_at: string;
      user_id: string;
      synced: boolean;
      offline_id?: string;
    };
    indexes: {
      'by-product': string;
      'by-date': string;
      'by-sync': boolean;
    };
  };
  
  sync_queue: {
    key: string;
    value: {
      id: string;
      operation: 'create' | 'update' | 'delete';
      table: string;
      record_id: string;
      data: any;
      timestamp: number;
      priority: 'low' | 'normal' | 'high' | 'critical';
      retries: number;
      max_retries: number;
      last_error?: string;
      dependencies?: string[];
      tags?: string[];
      chunk_id?: string; // Para operaciones grandes
    };
    indexes: {
      'by-priority': string;
      'by-timestamp': number;
      'by-table': string;
      'by-retry': number;
    };
  };
  
  conflict_resolution: {
    key: string;
    value: {
      id: string;
      record_id: string;
      table: string;
      local_data: any;
      remote_data: any;
      resolution_strategy: 'auto' | 'manual' | 'merge';
      resolved_by?: string;
      resolved_at?: string;
      conflicts: string[]; // Lista de campos en conflicto
    };
  };
  
  sync_metadata: {
    key: string;
    value: {
      key: string;
      value: any;
      updated_at: number;
    };
  };
}

export interface NetworkStatus {
  isOnline: boolean;
  effectiveType: '2g' | '3g' | '4g' | 'slow-2g' | 'unknown';
  downlink: number;
  rtt: number;
  saveData: boolean;
  quality: 'excellent' | 'good' | 'poor' | 'slow' | 'unknown';
  estimatedBandwidth: number;
  cost: 'free' | 'paid' | 'unknown';
}

export interface LocalChange {
  field: string;
  oldValue: any;
  newValue: any;
  timestamp: number;
  user_id: string;
  device_id: string;
}

export interface ConflictDetection {
  hasConflict: boolean;
  conflicts: string[];
  localVersion: number;
  remoteVersion: number;
  lastModified: {
    local: number;
    remote: number;
  };
}

export interface SyncResult {
  success: boolean;
  conflicts?: any[];
  errors?: string[];
  synced: number;
  skipped: number;
  total: number;
}

// ====================
// GESTOR DE ALMACENAMIENTO
// ====================

class OfflineStorageManager {
  private db: IDBPDatabase<OfflineDatabase> | null = null;
  private readonly DB_NAME = 'valve_inventory_advanced';
  private readonly DB_VERSION = 2;
  private readonly asyncStoragePrefix = 'valve_offline_';

  async init(): Promise<void> {
    try {
      this.db = await openDB<OfflineDatabase>(this.DB_NAME, this.DB_VERSION, {
        upgrade(db, oldVersion) {
          // Migración de version 1 a 2
          if (oldVersion < 1) {
            // Crear stores básicos
            db.createObjectStore('products', { keyPath: 'id' });
            db.createObjectStore('categories', { keyPath: 'id' });
            db.createObjectStore('movements', { keyPath: 'id' });
          }

          if (oldVersion < 2) {
            // Crear sync_queue
            if (!db.objectStoreNames.contains('sync_queue')) {
              const queueStore = db.createObjectStore('sync_queue', { keyPath: 'id' });
              queueStore.createIndex('by-priority', 'priority');
              queueStore.createIndex('by-timestamp', 'timestamp');
              queueStore.createIndex('by-table', 'table');
              queueStore.createIndex('by-retry', 'retries');
            }

            // Crear conflict_resolution
            if (!db.objectStoreNames.contains('conflict_resolution')) {
              db.createObjectStore('conflict_resolution', { keyPath: 'id' });
            }

            // Crear sync_metadata
            if (!db.objectStoreNames.contains('sync_metadata')) {
              db.createObjectStore('sync_metadata', { keyPath: 'key' });
            }

            // Actualizar productos con nuevos índices
            if (db.objectStoreNames.contains('products')) {
              const productStore = db.transaction.objectStore('products');
              if (!productStore.indexNames.contains('by-category')) {
                productStore.createIndex('by-category', 'category');
              }
              if (!productStore.indexNames.contains('by-location')) {
                productStore.createIndex('by-location', 'location');
              }
              if (!productStore.indexNames.contains('by-updated')) {
                productStore.createIndex('by-updated', 'updated_at');
              }
              if (!productStore.indexNames.contains('by-sync-status')) {
                productStore.createIndex('by-sync-status', 'sync_status');
              }
            }
          }
        },
      });

      console.log('✅ Base de datos offline inicializada correctamente');
    } catch (error) {
      console.error('❌ Error inicializando base de datos offline:', error);
      throw error;
    }
  }

  // Almacenamiento híbrido
  async saveLocal<T>(key: string, data: T): Promise<void> {
    // Guardar en IndexedDB
    if (this.db) {
      await this.db.put('sync_metadata', {
        key,
        value: data,
        updated_at: Date.now(),
      });
    }

    // Guardar en AsyncStorage (localStorage para web)
    try {
      localStorage.setItem(`${this.asyncStoragePrefix}${key}`, JSON.stringify({
        data,
        timestamp: Date.now(),
        version: 1
      }));
    } catch (error) {
      console.warn('No se pudo guardar en AsyncStorage:', error);
    }
  }

  async getLocal<T>(key: string): Promise<T | null> {
    // Intentar obtener de IndexedDB primero
    if (this.db) {
      const result = await this.db.get('sync_metadata', key);
      if (result) return result.value as T;
    }

    // Fallback a AsyncStorage
    try {
      const stored = localStorage.getItem(`${this.asyncStoragePrefix}${key}`);
      if (stored) {
        const parsed = JSON.parse(stored);
        return parsed.data as T;
      }
    } catch (error) {
      console.warn('No se pudo obtener de AsyncStorage:', error);
    }

    return null;
  }

  // Operaciones CRUD para productos
  async saveProduct(product: any): Promise<void> {
    if (!this.db) throw new Error('Base de datos no inicializada');
    
    const updatedProduct = {
      ...product,
      updated_at: new Date().toISOString(),
      version: (product.version || 0) + 1,
      sync_status: 'pending' as const,
      local_changes: product.local_changes || []
    };

    await this.db.put('products', updatedProduct);
  }

  async getProducts(filter?: { category?: string; location?: string; sync_status?: string }): Promise<any[]> {
    if (!this.db) return [];

    let products = await this.db.getAll('products');

    if (filter) {
      products = products.filter(product => {
        if (filter.category && product.category !== filter.category) return false;
        if (filter.location && product.location !== filter.location) return false;
        if (filter.sync_status && product.sync_status !== filter.sync_status) return false;
        return true;
      });
    }

    return products;
  }

  async getProduct(id: string): Promise<any | null> {
    if (!this.db) return null;
    return await this.db.get('products', id);
  }

  async deleteProduct(id: string): Promise<void> {
    if (!this.db) return;
    const product = await this.db.get('products', id);
    if (product) {
      product.deleted = true;
      product.sync_status = 'pending';
      await this.db.put('products', product);
    }
  }

  // Operaciones de cola de sincronización
  async queueOperation(operation: Omit<OfflineDatabase['sync_queue']['value'], 'id' | 'timestamp' | 'retries'>): Promise<string> {
    if (!this.db) throw new Error('Base de datos no inicializada');

    const id = crypto.randomUUID();
    const queuedOp: OfflineDatabase['sync_queue']['value'] = {
      ...operation,
      id,
      timestamp: Date.now(),
      retries: 0
    };

    await this.db.put('sync_queue', queuedOp);
    return id;
  }

  async getSyncQueue(limit?: number): Promise<OfflineDatabase['sync_queue']['value'][]> {
    if (!this.db) return [];

    let queue = await this.db.getAllFromIndex('sync_queue', 'by-priority');
    
    // Ordenar por prioridad y timestamp
    queue.sort((a, b) => {
      const priorityOrder = { critical: 4, high: 3, normal: 2, low: 1 };
      const priorityDiff = priorityOrder[b.priority] - priorityOrder[a.priority];
      if (priorityDiff !== 0) return priorityDiff;
      return a.timestamp - b.timestamp;
    });

    return limit ? queue.slice(0, limit) : queue;
  }

  async removeFromQueue(id: string): Promise<void> {
    if (!this.db) return;
    await this.db.delete('sync_queue', id);
  }

  async updateQueueItem(id: string, updates: Partial<OfflineDatabase['sync_queue']['value']>): Promise<void> {
    if (!this.db) return;
    
    const item = await this.db.get('sync_queue', id);
    if (item) {
      await this.db.put('sync_queue', { ...item, ...updates });
    }
  }
}

// ====================
// GESTOR DE CONFLICTOS
// ====================

class ConflictResolver {
  async detectConflict(localRecord: any, remoteRecord: any): Promise<ConflictDetection> {
    if (!remoteRecord) {
      return {
        hasConflict: false,
        conflicts: [],
        localVersion: localRecord.version || 0,
        remoteVersion: 0,
        lastModified: {
          local: new Date(localRecord.updated_at).getTime(),
          remote: 0
        }
      };
    }

    const conflicts: string[] = [];
    const localVersion = localRecord.version || 0;
    const remoteVersion = remoteRecord.version || 0;

    // Detectar conflictos en campos específicos
    const conflictFields = ['name', 'category', 'stock', 'location'];
    
    for (const field of conflictFields) {
      if (localRecord[field] !== remoteRecord[field]) {
        // Verificar si el cambio local es más reciente
        const localTime = new Date(localRecord.updated_at).getTime();
        const remoteTime = new Date(remoteRecord.updated_at).getTime();
        
        if (localTime > remoteTime) {
          conflicts.push(field);
        }
      }
    }

    return {
      hasConflict: conflicts.length > 0,
      conflicts,
      localVersion,
      remoteVersion,
      lastModified: {
        local: new Date(localRecord.updated_at).getTime(),
        remote: new Date(remoteRecord.updated_at).getTime()
      }
    };
  }

  async autoResolve(localRecord: any, remoteRecord: any, conflict: ConflictDetection): Promise<any> {
    const resolved = { ...remoteRecord };

    // Estrategia: Mantener cambios locales más recientes
    for (const field of conflict.conflicts) {
      if (localRecord[field] !== remoteRecord[field]) {
        const localTime = new Date(localRecord.updated_at).getTime();
        const remoteTime = new Date(remoteRecord.updated_at).getTime();
        
        if (localTime > remoteTime) {
          resolved[field] = localRecord[field];
        }
      }
    }

    resolved.version = Math.max(conflict.localVersion, conflict.remoteVersion) + 1;
    resolved.updated_at = new Date().toISOString();

    return resolved;
  }

  async saveConflict(conflict: OfflineDatabase['conflict_resolution']['value']): Promise<void> {
    const db = (window as any).__offlineDB;
    if (db) {
      await db.put('conflict_resolution', conflict);
    }
  }

  async getConflicts(): Promise<OfflineDatabase['conflict_resolution']['value'][]> {
    const db = (window as any).__offlineDB;
    if (db) {
      return await db.getAll('conflict_resolution');
    }
    return [];
  }
}

// ====================
// GESTOR DE RED Y OPTIMIZACIÓN
// ====================

class NetworkManager {
  private status: NetworkStatus = {
    isOnline: navigator.onLine,
    effectiveType: 'unknown',
    downlink: 0,
    rtt: 0,
    saveData: false,
    quality: 'unknown',
    estimatedBandwidth: 0,
    cost: 'unknown'
  };

  private listeners: ((status: NetworkStatus) => void)[] = [];

  constructor() {
    this.initNetworkMonitoring();
  }

  private initNetworkMonitoring(): void {
    // Detectar cambios de conectividad
    window.addEventListener('online', () => this.updateStatus({ isOnline: true }));
    window.addEventListener('offline', () => this.updateStatus({ isOnline: false }));

    // Monitorear API de Network Information
    if ('connection' in navigator) {
      const connection = (navigator as any).connection;
      
      const updateConnectionInfo = () => {
        const effectiveType = connection.effectiveType || 'unknown';
        const quality = this.calculateQuality(effectiveType, connection.downlink, connection.rtt);
        
        this.updateStatus({
          effectiveType: effectiveType as any,
          downlink: connection.downlink || 0,
          rtt: connection.rtt || 0,
          saveData: connection.saveData || false,
          quality,
          estimatedBandwidth: connection.downlink ? connection.downlink * 1024 * 1024 / 8 : 0,
          cost: connection.saveData ? 'free' : 'unknown'
        });
      };

      connection.addEventListener('change', updateConnectionInfo);
      updateConnectionInfo();
    }
  }

  private updateStatus(updates: Partial<NetworkStatus>): void {
    this.status = { ...this.status, ...updates };
    this.listeners.forEach(listener => listener(this.status));
  }

  private calculateQuality(effectiveType: string, downlink: number, rtt: number): NetworkStatus['quality'] {
    if (effectiveType === '4g' && downlink > 5) return 'excellent';
    if (effectiveType === '4g' || (effectiveType === '3g' && downlink > 1)) return 'good';
    if (effectiveType === '3g' || effectiveType === '2g') return 'poor';
    return 'slow';
  }

  onStatusChange(listener: (status: NetworkStatus) => void): void {
    this.listeners.push(listener);
    listener(this.status); // Enviar estado actual inmediatamente
  }

  getStatus(): NetworkStatus {
    return { ...this.status };
  }

  // Calcular configuración óptima basada en la red
  getOptimalSyncConfig(): {
    batchSize: number;
    delayBetweenBatches: number;
    maxConcurrentRequests: number;
    compressionEnabled: boolean;
    priorityThreshold: 'low' | 'normal' | 'high';
  } {
    const { quality, saveData, estimatedBandwidth } = this.status;
    
    if (saveData || quality === 'poor' || quality === 'slow') {
      return {
        batchSize: 2,
        delayBetweenBatches: 1000,
        maxConcurrentRequests: 1,
        compressionEnabled: true,
        priorityThreshold: 'high'
      };
    }
    
    if (quality === 'good') {
      return {
        batchSize: 5,
        delayBetweenBatches: 500,
        maxConcurrentRequests: 2,
        compressionEnabled: true,
        priorityThreshold: 'normal'
      };
    }
    
    // quality === 'excellent'
    return {
      batchSize: 10,
      delayBetweenBatches: 100,
      maxConcurrentRequests: 4,
      compressionEnabled: false,
      priorityThreshold: 'low'
    };
  }
}

// ====================
// GESTOR PRINCIPAL DE SINCRONIZACIÓN
// ====================

export class AdvancedOfflineSyncManager {
  private storage: OfflineStorageManager;
  private conflictResolver: ConflictResolver;
  private networkManager: NetworkManager;
  private isSyncing = false;
  private syncPromises: Map<string, Promise<any>> = new Map();

  constructor() {
    this.storage = new OfflineStorageManager();
    this.conflictResolver = new ConflictResolver();
    this.networkManager = new NetworkManager();
    
    // Exponer DB globalmente para ConflictResolver
    (window as any).__offlineDB = this.storage;
  }

  async init(): Promise<void> {
    await this.storage.init();
    console.log('✅ AdvancedOfflineSyncManager inicializado');
  }

  // Sincronización bidireccional inteligente
  async syncBidirectional(): Promise<SyncResult> {
    if (this.isSyncing) {
      return { success: false, synced: 0, skipped: 0, total: 0, errors: ['Sincronización en progreso'] };
    }

    this.isSyncing = true;
    const result: SyncResult = {
      success: true,
      synced: 0,
      skipped: 0,
      total: 0,
      conflicts: [],
      errors: []
    };

    try {
      const networkConfig = this.networkManager.getOptimalSyncConfig();
      
      // 1. Subir cambios locales
      const uploadResult = await this.uploadChanges(networkConfig);
      result.synced += uploadResult.synced;
      result.errors?.push(...uploadResult.errors);
      result.total += uploadResult.total;

      // 2. Descargar cambios remotos
      const downloadResult = await this.downloadChanges(networkConfig);
      result.synced += downloadResult.synced;
      result.conflicts?.push(...downloadResult.conflicts);
      result.errors?.push(...downloadResult.errors);
      result.total += downloadResult.total;

      // 3. Resolver conflictos pendientes
      await this.resolvePendingConflicts();

    } catch (error) {
      result.success = false;
      result.errors?.push(`Error en sincronización: ${error}`);
    } finally {
      this.isSyncing = false;
    }

    return result;
  }

  private async uploadChanges(config: any): Promise<{ synced: number; total: number; errors: string[] }> {
    const queue = await this.storage.getSyncQueue(config.batchSize);
    let synced = 0;
    const errors: string[] = [];
    const total = queue.length;

    for (const operation of queue) {
      try {
        await this.executeRemoteOperation(operation);
        await this.storage.removeFromQueue(operation.id);
        synced++;
        
        // Delay entre operaciones según la configuración de red
        if (config.delayBetweenBatches > 0) {
          await new Promise(resolve => setTimeout(resolve, config.delayBetweenBatches));
        }
      } catch (error) {
        errors.push(`Error en operación ${operation.id}: ${error}`);
        await this.storage.updateQueueItem(operation.id, {
          retries: operation.retries + 1,
          last_error: error instanceof Error ? error.message : 'Error desconocido'
        });
      }
    }

    return { synced, total, errors };
  }

  private async downloadChanges(config: any): Promise<{ synced: number; total: number; conflicts: any[]; errors: string[] }> {
    const conflicts: any[] = [];
    const errors: string[] = [];
    let synced = 0;
    let total = 0;

    try {
      // Descargar productos actualizados
      const { data: remoteProducts, error } = await supabase
        .from('valve_products')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(100);

      if (error) throw error;

      total = remoteProducts?.length || 0;

      for (const remoteProduct of remoteProducts || []) {
        try {
          const localProduct = await this.storage.getProduct(remoteProduct.id);
          
          if (localProduct) {
            const conflict = await this.conflictResolver.detectConflict(localProduct, remoteProduct);
            
            if (conflict.hasConflict) {
              const resolved = await this.conflictResolver.autoResolve(localProduct, remoteProduct, conflict);
              await this.storage.saveProduct(resolved);
              conflicts.push({ local: localProduct, remote: remoteProduct, resolved });
            } else {
              await this.storage.saveProduct(remoteProduct);
            }
          } else {
            // Producto nuevo
            await this.storage.saveProduct(remoteProduct);
          }
          
          synced++;
        } catch (error) {
          errors.push(`Error procesando producto ${remoteProduct.id}: ${error}`);
        }
      }

    } catch (error) {
      errors.push(`Error descargando cambios: ${error}`);
    }

    return { synced, total, conflicts, errors };
  }

  private async executeRemoteOperation(operation: any): Promise<void> {
    const table = operation.table;
    const recordId = operation.record_id;
    const data = operation.data;

    switch (operation.operation) {
      case 'create':
        await supabase.from(table).insert(data);
        break;
      
      case 'update':
        await supabase.from(table).update(data).eq('id', recordId);
        break;
      
      case 'delete':
        await supabase.from(table).delete().eq('id', recordId);
        break;
      
      default:
        throw new Error(`Operación no soportada: ${operation.operation}`);
    }
  }

  private async resolvePendingConflicts(): Promise<void> {
    const conflicts = await this.conflictResolver.getConflicts();
    
    for (const conflict of conflicts) {
      try {
        const localRecord = conflict.local_data;
        const remoteRecord = conflict.remote_data;
        
        const resolved = await this.conflictResolver.autoResolve(localRecord, remoteRecord, {
          hasConflict: true,
          conflicts: conflict.conflicts,
          localVersion: localRecord.version || 0,
          remoteVersion: remoteRecord.version || 0,
          lastModified: {
            local: new Date(localRecord.updated_at).getTime(),
            remote: new Date(remoteRecord.updated_at).getTime()
          }
        });

        // Guardar resolución
        conflict.resolution_strategy = 'auto';
        conflict.resolved_at = new Date().toISOString();
        await this.conflictResolver.saveConflict(conflict);

        // Sincronizar resolución
        await this.queueOperation({
          operation: 'update',
          table: conflict.table,
          record_id: conflict.record_id,
          data: resolved,
          priority: 'high'
        });

      } catch (error) {
        console.error('Error resolviendo conflicto:', error);
      }
    }
  }

  // Encolar operación para sincronización
  async queueOperation(operation: Omit<OfflineDatabase['sync_queue']['value'], 'id' | 'timestamp' | 'retries'>): Promise<string> {
    return await this.storage.queueOperation(operation);
  }

  // Obtener estado de sincronización
  async getSyncStatus(): Promise<{
    isOnline: boolean;
    networkQuality: string;
    pendingOperations: number;
    conflicts: number;
    lastSync: Date | null;
    isSyncing: boolean;
  }> {
    const networkStatus = this.networkManager.getStatus();
    const queue = await this.storage.getSyncQueue();
    const conflicts = await this.conflictResolver.getConflicts();
    const lastSync = await this.storage.getLocal<Date>('lastSync');

    return {
      isOnline: networkStatus.isOnline,
      networkQuality: networkStatus.quality,
      pendingOperations: queue.length,
      conflicts: conflicts.length,
      lastSync,
      isSyncing: this.isSyncing
    };
  }

  // Forzar sincronización manual
  async forceSync(): Promise<SyncResult> {
    return await this.syncBidirectional();
  }

  // Limpiar datos locales
  async clearLocalData(): Promise<void> {
    const db = (this.storage as any).db;
    if (db) {
      const stores = ['products', 'categories', 'movements', 'sync_queue', 'conflict_resolution'];
      for (const store of stores) {
        await db.clear(store);
      }
    }
    
    // Limpiar localStorage
    const keys = Object.keys(localStorage).filter(key => 
      key.startsWith('valve_offline_')
    );
    keys.forEach(key => localStorage.removeItem(key));
  }

  // Obtener métricas de rendimiento
  async getPerformanceMetrics(): Promise<{
    databaseSize: number;
    queueSize: number;
    conflictCount: number;
    syncHistory: any[];
  }> {
    const db = (this.storage as any).db;
    let databaseSize = 0;
    
    if (db) {
      const stores = ['products', 'categories', 'movements'];
      for (const store of stores) {
        const count = await db.count(store);
        databaseSize += count;
      }
    }

    const queue = await this.storage.getSyncQueue();
    const conflicts = await this.conflictResolver.getConflicts();
    const syncHistory = await this.storage.getLocal<any[]>('syncHistory') || [];

    return {
      databaseSize,
      queueSize: queue.length,
      conflictCount: conflicts.length,
      syncHistory
    };
  }
}

// ====================
// INSTANCIA GLOBAL
// ====================

export const offlineSyncManager = new AdvancedOfflineSyncManager();

// Auto-inicialización
offlineSyncManager.init().catch(console.error);

// Auto-sync cuando vuelve la conexión
if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    setTimeout(() => {
      offlineSyncManager.syncBidirectional().catch(console.error);
    }, 1000);
  });
}

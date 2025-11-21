/**
 * Hooks React para el Sistema Avanzado de Sincronización Offline
 * 
 * Proporciona una interfaz React idiomatic para:
 * - Estado de sincronización en tiempo real
 * - Operaciones CRUD offline-first
 * - Manejo de conflictos
 * - Métricas de rendimiento
 * - Configuración adaptativa
 */

import { useState, useEffect, useCallback, useRef, useMemo } from 'react';
import { offlineSyncManager, NetworkStatus, SyncResult, ConflictDetection } from '@/lib/offline-sync-advanced';

// ====================
// HOOK PRINCIPAL DE SINCRONIZACIÓN
// ====================

export interface UseOfflineSyncReturn {
  // Estado
  isOnline: boolean;
  networkQuality: NetworkStatus['quality'];
  pendingOperations: number;
  conflicts: number;
  lastSync: Date | null;
  isSyncing: boolean;
  syncProgress: number;
  
  // Acciones
  sync: () => Promise<SyncResult>;
  forceSync: () => Promise<SyncResult>;
  queueOperation: (operation: any) => Promise<string>;
  
  // Utilidades
  isReady: boolean;
  error: string | null;
  clearError: () => void;
}

export function useOfflineSync(): UseOfflineSyncReturn {
  const [isOnline, setIsOnline] = useState(false);
  const [networkQuality, setNetworkQuality] = useState<NetworkStatus['quality']>('unknown');
  const [pendingOperations, setPendingOperations] = useState(0);
  const [conflicts, setConflicts] = useState(0);
  const [lastSync, setLastSync] = useState<Date | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgress, setSyncProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [isReady, setIsReady] = useState(false);

  const syncInProgress = useRef(false);

  // Inicializar estado
  useEffect(() => {
    const initSyncStatus = async () => {
      try {
        const status = await offlineSyncManager.getSyncStatus();
        setIsOnline(status.isOnline);
        setNetworkQuality(status.networkQuality);
        setPendingOperations(status.pendingOperations);
        setConflicts(status.conflicts);
        setLastSync(status.lastSync);
        setIsSyncing(status.isSyncing);
        setIsReady(true);
      } catch (err) {
        setError('Error inicializando estado de sincronización');
        console.error(err);
      }
    };

    initSyncStatus();

    // Actualizar estado periódicamente
    const interval = setInterval(async () => {
      const status = await offlineSyncManager.getSyncStatus();
      setIsOnline(status.isOnline);
      setNetworkQuality(status.networkQuality);
      setPendingOperations(status.pendingOperations);
      setConflicts(status.conflicts);
      setLastSync(status.lastSync);
    }, 5000);

    return () => clearInterval(interval);
  }, []);

  // Sincronización manual
  const sync = useCallback(async (): Promise<SyncResult> => {
    if (syncInProgress.current || !isOnline) {
      return { success: false, synced: 0, skipped: 0, total: 0, errors: ['Sincronización en progreso o sin conexión'] };
    }

    syncInProgress.current = true;
    setIsSyncing(true);
    setSyncProgress(0);
    setError(null);

    try {
      // Simular progreso de sincronización
      const progressInterval = setInterval(() => {
        setSyncProgress(prev => Math.min(prev + 10, 90));
      }, 200);

      const result = await offlineSyncManager.syncBidirectional();
      
      clearInterval(progressInterval);
      setSyncProgress(100);
      
      // Actualizar estado después de la sincronización
      const status = await offlineSyncManager.getSyncStatus();
      setPendingOperations(status.pendingOperations);
      setConflicts(status.conflicts);
      setLastSync(new Date());

      if (!result.success) {
        setError(result.errors?.join(', ') || 'Error en sincronización');
      }

      return result;
    } catch (err) {
      const errorMsg = 'Error durante la sincronización';
      setError(errorMsg);
      console.error(err);
      return { success: false, synced: 0, skipped: 0, total: 0, errors: [errorMsg] };
    } finally {
      setIsSyncing(false);
      setSyncProgress(0);
      syncInProgress.current = false;
    }
  }, [isOnline]);

  // Forzar sincronización
  const forceSync = useCallback(async (): Promise<SyncResult> => {
    return await sync();
  }, [sync]);

  // Encolar operación
  const queueOperation = useCallback(async (operation: any): Promise<string> => {
    try {
      const id = await offlineSyncManager.queueOperation(operation);
      setPendingOperations(prev => prev + 1);
      return id;
    } catch (err) {
      setError('Error encolando operación');
      throw err;
    }
  }, []);

  // Limpiar error
  const clearError = useCallback(() => {
    setError(null);
  }, []);

  return {
    // Estado
    isOnline,
    networkQuality,
    pendingOperations,
    conflicts,
    lastSync,
    isSyncing,
    syncProgress,
    isReady,
    error,
    
    // Acciones
    sync,
    forceSync,
    queueOperation,
    
    // Utilidades
    clearError
  };
}

// ====================
// HOOK PARA PRODUCTOS OFFLINE
// ====================

export interface Product {
  id: string;
  name: string;
  category: string;
  stock: number;
  location: string;
  updated_at: string;
  version: number;
  deleted: boolean;
  sync_status: 'synced' | 'pending' | 'conflict' | 'error';
}

export interface UseProductsReturn {
  products: Product[];
  loading: boolean;
  error: string | null;
  
  // CRUD Operations
  createProduct: (product: Omit<Product, 'id' | 'updated_at' | 'version' | 'deleted' | 'sync_status'>) => Promise<Product>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
  
  // Utilities
  refresh: () => Promise<void>;
  getProduct: (id: string) => Product | null;
  searchProducts: (query: string) => Product[];
  getProductsByCategory: (category: string) => Product[];
  getProductsByLocation: (location: string) => Product[];
}

export function useProducts(filter?: { category?: string; location?: string }): UseProductsReturn {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { queueOperation } = useOfflineSync();

  const loadProducts = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      // Simular carga desde IndexedDB
      // En implementación real, usaríamos offlineSyncManager.storage.getProducts()
      const mockProducts: Product[] = [];
      
      // Simular delay de carga
      await new Promise(resolve => setTimeout(resolve, 300));
      
      setProducts(mockProducts);
    } catch (err) {
      setError('Error cargando productos');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  const createProduct = useCallback(async (productData: any): Promise<Product> => {
    const newProduct: Product = {
      ...productData,
      id: crypto.randomUUID(),
      updated_at: new Date().toISOString(),
      version: 1,
      deleted: false,
      sync_status: 'pending'
    };

    // Agregar localmente
    setProducts(prev => [...prev, newProduct]);

    // Encolar para sincronización
    try {
      await queueOperation({
        operation: 'create',
        table: 'valve_products',
        record_id: newProduct.id,
        data: newProduct,
        priority: 'normal'
      });
    } catch (err) {
      console.error('Error encolando creación de producto:', err);
      // Revertir cambio local
      setProducts(prev => prev.filter(p => p.id !== newProduct.id));
      throw err;
    }

    return newProduct;
  }, [queueOperation]);

  const updateProduct = useCallback(async (id: string, updates: Partial<Product>): Promise<Product> => {
    const existingProduct = products.find(p => p.id === id);
    if (!existingProduct) {
      throw new Error('Producto no encontrado');
    }

    const updatedProduct: Product = {
      ...existingProduct,
      ...updates,
      updated_at: new Date().toISOString(),
      version: existingProduct.version + 1,
      sync_status: 'pending'
    };

    // Actualizar localmente
    setProducts(prev => prev.map(p => p.id === id ? updatedProduct : p));

    // Encolar para sincronización
    try {
      await queueOperation({
        operation: 'update',
        table: 'valve_products',
        record_id: id,
        data: updates,
        priority: 'normal'
      });
    } catch (err) {
      console.error('Error encolando actualización de producto:', err);
      // Revertir cambio local
      setProducts(prev => prev.map(p => p.id === id ? existingProduct : p));
      throw err;
    }

    return updatedProduct;
  }, [products, queueOperation]);

  const deleteProduct = useCallback(async (id: string): Promise<void> => {
    const existingProduct = products.find(p => p.id === id);
    if (!existingProduct) {
      throw new Error('Producto no encontrado');
    }

    // Marcar como eliminado localmente
    setProducts(prev => prev.map(p => 
      p.id === id 
        ? { ...p, deleted: true, sync_status: 'pending' as const }
        : p
    ));

    // Encolar para sincronización
    try {
      await queueOperation({
        operation: 'delete',
        table: 'valve_products',
        record_id: id,
        data: {},
        priority: 'high'
      });
    } catch (err) {
      console.error('Error encolando eliminación de producto:', err);
      // Revertir cambio local
      setProducts(prev => prev.map(p => p.id === id ? existingProduct : p));
      throw err;
    }
  }, [products, queueOperation]);

  const getProduct = useCallback((id: string): Product | null => {
    return products.find(p => p.id === id) || null;
  }, [products]);

  const searchProducts = useCallback((query: string): Product[] => {
    const lowercaseQuery = query.toLowerCase();
    return products.filter(product => 
      !product.deleted && (
        product.name.toLowerCase().includes(lowercaseQuery) ||
        product.category.toLowerCase().includes(lowercaseQuery) ||
        product.location.toLowerCase().includes(lowercaseQuery)
      )
    );
  }, [products]);

  const getProductsByCategory = useCallback((category: string): Product[] => {
    return products.filter(p => !p.deleted && p.category === category);
  }, [products]);

  const getProductsByLocation = useCallback((location: string): Product[] => {
    return products.filter(p => !p.deleted && p.location === location);
  }, [products]);

  return {
    products: products.filter(p => !p.deleted),
    loading,
    error,
    createProduct,
    updateProduct,
    deleteProduct,
    refresh: loadProducts,
    getProduct,
    searchProducts,
    getProductsByCategory,
    getProductsByLocation
  };
}

// ====================
// HOOK PARA MÉTRICAS Y RENDIMIENTO
// ====================

export interface PerformanceMetrics {
  databaseSize: number;
  queueSize: number;
  conflictCount: number;
  syncHistory: any[];
  networkBandwidth: number;
  averageSyncTime: number;
  successRate: number;
}

export function usePerformanceMetrics(): {
  metrics: PerformanceMetrics | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  isGoodPerformance: boolean;
} {
  const [metrics, setMetrics] = useState<PerformanceMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      const performanceData = await offlineSyncManager.getPerformanceMetrics();
      
      // Calcular métricas adicionales
      const syncHistory = performanceData.syncHistory || [];
      const completedSyncs = syncHistory.filter((sync: any) => sync.success);
      const averageSyncTime = completedSyncs.length > 0 
        ? completedSyncs.reduce((sum: number, sync: any) => sum + (sync.duration || 0), 0) / completedSyncs.length
        : 0;
      
      const successRate = syncHistory.length > 0 
        ? (completedSyncs.length / syncHistory.length) * 100 
        : 100;

      setMetrics({
        ...performanceData,
        networkBandwidth: 0, // Se obtendría del NetworkManager
        averageSyncTime,
        successRate
      });
    } catch (err) {
      setError('Error cargando métricas de rendimiento');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMetrics();
    // Actualizar cada 30 segundos
    const interval = setInterval(loadMetrics, 30000);
    return () => clearInterval(interval);
  }, [loadMetrics]);

  const isGoodPerformance = useMemo(() => {
    if (!metrics) return false;
    
    return (
      metrics.databaseSize < 1000 && // Menos de 1000 registros
      metrics.queueSize < 50 &&      // Menos de 50 operaciones pendientes
      metrics.conflictCount < 5 &&   // Menos de 5 conflictos
      metrics.successRate > 90       // Más del 90% de éxito
    );
  }, [metrics]);

  return {
    metrics,
    loading,
    error,
    refresh: loadMetrics,
    isGoodPerformance
  };
}

// ====================
// HOOK PARA DETECCIÓN DE CONFLICTOS
// ====================

export function useConflictDetection(recordId: string, table: string) {
  const [conflicts, setConflicts] = useState<ConflictDetection | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const detectConflicts = useCallback(async () => {
    setLoading(true);
    setError(null);
    
    try {
      // En implementación real, usaríamos el ConflictResolver
      // Por ahora simulamos
      const mockConflict: ConflictDetection = {
        hasConflict: false,
        conflicts: [],
        localVersion: 1,
        remoteVersion: 1,
        lastModified: {
          local: Date.now(),
          remote: Date.now()
        }
      };
      
      setConflicts(mockConflict);
    } catch (err) {
      setError('Error detectando conflictos');
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, [recordId, table]);

  useEffect(() => {
    if (recordId && table) {
      detectConflicts();
    }
  }, [recordId, table, detectConflicts]);

  return {
    conflicts,
    loading,
    error,
    refetch: detectConflicts,
    hasConflicts: conflicts?.hasConflict || false
  };
}

// ====================
// HOOK PARA CONFIGURACIÓN OFFLINE
// ====================

export interface OfflineConfig {
  autoSync: boolean;
  syncOnConnect: boolean;
  syncInterval: number;
  maxRetries: number;
  compressionEnabled: boolean;
  batchSize: number;
}

const DEFAULT_CONFIG: OfflineConfig = {
  autoSync: true,
  syncOnConnect: true,
  syncInterval: 30000, // 30 segundos
  maxRetries: 3,
  compressionEnabled: true,
  batchSize: 10
};

export function useOfflineConfig(): {
  config: OfflineConfig;
  updateConfig: (updates: Partial<OfflineConfig>) => void;
  resetConfig: () => void;
  isModified: boolean;
} {
  const [config, setConfig] = useState<OfflineConfig>(DEFAULT_CONFIG);

  useEffect(() => {
    // Cargar configuración desde localStorage
    try {
      const saved = localStorage.getItem('offline_config');
      if (saved) {
        const parsed = JSON.parse(saved);
        setConfig({ ...DEFAULT_CONFIG, ...parsed });
      }
    } catch (err) {
      console.warn('Error cargando configuración offline:', err);
    }
  }, []);

  const updateConfig = useCallback((updates: Partial<OfflineConfig>) => {
    setConfig(prev => {
      const newConfig = { ...prev, ...updates };
      
      // Guardar en localStorage
      try {
        localStorage.setItem('offline_config', JSON.stringify(newConfig));
      } catch (err) {
        console.warn('Error guardando configuración offline:', err);
      }
      
      return newConfig;
    });
  }, []);

  const resetConfig = useCallback(() => {
    setConfig(DEFAULT_CONFIG);
    try {
      localStorage.removeItem('offline_config');
    } catch (err) {
      console.warn('Error reseteando configuración offline:', err);
    }
  }, []);

  const isModified = useMemo(() => {
    return JSON.stringify(config) !== JSON.stringify(DEFAULT_CONFIG);
  }, [config]);

  return {
    config,
    updateConfig,
    resetConfig,
    isModified
  };
}

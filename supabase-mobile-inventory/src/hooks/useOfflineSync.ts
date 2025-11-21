import { useState, useEffect, useCallback } from 'react';
import NetInfo from '@react-native-netinfo/netinfo';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { supabase } from '../lib/supabase';
import { STORAGE_KEYS, NETWORK_CONFIG, OFFLINE_SYNC_TABLES } from '../lib/supabase';
import { OfflineChange, SyncStatus } from '../types/supabase';
import { MobileAPIService } from '../services/api';

interface UseOfflineSyncReturn {
  isOnline: boolean;
  isConnected: boolean;
  connectionType: string;
  pendingChanges: OfflineChange[];
  syncStatus: Record<string, SyncStatus>;
  lastSyncTime: string | null;
  isSyncing: boolean;
  syncError: string | null;
  addOfflineChange: (change: Omit<OfflineChange, 'id' | 'timestamp' | 'synced'>) => Promise<void>;
  syncData: () => Promise<void>;
  clearOfflineData: () => Promise<void>;
  retryFailedSync: () => Promise<void>;
}

export function useOfflineSync(): UseOfflineSyncReturn {
  const [isOnline, setIsOnline] = useState(false);
  const [isConnected, setIsConnected] = useState(false);
  const [connectionType, setConnectionType] = useState('none');
  const [pendingChanges, setPendingChanges] = useState<OfflineChange[]>([]);
  const [syncStatus, setSyncStatus] = useState<Record<string, SyncStatus>>({});
  const [lastSyncTime, setLastSyncTime] = useState<string | null>(null);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncError, setSyncError] = useState<string | null>(null);

  // Generar ID único para cambios offline
  const generateId = () => `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;

  // Cargar datos offline desde AsyncStorage
  const loadOfflineData = useCallback(async () => {
    try {
      const [changes, syncTimes] = await Promise.all([
        AsyncStorage.getItem(STORAGE_KEYS.OFFLINE_CHANGES),
        AsyncStorage.getItem(STORAGE_KEYS.SYNC_STATUS),
      ]);

      if (changes) {
        setPendingChanges(JSON.parse(changes));
      }

      if (syncTimes) {
        setSyncStatus(JSON.parse(syncTimes));
      }

      const lastSync = await AsyncStorage.getItem('last_sync_time');
      if (lastSync) {
        setLastSyncTime(lastSync);
      }
    } catch (error) {
      console.error('Error loading offline data:', error);
    }
  }, []);

  // Guardar cambios offline
  const saveOfflineChanges = useCallback(async (changes: OfflineChange[]) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.OFFLINE_CHANGES, JSON.stringify(changes));
    } catch (error) {
      console.error('Error saving offline changes:', error);
    }
  }, []);

  // Guardar estado de sincronización
  const saveSyncStatus = useCallback(async (status: Record<string, SyncStatus>) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEYS.SYNC_STATUS, JSON.stringify(status));
    } catch (error) {
      console.error('Error saving sync status:', error);
    }
  }, []);

  // Añadir cambio offline
  const addOfflineChange = useCallback(async (change: Omit<OfflineChange, 'id' | 'timestamp' | 'synced'>) => {
    try {
      const newChange: OfflineChange = {
        ...change,
        id: generateId(),
        timestamp: new Date().toISOString(),
        synced: false,
      };

      const updatedChanges = [...pendingChanges, newChange];
      setPendingChanges(updatedChanges);
      await saveOfflineChanges(updatedChanges);
    } catch (error) {
      console.error('Error adding offline change:', error);
      throw error;
    }
  }, [pendingChanges, saveOfflineChanges]);

  // Procesar cambios offline
  const processOfflineChanges = useCallback(async (changes: OfflineChange[]) => {
    const results = [];
    
    for (const change of changes) {
      try {
        let result;
        
        switch (change.action) {
          case 'insert':
            // Implementar lógica de inserción para cada tabla
            if (change.table === 'products') {
              result = await supabase.from('products').insert(change.data).select().single();
            } else if (change.table === 'inventory_stock') {
              result = await supabase.from('inventory_stock').insert(change.data).select().single();
            } else if (change.table === 'inventory_movements') {
              result = await supabase.from('inventory_movements').insert(change.data).select().single();
            }
            break;
            
          case 'update':
            result = await supabase
              .from(change.table)
              .update(change.data)
              .eq('id', change.record_id)
              .select()
              .single();
            break;
            
          case 'delete':
            result = await supabase
              .from(change.table)
              .delete()
              .eq('id', change.record_id);
            break;
        }

        if (result?.error) {
          throw new Error(`Sync error for ${change.table}: ${result.error.message}`);
        }

        results.push({ change, success: true, result });
      } catch (error) {
        console.error(`Error processing offline change:`, change, error);
        results.push({ change, success: false, error: error instanceof Error ? error.message : 'Unknown error' });
      }
    }

    return results;
  }, []);

  // Obtener estado actual de las tablas
  const updateSyncStatus = useCallback(async (results: any[]) => {
    const newStatus: Record<string, SyncStatus> = { ...syncStatus };
    
    // Agrupar resultados por tabla
    const tableResults = results.reduce((acc, result) => {
      const { change } = result;
      if (!acc[change.table]) {
        acc[change.table] = [];
      }
      acc[change.table].push(result);
      return acc;
    }, {} as Record<string, any[]>);

    // Actualizar estado de sincronización para cada tabla
    Object.entries(tableResults).forEach(([table, tableResults]) => {
      const successful = tableResults.filter(r => r.success).length;
      const total = tableResults.length;
      
      newStatus[table] = {
        table,
        last_sync: new Date().toISOString(),
        pending_changes: 0,
        sync_status: successful === total ? 'synced' : 'error',
        error_message: successful < total ? 'Some changes failed to sync' : undefined,
      };
    });

    setSyncStatus(newStatus);
    await saveSyncStatus(newStatus);
  }, [syncStatus, saveSyncStatus]);

  // Sincronizar datos
  const syncData = useCallback(async () => {
    if (!isOnline || isSyncing || pendingChanges.length === 0) {
      return;
    }

    try {
      setIsSyncing(true);
      setSyncError(null);

      console.log(`Starting sync of ${pendingChanges.length} changes...`);

      // Procesar cambios offline
      const results = await processOfflineChanges(pendingChanges);
      
      // Separar cambios exitosos de fallidos
      const successfulChanges = results.filter(r => r.success).map(r => r.change);
      const failedChanges = results.filter(r => !r.success);

      // Actualizar lista de cambios pendientes
      const remainingChanges = failedChanges.map(r => r.change);
      setPendingChanges(remainingChanges);
      await saveOfflineChanges(remainingChanges);

      // Actualizar estado de sincronización
      await updateSyncStatus(results);

      // Actualizar última sincronización
      const syncTime = new Date().toISOString();
      setLastSyncTime(syncTime);
      await AsyncStorage.setItem('last_sync_time', syncTime);

      console.log(`Sync completed: ${successfulChanges.length} successful, ${failedChanges.length} failed`);

      if (failedChanges.length > 0) {
        setSyncError(`${failedChanges.length} changes failed to sync`);
      }

    } catch (error) {
      console.error('Sync error:', error);
      setSyncError(error instanceof Error ? error.message : 'Sync failed');
    } finally {
      setIsSyncing(false);
    }
  }, [isOnline, isSyncing, pendingChanges, processOfflineChanges, updateSyncStatus, saveOfflineChanges]);

  // Reintentar sincronización fallida
  const retryFailedSync = useCallback(async () => {
    if (isSyncing) return;
    
    const failedSyncs = Object.values(syncStatus).filter(status => status.sync_status === 'error');
    if (failedSyncs.length === 0) return;

    setSyncError(null);
    await syncData();
  }, [syncData, syncStatus, isSyncing]);

  // Limpiar datos offline
  const clearOfflineData = useCallback(async () => {
    try {
      setPendingChanges([]);
      setSyncStatus({});
      setLastSyncTime(null);
      setSyncError(null);
      
      await Promise.all([
        AsyncStorage.removeItem(STORAGE_KEYS.OFFLINE_CHANGES),
        AsyncStorage.removeItem(STORAGE_KEYS.SYNC_STATUS),
        AsyncStorage.removeItem('last_sync_time'),
      ]);
    } catch (error) {
      console.error('Error clearing offline data:', error);
    }
  }, []);

  // Escuchar cambios de conectividad
  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener(state => {
      setIsOnline(state.isConnected && state.isInternetReachable !== false);
      setIsConnected(state.isConnected);
      setConnectionType(state.type);
      
      // Auto-sync cuando se vuelve online
      if (state.isConnected && state.isInternetReachable !== false && pendingChanges.length > 0) {
        setTimeout(() => syncData(), 1000);
      }
    });

    return () => unsubscribe();
  }, [syncData, pendingChanges.length]);

  // Sincronizar cuando hay cambios pendientes y conexión
  useEffect(() => {
    if (isOnline && pendingChanges.length > 0 && !isSyncing) {
      const timer = setTimeout(() => syncData(), NETWORK_CONFIG.RETRY_DELAY);
      return () => clearTimeout(timer);
    }
  }, [isOnline, pendingChanges.length, syncData, isSyncing]);

  // Cargar datos offline al inicializar
  useEffect(() => {
    loadOfflineData();
  }, [loadOfflineData]);

  return {
    isOnline,
    isConnected,
    connectionType,
    pendingChanges,
    syncStatus,
    lastSyncTime,
    isSyncing,
    syncError,
    addOfflineChange,
    syncData,
    clearOfflineData,
    retryFailedSync,
  };
}
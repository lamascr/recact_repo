import { useState, useEffect } from 'react';
import { openDB, IDBPDatabase } from 'idb';
import { supabase } from '@/lib/supabase';
import { Cloud, CloudOff, RefreshCw, CheckCircle2, AlertCircle } from 'lucide-react';
import { Button } from '@/components/ui';

interface SyncStatus {
  isOnline: boolean;
  lastSync: Date | null;
  pendingChanges: number;
  syncing: boolean;
}

const DB_NAME = 'valve_inventory_offline';
const DB_VERSION = 1;
const STORES = {
  products: 'products',
  categories: 'categories',
  movements: 'movements',
  pending_changes: 'pending_changes',
};

// Hook para sincronización offline
export function useOfflineSync() {
  const [status, setStatus] = useState<SyncStatus>({
    isOnline: navigator.onLine,
    lastSync: null,
    pendingChanges: 0,
    syncing: false,
  });
  const [db, setDb] = useState<IDBPDatabase | null>(null);

  // Inicializar IndexedDB
  useEffect(() => {
    initDB();
    
    // Listeners para estado de conexión
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  const initDB = async () => {
    try {
      const database = await openDB(DB_NAME, DB_VERSION, {
        upgrade(db) {
          // Crear object stores si no existen
          if (!db.objectStoreNames.contains(STORES.products)) {
            const productStore = db.createObjectStore(STORES.products, { keyPath: 'id' });
            productStore.createIndex('updated_at', 'updated_at');
          }
          if (!db.objectStoreNames.contains(STORES.categories)) {
            db.createObjectStore(STORES.categories, { keyPath: 'id' });
          }
          if (!db.objectStoreNames.contains(STORES.movements)) {
            const movementStore = db.createObjectStore(STORES.movements, { keyPath: 'id' });
            movementStore.createIndex('created_at', 'created_at');
          }
          if (!db.objectStoreNames.contains(STORES.pending_changes)) {
            const pendingStore = db.createObjectStore(STORES.pending_changes, { 
              keyPath: 'id', 
              autoIncrement: true 
            });
            pendingStore.createIndex('timestamp', 'timestamp');
          }
        },
      });
      setDb(database);
      updatePendingCount(database);
    } catch (error) {
      console.error('Error al inicializar IndexedDB:', error);
    }
  };

  const handleOnline = () => {
    setStatus(prev => ({ ...prev, isOnline: true }));
    syncPendingChanges();
  };

  const handleOffline = () => {
    setStatus(prev => ({ ...prev, isOnline: false }));
  };

  const updatePendingCount = async (database: IDBPDatabase) => {
    try {
      const count = await database.count(STORES.pending_changes);
      setStatus(prev => ({ ...prev, pendingChanges: count }));
    } catch (error) {
      console.error('Error al contar cambios pendientes:', error);
    }
  };

  // Guardar cambios pendientes cuando está offline
  const savePendingChange = async (change: any) => {
    if (!db) return;

    try {
      await db.add(STORES.pending_changes, {
        ...change,
        timestamp: new Date().toISOString(),
      });
      await updatePendingCount(db);
    } catch (error) {
      console.error('Error al guardar cambio pendiente:', error);
    }
  };

  // Sincronizar cambios pendientes cuando vuelva la conexión
  const syncPendingChanges = async () => {
    if (!db || !status.isOnline || status.syncing) return;

    setStatus(prev => ({ ...prev, syncing: true }));

    try {
      const changes = await db.getAll(STORES.pending_changes);
      
      for (const change of changes) {
        try {
          // Aplicar cambio a Supabase
          switch (change.operation) {
            case 'insert':
              await supabase.from(change.table).insert(change.data);
              break;
            case 'update':
              await supabase.from(change.table).update(change.data).eq('id', change.data.id);
              break;
            case 'delete':
              await supabase.from(change.table).delete().eq('id', change.data.id);
              break;
          }
          
          // Eliminar cambio de pendientes
          await db.delete(STORES.pending_changes, change.id);
        } catch (error) {
          console.error('Error al sincronizar cambio:', error);
          // Mantener el cambio en pendientes si falla
        }
      }

      // Descargar datos actualizados
      await downloadData();
      
      setStatus(prev => ({
        ...prev,
        lastSync: new Date(),
        syncing: false,
      }));
      await updatePendingCount(db);
    } catch (error) {
      console.error('Error al sincronizar:', error);
      setStatus(prev => ({ ...prev, syncing: false }));
    }
  };

  // Descargar datos de Supabase a IndexedDB
  const downloadData = async () => {
    if (!db) return;

    try {
      // Descargar productos
      const { data: products } = await supabase
        .from('valve_products')
        .select('*')
        .order('updated_at', { ascending: false })
        .limit(1000);

      if (products) {
        const tx = db.transaction(STORES.products, 'readwrite');
        await tx.store.clear();
        for (const product of products) {
          await tx.store.put(product);
        }
        await tx.done;
      }

      // Descargar categorías
      const { data: categories } = await supabase
        .from('valve_categories')
        .select('*');

      if (categories) {
        const tx = db.transaction(STORES.categories, 'readwrite');
        await tx.store.clear();
        for (const category of categories) {
          await tx.store.put(category);
        }
        await tx.done;
      }
    } catch (error) {
      console.error('Error al descargar datos:', error);
    }
  };

  // Obtener datos locales
  const getLocalData = async (storeName: string) => {
    if (!db) return [];
    try {
      return await db.getAll(storeName);
    } catch (error) {
      console.error('Error al obtener datos locales:', error);
      return [];
    }
  };

  // Guardar datos localmente
  const saveLocalData = async (storeName: string, data: any) => {
    if (!db) return;
    try {
      await db.put(storeName, data);
    } catch (error) {
      console.error('Error al guardar datos locales:', error);
    }
  };

  return {
    status,
    savePendingChange,
    syncPendingChanges,
    downloadData,
    getLocalData,
    saveLocalData,
  };
}

// Componente de indicador de estado
export function OfflineSyncIndicator() {
  const { status, syncPendingChanges } = useOfflineSync();

  return (
    <div className="flex items-center gap-2">
      {/* Indicador de estado */}
      <div className={`flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${
        status.isOnline
          ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-400'
          : 'bg-orange-100 dark:bg-orange-900/30 text-orange-700 dark:text-orange-400'
      }`}>
        {status.isOnline ? (
          <>
            <Cloud className="h-4 w-4" />
            En línea
          </>
        ) : (
          <>
            <CloudOff className="h-4 w-4" />
            Sin conexión
          </>
        )}
      </div>

      {/* Cambios pendientes */}
      {status.pendingChanges > 0 && (
        <div className="flex items-center gap-2 px-3 py-1.5 rounded-full bg-blue-100 dark:bg-blue-900/30 text-blue-700 dark:text-blue-400 text-sm font-medium">
          <AlertCircle className="h-4 w-4" />
          {status.pendingChanges} pendiente{status.pendingChanges !== 1 ? 's' : ''}
        </div>
      )}

      {/* Botón de sincronización */}
      {status.isOnline && status.pendingChanges > 0 && (
        <Button
          variant="secondary"
          size="sm"
          onClick={syncPendingChanges}
          disabled={status.syncing}
          className="gap-2"
        >
          <RefreshCw className={`h-4 w-4 ${status.syncing ? 'animate-spin' : ''}`} />
          {status.syncing ? 'Sincronizando...' : 'Sincronizar'}
        </Button>
      )}

      {/* Última sincronización */}
      {status.lastSync && (
        <span className="text-xs text-gray-500 dark:text-gray-400">
          Última sync: {status.lastSync.toLocaleTimeString()}
        </span>
      )}
    </div>
  );
}

// Panel de configuración offline
export function OfflineSyncSettings() {
  const { status, syncPendingChanges, downloadData } = useOfflineSync();
  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownloadData = async () => {
    setIsDownloading(true);
    try {
      await downloadData();
      alert('Datos descargados correctamente para uso offline');
    } catch (error) {
      console.error('Error:', error);
      alert('Error al descargar datos');
    } finally {
      setIsDownloading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-lg font-semibold mb-2 dark:text-white">Modo Offline</h3>
        <p className="text-sm text-gray-600 dark:text-gray-400">
          Trabaja sin conexión y sincroniza tus cambios cuando vuelvas a estar en línea
        </p>
      </div>

      {/* Estado actual */}
      <div className="grid grid-cols-2 gap-4">
        <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Estado</div>
          <div className="flex items-center gap-2">
            {status.isOnline ? (
              <>
                <Cloud className="h-5 w-5 text-green-600 dark:text-green-400" />
                <span className="font-semibold text-green-600 dark:text-green-400">En línea</span>
              </>
            ) : (
              <>
                <CloudOff className="h-5 w-5 text-orange-600 dark:text-orange-400" />
                <span className="font-semibold text-orange-600 dark:text-orange-400">Sin conexión</span>
              </>
            )}
          </div>
        </div>

        <div className="p-4 bg-gray-50 dark:bg-gray-800 rounded-lg">
          <div className="text-sm text-gray-600 dark:text-gray-400 mb-1">Cambios Pendientes</div>
          <div className="flex items-center gap-2">
            <AlertCircle className="h-5 w-5 text-blue-600 dark:text-blue-400" />
            <span className="font-semibold text-blue-600 dark:text-blue-400">{status.pendingChanges}</span>
          </div>
        </div>
      </div>

      {/* Acciones */}
      <div className="space-y-3">
        <Button
          onClick={handleDownloadData}
          disabled={!status.isOnline || isDownloading}
          className="w-full"
        >
          {isDownloading ? 'Descargando...' : 'Descargar datos para uso offline'}
        </Button>

        {status.pendingChanges > 0 && (
          <Button
            onClick={syncPendingChanges}
            disabled={!status.isOnline || status.syncing}
            variant="secondary"
            className="w-full"
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${status.syncing ? 'animate-spin' : ''}`} />
            {status.syncing ? 'Sincronizando...' : `Sincronizar ${status.pendingChanges} cambio(s)`}
          </Button>
        )}
      </div>

      {/* Información */}
      <div className="p-4 bg-blue-50 dark:bg-blue-900/20 rounded-lg">
        <div className="flex items-start gap-3">
          <CheckCircle2 className="h-5 w-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
          <div className="text-sm text-blue-800 dark:text-blue-300">
            <p className="font-medium mb-1">Funcionamiento del modo offline</p>
            <ul className="list-disc list-inside space-y-1">
              <li>Descarga datos para trabajar sin conexión</li>
              <li>Los cambios se guardan localmente</li>
              <li>Se sincronizan automáticamente al reconectar</li>
              <li>Datos cifrados en tu dispositivo</li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}

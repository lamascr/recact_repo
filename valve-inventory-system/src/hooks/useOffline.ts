import { useState, useEffect, useCallback, useRef } from 'react';

interface ConnectionInfo {
  effectiveType: string;
  downlink: number;
  rtt: number;
  saveData: boolean;
}

interface OfflineState {
  isOnline: boolean;
  connectionInfo: ConnectionInfo | null;
  lastOnline: Date | null;
  offlineQueue: any[];
  syncStatus: 'idle' | 'syncing' | 'success' | 'error';
  pendingActions: number;
}

interface OfflineActions {
  queueAction: (action: any) => void;
  clearQueue: () => void;
  syncQueue: () => Promise<void>;
  retrySync: () => Promise<void>;
  isQueueEmpty: boolean;
}

export const useOffline = (): OfflineState & OfflineActions => {
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [connectionInfo, setConnectionInfo] = useState<ConnectionInfo | null>(null);
  const [lastOnline, setLastOnline] = useState<Date | null>(null);
  const [offlineQueue, setOfflineQueue] = useState<any[]>([]);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'success' | 'error'>('idle');
  const [pendingActions, setPendingActions] = useState(0);
  
  const syncTimeoutRef = useRef<NodeJS.Timeout | null>(null);
  const syncAttemptsRef = useRef(0);
  const maxSyncAttempts = 3;

  // Detectar cambios en la conexión
  useEffect(() => {
    const updateOnlineStatus = () => {
      const wasOnline = isOnline;
      const nowOnline = navigator.onLine;
      
      setIsOnline(nowOnline);
      
      if (nowOnline && !wasOnline) {
        setLastOnline(new Date());
        // Auto-sync cuando vuelve la conexión
        setTimeout(() => {
          syncQueue();
        }, 1000);
      }
    };

    const handleConnectionChange = () => {
      const connection = (navigator as any).connection || 
                        (navigator as any).mozConnection || 
                        (navigator as any).webkitConnection;
      
      if (connection) {
        setConnectionInfo({
          effectiveType: connection.effectiveType || 'unknown',
          downlink: connection.downlink || 0,
          rtt: connection.rtt || 0,
          saveData: connection.saveData || false
        });
      }
    };

    // Escuchar eventos
    window.addEventListener('online', updateOnlineStatus);
    window.addEventListener('offline', updateOnlineStatus);
    
    if ('connection' in navigator) {
      (navigator as any).connection?.addEventListener('change', handleConnectionChange);
      handleConnectionChange();
    }

    // Inicializar estado
    updateOnlineStatus();

    return () => {
      window.removeEventListener('online', updateOnlineStatus);
      window.removeEventListener('offline', updateOnlineStatus);
      (navigator as any).connection?.removeEventListener('change', handleConnectionChange);
    };
  }, [isOnline]);

  // Cargar cola desde localStorage al inicializar
  useEffect(() => {
    try {
      const savedQueue = localStorage.getItem('offlineQueue');
      if (savedQueue) {
        const parsedQueue = JSON.parse(savedQueue);
        setOfflineQueue(parsedQueue);
        setPendingActions(parsedQueue.length);
      }
    } catch (error) {
      console.error('Error cargando cola offline:', error);
      localStorage.removeItem('offlineQueue');
    }
  }, []);

  // Guardar cola en localStorage cuando cambie
  useEffect(() => {
    try {
      localStorage.setItem('offlineQueue', JSON.stringify(offlineQueue));
      setPendingActions(offlineQueue.length);
    } catch (error) {
      console.error('Error guardando cola offline:', error);
    }
  }, [offlineQueue]);

  // Añadir acción a la cola
  const queueAction = useCallback((action: any) => {
    const actionWithMeta = {
      ...action,
      id: crypto.randomUUID(),
      timestamp: Date.now(),
      attempts: 0,
      status: 'pending' as const
    };

    setOfflineQueue(prev => [...prev, actionWithMeta]);
  }, []);

  // Limpiar cola
  const clearQueue = useCallback(() => {
    setOfflineQueue([]);
    setPendingActions(0);
    localStorage.removeItem('offlineQueue');
    syncAttemptsRef.current = 0;
  }, []);

  // Sincronizar cola
  const syncQueue = useCallback(async () => {
    if (offlineQueue.length === 0 || !isOnline || syncStatus === 'syncing') {
      return;
    }

    setSyncStatus('syncing');
    syncAttemptsRef.current++;

    try {
      const successfulActions: string[] = [];
      const failedActions: any[] = [];

      // Procesar acciones en lotes para evitar sobrecarga
      const batchSize = 5;
      for (let i = 0; i < offlineQueue.length; i += batchSize) {
        const batch = offlineQueue.slice(i, i + batchSize);
        
        await Promise.allSettled(
          batch.map(async (action) => {
            try {
              await processAction(action);
              successfulActions.push(action.id);
            } catch (error) {
              console.error('Error procesando acción:', error);
              failedActions.push({
                ...action,
                attempts: action.attempts + 1,
                lastError: error instanceof Error ? error.message : 'Error desconocido'
              });
            }
          })
        );

        // Pequeña pausa entre lotes para evitar sobrecarga del servidor
        if (i + batchSize < offlineQueue.length) {
          await new Promise(resolve => setTimeout(resolve, 200));
        }
      }

      // Actualizar cola
      setOfflineQueue(prev => 
        prev.filter(action => !successfulActions.includes(action.id))
      );

      // Manejar acciones fallidas
      const needsRetry = failedActions.filter(action => 
        action.attempts < maxSyncAttempts
      );

      if (needsRetry.length > 0) {
        setOfflineQueue(needsRetry);
        if (syncAttemptsRef.current < maxSyncAttempts) {
          syncTimeoutRef.current = setTimeout(() => {
            syncQueue();
          }, Math.pow(2, syncAttemptsRef.current) * 1000); // Backoff exponencial
        } else {
          setSyncStatus('error');
        }
      } else {
        setSyncStatus('success');
        setTimeout(() => setSyncStatus('idle'), 3000);
      }

    } catch (error) {
      console.error('Error sincronizando cola:', error);
      setSyncStatus('error');
      setTimeout(() => setSyncStatus('idle'), 5000);
    }
  }, [offlineQueue, isOnline, syncStatus]);

  // Reintentar sincronización manualmente
  const retrySync = useCallback(async () => {
    if (syncAttemptsRef.current >= maxSyncAttempts) {
      syncAttemptsRef.current = 0;
    }
    await syncQueue();
  }, [syncQueue]);

  // Procesar acción individual
  const processAction = async (action: any): Promise<void> => {
    switch (action.type) {
      case 'create':
        await fetch(action.endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(action.data)
        });
        break;
      
      case 'update':
        await fetch(`${action.endpoint}/${action.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(action.data)
        });
        break;
      
      case 'delete':
        await fetch(`${action.endpoint}/${action.id}`, {
          method: 'DELETE'
        });
        break;
      
      case 'custom':
        await action.handler(action.data);
        break;
      
      default:
        throw new Error(`Tipo de acción desconocido: ${action.type}`);
    }
  };

  // Auto-sync cuando vuelve la conexión
  useEffect(() => {
    if (isOnline && offlineQueue.length > 0 && syncStatus === 'idle') {
      const timer = setTimeout(() => {
        syncQueue();
      }, 500);
      
      return () => clearTimeout(timer);
    }
  }, [isOnline, syncQueue, syncStatus, offlineQueue.length]);

  // Cleanup
  useEffect(() => {
    return () => {
      if (syncTimeoutRef.current) {
        clearTimeout(syncTimeoutRef.current);
      }
    };
  }, []);

  return {
    // Estado
    isOnline,
    connectionInfo,
    lastOnline,
    offlineQueue,
    syncStatus,
    pendingActions,
    
    // Acciones
    queueAction,
    clearQueue,
    syncQueue,
    retrySync,
    isQueueEmpty: offlineQueue.length === 0
  };
};

// Hook para detectar capacidades del navegador
export const useNetworkCapabilities = () => {
  const [capabilities, setCapabilities] = useState({
    serviceWorker: false,
    pushNotifications: false,
    backgroundSync: false,
    indexedDB: false,
    webAppManifest: false,
    cacheAPI: false
  });

  useEffect(() => {
    const checks = {
      serviceWorker: 'serviceWorker' in navigator,
      pushNotifications: 'Notification' in window,
      backgroundSync: 'serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype,
      indexedDB: 'indexedDB' in window,
      webAppManifest: 'serviceWorker' in navigator && 'getInstalledRelatedApps' in window.navigator,
      cacheAPI: 'caches' in window
    };

    setCapabilities(checks);
  }, []);

  return capabilities;
};

// Hook para rendimiento de red
export const useNetworkPerformance = () => {
  const [metrics, setMetrics] = useState({
    connectionType: 'unknown',
    downlinkSpeed: 0,
    latency: 0,
    effectiveType: 'unknown',
    saveData: false,
    quality: 'unknown' as 'excellent' | 'good' | 'poor' | 'slow' | 'unknown'
  });

  useEffect(() => {
    const updateMetrics = () => {
      const connection = (navigator as any).connection || 
                        (navigator as any).mozConnection || 
                        (navigator as any).webkitConnection;
      
      if (connection) {
        const effectiveType = connection.effectiveType || 'unknown';
        let quality: 'excellent' | 'good' | 'poor' | 'slow' | 'unknown' = 'unknown';
        
        switch (effectiveType) {
          case '4g':
            quality = 'excellent';
            break;
          case '3g':
            quality = 'good';
            break;
          case '2g':
            quality = 'poor';
            break;
          default:
            quality = 'slow';
        }

        setMetrics({
          connectionType: connection.type || 'unknown',
          downlinkSpeed: connection.downlink || 0,
          latency: connection.rtt || 0,
          effectiveType,
          saveData: connection.saveData || false,
          quality
        });
      }
    };

    if ('connection' in navigator) {
      (navigator as any).connection?.addEventListener('change', updateMetrics);
      updateMetrics();
      
      return () => {
        (navigator as any).connection?.removeEventListener('change', updateMetrics);
      };
    }
  }, []);

  return metrics;
};

export default useOffline;
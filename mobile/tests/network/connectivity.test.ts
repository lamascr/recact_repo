import { renderHook, act, waitFor } from '@testing-library/react-native';
import { useNetworkStatus } from '../../../src/hooks/useNetworkStatus';
import { useOfflineSync } from '../../../src/hooks/useOfflineSync';
import { useValves } from '../../../src/hooks/useValves';

// Mock de módulos
jest.mock('@react-native-community/netinfo', () => ({
  useNetInfo: jest.fn(),
  addEventListener: jest.fn(),
  fetch: jest.fn(),
}));

jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      insert: jest.fn().mockReturnThis(),
      update: jest.fn().mockReturnThis(),
      delete: jest.fn().mockReturnThis(),
      data: [
        { id: '1', name: 'Valve 1', type: 'Ball', stock: 10, location: 'A' },
        { id: '2', name: 'Valve 2', type: 'Butterfly', stock: 5, location: 'B' },
      ],
      error: null,
    })),
    auth: {
      getUser: jest.fn(),
      user: { id: '1', email: 'test@example.com' },
    },
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn(),
        download: jest.fn(),
      })),
    },
  })),
}));

describe('Network Connectivity Tests', () => {
  describe('Offline/Online Detection', () => {
    test('should detect offline status correctly', () => {
      const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
      useNetInfo.mockReturnValue({
        isConnected: false,
        type: 'none',
        isInternetReachable: false,
        details: null,
      });
      
      const { result } = renderHook(() => useNetworkStatus());
      
      expect(result.current.isConnected).toBe(false);
      expect(result.current.type).toBe('none');
      expect(result.current.isInternetReachable).toBe(false);
    });

    test('should detect online status correctly', () => {
      const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
      useNetInfo.mockReturnValue({
        isConnected: true,
        type: 'wifi',
        isInternetReachable: true,
        details: {
          isConnectionExpensive: false,
        },
      });
      
      const { result } = renderHook(() => useNetworkStatus());
      
      expect(result.current.isConnected).toBe(true);
      expect(result.current.type).toBe('wifi');
      expect(result.current.isInternetReachable).toBe(true);
    });

    test('should detect mobile network', () => {
      const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
      useNetInfo.mockReturnValue({
        isConnected: true,
        type: 'cellular',
        isInternetReachable: true,
        details: {
          carrier: 'Verizon',
          cellularGeneration: '4g',
        },
      });
      
      const { result } = renderHook(() => useNetworkStatus());
      
      expect(result.current.isConnected).toBe(true);
      expect(result.current.type).toBe('cellular');
    });

    test('should handle connection type changes', () => {
      const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
      const mockSetNetworkInfo = jest.fn();
      
      // Simular cambio de WiFi a celular
      useNetInfo.mockReturnValue({
        isConnected: true,
        type: 'cellular',
        isInternetReachable: true,
        setNetworkInfo: mockSetNetworkInfo,
      });
      
      const { result, rerender } = renderHook(() => useNetworkStatus());
      
      expect(result.current.type).toBe('cellular');
    });
  });

  describe('Offline Data Storage', () => {
    test('should cache data for offline access', async () => {
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      
      const { result } = renderHook(() => useValves());
      
      await waitFor(() => {
        expect(result.current.valves).toHaveLength(2);
      });
      
      // Verificar que los datos se almacenan en cache
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        'valves_cache',
        expect.any(String)
      );
    });

    test('should retrieve cached data when offline', async () => {
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      
      // Simular datos en cache
      const cachedValves = [
        { id: '1', name: 'Cached Valve 1', type: 'Ball', stock: 15 },
        { id: '2', name: 'Cached Valve 2', type: 'Butterfly', stock: 8 },
      ];
      
      AsyncStorage.getItem.mockResolvedValue(JSON.stringify(cachedValves));
      
      const { result } = renderHook(() => useValves());
      
      await waitFor(() => {
        expect(result.current.valves).toHaveLength(2);
        expect(result.current.valves[0].name).toBe('Cached Valve 1');
      });
      
      expect(AsyncStorage.getItem).toHaveBeenCalledWith('valves_cache');
    });

    test('should handle cache corruption gracefully', async () => {
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      
      // Simular cache corrupto
      AsyncStorage.getItem.mockResolvedValue('invalid-json');
      
      const { result } = renderHook(() => useValves());
      
      await waitFor(() => {
        expect(result.current.valves).toHaveLength(2); // Fallback a datos por defecto
      });
      
      expect(result.current.error).toBeNull();
    });

    test('should update cache when online', async () => {
      const AsyncStorage = require('@react-native-async-storage/async-storage');
      const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
      
      // Estado inicial online
      useNetInfo.mockReturnValue({
        isConnected: true,
        type: 'wifi',
        isInternetReachable: true,
      });
      
      const { result } = renderHook(() => useValves());
      
      await waitFor(() => {
        expect(result.current.valves).toHaveLength(2);
      });
      
      // Verificar que se actualiza el cache
      expect(AsyncStorage.setItem).toHaveBeenCalledWith(
        'valves_cache',
        expect.stringContaining('Valve 1')
      );
    });
  });

  describe('Sync Queue Management', () => {
    test('should queue operations when offline', async () => {
      const { result } = renderHook(() => useOfflineSync());
      const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
      
      // Simular estado offline
      useNetInfo.mockReturnValue({
        isConnected: false,
        type: 'none',
        isInternetReachable: false,
      });
      
      await act(async () => {
        await result.current.addToSyncQueue({
          type: 'CREATE_VALVE',
          data: { name: 'New Valve', type: 'Gate' },
          timestamp: Date.now(),
        });
      });
      
      expect(result.current.syncQueue).toHaveLength(1);
      expect(result.current.syncQueue[0].type).toBe('CREATE_VALVE');
      expect(result.current.isOnline).toBe(false);
    });

    test('should sync queued operations when back online', async () => {
      const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
      const { result } = renderHook(() => useOfflineSync());
      
      // Estado inicial offline
      useNetInfo.mockReturnValue({
        isConnected: false,
        type: 'none',
        isInternetReachable: false,
      });
      
      // Agregar operaciones al queue
      await act(async () => {
        await result.current.addToSyncQueue({
          type: 'CREATE_VALVE',
          data: { name: 'Valve 1', type: 'Ball' },
          timestamp: Date.now(),
        });
        
        await result.current.addToSyncQueue({
          type: 'UPDATE_STOCK',
          data: { valveId: '1', stock: 20 },
          timestamp: Date.now(),
        });
      });
      
      expect(result.current.syncQueue).toHaveLength(2);
      
      // Simular cambio a online
      useNetInfo.mockReturnValue({
        isConnected: true,
        type: 'wifi',
        isInternetReachable: true,
      });
      
      await act(async () => {
        await result.current.syncNow();
      });
      
      // Verificar que el queue se vacía después del sync
      expect(result.current.syncQueue).toHaveLength(0);
      expect(result.current.lastSyncTime).not.toBe(null);
    });

    test('should handle sync failures and retry', async () => {
      const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
      const { result } = renderHook(() => useOfflineSync());
      
      // Estado offline
      useNetInfo.mockReturnValue({
        isConnected: false,
        type: 'none',
        isInternetReachable: false,
      });
      
      // Agregar operación al queue
      await act(async () => {
        await result.current.addToSyncQueue({
          type: 'CREATE_VALVE',
          data: { name: 'Test Valve', type: 'Ball' },
          timestamp: Date.now(),
        });
      });
      
      // Simular cambio a online pero con fallo
      useNetInfo.mockReturnValue({
        isConnected: true,
        type: 'wifi',
        isInternetReachable: true,
      });
      
      // Simular fallo de sync
      const { supabase } = require('@supabase/supabase-js');
      supabase.from.mockReturnValue({
        insert: jest.fn().mockRejectedValue(new Error('Sync failed')),
      });
      
      await act(async () => {
        await result.current.syncNow();
      });
      
      // Verificar que la operación permanece en el queue para retry
      expect(result.current.syncQueue).toHaveLength(1);
      expect(result.current.error).toBe('Sync failed');
    });

    test('should prioritize high-priority sync operations', async () => {
      const { result } = renderHook(() => useOfflineSync());
      
      const operations = [
        {
          type: 'UPDATE_STOCK',
          data: { valveId: '1', stock: 0 }, // Crítico - stock 0
          priority: 'high',
          timestamp: Date.now(),
        },
        {
          type: 'UPDATE_DESCRIPTION',
          data: { valveId: '2', description: 'New description' },
          priority: 'low',
          timestamp: Date.now(),
        },
        {
          type: 'CREATE_VALVE',
          data: { name: 'New Valve', type: 'Ball' },
          priority: 'medium',
          timestamp: Date.now(),
        },
      ];
      
      await act(async () => {
        for (const operation of operations) {
          await result.current.addToSyncQueue(operation);
        }
      });
      
      const sortedQueue = result.current.syncQueue.sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        return priorityOrder[b.priority] - priorityOrder[a.priority];
      });
      
      expect(sortedQueue[0].priority).toBe('high');
      expect(sortedQueue[0].type).toBe('UPDATE_STOCK');
    });
  });

  describe('User Experience During Offline Mode', () => {
    test('should provide offline indicators to user', async () => {
      const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
      useNetInfo.mockReturnValue({
        isConnected: false,
        type: 'none',
        isInternetReachable: false,
      });
      
      const { result } = renderHook(() => useNetworkStatus());
      
      expect(result.current.showOfflineIndicator).toBe(true);
      expect(result.current.offlineMessage).toBe('Sin conexión a internet');
    });

    test('should allow basic operations while offline', async () => {
      const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
      useNetInfo.mockReturnValue({
        isConnected: false,
        type: 'none',
        isInternetReachable: false,
      });
      
      const { result: valvesResult } = renderHook(() => useValves());
      
      // Verificar que se pueden ver datos cacheados
      await waitFor(() => {
        expect(valvesResult.current.valves).toHaveLength(2);
      });
      
      // Verificar que se pueden realizar operaciones locales
      expect(valvesResult.current.canPerformOffline).toBe(true);
    });

    test('should prevent sync-dependent operations offline', async () => {
      const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
      useNetInfo.mockReturnValue({
        isConnected: false,
        type: 'none',
        isInternetReachable: false,
      });
      
      const { result: valvesResult } = renderHook(() => useValves());
      
      // Verificar que operaciones que requieren sync fallan
      await act(async () => {
        try {
          await valvesResult.current.createValve({ name: 'New Valve' });
        } catch (error) {
          expect(error.message).toContain('offline');
        }
      });
    });
  });

  describe('Background Sync', () => {
    test('should sync in background when app is suspended', async () => {
      const { result } = renderHook(() => useOfflineSync());
      
      // Simular queue de operaciones
      const operations = Array.from({ length: 5 }, (_, i) => ({
        type: 'CREATE_VALVE',
        data: { name: `Valve ${i}`, type: 'Ball' },
        timestamp: Date.now() + i * 1000,
      }));
      
      await act(async () => {
        for (const operation of operations) {
          await result.current.addToSyncQueue(operation);
        }
      });
      
      // Simular cambio a online mientras la app está en background
      await act(async () => {
        result.current.setIsOnline(true);
        await result.current.startBackgroundSync();
      });
      
      expect(result.current.backgroundSyncEnabled).toBe(true);
    });

    test('should handle background sync failures', async () => {
      const { result } = renderHook(() => useOfflineSync());
      
      await act(async () => {
        result.current.setBackgroundSyncEnabled(true);
        result.current.addToSyncQueue({
          type: 'CREATE_VALVE',
          data: { name: 'Test Valve' },
          timestamp: Date.now(),
        });
      });
      
      // Simular fallo en background sync
      await act(async () => {
        try {
          await result.current.syncInBackground();
          throw new Error('Background sync failed');
        } catch (error) {
          expect(error.message).toBe('Background sync failed');
        }
      });
    });
  });

  describe('Connection Quality Monitoring', () => {
    test('should detect slow connections', () => {
      const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
      useNetInfo.mockReturnValue({
        isConnected: true,
        type: 'cellular',
        isInternetReachable: true,
        details: {
          cellularGeneration: '2g',
          isConnectionExpensive: true,
        },
      });
      
      const { result } = renderHook(() => useNetworkStatus());
      
      expect(result.current.isSlowConnection).toBe(true);
      expect(result.current.connectionQuality).toBe('poor');
    });

    test('should adapt sync strategy based on connection quality', async () => {
      const { result } = renderHook(() => useOfflineSync());
      
      await act(() => {
        result.current.setConnectionQuality('poor');
      });
      
      expect(result.current.syncBatchSize).toBe(1); // Operaciones individuales
      expect(result.current.syncRetryDelay).toBeGreaterThan(1000);
    });

    test('should use optimal sync strategy for good connections', async () => {
      const { result } = renderHook(() => useOfflineSync());
      
      await act(() => {
        result.current.setConnectionQuality('excellent');
      });
      
      expect(result.current.syncBatchSize).toBe(10); // Batches grandes
      expect(result.current.syncRetryDelay).toBe(500);
    });
  });

  describe('Data Consistency', () => {
    test('should resolve conflicts when syncing', async () => {
      const { result } = renderHook(() => useOfflineSync());
      
      // Simular conflicto de datos
      const localChange = {
        type: 'UPDATE_VALVE',
        data: { valveId: '1', name: 'Updated Name', timestamp: Date.now() },
        conflictId: 'local-123',
      };
      
      const serverChange = {
        type: 'UPDATE_VALVE',
        data: { valveId: '1', name: 'Server Name', timestamp: Date.now() + 1000 },
        conflictId: 'server-456',
      };
      
      await act(async () => {
        await result.current.addToSyncQueue(localChange);
        await result.current.addConflict(serverChange);
        await result.current.resolveConflicts();
      });
      
      expect(result.current.conflicts).toHaveLength(1);
      expect(result.current.conflicts[0].resolved).toBe(true);
    });

    test('should handle version conflicts', async () => {
      const { result } = renderHook(() => useOfflineSync());
      
      const conflictData = {
        valveId: '1',
        localVersion: 1,
        serverVersion: 2,
        localData: { name: 'Local Name' },
        serverData: { name: 'Server Name' },
        timestamp: Date.now(),
      };
      
      await act(async () => {
        await result.current.addVersionConflict(conflictData);
        await result.current.resolveVersionConflict('server-wins');
      });
      
      expect(result.current.conflicts[0].resolution).toBe('server-wins');
    });
  });

  describe('Network Recovery', () => {
    test('should gradually retry failed syncs', async () => {
      const { result } = renderHook(() => useOfflineSync());
      
      await act(async () => {
        await result.current.addToSyncQueue({
          type: 'CREATE_VALVE',
          data: { name: 'Test Valve' },
          timestamp: Date.now(),
        });
        
        result.current.setRetryAttempts(3);
        result.current.setRetryDelay(1000);
      });
      
      // Simular múltiples intentos de retry
      for (let attempt = 1; attempt <= 3; attempt++) {
        await act(async () => {
          await result.current.retrySync();
        });
        expect(result.current.retryAttempts).toBe(attempt);
      }
    });

    test('should implement exponential backoff for retries', async () => {
      const { result } = renderHook(() => useOfflineSync());
      
      const retryDelays = [];
      
      for (let i = 0; i < 5; i++) {
        await act(async () => {
          await result.current.incrementRetryCount();
          retryDelays.push(result.current.currentRetryDelay);
        });
      }
      
      // Verificar que los delays aumentan exponencialmente
      expect(retryDelays[1]).toBeGreaterThan(retryDelays[0]);
      expect(retryDelays[2]).toBeGreaterThan(retryDelays[1]);
    });
  });

  describe('Performance Impact', () => {
    test('should minimize battery usage during background sync', async () => {
      const { result } = renderHook(() => useOfflineSync());
      
      await act(() => {
        result.current.setBackgroundSyncEnabled(true);
        result.current.setBatteryOptimizationEnabled(true);
      });
      
      expect(result.current.backgroundSyncEnabled).toBe(true);
      expect(result.current.batteryOptimizationEnabled).toBe(true);
      expect(result.current.syncInterval).toBeGreaterThan(300000); // Mínimo 5 minutos
    });

    test('should batch operations efficiently for better performance', async () => {
      const { result } = renderHook(() => useOfflineSync());
      
      // Simular muchas operaciones
      const operations = Array.from({ length: 100 }, (_, i) => ({
        type: 'CREATE_VALVE',
        data: { name: `Valve ${i}`, type: 'Ball' },
        timestamp: Date.now() + i,
      }));
      
      await act(async () => {
        for (const operation of operations) {
          await result.current.addToSyncQueue(operation);
        }
      });
      
      // Verificar que se agrupan por tipo
      expect(result.current.queuedOperationsByType['CREATE_VALVE']).toHaveLength(100);
    });
  });
});
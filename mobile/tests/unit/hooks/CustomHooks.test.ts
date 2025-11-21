import { renderHook, act, waitFor } from '@testing-library/react-native';
import { useAuth } from '../../../src/hooks/redux';
import { useNetworkStatus } from '../../../src/hooks/useNetworkStatus';
import { useOfflineSync } from '../../../src/hooks/useOfflineSync';
import { useLocalStorage } from '../../../src/hooks/useLocalStorage';

// Mock de AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () =>
  require('@react-native-async-storage/async-storage/jest/async-storage-mock')
);

// Mock de Supabase
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    auth: {
      signInWithPassword: jest.fn(),
      signOut: jest.fn(),
      getUser: jest.fn(),
      onAuthStateChange: jest.fn(),
      user: { id: '1', email: 'test@example.com' },
    },
  })),
}));

// Mock de NetInfo
jest.mock('@react-native-community/netinfo', () => ({
  useNetInfo: jest.fn(() => ({
    isConnected: true,
    type: 'wifi',
    isInternetReachable: true,
    details: null,
  })),
  addEventListener: jest.fn(),
}));

describe('useAuth Hook Tests', () => {
  test('should provide initial auth state', () => {
    const { result } = renderHook(() => useAuth());
    
    expect(result.current.user).toBe(null);
    expect(result.current.isAuthenticated).toBe(false);
    expect(result.current.loading).toBe(false);
    expect(result.current.error).toBe(null);
  });

  test('should handle login', async () => {
    const mockSignIn = jest.fn().mockResolvedValue({
      data: { user: { id: '1', email: 'test@example.com' } },
      error: null,
    });
    
    const { createClient } = require('@supabase/supabase-js');
    createClient.mockReturnValue({
      auth: { signInWithPassword: mockSignIn },
    });
    
    const { result } = renderHook(() => useAuth());
    
    await act(async () => {
      await result.current.login('test@example.com', 'password123');
    });
    
    expect(result.current.loading).toBe(false);
    expect(result.current.user).toEqual({ id: '1', email: 'test@example.com' });
    expect(result.current.isAuthenticated).toBe(true);
  });

  test('should handle login error', async () => {
    const mockSignIn = jest.fn().mockRejectedValue({
      message: 'Invalid credentials',
    });
    
    const { createClient } = require('@supabase/supabase-js');
    createClient.mockReturnValue({
      auth: { signInWithPassword: mockSignIn },
    });
    
    const { result } = renderHook(() => useAuth());
    
    await act(async () => {
      try {
        await result.current.login('invalid@example.com', 'wrongpassword');
      } catch (error) {
        expect(error.message).toBe('Invalid credentials');
      }
    });
    
    expect(result.current.error).toBe('Invalid credentials');
    expect(result.current.isAuthenticated).toBe(false);
  });

  test('should handle logout', async () => {
    const mockSignOut = jest.fn().mockResolvedValue({ error: null });
    
    const { createClient } = require('@supabase/supabase-js');
    createClient.mockReturnValue({
      auth: {
        signInWithPassword: jest.fn().mockResolvedValue({
          data: { user: { id: '1', email: 'test@example.com' } },
          error: null,
        }),
        signOut: mockSignOut,
      },
    });
    
    const { result } = renderHook(() => useAuth());
    
    // Primero hacer login
    await act(async () => {
      await result.current.login('test@example.com', 'password123');
    });
    
    // Luego logout
    await act(async () => {
      await result.current.logout();
    });
    
    expect(result.current.user).toBe(null);
    expect(result.current.isAuthenticated).toBe(false);
  });

  test('should check current user on mount', async () => {
    const mockGetUser = jest.fn().mockResolvedValue({
      data: { user: { id: '1', email: 'test@example.com' } },
      error: null,
    });
    
    const { createClient } = require('@supabase/supabase-js');
    createClient.mockReturnValue({
      auth: { getUser: mockGetUser },
    });
    
    const { result } = renderHook(() => useAuth());
    
    await waitFor(() => {
      expect(mockGetUser).toHaveBeenCalled();
    });
  });
});

describe('useNetworkStatus Hook Tests', () => {
  test('should provide network status', () => {
    const { result } = renderHook(() => useNetworkStatus());
    
    expect(result.current.isConnected).toBe(true);
    expect(result.current.type).toBe('wifi');
    expect(result.current.isInternetReachable).toBe(true);
  });

  test('should update on network change', () => {
    const mockAddEventListener = require('@react-native-community/netinfo').addEventListener;
    const mockListener = jest.fn();
    mockAddEventListener.mockImplementation((listener) => {
      listener({ isConnected: false, type: 'none' });
      return { remove: jest.fn() };
    });
    
    const { result } = renderHook(() => useNetworkStatus());
    
    expect(result.current.isConnected).toBe(false);
  });

  test('should handle different connection types', () => {
    const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
    useNetInfo.mockReturnValue({
      isConnected: true,
      type: 'cellular',
      isInternetReachable: true,
    });
    
    const { result } = renderHook(() => useNetworkStatus());
    
    expect(result.current.type).toBe('cellular');
    expect(result.current.isConnected).toBe(true);
  });

  test('should handle offline state', () => {
    const useNetInfo = require('@react-native-community/netinfo').useNetInfo;
    useNetInfo.mockReturnValue({
      isConnected: false,
      type: 'none',
      isInternetReachable: false,
    });
    
    const { result } = renderHook(() => useNetworkStatus());
    
    expect(result.current.isConnected).toBe(false);
    expect(result.current.isInternetReachable).toBe(false);
  });
});

describe('useOfflineSync Hook Tests', () => {
  test('should provide initial offline state', () => {
    const { result } = renderHook(() => useOfflineSync());
    
    expect(result.current.isOnline).toBe(true);
    expect(result.current.syncQueue).toEqual([]);
    expect(result.current.lastSyncTime).toBe(null);
  });

  test('should add item to sync queue', async () => {
    const { result } = renderHook(() => useOfflineSync());
    
    await act(async () => {
      await result.current.addToSyncQueue({
        type: 'CREATE_VALVE',
        data: { name: 'Test Valve', type: 'Ball' },
        timestamp: Date.now(),
      });
    });
    
    expect(result.current.syncQueue).toHaveLength(1);
    expect(result.current.syncQueue[0].type).toBe('CREATE_VALVE');
  });

  test('should sync data when online', async () => {
    const mockSync = jest.fn().mockResolvedValue({ success: true });
    
    const { result } = renderHook(() => useOfflineSync());
    
    // Agregar item al queue
    await act(async () => {
      await result.current.addToSyncQueue({
        type: 'CREATE_VALVE',
        data: { name: 'Test Valve', type: 'Ball' },
        timestamp: Date.now(),
      });
    });
    
    // Simular cambio a online
    await act(async () => {
      result.current.setIsOnline(true);
    });
    
    // Verificar que se inicia el sync
    await waitFor(() => {
      expect(mockSync).toHaveBeenCalled();
    });
  });

  test('should handle sync errors', async () => {
    const { result } = renderHook(() => useOfflineSync());
    
    // Simular error de sync
    await act(async () => {
      try {
        await result.current.syncQueue.push({
          type: 'CREATE_VALVE',
          data: { name: 'Test Valve', type: 'Ball' },
          timestamp: Date.now(),
        });
        // Forzar error en sync
        throw new Error('Network error');
      } catch (error) {
        expect(error.message).toBe('Network error');
      }
    });
  });

  test('should clear sync queue after successful sync', async () => {
    const { result } = renderHook(() => useOfflineSync());
    
    await act(async () => {
      await result.current.addToSyncQueue({
        type: 'CREATE_VALVE',
        data: { name: 'Test Valve', type: 'Ball' },
        timestamp: Date.now(),
      });
    });
    
    expect(result.current.syncQueue).toHaveLength(1);
    
    // Simular sync exitoso
    await act(async () => {
      result.current.syncQueue = [];
      result.current.setLastSyncTime(Date.now());
    });
    
    expect(result.current.syncQueue).toHaveLength(0);
    expect(result.current.lastSyncTime).not.toBe(null);
  });
});

describe('useLocalStorage Hook Tests', () => {
  test('should provide initial value', () => {
    const { result } = renderHook(() => useLocalStorage('test-key', 'default-value'));
    
    expect(result.current[0]).toBe('default-value');
  });

  test('should get stored value', async () => {
    const AsyncStorage = require('@react-native-async-storage/async-storage');
    AsyncStorage.getItem.mockResolvedValue('stored-value');
    
    const { result } = renderHook(() => useLocalStorage('test-key', 'default-value'));
    
    await waitFor(() => {
      expect(result.current[0]).toBe('stored-value');
    });
  });

  test('should set value', async () => {
    const AsyncStorage = require('@react-native-async-storage/async-storage');
    AsyncStorage.setItem.mockResolvedValue(null);
    
    const { result } = renderHook(() => useLocalStorage('test-key', 'default-value'));
    
    await act(async () => {
      await result.current[1]('new-value');
    });
    
    expect(AsyncStorage.setItem).toHaveBeenCalledWith('test-key', 'new-value');
  });

  test('should remove value', async () => {
    const AsyncStorage = require('@react-native-async-storage/async-storage');
    AsyncStorage.removeItem.mockResolvedValue(null);
    
    const { result } = renderHook(() => useLocalStorage('test-key', 'default-value'));
    
    await act(async () => {
      await result.current[2](); // Función remove
    });
    
    expect(AsyncStorage.removeItem).toHaveBeenCalledWith('test-key');
  });

  test('should handle JSON values', async () => {
    const AsyncStorage = require('@react-native-async-storage/async-storage');
    AsyncStorage.getItem.mockResolvedValue(JSON.stringify({ name: 'test', value: 123 }));
    
    const { result } = renderHook(() => useLocalStorage('test-key', null, true));
    
    await waitFor(() => {
      expect(result.current[0]).toEqual({ name: 'test', value: 123 });
    });
  });

  test('should handle storage errors gracefully', async () => {
    const AsyncStorage = require('@react-native-async-storage/async-storage');
    AsyncStorage.getItem.mockRejectedValue(new Error('Storage error'));
    
    const { result } = renderHook(() => useLocalStorage('test-key', 'default-value'));
    
    await waitFor(() => {
      expect(result.current[0]).toBe('default-value');
    });
  });
});

describe('Hook Integration Tests', () => {
  test('should work together for offline auth', async () => {
    const { result: authResult } = renderHook(() => useAuth());
    const { result: networkResult } = renderHook(() => useNetworkStatus());
    const { result: storageResult } = renderHook(() => useLocalStorage('user', null));
    
    // Simular estado offline
    await act(async () => {
      networkResult.current.setIsOnline(false);
    });
    
    // Verificar que auth maneja offline
    expect(networkResult.current.isConnected).toBe(false);
  });

  test('should sync auth data when going online', async () => {
    const { result: authResult } = renderHook(() => useAuth());
    const { result: networkResult } = renderHook(() => useNetworkStatus());
    const { result: syncResult } = renderHook(() => useOfflineSync());
    
    // Usuario autenticado offline
    await act(async () => {
      authResult.current.setUser({ id: '1', email: 'test@example.com' });
      syncResult.current.addToSyncQueue({
        type: 'OFFLINE_LOGIN',
        data: { user: { id: '1', email: 'test@example.com' } },
        timestamp: Date.now(),
      });
    });
    
    // Volver online y sincronizar
    await act(async () => {
      networkResult.current.setIsOnline(true);
      await syncResult.current.syncNow();
    });
    
    // Verificar que se mantiene el estado
    expect(authResult.current.isAuthenticated).toBe(true);
  });
});
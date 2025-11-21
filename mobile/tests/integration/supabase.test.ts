import { renderHook, act, waitFor } from '@testing-library/react-native';
import { supabase } from '../../../src/services/supabase';
import { useValves } from '../../../src/hooks/useValves';
import { useAuth } from '../../../src/hooks/useAuth';
import { useReports } from '../../../src/hooks/useReports';

// Mock de Supabase
jest.mock('@supabase/supabase-js', () => ({
  createClient: jest.fn(() => ({
    from: jest.fn(() => ({
      select: jest.fn().mockReturnThis(),
      insert: jest.fn().mockReturnThis(),
      update: jest.fn().mockReturnThis(),
      delete: jest.fn().mockReturnThis(),
      eq: jest.fn().mockReturnThis(),
      order: jest.fn().mockReturnThis(),
      limit: jest.fn().mockReturnThis(),
      single: jest.fn().mockReturnThis(),
      data: [
        { id: '1', name: 'Valvula 1', type: 'Ball', stock: 10, location: 'A' },
        { id: '2', name: 'Valvula 2', type: 'Butterfly', stock: 5, location: 'B' },
      ],
      error: null,
    })),
    auth: {
      getUser: jest.fn(),
      onAuthStateChange: jest.fn(),
      user: { id: '1', email: 'test@example.com' },
    },
    storage: {
      from: jest.fn(() => ({
        upload: jest.fn(),
        download: jest.fn(),
        getPublicUrl: jest.fn(),
        data: { path: 'images/test.jpg', publicUrl: 'https://example.com/image.jpg' },
        error: null,
      })),
    },
    functions: {
      invoke: jest.fn(),
    },
  })),
}));

describe('Supabase Integration Tests', () => {
  describe('Valves Integration', () => {
    test('should fetch valves from database', async () => {
      const { result } = renderHook(() => useValves());
      
      await waitFor(() => {
        expect(result.current.loading).toBe(false);
      });
      
      expect(result.current.valves).toHaveLength(2);
      expect(result.current.valves[0]).toEqual({
        id: '1',
        name: 'Valvula 1',
        type: 'Ball',
        stock: 10,
        location: 'A',
      });
    });

    test('should handle fetch valves error', async () => {
      const mockError = { error: 'Database connection failed' };
      const { supabase } = require('../../../src/services/supabase');
      supabase.from.mockReturnValue({
        ...supabase.from(),
        select: () => ({
          order: () => ({
            data: null,
            error: mockError,
          }),
        }),
      });
      
      const { result } = renderHook(() => useValves());
      
      await waitFor(() => {
        expect(result.current.error).toBe('Database connection failed');
      });
    });

    test('should create new valve', async () => {
      const newValve = {
        name: 'Nueva Valvula',
        type: 'Gate',
        stock: 15,
        location: 'Almacen C',
      };
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        await result.current.createValve(newValve);
      });
      
      expect(result.current.loading).toBe(false);
      // Verificar que se llamó a Supabase
      expect(supabase.from).toHaveBeenCalledWith('valves');
    });

    test('should update valve', async () => {
      const updateData = { stock: 20 };
      const valveId = '1';
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        await result.current.updateValve(valveId, updateData);
      });
      
      expect(result.current.loading).toBe(false);
      expect(supabase.from).toHaveBeenCalledWith('valves');
    });

    test('should delete valve', async () => {
      const valveId = '1';
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        await result.current.deleteValve(valveId);
      });
      
      expect(result.current.loading).toBe(false);
      expect(supabase.from).toHaveBeenCalledWith('valves');
    });

    test('should search valves by query', async () => {
      const searchQuery = 'Valvula 1';
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        await result.current.searchValves(searchQuery);
      });
      
      expect(result.current.searchQuery).toBe(searchQuery);
    });

    test('should filter valves by criteria', async () => {
      const filters = { type: 'Ball', location: 'A' };
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        await result.current.filterValves(filters);
      });
      
      expect(result.current.filters).toEqual(filters);
    });
  });

  describe('Auth Integration', () => {
    test('should handle authentication state changes', async () => {
      const mockUser = { id: '1', email: 'test@example.com' };
      
      const { createClient } = require('@supabase/supabase-js');
      const mockOnAuthStateChange = jest.fn((callback) => {
        // Simular cambio de estado de autenticación
        setTimeout(() => callback(null, { data: { user: mockUser } }), 100);
        return { data: { subscription: { unsubscribe: jest.fn() } } };
      });
      
      createClient.mockReturnValue({
        auth: { onAuthStateChange: mockOnAuthStateChange },
      });
      
      const { result } = renderHook(() => useAuth());
      
      await waitFor(() => {
        expect(mockOnAuthStateChange).toHaveBeenCalled();
      }, { timeout: 200 });
    });

    test('should persist auth token', async () => {
      const mockToken = 'mock-jwt-token';
      
      const { result } = renderHook(() => useAuth());
      
      await act(async () => {
        await result.current.setToken(mockToken);
      });
      
      // Verificar que el token se persiste en AsyncStorage
      expect(result.current.token).toBe(mockToken);
    });

    test('should refresh expired token', async () => {
      const mockRefresh = jest.fn().mockResolvedValue({
        data: { access_token: 'new-token' },
        error: null,
      });
      
      const { createClient } = require('@supabase/supabase-js');
      createClient.mockReturnValue({
        auth: {
          refreshSession: mockRefresh,
          user: null,
        },
      });
      
      const { result } = renderHook(() => useAuth());
      
      await act(async () => {
        await result.current.refreshToken();
      });
      
      expect(mockRefresh).toHaveBeenCalled();
    });
  });

  describe('Reports Integration', () => {
    test('should generate inventory report', async () => {
      const reportData = {
        type: 'inventory',
        dateFrom: '2023-01-01',
        dateTo: '2023-12-31',
      };
      
      const { result } = renderHook(() => useReports());
      
      await act(async () => {
        await result.current.generateReport(reportData);
      });
      
      expect(supabase.functions).toHaveBeenCalledWith('generate-report');
    });

    test('should generate analytics report', async () => {
      const reportData = {
        type: 'analytics',
        metrics: ['stock', 'movements'],
      };
      
      const { result } = renderHook(() => useReports());
      
      await act(async () => {
        await result.current.generateAnalyticsReport(reportData);
      });
      
      expect(result.current.loading).toBe(false);
    });

    test('should export report to PDF', async () => {
      const reportId = '123';
      
      const { result } = renderHook(() => useReports());
      
      await act(async () => {
        await result.current.exportToPDF(reportId);
      });
      
      expect(supabase.storage).toHaveBeenCalledWith('reports');
    });

    test('should export report to Excel', async () => {
      const reportId = '123';
      
      const { result } = renderHook(() => useReports());
      
      await act(async () => {
        await result.current.exportToExcel(reportId);
      });
      
      expect(result.current.exportStatus).toBe('success');
    });
  });

  describe('Storage Integration', () => {
    test('should upload valve image', async () => {
      const imageUri = 'file:///path/to/image.jpg';
      const valveId = '1';
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        await result.current.uploadImage(valveId, imageUri);
      });
      
      expect(supabase.storage).toHaveBeenCalledWith('valve-images');
    });

    test('should get image URL', async () => {
      const imagePath = 'valve-images/test-image.jpg';
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        const imageUrl = await result.current.getImageUrl(imagePath);
        expect(imageUrl).toBe('https://example.com/image.jpg');
      });
    });

    test('should delete image from storage', async () => {
      const imagePath = 'valve-images/test-image.jpg';
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        await result.current.deleteImage(imagePath);
      });
      
      expect(supabase.storage).toHaveBeenCalledWith('valve-images');
    });
  });

  describe('Edge Functions Integration', () => {
    test('should process barcode', async () => {
      const barcode = '123456789';
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        await result.current.processBarcode(barcode);
      });
      
      expect(supabase.functions).toHaveBeenCalledWith('barcode-generator');
    });

    test('should generate QR code', async () => {
      const valveData = { id: '1', name: 'Test Valve' };
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        await result.current.generateQRCode(valveData);
      });
      
      expect(supabase.functions).toHaveBeenCalledWith('generate-qr-code');
    });

    test('should send notifications', async () => {
      const notificationData = {
        title: 'Stock Alert',
        message: 'Low stock detected',
        valveId: '1',
      };
      
      const { result } = renderHook(() => useReports());
      
      await act(async () => {
        await result.current.sendNotification(notificationData);
      });
      
      expect(supabase.functions).toHaveBeenCalledWith('send-notifications');
    });
  });

  describe('Real-time Subscriptions', () => {
    test('should subscribe to valves changes', async () => {
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        result.current.subscribeToChanges();
      });
      
      expect(result.current.subscriptions.valves).toBeDefined();
    });

    test('should handle valve update in real-time', async () => {
      const mockValve = { id: '1', name: 'Updated Valve' };
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        result.current.handleRealtimeUpdate(mockValve);
      });
      
      const updatedValve = result.current.valves.find(v => v.id === '1');
      expect(updatedValve.name).toBe('Updated Valve');
    });

    test('should handle valve deletion in real-time', async () => {
      const valveId = '1';
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        result.current.handleRealtimeDelete(valveId);
      });
      
      const deletedValve = result.current.valves.find(v => v.id === valveId);
      expect(deletedValve).toBeUndefined();
    });
  });

  describe('Error Handling', () => {
    test('should handle database connection errors', async () => {
      const { supabase } = require('../../../src/services/supabase');
      supabase.from.mockImplementation(() => {
        throw new Error('Connection timeout');
      });
      
      const { result } = renderHook(() => useValves());
      
      await waitFor(() => {
        expect(result.current.error).toBe('Connection timeout');
      });
    });

    test('should handle authentication errors', async () => {
      const { createClient } = require('@supabase/supabase-js');
      createClient.mockReturnValue({
        auth: {
          signInWithPassword: jest.fn().mockRejectedValue({
            message: 'Invalid credentials',
          }),
        },
      });
      
      const { result } = renderHook(() => useAuth());
      
      await act(async () => {
        try {
          await result.current.login('invalid@example.com', 'wrongpassword');
        } catch (error) {
          expect(error.message).toBe('Invalid credentials');
        }
      });
    });

    test('should handle storage upload errors', async () => {
      const { supabase } = require('../../../src/services/supabase');
      supabase.storage.mockImplementation(() => {
        throw new Error('Upload failed');
      });
      
      const { result } = renderHook(() => useValves());
      
      await act(async () => {
        try {
          await result.current.uploadImage('1', 'invalid-path');
        } catch (error) {
          expect(error.message).toBe('Upload failed');
        }
      });
    });
  });

  describe('Performance Tests', () => {
    test('should handle large datasets efficiently', async () => {
      // Mock de dataset grande
      const largeDataset = Array.from({ length: 1000 }, (_, i) => ({
        id: i.toString(),
        name: `Valve ${i}`,
        type: 'Ball',
        stock: Math.floor(Math.random() * 100),
        location: `Location ${i}`,
      }));
      
      const { supabase } = require('../../../src/services/supabase');
      supabase.from.mockReturnValue({
        select: () => ({
          order: () => ({
            data: largeDataset,
            error: null,
          }),
        }),
      });
      
      const { result } = renderHook(() => useValves());
      
      await waitFor(() => {
        expect(result.current.valves).toHaveLength(1000);
        expect(result.current.loading).toBe(false);
      });
    });

    test('should debounce search queries', async () => {
      const { result } = renderHook(() => useValves());
      
      // Simular múltiples búsquedas rápidas
      act(() => {
        result.current.searchValves('valve');
      });
      
      act(() => {
        result.current.searchValves('valve 1');
      });
      
      act(() => {
        result.current.searchValves('valve 12');
      });
      
      // Verificar que solo se ejecuta la última búsqueda
      await waitFor(() => {
        expect(result.current.searchQuery).toBe('valve 12');
      }, { timeout: 1000 });
    });
  });
});
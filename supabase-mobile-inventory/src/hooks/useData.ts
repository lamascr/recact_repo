import { useState, useEffect, useCallback } from 'react';
import { MobileAPIService } from '../services/api';
import { Product, InventoryStock, Alert, Notification, MLPrediction } from '../types/supabase';
import { useAuth } from './useAuth';
import { useOfflineSync } from './useOfflineSync';
import { useRealtimeSubscription } from './useRealtime';

// =================== PRODUCTOS ===================

interface UseProductsOptions {
  category_id?: string;
  search?: string;
  is_active?: boolean;
  limit?: number;
  realtime?: boolean;
}

interface UseProductsReturn {
  products: Product[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  search: (query: string) => Promise<void>;
  createProduct: (product: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => Promise<Product>;
  updateProduct: (id: string, updates: Partial<Product>) => Promise<Product>;
  deleteProduct: (id: string) => Promise<void>;
  getProduct: (id: string) => Promise<Product | null>;
}

export function useProducts(options: UseProductsOptions = {}): UseProductsReturn {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { addOfflineChange } = useOfflineSync();

  const fetchProducts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await MobileAPIService.getProducts(options);
      setProducts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching products');
      console.error('Error fetching products:', err);
    } finally {
      setLoading(false);
    }
  }, [options]);

  const search = useCallback(async (query: string) => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await MobileAPIService.searchProducts(query);
      setProducts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error searching products');
      console.error('Error searching products:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  const createProduct = useCallback(async (productData: Omit<Product, 'id' | 'created_at' | 'updated_at'>) => {
    try {
      const product = await MobileAPIService.createProduct(productData);
      
      // Añadir a la lista local
      setProducts(prev => [product, ...prev]);
      
      // Si está offline, añadir cambio offline
      if (!navigator.onLine) {
        await addOfflineChange({
          table: 'products',
          action: 'insert',
          record_id: product.id,
          data: product,
        });
      }
      
      return product;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating product');
      throw err;
    }
  }, [addOfflineChange]);

  const updateProduct = useCallback(async (id: string, updates: Partial<Product>) => {
    try {
      const product = await MobileAPIService.updateProduct(id, updates);
      
      // Actualizar en la lista local
      setProducts(prev => prev.map(p => p.id === id ? product : p));
      
      // Si está offline, añadir cambio offline
      if (!navigator.onLine) {
        await addOfflineChange({
          table: 'products',
          action: 'update',
          record_id: id,
          data: updates,
        });
      }
      
      return product;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error updating product');
      throw err;
    }
  }, [addOfflineChange]);

  const deleteProduct = useCallback(async (id: string) => {
    try {
      await MobileAPIService.deleteProduct(id);
      
      // Remover de la lista local
      setProducts(prev => prev.filter(p => p.id !== id));
      
      // Si está offline, añadir cambio offline
      if (!navigator.onLine) {
        await addOfflineChange({
          table: 'products',
          action: 'delete',
          record_id: id,
          data: {},
        });
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error deleting product');
      throw err;
    }
  }, [addOfflineChange]);

  const getProduct = useCallback(async (id: string) => {
    try {
      return await MobileAPIService.getProduct(id);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching product');
      return null;
    }
  }, []);

  const refresh = useCallback(async () => {
    await fetchProducts();
  }, [fetchProducts]);

  // Suscripción en tiempo real
  useRealtimeSubscription({
    table: 'products',
    event: '*',
    enabled: options.realtime !== false,
    onInsert: (payload) => {
      console.log('New product inserted:', payload.new);
      // Añadir a la lista si no existe
      setProducts(prev => {
        const exists = prev.find(p => p.id === payload.new.id);
        if (exists) return prev;
        return [payload.new as Product, ...prev];
      });
    },
    onUpdate: (payload) => {
      console.log('Product updated:', payload.new);
      setProducts(prev => prev.map(p => 
        p.id === payload.new.id ? payload.new as Product : p
      ));
    },
    onDelete: (payload) => {
      console.log('Product deleted:', payload.old);
      setProducts(prev => prev.filter(p => p.id !== payload.old.id));
    },
  });

  useEffect(() => {
    fetchProducts();
  }, [fetchProducts]);

  return {
    products,
    loading,
    error,
    refresh,
    search,
    createProduct,
    updateProduct,
    deleteProduct,
    getProduct,
  };
}

// =================== INVENTARIO ===================

interface UseInventoryStockOptions {
  product_id?: string;
  location_id?: string;
  low_stock?: boolean;
  realtime?: boolean;
}

interface UseInventoryStockReturn {
  inventoryStock: (InventoryStock & { products?: Product })[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  updateStock: (productId: string, locationId: string, quantity: number, notes?: string) => Promise<InventoryStock>;
  getLowStockItems: () => Promise<(InventoryStock & { products: Product })[]>;
}

export function useInventoryStock(options: UseInventoryStockOptions = {}): UseInventoryStockReturn {
  const [inventoryStock, setInventoryStock] = useState<(InventoryStock & { products?: Product })[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { addOfflineChange } = useOfflineSync();

  const fetchInventoryStock = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await MobileAPIService.getInventoryStock(options);
      setInventoryStock(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching inventory stock');
      console.error('Error fetching inventory stock:', err);
    } finally {
      setLoading(false);
    }
  }, [options]);

  const updateStock = useCallback(async (productId: string, locationId: string, quantity: number, notes?: string) => {
    try {
      const stock = await MobileAPIService.updateStock(productId, locationId, quantity, notes);
      
      // Actualizar en la lista local
      setInventoryStock(prev => {
        const index = prev.findIndex(s => s.product_id === productId && s.location_id === locationId);
        if (index >= 0) {
          const updated = [...prev];
          updated[index] = { ...updated[index], ...stock };
          return updated;
        } else {
          return [...prev, stock];
        }
      });
      
      // Si está offline, añadir cambio offline
      if (!navigator.onLine) {
        await addOfflineChange({
          table: 'inventory_stock',
          action: 'update',
          record_id: stock.id,
          data: { product_id: productId, location_id: locationId, quantity },
        });
      }
      
      return stock;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error updating stock');
      throw err;
    }
  }, [addOfflineChange]);

  const getLowStockItems = useCallback(async () => {
    try {
      return await MobileAPIService.getLowStockItems();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching low stock items');
      console.error('Error fetching low stock items:', err);
      return [];
    }
  }, []);

  const refresh = useCallback(async () => {
    await fetchInventoryStock();
  }, [fetchInventoryStock]);

  // Suscripción en tiempo real para stock
  useRealtimeSubscription({
    table: 'inventory_stock',
    event: 'UPDATE',
    enabled: options.realtime !== false,
    onUpdate: (payload) => {
      console.log('Inventory stock updated:', payload.new);
      setInventoryStock(prev => prev.map(s => 
        s.id === payload.new.id ? { ...s, ...payload.new } : s
      ));
    },
  });

  useEffect(() => {
    fetchInventoryStock();
  }, [fetchInventoryStock]);

  return {
    inventoryStock,
    loading,
    error,
    refresh,
    updateStock,
    getLowStockItems,
  };
}

// =================== ALERTAS ===================

interface UseAlertsOptions {
  severity?: string;
  is_read?: boolean;
  product_id?: string;
  realtime?: boolean;
}

interface UseAlertsReturn {
  alerts: Alert[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  createAlert: (alert: Omit<Alert, 'id' | 'triggered_at'>) => Promise<Alert>;
  markAsRead: (id: number) => Promise<Alert>;
  resolveAlert: (id: number) => Promise<Alert>;
  getUnreadAlerts: () => Alert[];
}

export function useAlerts(options: UseAlertsOptions = {}): UseAlertsReturn {
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { addOfflineChange } = useOfflineSync();

  const fetchAlerts = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await MobileAPIService.getAlerts(options);
      setAlerts(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching alerts');
      console.error('Error fetching alerts:', err);
    } finally {
      setLoading(false);
    }
  }, [options]);

  const createAlert = useCallback(async (alertData: Omit<Alert, 'id' | 'triggered_at'>) => {
    try {
      const alert = await MobileAPIService.createAlert(alertData);
      setAlerts(prev => [alert, ...prev]);
      return alert;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error creating alert');
      throw err;
    }
  }, []);

  const markAsRead = useCallback(async (id: number) => {
    try {
      const alert = await MobileAPIService.markAlertAsRead(id);
      setAlerts(prev => prev.map(a => a.id === id ? alert : a));
      return alert;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error marking alert as read');
      throw err;
    }
  }, []);

  const resolveAlert = useCallback(async (id: number) => {
    try {
      const alert = await MobileAPIService.resolveAlert(id);
      setAlerts(prev => prev.map(a => a.id === id ? alert : a));
      return alert;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error resolving alert');
      throw err;
    }
  }, []);

  const getUnreadAlerts = useCallback(() => {
    return alerts.filter(alert => !alert.is_read);
  }, [alerts]);

  const unreadCount = getUnreadAlerts().length;

  const refresh = useCallback(async () => {
    await fetchAlerts();
  }, [fetchAlerts]);

  // Suscripción en tiempo real para alertas
  useRealtimeSubscription({
    table: 'alerts',
    event: '*',
    enabled: options.realtime !== false,
    onInsert: (payload) => {
      console.log('New alert created:', payload.new);
      setAlerts(prev => [payload.new as Alert, ...prev]);
    },
    onUpdate: (payload) => {
      console.log('Alert updated:', payload.new);
      setAlerts(prev => prev.map(a => a.id === payload.new.id ? payload.new as Alert : a));
    },
  });

  useEffect(() => {
    fetchAlerts();
  }, [fetchAlerts]);

  return {
    alerts,
    unreadCount,
    loading,
    error,
    refresh,
    createAlert,
    markAsRead,
    resolveAlert,
    getUnreadAlerts,
  };
}

// =================== NOTIFICACIONES ===================

interface UseNotificationsOptions {
  user_id?: string;
  is_read?: boolean;
  priority?: string;
  realtime?: boolean;
}

interface UseNotificationsReturn {
  notifications: Notification[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  markAsRead: (id: string) => Promise<Notification>;
  getUnreadNotifications: () => Notification[];
}

export function useNotifications(options: UseNotificationsOptions = {}): UseNotificationsReturn {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const { user } = useAuth();

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      
      const data = await MobileAPIService.getNotifications({
        ...options,
        user_id: options.user_id || user?.id,
      });
      setNotifications(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error fetching notifications');
      console.error('Error fetching notifications:', err);
    } finally {
      setLoading(false);
    }
  }, [options, user?.id]);

  const markAsRead = useCallback(async (id: string) => {
    try {
      const notification = await MobileAPIService.markNotificationAsRead(id);
      setNotifications(prev => prev.map(n => n.id === id ? notification : n));
      return notification;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Error marking notification as read');
      throw err;
    }
  }, []);

  const getUnreadNotifications = useCallback(() => {
    return notifications.filter(n => !n.is_read);
  }, [notifications]);

  const unreadCount = getUnreadNotifications().length;

  const refresh = useCallback(async () => {
    await fetchNotifications();
  }, [fetchNotifications]);

  // Suscripción en tiempo real para notificaciones
  useRealtimeSubscription({
    table: 'notifications',
    event: 'INSERT',
    enabled: options.realtime !== false && !!user?.id,
    onInsert: (payload) => {
      console.log('New notification received:', payload.new);
      // Solo añadir si es para el usuario actual
      if (payload.new.user_id === user?.id || !payload.new.user_id) {
        setNotifications(prev => [payload.new as Notification, ...prev]);
      }
    },
  });

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  return {
    notifications,
    unreadCount,
    loading,
    error,
    refresh,
    markAsRead,
    getUnreadNotifications,
  };
}
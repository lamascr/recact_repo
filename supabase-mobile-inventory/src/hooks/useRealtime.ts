import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase, REALTIME_CHANNELS } from '../lib/supabase';
import { RealtimeChannel } from '@supabase/supabase-js';

interface UseRealtimeSubscriptionOptions {
  table: string;
  event?: 'INSERT' | 'UPDATE' | 'DELETE' | '*';
  filter?: string;
  onInsert?: (payload: any) => void;
  onUpdate?: (payload: any) => void;
  onDelete?: (payload: any) => void;
  onError?: (error: any) => void;
  enabled?: boolean;
}

interface UseRealtimeReturn {
  isConnected: boolean;
  isSubscribed: boolean;
  lastEvent: any;
  subscribe: () => void;
  unsubscribe: () => void;
  refetch: () => void;
}

export function useRealtimeSubscription(options: UseRealtimeSubscriptionOptions): UseRealtimeReturn {
  const {
    table,
    event = '*',
    filter,
    onInsert,
    onUpdate,
    onDelete,
    onError,
    enabled = true,
  } = options;

  const [isConnected, setIsConnected] = useState(false);
  const [isSubscribed, setIsSubscribed] = useState(false);
  const [lastEvent, setLastEvent] = useState<any>(null);
  
  const channelRef = useRef<RealtimeChannel | null>(null);
  const subscriptionKey = `${table}-${event}-${filter || 'no-filter'}`;

  const handleInsert = useCallback((payload: any) => {
    console.log(`[${subscriptionKey}] Insert:`, payload);
    setLastEvent({ type: 'INSERT', payload, timestamp: new Date().toISOString() });
    onInsert?.(payload);
  }, [onInsert, subscriptionKey]);

  const handleUpdate = useCallback((payload: any) => {
    console.log(`[${subscriptionKey}] Update:`, payload);
    setLastEvent({ type: 'UPDATE', payload, timestamp: new Date().toISOString() });
    onUpdate?.(payload);
  }, [onUpdate, subscriptionKey]);

  const handleDelete = useCallback((payload: any) => {
    console.log(`[${subscriptionKey}] Delete:`, payload);
    setLastEvent({ type: 'DELETE', payload, timestamp: new Date().toISOString() });
    onDelete?.(payload);
  }, [onDelete, subscriptionKey]);

  const handleError = useCallback((error: any) => {
    console.error(`[${subscriptionKey}] Subscription error:`, error);
    setIsConnected(false);
    setIsSubscribed(false);
    onError?.(error);
  }, [onError, subscriptionKey]);

  const handleStatusChange = useCallback((status: string) => {
    console.log(`[${subscriptionKey}] Status:`, status);
    setIsConnected(status === 'SUBSCRIBED');
    if (status === 'SUBSCRIBED') {
      setIsSubscribed(true);
    } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED') {
      setIsSubscribed(false);
    }
  }, [subscriptionKey]);

  const subscribe = useCallback(() => {
    if (!enabled || channelRef.current) return;

    try {
      // Construir configuración del canal
      const channelConfig = {
        config: {
          broadcast: { self: true },
          presence: { key: Math.random().toString(36).substring(7) },
        },
      };

      // Configurar filtros
      let channelName = `public:${table}`;
      if (filter) {
        channelName += `?${filter}`;
      }

      // Crear canal
      const channel = supabase.channel(channelName, channelConfig);

      // Configurar suscripciones según el evento
      if (event === '*' || event === 'INSERT') {
        channel.on(
          'postgres_changes',
          { event: 'INSERT', schema: 'public', table },
          handleInsert
        );
      }

      if (event === '*' || event === 'UPDATE') {
        channel.on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table },
          handleUpdate
        );
      }

      if (event === '*' || event === 'DELETE') {
        channel.on(
          'postgres_changes',
          { event: 'DELETE', schema: 'public', table },
          handleDelete
        );
      }

      // Configurar manejo de errores y estados
      channel.on('system', {}, (payload) => {
        if (payload.event === 'connected') {
          handleStatusChange('CONNECTED');
        } else if (payload.event === 'disconnected') {
          handleStatusChange('DISCONNECTED');
        }
      });

      channel.on('broadcast', { event: 'system' }, (payload) => {
        console.log(`[${subscriptionKey}] Broadcast:`, payload);
      });

      // Suscribirse al canal
      channel.subscribe((status) => {
        console.log(`[${subscriptionKey}] Subscribe status:`, status);
        handleStatusChange(status);
        
        if (status === 'SUBSCRIBED') {
          console.log(`[${subscriptionKey}] Successfully subscribed`);
        } else if (status === 'CHANNEL_ERROR') {
          handleError(new Error('Channel subscription error'));
        } else if (status === 'TIMED_OUT') {
          handleError(new Error('Subscription timed out'));
        } else if (status === 'CLOSED') {
          handleError(new Error('Channel closed'));
        }
      });

      channelRef.current = channel;

    } catch (error) {
      console.error(`[${subscriptionKey}] Error creating subscription:`, error);
      handleError(error);
    }
  }, [
    enabled,
    table,
    event,
    filter,
    handleInsert,
    handleUpdate,
    handleDelete,
    handleError,
    handleStatusChange,
    subscriptionKey,
  ]);

  const unsubscribe = useCallback(() => {
    if (channelRef.current) {
      try {
        console.log(`[${subscriptionKey}] Unsubscribing...`);
        channelRef.current.unsubscribe();
      } catch (error) {
        console.error(`[${subscriptionKey}] Error unsubscribing:`, error);
      } finally {
        channelRef.current = null;
        setIsSubscribed(false);
        setIsConnected(false);
      }
    }
  }, [subscriptionKey]);

  const refetch = useCallback(() => {
    unsubscribe();
    if (enabled) {
      setTimeout(() => subscribe(), 100);
    }
  }, [unsubscribe, subscribe, enabled]);

  // Suscribirse automáticamente si está habilitado
  useEffect(() => {
    if (enabled) {
      subscribe();
    } else {
      unsubscribe();
    }

    return () => {
      unsubscribe();
    };
  }, [enabled, subscribe, unsubscribe]);

  // Cleanup al desmontar
  useEffect(() => {
    return () => {
      unsubscribe();
    };
  }, [unsubscribe]);

  return {
    isConnected,
    isSubscribed,
    lastEvent,
    subscribe,
    unsubscribe,
    refetch,
  };
}

// Hook predefinido para productos
export function useProductsRealtime(
  onProductInsert?: (payload: any) => void,
  onProductUpdate?: (payload: any) => void,
  enabled = true
) {
  return useRealtimeSubscription({
    table: 'products',
    event: '*',
    onInsert: onProductInsert,
    onUpdate: onProductUpdate,
    enabled,
  });
}

// Hook predefinido para stock de inventario
export function useInventoryStockRealtime(
  onStockUpdate?: (payload: any) => void,
  enabled = true
) {
  return useRealtimeSubscription({
    table: 'inventory_stock',
    event: 'UPDATE',
    onUpdate: onStockUpdate,
    enabled,
  });
}

// Hook predefinido para alertas
export function useAlertsRealtime(
  onAlertInsert?: (payload: any) => void,
  onAlertUpdate?: (payload: any) => void,
  enabled = true
) {
  return useRealtimeSubscription({
    table: 'alerts',
    event: '*',
    onInsert: onAlertInsert,
    onUpdate: onAlertUpdate,
    enabled,
  });
}

// Hook predefinido para notificaciones
export function useNotificationsRealtime(
  onNotificationInsert?: (payload: any) => void,
  enabled = true
) {
  return useRealtimeSubscription({
    table: 'notifications',
    event: 'INSERT',
    onInsert: onNotificationInsert,
    enabled,
  });
}

// Hook predefinido para movimientos de inventario
export function useInventoryMovementsRealtime(
  onMovementInsert?: (payload: any) => void,
  enabled = true
) {
  return useRealtimeSubscription({
    table: 'inventory_movements',
    event: 'INSERT',
    onInsert: onMovementInsert,
    enabled,
  });
}

// Hook para monitoreo de conexión de base de datos
export function useDatabaseConnection(onConnectionChange?: (isConnected: boolean) => void) {
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const checkConnection = async () => {
      try {
        const { data, error } = await supabase
          .from('products')
          .select('count')
          .limit(1);

        const connected = !error;
        setIsConnected(connected);
        onConnectionChange?.(connected);
      } catch (error) {
        setIsConnected(false);
        onConnectionChange?.(false);
      }
    };

    // Verificar conexión inicial
    checkConnection();

    // Verificar cada 30 segundos
    const interval = setInterval(checkConnection, 30000);

    return () => clearInterval(interval);
  }, [onConnectionChange]);

  return { isConnected };
}
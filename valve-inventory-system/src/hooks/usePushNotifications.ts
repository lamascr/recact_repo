import { useState, useEffect, useCallback } from 'react';
import { supabase } from '@/lib/supabase';

interface NotificationPermission {
  browser_push_enabled: boolean;
  location_enabled: boolean;
  geofencing_enabled: boolean;
  geofencing_radius: number;
}

interface PushNotification {
  id: string;
  title: string;
  body: string;
  category_id?: string;
  notification_type: string;
  data?: any;
  is_read: boolean;
  created_at: string;
}

interface LocationData {
  latitude: number;
  longitude: number;
  accuracy?: number;
  location_name?: string;
}

export function usePushNotifications() {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission | null>(null);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [location, setLocation] = useState<LocationData | null>(null);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    // Verificar soporte para notificaciones push y geolocalización
    const supported = 
      'serviceWorker' in navigator &&
      'PushManager' in window &&
      'Notification' in window &&
      'geolocation' in navigator;

    setIsSupported(supported);

    if (supported) {
      initializeNotifications();
      getCurrentLocation();
    }
  }, []);

  // Inicializar sistema de notificaciones
  const initializeNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();

      if (!user) return;

      // Registrar service worker
      const registration = await navigator.serviceWorker.register('/sw.js');
      console.log('Service Worker registrado:', registration);

      // Solicitar permisos de notificación
      await requestNotificationPermission();
      
      // Obtener configuración de permisos del usuario
      await loadUserPermissions(user.id);

      // Registrar token push
      await registerPushToken(user.id);

    } catch (error) {
      console.error('Error inicializando notificaciones:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Solicitar permisos de notificación
  const requestNotificationPermission = useCallback(async () => {
    try {
      if (!('Notification' in window)) {
        throw new Error('Este navegador no soporta notificaciones');
      }

      if (Notification.permission === 'default') {
        const permission = await Notification.requestPermission();
        
        if (permission !== 'granted') {
          throw new Error('Permisos de notificación denegados');
        }
      }

      return Notification.permission === 'granted';
    } catch (error) {
      console.error('Error solicitando permisos:', error);
      setError(error.message);
      return false;
    }
  }, []);

  // Solicitar permisos de geolocalización
  const requestLocationPermission = useCallback(async () => {
    try {
      if (!('geolocation' in navigator)) {
        throw new Error('Geolocalización no soportada');
      }

      return new Promise<boolean>((resolve) => {
        navigator.geolocation.getCurrentPosition(
          async (position) => {
            const locationData = {
              latitude: position.coords.latitude,
              longitude: position.coords.longitude,
              accuracy: position.coords.accuracy
            };

            setLocation(locationData);
            
            // Sincronizar ubicación con la base de datos
            await syncLocationToDatabase(locationData);
            
            resolve(true);
          },
          (error) => {
            console.error('Error obteniendo ubicación:', error);
            setError(`Error de ubicación: ${error.message}`);
            resolve(false);
          },
          {
            enableHighAccuracy: true,
            timeout: 10000,
            maximumAge: 300000
          }
        );
      });
    } catch (error) {
      console.error('Error solicitando permisos de ubicación:', error);
      setError(error.message);
      return false;
    }
  }, []);

  // Registrar token push
  const registerPushToken = useCallback(async (userId: string) => {
    try {
      if (!('serviceWorker' in navigator)) {
        console.warn('Service Worker no disponible');
        return;
      }

      const registration = await navigator.serviceWorker.ready;
      
      // Suscribirse a push notifications
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: process.env.VITE_VAPID_PUBLIC_KEY
      });

      const pushTokenString = JSON.stringify(subscription);
      setPushToken(pushTokenString);

      // Enviar token al servidor
      const { data, error } = await supabase.functions.invoke('geolocated-push-notifications', {
        body: {
          action: 'register_push_token',
          user_id: userId,
          notification_data: {
            token: pushTokenString,
            platform: 'web',
            device_name: navigator.userAgent,
            app_version: '1.0.0'
          }
        }
      });

      if (error) throw error;

      console.log('Token push registrado exitosamente:', data);
    } catch (error) {
      console.error('Error registrando token push:', error);
      setError(error.message);
    }
  }, []);

  // Sincronizar ubicación con la base de datos
  const syncLocationToDatabase = useCallback(async (locationData: LocationData) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase.functions.invoke('geolocated-push-notifications', {
        body: {
          action: 'update_location',
          user_id: user.id,
          location_data: locationData
        }
      });

      if (error) throw error;

      console.log('Ubicación sincronizada:', data);
    } catch (error) {
      console.error('Error sincronizando ubicación:', error);
    }
  }, []);

  // Obtener ubicación actual
  const getCurrentLocation = useCallback(async () => {
    try {
      const hasPermission = await requestLocationPermission();
      if (hasPermission) {
        // Activar seguimiento de ubicación
        startLocationTracking();
      }
    } catch (error) {
      console.error('Error obteniendo ubicación:', error);
    }
  }, [requestLocationPermission]);

  // Iniciar seguimiento de ubicación
  const startLocationTracking = useCallback(() => {
    if (!('geolocation' in navigator)) return;

    const watchId = navigator.geolocation.watchPosition(
      async (position) => {
        const locationData = {
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
          accuracy: position.coords.accuracy
        };

        setLocation(locationData);
        await syncLocationToDatabase(locationData);
      },
      (error) => {
        console.error('Error en seguimiento de ubicación:', error);
      },
      {
        enableHighAccuracy: true,
        timeout: 30000,
        maximumAge: 60000
      }
    );

    // Guardar ID del watcher para limpieza posterior
    return watchId;
  }, [syncLocationToDatabase]);

  // Cargar permisos de usuario
  const loadUserPermissions = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase.functions.invoke('geolocated-push-notifications', {
        body: {
          action: 'get_notification_preferences',
          user_id: userId
        }
      });

      if (error) throw error;

      setPermission(data.permissions);
    } catch (error) {
      console.error('Error cargando permisos:', error);
    }
  }, []);

  // Actualizar permisos de notificación
  const updateNotificationPermissions = useCallback(async (permissions: Partial<NotificationPermission>) => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase.functions.invoke('geolocated-push-notifications', {
        body: {
          action: 'update_notification_preferences',
          user_id: user.id,
          permission_data: permissions
        }
      });

      if (error) throw error;

      // Actualizar estado local
      setPermission(prev => ({ ...prev, ...permissions } as NotificationPermission));

      console.log('Permisos actualizados:', data);
    } catch (error) {
      console.error('Error actualizando permisos:', error);
      setError(error.message);
    } finally {
      setLoading(false);
    }
  }, []);

  // Enviar notificación de prueba
  const sendTestNotification = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase.functions.invoke('geolocated-push-notifications', {
        body: {
          action: 'send_location_based_notification',
          user_id: user.id,
          notification_data: {
            notification_type: 'test_notification',
            title: '🧪 Notificación de Prueba',
            message: 'Las notificaciones push están funcionando correctamente',
            trigger_conditions: {
              test: true,
              timestamp: new Date().toISOString()
            }
          },
          location_data: location
        }
      });

      if (error) throw error;

      console.log('Notificación de prueba enviada:', data);
    } catch (error) {
      console.error('Error enviando notificación de prueba:', error);
      setError(error.message);
    }
  }, [location]);

  // Obtener notificaciones no leídas
  const fetchUnreadNotifications = useCallback(async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase.functions.invoke('geolocated-push-notifications', {
        body: {
          action: 'get_unread_notifications',
          user_id: user.id,
          notification_data: { limit: 50 }
        }
      });

      if (error) throw error;

      setUnreadCount(data.unread_count);
      return data.notifications;
    } catch (error) {
      console.error('Error obteniendo notificaciones:', error);
      return [];
    }
  }, []);

  // Marcar notificación como leída
  const markAsRead = useCallback(async (notificationIds: string[]) => {
    try {
      const { data, error } = await supabase.functions.invoke('geolocated-push-notifications', {
        body: {
          action: 'mark_as_read',
          notification_data: { notification_ids: notificationIds }
        }
      });

      if (error) throw error;

      // Actualizar contador local
      setUnreadCount(prev => Math.max(0, prev - notificationIds.length));

      console.log('Notificaciones marcadas como leídas:', data);
    } catch (error) {
      console.error('Error marcando como leída:', error);
    }
  }, []);

  // Mostrar notificación local
  const showLocalNotification = useCallback((title: string, options: NotificationOptions = {}) => {
    if (Notification.permission === 'granted') {
      const notification = new Notification(title, {
        icon: '/icons/icon-192x192.png',
        badge: '/icons/badge-72x72.png',
        ...options
      });

      // Cerrar automáticamente después de 5 segundos
      setTimeout(() => {
        notification.close();
      }, 5000);

      return notification;
    }
  }, []);

  // Inicializar listeners para notificaciones
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.addEventListener('message', (event) => {
        const { type, data } = event.data;
        
        switch (type) {
          case 'NOTIFICATION_CLICKED':
            // Manejar clic en notificación
            console.log('Notificación clickeada:', data);
            // Aquí podrías navegar a la página relevante
            break;
          
          case 'NOTIFICATION_RECEIVED':
            // Notificación recibida
            console.log('Notificación recibida:', data);
            
            // Mostrar notificación local si está habilitada
            if (permission?.browser_push_enabled) {
              showLocalNotification(data.title, {
                body: data.body,
                data: data.data,
                tag: data.notification_type
              });
            }
            
            // Actualizar contador de no leídas
            setUnreadCount(prev => prev + 1);
            break;
        }
      });
    }
  }, [permission, showLocalNotification]);

  // Configurar geofencing (para futuras implementaciones)
  const setupGeofencing = useCallback(async (warehouses: any[]) => {
    try {
      // Esto se implementaría cuando se tenga la lógica de geofencing
      console.log('Configurando geofencing para:', warehouses);
    } catch (error) {
      console.error('Error configurando geofencing:', error);
    }
  }, []);

  return {
    // Estado
    isSupported,
    permission,
    pushToken,
    location,
    unreadCount,
    loading,
    error,

    // Acciones
    requestNotificationPermission,
    requestLocationPermission,
    updateNotificationPermissions,
    registerPushToken,
    sendTestNotification,
    fetchUnreadNotifications,
    markAsRead,
    showLocalNotification,
    getCurrentLocation,
    startLocationTracking,
    setupGeofencing,

    // Utilidades
    isLocationEnabled: permission?.location_enabled || false,
    isPushEnabled: permission?.browser_push_enabled || false,
    isGeofencingEnabled: permission?.geofencing_enabled || false
  };
}
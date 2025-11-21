import { useState, useEffect } from 'react';
import { supabase } from '@/lib/supabase';

export interface PushNotification {
  id: string;
  title: string;
  body: string;
  icon?: string;
  data?: any;
  timestamp: Date;
}

// Hook para gestionar notificaciones push
export function usePushNotifications() {
  const [isSupported, setIsSupported] = useState(false);
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [subscription, setSubscription] = useState<PushSubscription | null>(null);

  useEffect(() => {
    // Verificar soporte
    const supported = 'Notification' in window && 'serviceWorker' in navigator && 'PushManager' in window;
    setIsSupported(supported);

    if (supported) {
      setPermission(Notification.permission);
    }
  }, []);

  const requestPermission = async (): Promise<boolean> => {
    if (!isSupported) {
      console.error('Notificaciones push no soportadas');
      return false;
    }

    try {
      const result = await Notification.requestPermission();
      setPermission(result);
      return result === 'granted';
    } catch (error) {
      console.error('Error al solicitar permisos:', error);
      return false;
    }
  };

  const subscribeToPush = async (): Promise<PushSubscription | null> => {
    if (!isSupported || permission !== 'granted') {
      return null;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      
      // Obtener clave pública VAPID (debe configurarse en Supabase)
      const vapidPublicKey = import.meta.env.VITE_VAPID_PUBLIC_KEY || '';
      
      const subscription = await registration.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(vapidPublicKey),
      });

      setSubscription(subscription);
      
      // Guardar suscripción en Supabase
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('push_subscriptions').upsert({
          user_id: user.id,
          subscription: subscription.toJSON(),
          endpoint: subscription.endpoint,
        });
      }

      return subscription;
    } catch (error) {
      console.error('Error al suscribirse a push:', error);
      return null;
    }
  };

  const unsubscribeFromPush = async (): Promise<boolean> => {
    if (!subscription) return false;

    try {
      await subscription.unsubscribe();
      
      // Eliminar de Supabase
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        await supabase.from('push_subscriptions').delete().eq('user_id', user.id);
      }

      setSubscription(null);
      return true;
    } catch (error) {
      console.error('Error al desuscribirse:', error);
      return false;
    }
  };

  const showNotification = async (title: string, options?: NotificationOptions): Promise<void> => {
    if (!isSupported || permission !== 'granted') {
      console.warn('No se pueden mostrar notificaciones');
      return;
    }

    try {
      const registration = await navigator.serviceWorker.ready;
      await registration.showNotification(title, {
        icon: '/icons/icon-192x192.png',
        badge: '/icons/icon-72x72.png',
        ...options,
      });
    } catch (error) {
      console.error('Error al mostrar notificación:', error);
    }
  };

  return {
    isSupported,
    permission,
    subscription,
    requestPermission,
    subscribeToPush,
    unsubscribeFromPush,
    showNotification,
  };
}

// Helper para convertir VAPID key
function urlBase64ToUint8Array(base64String: string): Uint8Array {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

// Componente de configuración de notificaciones
import { Bell, BellOff } from 'lucide-react';
import { Button } from '@/components/ui';

export function NotificationSettings() {
  const {
    isSupported,
    permission,
    subscription,
    requestPermission,
    subscribeToPush,
    unsubscribeFromPush,
    showNotification,
  } = usePushNotifications();

  const handleToggleNotifications = async () => {
    if (permission !== 'granted') {
      const granted = await requestPermission();
      if (granted) {
        await subscribeToPush();
      }
    } else {
      if (subscription) {
        await unsubscribeFromPush();
      } else {
        await subscribeToPush();
      }
    }
  };

  const testNotification = async () => {
    await showNotification('Notificación de prueba', {
      body: 'Sistema de notificaciones funcionando correctamente',
      tag: 'test-notification',
    });
  };

  if (!isSupported) {
    return (
      <div className="text-sm text-gray-500 dark:text-gray-400">
        Las notificaciones push no están soportadas en este navegador
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold dark:text-white">Notificaciones Push</h3>
          <p className="text-sm text-gray-600 dark:text-gray-400">
            Recibe alertas importantes en tiempo real
          </p>
        </div>
        <Button
          variant={subscription ? 'primary' : 'secondary'}
          size="sm"
          onClick={handleToggleNotifications}
        >
          {subscription ? (
            <>
              <Bell className="h-4 w-4 mr-2" />
              Activadas
            </>
          ) : (
            <>
              <BellOff className="h-4 w-4 mr-2" />
              Desactivadas
            </>
          )}
        </Button>
      </div>

      {subscription && (
        <Button variant="secondary" size="sm" onClick={testNotification}>
          Probar notificación
        </Button>
      )}

      <div className="text-xs text-gray-500 dark:text-gray-400">
        Estado: {permission === 'granted' ? 'Autorizado' : permission === 'denied' ? 'Denegado' : 'No configurado'}
      </div>
    </div>
  );
}

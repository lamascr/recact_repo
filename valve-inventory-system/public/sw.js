// Service Worker para Sistema PWA ValveTech Pro - Inventario Avanzado
// Versión: 2.0.0
// Fecha: 2025-11-02

const CACHE_NAME = 'valvetech-inventory-v2';
const urlsToCache = [
  '/',
  '/static/js/bundle.js',
  '/static/css/main.css',
  '/manifest.json'
];

// Instalar Service Worker
self.addEventListener('install', event => {
  console.log('[SW] Instalando Service Worker...');
  
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('[SW] Cache abierto, precargando recursos...');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log('[SW] Recursos precargados correctamente');
        return self.skipWaiting();
      })
      .catch(error => {
        console.error('[SW] Error precargando recursos:', error);
      })
  );
});

// Activar Service Worker
self.addEventListener('activate', event => {
  console.log('[SW] Activando Service Worker...');
  
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('[SW] Eliminando cache antiguo:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('[SW] Service Worker activado');
      return self.clients.claim();
    })
  );
});

// Interceptar peticiones de red
self.addEventListener('fetch', event => {
  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Devolver desde cache si está disponible
        if (response) {
          return response;
        }
        
        // Si no está en cache, hacer petición de red
        return fetch(event.request)
          .then(response => {
            // Verificar si la respuesta es válida
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }
            
            // Clonar la respuesta para guardarla en cache
            const responseToCache = response.clone();
            
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
              });
            
            return response;
          })
          .catch(() => {
            // Si falla la petición de red, devolver página offline si es una navegación
            if (event.request.destination === 'document') {
              return caches.match('/offline.html');
            }
          });
      })
  );
});

// Manejar mensajes del cliente
self.addEventListener('message', event => {
  console.log('[SW] Mensaje recibido:', event.data);
  
  if (event.data && event.data.type === 'SKIP_WAITING') {
    self.skipWaiting();
  }
  
  if (event.data && event.data.type === 'GET_VERSION') {
    event.ports[0].postMessage({ version: '1.0.0' });
  }
  
  if (event.data && event.data.type === 'SHOW_NOTIFICATION') {
    const { title, options } = event.data;
    showNotification(title, options);
  }
});

// Manejar notificaciones push
self.addEventListener('push', event => {
  console.log('[SW] Push recibido:', event);
  
  let data = {};
  
  try {
    if (event.data) {
      data = event.data.json();
    }
  } catch (error) {
    console.error('[SW] Error parseando datos push:', error);
    data = {
      title: 'Notificación del Sistema',
      body: event.data ? event.data.text() : 'Nueva notificación recibida',
      icon: '/favicon.ico'
    };
  }
  
  const title = data.title || 'ValveTech Pro';
  const options = {
    body: data.body || data.message || 'Tienes una nueva notificación',
    icon: data.icon || '/favicon.ico',
    badge: data.badge || '/favicon.ico',
    tag: data.tag || 'valvetech-alert',
    renotify: data.renotify || false,
    requireInteraction: data.requireInteraction || false,
    silent: data.silent || false,
    vibrate: data.vibrate || [200, 100, 200],
    timestamp: Date.now(),
    data: {
      url: data.url || '/',
      alert_id: data.alert_id,
      alert_type: data.alert_type,
      priority: data.priority,
      ...data.metadata
    },
    actions: [
      {
        action: 'view',
        title: 'Ver Detalles',
        icon: '/icons/eye.png'
      },
      {
        action: 'dismiss',
        title: 'Descartar',
        icon: '/icons/close.png'
      }
    ]
  };
  
  // Mostrar notificación
  event.waitUntil(
    self.registration.showNotification(title, options)
  );
});

// Manejar clic en notificaciones
self.addEventListener('notificationclick', event => {
  console.log('[SW] Clic en notificación:', event.notification.tag);
  
  event.notification.close();
  
  const data = event.notification.data || {};
  const action = event.action;
  
  if (action === 'view') {
    // Abrir la aplicación en la página principal o la URL específica
    const targetUrl = data.url || '/dashboard';
    openUrl(targetUrl);
  } else if (action === 'dismiss') {
    // Solo cerrar la notificación (ya se cerró arriba)
    console.log('[SW] Notificación descartada');
  } else {
    // Clic en la notificación (sin acción específica)
    const targetUrl = data.url || '/dashboard';
    openUrl(targetUrl);
  }
});

// Manejar eventos de notificación mostrada
self.addEventListener('notificationdisplayed', event => {
  console.log('[SW] Notificación mostrada:', event.notification.tag);
  
  // Registrar en analytics o logs
  const data = event.notification.data || {};
  
  // Enviar evento de analytics (en un entorno real)
  if (data.alert_id) {
    console.log(`[SW] Analytics: Notificación mostrada para alerta ${data.alert_id}`);
  }
});

// Manejar eventos de notificación cerrada
self.addEventListener('notificationclosed', event => {
  console.log('[SW] Notificación cerrada:', event.notification.tag);
  
  // Registrar en analytics o logs
  const data = event.notification.data || {};
  
  if (data.alert_id) {
    console.log(`[SW] Analytics: Notificación cerrada para alerta ${data.alert_id}`);
  }
});

// Manejar Background Sync
self.addEventListener('sync', event => {
  console.log('[SW] Background sync:', event.tag);
  
  if (event.tag === 'sync-offline-actions') {
    event.waitUntil(syncOfflineActions());
  }
  
  if (event.tag === 'sync-inventory-data') {
    event.waitUntil(syncInventoryData());
  }
  
  if (event.tag === 'sync-analytics') {
    event.waitUntil(syncAnalyticsData());
  }
});

// Funciones de Background Sync
async function syncOfflineActions() {
  try {
    console.log('[SW] Sincronizando acciones offline...');
    
    // Obtener acciones pendientes del cache
    const cache = await caches.open('offline-actions');
    const requests = await cache.keys();
    
    for (const request of requests) {
      try {
        const response = await fetch(request);
        if (response.ok) {
          await cache.delete(request);
          console.log('[SW] Acción sincronizada:', request.url);
        }
      } catch (error) {
        console.log('[SW] Error sincronizando acción:', request.url, error);
      }
    }
  } catch (error) {
    console.error('[SW] Error en sync offline actions:', error);
  }
}

async function syncInventoryData() {
  try {
    console.log('[SW] Sincronizando datos de inventario...');
    
    // Sincronizar datos de inventario pendientes
    const response = await fetch('/api/sync/inventory', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        timestamp: Date.now(),
        actions: 'inventory-sync'
      })
    });
    
    if (response.ok) {
      console.log('[SW] Datos de inventario sincronizados');
    }
  } catch (error) {
    console.error('[SW] Error sincronizando inventario:', error);
  }
}

async function syncAnalyticsData() {
  try {
    console.log('[SW] Sincronizando analytics...');
    
    // Obtener datos de analytics del cache
    const analyticsData = localStorage.getItem('performance_metrics');
    if (analyticsData) {
      const response = await fetch('/api/analytics/performance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: analyticsData
      });
      
      if (response.ok) {
        localStorage.removeItem('performance_metrics');
        console.log('[SW] Analytics sincronizados');
      }
    }
  } catch (error) {
    console.error('[SW] Error sincronizando analytics:', error);
  }
}

// Manejar periodic background sync (si está disponible)
self.addEventListener('periodicsync', event => {
  console.log('[SW] Periodic sync:', event.tag);
  
  if (event.tag === 'periodic-inventory-sync') {
    event.waitUntil(syncInventoryData());
  }
});

// Registrar sync programático
async function registerBackgroundSync(tag) {
  if ('serviceWorker' in navigator && 'sync' in window.ServiceWorkerRegistration.prototype) {
    try {
      const registration = await navigator.serviceWorker.ready;
      await registration.sync.register(tag);
      console.log('[SW] Background sync registrado:', tag);
    } catch (error) {
      console.error('[SW] Error registrando background sync:', error);
    }
  }
}

// Función para abrir URL
function openUrl(url) {
  event.waitUntil(
    clients.matchAll({ type: 'window', includeUncontrolled: true })
      .then(clientList => {
        // Verificar si ya hay una ventana abierta con la URL
        for (const client of clientList) {
          if (client.url.includes(url) && 'focus' in client) {
            return client.focus();
          }
        }
        
        // Si no hay ventana abierta, abrir una nueva
        if (clients.openWindow) {
          return clients.openWindow(url);
        }
      })
  );
}

// Función para mostrar notificaciones manualmente
function showNotification(title, options = {}) {
  const defaultOptions = {
    icon: '/favicon.ico',
    badge: '/favicon.ico',
    tag: 'manual-notification',
    requireInteraction: false,
    vibrate: [200, 100, 200]
  };
  
  const notificationOptions = { ...defaultOptions, ...options };
  
  return self.registration.showNotification(title, notificationOptions);
}

// Manejar errores globales
self.addEventListener('error', event => {
  console.error('[SW] Error en Service Worker:', event.error);
});

self.addEventListener('unhandledrejection', event => {
  console.error('[SW] Promise rechazada no manejada:', event.reason);
});

// Funciones de utilidad para el sistema de alertas
const AlertUtils = {
  // Verificar si una alerta es urgente
  isUrgentAlert(alertData) {
    return alertData.priority === 'critical' || 
           alertData.urgent === true ||
           alertData.alert_type === 'system';
  },
  
  // Obtener configuración de vibración según la prioridad
  getVibrationPattern(priority) {
    switch (priority) {
      case 'critical':
        return [300, 100, 300, 100, 300];
      case 'high':
        return [200, 100, 200];
      case 'medium':
        return [200, 100, 200];
      case 'low':
        return [200];
      default:
        return [200, 100, 200];
    }
  },
  
  // Obtener icono según el tipo de alerta
  getAlertIcon(alertType) {
    const iconMap = {
      'low_stock': '/icons/package.png',
      'expiration': '/icons/calendar.png',
      'system': '/icons/monitor.png',
      'maintenance': '/icons/settings.png',
      'quality': '/icons/shield.png',
      'delivery': '/icons/truck.png',
      'overstock': '/icons/trending-up.png',
      'reorder_point': '/icons/shopping-cart.png'
    };
    
    return iconMap[alertType] || '/icons/bell.png';
  }
};

// Exponer utilidades globalmente (para debugging)
self.AlertUtils = AlertUtils;

console.log('[SW] Service Worker cargado correctamente - ValveTech Pro v2.0.0');
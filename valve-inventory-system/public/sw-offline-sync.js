/**
 * Service Worker para sincronización en background
 * 
 * Características:
 * - Sincronización automática en background
 * - Manejo de notificaciones push
 * - Cache inteligente de recursos
 * - Background sync para cola offline
 */

const CACHE_NAME = 'valve-inventory-offline-v1';
const OFFLINE_URL = '/offline.html';
const SYNC_TAG = 'background-sync';

// Recursos estáticos a cachear
const STATIC_CACHE_URLS = [
  '/',
  '/offline.html',
  '/manifest.json',
  // Agregar otros recursos estáticos según sea necesario
];

// APIs que requieren cache especial
const API_CACHE_PATTERNS = [
  /\/api\/valve-products/,
  /\/api\/valve-categories/,
  /\/api\/movements/
];

/**
 * Instalación del Service Worker
 */
self.addEventListener('install', (event) => {
  console.log('[SW] Instalando Service Worker...');
  
  event.waitUntil(
    Promise.all([
      // Cache de recursos estáticos
      caches.open(CACHE_NAME).then((cache) => {
        console.log('[SW] Cacheando recursos estáticos...');
        return cache.addAll(STATIC_CACHE_URLS);
      }),
      
      // Skip waiting para activar inmediatamente
      self.skipWaiting()
    ])
  );
});

/**
 * Activación del Service Worker
 */
self.addEventListener('activate', (event) => {
  console.log('[SW] Activando Service Worker...');
  
  event.waitUntil(
    Promise.all([
      // Limpiar caches antiguos
      caches.keys().then((cacheNames) => {
        return Promise.all(
          cacheNames.map((cacheName) => {
            if (cacheName !== CACHE_NAME) {
              console.log('[SW] Eliminando cache antiguo:', cacheName);
              return caches.delete(cacheName);
            }
          })
        );
      }),
      
      // Tomar control de todas las páginas
      self.clients.claim()
    ])
  );
});

/**
 * Interceptar requests
 */
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Solo manejar requests del mismo origen
  if (url.origin !== location.origin) {
    return;
  }

  // Estrategia de cache según el tipo de request
  if (request.method === 'GET') {
    event.respondWith(handleGetRequest(request));
  } else if (request.method === 'POST' || request.method === 'PUT' || request.method === 'DELETE') {
    event.respondWith(handleMutationRequest(request));
  }
});

/**
 * Manejar requests GET con estrategia de cache
 */
async function handleGetRequest(request) {
  const url = new URL(request.url);
  
  try {
    // Intentar red primero
    const networkResponse = await fetch(request);
    
    // Cachear responses exitosas de APIs
    if (networkResponse.ok && isApiRequest(url)) {
      const cache = await caches.open(CACHE_NAME);
      cache.put(request, networkResponse.clone());
    }
    
    return networkResponse;
  } catch (error) {
    console.log('[SW] Error de red, intentando cache:', error);
    
    // Fallback a cache
    const cachedResponse = await caches.match(request);
    if (cachedResponse) {
      return cachedResponse;
    }
    
    // Fallback final: página offline
    if (request.mode === 'navigate') {
      const offlineResponse = await caches.match(OFFLINE_URL);
      if (offlineResponse) {
        return offlineResponse;
      }
    }
    
    // Respuesta de error genérica
    return new Response('Sin conexión y sin datos cacheados', {
      status: 503,
      statusText: 'Service Unavailable'
    });
  }
}

/**
 * Manejar requests de mutación (POST, PUT, DELETE)
 */
async function handleMutationRequest(request) {
  try {
    // Intentar en la red
    const networkResponse = await fetch(request);
    
    // Si es exitoso, notificar a la página principal
    if (networkResponse.ok) {
      notifyClients('sync-success', {
        type: 'api-success',
        url: request.url,
        timestamp: Date.now()
      });
    }
    
    return networkResponse;
  } catch (error) {
    console.log('[SW] Error en mutation, guardando para sync:', error);
    
    // Guardar request para sincronización posterior
    await queueForSync(request);
    
    // Retornar respuesta de éxito simulada
    return new Response(JSON.stringify({
      success: true,
      offline: true,
      message: 'Operación guardada para sincronización posterior'
    }), {
      status: 202, // Accepted
      headers: { 'Content-Type': 'application/json' }
    });
  }
}

/**
 * Verificar si es un request de API
 */
function isApiRequest(url) {
  return API_CACHE_PATTERNS.some(pattern => pattern.test(url.pathname));
}

/**
 * Encolar request para sincronización posterior
 */
async function queueForSync(request) {
  try {
    const requestData = {
      url: request.url,
      method: request.method,
      headers: Object.fromEntries(request.headers.entries()),
      body: request.method !== 'GET' ? await request.text() : null,
      timestamp: Date.now()
    };
    
    // Guardar en IndexedDB del Service Worker
    const db = await openSWDatabase();
    const transaction = db.transaction(['sync_queue'], 'readwrite');
    const store = transaction.objectStore('sync_queue');
    
    await store.add({
      id: crypto.randomUUID(),
      ...requestData,
      synced: false,
      retries: 0
    });
    
    // Registrar background sync
    if ('sync' in self.registration) {
      await self.registration.sync.register(SYNC_TAG);
    }
    
    console.log('[SW] Request encolado para sync:', requestData);
  } catch (error) {
    console.error('[SW] Error encolando para sync:', error);
  }
}

/**
 * Sincronización en background
 */
self.addEventListener('sync', (event) => {
  console.log('[SW] Background sync triggered:', event.tag);
  
  if (event.tag === SYNC_TAG) {
    event.waitUntil(performBackgroundSync());
  }
});

/**
 * Realizar sincronización en background
 */
async function performBackgroundSync() {
  try {
    console.log('[SW] Iniciando sincronización en background...');
    
    const db = await openSWDatabase();
    const transaction = db.transaction(['sync_queue'], 'readwrite');
    const store = transaction.objectStore('sync_queue');
    
    // Obtener requests pendientes
    const pendingRequests = await store.getAll();
    
    if (pendingRequests.length === 0) {
      console.log('[SW] No hay requests pendientes para sync');
      return;
    }
    
    let successCount = 0;
    let errorCount = 0;
    
    for (const requestData of pendingRequests) {
      try {
        // Recrear request
        const request = new Request(requestData.url, {
          method: requestData.method,
          headers: requestData.headers,
          body: requestData.body
        });
        
        // Intentar ejecutar
        const response = await fetch(request);
        
        if (response.ok) {
          // Marcar como sincronizado
          await store.delete(requestData.id);
          successCount++;
          
          console.log('[SW] Request sincronizado exitosamente:', requestData.url);
        } else {
          throw new Error(`HTTP ${response.status}`);
        }
      } catch (error) {
        console.error('[SW] Error sincronizando request:', error);
        errorCount++;
        
        // Incrementar reintentos
        requestData.retries++;
        if (requestData.retries < 3) {
          await store.put(requestData);
        } else {
          // Eliminar después de 3 intentos
          await store.delete(requestData.id);
        }
      }
    }
    
    // Notificar resultados
    notifyClients('sync-completed', {
      successCount,
      errorCount,
      total: pendingRequests.length,
      timestamp: Date.now()
    });
    
    console.log('[SW] Sync completado:', { successCount, errorCount });
    
  } catch (error) {
    console.error('[SW] Error en sincronización en background:', error);
    
    notifyClients('sync-error', {
      error: error.message,
      timestamp: Date.now()
    });
  }
}

/**
 * Manejar notificaciones push
 */
self.addEventListener('push', (event) => {
  if (!event.data) {
    return;
  }
  
  try {
    const data = event.data.json();
    console.log('[SW] Notificación push recibida:', data);
    
    const options = {
      body: data.body || 'Nueva actualización disponible',
      icon: '/icon-192x192.png',
      badge: '/badge-72x72.png',
      data: data.data || {},
      actions: [
        {
          action: 'open',
          title: 'Abrir aplicación'
        },
        {
          action: 'dismiss',
          title: 'Descartar'
        }
      ],
      requireInteraction: data.requireInteraction || false,
      tag: data.tag || 'default'
    };
    
    event.waitUntil(
      self.registration.showNotification(data.title || 'Sistema de Inventario', options)
    );
  } catch (error) {
    console.error('[SW] Error procesando push:', error);
  }
});

/**
 * Manejar clicks en notificaciones
 */
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  const { action } = event;
  
  if (action === 'open') {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});

/**
 * Notificar a todos los clientes
 */
function notifyClients(type, data) {
  self.clients.matchAll().then((clients) => {
    clients.forEach((client) => {
      client.postMessage({
        type,
        data
      });
    });
  });
}

/**
 * Abrir base de datos IndexedDB del Service Worker
 */
function openSWDatabase() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('SW_Offline_DB', 1);
    
    request.onerror = () => reject(request.error);
    request.onsuccess = () => resolve(request.result);
    
    request.onupgradeneeded = (event) => {
      const db = event.target.result;
      
      // Crear store para cola de sincronización
      if (!db.objectStoreNames.contains('sync_queue')) {
        const store = db.createObjectStore('sync_queue', { keyPath: 'id' });
        store.createIndex('synced', 'synced');
        store.createIndex('retries', 'retries');
      }
      
      // Crear store para cache de APIs
      if (!db.objectStoreNames.contains('api_cache')) {
        db.createObjectStore('api_cache', { keyPath: 'url' });
      }
    };
  });
}

/**
 * Mensaje de inicio
 */
console.log('[SW] Service Worker cargado y listo');

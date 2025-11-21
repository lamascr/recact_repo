// Cloudflare Worker para gateway de API con optimización edge
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const method = request.method;
    
    // Configuración de endpoints de API
    const apiConfig = {
      versions: {
        'v1': {
          base: 'https://api-v1.example.com',
          endpoints: {
            '/auth': { service: 'auth', version: 'v1' },
            '/users': { service: 'users', version: 'v1' },
            '/products': { service: 'products', version: 'v1' },
            '/orders': { service: 'orders', version: 'v1' },
            '/analytics': { service: 'analytics', version: 'v1' }
          }
        },
        'v2': {
          base: 'https://api-v2.example.com',
          endpoints: {
            '/auth': { service: 'auth', version: 'v2' },
            '/users': { service: 'users', version: 'v2' },
            '/products': { service: 'products', version: 'v2' },
            '/orders': { service: 'orders', version: 'v2' },
            '/analytics': { service: 'analytics', version: 'v2' }
          }
        }
      },
      services: {
        'auth': {
          base: 'https://auth-service.example.com',
          regions: ['americas', 'europe', 'asia'],
          caching: { enabled: true, ttl: 300 }
        },
        'users': {
          base: 'https://users-service.example.com',
          regions: ['americas', 'europe', 'asia'],
          caching: { enabled: true, ttl: 600 }
        },
        'products': {
          base: 'https://products-service.example.com',
          regions: ['americas', 'europe', 'asia', 'global'],
          caching: { enabled: true, ttl: 1800 }
        },
        'orders': {
          base: 'https://orders-service.example.com',
          regions: ['americas', 'europe', 'asia'],
          caching: { enabled: false, ttl: 0 }
        },
        'analytics': {
          base: 'https://analytics-service.example.com',
          regions: ['global'],
          caching: { enabled: true, ttl: 3600 }
        }
      }
    };
    
    // Solo manejar requests de API
    if (!url.pathname.startsWith('/api/')) {
      return fetch(request);
    }
    
    try {
      // Parsear versión de API
      const apiVersion = extractApiVersion(url.pathname) || 'v1';
      
      // Determinar servicio objetivo
      const serviceInfo = determineTargetService(url.pathname, apiVersion, apiConfig);
      
      if (!serviceInfo) {
        return new Response(JSON.stringify({
          error: 'API endpoint not found',
          path: url.pathname,
          supported_versions: Object.keys(apiConfig.versions)
        }), {
          status: 404,
          headers: {
            'Content-Type': 'application/json',
            'CF-Error': 'endpoint_not_found'
          }
        });
      }
      
      // Aplicar optimizaciones
      const optimizedRequest = await optimizeApiRequest(request, serviceInfo);
      
      // Enrutar a servicio backend
      const backendResponse = await routeToBackend(optimizedRequest, serviceInfo);
      
      // Procesar respuesta
      const processedResponse = await processApiResponse(backendResponse, serviceInfo, url);
      
      return processedResponse;
      
    } catch (error) {
      console.error('API Gateway Error:', error);
      return new Response(JSON.stringify({
        error: 'Internal server error',
        message: error.message,
        request_id: generateRequestId()
      }), {
        status: 500,
        headers: {
          'Content-Type': 'application/json',
          'CF-Error': 'internal_error'
        }
      });
    }
  }
};

function extractApiVersion(pathname) {
  const versionMatch = pathname.match(/\/api\/(v\d+)/);
  return versionMatch ? versionMatch[1] : null;
}

function determineTargetService(pathname, version, apiConfig) {
  // Remover versión del path
  const cleanPath = pathname.replace(/\/api\/(v\d+)/, '');
  
  // Buscar endpoint en la versión especificada
  const versionConfig = apiConfig.versions[version];
  if (!versionConfig) return null;
  
  // Buscar servicio que coincida
  for (const [pattern, serviceInfo] of Object.entries(versionConfig.endpoints)) {
    if (pathname.startsWith(`/api/${version}${pattern}`)) {
      const serviceConfig = apiConfig.services[serviceInfo.service];
      if (serviceConfig) {
        return {
          service: serviceInfo.service,
          version: serviceInfo.version,
          pattern: pattern,
          path: pathname,
          config: serviceConfig
        };
      }
    }
  }
  
  return null;
}

async function optimizeApiRequest(request, serviceInfo) {
  const optimizedRequest = new Request(request);
  
  // Agregar headers de optimización
  optimizedRequest.headers.set('CF-API-Optimized', 'true');
  optimizedRequest.headers.set('CF-API-Service', serviceInfo.service);
  optimizedRequest.headers.set('CF-API-Version', serviceInfo.version);
  
  // Optimizar headers según el servicio
  if (serviceInfo.service === 'auth') {
    optimizedRequest.headers.set('CF-Auth-Optimization', 'true');
  } else if (serviceInfo.service === 'products') {
    optimizedRequest.headers.set('CF-Product-Cache', 'enabled');
  }
  
  // Remover headers innecesarios para reducir latencia
  const unnecessaryHeaders = [
    'accept-encoding',
    'if-none-match',
    'if-modified-since'
  ];
  
  unnecessaryHeaders.forEach(header => {
    optimizedRequest.headers.delete(header);
  });
  
  return optimizedRequest;
}

async function routeToBackend(request, serviceInfo) {
  const backendUrl = constructBackendUrl(request.url, serviceInfo);
  
  // Seleccionar región óptima
  const optimalRegion = await selectOptimalRegion(serviceInfo.config.regions);
  
  const backendRequest = new Request(backendUrl, {
    method: request.method,
    headers: new Headers({
      ...Object.fromEntries(request.headers.entries()),
      'CF-Target-Region': optimalRegion,
      'X-Forwarded-For': request.headers.get('CF-Connecting-IP') || '',
      'X-Forwarded-Proto': 'https',
      'X-Original-Host': 'api.example.com'
    }),
    body: request.method !== 'GET' && request.method !== 'HEAD' ? request.body : undefined
  });
  
  // Timeout configurado por servicio
  const timeout = getServiceTimeout(serviceInfo.service);
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeout);
  
  try {
    const response = await fetch(backendRequest, {
      signal: controller.signal
    });
    clearTimeout(timeoutId);
    return response;
  } catch (error) {
    clearTimeout(timeoutId);
    
    // Intentar failover
    return await handleFailover(request, serviceInfo, error);
  }
}

function constructBackendUrl(originalUrl, serviceInfo) {
  const url = new URL(originalUrl);
  const cleanPath = url.pathname.replace(/\/api\/(v\d+)/, '');
  
  return `${serviceInfo.config.base}${cleanPath}${url.search}`;
}

async function selectOptimalRegion(availableRegions) {
  // Lógica de selección de región basada en latencia y carga
  const country = getRequestCountry(); // Obtener país desde contexto
  
  const regionPreferences = {
    americas: ['us-east-1', 'us-west-1', 'sa-east-1'],
    europe: ['eu-west-1', 'eu-central-1', 'eu-north-1'],
    asia: ['ap-southeast-1', 'ap-northeast-1', 'ap-south-1'],
    global: ['us-east-1', 'eu-west-1', 'ap-southeast-1']
  };
  
  for (const region of availableRegions) {
    if (regionPreferences[region]) {
      return regionPreferences[region][0]; // Usar el primer endpoint disponible
    }
  }
  
  return availableRegions[0]; // Fallback
}

function getRequestCountry() {
  // Obtener país desde headers de CloudFlare
  return 'US'; // Placeholder - se obtiene de CF-IPCountry
}

async function handleFailover(request, serviceInfo, originalError) {
  console.log(`Attempting failover for service: ${serviceInfo.service}`);
  
  // Usar endpoint de fallback
  const failoverUrl = serviceInfo.config.base.replace('https://', 'https://backup.');
  
  const failoverRequest = new Request(failoverUrl, {
    method: request.method,
    headers: request.headers,
    body: request.body
  });
  
  try {
    const response = await fetch(failoverRequest);
    response.headers.set('CF-Failover-Used', 'true');
    return response;
  } catch (failoverError) {
    // Retornar error de servicio no disponible
    return new Response(JSON.stringify({
      error: 'Service temporarily unavailable',
      original_error: originalError.message,
      service: serviceInfo.service,
      retry_after: 60
    }), {
      status: 503,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': '60',
        'CF-Error': 'service_unavailable'
      }
    });
  }
}

function getServiceTimeout(service) {
  const timeouts = {
    'auth': 5000,      // 5 segundos para autenticación
    'users': 8000,     // 8 segundos para usuarios
    'products': 10000, // 10 segundos para productos
    'orders': 15000,   // 15 segundos para órdenes
    'analytics': 20000 // 20 segundos para analytics
  };
  return timeouts[service] || 10000;
}

async function processApiResponse(response, serviceInfo, originalUrl) {
  const processedResponse = new Response(response.body, response.status);
  
  // Copiar headers originales
  for (const [key, value] of response.headers.entries()) {
    processedResponse.headers.set(key, value);
  }
  
  // Agregar headers de optimización edge
  processedResponse.headers.set('CF-API-Gateway', 'edge');
  processedResponse.headers.set('CF-API-Service', serviceInfo.service);
  processedResponse.headers.set('CF-API-Response-Time', Date.now().toString());
  
  // Aplicar caching basado en servicio
  if (serviceInfo.config.caching.enabled) {
    processedResponse.headers.set('Cache-Control', 
      `public, max-age=${serviceInfo.config.caching.ttl}`);
    processedResponse.headers.set('CF-Cache-Status', 'edge');
  }
  
  // Optimizar headers de respuesta
  if (serviceInfo.service === 'auth') {
    processedResponse.headers.set('X-Auth-Cache', 'optimized');
    processedResponse.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains');
  } else if (serviceInfo.service === 'products') {
    processedResponse.headers.set('X-Product-Cache', 'enabled');
    processedResponse.headers.set('ETag', generateETag(response.body));
  }
  
  // Comprimir respuesta si es grande
  const contentLength = parseInt(response.headers.get('content-length') || '0');
  if (contentLength > 10240) { // 10KB
    const acceptEncoding = response.headers.get('accept-encoding') || '';
    if (acceptEncoding.includes('br')) {
      processedResponse.headers.set('Content-Encoding', 'br');
    } else if (acceptEncoding.includes('gzip')) {
      processedResponse.headers.set('Content-Encoding', 'gzip');
    }
  }
  
  // Agregar CORS headers si es necesario
  if (originalUrl.hostname !== 'api.example.com') {
    processedResponse.headers.set('Access-Control-Allow-Origin', '*');
    processedResponse.headers.set('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    processedResponse.headers.set('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-API-Key');
  }
  
  return processedResponse;
}

function generateETag(body) {
  // Generar ETag simple basado en hash del contenido
  return `"${hashCode(body.toString())}"`;
}

function hashCode(str) {
  let hash = 0;
  if (str.length === 0) return hash;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash).toString(36);
}

function generateRequestId() {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Rate limiting y security
const rateLimits = {
  'auth': { requests: 100, window: 3600 }, // 100 requests per hour
  'users': { requests: 1000, window: 3600 }, // 1000 requests per hour
  'products': { requests: 5000, window: 3600 }, // 5000 requests per hour
  'orders': { requests: 500, window: 3600 }, // 500 requests per hour
  'analytics': { requests: 100, window: 3600 } // 100 requests per hour
};

export const config = {
  routes: [
    { pattern: "api.example.com/*", zone_id: "CLOUDFLARE_ZONE_ID" }
  ],
  minify: {
    javascript: true,
    css: true,
    html: true
  },
  compatibility_date: "2023-12-01",
  wasm_modules: {},
  data_blobs: {},
  kv_namespaces: [
    { binding: "RATE_LIMITS", id: "rate_limit_namespace_id" }
  ],
  durable_objects: {
    bindings: [
      {
        name: "RATE_LIMITER",
        class_name: "RateLimiter"
      }
    ]
  }
};
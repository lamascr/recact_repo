// Cloudflare Worker para redimensionado y optimización de imágenes en el edge
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    
    // Solo procesar requests de imágenes
    if (!url.pathname.match(/\.(jpg|jpeg|png|gif|webp|avif)$/i)) {
      return fetch(request);
    }

    try {
      // Extraer parámetros de redimensionado
      const width = url.searchParams.get('w') ? parseInt(url.searchParams.get('w')) : null;
      const height = url.searchParams.get('h') ? parseInt(url.searchParams.get('h')) : null;
      const quality = url.searchParams.get('q') ? parseInt(url.searchParams.get('q')) : 85;
      const format = url.searchParams.get('f') || 'webp';
      const fit = url.searchParams.get('fit') || 'cover';
      
      // Detectar dispositivo y conexión
      const userAgent = request.headers.get('user-agent') || '';
      const deviceType = detectDeviceType(userAgent);
      const networkType = detectNetworkType(request.headers);
      
      // Ajustar parámetros basado en el dispositivo
      const optimizedParams = optimizeForDevice({
        width, height, quality, format, fit
      }, deviceType, networkType);
      
      // Generar clave de cache única
      const cacheKey = generateCacheKey(url, optimizedParams);
      
      // Verificar cache
      const cache = caches.default;
      let response = await cache.match(cacheKey);
      
      if (!response) {
        // Obtener imagen original
        const originalResponse = await fetch(request);
        if (!originalResponse.ok) {
          return new Response('Imagen no encontrada', { status: 404 });
        }
        
        const originalImage = await originalResponse.arrayBuffer();
        
        // Procesar imagen en el edge
        const processedImage = await processImage(
          originalImage, 
          optimizedParams, 
          originalResponse.headers.get('content-type')
        );
        
        // Crear respuesta
        response = new Response(processedImage, {
          headers: {
            'Content-Type': `image/${optimizedParams.format}`,
            'Content-Length': processedImage.byteLength.toString(),
            'Cache-Control': `public, max-age=31536000`,
            'ETag': `"${cacheKey}"`,
            'Vary': 'Accept, User-Agent',
            'CF-Image-Original-Size': originalImage.byteLength.toString(),
            'CF-Image-Processed-Size': processedImage.byteLength.toString(),
            'CF-Image-Optimization': 'edge',
            'X-Processed-By': 'Cloudflare-Worker'
          }
        });
        
        // Almacenar en cache
        ctx.waitUntil(cache.put(cacheKey, response.clone()));
      }
      
      // Agregar headers de optimización
      response.headers.set('CF-Image-Optimized', 'true');
      response.headers.set('CF-Device-Type', deviceType);
      response.headers.set('CF-Network-Type', networkType);
      
      return response;
      
    } catch (error) {
      console.error('Error procesando imagen:', error);
      return new Response('Error procesando imagen', { status: 500 });
    }
  }
};

// Funciones auxiliares
function detectDeviceType(userAgent) {
  if (/mobile|android|iphone|ipad/i.test(userAgent)) {
    return /ipad/i.test(userAgent) ? 'tablet' : 'mobile';
  }
  if (/tablet/i.test(userAgent)) {
    return 'tablet';
  }
  return 'desktop';
}

function detectNetworkType(headers) {
  const connection = headers.get('connection') || '';
  const saveData = headers.get('save-data');
  
  if (saveData === 'on' || connection.includes('2g')) {
    return 'slow';
  }
  if (connection.includes('3g') || connection.includes('4g')) {
    return 'fast';
  }
  return 'unknown';
}

function optimizeForDevice(params, deviceType, networkType) {
  const optimized = { ...params };
  
  // Ajustar calidad basado en dispositivo y red
  if (deviceType === 'mobile' || networkType === 'slow') {
    optimized.quality = Math.min(params.quality || 85, 75);
    if (!optimized.width) optimized.width = 640;
    if (!optimized.height) optimized.height = 480;
  } else if (deviceType === 'tablet') {
    optimized.quality = Math.min(params.quality || 85, 80);
    if (!optimized.width) optimized.width = 768;
    if (!optimized.height) optimized.height = 576;
  } else {
    optimized.quality = Math.max(params.quality || 85, 90);
    if (!optimized.width) optimized.width = 1200;
    if (!optimized.height) optimized.height = 900;
  }
  
  // Ajustar formato basado en soporte del navegador
  const acceptHeader = /* obtener de request */ '';
  if (acceptHeader.includes('image/avif')) {
    optimized.format = 'avif';
  } else if (acceptHeader.includes('image/webp')) {
    optimized.format = 'webp';
  } else {
    optimized.format = 'jpeg';
  }
  
  return optimized;
}

function generateCacheKey(url, params) {
  const keyData = {
    pathname: url.pathname,
    width: params.width,
    height: params.height,
    quality: params.quality,
    format: params.format,
    fit: params.fit
  };
  
  // Generar hash simple
  const str = JSON.stringify(keyData);
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash; // Convert to 32bit integer
  }
  return `img_${Math.abs(hash)}`;
}

async function processImage(imageBuffer, params, originalType) {
  // En un worker real, usarías una biblioteca de procesamiento de imágenes
  // Como Sharp.js (vía módulos npm) o similar
  // Aquí simulamos el procesamiento
  
  try {
    // Simular redimensionado y optimización
    const processedBuffer = await resizeAndOptimizeImage(imageBuffer, params);
    return processedBuffer;
  } catch (error) {
    console.error('Error en procesamiento de imagen:', error);
    // En caso de error, devolver imagen original
    return imageBuffer;
  }
}

async function resizeAndOptimizeImage(buffer, params) {
  // Implementación simulada - en producción usarías bibliotecas como Sharp
  console.log(`Procesando imagen: ${params.width}x${params.height}, calidad ${params.quality}, formato ${params.format}`);
  
  // Simular procesamiento
  await new Promise(resolve => setTimeout(resolve, 10));
  
  return buffer; // Retornar buffer procesado
}

// Exportar configuración para Wrangler
export const config = {
  routes: [
    { pattern: "images.example.com/*", zone_id: "CLOUDFLARE_ZONE_ID" }
  ],
  minify: {
    javascript: true,
    css: true,
    html: true
  },
  compatibility_date: "2023-12-01"
};
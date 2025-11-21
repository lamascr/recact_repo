// Cloudflare Worker para redirección geográfica y distribución regional
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const country = request.headers.get('CF-IPCountry');
    const city = request.headers.get('CF-IPCity');
    const region = request.headers.get('CF-IPRegion');
    const latitude = request.headers.get('CF-IPLat');
    const longitude = request.headers.get('CF-IPLon');
    
    // Configuración de regiones y sus servidores
    const regionalConfig = {
      americas: {
        countries: ['US', 'CA', 'MX', 'BR', 'AR', 'CL', 'CO', 'PE', 'EC', 'VE', 'UY', 'PY', 'BO'],
        primary: 'americas.example.com',
        fallback: ['us-east-1', 'us-west-1', 'sa-east-1'],
        cdn: 'cdn.americas.example.com',
        api: 'api.americas.example.com'
      },
      europe: {
        countries: ['GB', 'FR', 'DE', 'ES', 'IT', 'NL', 'BE', 'CH', 'AT', 'SE', 'NO', 'DK', 'FI', 'PL', 'PT', 'IE'],
        primary: 'europe.example.com',
        fallback: ['eu-west-1', 'eu-central-1', 'eu-north-1'],
        cdn: 'cdn.europe.example.com',
        api: 'api.europe.example.com'
      },
      asia: {
        countries: ['CN', 'JP', 'KR', 'SG', 'IN', 'AU', 'TH', 'MY', 'PH', 'ID', 'VN', 'BD', 'PK', 'LK', 'MM', 'KH'],
        primary: 'asia.example.com',
        fallback: ['ap-southeast-1', 'ap-northeast-1', 'ap-south-1'],
        cdn: 'cdn.asia.example.com',
        api: 'api.asia.example.com'
      },
      africa: {
        countries: ['ZA', 'EG', 'NG', 'KE', 'MA', 'GH', 'TZ', 'UG', 'ZM', 'ZW', 'MZ', 'AO', 'SN', 'CI', 'CM', 'ET'],
        primary: 'africa.example.com',
        fallback: ['af-south-1', 'eu-west-1'],
        cdn: 'cdn.africa.example.com',
        api: 'api.africa.example.com'
      },
      oceania: {
        countries: ['AU', 'NZ', 'FJ', 'PG', 'NC', 'WS', 'TO', 'VU', 'SB', 'FM', 'MH'],
        primary: 'oceania.example.com',
        fallback: ['ap-southeast-2', 'ap-southeast-1'],
        cdn: 'cdn.oceania.example.com',
        api: 'api.oceania.example.com'
      }
    };
    
    // Determinar región basada en país
    let targetRegion = determineRegion(country, regionalConfig);
    if (!targetRegion) {
      targetRegion = 'americas'; // Default fallback
    }
    
    // Configuración específica para la región
    const regionConfig = regionalConfig[targetRegion];
    
    // Verificar si ya estamos en la región correcta
    const currentHost = url.hostname;
    const isPrimaryDomain = currentHost === 'example.com' || currentHost.endsWith('.example.com');
    
    // Lógica de redirección
    if (shouldRedirect(url, targetRegion, regionConfig, currentHost)) {
      return performGeographicalRedirect(url, targetRegion, regionConfig, request);
    }
    
    // Para requests de API, usar load balancing inteligente
    if (url.pathname.startsWith('/api/')) {
      return handleApiRouting(request, url, targetRegion, regionConfig);
    }
    
    // Para assets estáticos, usar CDN regional
    if (isStaticAsset(url.pathname)) {
      return handleStaticAssetRouting(request, url, targetRegion, regionConfig);
    }
    
    // Para HTML, aplicar reglas de localización
    if (url.pathname.endsWith('.html') || url.pathname === '/') {
      return handleHtmlRouting(request, url, targetRegion, regionConfig, country);
    }
    
    // Request normal, agregar headers de geolocalización
    const response = await fetch(request);
    const modifiedResponse = new Response(response.body, response.status);
    
    // Agregar headers de geolocalización
    modifiedResponse.headers.set('CF-Region', targetRegion);
    modifiedResponse.headers.set('CF-Country', country);
    modifiedResponse.headers.set('CF-City', city || '');
    modifiedResponse.headers.set('CF-Latitude', latitude || '');
    modifiedResponse.headers.set('CF-Longitude', longitude || '');
    modifiedResponse.headers.set('CF-Regional-CDN', 'enabled');
    
    // Headers para optimización de cache
    modifiedResponse.headers.set('Vary', 'CF-IPCountry, Accept-Language');
    modifiedResponse.headers.set('Cache-Control', getCacheControlForRegion(targetRegion));
    
    return modifiedResponse;
  }
};

function determineRegion(country, regionalConfig) {
  for (const [regionName, config] of Object.entries(regionalConfig)) {
    if (config.countries.includes(country)) {
      return regionName;
    }
  }
  return null;
}

function shouldRedirect(url, targetRegion, regionConfig, currentHost) {
  // No redirigir si ya estamos en la región correcta
  if (currentHost === regionConfig.primary) {
    return false;
  }
  
  // Redirigir desde dominio principal a región específica
  if (currentHost === 'example.com') {
    return true;
  }
  
  // Redirigir entre regiones si es necesario
  const regionHosts = Object.values(regionalConfig).map(config => config.primary);
  if (regionHosts.includes(currentHost)) {
    return currentHost !== regionConfig.primary;
  }
  
  return false;
}

function performGeographicalRedirect(url, targetRegion, regionConfig, request) {
  const newUrl = new URL(url);
  
  // Determinar el tipo de recurso para la redirección
  if (url.pathname.startsWith('/api/')) {
    newUrl.hostname = regionConfig.api;
  } else if (isStaticAsset(url.pathname)) {
    newUrl.hostname = regionConfig.cdn;
  } else {
    newUrl.hostname = regionConfig.primary;
  }
  
  // Preservar parámetros de consulta
  newUrl.searchParams.set('region', targetRegion);
  newUrl.searchParams.set('from', url.hostname);
  
  // Configurar redirección temporal (302) para permitir caching regional
  const response = new Response(null, {
    status: 302,
    headers: {
      'Location': newUrl.toString(),
      'CF-Region': targetRegion,
      'CF-Regional-Redirect': 'true',
      'Cache-Control': 'public, max-age=3600'
    }
  });
  
  return response;
}

async function handleApiRouting(request, url, targetRegion, regionConfig) {
  // Usar load balancing basado en latencia
  const latencyData = await getLatencyData(targetRegion);
  const optimalEndpoint = selectOptimalEndpoint(regionConfig.fallback, latencyData);
  
  const apiUrl = new URL(`https://${optimalEndpoint}${url.pathname}${url.search}`);
  
  // Agregar headers de seguimiento
  const modifiedRequest = new Request(apiUrl.toString(), {
    method: request.method,
    headers: new Headers({
      ...Object.fromEntries(request.headers.entries()),
      'CF-Regional-API': targetRegion,
      'CF-Optimal-Endpoint': optimalEndpoint,
      'X-Forwarded-For': request.headers.get('CF-Connecting-IP') || '',
      'X-Forwarded-Proto': request.headers.get('CF-Connecting-Proto') || 'https'
    }),
    body: request.method !== 'GET' ? request.body : undefined
  });
  
  const response = await fetch(modifiedRequest);
  
  // Agregar headers de respuesta regional
  const regionalResponse = new Response(response.body, response.status);
  regionalResponse.headers.set('CF-Regional-API', targetRegion);
  regionalResponse.headers.set('CF-Optimal-Endpoint', optimalEndpoint);
  regionalResponse.headers.set('X-Cache-Status', 'regional');
  
  return regionalResponse;
}

async function handleStaticAssetRouting(request, url, targetRegion, regionConfig) {
  // Para assets estáticos, servir desde CDN regional más cercano
  const cdnUrl = new URL(`https://${regionConfig.cdn}${url.pathname}${url.search}`);
  
  const staticRequest = new Request(cdnUrl.toString(), {
    method: request.method,
    headers: new Headers({
      ...Object.fromEntries(request.headers.entries()),
      'CF-Regional-CDN': targetRegion
    })
  });
  
  const response = await fetch(staticRequest);
  
  const regionalResponse = new Response(response.body, response.status);
  regionalResponse.headers.set('CF-Regional-CDN', targetRegion);
  regionalResponse.headers.set('Cache-Control', 'public, max-age=31536000');
  
  return regionalResponse;
}

async function handleHtmlRouting(request, url, targetRegion, regionConfig, country) {
  const response = await fetch(request);
  
  // Modificar contenido HTML para incluir localización
  let html = await response.text();
  
  // Agregar meta tags de localización
  const localizationMeta = generateLocalizationMeta(targetRegion, country);
  html = html.replace('</head>', `${localizationMeta}</head>`);
  
  // Actualizar enlaces relativos para mantener consistencia regional
  html = updateRelativeLinks(html, targetRegion);
  
  const localizedResponse = new Response(html, {
    status: response.status,
    headers: {
      ...Object.fromEntries(response.headers.entries()),
      'CF-Region': targetRegion,
      'Content-Language': getLanguageForRegion(targetRegion),
      'Vary': 'CF-IPCountry, Accept-Language'
    }
  });
  
  return localizedResponse;
}

function isStaticAsset(pathname) {
  const staticExtensions = ['.js', '.css', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.woff', '.woff2', '.ttf', '.eot'];
  return staticExtensions.some(ext => pathname.endsWith(ext));
}

async function getLatencyData(region) {
  // Simular datos de latencia - en producción esto vendría de métricas reales
  return {
    'us-east-1': 45,
    'us-west-1': 120,
    'sa-east-1': 200,
    'eu-west-1': 80,
    'eu-central-1': 60,
    'eu-north-1': 90,
    'ap-southeast-1': 180,
    'ap-northeast-1': 160,
    'ap-south-1': 140
  };
}

function selectOptimalEndpoint(endpoints, latencyData) {
  let optimal = endpoints[0];
  let minLatency = Infinity;
  
  for (const endpoint of endpoints) {
    const latency = latencyData[endpoint] || 1000;
    if (latency < minLatency) {
      minLatency = latency;
      optimal = endpoint;
    }
  }
  
  return optimal;
}

function generateLocalizationMeta(targetRegion, country) {
  const regionData = {
    americas: { language: 'en', currency: 'USD', timezone: 'America/New_York' },
    europe: { language: 'en', currency: 'EUR', timezone: 'Europe/London' },
    asia: { language: 'en', currency: 'USD', timezone: 'Asia/Singapore' },
    africa: { language: 'en', currency: 'USD', timezone: 'Africa/Johannesburg' },
    oceania: { language: 'en', currency: 'AUD', timezone: 'Australia/Sydney' }
  };
  
  const data = regionData[targetRegion] || regionData.americas;
  
  return `
    <meta name="geo.region" content="${country}">
    <meta name="geo.placename" content="${targetRegion}">
    <meta name="geo.position" content="${data.latitude};${data.longitude}">
    <meta name="ICBM" content="${data.latitude}, ${data.longitude}">
    <meta name="region" content="${targetRegion}">
    <meta name="language" content="${data.language}">
    <meta name="currency" content="${data.currency}">
    <meta name="timezone" content="${data.timezone}">`;
}

function updateRelativeLinks(html, targetRegion) {
  // Actualizar enlaces relativos para incluir información regional
  return html.replace(
    /href="\/([^"]*)"/g,
    `href="/$1" data-region="${targetRegion}"`
  );
}

function getLanguageForRegion(targetRegion) {
  const languages = {
    americas: 'en-US',
    europe: 'en-GB',
    asia: 'en-SG',
    africa: 'en-ZA',
    oceania: 'en-AU'
  };
  return languages[targetRegion] || 'en-US';
}

function getCacheControlForRegion(targetRegion) {
  // Diferentes políticas de cache por región
  const cachePolicies = {
    americas: 'public, max-age=3600, s-maxage=86400',
    europe: 'public, max-age=7200, s-maxage=86400',
    asia: 'public, max-age=2400, s-maxage=86400',
    africa: 'public, max-age=14400, s-maxage=86400',
    oceania: 'public, max-age=3600, s-maxage=86400'
  };
  return cachePolicies[targetRegion] || cachePolicies.americas;
}

// Constante regionalConfig para uso interno
const regionalConfig = {
  americas: {
    countries: ['US', 'CA', 'MX', 'BR', 'AR', 'CL', 'CO', 'PE', 'EC', 'VE', 'UY', 'PY', 'BO'],
    primary: 'americas.example.com',
    fallback: ['us-east-1', 'us-west-1', 'sa-east-1'],
    cdn: 'cdn.americas.example.com',
    api: 'api.americas.example.com'
  },
  europe: {
    countries: ['GB', 'FR', 'DE', 'ES', 'IT', 'NL', 'BE', 'CH', 'AT', 'SE', 'NO', 'DK', 'FI', 'PL', 'PT', 'IE'],
    primary: 'europe.example.com',
    fallback: ['eu-west-1', 'eu-central-1', 'eu-north-1'],
    cdn: 'cdn.europe.example.com',
    api: 'api.europe.example.com'
  },
  asia: {
    countries: ['CN', 'JP', 'KR', 'SG', 'IN', 'AU', 'TH', 'MY', 'PH', 'ID', 'VN', 'BD', 'PK', 'LK', 'MM', 'KH'],
    primary: 'asia.example.com',
    fallback: ['ap-southeast-1', 'ap-northeast-1', 'ap-south-1'],
    cdn: 'cdn.asia.example.com',
    api: 'api.asia.example.com'
  },
  africa: {
    countries: ['ZA', 'EG', 'NG', 'KE', 'MA', 'GH', 'TZ', 'UG', 'ZM', 'ZW', 'MZ', 'AO', 'SN', 'CI', 'CM', 'ET'],
    primary: 'africa.example.com',
    fallback: ['af-south-1', 'eu-west-1'],
    cdn: 'cdn.africa.example.com',
    api: 'api.africa.example.com'
  },
  oceania: {
    countries: ['AU', 'NZ', 'FJ', 'PG', 'NC', 'WS', 'TO', 'VU', 'SB', 'FM', 'MH'],
    primary: 'oceania.example.com',
    fallback: ['ap-southeast-2', 'ap-southeast-1'],
    cdn: 'cdn.oceania.example.com',
    api: 'api.oceania.example.com'
  }
};

export const config = {
  routes: [
    { pattern: "example.com/*", zone_id: "CLOUDFLARE_ZONE_ID" },
    { pattern: "*.example.com/*", zone_id: "CLOUDFLARE_ZONE_ID" }
  ],
  minify: {
    javascript: true,
    css: true,
    html: true
  },
  compatibility_date: "2023-12-01"
};
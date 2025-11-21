// Cloudflare Worker para aplicación de headers de seguridad globales
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const method = request.method;
    const userAgent = request.headers.get('user-agent') || '';
    const referer = request.headers.get('referer') || '';
    const origin = request.headers.get('origin') || '';
    
    // Configuración de seguridad por tipo de contenido
    const securityConfig = {
      global: {
        contentSecurityPolicy: {
          enabled: true,
          level: 'strict',
          allowInlineStyles: false,
          allowInlineScripts: false,
          allowEval: false
        },
        headers: {
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
          'X-XSS-Protection': '1; mode=block',
          'Referrer-Policy': 'strict-origin-when-cross-origin'
        }
      },
      api: {
        additionalHeaders: {
          'Access-Control-Allow-Origin': '*',
          'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
          'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-API-Key, X-Request-ID',
          'Access-Control-Max-Age': '86400'
        },
        cors: {
          allowedOrigins: ['https://example.com', 'https://app.example.com'],
          allowCredentials: false,
          allowedMethods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS']
        }
      },
      static: {
        cachingHeaders: {
          'Cache-Control': 'public, max-age=31536000, immutable',
          'X-Content-Type-Options': 'nosniff'
        },
        contentSecurity: {
          allowExternalDomains: ['cdn.example.com', 'fonts.googleapis.com', 'fonts.gstatic.com']
        }
      },
      html: {
        contentSecurity: {
          allowInlineStyles: false,
          allowInlineScripts: false,
          allowEval: false,
          allowedDomains: [
            'example.com',
            'cdn.example.com',
            'fonts.googleapis.com',
            'fonts.gstatic.com',
            'www.google-analytics.com',
            'cdn.segment.com'
          ]
        },
        hsts: {
          enabled: true,
          maxAge: 31536000,
          includeSubDomains: true,
          preload: true
        }
      }
    };
    
    try {
      // Determinar tipo de contenido
      const contentType = determineContentType(url, method);
      
      // Aplicar headers de seguridad base
      let response = await fetch(request);
      let securityHeaders = applyBaseSecurityHeaders(response, contentType);
      
      // Aplicar CSP según tipo de contenido
      securityHeaders = await applyContentSecurityPolicy(
        securityHeaders, 
        contentType, 
        securityConfig, 
        userAgent, 
        origin
      );
      
      // Aplicar headers específicos por tipo
      if (url.pathname.startsWith('/api/')) {
        securityHeaders = applyApiSecurityHeaders(securityHeaders, securityConfig);
      } else if (isStaticAsset(url.pathname)) {
        securityHeaders = applyStaticAssetHeaders(securityHeaders, securityConfig);
      } else if (url.pathname.endsWith('.html') || url.pathname === '/') {
        securityHeaders = applyHtmlSecurityHeaders(securityHeaders, securityConfig);
      }
      
      // Aplicar headers anti-bot
      securityHeaders = await applyAntiBotHeaders(
        securityHeaders, 
        userAgent, 
        request.headers
      );
      
      // Aplicar headers de privacidad
      securityHeaders = applyPrivacyHeaders(securityHeaders, contentType);
      
      // Aplicar headers de performance
      securityHeaders = applyPerformanceHeaders(securityHeaders, contentType);
      
      // Crear respuesta con headers de seguridad
      const secureResponse = new Response(response.body, response.status);
      
      // Agregar todos los headers de seguridad
      for (const [header, value] of Object.entries(securityHeaders)) {
        secureResponse.headers.set(header, value);
      }
      
      // Agregar metadata de seguridad
      secureResponse.headers.set('X-Security-Policy', 'global');
      secureResponse.headers.set('X-Security-Applied', 'true');
      secureResponse.headers.set('X-Content-Type-Options', 'nosniff');
      secureResponse.headers.set('X-Frame-Options', 'DENY');
      secureResponse.headers.set('X-XSS-Protection', '1; mode=block');
      
      // Headers adicionales de auditoría
      secureResponse.headers.set('X-Request-ID', generateRequestId());
      secureResponse.headers.set('X-Security-Timestamp', new Date().toISOString());
      
      return secureResponse;
      
    } catch (error) {
      console.error('Security headers error:', error);
      
      // En caso de error, aplicar headers mínimos de seguridad
      return new Response(error.message || 'Security error', {
        status: 500,
        headers: {
          'Content-Type': 'text/plain',
          'X-Content-Type-Options': 'nosniff',
          'X-Frame-Options': 'DENY',
          'X-XSS-Protection': '1; mode=block',
          'X-Security-Error': 'true'
        }
      });
    }
  }
};

function determineContentType(url, method) {
  if (url.pathname.startsWith('/api/')) return 'api';
  if (isStaticAsset(url.pathname)) return 'static';
  if (url.pathname.endsWith('.html') || url.pathname === '/') return 'html';
  return 'other';
}

function applyBaseSecurityHeaders(response, contentType) {
  const headers = {
    'X-Content-Type-Options': 'nosniff',
    'X-Frame-Options': 'DENY',
    'X-XSS-Protection': '1; mode=block',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Permitted-Cross-Domain-Policies': 'none',
    'X-Download-Options': 'noopen'
  };
  
  // Content-Type específico
  if (contentType === 'html') {
    headers['X-Content-Type-Options'] = 'nosniff';
  } else if (contentType === 'static') {
    headers['X-Content-Type-Options'] = 'nosniff';
  }
  
  return headers;
}

async function applyContentSecurityPolicy(headers, contentType, config, userAgent, origin) {
  let csp = '';
  
  if (contentType === 'html') {
    const htmlConfig = config.html.contentSecurity;
    
    // Políticas base
    const policies = [
      `default-src 'self'`,
      `script-src 'self' 'unsafe-inline' 'unsafe-eval' ${htmlConfig.allowedDomains.join(' ')}`,
      `style-src 'self' 'unsafe-inline' fonts.googleapis.com`,
      `font-src 'self' fonts.gstatic.com`,
      `img-src 'self' data: https:`,
      `connect-src 'self' ${htmlConfig.allowedDomains.join(' ')}`,
      `frame-src 'none'`,
      `object-src 'none'`,
      `media-src 'self'`,
      `worker-src 'self'`
    ];
    
    // Ajustes específicos según navegador
    if (isChrome(userAgent)) {
      policies.push(`report-uri /csp-report`);
    }
    
    csp = policies.join('; ');
    
  } else if (contentType === 'api') {
    csp = "default-src 'none'; frame-ancestors 'none'";
    
  } else if (contentType === 'static') {
    csp = "default-src 'self'; object-src 'none'";
  }
  
  if (csp) {
    headers['Content-Security-Policy'] = csp;
    headers['X-Content-Security-Policy'] = csp;
  }
  
  return headers;
}

function applyApiSecurityHeaders(headers, config) {
  const apiConfig = config.api;
  
  // Headers CORS
  headers['Access-Control-Allow-Origin'] = '*';
  headers['Access-Control-Allow-Methods'] = 'GET, POST, PUT, DELETE, OPTIONS, PATCH';
  headers['Access-Control-Allow-Headers'] = 'Content-Type, Authorization, X-API-Key, X-Request-ID, X-Correlation-ID';
  headers['Access-Control-Max-Age'] = '86400';
  
  // Headers específicos de API
  headers['X-RateLimit-Limit'] = '1000';
  headers['X-RateLimit-Remaining'] = '999';
  headers['X-RateLimit-Reset'] = Math.floor(Date.now() / 1000) + 3600;
  headers['X-Content-Type-Options'] = 'nosniff';
  headers['X-Frame-Options'] = 'DENY';
  
  // Headers de autenticación
  headers['WWW-Authenticate'] = 'Bearer realm="API", error="invalid_token"';
  
  return headers;
}

function applyStaticAssetHeaders(headers, config) {
  const staticConfig = config.static;
  
  // Headers de caching
  headers['Cache-Control'] = 'public, max-age=31536000, immutable';
  headers['X-Content-Type-Options'] = 'nosniff';
  headers['X-Frame-Options'] = 'SAMEORIGIN';
  
  // Headers específicos para assets
  headers['X-Asset-Type'] = 'static';
  headers['Content-Type'] = 'application/octet-stream';
  
  return headers;
}

function applyHtmlSecurityHeaders(headers, config) {
  const htmlConfig = config.html;
  
  // HSTS
  if (htmlConfig.hsts.enabled) {
    let hstsValue = `max-age=${htmlConfig.hsts.maxAge}`;
    if (htmlConfig.hsts.includeSubDomains) {
      hstsValue += '; includeSubDomains';
    }
    if (htmlConfig.hsts.preload) {
      hstsValue += '; preload';
    }
    headers['Strict-Transport-Security'] = hstsValue;
  }
  
  // Headers específicos para HTML
  headers['Cache-Control'] = 'no-cache, no-store, must-revalidate';
  headers['Pragma'] = 'no-cache';
  headers['Expires'] = '0';
  
  return headers;
}

async function applyAntiBotHeaders(headers, userAgent, requestHeaders) {
  // Detectar patrones de bot
  const isBot = detectBot(userAgent);
  const isSuspicious = detectSuspiciousActivity(requestHeaders);
  
  if (isBot) {
    headers['X-Bot-Detected'] = 'true';
    headers['X-Content-Type-Options'] = 'nosniff';
  }
  
  if (isSuspicious) {
    headers['X-Suspicious-Activity'] = 'true';
    headers['X-Content-Type-Options'] = 'nosniff';
  }
  
  // Headers anti-clickjacking
  headers['X-Frame-Options'] = 'DENY';
  headers['X-Content-Type-Options'] = 'nosniff';
  
  return headers;
}

function applyPrivacyHeaders(headers, contentType) {
  // Headers de privacidad y GDPR
  headers['Referrer-Policy'] = 'strict-origin-when-cross-origin';
  headers['Permissions-Policy'] = 'geolocation=(), microphone=(), camera=(), payment=()';
  
  if (contentType === 'html') {
    headers['X-Permitted-Cross-Domain-Policies'] = 'none';
    headers['Cross-Origin-Embedder-Policy'] = 'require-corp';
    headers['Cross-Origin-Opener-Policy'] = 'same-origin';
    headers['Cross-Origin-Resource-Policy'] = 'same-site';
  }
  
  return headers;
}

function applyPerformanceHeaders(headers, contentType) {
  // Headers de performance
  headers['X-Performance-Optimized'] = 'true';
  
  if (contentType === 'static') {
    headers['X-Compression'] = 'gzip';
    headers['Content-Encoding'] = 'gzip';
  }
  
  return headers;
}

function detectBot(userAgent) {
  const botPatterns = [
    /bot/i, /crawler/i, /spider/i, /scraper/i, /crawl/i,
    /googlebot/i, /bingbot/i, /slurp/i, /duckduckbot/i,
    /baiduspider/i, /yandexbot/i, /facebot/i, /twitterbot/i
  ];
  
  return botPatterns.some(pattern => pattern.test(userAgent));
}

function detectSuspiciousActivity(headers) {
  // Detectar patrones sospechosos
  const suspiciousPatterns = [
    /sql/i.test(headers.get('user-agent') || ''),
    /<script/i.test(headers.get('user-agent') || ''),
    /union.*select/i.test(headers.get('user-agent') || '')
  ];
  
  return suspiciousPatterns.some(match => match);
}

function isChrome(userAgent) {
  return /Chrome/i.test(userAgent) && !/Edge/i.test(userAgent);
}

function isStaticAsset(pathname) {
  const staticExtensions = ['.js', '.css', '.png', '.jpg', '.jpeg', '.gif', '.svg', '.ico', '.woff', '.woff2', '.ttf', '.eot'];
  return staticExtensions.some(ext => pathname.endsWith(ext));
}

function generateRequestId() {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

// Rate limiting global
const globalRateLimit = {
  windowMs: 60000, // 1 minute
  maxRequests: 100, // 100 requests per minute
  skipSuccessfulRequests: false,
  skipFailedRequests: false
};

// IP reputation checking
async function checkIpReputation(ip) {
  // Simular verificación de reputación de IP
  const suspiciousIps = ['192.0.2.1', '198.51.100.1']; // Ejemplo
  
  if (suspiciousIps.includes(ip)) {
    return {
      score: 10,
      category: 'malicious',
      action: 'block'
    };
  }
  
  return {
    score: 85,
    category: 'normal',
    action: 'allow'
  };
}

export const config = {
  routes: [
    { pattern: "example.com/*", zone_id: "CLOUDFLARE_ZONE_ID" },
    { pattern: "cdn.example.com/*", zone_id: "CLOUDFLARE_ZONE_ID" },
    { pattern: "api.example.com/*", zone_id: "CLOUDFLARE_ZONE_ID" }
  ],
  minify: {
    javascript: true,
    css: true,
    html: true
  },
  compatibility_date: "2023-12-01",
  kv_namespaces: [
    { binding: "IP_REPUTATION", id: "ip_reputation_namespace_id" },
    { binding: "RATE_LIMITS", id: "rate_limits_namespace_id" }
  ]
};
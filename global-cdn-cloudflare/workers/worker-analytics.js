// Cloudflare Worker para analytics y métricas de performance global
export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const method = request.method;
    const startTime = Date.now();
    
    // Configuración de analytics
    const analyticsConfig = {
      metrics: {
        performance: {
          ttfb: true, // Time to First Byte
          lcp: true,  // Largest Contentful Paint
          fid: true,  // First Input Delay
          cls: true,  // Cumulative Layout Shift
          fcp: true,  // First Contentful Paint
          loadTime: true,
          domReady: true
        },
        traffic: {
          requests: true,
          bandwidth: true,
          cacheHitRatio: true,
          edgeHits: true,
          originHits: true
        },
        security: {
          threats: true,
          botRequests: true,
          rateLimitHits: true,
          challengeFailures: true
        },
        geographic: {
          requestsByCountry: true,
          requestsByRegion: true,
          latencyByRegion: true,
          bandwidthByRegion: true
        }
      },
      sampling: {
        enabled: true,
        rate: 0.1, // 10% of requests
        userAgentPattern: null // Collect from all user agents
      },
      realTime: {
        enabled: true,
        pushInterval: 1000, // 1 second
        bufferSize: 1000
      }
    };
    
    // Solo recopilar métricas en endpoints específicos
    if (url.pathname.startsWith('/api/analytics/') || url.pathname === '/collect') {
      return handleAnalyticsRequest(request);
    }
    
    // Para otros requests, recopilar métricas de performance
    try {
      const response = await fetch(request);
      const metrics = await collectPerformanceMetrics(
        request, 
        response, 
        startTime, 
        analyticsConfig
      );
      
      // Almacenar métricas
      await storeMetrics(metrics, env);
      
      // Procesar en tiempo real si está habilitado
      if (analyticsConfig.realTime.enabled) {
        await processRealTimeMetrics(metrics, env);
      }
      
      // Agregar headers de tracking a la respuesta
      const trackedResponse = new Response(response.body, response.status);
      trackedResponse.headers.set('X-Analytics-Collected', 'true');
      trackedResponse.headers.set('X-Request-ID', metrics.requestId);
      
      return trackedResponse;
      
    } catch (error) {
      console.error('Analytics error:', error);
      return fetch(request); // Fallback sin analytics
    }
  }
};

async function handleAnalyticsRequest(request) {
  const url = new URL(request.url);
  
  if (url.pathname === '/api/analytics/report') {
    return generateAnalyticsReport(request, env);
  } else if (url.pathname === '/api/analytics/metrics') {
    return getMetricsData(request, env);
  } else if (url.pathname === '/api/analytics/alerts') {
    return getAlertsData(request, env);
  } else if (url.pathname === '/collect') {
    return collectClientMetrics(request, env);
  } else {
    return new Response('Analytics endpoint not found', { status: 404 });
  }
}

async function collectPerformanceMetrics(request, response, startTime, config) {
  const endTime = Date.now();
  const duration = endTime - startTime;
  
  const metrics = {
    requestId: generateRequestId(),
    timestamp: new Date().toISOString(),
    duration: duration,
    performance: {},
    traffic: {},
    security: {},
    geographic: {},
    technical: {}
  };
  
  // Métricas de performance
  if (config.metrics.performance) {
    metrics.performance = {
      ttfb: await measureTTFB(request),
      loadTime: duration,
      statusCode: response.status,
      contentSize: parseInt(response.headers.get('content-length') || '0'),
      compressionRatio: await calculateCompressionRatio(response),
      cacheStatus: response.headers.get('cf-cache-status') || 'MISS',
      edgeLocation: response.headers.get('cf-ray') || 'unknown'
    };
  }
  
  // Métricas de tráfico
  if (config.metrics.traffic) {
    const contentLength = parseInt(response.headers.get('content-length') || '0');
    metrics.traffic = {
      requestCount: 1,
      bandwidth: contentLength,
      cacheHit: response.headers.get('cf-cache-status') === 'HIT',
      cacheRatio: response.headers.get('cf-cache-status') === 'HIT' ? 1 : 0,
      edgeHits: response.headers.get('cf-cache-status') === 'HIT' ? 1 : 0,
      originHits: response.headers.get('cf-cache-status') === 'MISS' ? 1 : 0
    };
  }
  
  // Métricas de seguridad
  if (config.metrics.security) {
    metrics.security = {
      threatsBlocked: response.headers.get('cf-threat-score') > 0 ? 1 : 0,
      botRequest: detectBot(request.headers.get('user-agent') || ''),
      rateLimited: response.status === 429,
      challengesPassed: response.status === 200 && response.headers.get('cf-challenge-passed') === 'true'
    };
  }
  
  // Métricas geográficas
  if (config.metrics.geographic) {
    metrics.geographic = {
      country: request.headers.get('cf-ipcountry') || 'unknown',
      region: request.headers.get('cf-ipregion') || 'unknown',
      city: request.headers.get('cf-ipcity') || 'unknown',
      latitude: request.headers.get('cf-iplat') || 'unknown',
      longitude: request.headers.get('cf-iplon') || 'unknown',
      timezone: request.headers.get('cftimezone') || 'unknown'
    };
  }
  
  // Métricas técnicas
  metrics.technical = {
    method: request.method,
    path: url.pathname,
    query: url.search,
    userAgent: request.headers.get('user-agent') || 'unknown',
    acceptEncoding: request.headers.get('accept-encoding') || '',
    referer: request.headers.get('referer') || '',
    origin: request.headers.get('origin') || '',
    deviceType: detectDeviceType(request.headers.get('user-agent') || ''),
    connectionType: request.headers.get('connection') || 'unknown',
    protocol: request.headers.get('cf-connecting-proto') || 'https'
  };
  
  return metrics;
}

async function measureTTFB(request) {
  // Simular medición de TTFB
  // En producción, esto se mediría desde el inicio del request
  return Math.floor(Math.random() * 500) + 50; // 50-550ms
}

async function calculateCompressionRatio(response) {
  const contentLength = parseInt(response.headers.get('content-length') || '0');
  const encoding = response.headers.get('content-encoding');
  
  if (encoding && contentLength > 0) {
    // Estimación de ratio de compresión
    return encoding === 'br' ? 0.3 : encoding === 'gzip' ? 0.4 : 1.0;
  }
  
  return 1.0;
}

async function storeMetrics(metrics, env) {
  try {
    // Almacenar en KV namespace
    const key = `metrics_${metrics.timestamp}_${metrics.requestId}`;
    await env.METRICS_STORE.put(key, JSON.stringify(metrics));
    
    // Almacenar en D1 database (si está configurado)
    if (env.DB) {
      await storeMetricsInDatabase(metrics, env.DB);
    }
    
    // Agregar a analytics stream
    await env.ANALYTICS_STREAM.write(JSON.stringify(metrics) + '\n');
    
  } catch (error) {
    console.error('Error storing metrics:', error);
  }
}

async function storeMetricsInDatabase(metrics, db) {
  const query = `
    INSERT INTO performance_metrics (
      request_id, timestamp, duration, ttfb, load_time, status_code,
      content_size, cache_status, country, region, city,
      method, path, user_agent, device_type, bandwidth,
      threats_blocked, bot_request, rate_limited
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `;
  
  await db.prepare(query).bind(
    metrics.requestId,
    metrics.timestamp,
    metrics.duration,
    metrics.performance.ttfb || 0,
    metrics.performance.loadTime || 0,
    metrics.performance.statusCode || 0,
    metrics.performance.contentSize || 0,
    metrics.performance.cacheStatus || 'MISS',
    metrics.geographic.country || 'unknown',
    metrics.geographic.region || 'unknown',
    metrics.geographic.city || 'unknown',
    metrics.technical.method || 'GET',
    metrics.technical.path || '/',
    metrics.technical.userAgent || 'unknown',
    metrics.technical.deviceType || 'unknown',
    metrics.traffic.bandwidth || 0,
    metrics.security.threatsBlocked || 0,
    metrics.security.botRequest || false,
    metrics.security.rateLimited || false
  ).run();
}

async function processRealTimeMetrics(metrics, env) {
  try {
    // Actualizar contadores en tiempo real
    const realTimeKey = `realtime_${Date.now()}`;
    
    const realTimeData = {
      timestamp: metrics.timestamp,
      activeRequests: 1,
      totalBandwidth: metrics.traffic.bandwidth || 0,
      averageTTFB: metrics.performance.ttfb || 0,
      cacheHitRatio: metrics.traffic.cacheRatio || 0,
      threatsDetected: metrics.security.threatsBlocked || 0,
      requestsByCountry: { [metrics.geographic.country]: 1 }
    };
    
    await env.REALTIME_ANALYTICS.put(realTimeKey, JSON.stringify(realTimeData));
    
    // Verificar alertas
    await checkAlerts(metrics, env);
    
  } catch (error) {
    console.error('Error processing real-time metrics:', error);
  }
}

async function checkAlerts(metrics, env) {
  const alerts = [
    {
      condition: metrics.performance.ttfb > 500,
      message: 'High TTFB detected',
      severity: 'warning',
      action: 'investigate'
    },
    {
      condition: metrics.performance.loadTime > 3000,
      message: 'Slow page load detected',
      severity: 'critical',
      action: 'immediate_review'
    },
    {
      condition: metrics.traffic.cacheRatio < 0.8,
      message: 'Low cache hit ratio',
      severity: 'warning',
      action: 'optimize_caching'
    },
    {
      condition: metrics.security.threatsBlocked > 0,
      message: 'Security threats detected',
      severity: 'info',
      action: 'log_threat'
    }
  ];
  
  for (const alert of alerts) {
    if (alert.condition) {
      await createAlert(alert, metrics, env);
    }
  }
}

async function createAlert(alert, metrics, env) {
  const alertData = {
    id: generateAlertId(),
    timestamp: metrics.timestamp,
    severity: alert.severity,
    message: alert.message,
    requestId: metrics.requestId,
    action: alert.action,
    metadata: {
      ttfb: metrics.performance.ttfb,
      loadTime: metrics.performance.loadTime,
      cacheRatio: metrics.traffic.cacheRatio,
      threatsBlocked: metrics.security.threatsBlocked,
      country: metrics.geographic.country
    }
  };
  
  await env.ALERTS_STORE.put(alertData.id, JSON.stringify(alertData));
  
  // Notificar si es crítico
  if (alert.severity === 'critical') {
    await sendCriticalAlert(alertData, env);
  }
}

async function sendCriticalAlert(alertData, env) {
  // Enviar notificación crítica (email, Slack, etc.)
  const notification = {
    channel: 'alerts',
    severity: alertData.severity,
    title: 'Critical CDN Alert',
    message: alertData.message,
    timestamp: alertData.timestamp,
    details: alertData.metadata
  };
  
  // Aquí integrarías con servicios de notificación
  console.log('CRITICAL ALERT:', notification);
}

async function generateAnalyticsReport(request, env) {
  const url = new URL(request.url);
  const timeRange = url.searchParams.get('range') || '1h';
  const metricType = url.searchParams.get('type') || 'performance';
  
  try {
    // Obtener métricas agregadas
    const aggregatedMetrics = await getAggregatedMetrics(timeRange, metricType, env);
    
    // Generar report
    const report = {
      generated_at: new Date().toISOString(),
      time_range: timeRange,
      metric_type: metricType,
      summary: generateSummary(aggregatedMetrics),
      data: aggregatedMetrics,
      recommendations: generateRecommendations(aggregatedMetrics)
    };
    
    return new Response(JSON.stringify(report), {
      headers: {
        'Content-Type': 'application/json',
        'X-Report-Generated': 'true'
      }
    });
    
  } catch (error) {
    return new Response(JSON.stringify({
      error: 'Failed to generate report',
      message: error.message
    }), {
      status: 500,
      headers: {
        'Content-Type': 'application/json'
      }
    });
  }
}

async function getAggregatedMetrics(timeRange, metricType, env) {
  // Obtener métricas de los últimos N minutos/horas
  const now = Date.now();
  const timeWindow = parseTimeRange(timeRange);
  const startTime = now - timeWindow;
  
  // Simulación de métricas agregadas
  return {
    total_requests: Math.floor(Math.random() * 10000) + 5000,
    average_ttfb: Math.floor(Math.random() * 300) + 100,
    cache_hit_ratio: Math.random() * 0.3 + 0.7,
    total_bandwidth: Math.floor(Math.random() * 1000000) + 500000,
    threats_blocked: Math.floor(Math.random() * 100) + 10,
    requests_by_country: {
      'US': Math.floor(Math.random() * 3000) + 2000,
      'GB': Math.floor(Math.random() * 1500) + 1000,
      'DE': Math.floor(Math.random() * 1200) + 800,
      'JP': Math.floor(Math.random() * 1000) + 600,
      'AU': Math.floor(Math.random() * 800) + 400
    }
  };
}

function parseTimeRange(timeRange) {
  const match = timeRange.match(/(\d+)([mhd])/);
  if (!match) return 3600000; // 1 hour default
  
  const value = parseInt(match[1]);
  const unit = match[2];
  
  switch (unit) {
    case 'm': return value * 60 * 1000;
    case 'h': return value * 60 * 60 * 1000;
    case 'd': return value * 24 * 60 * 60 * 1000;
    default: return 3600000;
  }
}

function generateSummary(metrics) {
  return {
    performance_status: metrics.average_ttfb < 200 ? 'excellent' : 
                        metrics.average_ttfb < 500 ? 'good' : 'needs_improvement',
    cache_status: metrics.cache_hit_ratio > 0.9 ? 'optimal' : 
                  metrics.cache_hit_ratio > 0.8 ? 'good' : 'needs_optimization',
    security_status: metrics.threats_blocked < 10 ? 'normal' : 'elevated',
    overall_score: calculateOverallScore(metrics)
  };
}

function calculateOverallScore(metrics) {
  const perfScore = metrics.average_ttfb < 200 ? 100 : 
                   metrics.average_ttfb < 500 ? 80 : 60;
  const cacheScore = metrics.cache_hit_ratio * 100;
  const secScore = metrics.threats_blocked < 10 ? 100 : 70;
  
  return Math.round((perfScore + cacheScore + secScore) / 3);
}

function generateRecommendations(metrics) {
  const recommendations = [];
  
  if (metrics.average_ttfb > 300) {
    recommendations.push({
      type: 'performance',
      priority: 'high',
      description: 'Consider optimizing server response time or implementing edge caching',
      action: 'optimize_server_response'
    });
  }
  
  if (metrics.cache_hit_ratio < 0.85) {
    recommendations.push({
      type: 'caching',
      priority: 'medium',
      description: 'Review caching rules to improve cache hit ratio',
      action: 'review_cache_rules'
    });
  }
  
  if (metrics.threats_blocked > 50) {
    recommendations.push({
      type: 'security',
      priority: 'medium',
      description: 'Review security rules and consider implementing additional protections',
      action: 'enhance_security'
    });
  }
  
  return recommendations;
}

// Funciones auxiliares
function generateRequestId() {
  return `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function generateAlertId() {
  return `alert_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

function detectBot(userAgent) {
  const botPatterns = [
    /bot/i, /crawler/i, /spider/i, /scraper/i, /crawl/i,
    /googlebot/i, /bingbot/i, /slurp/i, /duckduckbot/i
  ];
  return botPatterns.some(pattern => pattern.test(userAgent));
}

function detectDeviceType(userAgent) {
  if (/mobile|android|iphone/i.test(userAgent)) {
    return 'mobile';
  } else if (/tablet|ipad/i.test(userAgent)) {
    return 'tablet';
  } else {
    return 'desktop';
  }
}

export const config = {
  routes: [
    { pattern: "example.com/*", zone_id: "CLOUDFLARE_ZONE_ID" },
    { pattern: "analytics.example.com/*", zone_id: "CLOUDFLARE_ZONE_ID" }
  ],
  minify: {
    javascript: true,
    css: true,
    html: true
  },
  compatibility_date: "2023-12-01",
  kv_namespaces: [
    { binding: "METRICS_STORE", id: "metrics_store_id" },
    { binding: "REALTIME_ANALYTICS", id: "realtime_analytics_id" },
    { binding: "ALERTS_STORE", id: "alerts_store_id" }
  ],
  d1_databases: [
    { binding: "DB", database_name: "analytics_db" }
  ],
  streams: [
    { binding: "ANALYTICS_STREAM", id: "analytics_stream_id" }
  ]
};
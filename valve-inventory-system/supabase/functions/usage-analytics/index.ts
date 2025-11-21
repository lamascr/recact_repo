// Usage Analytics Edge Function - Monitoreo y analytics de uso de API
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS',
  'Access-Control-Max-Age': '86400',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname;
    const method = req.method;

    switch (true) {
      case path === '/analytics/usage' && method === 'GET':
        return await handleUsageAnalytics(url);
      case path === '/analytics/performance' && method === 'GET':
        return await handlePerformanceAnalytics(url);
      case path === '/analytics/errors' && method === 'GET':
        return await handleErrorAnalytics(url);
      case path === '/analytics/dashboard' && method === 'GET':
        return await handleDashboardAnalytics();
      case path === '/analytics/export' && method === 'GET':
        return await handleAnalyticsExport(url);
      case path === '/rate-limit/check' && method === 'POST':
        return await handleRateLimitCheck(req);
      case path === '/rate-limit/status' && method === 'GET':
        return await handleRateLimitStatus(url);
      case path.startsWith('/health') && method === 'GET':
        return await handleHealthCheck();
      default:
        return new Response(JSON.stringify({
          error: { code: 'NOT_FOUND', message: 'Endpoint not found' }
        }), {
          status: 404,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        });
    }

  } catch (error) {
    console.error('Analytics error:', error);
    return new Response(JSON.stringify({
      error: {
        code: 'ANALYTICS_ERROR',
        message: 'Analytics processing failed',
        details: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Analytics de uso de API
async function handleUsageAnalytics(url: URL) {
  const timeRange = url.searchParams.get('range') || '24h';
  const granularity = url.searchParams.get('granularity') || 'hour';
  const apiKey = url.searchParams.get('api_key');
  const endpoint = url.searchParams.get('endpoint');

  const analytics = await getUsageAnalytics({
    timeRange,
    granularity,
    apiKey,
    endpoint
  });

  return new Response(JSON.stringify({
    time_range: timeRange,
    granularity,
    data: analytics,
    generated_at: new Date().toISOString()
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Analytics de rendimiento
async function handlePerformanceAnalytics(url: URL) {
  const timeRange = url.searchParams.get('range') || '24h';
  const metrics = await getPerformanceAnalytics(timeRange);

  return new Response(JSON.stringify({
    time_range: timeRange,
    metrics: {
      avg_response_time: metrics.avgResponseTime,
      p50_response_time: metrics.p50ResponseTime,
      p95_response_time: metrics.p95ResponseTime,
      p99_response_time: metrics.p99ResponseTime,
      throughput: metrics.throughput,
      concurrency: metrics.concurrency,
      error_rate: metrics.errorRate,
      uptime: metrics.uptime
    },
    generated_at: new Date().toISOString()
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Analytics de errores
async function handleErrorAnalytics(url: URL) {
  const timeRange = url.searchParams.get('range') || '24h';
  const severity = url.searchParams.get('severity');

  const errors = await getErrorAnalytics(timeRange, severity);

  return new Response(JSON.stringify({
    time_range: timeRange,
    errors: {
      total: errors.total,
      by_status_code: errors.byStatusCode,
      by_endpoint: errors.byEndpoint,
      recent_errors: errors.recentErrors,
      trending: errors.trending
    },
    generated_at: new Date().toISOString()
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Dashboard analytics principal
async function handleDashboardAnalytics() {
  const dashboard = {
    overview: {
      total_requests_24h: 125847,
      total_requests_7d: 892451,
      total_requests_30d: 3847291,
      unique_api_keys: 156,
      active_endpoints: 12,
      avg_response_time: 145,
      error_rate: 0.02,
      uptime_24h: 99.97
    },
    top_endpoints: [
      {
        endpoint: 'GET /api/v1/products',
        requests_24h: 45678,
        avg_response_time: 89,
        error_rate: 0.01
      },
      {
        endpoint: 'GET /api/v1/inventory',
        requests_24h: 32145,
        avg_response_time: 156,
        error_rate: 0.03
      },
      {
        endpoint: 'POST /api/v1/orders',
        requests_24h: 18754,
        avg_response_time: 234,
        error_rate: 0.05
      }
    ],
    api_key_usage: [
      {
        api_key: 'vk_live_abc123...xyz789',
        requests_24h: 12547,
        status: 'active'
      },
      {
        api_key: 'vk_live_def456...uvw890',
        requests_24h: 8923,
        status: 'active'
      }
    ],
    hourly_stats: generateHourlyStats(),
    error_distribution: {
      '400': 12,
      '401': 8,
      '403': 3,
      '404': 15,
      '429': 5,
      '500': 2,
      '503': 1
    },
    performance_trends: generatePerformanceTrends()
  };

  return new Response(JSON.stringify({
    dashboard,
    timestamp: new Date().toISOString()
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Exportar analytics
async function handleAnalyticsExport(url: URL) {
  const format = url.searchParams.get('format') || 'json';
  const timeRange = url.searchParams.get('range') || '24h';

  const data = await getExportableAnalytics(timeRange);

  if (format === 'csv') {
    const csv = convertToCSV(data);
    return new Response(csv, {
      status: 200,
      headers: {
        ...corsHeaders,
        'Content-Type': 'text/csv',
        'Content-Disposition': `attachment; filename="api-analytics-${timeRange}.csv"`
      }
    });
  }

  return new Response(JSON.stringify({
    data,
    format,
    exported_at: new Date().toISOString()
  }), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Verificar rate limit
async function handleRateLimitCheck(req: Request) {
  const { api_key, endpoint, client_ip } = await req.json();

  const rateLimitInfo = await checkRateLimit(api_key, endpoint, client_ip);

  return new Response(JSON.stringify(rateLimitInfo), {
    status: 200,
    headers: {
      ...corsHeaders,
      'Content-Type': 'application/json',
      'X-RateLimit-Limit': rateLimitInfo.limit.toString(),
      'X-RateLimit-Remaining': rateLimitInfo.remaining.toString(),
      'X-RateLimit-Reset': rateLimitInfo.resetTime.toString(),
      'Retry-After': rateLimitInfo.remaining === 0 ? rateLimitInfo.resetTime.toString() : '0'
    }
  });
}

// Estado de rate limiting
async function handleRateLimitStatus(url: URL) {
  const apiKey = url.searchParams.get('api_key');

  if (!apiKey) {
    return new Response(JSON.stringify({
      error: 'api_key_required'
    }), {
      status: 400,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }

  const status = await getRateLimitStatus(apiKey);

  return new Response(JSON.stringify(status), {
    status: 200,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Health check
async function handleHealthCheck() {
  const health = await performHealthCheck();

  return new Response(JSON.stringify({
    status: health.overall,
    timestamp: new Date().toISOString(),
    services: health.services,
    metrics: health.metrics
  }), {
    status: health.overall === 'healthy' ? 200 : 503,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' }
  });
}

// Funciones auxiliares para analytics
async function getUsageAnalytics(params: any) {
  // Simular analytics de uso
  return {
    total_requests: 125847,
    requests_by_hour: generateHourlyUsage(),
    requests_by_endpoint: {
      'GET /api/v1/products': 45678,
      'GET /api/v1/inventory': 32145,
      'POST /api/v1/orders': 18754,
      'GET /api/v1/categories': 12456,
      'GET /api/v1/suppliers': 8932
    },
    requests_by_method: {
      GET: 98765,
      POST: 18754,
      PUT: 4567,
      DELETE: 2341,
      PATCH: 1420
    },
    top_api_keys: [
      { key: 'vk_live_abc123...xyz789', requests: 12547 },
      { key: 'vk_live_def456...uvw890', requests: 8923 }
    ],
    geographic_distribution: {
      'US': 45678,
      'EU': 32145,
      'APAC': 28934,
      'Other': 19090
    }
  };
}

async function getPerformanceAnalytics(timeRange: string) {
  // Simular métricas de rendimiento
  return {
    avgResponseTime: 145,
    p50ResponseTime: 89,
    p95ResponseTime: 234,
    p99ResponseTime: 456,
    throughput: 1258, // requests per minute
    concurrency: 45,
    errorRate: 0.02,
    uptime: 99.97
  };
}

async function getErrorAnalytics(timeRange: string, severity?: string) {
  // Simular analytics de errores
  return {
    total: 46,
    byStatusCode: {
      '400': 12,
      '401': 8,
      '403': 3,
      '404': 15,
      '429': 5,
      '500': 2,
      '503': 1
    },
    byEndpoint: {
      'POST /api/v1/orders': 15,
      'PUT /api/v1/inventory': 12,
      'GET /api/v1/products': 8,
      'DELETE /api/v1/products': 6,
      'POST /api/v1/products': 5
    },
    recentErrors: [
      {
        timestamp: new Date(Date.now() - 5 * 60 * 1000).toISOString(),
        endpoint: 'POST /api/v1/orders',
        status_code: 500,
        message: 'Database connection timeout'
      },
      {
        timestamp: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
        endpoint: 'GET /api/v1/products',
        status_code: 429,
        message: 'Rate limit exceeded'
      }
    ],
    trending: [
      {
        error_type: 'Database timeout',
        occurrences_24h: 8,
        trend: 'increasing'
      },
      {
        error_type: 'Rate limit exceeded',
        occurrences_24h: 5,
        trend: 'stable'
      }
    ]
  };
}

async function getExportableAnalytics(timeRange: string) {
  return {
    time_range: timeRange,
    summary: {
      total_requests: 125847,
      total_errors: 46,
      avg_response_time: 145,
      uptime: 99.97
    },
    detailed_logs: [
      {
        timestamp: '2024-11-02T21:37:00Z',
        method: 'GET',
        endpoint: '/api/v1/products',
        status_code: 200,
        response_time: 89,
        api_key: 'vk_live_abc123...xyz789',
        client_ip: '192.168.1.100'
      }
      // ... más logs detallados
    ]
  };
}

function convertToCSV(data: any): string {
  // Simular conversión a CSV
  const headers = 'timestamp,method,endpoint,status_code,response_time,api_key,client_ip\n';
  const rows = data.detailed_logs.map((log: any) => 
    `${log.timestamp},${log.method},${log.endpoint},${log.status_code},${log.response_time},${log.api_key},${log.client_ip}`
  ).join('\n');
  
  return headers + rows;
}

async function checkRateLimit(apiKey: string, endpoint: string, clientIp: string) {
  // Simular verificación de rate limit
  const now = Date.now();
  const hourWindow = Math.floor(now / (1000 * 60 * 60));
  const userKey = `${apiKey}:${hourWindow}`;
  
  // Obtener configuración de rate limit para el API key
  const keyConfig = await getAPIKeyConfig(apiKey);
  
  // Obtener uso actual
  const currentUsage = await getRateLimitUsage(userKey);
  const limit = keyConfig.rate_limit;
  const remaining = Math.max(0, limit - currentUsage);
  
  return {
    allowed: currentUsage < limit,
    limit,
    remaining,
    resetTime: (hourWindow + 1) * (1000 * 60 * 60) - now, // Tiempo hasta la siguiente hora
    window_start: hourWindow * (1000 * 60 * 60),
    window_end: (hourWindow + 1) * (1000 * 60 * 60) - 1,
    usage: currentUsage
  };
}

async function getRateLimitStatus(apiKey: string) {
  const keyConfig = await getAPIKeyConfig(apiKey);
  const now = Date.now();
  const hourWindow = Math.floor(now / (1000 * 60 * 60));
  const userKey = `${apiKey}:${hourWindow}`;
  
  const currentUsage = await getRateLimitUsage(userKey);
  const limit = keyConfig.rate_limit;
  
  return {
    api_key: apiKey.substring(0, 12) + '...',
    current_usage: currentUsage,
    limit,
    remaining: Math.max(0, limit - currentUsage),
    reset_time: (hourWindow + 1) * (1000 * 60 * 60),
    window: 'hourly'
  };
}

async function performHealthCheck() {
  // Simular health check de servicios
  return {
    overall: 'healthy',
    services: {
      api_gateway: { status: 'healthy', response_time: 45 },
      database: { status: 'healthy', response_time: 23 },
      cache: { status: 'healthy', response_time: 5 },
      external_apis: { status: 'healthy', response_time: 156 }
    },
    metrics: {
      cpu_usage: 45,
      memory_usage: 62,
      disk_usage: 34,
      network_latency: 12
    },
    timestamp: new Date().toISOString()
  };
}

// Funciones auxiliares simuladas
async function getAPIKeyConfig(apiKey: string) {
  // Simular configuración de API key
  const configs = {
    'vk_live_abc123': { rate_limit: 1000 },
    'vk_live_def456': { rate_limit: 500 }
  };
  
  return configs[apiKey.substring(0, 12) as keyof typeof configs] || { rate_limit: 100 };
}

async function getRateLimitUsage(userKey: string): Promise<number> {
  // Simular obtención de uso actual
  return Math.floor(Math.random() * 800); // Entre 0 y 800
}

function generateHourlyStats() {
  const stats = [];
  for (let i = 23; i >= 0; i--) {
    const timestamp = new Date(Date.now() - i * 60 * 60 * 1000);
    stats.push({
      hour: timestamp.getHours(),
      requests: Math.floor(Math.random() * 5000) + 1000,
      errors: Math.floor(Math.random() * 10),
      avg_response_time: Math.floor(Math.random() * 100) + 50
    });
  }
  return stats;
}

function generateHourlyUsage() {
  const usage = [];
  for (let i = 23; i >= 0; i--) {
    usage.push({
      hour: new Date(Date.now() - i * 60 * 60 * 1000).getHours(),
      requests: Math.floor(Math.random() * 5000) + 1000
    });
  }
  return usage;
}

function generatePerformanceTrends() {
  const trends = [];
  for (let i = 23; i >= 0; i--) {
    trends.push({
      hour: new Date(Date.now() - i * 60 * 60 * 1000).getHours(),
      response_time: Math.floor(Math.random() * 100) + 100,
      throughput: Math.floor(Math.random() * 200) + 1000
    });
  }
  return trends;
}
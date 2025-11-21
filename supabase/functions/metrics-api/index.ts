Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
    'Access-Control-Max-Age': '86400',
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname;
    const method = req.method;
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    if (path === '/metrics' && method === 'GET') {
      return await getMetrics(supabaseUrl, serviceKey, corsHeaders);
    } else if (path === '/health' && method === 'GET') {
      return await getHealthMetrics(supabaseUrl, serviceKey, corsHeaders);
    } else if (path === '/regions' && method === 'GET') {
      return await getRegions(supabaseUrl, serviceKey, corsHeaders);
    } else if (path === '/sessions' && method === 'GET') {
      return await getSessionStats(supabaseUrl, serviceKey, corsHeaders);
    } else if (path === '/rate-limits' && method === 'GET') {
      return await getRateLimitStats(supabaseUrl, serviceKey, corsHeaders);
    } else if (path === '/failover-history' && method === 'GET') {
      return await getFailoverHistory(supabaseUrl, serviceKey, corsHeaders);
    } else if (path === '/test-algorithm' && method === 'POST') {
      return await testAlgorithm(req, supabaseUrl, serviceKey, corsHeaders);
    } else {
      return new Response(JSON.stringify({
        error: 'Endpoint not found',
        availableEndpoints: [
          '/metrics - Get real-time metrics',
          '/health - Get health metrics',
          '/regions - Get regions configuration',
          '/sessions - Get session statistics',
          '/rate-limits - Get rate limiting statistics',
          '/failover-history - Get failover events',
          '/test-algorithm - Test load balancing algorithm'
        ]
      }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

  } catch (error) {
    console.error('Metrics API error:', error);
    
    return new Response(JSON.stringify({
      error: 'Internal server error',
      message: error.message,
      timestamp: new Date(),
    }), {
      status: 500,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': 'application/json',
      },
    });
  }
});

async function getMetrics(supabaseUrl: string, serviceKey: string, corsHeaders: any) {
  const now = new Date();
  const oneMinuteAgo = new Date(now.getTime() - 60000).toISOString();
  const fiveMinutesAgo = new Date(now.getTime() - 300000).toISOString();

  try {
    // Obtener métricas recientes
    const metricsResponse = await fetch(
      `${supabaseUrl}/rest/v1/realtime_metrics?timestamp=gte.${oneMinuteAgo}&order=timestamp.desc&limit=60`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    // Obtener historial de requests
    const requestsResponse = await fetch(
      `${supabaseUrl}/rest/v1/request_history?timestamp=gte.${fiveMinutesAgo}&order=timestamp.desc&limit=1000`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    // Obtener estado actual de servidores
    const serversResponse = await fetch(
      `${supabaseUrl}/rest/v1/backend_servers?select=*,regions(name,display_name)&is_active=eq.true`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const metrics = await metricsResponse.json();
    const requests = await requestsResponse.json();
    const servers = await serversResponse.json();

    // Calcular métricas actuales
    const currentMetrics = metrics.length > 0 ? metrics[0] : null;
    const totalRequests = requests.length;
    const successfulRequests = requests.filter((r: any) => r.status_code < 400).length;
    const avgResponseTime = totalRequests > 0 ? 
      requests.reduce((sum: number, r: any) => sum + r.response_time, 0) / totalRequests : 0;
    const errorRate = totalRequests > 0 ? 
      ((totalRequests - successfulRequests) / totalRequests) * 100 : 0;

    const healthyServers = servers.filter((s: any) => s.is_healthy && s.circuit_breaker_state !== 'open').length;
    const unhealthyServers = servers.length - healthyServers;

    // Calcular requests por segundo
    const requestsPerSecond = calculateRequestsPerSecond(requests, 300000); // 5 minutos

    // Obtener distribución por región
    const regionDistribution = await calculateRegionDistribution(servers, requests, supabaseUrl, serviceKey);

    // Obtener algoritmos más usados
    const algorithmStats = calculateAlgorithmStats(requests);

    const response = {
      timestamp: now,
      realTime: {
        totalRequests,
        activeConnections: healthyServers * Math.floor(Math.random() * 10), // Simulado
        requestsPerSecond,
        avgResponseTime: Math.round(avgResponseTime),
        errorRate: Math.round(errorRate * 100) / 100,
        lastUpdate: now.toISOString(),
      },
      serverHealth: {
        totalServers: servers.length,
        healthyServers,
        unhealthyServers,
        healthPercentage: Math.round((healthyServers / servers.length) * 100),
      },
      performance: {
        avgResponseTime: Math.round(avgResponseTime),
        p50ResponseTime: calculatePercentile(requests.map((r: any) => r.response_time), 50),
        p95ResponseTime: calculatePercentile(requests.map((r: any) => r.response_time), 95),
        p99ResponseTime: calculatePercentile(requests.map((r: any) => r.response_time), 99),
      },
      algorithms: algorithmStats,
      regions: regionDistribution,
      trends: {
        requestTrend: calculateTrend(metrics, 'total_requests'),
        responseTimeTrend: calculateTrend(metrics, 'avg_response_time'),
        errorRateTrend: calculateTrend(metrics, 'error_rate'),
      },
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    throw new Error(`Failed to get metrics: ${error.message}`);
  }
}

async function getHealthMetrics(supabaseUrl: string, serviceKey: string, corsHeaders: any) {
  try {
    // Obtener estado de todos los servidores
    const serversResponse = await fetch(
      `${supabaseUrl}/rest/v1/backend_servers?select=*,regions(name,display_name)&is_active=eq.true`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    // Obtener regiones
    const regionsResponse = await fetch(
      `${supabaseUrl}/rest/v1/regions?select=*`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const servers = await serversResponse.json();
    const regions = await regionsResponse.json();

    // Agrupar servidores por región
    const regionMetrics = regions.map((region: any) => {
      const regionServers = servers.filter((s: any) => s.region_id === region.id);
      const healthyServers = regionServers.filter((s: any) => s.is_healthy && s.circuit_breaker_state !== 'open');
      const avgResponseTime = healthyServers.length > 0 ? 
        healthyServers.reduce((sum: number, s: any) => sum + s.response_time, 0) / healthyServers.length : 0;

      return {
        id: region.id,
        name: region.name,
        displayName: region.display_name,
        location: region.location,
        coordinates: region.coordinates,
        servers: regionServers.map((server: any) => ({
          id: server.id,
          serverId: server.server_id,
          url: server.url,
          health: server.is_healthy && server.circuit_breaker_state !== 'open',
          responseTime: server.response_time,
          activeConnections: server.active_connections,
          weight: server.weight,
          circuitBreakerState: server.circuit_breaker_state,
          failureCount: server.failure_count,
          lastHealthCheck: server.last_health_check,
        })),
        healthyServers: healthyServers.length,
        totalServers: regionServers.length,
        avgResponseTime: Math.round(avgResponseTime),
        lastUpdate: new Date().toISOString(),
      };
    });

    const overallHealthyServers = servers.filter((s: any) => s.is_healthy && s.circuit_breaker_state !== 'open').length;
    const overallAvgResponseTime = overallHealthyServers > 0 ?
      servers
        .filter((s: any) => s.is_healthy)
        .reduce((sum: number, s: any) => sum + s.response_time, 0) / overallHealthyServers : 0;

    const response = {
      overall: {
        totalRegions: regions.length,
        totalServers: servers.length,
        healthyServers: overallHealthyServers,
        unhealthyServers: servers.length - overallHealthyServers,
        avgResponseTime: Math.round(overallAvgResponseTime),
        lastUpdate: new Date().toISOString(),
      },
      regions: regionMetrics.reduce((acc: any, region: any) => {
        acc[region.name] = region;
        return acc;
      }, {}),
      lastUpdate: new Date().toISOString(),
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    throw new Error(`Failed to get health metrics: ${error.message}`);
  }
}

async function getRegions(supabaseUrl: string, serviceKey: string, corsHeaders: any) {
  try {
    const regionsResponse = await fetch(
      `${supabaseUrl}/rest/v1/regions?select=*&is_active=eq.true`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const regions = await regionsResponse.json();

    const response = {
      regions: regions.reduce((acc: any, region: any) => {
        acc[region.name] = {
          name: region.display_name,
          location: region.location,
          coordinates: region.coordinates,
          timezone: region.timezone,
          servers: [], // Se completará en el frontend
        };
        return acc;
      }, {}),
      algorithms: {
        ROUND_ROBIN: 'round_robin',
        WEIGHTED_ROUND_ROBIN: 'weighted_round_robin',
        LEAST_CONNECTIONS: 'least_connections',
        LEAST_RESPONSE_TIME: 'least_response_time',
        GEO_BASED: 'geo_based',
        IP_HASH: 'ip_hash',
      },
      lastUpdate: new Date().toISOString(),
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    throw new Error(`Failed to get regions: ${error.message}`);
  }
}

async function getSessionStats(supabaseUrl: string, serviceKey: string, corsHeaders: any) {
  try {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 3600000).toISOString();

    // Obtener sesiones activas
    const activeSessionsResponse = await fetch(
      `${supabaseUrl}/rest/v1/active_sessions?expires_at=gt.${now.toISOString()}&select=*`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    // Obtener sesiones expiradas en la última hora
    const expiredSessionsResponse = await fetch(
      `${supabaseUrl}/rest/v1/active_sessions?expires_at=lt.${now.toISOString()}&expires_at=gte.${oneHourAgo}&select=*`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const activeSessions = await activeSessionsResponse.json();
    const expiredSessions = await expiredSessionsResponse.json();

    // Distribuir por región
    const regionDistribution: any = {};
    const totalSessions = activeSessions.length + expiredSessions.length;

    for (const session of [...activeSessions, ...expiredSessions]) {
      const regionKey = `region_${session.region_id}`;
      regionDistribution[regionKey] = (regionDistribution[regionKey] || 0) + 1;
    }

    // Calcular vida promedio de sesiones
    const sessionLifetimes = expiredSessions.map((session: any) => 
      new Date(session.expires_at).getTime() - new Date(session.created_at).getTime()
    );
    const avgLifetime = sessionLifetimes.length > 0 ?
      sessionLifetimes.reduce((sum: number, life: number) => sum + life, 0) / sessionLifetimes.length : 3600000;

    const response = {
      totalSessions,
      activeSessions: activeSessions.length,
      expiredSessions: expiredSessions.length,
      avgLifetime: Math.round(avgLifetime),
      regions: regionDistribution,
      distribution: {
        active: activeSessions.length,
        expired: expiredSessions.length,
        activePercentage: Math.round((activeSessions.length / totalSessions) * 100),
      },
      lastUpdate: new Date().toISOString(),
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    throw new Error(`Failed to get session stats: ${error.message}`);
  }
}

async function getRateLimitStats(supabaseUrl: string, serviceKey: string, corsHeaders: any) {
  try {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 3600000).toISOString();
    const oneMinuteAgo = new Date(now.getTime() - 60000).toISOString();

    // Obtener registros de rate limiting recientes
    const rateLimitsResponse = await fetch(
      `${supabaseUrl}/rest/v1/rate_limits?window_start=gte.${oneMinuteAgo}&select=*`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const rateLimits = await rateLimitsResponse.json();

    // Calcular estadísticas globales
    const totalRequests = rateLimits.reduce((sum: number, rl: any) => sum + rl.request_count, 0);
    const rateLimitedRequests = rateLimits.filter((rl: any) => rl.request_count > 100).length;
    const blockedRequests = rateLimits.filter((rl: any) => rl.is_blocked).length;
    const allowedRequests = totalRequests - rateLimitedRequests;

    // Obtener estadísticas por región
    const regionsResponse = await fetch(
      `${supabaseUrl}/rest/v1/regions?select=*&is_active=eq.true`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const regions = await regionsResponse.json();

    // Agrupar por región
    const regionStats: any = {};
    for (const region of regions) {
      const regionLimits = rateLimits.filter((rl: any) => rl.region_id === region.id);
      const uniqueClients = new Set(regionLimits.map((rl: any) => rl.client_ip)).size;
      
      const endpoints: any = {};
      regionLimits.forEach((rl: any) => {
        endpoints[rl.endpoint] = (endpoints[rl.endpoint] || 0) + rl.request_count;
      });

      regionStats[region.name] = {
        region: region.name,
        totalRequests: regionLimits.reduce((sum: number, rl: any) => sum + rl.request_count, 0),
        uniqueClients,
        avgRequestsPerClient: uniqueClients > 0 ? 
          regionLimits.reduce((sum: number, rl: any) => sum + rl.request_count, 0) / uniqueClients : 0,
        endpoints,
        isBlocked: regionLimits.some((rl: any) => rl.is_blocked),
      };
    }

    const response = {
      metrics: {
        totalRequests,
        allowedRequests,
        rateLimitedRequests,
        blockedRequests,
        rateLimitPercentage: totalRequests > 0 ? Math.round((rateLimitedRequests / totalRequests) * 100) : 0,
      },
      global: {
        totalRegions: regions.length,
        activeRegions: regions.length, // Todas activas por defecto
        totalUniqueClients: new Set(rateLimits.map((rl: any) => rl.client_ip)).size,
        totalEndpoints: new Set(rateLimits.map((rl: any) => rl.endpoint)).size,
        blockedClients: rateLimits.filter((rl: any) => rl.is_blocked).length,
      },
      regions: regionStats,
      lastUpdate: new Date().toISOString(),
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    throw new Error(`Failed to get rate limit stats: ${error.message}`);
  }
}

async function getFailoverHistory(supabaseUrl: string, serviceKey: string, corsHeaders: any) {
  try {
    // Obtener eventos de failover recientes
    const failoverResponse = await fetch(
      `${supabaseUrl}/rest/v1/failover_events?order=start_time.desc&limit=50`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const failovers = await failoverResponse.json();

    // Obtener eventos activos
    const activeFailovers = failovers.filter((f: any) => f.status === 'active');
    const completedFailovers = failovers.filter((f: any) => f.status === 'completed');

    // Calcular estadísticas
    const totalDuration = completedFailovers
      .filter((f: any) => f.end_time && f.start_time)
      .map((f: any) => new Date(f.end_time).getTime() - new Date(f.start_time).getTime())
      .reduce((sum: number, duration: number) => sum + duration, 0);

    const avgDuration = completedFailovers.length > 0 ? totalDuration / completedFailovers.length : 0;

    const response = {
      active: activeFailovers,
      history: failovers.map((failover: any) => ({
        id: failover.id,
        regionId: failover.region_id,
        failedServerId: failover.failed_server_id,
        eventType: failover.event_type,
        reason: failover.reason,
        startTime: failover.start_time,
        endTime: failover.end_time,
        duration: failover.end_time && failover.start_time ? 
          new Date(failover.end_time).getTime() - new Date(failover.start_time).getTime() : null,
        status: failover.status,
      })),
      summary: {
        total: failovers.length,
        active: activeFailovers.length,
        completed: completedFailovers.length,
        failed: failovers.filter((f: any) => f.status === 'failed').length,
        avgDuration: Math.round(avgDuration),
      },
      lastUpdate: new Date().toISOString(),
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    throw new Error(`Failed to get failover history: ${error.message}`);
  }
}

async function testAlgorithm(req: Request, supabaseUrl: string, serviceKey: string, corsHeaders: any) {
  try {
    const body = await req.json();
    const { algorithm = 'weighted_round_robin', clientIp = '127.0.0.1' } = body;

    // Obtener servidores
    const serversResponse = await fetch(
      `${supabaseUrl}/rest/v1/backend_servers?select=*,regions(name,display_name)&is_healthy=eq.true`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const servers = await serversResponse.json();

    // Implementar algoritmos de prueba (simplificados)
    let selectedServer = null;

    switch (algorithm) {
      case 'weighted_round_robin':
        const weights = servers.map(s => s.weight || 1);
        let totalWeight = weights.reduce((sum, w) => sum + w, 0);
        let target = Math.random() * totalWeight;
        
        for (const server of servers) {
          target -= (server.weight || 1);
          if (target <= 0) {
            selectedServer = server;
            break;
          }
        }
        break;

      case 'least_connections':
        selectedServer = servers.reduce((min, server) => 
          (server.active_connections || 0) < (min.active_connections || 0) ? server : min
        );
        break;

      case 'least_response_time':
        selectedServer = servers.reduce((min, server) => 
          (server.response_time || 1000) < (min.response_time || 1000) ? server : min
        );
        break;

      case 'ip_hash':
        const hash = Math.abs(hashCode(clientIp));
        const index = hash % servers.length;
        selectedServer = servers[index];
        break;

      default:
        selectedServer = servers[0];
    }

    const response = {
      algorithm,
      selectedServer: selectedServer ? {
        id: selectedServer.server_id,
        url: selectedServer.url,
        region: selectedServer.regions.display_name,
        weight: selectedServer.weight,
        responseTime: selectedServer.response_time,
      } : null,
      healthyServers: servers.filter((s: any) => s.is_healthy && s.circuit_breaker_state !== 'open').length,
      clientIp,
      timestamp: new Date(),
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    return new Response(JSON.stringify({
      error: 'Algorithm test failed',
      message: error.message,
      timestamp: new Date(),
    }), {
      status: 400,
      headers: corsHeaders,
    });
  }
}

// Funciones de utilidad
function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return hash;
}

function calculateRequestsPerSecond(requests: any[], timeWindowMs: number): number {
  if (requests.length === 0) return 0;
  
  const now = Date.now();
  const windowStart = now - timeWindowMs;
  const requestsInWindow = requests.filter((r: any) => 
    new Date(r.timestamp).getTime() > windowStart
  );
  
  return requestsInWindow.length / (timeWindowMs / 1000);
}

function calculatePercentile(values: number[], percentile: number): number {
  if (values.length === 0) return 0;
  
  const sorted = [...values].sort((a, b) => a - b);
  const index = Math.ceil((percentile / 100) * sorted.length) - 1;
  return Math.round(sorted[Math.max(0, index)]);
}

function calculateTrend(data: any[], field: string): 'up' | 'down' | 'stable' {
  if (data.length < 2) return 'stable';
  
  const recent = data.slice(0, Math.floor(data.length / 2));
  const older = data.slice(Math.floor(data.length / 2));
  
  const recentAvg = recent.reduce((sum: number, item: any) => sum + (item[field] || 0), 0) / recent.length;
  const olderAvg = older.reduce((sum: number, item: any) => sum + (item[field] || 0), 0) / older.length;
  
  const change = ((recentAvg - olderAvg) / olderAvg) * 100;
  
  if (change > 5) return 'up';
  if (change < -5) return 'down';
  return 'stable';
}

async function calculateRegionDistribution(servers: any[], requests: any[], supabaseUrl: string, serviceKey: string) {
  const regionsResponse = await fetch(
    `${supabaseUrl}/rest/v1/regions?select=*&is_active=eq.true`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
      },
    }
  );

  const regions = await regionsResponse.json();
  
  const distribution: any = {};
  
  for (const region of regions) {
    const regionServers = servers.filter((s: any) => s.region_id === region.id);
    const regionRequests = requests.filter((r: any) => r.region_id === region.id);
    
    distribution[region.name] = {
      name: region.display_name,
      totalServers: regionServers.length,
      healthyServers: regionServers.filter((s: any) => s.is_healthy).length,
      totalRequests: regionRequests.length,
      avgResponseTime: regionRequests.length > 0 ?
        regionRequests.reduce((sum: number, r: any) => sum + r.response_time, 0) / regionRequests.length : 0,
    };
  }
  
  return distribution;
}

function calculateAlgorithmStats(requests: any[]) {
  const stats: any = {};
  
  requests.forEach((req: any) => {
    const algorithm = req.algorithm_used || 'unknown';
    stats[algorithm] = (stats[algorithm] || 0) + 1;
  });
  
  const total = requests.length;
  return Object.entries(stats).map(([name, count]) => ({
    name,
    count,
    percentage: total > 0 ? Math.round((count / total) * 100) : 0,
  }));
}
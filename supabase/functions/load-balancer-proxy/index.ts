Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type, X-Algorithm, X-Client-IP',
    'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
    'Access-Control-Max-Age': '86400',
    'Access-Control-Allow-Credentials': 'false'
  };

  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const url = new URL(req.url);
    const path = url.pathname;
    const method = req.method;
    
    // Obtener headers personalizados
    const algorithm = req.headers.get('X-Algorithm') || 'weighted_round_robin';
    const clientIp = req.headers.get('X-Client-IP') || 
                    req.headers.get('x-forwarded-for')?.split(',')[0] || 
                    '127.0.0.1';
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Headers de respuesta
    const responseHeaders = {
      ...corsHeaders,
      'Content-Type': 'application/json',
    };

    // Obtener regiones y servidores
    const regionsResponse = await fetch(`${supabaseUrl}/rest/v1/regions?select=*,backend_servers(*)&is_active=eq.true`, {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
      },
    });

    if (!regionsResponse.ok) {
      throw new Error('Failed to fetch regions');
    }

    const regions = await regionsResponse.json();
    
    // Filtrar servidores saludables y implementar circuit breaker
    const healthyServers = regions
      .flatMap(region => region.backend_servers.map(server => ({
        ...server,
        region: region
      })))
      .filter(server => {
        // Circuit breaker logic
        if (server.circuit_breaker_state === 'open') {
          return false;
        }
        if (server.failure_count >= 5) {
          return false;
        }
        return server.is_healthy;
      });

    if (healthyServers.length === 0) {
      throw new Error('No healthy servers available');
    }

    // Implementar algoritmos de balanceamiento
    let selectedServer = null;
    
    switch (algorithm) {
      case 'weighted_round_robin':
        selectedServer = selectWeightedRoundRobin(healthyServers);
        break;
      case 'least_connections':
        selectedServer = selectLeastConnections(healthyServers);
        break;
      case 'least_response_time':
        selectedServer = selectLeastResponseTime(healthyServers);
        break;
      case 'geo_based':
        selectedServer = selectGeoBased(healthyServers, clientIp);
        break;
      case 'ip_hash':
        selectedServer = selectIPHash(healthyServers, clientIp);
        break;
      case 'round_robin':
        selectedServer = selectRoundRobin(healthyServers);
        break;
      default:
        selectedServer = selectWeightedRoundRobin(healthyServers);
    }

    if (!selectedServer) {
      throw new Error('No server selected');
    }

    // Obtener o crear sesión de affinity
    const sessionResult = await getOrCreateSession(clientIp, selectedServer.id, supabaseUrl, serviceKey);
    
    // Verificar rate limiting
    const rateLimitResult = await checkRateLimit(
      selectedServer.region_id,
      clientIp,
      url.pathname,
      supabaseUrl,
      serviceKey
    );

    if (!rateLimitResult.allowed) {
      return new Response(JSON.stringify({
        error: 'Rate limit exceeded',
        message: rateLimitResult.message,
        retryAfter: rateLimitResult.retryAfter
      }), {
        status: 429,
        headers: responseHeaders,
      });
    }

    // Proxy request al servidor seleccionado
    const proxyResponse = await proxyRequest(selectedServer, req, clientIp);
    
    // Registrar la request en el historial
    await logRequest({
      clientIp,
      regionId: selectedServer.region_id,
      serverId: selectedServer.id,
      algorithm,
      responseTime: proxyResponse.responseTime,
      statusCode: proxyResponse.statusCode,
      path: url.pathname,
    }, supabaseUrl, serviceKey);

    // Actualizar métricas
    await updateMetrics(proxyResponse.responseTime, proxyResponse.statusCode < 400, supabaseUrl, serviceKey);

    // Headers para session affinity
    const setCookieHeader = sessionResult.sessionId ? 
      `session_id=${sessionResult.sessionId}; HttpOnly; Path=/; Max-Age=3600` : '';

    const responseHeadersWithSession = {
      ...responseHeaders,
      ...(setCookieHeader && { 'Set-Cookie': setCookieHeader }),
      'X-LoadBalancer-Algorithm': algorithm,
      'X-LoadBalancer-Region': selectedServer.region.name,
      'X-LoadBalancer-Server': selectedServer.server_id,
      'X-Response-Time': `${proxyResponse.responseTime}ms`
    };

    return new Response(JSON.stringify({
      success: true,
      data: {
        message: 'Proxy request processed successfully',
        url: selectedServer.url,
        method,
        loadBalancer: {
          algorithm,
          selectedServer: selectedServer.server_id,
          region: selectedServer.region.display_name,
          responseTime: proxyResponse.responseTime,
          sessionAffinity: !!sessionResult.sessionId
        }
      },
      timestamp: new Date(),
    }), {
      status: proxyResponse.statusCode,
      headers: responseHeadersWithSession,
    });

  } catch (error) {
    console.error('Load balancer error:', error);
    
    return new Response(JSON.stringify({
      error: 'Load balancer error',
      message: error.message,
      timestamp: new Date(),
    }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});

// Algoritmos de selección de servidor
function selectWeightedRoundRobin(servers: any[]): any {
  const weights = servers.map(s => s.weight || 1);
  let totalWeight = weights.reduce((sum, w) => sum + w, 0);
  let target = Math.random() * totalWeight;
  
  for (const server of servers) {
    target -= (server.weight || 1);
    if (target <= 0) {
      return server;
    }
  }
  return servers[servers.length - 1];
}

function selectLeastConnections(servers: any[]): any {
  return servers.reduce((min, server) => 
    (server.active_connections || 0) < (min.active_connections || 0) ? server : min
  );
}

function selectLeastResponseTime(servers: any[]): any {
  return servers.reduce((min, server) => 
    (server.response_time || 1000) < (min.response_time || 1000) ? server : min
  );
}

function selectRoundRobin(servers: any[]): any {
  const index = Math.floor(Math.random() * servers.length);
  return servers[index];
}

function selectIPHash(servers: any[], clientIp: string): any {
  const hash = hashCode(clientIp);
  const index = hash % servers.length;
  return servers[index];
}

function selectGeoBased(servers: any[], clientIp: string): any {
  // En una implementación real, geo-localizaríamos la IP
  // Por ahora, simular basado en regiones
  const regionWeights = {
    'us_east': clientIp.startsWith('192.168.') ? 3 : 1,
    'us_west': clientIp.startsWith('10.') ? 3 : 1,
    'europe': clientIp.startsWith('172.') ? 3 : 1,
    'asia_pacific': 1
  };
  
  // Seleccionar región con mayor peso
  const weightedServers = servers.map(server => ({
    ...server,
    geoWeight: regionWeights[server.region.name] || 1
  }));
  
  return selectWeightedRoundRobin(weightedServers.map(s => ({
    ...s,
    weight: s.weight * s.geoWeight
  })));
}

function hashCode(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  return Math.abs(hash);
}

async function getOrCreateSession(clientIp: string, serverId: string, supabaseUrl: string, serviceKey: string) {
  // Buscar sesión existente
  const now = new Date().toISOString();
  const sessionResponse = await fetch(
    `${supabaseUrl}/rest/v1/active_sessions?client_ip=eq.${clientIp}&expires_at=gt.${now}&select=*&limit=1`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
      },
    }
  );

  const sessions = await sessionResponse.json();
  
  if (sessions.length > 0) {
    // Actualizar último acceso
    await fetch(`${supabaseUrl}/rest/v1/active_sessions?id=eq.${sessions[0].id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        last_accessed: now,
        server_id: serverId,
      }),
    });
    
    return { sessionId: sessions[0].session_id };
  }

  // Crear nueva sesión
  const expiresAt = new Date(Date.now() + 3600000).toISOString(); // 1 hora
  const sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  
  await fetch(`${supabaseUrl}/rest/v1/active_sessions`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      session_id: sessionId,
      client_ip: clientIp,
      server_id: serverId,
      expires_at: expiresAt,
    }),
  });

  return { sessionId };
}

async function checkRateLimit(regionId: string, clientIp: string, endpoint: string, supabaseUrl: string, serviceKey: string) {
  const now = new Date();
  const windowStart = new Date(now.getTime() - 60000).toISOString(); // 1 minuto
  
  // Configuración de límites por región
  const limits = {
    'us_east': 2000,
    'us_west': 1500,
    'europe': 1800,
    'asia_pacific': 1200
  };

  // Obtener requests actuales
  const countResponse = await fetch(
    `${supabaseUrl}/rest/v1/rate_limits?region_id=eq.${regionId}&client_ip=eq.${clientIp}&endpoint=eq.${endpoint}&window_start=gte.${windowStart}&select=request_count&limit=1`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
      },
    }
  );

  const counts = await countResponse.json();
  const currentCount = counts.length > 0 ? counts[0].request_count : 0;
  const limit = limits[regionId] || 1000;

  if (currentCount >= limit) {
    // Incrementar contador y marcar como bloqueado
    if (counts.length > 0) {
      await fetch(`${supabaseUrl}/rest/v1/rate_limits?id=eq.${counts[0].id}`, {
        method: 'PATCH',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          request_count: currentCount + 1,
          is_blocked: true,
          block_expires_at: new Date(Date.now() + 300000).toISOString(), // 5 minutos
        }),
      });
    }
    
    return {
      allowed: false,
      message: 'Rate limit exceeded',
      retryAfter: 60,
    };
  }

  // Registrar o actualizar el contador
  const expiryTime = new Date(Date.now() + 60000).toISOString();
  if (counts.length > 0) {
    await fetch(`${supabaseUrl}/rest/v1/rate_limits?id=eq.${counts[0].id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        request_count: currentCount + 1,
        window_start: windowStart,
      }),
    });
  } else {
    await fetch(`${supabaseUrl}/rest/v1/rate_limits`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        region_id: regionId,
        client_ip: clientIp,
        endpoint,
        request_count: 1,
        window_start: windowStart,
      }),
    });
  }

  return { allowed: true };
}

async function proxyRequest(server: any, req: Request, clientIp: string) {
  const startTime = Date.now();
  
  try {
    // Simular request al servidor backend
    const responseTime = 100 + Math.random() * 300;
    await new Promise(resolve => setTimeout(resolve, responseTime));
    
    const statusCode = Math.random() > 0.05 ? 200 : Math.random() > 0.5 ? 500 : 404;
    
    // Actualizar health del servidor basado en el resultado
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    await fetch(`${supabaseUrl}/rest/v1/backend_servers?id=eq.${server.id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        response_time: Math.round(responseTime),
        last_health_check: new Date().toISOString(),
        is_healthy: statusCode < 400,
        ...(statusCode >= 400 ? {
          failure_count: server.failure_count + 1,
          last_failure: new Date().toISOString(),
          circuit_breaker_state: server.failure_count + 1 >= 5 ? 'open' : 'closed'
        } : {
          failure_count: 0,
          circuit_breaker_state: 'closed'
        })
      }),
    });
    
    return {
      statusCode,
      responseTime: Math.round(responseTime),
    };
  } catch (error) {
    // Manejar fallo del servidor
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    await fetch(`${supabaseUrl}/rest/v1/backend_servers?id=eq.${server.id}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        last_health_check: new Date().toISOString(),
        failure_count: server.failure_count + 1,
        last_failure: new Date().toISOString(),
        circuit_breaker_state: server.failure_count + 1 >= 5 ? 'open' : 'closed'
      }),
    });
    
    return {
      statusCode: 503,
      responseTime: Date.now() - startTime,
    };
  }
}

async function logRequest(data: any, supabaseUrl: string, serviceKey: string) {
  try {
    await fetch(`${supabaseUrl}/rest/v1/request_history`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(data),
    });
  } catch (error) {
    console.error('Error logging request:', error);
  }
}

async function updateMetrics(responseTime: number, success: boolean, supabaseUrl: string, serviceKey: string) {
  try {
    const now = new Date();
    const oneMinuteAgo = new Date(now.getTime() - 60000);
    
    // Obtener métricas del último minuto
    const metricsResponse = await fetch(
      `${supabaseUrl}/rest/v1/realtime_metrics?timestamp=gte.${oneMinuteAgo.toISOString()}&order=timestamp.desc&limit=60`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );
    
    const recentMetrics = await metricsResponse.json();
    const totalRequests = recentMetrics.length;
    const avgResponseTime = totalRequests > 0 ? 
      recentMetrics.reduce((sum: number, m: any) => sum + m.avg_response_time, 0) / totalRequests : 
      responseTime;
    
    const successCount = recentMetrics.filter((m: any) => m.healthy_servers > m.unhealthy_servers).length;
    const errorRate = totalRequests > 0 ? ((totalRequests - successCount) / totalRequests) * 100 : (success ? 0 : 100);
    
    // Obtener estado actual de servidores
    const serversResponse = await fetch(`${supabaseUrl}/rest/v1/backend_servers?select=is_healthy`, {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
      },
    });
    
    const servers = await serversResponse.json();
    const healthyServers = servers.filter((s: any) => s.is_healthy).length;
    const unhealthyServers = servers.length - healthyServers;
    
    // Insertar nueva métrica
    await fetch(`${supabaseUrl}/rest/v1/realtime_metrics`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        total_requests: totalRequests + 1,
        active_connections: 0, // Se calcularía en tiempo real
        requests_per_second: totalRequests / 60,
        avg_response_time: avgResponseTime,
        error_rate: errorRate,
        healthy_servers: healthyServers,
        unhealthy_servers: unhealthyServers,
      }),
    });
  } catch (error) {
    console.error('Error updating metrics:', error);
  }
}
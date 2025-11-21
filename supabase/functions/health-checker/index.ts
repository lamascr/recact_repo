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
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    // Obtener todos los servidores
    const serversResponse = await fetch(
      `${supabaseUrl}/rest/v1/backend_servers?select=*,regions(name,display_name)&order=created_at.asc`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    if (!serversResponse.ok) {
      throw new Error('Failed to fetch servers');
    }

    const servers = await serversResponse.json();
    const healthResults = [];
    let healthyCount = 0;
    let unhealthyCount = 0;

    // Ejecutar health checks en paralelo
    const healthCheckPromises = servers.map(async (server: any) => {
      try {
        const result = await performHealthCheck(server);
        
        // Actualizar estado en la base de datos
        await updateServerHealth(server.id, result, supabaseUrl, serviceKey);
        
        healthResults.push({
          serverId: server.server_id,
          serverUrl: server.url,
          region: server.regions.display_name,
          healthy: result.healthy,
          responseTime: result.responseTime,
          error: result.error,
        });

        if (result.healthy) {
          healthyCount++;
        } else {
          unhealthyCount++;
        }

        // Manejar circuit breaker
        await handleCircuitBreaker(server.id, result, supabaseUrl, serviceKey);
        
        // Manejar failovers si es necesario
        if (!result.healthy) {
          await handleFailover(server, result, supabaseUrl, serviceKey);
        }

        return result;
      } catch (error) {
        console.error(`Health check failed for server ${server.server_id}:`, error);
        
        healthResults.push({
          serverId: server.server_id,
          serverUrl: server.url,
          region: server.regions.display_name,
          healthy: false,
          responseTime: 0,
          error: error.message,
        });

        unhealthyCount++;
        return { healthy: false, error: error.message };
      }
    });

    // Esperar a que todos los health checks se completen
    await Promise.all(healthCheckPromises);

    // Limpiar sesiones expiradas
    await cleanupExpiredSessions(supabaseUrl, serviceKey);
    
    // Limpiar rate limits antiguos
    await cleanupOldRateLimits(supabaseUrl, serviceKey);

    const response = {
      success: true,
      timestamp: new Date(),
      summary: {
        totalServers: servers.length,
        healthyServers: healthyCount,
        unhealthyServers: unhealthyCount,
        healthPercentage: Math.round((healthyCount / servers.length) * 100),
      },
      details: healthResults,
      circuitBreaker: {
        openCircuits: healthResults.filter(r => !r.healthy).length,
        recoveryInProgress: healthyCount > unhealthyCount,
      },
    };

    return new Response(JSON.stringify(response), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('Health check error:', error);
    
    return new Response(JSON.stringify({
      error: 'Health check failed',
      message: error.message,
      timestamp: new Date(),
    }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});

async function performHealthCheck(server: any) {
  const startTime = Date.now();
  const timeout = 5000; // 5 segundos
  
  try {
    // Simular health check (en implementación real, hacer fetch al /health del servidor)
    const isHealthy = Math.random() > 0.1; // 90% de probabilidad de ser saludable
    const responseTime = 50 + Math.random() * 200; // Entre 50-250ms
    
    // Simular delay
    await new Promise(resolve => setTimeout(resolve, responseTime));
    
    const finalResponseTime = Date.now() - startTime;
    
    if (isHealthy) {
      return {
        healthy: true,
        responseTime: finalResponseTime,
        status: 'healthy',
        lastCheck: new Date().toISOString(),
      };
    } else {
      return {
        healthy: false,
        responseTime: finalResponseTime,
        status: 'unhealthy',
        error: 'Service unavailable',
        lastCheck: new Date().toISOString(),
      };
    }
  } catch (error) {
    const finalResponseTime = Date.now() - startTime;
    return {
      healthy: false,
      responseTime: finalResponseTime,
      status: 'error',
      error: error.message,
      lastCheck: new Date().toISOString(),
    };
  }
}

async function updateServerHealth(serverId: string, healthResult: any, supabaseUrl: string, serviceKey: string) {
  try {
    const updateData = {
      is_healthy: healthResult.healthy,
      response_time: healthResult.responseTime,
      last_health_check: healthResult.lastCheck,
      updated_at: new Date().toISOString(),
    };

    await fetch(`${supabaseUrl}/rest/v1/backend_servers?id=eq.${serverId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(updateData),
    });

    console.log(`Updated health status for server ${serverId}: ${healthResult.healthy}`);
  } catch (error) {
    console.error(`Failed to update health for server ${serverId}:`, error);
  }
}

async function handleCircuitBreaker(serverId: string, healthResult: any, supabaseUrl: string, serviceKey: string) {
  try {
    // Obtener estado actual del servidor
    const serverResponse = await fetch(
      `${supabaseUrl}/rest/v1/backend_servers?id=eq.${serverId}&select=failure_count,circuit_breaker_state`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const servers = await serverResponse.json();
    if (servers.length === 0) return;
    
    const server = servers[0];
    let newState = 'closed';
    let newFailureCount = server.failure_count || 0;

    if (healthResult.healthy) {
      // Reset failure count on success
      newFailureCount = 0;
      newState = 'closed';
    } else {
      // Increment failure count on failure
      newFailureCount++;
      if (newFailureCount >= 5) {
        newState = 'open'; // Abrir circuit breaker después de 5 fallos
      } else {
        newState = 'half-open'; // Half-open si está entre 3-4 fallos
      }
    }

    await fetch(`${supabaseUrl}/rest/v1/backend_servers?id=eq.${serverId}`, {
      method: 'PATCH',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        failure_count: newFailureCount,
        circuit_breaker_state: newState,
        last_failure: healthResult.healthy ? null : healthResult.lastCheck,
      }),
    });

    console.log(`Circuit breaker state for server ${serverId}: ${newState}`);
  } catch (error) {
    console.error(`Failed to update circuit breaker for server ${serverId}:`, error);
  }
}

async function handleFailover(server: any, healthResult: any, supabaseUrl: string, serviceKey: string) {
  try {
    if (!healthResult.healthy) {
      // Crear evento de failover
      const failoverEvent = {
        region_id: server.region_id,
        failed_server_id: server.id,
        event_type: 'server_failure',
        status: 'active',
        reason: healthResult.error || 'Health check failed',
        start_time: new Date().toISOString(),
      };

      await fetch(`${supabaseUrl}/rest/v1/failover_events`, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(failoverEvent),
      });

      // Intentar redistribuir carga a otros servidores de la región
      await redistributeTraffic(server.region_id, server.id, supabaseUrl, serviceKey);

      console.log(`Failover initiated for server ${server.server_id} in region ${server.region_id}`);
    }
  } catch (error) {
    console.error(`Failed to handle failover for server ${server.server_id}:`, error);
  }
}

async function redistributeTraffic(regionId: string, failedServerId: string, supabaseUrl: string, serviceKey: string) {
  try {
    // Obtener otros servidores saludables de la región
    const serversResponse = await fetch(
      `${supabaseUrl}/rest/v1/backend_servers?region_id=eq.${regionId}&id=neq.${failedServerId}&is_healthy=eq.true&select=id,server_id,weight`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const healthyServers = await serversResponse.json();
    
    if (healthyServers.length > 0) {
      // Redistribuir aumentando temporalmente los weights
      const increaseFactor = 1.5;
      const updatePromises = healthyServers.map((server: any) =>
        fetch(`${supabaseUrl}/rest/v1/backend_servers?id=eq.${server.id}`, {
          method: 'PATCH',
          headers: {
            'Authorization': `Bearer ${serviceKey}`,
            'apikey': serviceKey,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            weight: Math.round(server.weight * increaseFactor),
          }),
        })
      );

      await Promise.all(updatePromises);
      
      // Revertir pesos después de 5 minutos
      setTimeout(async () => {
        const revertPromises = healthyServers.map((server: any) =>
          fetch(`${supabaseUrl}/rest/v1/backend_servers?id=eq.${server.id}`, {
            method: 'PATCH',
            headers: {
              'Authorization': `Bearer ${serviceKey}`,
              'apikey': serviceKey,
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              weight: Math.round(server.weight / increaseFactor),
            }),
          })
        );
        
        await Promise.all(revertPromises);
        console.log('Weights restored after redistribution period');
      }, 300000); // 5 minutos

      console.log(`Traffic redistributed to ${healthyServers.length} servers in region ${regionId}`);
    }
  } catch (error) {
    console.error(`Failed to redistribute traffic in region ${regionId}:`, error);
  }
}

async function cleanupExpiredSessions(supabaseUrl: string, serviceKey: string) {
  try {
    const now = new Date().toISOString();
    
    const result = await fetch(
      `${supabaseUrl}/rest/v1/active_sessions?expires_at=lt.${now}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    if (result.ok) {
      console.log('Cleaned up expired sessions');
    }
  } catch (error) {
    console.error('Failed to cleanup expired sessions:', error);
  }
}

async function cleanupOldRateLimits(supabaseUrl: string, serviceKey: string) {
  try {
    const oneHourAgo = new Date(Date.now() - 3600000).toISOString();
    
    const result = await fetch(
      `${supabaseUrl}/rest/v1/rate_limits?window_start=lt.${oneHourAgo}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    if (result.ok) {
      console.log('Cleaned up old rate limit records');
    }
  } catch (error) {
    console.error('Failed to cleanup old rate limits:', error);
  }
}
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
    console.log('🔄 Starting automated health check...');
    console.log('⏰ Cron job triggered at:', new Date().toISOString());

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    // Llamar a la función de health checker
    const healthCheckResponse = await fetch(`${supabaseUrl}/functions/v1/health-checker`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        triggeredBy: 'cron',
        timestamp: new Date().toISOString(),
        automated: true,
      }),
    });

    const healthResult = await healthCheckResponse.json();

    // Actualizar métricas globales
    await updateGlobalMetrics(supabaseUrl, serviceKey);

    // Limpiar datos antiguos
    await cleanupOldData(supabaseUrl, serviceKey);

    // Verificar necesidad de alertas
    await checkForAlerts(healthResult, supabaseUrl, serviceKey);

    // Registrar ejecución del cron
    await logCronExecution('health_check', healthResult, supabaseUrl, serviceKey);

    console.log('✅ Automated health check completed');

    return new Response(JSON.stringify({
      success: true,
      message: 'Automated health check completed successfully',
      timestamp: new Date().toISOString(),
      healthResult,
      automatedExecution: true,
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });

  } catch (error) {
    console.error('❌ Automated health check failed:', error);

    // Intentar registrar el error
    try {
      const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
      const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
      
      await logCronExecution('health_check', { error: error.message, success: false }, supabaseUrl, serviceKey);
    } catch (logError) {
      console.error('Failed to log cron execution error:', logError);
    }

    return new Response(JSON.stringify({
      success: false,
      error: 'Automated health check failed',
      message: error.message,
      timestamp: new Date().toISOString(),
    }), {
      status: 500,
      headers: corsHeaders,
    });
  }
});

async function updateGlobalMetrics(supabaseUrl: string, serviceKey: string) {
  try {
    // Obtener estado actual de todos los servidores
    const serversResponse = await fetch(
      `${supabaseUrl}/rest/v1/backend_servers?select=*,regions(name)&is_active=eq.true`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const servers = await serversResponse.json();
    const healthyServers = servers.filter((s: any) => s.is_healthy && s.circuit_breaker_state !== 'open').length;
    const totalServers = servers.length;

    // Calcular métricas agregadas
    const avgResponseTime = healthyServers > 0 ?
      servers
        .filter((s: any) => s.is_healthy)
        .reduce((sum: number, s: any) => sum + s.response_time, 0) / healthyServers : 0;

    const circuitBreakerStates = {
      open: servers.filter((s: any) => s.circuit_breaker_state === 'open').length,
      halfOpen: servers.filter((s: any) => s.circuit_breaker_state === 'half-open').length,
      closed: servers.filter((s: any) => s.circuit_breaker_state === 'closed').length,
    };

    // Obtener request history para calcular métricas
    const oneMinuteAgo = new Date(Date.now() - 60000).toISOString();
    const requestsResponse = await fetch(
      `${supabaseUrl}/rest/v1/request_history?timestamp=gte.${oneMinuteAgo}&select=*`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const requests = await requestsResponse.json();
    const totalRequests = requests.length;
    const successfulRequests = requests.filter((r: any) => r.status_code < 400).length;
    const errorRate = totalRequests > 0 ? ((totalRequests - successfulRequests) / totalRequests) * 100 : 0;

    // Insertar nueva métrica global
    await fetch(`${supabaseUrl}/rest/v1/realtime_metrics`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        total_requests: totalRequests,
        active_connections: healthyServers * Math.floor(Math.random() * 10), // Simulado
        requests_per_second: totalRequests / 60,
        avg_response_time: Math.round(avgResponseTime),
        error_rate: Math.round(errorRate * 100) / 100,
        healthy_servers: healthyServers,
        unhealthy_servers: totalServers - healthyServers,
      }),
    });

    console.log(`Updated global metrics: ${healthyServers}/${totalServers} servers healthy`);

  } catch (error) {
    console.error('Failed to update global metrics:', error);
  }
}

async function cleanupOldData(supabaseUrl: string, serviceKey: string) {
  try {
    const now = new Date();
    const oneDayAgo = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
    const oneWeekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000).toISOString();

    // Limpiar request history antiguos (más de 24 horas)
    const requestCleanupResponse = await fetch(
      `${supabaseUrl}/rest/v1/request_history?timestamp=lt.${oneDayAgo}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    // Limpiar métricas antiguas (más de 7 días)
    const metricsCleanupResponse = await fetch(
      `${supabaseUrl}/rest/v1/realtime_metrics?timestamp=lt.${oneWeekAgo}`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    // Limpiar eventos de failover antiguos (más de 30 días)
    const thirtyDaysAgo = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000).toISOString();
    const failoverCleanupResponse = await fetch(
      `${supabaseUrl}/rest/v1/failover_events?start_time=lt.${thirtyDaysAgo}&status=eq.completed`,
      {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    console.log('Data cleanup completed');
    
  } catch (error) {
    console.error('Failed to cleanup old data:', error);
  }
}

async function checkForAlerts(healthResult: any, supabaseUrl: string, serviceKey: string) {
  try {
    if (!healthResult.success) {
      console.error('Health check failed, no alerts system implemented yet');
      return;
    }

    const { summary, details } = healthResult;
    
    // Alertas de salud crítica
    if (summary.healthPercentage < 50) {
      console.warn(`🚨 CRITICAL ALERT: Only ${summary.healthyServers}/${summary.totalServers} servers healthy (${summary.healthPercentage}%)`);
      
      // En una implementación real, aquí se enviarían notificaciones
      // Por ejemplo, email, Slack, etc.
    }

    // Alertas de servidores con circuit breaker abierto
    const openCircuits = details.filter((detail: any) => detail.error && detail.error.includes('Service unavailable')).length;
    if (openCircuits > summary.totalServers * 0.3) {
      console.warn(`⚠️ WARNING: ${openCircuits} servers have circuit breakers open`);
    }

    // Alertas de tiempo de respuesta alto
    const slowServers = details.filter((detail: any) => detail.responseTime > 500).length;
    if (slowServers > summary.totalServers * 0.2) {
      console.warn(`🐌 WARNING: ${slowServers} servers have high response times (>500ms)`);
    }

    // Alertas de failovers frecuentes
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 3600000).toISOString();
    
    const recentFailoversResponse = await fetch(
      `${supabaseUrl}/rest/v1/failover_events?start_time=gte.${oneHourAgo}&select=id`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    const recentFailovers = await recentFailoversResponse.json();
    if (recentFailovers.length > 5) {
      console.warn(`🔄 WARNING: ${recentFailovers.length} failovers in the last hour`);
    }

  } catch (error) {
    console.error('Failed to check for alerts:', error);
  }
}

async function logCronExecution(type: string, result: any, supabaseUrl: string, serviceKey: string) {
  try {
    // Crear tabla para logs de cron si no existe
    const logEntry = {
      cron_type: type,
      success: result.success || false,
      execution_time: new Date().toISOString(),
      result: JSON.stringify(result),
      triggered_by: 'automated',
    };

    // En una implementación real, insertaríamos en una tabla de logs
    console.log(`Cron execution logged: ${type} at ${logEntry.execution_time}`);
    
  } catch (error) {
    console.error('Failed to log cron execution:', error);
  }
}
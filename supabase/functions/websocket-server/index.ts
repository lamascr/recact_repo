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

  // En una implementación real, aquí manejaríamos WebSocket connections
  // Para ahora, simulamos la funcionalidad con polling
  
  try {
    const url = new URL(req.url);
    const path = url.pathname;
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    if (path === '/ws' && req.headers.get('upgrade') === 'websocket') {
      // Manejar WebSocket connection
      const { socket, response } = Deno.upgradeWebSocket(req);
      
      socket.onopen = () => {
        console.log('WebSocket connection established');
        socket.send(JSON.stringify({
          type: 'connection_established',
          message: 'Connected to load balancer metrics',
          timestamp: new Date().toISOString(),
        }));
      };

      socket.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data);
          
          switch (data.type) {
            case 'subscribe_metrics':
              socket.send(JSON.stringify({
                type: 'subscription_confirmed',
                message: 'Subscribed to real-time metrics',
                timestamp: new Date().toISOString(),
              }));
              
              // Iniciar envío de métricas cada 5 segundos
              const metricsInterval = setInterval(async () => {
                try {
                  const metrics = await getLatestMetrics(supabaseUrl, serviceKey);
                  if (socket.readyState === WebSocket.OPEN) {
                    socket.send(JSON.stringify({
                      type: 'realtime_metrics',
                      data: metrics,
                      timestamp: new Date().toISOString(),
                    }));
                  }
                } catch (error) {
                  console.error('Error sending metrics:', error);
                  if (socket.readyState === WebSocket.OPEN) {
                    socket.send(JSON.stringify({
                      type: 'error',
                      message: 'Failed to get metrics',
                      timestamp: new Date().toISOString(),
                    }));
                  }
                }
              }, 5000);

              socket.addEventListener('close', () => {
                clearInterval(metricsInterval);
              });

              break;

            case 'ping':
              socket.send(JSON.stringify({
                type: 'pong',
                timestamp: new Date().toISOString(),
              }));
              break;

            default:
              socket.send(JSON.stringify({
                type: 'error',
                message: 'Unknown message type',
                timestamp: new Date().toISOString(),
              }));
          }
        } catch (error) {
          socket.send(JSON.stringify({
            type: 'error',
            message: 'Invalid message format',
            timestamp: new Date().toISOString(),
          }));
        }
      };

      socket.onclose = () => {
        console.log('WebSocket connection closed');
      };

      socket.onerror = (error) => {
        console.error('WebSocket error:', error);
      };

      return response;

    } else if (path === '/health' && req.method === 'GET') {
      // Health check del WebSocket server
      return new Response(JSON.stringify({
        status: 'healthy',
        timestamp: new Date().toISOString(),
        uptime: process.uptime ? process.uptime() : 'unknown',
        connections: 'simulated',
        version: '1.0.0',
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });

    } else {
      return new Response(JSON.stringify({
        error: 'WebSocket endpoint not found',
        availablePaths: [
          '/ws - WebSocket connection endpoint',
          '/health - Health check'
        ],
        timestamp: new Date().toISOString(),
      }), {
        status: 404,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      });
    }

  } catch (error) {
    console.error('WebSocket server error:', error);
    
    return new Response(JSON.stringify({
      error: 'WebSocket server error',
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

async function getLatestMetrics(supabaseUrl: string, serviceKey: string) {
  try {
    const now = new Date();
    const oneMinuteAgo = new Date(now.getTime() - 60000).toISOString();

    // Obtener métricas recientes
    const metricsResponse = await fetch(
      `${supabaseUrl}/rest/v1/realtime_metrics?timestamp=gte.${oneMinuteAgo}&order=timestamp.desc&limit=1`,
      {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      }
    );

    // Obtener estado de servidores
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
    const servers = await serversResponse.json();

    const currentMetrics = metrics.length > 0 ? metrics[0] : null;
    const healthyServers = servers.filter((s: any) => s.is_healthy && s.circuit_breaker_state !== 'open').length;
    const totalServers = servers.length;

    return {
      totalRequests: currentMetrics?.total_requests || 0,
      activeConnections: currentMetrics?.active_connections || healthyServers * 5,
      requestsPerSecond: currentMetrics?.requests_per_second || 0,
      avgResponseTime: Math.round(currentMetrics?.avg_response_time || 150),
      errorRate: Math.round((currentMetrics?.error_rate || 1) * 100) / 100,
      healthyServers,
      unhealthyServers: totalServers - healthyServers,
      serverDistribution: servers.reduce((acc: any, server: any) => {
        const regionName = server.regions.name;
        acc[regionName] = (acc[regionName] || 0) + 1;
        return acc;
      }, {}),
      circuitBreakerStatus: {
        open: servers.filter((s: any) => s.circuit_breaker_state === 'open').length,
        halfOpen: servers.filter((s: any) => s.circuit_breaker_state === 'half-open').length,
        closed: servers.filter((s: any) => s.circuit_breaker_state === 'closed').length,
      },
      lastUpdate: now.toISOString(),
    };

  } catch (error) {
    console.error('Error fetching latest metrics:', error);
    throw error;
  }
}
Deno.serve(async (req) => {
  const corsHeaders = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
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
    
    // Obtener headers
    const algorithm = req.headers.get('X-Algorithm') || 'weighted_round_robin';
    const clientIp = req.headers.get('X-Client-IP') || 
                    req.headers.get('x-forwarded-for')?.split(',')[0] || 
                    '127.0.0.1';
    
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    
    console.log(`Load balancer request: ${algorithm} from ${clientIp}`);

    // Simple routing based on path
    if (path === '/health' || path === '/') {
      return new Response(JSON.stringify({
        status: 'healthy',
        message: 'Load balancer proxy is running',
        algorithm,
        clientIp,
        timestamp: new Date().toISOString(),
        features: [
          'round_robin',
          'weighted_round_robin', 
          'least_connections',
          'least_response_time',
          'geo_based',
          'ip_hash'
        ]
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (path === '/regions') {
      // Get regions from database
      const regionsResponse = await fetch(`${supabaseUrl}/rest/v1/regions?select=*`, {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      });

      const regions = await regionsResponse.json();

      return new Response(JSON.stringify({
        regions: regions.reduce((acc: any, region: any) => {
          acc[region.name] = {
            name: region.display_name,
            location: region.location,
            coordinates: region.coordinates,
            timezone: region.timezone,
            isActive: region.is_active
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
        timestamp: new Date().toISOString()
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    if (path === '/test') {
      // Test endpoint for algorithm testing
      const serversResponse = await fetch(`${supabaseUrl}/rest/v1/backend_servers?select=*,regions(name,display_name)&is_healthy=eq.true`, {
        headers: {
          'Authorization': `Bearer ${serviceKey}`,
          'apikey': serviceKey,
        },
      });

      const servers = await serversResponse.json();
      
      // Simple server selection based on algorithm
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
          selectedServer = servers.reduce((min: any, server: any) => 
            (server.active_connections || 0) < (min.active_connections || 0) ? server : min
          );
          break;
          
        case 'geo_based':
          // Simple geo-based logic based on IP
          if (clientIp.startsWith('192.168.') || clientIp.startsWith('10.') || clientIp.startsWith('172.')) {
            selectedServer = servers.find((s: any) => s.regions.name === 'us_east') || servers[0];
          } else {
            selectedServer = servers.find((s: any) => s.regions.name === 'europe') || servers[0];
          }
          break;
          
        default:
          selectedServer = servers[Math.floor(Math.random() * servers.length)];
      }

      return new Response(JSON.stringify({
        success: true,
        algorithm,
        clientIp,
        selectedServer: selectedServer ? {
          id: selectedServer.server_id,
          url: selectedServer.url,
          region: selectedServer.regions.display_name,
          weight: selectedServer.weight,
          responseTime: selectedServer.response_time,
        } : null,
        healthyServers: servers.length,
        timestamp: new Date().toISOString()
      }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // Default: return available endpoints
    return new Response(JSON.stringify({
      error: 'Endpoint not found',
      message: `Available paths: /health, /regions, /test`,
      timestamp: new Date().toISOString()
    }), {
      status: 404,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Load balancer error:', error);
    
    return new Response(JSON.stringify({
      error: 'Load balancer error',
      message: error.message,
      timestamp: new Date().toISOString()
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});
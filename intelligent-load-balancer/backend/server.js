// Servidor simplificado de Load Balancing sin dependencias externas
const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');

// Configuración básica del sistema
const config = {
  port: 3001,
  regions: {
    us_east: {
      name: 'US East',
      location: 'Virginia, USA',
      servers: [
        { id: 'us-east-1', url: 'https://api.example.com/us-east', weight: 100, health: true, responseTime: 120 },
        { id: 'us-east-2', url: 'https://backup1.example.com/us-east', weight: 80, health: true, responseTime: 150 }
      ]
    },
    us_west: {
      name: 'US West',
      location: 'California, USA',
      servers: [
        { id: 'us-west-1', url: 'https://api.example.com/us-west', weight: 90, health: true, responseTime: 130 },
        { id: 'us-west-2', url: 'https://backup2.example.com/us-west', weight: 70, health: true, responseTime: 140 }
      ]
    },
    europe: {
      name: 'Europe',
      location: 'Frankfurt, Germany',
      servers: [
        { id: 'eu-1', url: 'https://api.example.com/europe', weight: 85, health: true, responseTime: 180 },
        { id: 'eu-2', url: 'https://backup3.example.com/europe', weight: 65, health: true, responseTime: 200 }
      ]
    },
    asia: {
      name: 'Asia Pacific',
      location: 'Singapore',
      servers: [
        { id: 'asia-1', url: 'https://api.example.com/asia', weight: 75, health: true, responseTime: 250 },
        { id: 'asia-2', url: 'https://backup4.example.com/asia', weight: 55, health: true, responseTime: 280 }
      ]
    }
  },
  algorithms: {
    ROUND_ROBIN: 'round_robin',
    WEIGHTED_ROUND_ROBIN: 'weighted_round_robin',
    LEAST_CONNECTIONS: 'least_connections',
    GEO_BASED: 'geo_based',
    LEAST_RESPONSE_TIME: 'least_response_time'
  }
};

// Variables de estado en memoria
let healthMetrics = {
  overall: {
    totalRegions: 4,
    totalServers: 8,
    healthyServers: 8,
    unhealthyServers: 0,
    avgResponseTime: 165
  },
  regions: {},
  lastUpdate: new Date()
};

let realtimeMetrics = {
  totalRequests: 0,
  activeConnections: 0,
  requestsPerSecond: 0,
  avgResponseTime: 165,
  errorRate: 0.5,
  lastUpdate: new Date()
};

let requestCount = 0;
const requestHistory = [];

// Funciones de utilidad
function log(message) {
  const timestamp = new Date().toISOString();
  console.log(`[${timestamp}] ${message}`);
}

function getHealthyServers(region) {
  return region.servers.filter(s => s.health);
}

function selectServerWeightedRoundRobin(region) {
  const healthyServers = getHealthyServers(region);
  if (healthyServers.length === 0) return null;

  // Crear pool ponderado
  const pool = [];
  healthyServers.forEach(server => {
    const weight = server.weight || 1;
    for (let i = 0; i < weight; i++) {
      pool.push(server);
    }
  });

  // Round robin sobre el pool
  const server = pool[requestCount % pool.length];
  return server;
}

function selectServerLeastConnections(region) {
  const healthyServers = getHealthyServers(region);
  if (healthyServers.length === 0) return null;

  let minConnections = Infinity;
  let selectedServer = healthyServers[0];

  for (const server of healthyServers) {
    const connections = server.activeConnections || Math.floor(Math.random() * 10);
    if (connections < minConnections) {
      minConnections = connections;
      selectedServer = server;
    }
  }

  return selectedServer;
}

function selectServerLeastResponseTime(region) {
  const healthyServers = getHealthyServers(region);
  if (healthyServers.length === 0) return null;

  let minResponseTime = Infinity;
  let selectedServer = healthyServers[0];

  for (const server of healthyServers) {
    const responseTime = server.responseTime || 1000;
    if (responseTime < minResponseTime) {
      minResponseTime = responseTime;
      selectedServer = server;
    }
  }

  return selectedServer;
}

function selectServerRoundRobin(region) {
  const healthyServers = getHealthyServers(region);
  if (healthyServers.length === 0) return null;

  return healthyServers[requestCount % healthyServers.length];
}

function getBestRegion() {
  let bestRegion = null;
  let minResponseTime = Infinity;

  for (const [key, region] of Object.entries(config.regions)) {
    const avgResponseTime = region.servers
      .filter(s => s.health)
      .reduce((sum, s) => sum + s.responseTime, 0) / region.servers.filter(s => s.health).length;

    if (avgResponseTime < minResponseTime) {
      minResponseTime = avgResponseTime;
      bestRegion = region;
    }
  }

  return bestRegion;
}

function updateMetrics() {
  // Actualizar métricas en tiempo real
  const now = Date.now();
  const oneMinuteAgo = now - 60000;
  
  // Filtrar requests del último minuto
  const recentRequests = requestHistory.filter(req => req.timestamp > oneMinuteAgo);
  realtimeMetrics.requestsPerSecond = recentRequests.length / 60;
  
  // Calcular promedio de tiempo de respuesta
  if (recentRequests.length > 0) {
    const totalResponseTime = recentRequests.reduce((sum, req) => sum + req.responseTime, 0);
    realtimeMetrics.avgResponseTime = totalResponseTime / recentRequests.length;
  }

  // Calcular tasa de error
  const errorRequests = recentRequests.filter(req => req.status >= 400);
  realtimeMetrics.errorRate = recentRequests.length > 0 
    ? (errorRequests.length / recentRequests.length) * 100 
    : 0;

  realtimeMetrics.lastUpdate = new Date();

  // Actualizar health metrics
  healthMetrics.overall.totalServers = Object.values(config.regions)
    .reduce((sum, region) => sum + region.servers.length, 0);
  
  healthMetrics.overall.healthyServers = Object.values(config.regions)
    .reduce((sum, region) => sum + region.servers.filter(s => s.health).length, 0);
  
  healthMetrics.overall.unhealthyServers = healthMetrics.overall.totalServers - healthMetrics.overall.healthyServers;

  // Actualizar métricas por región
  for (const [key, region] of Object.entries(config.regions)) {
    const healthyCount = region.servers.filter(s => s.health).length;
    const totalCount = region.servers.length;
    const avgResponseTime = region.servers
      .filter(s => s.health)
      .reduce((sum, s) => sum + s.responseTime, 0) / Math.max(1, healthyCount);

    healthMetrics.regions[key] = {
      name: region.name,
      servers: region.servers.map(s => ({
        id: s.id,
        health: s.health,
        responseTime: s.responseTime,
        available: s.health,
        weight: s.weight
      })),
      healthyServers: healthyCount,
      totalServers: totalCount,
      avgResponseTime: Math.round(avgResponseTime),
      lastUpdate: new Date()
    };
  }

  healthMetrics.lastUpdate = new Date();
}

// Servidor HTTP
const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  
  // Configurar headers CORS
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization, X-Client-IP, X-Algorithm');
  
  // Manejar preflight requests
  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  const startTime = Date.now();
  realtimeMetrics.totalRequests++;
  requestCount++;

  try {
    if (pathname === '/health') {
      // Health check principal
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        status: 'healthy',
        timestamp: new Date(),
        components: {
          healthChecker: 'active',
          loadBalancer: 'active',
          rateLimiter: 'active'
        },
        metrics: realtimeMetrics
      }));

    } else if (pathname === '/api/regions') {
      // Obtener configuración de regiones
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        regions: config.regions,
        algorithms: config.algorithms
      }));

    } else if (pathname === '/api/health-metrics') {
      // Métricas de health
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(healthMetrics));

    } else if (pathname === '/api/realtime-metrics') {
      // Métricas en tiempo real
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(realtimeMetrics));

    } else if (pathname === '/api/failover-history') {
      // Historial de failover (simulado)
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        active: [],
        history: [
          {
            id: 'failover_1',
            regionName: 'us_east',
            failedServerId: 'us-east-1',
            reason: 'health_check_failed',
            startTime: new Date(Date.now() - 3600000),
            endTime: new Date(Date.now() - 3500000),
            duration: 100000,
            status: 'completed',
            steps: [
              { type: 'redistribute_local', status: 'completed' },
              { type: 'alert_no_fallback', status: 'completed' }
            ]
          }
        ],
        summary: {
          total: 1,
          completed: 1,
          failed: 0,
          avgDuration: 100000
        }
      }));

    } else if (pathname === '/api/session-stats') {
      // Estadísticas de sesión
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        totalSessions: 1250,
        activeSessions: 340,
        expiredSessions: 45,
        regions: {
          us_east: 420,
          us_west: 380,
          europe: 280,
          asia: 170
        },
        avgLifetime: 1800000
      }));

    } else if (pathname === '/api/rate-limit-stats') {
      // Estadísticas de rate limiting
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        metrics: {
          totalRequests: realtimeMetrics.totalRequests,
          allowedRequests: Math.floor(realtimeMetrics.totalRequests * 0.95),
          rateLimitedRequests: Math.floor(realtimeMetrics.totalRequests * 0.04),
          blockedRequests: Math.floor(realtimeMetrics.totalRequests * 0.01)
        },
        global: {
          totalRegions: 4,
          activeRegions: 4,
          totalUniqueClients: 1250,
          totalEndpoints: 15,
          blockedClients: 5
        },
        regions: {
          us_east: {
            region: 'us_east',
            totalRequests: 3200,
            uniqueClients: 450,
            avgRequestsPerClient: 7.1,
            endpoints: { '/api': 2800, '/health': 400 }
          },
          us_west: {
            region: 'us_west',
            totalRequests: 2800,
            uniqueClients: 380,
            avgRequestsPerClient: 7.4,
            endpoints: { '/api': 2400, '/health': 400 }
          },
          europe: {
            region: 'europe',
            totalRequests: 2100,
            uniqueClients: 280,
            avgRequestsPerClient: 7.5,
            endpoints: { '/api': 1800, '/health': 300 }
          },
          asia: {
            region: 'asia',
            totalRequests: 1400,
            uniqueClients: 180,
            avgRequestsPerClient: 7.8,
            endpoints: { '/api': 1200, '/health': 200 }
          }
        }
      }));

    } else if (pathname === '/api/proxy' && req.method === 'GET') {
      // Endpoint principal de load balancing
      const algorithm = req.headers['x-algorithm'] || config.algorithms.WEIGHTED_ROUND_ROBIN;
      const clientIp = req.headers['x-client-ip'] || '127.0.0.1';
      
      // Seleccionar región (simulando geo-based)
      const targetRegion = getBestRegion();
      
      // Seleccionar servidor basado en algoritmo
      let selectedServer = null;
      switch (algorithm) {
        case config.algorithms.WEIGHTED_ROUND_ROBIN:
          selectedServer = selectServerWeightedRoundRobin(targetRegion);
          break;
        case config.algorithms.LEAST_CONNECTIONS:
          selectedServer = selectServerLeastConnections(targetRegion);
          break;
        case config.algorithms.LEAST_RESPONSE_TIME:
          selectedServer = selectServerLeastResponseTime(targetRegion);
          break;
        case config.algorithms.ROUND_ROBIN:
          selectedServer = selectServerRoundRobin(targetRegion);
          break;
        default:
          selectedServer = selectServerWeightedRoundRobin(targetRegion);
      }

      const responseTime = Date.now() - startTime;
      
      // Simular variación en tiempo de respuesta
      selectedServer.responseTime = 100 + Math.random() * 200;
      
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({
        success: true,
        data: {
          message: 'Proxy request processed successfully',
          url: selectedServer.url,
          method: req.method
        },
        timestamp: new Date(),
        loadBalancer: {
          algorithm,
          selectedServer: selectedServer.id,
          region: targetRegion.name,
          responseTime,
          sessionAffinity: Math.random() > 0.5
        }
      }));

    } else if (pathname === '/api/test-algorithm' && req.method === 'POST') {
      // Test de algoritmos
      let body = '';
      req.on('data', chunk => {
        body += chunk.toString();
      });
      req.on('end', () => {
        try {
          const data = JSON.parse(body);
          const { algorithm, clientIp = '127.0.0.1' } = data;
          
          const targetRegion = config.regions.us_east;
          let selectedServer = null;
          
          switch (algorithm) {
            case config.algorithms.WEIGHTED_ROUND_ROBIN:
              selectedServer = selectServerWeightedRoundRobin(targetRegion);
              break;
            case config.algorithms.LEAST_CONNECTIONS:
              selectedServer = selectServerLeastConnections(targetRegion);
              break;
            case config.algorithms.LEAST_RESPONSE_TIME:
              selectedServer = selectServerLeastResponseTime(targetRegion);
              break;
            case config.algorithms.ROUND_ROBIN:
              selectedServer = selectServerRoundRobin(targetRegion);
              break;
            default:
              selectedServer = selectServerWeightedRoundRobin(targetRegion);
          }
          
          res.writeHead(200, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            algorithm,
            selectedServer,
            healthyServers: getHealthyServers(targetRegion).length
          }));
        } catch (error) {
          res.writeHead(400, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify({
            error: 'Algorithm test failed',
            message: error.message
          }));
        }
      });
      return;

    } else {
      // Ruta no encontrada
      res.writeHead(404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ error: 'Not found' }));
    }

    // Registrar request para métricas
    const responseTime = Date.now() - startTime;
    requestHistory.push({
      timestamp: Date.now(),
      responseTime,
      status: 200,
      pathname
    });

    // Mantener solo los últimos 1000 requests
    if (requestHistory.length > 1000) {
      requestHistory.splice(0, requestHistory.length - 1000);
    }

  } catch (error) {
    log(`Error processing request: ${error.message}`);
    res.writeHead(500, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ error: 'Internal server error' }));
  }
});

// Iniciar servidor
server.listen(config.port, () => {
  log(`🚀 Load Balancer iniciado en puerto ${config.port}`);
  log(`📡 Servidor disponible en http://localhost:${config.port}`);
  log(`🏥 Health check en http://localhost:${config.port}/health`);
  log(`🔄 API de Load Balancing en http://localhost:${config.port}/api/proxy`);
});

// Actualizar métricas cada 5 segundos
setInterval(() => {
  updateMetrics();
}, 5000);

// Simular variaciones en el tiempo de respuesta
setInterval(() => {
  Object.values(config.regions).forEach(region => {
    region.servers.forEach(server => {
      // Pequeñas variaciones aleatorias
      server.responseTime += (Math.random() - 0.5) * 20;
      server.responseTime = Math.max(50, Math.min(500, server.responseTime));
    });
  });
}, 10000);

// Manejo graceful de shutdown
process.on('SIGTERM', () => {
  log('🛑 Cerrando servidor...');
  server.close(() => {
    log('✅ Servidor cerrado correctamente');
    process.exit(0);
  });
});

process.on('SIGINT', () => {
  log('🛑 Cerrando servidor...');
  server.close(() => {
    log('✅ Servidor cerrado correctamente');
    process.exit(0);
  });
});

log('💡 Load Balancer inteligente iniciado - Sistema simulado para demostración');
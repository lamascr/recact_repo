// Configuración del sistema de load balancing
export const config = {
  port: process.env.PORT || 3001,
  
  // Configuración de regiones
  regions: {
    us_east: {
      name: 'US East',
      location: 'Virginia, USA',
      coordinates: { lat: 38.9072, lng: -77.0369 },
      servers: [
        { id: 'us-east-1', url: 'https://api.example.com/us-east', weight: 100, health: true },
        { id: 'us-east-2', url: 'https://backup1.example.com/us-east', weight: 80, health: true }
      ]
    },
    us_west: {
      name: 'US West',
      location: 'California, USA',
      coordinates: { lat: 37.7749, lng: -122.4194 },
      servers: [
        { id: 'us-west-1', url: 'https://api.example.com/us-west', weight: 90, health: true },
        { id: 'us-west-2', url: 'https://backup2.example.com/us-west', weight: 70, health: true }
      ]
    },
    europe: {
      name: 'Europe',
      location: 'Frankfurt, Germany',
      coordinates: { lat: 50.1109, lng: 8.6821 },
      servers: [
        { id: 'eu-1', url: 'https://api.example.com/europe', weight: 85, health: true },
        { id: 'eu-2', url: 'https://backup3.example.com/europe', weight: 65, health: true }
      ]
    },
    asia: {
      name: 'Asia Pacific',
      location: 'Singapore',
      coordinates: { lat: 1.3521, lng: 103.8198 },
      servers: [
        { id: 'asia-1', url: 'https://api.example.com/asia', weight: 75, health: true },
        { id: 'asia-2', url: 'https://backup4.example.com/asia', weight: 55, health: true }
      ]
    }
  },

  // Algoritmos de balanceamiento
  algorithms: {
    LEAST_CONNECTIONS: 'least_connections',
    WEIGHTED_ROUND_ROBIN: 'weighted_round_robin',
    GEO_BASED: 'geo_based',
    ROUND_ROBIN: 'round_robin',
    IP_HASH: 'ip_hash',
    LEAST_RESPONSE_TIME: 'least_response_time'
  },

  // Configuración de health checks
  healthCheck: {
    interval: 30000, // 30 segundos
    timeout: 5000,   // 5 segundos
    retryCount: 3,
    endpoint: '/health'
  },

  // Configuración de rate limiting por región
  rateLimit: {
    us_east: { requests: 1000, window: 60000 },  // 1000 req/min
    us_west: { requests: 800, window: 60000 },   // 800 req/min
    europe: { requests: 900, window: 60000 },    // 900 req/min
    asia: { requests: 600, window: 60000 }       // 600 req/min
  },

  // Configuración de failover
  failover: {
    enabled: true,
    maxRetries: 3,
    retryDelay: 1000, // 1 segundo
    circuitBreakerThreshold: 5 // número de fallos consecutivos
  },

  // Configuración de sesión
  session: {
    affinity: true,
    ttl: 3600000, // 1 hora
    stickiness: 'cookie'
  }
};
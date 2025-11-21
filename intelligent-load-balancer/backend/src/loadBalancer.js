import { config } from './config.js';
import geoip from 'geoip-lite';

/**
 * Clase base para algoritmos de load balancing
 */
export class LoadBalancer {
  constructor(region) {
    this.region = region;
    this.servers = region.servers.filter(s => s.health);
    this.currentIndex = 0;
  }

  getNextServer() {
    throw new Error('Método debe ser implementado por la subclase');
  }

  updateServerHealth(serverId, isHealthy) {
    const server = this.servers.find(s => s.id === serverId);
    if (server) {
      server.health = isHealthy;
      if (!isHealthy) {
        console.log(`⚠️ Servidor ${serverId} marcado como no saludable`);
      }
    }
  }

  getHealthyServers() {
    return this.servers.filter(s => s.health);
  }
}

/**
 * Algoritmo Round Robin simple
 */
export class RoundRobinBalancer extends LoadBalancer {
  getNextServer() {
    const healthyServers = this.getHealthyServers();
    if (healthyServers.length === 0) {
      throw new Error('No hay servidores saludables disponibles');
    }

    const server = healthyServers[this.currentIndex % healthyServers.length];
    this.currentIndex++;
    return server;
  }
}

/**
 * Algoritmo Weighted Round Robin
 */
export class WeightedRoundRobinBalancer extends LoadBalancer {
  constructor(region) {
    super(region);
    this.weightedPool = this.buildWeightedPool();
    this.currentIndex = 0;
  }

  buildWeightedPool() {
    const pool = [];
    this.servers.forEach(server => {
      const weight = server.weight || 1;
      for (let i = 0; i < weight; i++) {
        pool.push(server);
      }
    });
    return pool;
  }

  getNextServer() {
    const healthyServers = this.getHealthyServers();
    if (healthyServers.length === 0) {
      throw new Error('No hay servidores saludables disponibles');
    }

    // Filtrar el pool para incluir solo servidores saludables
    const healthyPool = this.weightedPool.filter(server => 
      healthyServers.find(s => s.id === server.id)
    );

    if (healthyPool.length === 0) {
      throw new Error('No hay servidores saludables en el pool ponderado');
    }

    const server = healthyPool[this.currentIndex % healthyPool.length];
    this.currentIndex++;
    return server;
  }
}

/**
 * Algoritmo Least Connections
 */
export class LeastConnectionsBalancer extends LoadBalancer {
  getNextServer() {
    const healthyServers = this.getHealthyServers();
    if (healthyServers.length === 0) {
      throw new Error('No hay servidores saludables disponibles');
    }

    // Encontrar servidor con menos conexiones activas
    let minConnections = Infinity;
    let selectedServer = healthyServers[0];

    for (const server of healthyServers) {
      const connections = server.activeConnections || 0;
      if (connections < minConnections) {
        minConnections = connections;
        selectedServer = server;
      }
    }

    return selectedServer;
  }
}

/**
 * Algoritmo Geo-based routing
 */
export class GeoBasedBalancer extends LoadBalancer {
  constructor(region, clientIp = null) {
    super(region);
    this.clientIp = clientIp;
    this.geoData = clientIp ? geoip.lookup(clientIp) : null;
  }

  getNearestRegion(clientIp) {
    if (!clientIp) {
      return this.getBestRegionByLatency();
    }

    const geoData = geoip.lookup(clientIp);
    if (!geoData) {
      return this.getBestRegionByLatency();
    }

    // Calcular distancia a cada región
    let nearestRegion = null;
    let minDistance = Infinity;

    for (const [regionKey, regionConfig] of Object.entries(config.regions)) {
      const distance = this.calculateDistance(
        geoData.ll,
        [regionConfig.coordinates.lat, regionConfig.coordinates.lng]
      );

      if (distance < minDistance) {
        minDistance = distance;
        nearestRegion = regionConfig;
      }
    }

    return nearestRegion;
  }

  getBestRegionByLatency() {
    // Simulación de latencia - en producción usarías mediciones reales
    const latencies = {
      us_east: Math.random() * 100 + 50,
      us_west: Math.random() * 120 + 60,
      europe: Math.random() * 150 + 80,
      asia: Math.random() * 200 + 100
    };

    let bestRegion = null;
    let minLatency = Infinity;

    for (const [regionKey, regionConfig] of Object.entries(config.regions)) {
      const latency = latencies[regionKey];
      if (latency < minLatency) {
        minLatency = latency;
        bestRegion = regionConfig;
      }
    }

    return bestRegion;
  }

  calculateDistance(coord1, coord2) {
    const R = 6371; // Radio de la Tierra en km
    const dLat = this.toRadians(coord2[0] - coord1[0]);
    const dLon = this.toRadians(coord2[1] - coord1[1]);
    const a = 
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(this.toRadians(coord1[0])) * Math.cos(this.toRadians(coord2[0])) *
      Math.sin(dLon / 2) * Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    return R * c;
  }

  toRadians(degrees) {
    return degrees * (Math.PI / 180);
  }

  getNextServer() {
    const nearestRegion = this.getNearestRegion(this.clientIp);
    if (!nearestRegion) {
      return super.getNextServer();
    }

    const regionServers = config.regions[nearestRegion.name.toLowerCase().replace(' ', '_')].servers;
    const healthyRegionServers = regionServers.filter(s => s.health);

    if (healthyRegionServers.length === 0) {
      console.log(`🔄 Redirigiendo a región alternativa desde ${nearestRegion.name}`);
      return super.getNextServer();
    }

    // Usar weighted round robin para la región seleccionada
    const weightedBalancer = new WeightedRoundRobinBalancer(nearestRegion);
    return weightedBalancer.getNextServer();
  }
}

/**
 * Algoritmo Least Response Time
 */
export class LeastResponseTimeBalancer extends LoadBalancer {
  getNextServer() {
    const healthyServers = this.getHealthyServers();
    if (healthyServers.length === 0) {
      throw new Error('No hay servidores saludables disponibles');
    }

    // Encontrar servidor con menor tiempo de respuesta
    let minResponseTime = Infinity;
    let selectedServer = healthyServers[0];

    for (const server of healthyServers) {
      const responseTime = server.avgResponseTime || 1000;
      if (responseTime < minResponseTime) {
        minResponseTime = responseTime;
        selectedServer = server;
      }
    }

    return selectedServer;
  }
}

/**
 * Algoritmo IP Hash
 */
export class IPHashBalancer extends LoadBalancer {
  getNextServer(clientIp) {
    const healthyServers = this.getHealthyServers();
    if (healthyServers.length === 0) {
      throw new Error('No hay servidores saludables disponibles');
    }

    if (!clientIp) {
      return super.getNextServer();
    }

    // Hash de la IP para seleccionar servidor consistente
    const hash = this.hashCode(clientIp);
    const serverIndex = hash % healthyServers.length;
    return healthyServers[serverIndex];
  }

  hashCode(str) {
    let hash = 0;
    if (str.length === 0) return hash;
    for (let i = 0; i < str.length; i++) {
      const char = str.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convertir a 32bit integer
    }
    return Math.abs(hash);
  }
}

/**
 * Factory para crear balanceadores
 */
export class LoadBalancerFactory {
  static createBalancer(algorithm, region, clientIp = null) {
    switch (algorithm) {
      case config.algorithms.LEAST_CONNECTIONS:
        return new LeastConnectionsBalancer(region);
      case config.algorithms.WEIGHTED_ROUND_ROBIN:
        return new WeightedRoundRobinBalancer(region);
      case config.algorithms.GEO_BASED:
        return new GeoBasedBalancer(region, clientIp);
      case config.algorithms.LEAST_RESPONSE_TIME:
        return new LeastResponseTimeBalancer(region);
      case config.algorithms.IP_HASH:
        return new IPHashBalancer(region);
      case config.algorithms.ROUND_ROBIN:
      default:
        return new RoundRobinBalancer(region);
    }
  }
}
import { Region, ServerLocation, CDNNode, NetworkCondition } from '../types';

/**
 * Utilidades para geolocalización y cálculos geográficos
 */

// Coordenadas de regiones principales del mundo
export const WORLD_REGIONS: Record<string, Region> = {
  'us-east': {
    id: 'us-east',
    name: 'Estados Unidos - Este',
    code: 'USE',
    coordinates: { latitude: 40.7128, longitude: -74.0060 },
    serverLocations: [],
    cdnNodes: [],
    networkProviders: ['AWS', 'Google Cloud', 'Azure'],
    bandwidth: { upload: 1000, download: 1000, latency: 10 },
    performance: {
      averageLatency: 25,
      p95Latency: 50,
      p99Latency: 100,
      throughput: 10000,
      successRate: 99.9,
      errorRate: 0.1,
      bandwidthUtilization: 75,
      cacheHitRate: 85,
      compressionRatio: 65,
      lastUpdated: new Date()
    },
    optimization: {
      enablePrefetching: true,
      enableCompression: true,
      compressionLevel: 'adaptive',
      enableCaching: true,
      cacheTTL: 3600,
      enableEdgeProcessing: true,
      maxConcurrentConnections: 1000,
      timeoutThreshold: 5000,
      retryAttempts: 3,
      loadBalancing: 'latency-based'
    }
  },
  'us-west': {
    id: 'us-west',
    name: 'Estados Unidos - Oeste',
    code: 'USW',
    coordinates: { latitude: 37.7749, longitude: -122.4194 },
    serverLocations: [],
    cdnNodes: [],
    networkProviders: ['AWS', 'Google Cloud', 'Azure'],
    bandwidth: { upload: 1000, download: 1000, latency: 12 },
    performance: {
      averageLatency: 22,
      p95Latency: 45,
      p99Latency: 90,
      throughput: 12000,
      successRate: 99.8,
      errorRate: 0.2,
      bandwidthUtilization: 70,
      cacheHitRate: 88,
      compressionRatio: 68,
      lastUpdated: new Date()
    },
    optimization: {
      enablePrefetching: true,
      enableCompression: true,
      compressionLevel: 'adaptive',
      enableCaching: true,
      cacheTTL: 3600,
      enableEdgeProcessing: true,
      maxConcurrentConnections: 1200,
      timeoutThreshold: 5000,
      retryAttempts: 3,
      loadBalancing: 'latency-based'
    }
  },
  'europe-west': {
    id: 'europe-west',
    name: 'Europa - Oeste',
    code: 'EUW',
    coordinates: { latitude: 50.8503, longitude: 4.3517 },
    serverLocations: [],
    cdnNodes: [],
    networkProviders: ['AWS', 'Google Cloud', 'Azure'],
    bandwidth: { upload: 800, download: 800, latency: 15 },
    performance: {
      averageLatency: 28,
      p95Latency: 55,
      p99Latency: 110,
      throughput: 8000,
      successRate: 99.7,
      errorRate: 0.3,
      bandwidthUtilization: 65,
      cacheHitRate: 82,
      compressionRatio: 70,
      lastUpdated: new Date()
    },
    optimization: {
      enablePrefetching: true,
      enableCompression: true,
      compressionLevel: 'high',
      enableCaching: true,
      cacheTTL: 7200,
      enableEdgeProcessing: true,
      maxConcurrentConnections: 800,
      timeoutThreshold: 6000,
      retryAttempts: 2,
      loadBalancing: 'geographic'
    }
  },
  'asia-pacific': {
    id: 'asia-pacific',
    name: 'Asia-Pacífico',
    code: 'APAC',
    coordinates: { latitude: 35.6762, longitude: 139.6503 },
    serverLocations: [],
    cdnNodes: [],
    networkProviders: ['AWS', 'Google Cloud', 'Azure', 'Alibaba Cloud'],
    bandwidth: { upload: 600, download: 600, latency: 20 },
    performance: {
      averageLatency: 35,
      p95Latency: 70,
      p99Latency: 140,
      throughput: 6000,
      successRate: 99.5,
      errorRate: 0.5,
      bandwidthUtilization: 80,
      cacheHitRate: 75,
      compressionRatio: 75,
      lastUpdated: new Date()
    },
    optimization: {
      enablePrefetching: true,
      enableCompression: true,
      compressionLevel: 'adaptive',
      enableCaching: true,
      cacheTTL: 1800,
      enableEdgeProcessing: true,
      maxConcurrentConnections: 600,
      timeoutThreshold: 8000,
      retryAttempts: 2,
      loadBalancing: 'latency-based'
    }
  },
  'south-america': {
    id: 'south-america',
    name: 'Sudamérica',
    code: 'SAM',
    coordinates: { latitude: -23.5505, longitude: -46.6333 },
    serverLocations: [],
    cdnNodes: [],
    networkProviders: ['AWS', 'Google Cloud'],
    bandwidth: { upload: 400, download: 400, latency: 25 },
    performance: {
      averageLatency: 45,
      p95Latency: 90,
      p99Latency: 180,
      throughput: 3000,
      successRate: 99.0,
      errorRate: 1.0,
      bandwidthUtilization: 85,
      cacheHitRate: 70,
      compressionRatio: 80,
      lastUpdated: new Date()
    },
    optimization: {
      enablePrefetching: false,
      enableCompression: true,
      compressionLevel: 'high',
      enableCaching: true,
      cacheTTL: 3600,
      enableEdgeProcessing: false,
      maxConcurrentConnections: 300,
      timeoutThreshold: 10000,
      retryAttempts: 1,
      loadBalancing: 'round-robin'
    }
  },
  'africa': {
    id: 'africa',
    name: 'África',
    code: 'AFR',
    coordinates: { latitude: -26.2041, longitude: 28.0473 },
    serverLocations: [],
    cdnNodes: [],
    networkProviders: ['AWS', 'Google Cloud'],
    bandwidth: { upload: 200, download: 200, latency: 30 },
    performance: {
      averageLatency: 60,
      p95Latency: 120,
      p99Latency: 240,
      throughput: 1500,
      successRate: 98.5,
      errorRate: 1.5,
      bandwidthUtilization: 90,
      cacheHitRate: 65,
      compressionRatio: 85,
      lastUpdated: new Date()
    },
    optimization: {
      enablePrefetching: false,
      enableCompression: true,
      compressionLevel: 'high',
      enableCaching: true,
      cacheTTL: 7200,
      enableEdgeProcessing: false,
      maxConcurrentConnections: 150,
      timeoutThreshold: 15000,
      retryAttempts: 1,
      loadBalancing: 'round-robin'
    }
  }
};

/**
 * Calcula la distancia entre dos puntos geográficos usando la fórmula de Haversine
 */
export function calculateDistance(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const R = 6371; // Radio de la Tierra en kilómetros
  const dLat = (lat2 - lat1) * Math.PI / 180;
  const dLon = (lon2 - lon1) * Math.PI / 180;
  const a = 
    Math.sin(dLat/2) * Math.sin(dLat/2) +
    Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
    Math.sin(dLon/2) * Math.sin(dLon/2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
  return R * c;
}

/**
 * Obtiene la región más cercana a las coordenadas dadas
 */
export function getClosestRegion(
  latitude: number,
  longitude: number,
  regions: Region[] = Object.values(WORLD_REGIONS)
): Region {
  let closestRegion = regions[0];
  let minDistance = calculateDistance(latitude, longitude, closestRegion.coordinates.latitude, closestRegion.coordinates.longitude);

  for (const region of regions) {
    const distance = calculateDistance(
      latitude,
      longitude,
      region.coordinates.latitude,
      region.coordinates.longitude
    );
    
    if (distance < minDistance) {
      minDistance = distance;
      closestRegion = region;
    }
  }

  return closestRegion;
}

/**
 * Determina la región óptima basada en la latencia estimada
 */
export function getOptimalRegion(
  userLatitude: number,
  userLongitude: number,
  targetEndpoint: string,
  availableRegions: Region[] = Object.values(WORLD_REGIONS)
): Region {
  // Calcular distancia desde el usuario a cada región
  const regionsWithDistance = availableRegions.map(region => ({
    region,
    distance: calculateDistance(
      userLatitude,
      userLongitude,
      region.coordinates.latitude,
      region.coordinates.longitude
    ),
    estimatedLatency: estimateLatency(region, userLatitude, userLongitude)
  }));

  // Ordenar por latencia estimada (menor es mejor)
  regionsWithDistance.sort((a, b) => a.estimatedLatency - b.estimatedLatency);

  // También considerar la capacidad de la región
  return regionsWithDistance[0].region;
}

/**
 * Estima la latencia basada en la distancia y características de la región
 */
export function estimateLatency(
  region: Region,
  userLat: number,
  userLon: number
): number {
  const distance = calculateDistance(
    userLat,
    userLon,
    region.coordinates.latitude,
    region.coordinates.longitude
  );

  // Base latency de la región
  let baseLatency = region.performance.averageLatency;
  
  // Agregar latencia basada en distancia (aproximadamente 1ms por 100km)
  const distanceLatency = Math.min(distance / 100, 100); // máximo 100ms adicionales
  
  // Factor de complejidad de la red
  const networkComplexityFactor = {
    'low': 1.0,
    'medium': 1.2,
    'high': 1.5,
    'critical': 2.0
  };

  // Determinar complejidad basada en la región
  let complexityFactor = 1.0;
  if (region.id === 'us-east' || region.id === 'us-west') {
    complexityFactor = networkComplexityFactor.low;
  } else if (region.id === 'europe-west') {
    complexityFactor = networkComplexityFactor.medium;
  } else if (region.id === 'asia-pacific') {
    complexityFactor = networkComplexityFactor.high;
  } else {
    complexityFactor = networkComplexityFactor.critical;
  }

  return Math.round((baseLatency + distanceLatency) * complexityFactor);
}

/**
 * Genera servidores de ejemplo para una región
 */
export function generateServerLocations(regionId: string): ServerLocation[] {
  const baseCoords = WORLD_REGIONS[regionId].coordinates;
  const servers: ServerLocation[] = [];

  const serverConfigs = [
    { name: `${regionId}-primary`, offsetLat: 0, offsetLon: 0, capacity: 100 },
    { name: `${regionId}-secondary`, offsetLat: 0.1, offsetLon: -0.1, capacity: 80 },
    { name: `${regionId}-backup`, offsetLat: -0.1, offsetLon: 0.1, capacity: 60 }
  ];

  serverConfigs.forEach((config, index) => {
    servers.push({
      id: `${regionId}-server-${index}`,
      name: config.name,
      ip: generateIPAddress(baseCoords.latitude + config.offsetLat, baseCoords.longitude + config.offsetLon),
      coordinates: {
        latitude: baseCoords.latitude + config.offsetLat,
        longitude: baseCoords.longitude + config.offsetLon
      },
      capacity: {
        cpu: config.capacity,
        memory: config.capacity * 2,
        storage: config.capacity * 10
      },
      status: 'active',
      load: Math.random() * 80 + 10, // 10-90%
      responseTime: Math.random() * 50 + 10 // 10-60ms
    });
  });

  return servers;
}

/**
 * Genera nodos CDN de ejemplo para una región
 */
export function generateCDNNodes(regionId: string): CDNNode[] {
  const baseCoords = WORLD_REGIONS[regionId].coordinates;
  const nodes: CDNNode[] = [];

  const nodeConfigs = [
    { name: `${regionId}-cdn-1`, offsetLat: 0.05, offsetLon: -0.05, bandwidth: 1000 },
    { name: `${regionId}-cdn-2`, offsetLat: -0.05, offsetLon: 0.05, bandwidth: 800 },
    { name: `${regionId}-edge`, offsetLat: 0, offsetLon: 0.1, bandwidth: 500 }
  ];

  nodeConfigs.forEach((config, index) => {
    nodes.push({
      id: `${regionId}-cdn-${index}`,
      name: config.name,
      location: WORLD_REGIONS[regionId].name,
      coordinates: {
        latitude: baseCoords.latitude + config.offsetLat,
        longitude: baseCoords.longitude + config.offsetLon
      },
      status: Math.random() > 0.1 ? 'active' : 'degraded',
      bandwidth: config.bandwidth,
      cacheHitRate: Math.random() * 30 + 70, // 70-100%
      averageLatency: Math.random() * 20 + 5 // 5-25ms
    });
  });

  return nodes;
}

/**
 * Genera una IP basada en coordenadas geográficas
 */
function generateIPAddress(lat: number, lon: number): string {
  const seed = Math.abs(Math.sin(lat * lon * 10000));
  const a = Math.floor(seed * 254) + 1;
  const b = Math.floor((seed * 1000) % 254) + 1;
  const c = Math.floor((seed * 100) % 254) + 1;
  const d = Math.floor((seed * 10) % 254) + 1;
  return `${a}.${b}.${c}.${d}`;
}

/**
 * Obtiene todas las regiones con datos completos
 */
export function getAllRegions(): Region[] {
  return Object.values(WORLD_REGIONS).map(region => ({
    ...region,
    serverLocations: generateServerLocations(region.id),
    cdnNodes: generateCDNNodes(region.id)
  }));
}

/**
 * Simula las condiciones de red para una región
 */
export function simulateNetworkConditions(regionId: string): NetworkCondition {
  const region = WORLD_REGIONS[regionId];
  
  // Factores de variación basados en la región
  const variationFactors = {
    'us-east': { latency: 0.1, bandwidth: 0.05, loss: 0.01 },
    'us-west': { latency: 0.08, bandwidth: 0.03, loss: 0.008 },
    'europe-west': { latency: 0.12, bandwidth: 0.08, loss: 0.015 },
    'asia-pacific': { latency: 0.2, bandwidth: 0.15, loss: 0.025 },
    'south-america': { latency: 0.3, bandwidth: 0.2, loss: 0.04 },
    'africa': { latency: 0.4, bandwidth: 0.3, loss: 0.06 }
  };

  const factor = variationFactors[regionId as keyof typeof variationFactors] || variationFactors['us-east'];

  const latencyVariation = 1 + (Math.random() - 0.5) * factor.latency;
  const bandwidthVariation = 1 + (Math.random() - 0.5) * factor.bandwidth;
  const packetLoss = Math.random() * factor.loss * 100;

  return {
    regionId,
    timestamp: new Date(),
    bandwidth: {
      upload: Math.round(region.bandwidth.upload * bandwidthVariation),
      download: Math.round(region.bandwidth.download * bandwidthVariation)
    },
    latency: Math.round(region.bandwidth.latency * latencyVariation),
    packetLoss: Math.round(packetLoss * 100) / 100,
    jitter: Math.random() * 10,
    connectionType: Math.random() > 0.7 ? 'cellular' : Math.random() > 0.5 ? 'wifi' : 'ethernet',
    signalStrength: Math.random() * 30 + 70, // 70-100%
    quality: latencyVariation < 0.9 ? 'excellent' : 
             latencyVariation < 1.1 ? 'good' :
             latencyVariation < 1.3 ? 'fair' :
             latencyVariation < 1.6 ? 'poor' : 'critical'
  };
}

/**
 * Calcula el hash de geolocalización para cache key
 */
export function generateGeoHash(latitude: number, longitude: number, precision: number = 6): string {
  // Implementación simplificada de geohash
  const lat = Math.max(-90, Math.min(90, latitude));
  const lon = Math.max(-180, Math.min(180, longitude));
  
  let hash = '';
  let bit = 0;
  let even = true;
  let latRange = -90;
  let lonRange = 180;
  
  while (hash.length < precision) {
    if (even) {
      const lonMid = (lonRange + latRange) / 2;
      if (lon >= lonMid) {
        bit = bit * 2 + 1;
        lonRange = lonMid;
      } else {
        bit = bit * 2;
        latRange = lonMid;
      }
    } else {
      const latMid = (lonRange + latRange) / 2;
      if (lat >= latMid) {
        bit = bit * 2 + 1;
        latRange = latMid;
      } else {
        bit = bit * 2;
        lonRange = latMid;
      }
    }
    
    even = !even;
    
    if (hash.length === 5) {
      // Agregar el último bit
      const chars = '0123456789bcdefghjkmnpqrstuvwxyz';
      hash += chars[bit];
      bit = 0;
      even = true;
      latRange = -90;
      lonRange = 180;
    }
  }
  
  return hash.substring(0, precision);
}
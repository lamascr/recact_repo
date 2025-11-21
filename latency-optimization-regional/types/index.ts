// Tipos para el sistema de optimización de latencia por región

export interface Region {
  id: string;
  name: string;
  code: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  serverLocations: ServerLocation[];
  cdnNodes: CDNNode[];
  networkProviders: string[];
  bandwidth: {
    upload: number; // Mbps
    download: number; // Mbps
    latency: number; // ms
  };
  performance: PerformanceMetrics;
  optimization: OptimizationSettings;
}

export interface ServerLocation {
  id: string;
  name: string;
  ip: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  capacity: {
    cpu: number;
    memory: number;
    storage: number;
  };
  status: 'active' | 'maintenance' | 'offline';
  load: number; // 0-100%
  responseTime: number; // ms
}

export interface CDNNode {
  id: string;
  name: string;
  location: string;
  coordinates: {
    latitude: number;
    longitude: number;
  };
  status: 'active' | 'degraded' | 'offline';
  bandwidth: number; // Mbps
  cacheHitRate: number; // 0-100%
  averageLatency: number; // ms
}

export interface PerformanceMetrics {
  averageLatency: number; // ms
  p95Latency: number; // ms
  p99Latency: number; // ms
  throughput: number; // requests/second
  successRate: number; // 0-100%
  errorRate: number; // 0-100%
  bandwidthUtilization: number; // 0-100%
  cacheHitRate: number; // 0-100%
  compressionRatio: number; // 0-100%
  lastUpdated: Date;
}

export interface OptimizationSettings {
  enablePrefetching: boolean;
  enableCompression: boolean;
  compressionLevel: 'low' | 'medium' | 'high' | 'adaptive';
  enableCaching: boolean;
  cacheTTL: number; // seconds
  enableEdgeProcessing: boolean;
  maxConcurrentConnections: number;
  timeoutThreshold: number; // ms
  retryAttempts: number;
  loadBalancing: 'round-robin' | 'weighted' | 'latency-based' | 'geographic';
}

export interface LatencyMeasurement {
  id: string;
  timestamp: Date;
  regionId: string;
  serverId: string;
  latency: number; // ms
  bandwidth: {
    upload: number;
    download: number;
  };
  packetLoss: number; // 0-100%
  jitter: number; // ms
  hops: number;
  path: string[];
}

export interface NetworkCondition {
  regionId: string;
  timestamp: Date;
  bandwidth: {
    upload: number;
    download: number;
  };
  latency: number;
  packetLoss: number;
  jitter: number;
  connectionType: 'wifi' | 'cellular' | 'ethernet' | 'satellite';
  signalStrength: number; // 0-100%
  quality: 'excellent' | 'good' | 'fair' | 'poor' | 'critical';
}

export interface OptimizationRequest {
  id: string;
  userId: string;
  regionId: string;
  endpoint: string;
  timestamp: Date;
  priority: 'low' | 'normal' | 'high' | 'critical';
  requirements: {
    maxLatency: number;
    minBandwidth: number;
    maxPacketLoss: number;
  };
  routingPreference: {
    serverLocation?: string;
    loadBalancing?: boolean;
    failoverEnabled?: boolean;
  };
}

export interface CacheEntry {
  key: string;
  value: any;
  regionId: string;
  expiresAt: Date;
  accessCount: number;
  lastAccessed: Date;
  size: number; // bytes
  compressionRatio?: number;
  priority: 'low' | 'normal' | 'high';
}

export interface CompressionStrategy {
  type: 'gzip' | 'brotli' | 'deflate' | 'adaptive';
  level: number; // 1-9 for gzip/brotli
  threshold: number; // minimum size to compress
  mimeTypes: string[];
  enabled: boolean;
}

export interface EdgeFunctionConfig {
  id: string;
  name: string;
  regionId: string;
  code: string;
  timeout: number; // seconds
  memory: number; // MB
  concurrency: number;
  coldStartTime: number; // ms
  responseTime: number; // ms
  errorRate: number; // 0-100%
  version: string;
  status: 'active' | 'inactive' | 'deploying';
}

export interface Route {
  id: string;
  from: string; // region code
  to: string; // region code or endpoint
  path: string[];
  latency: number; // ms
  bandwidth: number; // Mbps
  reliability: number; // 0-100%
  cost: number; // relative cost
  active: boolean;
  lastChecked: Date;
}

export interface PerformanceAlert {
  id: string;
  regionId: string;
  severity: 'info' | 'warning' | 'error' | 'critical';
  type: 'latency' | 'bandwidth' | 'errors' | 'availability';
  message: string;
  threshold: number;
  actualValue: number;
  timestamp: Date;
  resolved: boolean;
  resolvedAt?: Date;
}

export interface RegionalSettings {
  regionId: string;
  enabled: boolean;
  priority: number; // 1-10
  optimizationLevel: 'minimal' | 'balanced' | 'aggressive';
  features: {
    prefetching: boolean;
    compression: boolean;
    caching: boolean;
    edgeProcessing: boolean;
    realTimeOptimization: boolean;
  };
  limits: {
    maxCacheSize: number; // bytes
    maxBandwidth: number; // Mbps
    maxConcurrentRequests: number;
    timeoutMs: number;
  };
}

export interface LatencyTrend {
  regionId: string;
  timeframe: '1h' | '24h' | '7d' | '30d';
  data: Array<{
    timestamp: Date;
    latency: number;
    sampleSize: number;
  }>;
  trend: 'increasing' | 'decreasing' | 'stable';
  averageChange: number; // percentage
}

export interface OptimizationReport {
  id: string;
  regionId: string;
  generatedAt: Date;
  period: {
    start: Date;
    end: Date;
  };
  improvements: {
    latencyReduction: number; // percentage
    bandwidthSavings: number; // percentage
    cacheHitImprovement: number; // percentage
    errorReduction: number; // percentage
  };
  recommendations: string[];
  metrics: PerformanceMetrics;
}

export type QualityLevel = 'low' | 'medium' | 'high' | 'ultra';

export interface AdaptiveCompressionConfig {
  enabled: boolean;
  strategy: 'throughput' | 'latency' | 'balanced' | 'bandwidth';
  qualityLevels: {
    low: CompressionSettings;
    medium: CompressionSettings;
    high: CompressionSettings;
    ultra: CompressionSettings;
  };
  thresholds: {
    bandwidth: {
      low: number; // Mbps
      medium: number;
      high: number;
    };
    latency: {
      low: number; // ms
      medium: number;
      high: number;
    };
  };
}

export interface CompressionSettings {
  format: 'jpeg' | 'webp' | 'png' | 'avif';
  quality: number; // 1-100
  progressive: boolean;
  optimize: boolean;
  lossless: boolean;
}

export interface RegionalMetrics {
  regionId: string;
  timestamp: Date;
  requests: {
    total: number;
    successful: number;
    failed: number;
    cached: number;
  };
  performance: {
    avgResponseTime: number;
    p95ResponseTime: number;
    p99ResponseTime: number;
    throughput: number;
  };
  network: {
    avgLatency: number;
    bandwidth: {
      avg: number;
      peak: number;
      utilization: number;
    };
    packetLoss: number;
    jitter: number;
  };
  optimization: {
    cacheHitRate: number;
    compressionRatio: number;
    bandwidthSavings: number;
    edgeProcessingRatio: number;
  };
}

export interface NetworkRouteOptimization {
  currentRoute: Route;
  alternatives: Route[];
  recommendedRoute: Route;
  reasons: string[];
  estimatedImprovement: {
    latencyReduction: number;
    bandwidthIncrease: number;
    reliabilityImprovement: number;
  };
}

export interface SystemHealth {
  overall: 'healthy' | 'degraded' | 'critical';
  regions: Record<string, {
    status: 'healthy' | 'degraded' | 'critical';
    issues: string[];
    lastUpdate: Date;
  }>;
  services: {
    latencyMonitoring: 'healthy' | 'degraded' | 'down';
    caching: 'healthy' | 'degraded' | 'down';
    routing: 'healthy' | 'degraded' | 'down';
    compression: 'healthy' | 'degraded' | 'down';
    edgeFunctions: 'healthy' | 'degraded' | 'down';
  };
  lastHealthCheck: Date;
}
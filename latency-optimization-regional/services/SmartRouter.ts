import { Region, Route, NetworkCondition, OptimizationRequest, NetworkRouteOptimization } from '../types';
import { getAllRegions, getOptimalRegion, simulateNetworkConditions } from '../utils/geoUtils';
import { optimizeRouting, generateOptimizationRecommendations, optimizeRegionalSettings } from '../utils/latencyUtils';

export class SmartRouter {
  private routes: Map<string, Route> = new Map();
  private activeConnections: Map<string, {
    route: Route;
    startTime: Date;
    userAgent: string;
    priority: 'low' | 'normal' | 'high' | 'critical';
  }> = new Map();
  private routingHistory: Array<{
    timestamp: Date;
    from: string;
    to: string;
    routeId: string;
    success: boolean;
    responseTime: number;
  }> = [];
  private performanceWeights = {
    latency: 0.4,
    bandwidth: 0.3,
    reliability: 0.2,
    cost: 0.1
  };

  constructor() {
    this.initializeRoutes();
  }

  /**
   * Inicializa las rutas base entre todas las regiones
   */
  private initializeRoutes(): void {
    const regions = getAllRegions();
    
    // Crear rutas directas entre regiones
    for (let i = 0; i < regions.length; i++) {
      for (let j = i + 1; j < regions.length; j++) {
        const regionA = regions[i];
        const regionB = regions[j];
        
        const route: Route = {
          id: `route-${regionA.id}-${regionB.id}`,
          from: regionA.id,
          to: regionB.id,
          path: [regionA.id, regionB.id],
          latency: this.calculateInterRegionLatency(regionA, regionB),
          bandwidth: Math.min(regionA.bandwidth.download, regionB.bandwidth.download),
          reliability: Math.min(regionA.performance.successRate, regionB.performance.successRate),
          cost: this.calculateRouteCost(regionA, regionB),
          active: true,
          lastChecked: new Date()
        };
        
        this.routes.set(route.id, route);
      }
    }
  }

  /**
   * Calcula la latencia entre dos regiones
   */
  private calculateInterRegionLatency(regionA: Region, regionB: Region): number {
    const baseLatency = (regionA.performance.averageLatency + regionB.performance.averageLatency) / 2;
    const distance = this.calculateDistance(
      regionA.coordinates.latitude,
      regionA.coordinates.longitude,
      regionB.coordinates.latitude,
      regionB.coordinates.longitude
    );
    
    const distanceLatency = distance / 1000 * 50; // 50ms por 1000km
    return Math.round(baseLatency + distanceLatency);
  }

  /**
   * Calcula la distancia entre dos puntos geográficos
   */
  private calculateDistance(lat1: number, lon1: number, lat2: number, lon2: number): number {
    const R = 6371; // Radio de la Tierra en km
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
   * Calcula el costo de una ruta
   */
  private calculateRouteCost(regionA: Region, regionB: Region): number {
    // Costo base + factores de distancia y complejidad
    const baseCost = 10;
    const distance = this.calculateDistance(
      regionA.coordinates.latitude, regionA.coordinates.longitude,
      regionB.coordinates.latitude, regionB.coordinates.longitude
    );
    
    const distanceCost = distance / 1000 * 0.1; // $0.10 por 1000km
    const complexityCost = (regionA.bandwidth.latency + regionB.bandwidth.latency) / 2 * 0.01;
    
    return Math.round((baseCost + distanceCost + complexityCost) * 100) / 100;
  }

  /**
   * Encuentra la mejor ruta para una solicitud
   */
  async findBestRoute(request: OptimizationRequest): Promise<NetworkRouteOptimization> {
    const userLat = request.regionId; // Simplificado - en implementación real usaríamos geolocalización real
    const availableRegions = getAllRegions();
    
    // Obtener condiciones de red actuales
    const currentConditions = availableRegions.map(region => simulateNetworkConditions(region.id));
    
    // Generar rutas disponibles
    const availableRoutes = optimizeRouting(
      { lat: userLat as any, lon: userLat as any }, // Simplificado
      availableRegions,
      currentConditions
    );

    // Evaluar cada ruta
    const evaluatedRoutes = availableRoutes.map(route => ({
      ...route,
      score: this.calculateRouteScore(route)
    })).sort((a, b) => b.score - a.score);

    const currentRoute = evaluatedRoutes[0];
    const alternatives = evaluatedRoutes.slice(1, 4); // Top 3 alternativas
    
    // Simular mejoras estimadas
    const estimatedImprovement = this.calculateEstimatedImprovement(currentRoute, request);
    
    return {
      currentRoute,
      alternatives,
      recommendedRoute: currentRoute,
      reasons: this.generateRouteRecommendations(currentRoute, request),
      estimatedImprovement
    };
  }

  /**
   * Calcula el score de una ruta basado en múltiples factores
   */
  private calculateRouteScore(route: Route): number {
    // Normalizar valores (0-100)
    const latencyScore = Math.max(0, 100 - (route.latency / 10)); // 1000ms = 0 puntos
    const bandwidthScore = Math.min(100, route.bandwidth / 10); // 1000Mbps = 100 puntos
    const reliabilityScore = route.reliability;
    const costScore = Math.max(0, 100 - route.cost); // Costo bajo = score alto
    
    // Aplicar pesos
    const totalScore = 
      (latencyScore * this.performanceWeights.latency) +
      (bandwidthScore * this.performanceWeights.bandwidth) +
      (reliabilityScore * this.performanceWeights.reliability) +
      (costScore * this.performanceWeights.cost);
    
    return Math.round(totalScore * 100) / 100;
  }

  /**
   * Calcula las mejoras estimadas de usar una ruta
   */
  private calculateEstimatedImprovement(
    route: Route,
    request: OptimizationRequest
  ): { 
    latencyReduction: number;
    bandwidthIncrease: number;
    reliabilityImprovement: number;
  } {
    // Comparar con rutas promedio
    const averageRoute = {
      latency: 200,
      bandwidth: 500,
      reliability: 95
    };

    return {
      latencyReduction: Math.max(0, ((averageRoute.latency - route.latency) / averageRoute.latency) * 100),
      bandwidthIncrease: Math.max(0, ((route.bandwidth - averageRoute.bandwidth) / averageRoute.bandwidth) * 100),
      reliabilityImprovement: Math.max(0, route.reliability - averageRoute.reliability)
    };
  }

  /**
   * Genera recomendaciones para una ruta específica
   */
  private generateRouteRecommendations(
    route: Route,
    request: OptimizationRequest
  ): string[] {
    const reasons: string[] = [];
    
    // Razones para la selección de ruta
    if (route.latency < request.requirements.maxLatency * 0.8) {
      reasons.push(`Latencia excelente: ${route.latency}ms < ${request.requirements.maxLatency}ms`);
    }
    
    if (route.bandwidth > request.requirements.minBandwidth * 1.2) {
      reasons.push(`Ancho de banda superior: ${route.bandwidth}Mbps > ${request.requirements.minBandwidth}Mbps`);
    }
    
    if (route.reliability > 99) {
      reasons.push(`Alta confiabilidad: ${route.reliability}%`);
    }
    
    if (route.cost < 20) {
      reasons.push(`Costo eficiente: $${route.cost}`);
    }
    
    // Recomendaciones específicas por prioridad
    switch (request.priority) {
      case 'critical':
        if (route.latency < 50) {
          reasons.push('Ruta optimizada para baja latencia - ideal para aplicaciones críticas');
        }
        break;
      case 'high':
        if (route.bandwidth > 800) {
          reasons.push('Alto ancho de banda disponible para aplicaciones de alta demanda');
        }
        break;
      case 'normal':
        reasons.push('Balance óptimo entre performance y costo');
        break;
    }
    
    return reasons;
  }

  /**
   * Enruta una solicitud usando la mejor ruta disponible
   */
  async routeRequest(request: OptimizationRequest): Promise<{
    success: boolean;
    route: Route;
    responseTime: number;
    finalEndpoint: string;
  }> {
    const startTime = Date.now();
    
    try {
      // Encontrar la mejor ruta
      const routeOptimization = await this.findBestRoute(request);
      const selectedRoute = routeOptimization.recommendedRoute;
      
      // Simular routing exitoso
      const responseTime = Math.round(selectedRoute.latency * (0.9 + Math.random() * 0.2)); // ±10% variación
      
      // Registrar conexión activa
      const connectionId = `${request.id}-${Date.now()}`;
      this.activeConnections.set(connectionId, {
        route: selectedRoute,
        startTime: new Date(),
        userAgent: 'LatencyOptimizer/1.0',
        priority: request.priority
      });
      
      // Registrar en historial
      this.routingHistory.push({
        timestamp: new Date(),
        from: request.regionId,
        to: selectedRoute.to,
        routeId: selectedRoute.id,
        success: true,
        responseTime
      });
      
      // Simular endpoint final
      const finalEndpoint = this.getFinalEndpoint(selectedRoute);
      
      return {
        success: true,
        route: selectedRoute,
        responseTime,
        finalEndpoint
      };
      
    } catch (error) {
      console.error('Error en routing:', error);
      
      // Registrar fallo
      this.routingHistory.push({
        timestamp: new Date(),
        from: request.regionId,
        to: 'error',
        routeId: 'error',
        success: false,
        responseTime: Date.now() - startTime
      });
      
      throw error;
    }
  }

  /**
   * Determina el endpoint final basado en la ruta
   */
  private getFinalEndpoint(route: Route): string {
    const baseUrl = 'https://api.example.com';
    
    // Mapear regiones a endpoints
    const regionEndpoints: Record<string, string> = {
      'us-east': 'us-east-1.example.com',
      'us-west': 'us-west-2.example.com',
      'europe-west': 'eu-west-1.example.com',
      'asia-pacific': 'ap-southeast-1.example.com',
      'south-america': 'sa-east-1.example.com',
      'africa': 'af-south-1.example.com'
    };
    
    return regionEndpoints[route.to] || `${baseUrl}/${route.to}`;
  }

  /**
   * Obtiene rutas activas actualmente
   */
  getActiveRoutes(): Array<{
    connectionId: string;
    route: Route;
    startTime: Date;
    duration: number;
    priority: string;
  }> {
    const now = new Date();
    
    return Array.from(this.activeConnections.entries()).map(([id, connection]) => ({
      connectionId: id,
      route: connection.route,
      startTime: connection.startTime,
      duration: now.getTime() - connection.startTime.getTime(),
      priority: connection.priority
    }));
  }

  /**
   * Libera una conexión activa
   */
  releaseConnection(connectionId: string): void {
    this.activeConnections.delete(connectionId);
  }

  /**
   * Obtiene estadísticas de routing
   */
  getRoutingStats(): {
    totalRoutes: number;
    activeConnections: number;
    successRate: number;
    averageResponseTime: number;
    topRegions: Array<{ region: string; usage: number }>;
    recentHistory: typeof this.routingHistory;
  } {
    const now = new Date();
    const oneHourAgo = new Date(now.getTime() - 60 * 60 * 1000);
    
    // Filtrar historial de la última hora
    const recentHistory = this.routingHistory.filter(h => h.timestamp >= oneHourAgo);
    const successfulRoutes = recentHistory.filter(h => h.success);
    const successRate = recentHistory.length > 0 ? 
      (successfulRoutes.length / recentHistory.length) * 100 : 0;
    
    const avgResponseTime = successfulRoutes.length > 0 ?
      successfulRoutes.reduce((sum, r) => sum + r.responseTime, 0) / successfulRoutes.length : 0;
    
    // Top regiones por uso
    const regionUsage: Record<string, number> = {};
    recentHistory.forEach(h => {
      regionUsage[h.to] = (regionUsage[h.to] || 0) + 1;
    });
    
    const topRegions = Object.entries(regionUsage)
      .sort(([,a], [,b]) => b - a)
      .slice(0, 5)
      .map(([region, usage]) => ({ region, usage }));
    
    return {
      totalRoutes: this.routes.size,
      activeConnections: this.activeConnections.size,
      successRate: Math.round(successRate * 100) / 100,
      averageResponseTime: Math.round(avgResponseTime),
      topRegions,
      recentHistory
    };
  }

  /**
   * Optimiza el routing basado en condiciones actuales
   */
  async optimizeRouting(): Promise<{
    improvements: string[];
    updatedRoutes: number;
    expectedLatencyReduction: number;
  }> {
    const regions = getAllRegions();
    const conditions = regions.map(r => simulateNetworkConditions(r.id));
    let updatedRoutes = 0;
    let totalLatencyReduction = 0;
    const improvements: string[] = [];
    
    for (const route of this.routes.values()) {
      // Verificar si la ruta necesita optimización
      const shouldOptimize = this.shouldOptimizeRoute(route, conditions);
      
      if (shouldOptimize) {
        // Recalcular métricas de la ruta
        const oldLatency = route.latency;
        const newLatency = this.recalculateRouteLatency(route, conditions);
        
        if (newLatency < oldLatency) {
          route.latency = newLatency;
          route.lastChecked = new Date();
          updatedRoutes++;
          totalLatencyReduction += ((oldLatency - newLatency) / oldLatency) * 100;
          improvements.push(`Ruta ${route.id}: Latencia reducida de ${oldLatency}ms a ${newLatency}ms`);
        }
      }
    }
    
    const expectedLatencyReduction = updatedRoutes > 0 ? 
      totalLatencyReduction / updatedRoutes : 0;
    
    return {
      improvements,
      updatedRoutes,
      expectedLatencyReduction: Math.round(expectedLatencyReduction * 100) / 100
    };
  }

  /**
   * Determina si una ruta necesita optimización
   */
  private shouldOptimizeRoute(route: Route, conditions: NetworkCondition[]): boolean {
    // Verificar latencia elevada
    if (route.latency > 500) return true;
    
    // Verificar confiabilidad baja
    if (route.reliability < 90) return true;
    
    // Verificar si ha pasado mucho tiempo desde la última verificación
    const timeSinceLastCheck = new Date().getTime() - route.lastChecked.getTime();
    if (timeSinceLastCheck > 30 * 60 * 1000) return true; // 30 minutos
    
    return false;
  }

  /**
   * Recalcula la latencia de una ruta
   */
  private recalculateRouteLatency(route: Route, conditions: NetworkCondition[]): number {
    // Obtener condiciones relevantes para la región
    const relevantConditions = conditions.filter(c => 
      c.regionId === route.from || c.regionId === route.to
    );
    
    if (relevantConditions.length === 0) {
      return route.latency; // Sin cambios si no hay datos
    }
    
    // Calcular nueva latencia basada en condiciones actuales
    const avgLatency = relevantConditions.reduce((sum, c) => sum + c.latency, 0) / relevantConditions.length;
    const adjustmentFactor = avgLatency / 200; // Normalizar vs. latencia base de 200ms
    
    return Math.round(route.latency * adjustmentFactor);
  }

  /**
   * Configura los pesos de performance
   */
  setPerformanceWeights(weights: typeof this.performanceWeights): void {
    const total = Object.values(weights).reduce((sum, w) => sum + w, 0);
    if (Math.abs(total - 1.0) > 0.01) {
      throw new Error('Los pesos deben sumar 1.0');
    }
    
    this.performanceWeights = weights;
  }

  /**
   * Limpia el historial antiguo
   */
  cleanHistory(maxAge: number = 24 * 60 * 60 * 1000): number { // Default: 24 horas
    const cutoff = new Date(Date.now() - maxAge);
    const beforeCount = this.routingHistory.length;
    
    this.routingHistory = this.routingHistory.filter(entry => entry.timestamp >= cutoff);
    
    return beforeCount - this.routingHistory.length;
  }
}

// Instancia singleton
export const smartRouter = new SmartRouter();
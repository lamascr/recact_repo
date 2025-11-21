import { EdgeFunctionConfig, Region, PerformanceMetrics } from '../types';
import { getAllRegions } from '../utils/geoUtils';

export class EdgeOptimizer {
  private edgeFunctions: Map<string, Map<string, EdgeFunctionConfig>> = new Map(); // regionId -> functionId -> config
  private deploymentHistory: Array<{
    timestamp: Date;
    functionId: string;
    regionId: string;
    deploymentType: 'cold' | 'warm' | 'hot';
    coldStartTime: number;
    status: 'success' | 'failure';
    memoryUsed: number;
    executionTime: number;
  }> = [];
  private performanceMetrics: Map<string, PerformanceMetrics> = new Map();
  private optimizationStrategies = {
    memory: {
      'minimal': 128,    // MB
      'low': 256,        // MB
      'medium': 512,     // MB
      'high': 1024,      // MB
      'maximum': 2048    // MB
    },
    concurrency: {
      'conservative': 1,
      'moderate': 3,
      'aggressive': 10,
      'high-volume': 50
    }
  };

  constructor() {
    this.initializeEdgeFunctions();
  }

  /**
   * Inicializa las Edge Functions para todas las regiones
   */
  private initializeEdgeFunctions(): void {
    const regions = getAllRegions();
    
    for (const region of regions) {
      const functions = new Map<string, EdgeFunctionConfig>();
      this.edgeFunctions.set(region.id, functions);
      
      // Edge Functions por defecto para cada región
      const defaultFunctions = this.createDefaultFunctions(region.id);
      for (const func of defaultFunctions) {
        functions.set(func.id, func);
      }
    }
  }

  /**
   * Crea Edge Functions por defecto para una región
   */
  private createDefaultFunctions(regionId: string): EdgeFunctionConfig[] {
    const functions: EdgeFunctionConfig[] = [];

    // Función de análisis de latencia
    functions.push({
      id: `latency-analyzer-${regionId}`,
      name: 'Análisis de Latencia',
      regionId,
      code: this.getLatencyAnalyzerCode(),
      timeout: 30,
      memory: this.optimizationStrategies.memory.medium,
      concurrency: this.optimizationStrategies.concurrency.moderate,
      coldStartTime: 0,
      responseTime: 0,
      errorRate: 0,
      version: '1.0.0',
      status: 'active'
    });

    // Función de optimización de routing
    functions.push({
      id: `smart-router-${regionId}`,
      name: 'Routing Inteligente',
      regionId,
      code: this.getSmartRouterCode(),
      timeout: 15,
      memory: this.optimizationStrategies.memory.low,
      concurrency: this.optimizationStrategies.concurrency.aggressive,
      coldStartTime: 0,
      responseTime: 0,
      errorRate: 0,
      version: '1.0.0',
      status: 'active'
    });

    // Función de gestión de cache
    functions.push({
      id: `cache-manager-${regionId}`,
      name: 'Gestión de Cache',
      regionId,
      code: this.getCacheManagerCode(),
      timeout: 20,
      memory: this.optimizationStrategies.memory.high,
      concurrency: this.optimizationStrategies.concurrency.moderate,
      coldStartTime: 0,
      responseTime: 0,
      errorRate: 0,
      version: '1.0.0',
      status: 'active'
    });

    return functions;
  }

  /**
   * Obtiene el código de la función de análisis de latencia
   */
  private getLatencyAnalyzerCode(): string {
    return `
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
    const { target, regionId } = await req.json();
    
    // Simular análisis de latencia
    const measurements = [];
    for (let i = 0; i < 5; i++) {
      const latency = Math.random() * 200 + 10;
      measurements.push({
        timestamp: new Date().toISOString(),
        latency: Math.round(latency),
        regionId
      });
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    const avgLatency = measurements.reduce((sum, m) => sum + m.latency, 0) / measurements.length;
    
    return new Response(JSON.stringify({
      success: true,
      data: {
        averageLatency: Math.round(avgLatency),
        measurements,
        analysis: {
          quality: avgLatency < 50 ? 'excellent' : avgLatency < 100 ? 'good' : avgLatency < 200 ? 'fair' : 'poor'
        }
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});`;
  }

  /**
   * Obtiene el código de la función de routing inteligente
   */
  private getSmartRouterCode(): string {
    return `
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
    const { request, regions } = await req.json();
    
    // Simular optimización de routing
    const bestRoute = {
      id: 'optimal-route',
      latency: Math.random() * 100 + 20,
      bandwidth: Math.random() * 500 + 100,
      reliability: Math.random() * 10 + 90,
      region: regions[0]?.id || 'us-east'
    };

    // Calcular score de ruta
    const score = (1000 / bestRoute.latency) * (bestRoute.reliability / 100) * (bestRoute.bandwidth / 1000);
    
    return new Response(JSON.stringify({
      success: true,
      data: {
        route: bestRoute,
        score: Math.round(score * 100) / 100,
        recommendations: [
          'Usar endpoint más cercano',
          'Habilitar compression',
          'Considerar cache regional'
        ]
      }
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});`;
  }

  /**
   * Obtiene el código de la función de gestión de cache
   */
  private getCacheManagerCode(): string {
    return `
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
    const { action, key, value, regionId } = await req.json();
    
    let result;
    
    switch (action) {
      case 'get':
        // Simular cache hit/miss
        const hit = Math.random() > 0.3; // 70% hit rate
        result = hit ? { found: true, value: 'cached-data-' + key } : { found: false };
        break;
        
      case 'set':
        // Simular almacenamiento exitoso
        result = { success: true, size: JSON.stringify(value).length };
        break;
        
      case 'invalidate':
        // Simular invalidación
        result = { success: true, invalidated: Math.floor(Math.random() * 10) + 1 };
        break;
        
      default:
        throw new Error('Invalid action');
    }

    return new Response(JSON.stringify({
      success: true,
      data: result,
      regionId,
      timestamp: new Date().toISOString()
    }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    return new Response(JSON.stringify({
      success: false,
      error: error.message
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});`;
  }

  /**
   * Despliega una Edge Function en una región
   */
  async deployFunction(config: EdgeFunctionConfig): Promise<{
    success: boolean;
    deploymentId: string;
    coldStartTime: number;
  }> {
    const functions = this.edgeFunctions.get(config.regionId);
    if (!functions) {
      throw new Error(`Región no encontrada: ${config.regionId}`);
    }

    const startTime = Date.now();
    
    try {
      // Simular cold start
      const coldStartTime = await this.simulateColdStart(config);
      
      // Actualizar configuración
      functions.set(config.id, {
        ...config,
        coldStartTime,
        status: 'active'
      });

      // Registrar deployment
      this.deploymentHistory.push({
        timestamp: new Date(),
        functionId: config.id,
        regionId: config.regionId,
        deploymentType: 'cold',
        coldStartTime,
        status: 'success',
        memoryUsed: config.memory,
        executionTime: 0
      });

      return {
        success: true,
        deploymentId: `deploy-${config.id}-${Date.now()}`,
        coldStartTime
      };

    } catch (error) {
      this.deploymentHistory.push({
        timestamp: new Date(),
        functionId: config.id,
        regionId: config.regionId,
        deploymentType: 'cold',
        coldStartTime: Date.now() - startTime,
        status: 'failure',
        memoryUsed: 0,
        executionTime: 0
      });

      throw error;
    }
  }

  /**
   * Simula el tiempo de cold start
   */
  private async simulateColdStart(config: EdgeFunctionConfig): Promise<number> {
    // Base cold start time + factor de memoria + factor de concurrencia
    const baseTime = 100; // ms
    const memoryFactor = config.memory / 128; // Factor de memoria
    const concurrencyFactor = config.concurrency / 3; // Factor de concurrencia
    
    const coldStartTime = Math.round(
      baseTime * memoryFactor * concurrencyFactor * (0.8 + Math.random() * 0.4)
    );

    await new Promise(resolve => setTimeout(resolve, coldStartTime / 10)); // Simular tiempo
    return coldStartTime;
  }

  /**
   * Ejecuta una Edge Function
   */
  async executeFunction(
    functionId: string,
    regionId: string,
    payload: any
  ): Promise<{
    success: boolean;
    result: any;
    executionTime: number;
    memoryUsed: number;
  }> {
    const functions = this.edgeFunctions.get(regionId);
    const func = functions?.get(functionId);
    
    if (!func || func.status !== 'active') {
      throw new Error(`Función no encontrada o inactiva: ${functionId}`);
    }

    const startTime = Date.now();
    
    try {
      // Simular ejecución de función
      const executionTime = await this.simulateExecution(func, payload);
      const memoryUsed = Math.round(func.memory * (0.3 + Math.random() * 0.4));
      
      // Simular resultado
      const result = {
        functionId,
        regionId,
        payload,
        timestamp: new Date().toISOString(),
        executionTime,
        memoryUsed
      };

      // Actualizar métricas
      this.updateFunctionMetrics(func, executionTime, true);

      return {
        success: true,
        result,
        executionTime,
        memoryUsed
      };

    } catch (error) {
      this.updateFunctionMetrics(func, Date.now() - startTime, false);
      
      return {
        success: false,
        result: { error: error.message },
        executionTime: Date.now() - startTime,
        memoryUsed: 0
      };
    }
  }

  /**
   * Simula la ejecución de una función
   */
  private async simulateExecution(func: EdgeFunctionConfig, payload: any): Promise<number> {
    // Tiempo base + factor de complejidad de payload
    const baseTime = func.timeout * 1000 * 0.1; // 10% del timeout como base
    const payloadComplexity = JSON.stringify(payload).length / 1024; // Factor de tamaño
    const executionTime = Math.round(
      baseTime + (payloadComplexity * 10) + (Math.random() * func.timeout * 1000 * 0.2)
    );

    // No ejecutar más tiempo que el timeout
    const maxExecution = func.timeout * 1000;
    const actualTime = Math.min(executionTime, maxExecution);

    await new Promise(resolve => setTimeout(resolve, actualTime / 1000)); // Simular tiempo real
    return actualTime;
  }

  /**
   * Actualiza las métricas de la función
   */
  private updateFunctionMetrics(func: EdgeFunctionConfig, executionTime: number, success: boolean): void {
    func.responseTime = executionTime;
    
    if (!success) {
      func.errorRate = Math.min(100, func.errorRate + 1);
    } else {
      func.errorRate = Math.max(0, func.errorRate - 0.1);
    }
  }

  /**
   * Optimiza una Edge Function basada en el uso
   */
  async optimizeFunction(functionId: string, regionId: string): Promise<{
    optimized: boolean;
    changes: string[];
    expectedImprovement: number;
  }> {
    const functions = this.edgeFunctions.get(regionId);
    const func = functions?.get(functionId);
    
    if (!func) {
      throw new Error(`Función no encontrada: ${functionId}`);
    }

    const changes: string[] = [];
    let expectedImprovement = 0;

    // Analizar métricas de uso
    const recentDeployments = this.deploymentHistory.filter(
      d => d.functionId === functionId && d.regionId === regionId
    ).slice(-20);

    if (recentDeployments.length === 0) {
      return { optimized: false, changes: [], expectedImprovement: 0 };
    }

    const avgExecutionTime = recentDeployments.reduce((sum, d) => sum + d.executionTime, 0) / recentDeployments.length;
    const avgColdStart = recentDeployments.reduce((sum, d) => sum + d.coldStartTime, 0) / recentDeployments.length;
    const errorRate = (recentDeployments.filter(d => d.status === 'failure').length / recentDeployments.length) * 100;

    // Optimizaciones basadas en métricas

    // 1. Optimizar memoria si hay mucha presión
    if (avgExecutionTime > func.timeout * 1000 * 0.8) {
      const oldMemory = func.memory;
      func.memory = Math.min(this.optimizationStrategies.memory.maximum, func.memory + 128);
      if (func.memory !== oldMemory) {
        changes.push(`Memoria aumentada de ${oldMemory}MB a ${func.memory}MB`);
        expectedImprovement += 10;
      }
    }

    // 2. Optimizar cold start
    if (avgColdStart > 1000) { // > 1 segundo
      const oldConcurrency = func.concurrency;
      func.concurrency = Math.min(this.optimizationStrategies.concurrency['high-volume'], func.concurrency + 1);
      if (func.concurrency !== oldConcurrency) {
        changes.push(`Concurrencia aumentada de ${oldConcurrency} a ${func.concurrency}`);
        expectedImprovement += 5;
      }
    }

    // 3. Reducir memoria si hay poco uso
    if (avgExecutionTime < func.timeout * 1000 * 0.3 && func.memory > this.optimizationStrategies.memory.low) {
      const oldMemory = func.memory;
      func.memory = Math.max(this.optimizationStrategies.memory.minimal, func.memory - 128);
      if (func.memory !== oldMemory) {
        changes.push(`Memoria reducida de ${oldMemory}MB a ${func.memory}MB para eficiencia`);
        expectedImprovement += 3;
      }
    }

    // 4. Ajustar timeout basado en patrones de uso
    if (avgExecutionTime > func.timeout * 1000 * 0.9) {
      const oldTimeout = func.timeout;
      func.timeout = Math.min(60, Math.ceil(avgExecutionTime / 1000 * 1.2));
      if (func.timeout !== oldTimeout) {
        changes.push(`Timeout aumentado de ${oldTimeout}s a ${func.timeout}s`);
        expectedImprovement += 2;
      }
    }

    return {
      optimized: changes.length > 0,
      changes,
      expectedImprovement: Math.round(expectedImprovement)
    };
  }

  /**
   * Obtiene el estado de todas las Edge Functions
   */
  getFunctionStatus(): {
    [regionId: string]: Array<{
      id: string;
      name: string;
      status: string;
      responseTime: number;
      coldStartTime: number;
      errorRate: number;
      memory: number;
      concurrency: number;
    }>;
  } {
    const status: any = {};

    for (const [regionId, functions] of this.edgeFunctions) {
      status[regionId] = Array.from(functions.values()).map(func => ({
        id: func.id,
        name: func.name,
        status: func.status,
        responseTime: func.responseTime,
        coldStartTime: func.coldStartTime,
        errorRate: Math.round(func.errorRate * 100) / 100,
        memory: func.memory,
        concurrency: func.concurrency
      }));
    }

    return status;
  }

  /**
   * Obtiene estadísticas de deployments
   */
  getDeploymentStats(): {
    totalDeployments: number;
    successRate: number;
    averageColdStart: number;
    averageExecutionTime: number;
    recentActivity: Array<{
      timestamp: Date;
      functionId: string;
      regionId: string;
      status: string;
    }>;
  } {
    const total = this.deploymentHistory.length;
    const successful = this.deploymentHistory.filter(d => d.status === 'success').length;
    const successRate = total > 0 ? (successful / total) * 100 : 0;

    const avgColdStart = total > 0 ? 
      this.deploymentHistory.reduce((sum, d) => sum + d.coldStartTime, 0) / total : 0;

    const avgExecutionTime = total > 0 ?
      this.deploymentHistory.reduce((sum, d) => sum + d.executionTime, 0) / total : 0;

    const recentActivity = this.deploymentHistory
      .slice(-10)
      .reverse()
      .map(d => ({
        timestamp: d.timestamp,
        functionId: d.functionId,
        regionId: d.regionId,
        status: d.status
      }));

    return {
      totalDeployments: total,
      successRate: Math.round(successRate * 100) / 100,
      averageColdStart: Math.round(avgColdStart),
      averageExecutionTime: Math.round(avgExecutionTime),
      recentActivity
    };
  }

  /**
   * Balancea carga entre funciones de una región
   */
  async balanceLoad(regionId: string): Promise<{
    balanced: boolean;
    adjustments: string[];
    loadDistribution: Array<{
      functionId: string;
      load: number;
      recommendedConcurrency: number;
    }>;
  }> {
    const functions = this.edgeFunctions.get(regionId);
    if (!functions) {
      throw new Error(`Región no encontrada: ${regionId}`);
    }

    const activeFunctions = Array.from(functions.values()).filter(f => f.status === 'active');
    const loadDistribution: Array<{
      functionId: string;
      load: number;
      recommendedConcurrency: number;
    }> = [];

    const adjustments: string[] = [];

    // Calcular carga actual (simulada)
    for (const func of activeFunctions) {
      const load = Math.random() * 100; // Simular 0-100% de carga
      const recommendedConcurrency = load > 80 ? 
        Math.min(this.optimizationStrategies.concurrency['high-volume'], Math.ceil(func.concurrency * 1.5)) :
        load < 20 ?
        Math.max(this.optimizationStrategies.concurrency.conservative, Math.floor(func.concurrency * 0.7)) :
        func.concurrency;

      loadDistribution.push({
        functionId: func.id,
        load,
        recommendedConcurrency
      });

      // Aplicar ajustes si es significativo
      if (Math.abs(recommendedConcurrency - func.concurrency) >= 2) {
        const oldConcurrency = func.concurrency;
        func.concurrency = recommendedConcurrency;
        adjustments.push(`${func.id}: concurrencia ${oldConcurrency} → ${recommendedConcurrency}`);
      }
    }

    return {
      balanced: adjustments.length > 0,
      adjustments,
      loadDistribution
    };
  }

  /**
   * Limpia el historial de deployments antiguo
   */
  cleanDeploymentHistory(maxAge: number = 7 * 24 * 60 * 60 * 1000): number { // Default: 7 días
    const cutoff = new Date(Date.now() - maxAge);
    const beforeCount = this.deploymentHistory.length;
    
    this.deploymentHistory = this.deploymentHistory.filter(d => d.timestamp >= cutoff);
    
    return beforeCount - this.deploymentHistory.length;
  }
}

// Instancia singleton
export const edgeOptimizer = new EdgeOptimizer();
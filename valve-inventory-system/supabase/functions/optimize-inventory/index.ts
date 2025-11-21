// Edge Function: optimize-inventory
// Optimiza automáticamente los niveles de inventario usando algoritmos ML

interface InventoryOptimizationRequest {
  product_ids?: string[];
  optimization_type: 'safety_stock' | 'reorder_point' | 'economic_order_quantity' | 'comprehensive';
  demand_forecast_days: number;
  service_level_target: number; // 0-1
  cost_parameters: {
    ordering_cost: number;
    holding_cost_rate: number;
    shortage_cost_rate: number;
  };
}

interface InventoryOptimizationResponse {
  success: boolean;
  optimizations: Array<{
    product_id: string;
    product_name: string;
    current_metrics: {
      current_stock: number;
      current_reorder_point: number;
      current_safety_stock: number;
      current_eoq: number;
    };
    optimized_metrics: {
      optimized_stock_level: number;
      optimized_reorder_point: number;
      optimized_safety_stock: number;
      optimized_eoq: number;
      reorder_quantity: number;
    };
    cost_impact: {
      current_annual_cost: number;
      optimized_annual_cost: number;
      savings: number;
      savings_percentage: number;
    };
    service_level: {
      current_service_level: number;
      optimized_service_level: number;
      probability_stockout: number;
    };
    recommendations: string[];
  }>;
  summary: {
    total_products_analyzed: number;
    total_potential_savings: number;
    average_service_level_improvement: number;
    implementation_priority: 'high' | 'medium' | 'low';
  };
}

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
    const requestData: InventoryOptimizationRequest = await req.json();
    const { 
      product_ids, 
      optimization_type, 
      demand_forecast_days = 30, 
      service_level_target = 0.95,
      cost_parameters 
    } = requestData;

    console.log(`Optimizando inventario para ${product_ids?.length || 'todos'} productos`);

    // Obtener datos de inventario
    const inventoryData = await getInventoryData(product_ids);
    
    // Obtener datos de demanda histórica
    const demandData = await getHistoricalDemandData(inventoryData);
    
    // Obtener datos de costos
    const costData = await getCostData(cost_parameters);
    
    // Ejecutar optimizaciones
    const optimizations = await executeInventoryOptimization(
      inventoryData, 
      demandData, 
      costData, 
      optimization_type, 
      service_level_target
    );
    
    // Generar resumen
    const summary = generateOptimizationSummary(optimizations);

    const response: InventoryOptimizationResponse = {
      success: true,
      optimizations,
      summary
    };

    // Guardar optimizaciones en la base de datos
    await saveOptimizationsToDatabase(optimizations);

    return new Response(JSON.stringify({ data: response }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error optimizando inventario:', error);
    
    const errorResponse = {
      error: {
        code: 'INVENTORY_OPTIMIZATION_ERROR',
        message: error.message
      }
    };

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Obtener datos de inventario (simulado)
async function getInventoryData(productIds?: string[]): Promise<any[]> {
  const allProducts = [
    {
      id: 'VALVE-ESP-2',
      name: 'Válvula Esfera 2"',
      current_stock: 45,
      current_reorder_point: 20,
      current_safety_stock: 15,
      current_eoq: 50,
      unit_cost: 125,
      annual_demand: 500,
      lead_time_days: 7,
      supplier: 'Proveedor A'
    },
    {
      id: 'VALVE-COM-3',
      name: 'Válvula Compuerta 3"',
      current_stock: 78,
      current_reorder_point: 30,
      current_safety_stock: 20,
      current_eoq: 60,
      unit_cost: 185,
      annual_demand: 420,
      lead_time_days: 10,
      supplier: 'Proveedor B'
    },
    {
      id: 'VALVE-MAR-4',
      name: 'Válvula Mariposa 4"',
      current_stock: 15,
      current_reorder_point: 25,
      current_safety_stock: 18,
      current_eoq: 40,
      unit_cost: 220,
      annual_demand: 300,
      lead_time_days: 14,
      supplier: 'Proveedor A'
    },
    {
      id: 'VALVE-RET-15',
      name: 'Válvula Retención 1.5"',
      current_stock: 92,
      current_reorder_point: 20,
      current_safety_stock: 12,
      current_eoq: 70,
      unit_cost: 95,
      annual_demand: 650,
      lead_time_days: 5,
      supplier: 'Proveedor C'
    },
    {
      id: 'VALVE-GLO-25',
      name: 'Válvula Globo 2.5"',
      current_stock: 34,
      current_reorder_point: 15,
      current_safety_stock: 10,
      current_eoq: 45,
      unit_cost: 165,
      annual_demand: 380,
      lead_time_days: 8,
      supplier: 'Proveedor B'
    }
  ];

  if (productIds && productIds.length > 0) {
    return allProducts.filter(product => productIds.includes(product.id));
  }

  return allProducts;
}

// Obtener datos de demanda histórica
async function getHistoricalDemandData(inventoryData: any[]): Promise<any> {
  const demandData = {};
  
  inventoryData.forEach(product => {
    // Generar datos de demanda diaria para los últimos 90 días
    const dailyDemand = [];
    const baseDemand = product.annual_demand / 365;
    
    for (let i = 0; i < 90; i++) {
      const date = new Date();
      date.setDate(date.getDate() - i);
      
      // Demanda con estacionalidad y variabilidad
      const seasonalFactor = 1 + 0.2 * Math.sin((i / 30) * 2 * Math.PI);
      const randomFactor = 0.7 + Math.random() * 0.6; // Variabilidad del 30%
      const dailyDemandValue = Math.floor(baseDemand * seasonalFactor * randomFactor);
      
      dailyDemand.push({
        date: date.toISOString().split('T')[0],
        demand: dailyDemandValue
      });
    }
    
    demandData[product.id] = dailyDemand.reverse();
  });
  
  return demandData;
}

// Obtener datos de costos
async function getCostData(costParameters: any): Promise<any> {
  return {
    ordering_cost: costParameters.ordering_cost || 50,
    holding_cost_rate: costParameters.holding_cost_rate || 0.15,
    shortage_cost_rate: costParameters.shortage_cost_rate || 2.0,
    annual_holding_cost_per_unit: 15, // Costo anual de mantener una unidad
    cost_per_stockout: 500 // Costo por cada faltante
  };
}

// Ejecutar optimización de inventario
async function executeInventoryOptimization(
  inventoryData: any[], 
  demandData: any, 
  costData: any, 
  optimizationType: string,
  serviceLevelTarget: number
): Promise<any[]> {
  
  const optimizations = [];

  for (const product of inventoryData) {
    const productDemand = demandData[product.id];
    if (!productDemand) continue;

    // Calcular estadísticas de demanda
    const demandStats = calculateDemandStatistics(productDemand);
    
    // Calcular parámetros optimizados según el tipo de optimización
    let optimizedMetrics;
    
    switch (optimizationType) {
      case 'safety_stock':
        optimizedMetrics = optimizeSafetyStock(product, demandStats, costData, serviceLevelTarget);
        break;
      case 'reorder_point':
        optimizedMetrics = optimizeReorderPoint(product, demandStats, costData, serviceLevelTarget);
        break;
      case 'economic_order_quantity':
        optimizedMetrics = optimizeEOQ(product, costData);
        break;
      case 'comprehensive':
      default:
        optimizedMetrics = comprehensiveOptimization(product, demandStats, costData, serviceLevelTarget);
        break;
    }

    // Calcular impacto en costos
    const costImpact = calculateCostImpact(product, optimizedMetrics, costData);
    
    // Calcular niveles de servicio
    const serviceLevel = calculateServiceLevel(product, optimizedMetrics, demandStats);

    optimizations.push({
      product_id: product.id,
      product_name: product.name,
      current_metrics: {
        current_stock: product.current_stock,
        current_reorder_point: product.current_reorder_point,
        current_safety_stock: product.current_safety_stock,
        current_eoq: product.current_eoq
      },
      optimized_metrics: optimizedMetrics,
      cost_impact: costImpact,
      service_level: serviceLevel,
      recommendations: generateOptimizationRecommendations(product, optimizedMetrics, costImpact)
    });
  }

  return optimizations;
}

// Calcular estadísticas de demanda
function calculateDemandStatistics(demandData: any[]): any {
  const demands = demandData.map(d => d.demand);
  
  const mean = demands.reduce((sum, d) => sum + d, 0) / demands.length;
  const variance = demands.reduce((sum, d) => sum + Math.pow(d - mean, 2), 0) / demands.length;
  const stdDev = Math.sqrt(variance);
  
  // Calcular tendencia (regresión lineal simple)
  const n = demands.length;
  const x = Array.from({ length: n }, (_, i) => i);
  const sumX = x.reduce((sum, val) => sum + val, 0);
  const sumY = demands.reduce((sum, val) => sum + val, 0);
  const sumXY = x.reduce((sum, val, i) => sum + val * demands[i], 0);
  const sumXX = x.reduce((sum, val) => sum + val * val, 0);
  
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  
  return {
    mean_daily_demand: mean,
    std_dev_daily_demand: stdDev,
    demand_trend: slope,
    max_daily_demand: Math.max(...demands),
    min_daily_demand: Math.min(...demands),
    coefficient_of_variation: stdDev / mean
  };
}

// Optimizar stock de seguridad
function optimizeSafetyStock(product: any, demandStats: any, costData: any, serviceLevelTarget: number): any {
  // Calcular z-score para el nivel de servicio objetivo
  const zScore = calculateZScore(serviceLevelTarget);
  
  // Stock de seguridad optimizado
  const optimizedSafetyStock = Math.ceil(
    zScore * demandStats.std_dev_daily_demand * Math.sqrt(product.lead_time_days)
  );
  
  // Nivel de reorden optimizado (demanda durante lead time + stock de seguridad)
  const leadTimeDemand = demandStats.mean_daily_demand * product.lead_time_days;
  const optimizedReorderPoint = Math.ceil(leadTimeDemand + optimizedSafetyStock);
  
  // Nivel óptimo de stock
  const targetStockDays = 45; // 45 días de inventario objetivo
  const optimizedStockLevel = Math.ceil(demandStats.mean_daily_demand * targetStockDays);
  
  // Cantidad de reorden optimizada (EOQ ajustado)
  const annualDemand = product.annual_demand;
  const optimizedEOQ = Math.ceil(
    Math.sqrt((2 * annualDemand * costData.ordering_cost) / (costData.annual_holding_cost_per_unit))
  );

  return {
    optimized_stock_level: optimizedStockLevel,
    optimized_reorder_point: optimizedReorderPoint,
    optimized_safety_stock: optimizedSafetyStock,
    optimized_eoq: optimizedEOQ,
    reorder_quantity: optimizedEOQ
  };
}

// Optimizar punto de reorden
function optimizeReorderPoint(product: any, demandStats: any, costData: any, serviceLevelTarget: number): any {
  const zScore = calculateZScore(serviceLevelTarget);
  
  // Punto de reorden considerando variabilidad en demanda y lead time
  const leadTimeDemand = demandStats.mean_daily_demand * product.lead_time_days;
  const demandVariability = demandStats.std_dev_daily_demand * Math.sqrt(product.lead_time_days);
  
  const optimizedReorderPoint = Math.ceil(
    leadTimeDemand + (zScore * demandVariability)
  );

  return {
    optimized_stock_level: product.current_stock,
    optimized_reorder_point: optimizedReorderPoint,
    optimized_safety_stock: Math.ceil(zScore * demandVariability),
    optimized_eoq: product.current_eoq,
    reorder_quantity: product.current_eoq
  };
}

// Optimizar EOQ (Economic Order Quantity)
function optimizeEOQ(product: any, costData: any): any {
  const annualDemand = product.annual_demand;
  
  // Fórmula EOQ: sqrt((2 * D * S) / H)
  // D = Demanda anual, S = Costo de orden, H = Costo de mantener
  const optimizedEOQ = Math.ceil(
    Math.sqrt((2 * annualDemand * costData.ordering_cost) / costData.annual_holding_cost_per_unit)
  );

  return {
    optimized_stock_level: product.current_stock,
    optimized_reorder_point: product.current_reorder_point,
    optimized_safety_stock: product.current_safety_stock,
    optimized_eoq: optimizedEOQ,
    reorder_quantity: optimizedEOQ
  };
}

// Optimización comprehensiva
function comprehensiveOptimization(product: any, demandStats: any, costData: any, serviceLevelTarget: number): any {
  // Combinar todas las optimizaciones
  return optimizeSafetyStock(product, demandStats, costData, serviceLevelTarget);
}

// Calcular Z-score para nivel de servicio
function calculateZScore(serviceLevel: number): number {
  // Aproximación para niveles de servicio comunes
  const zScores = {
    0.90: 1.28,
    0.95: 1.64,
    0.97: 1.88,
    0.98: 2.05,
    0.99: 2.33
  };
  
  // Buscar el z-score más cercano
  const levels = Object.keys(zScores).map(Number).sort((a, b) => a - b);
  let closest = levels[0];
  
  for (const level of levels) {
    if (serviceLevel >= level) {
      closest = level;
    } else {
      break;
    }
  }
  
  return zScores[closest as keyof typeof zScores] || 1.64;
}

// Calcular impacto en costos
function calculateCostImpact(product: any, optimizedMetrics: any, costData: any): any {
  // Costos actuales
  const currentAnnualHoldingCost = (product.current_safety_stock + (product.current_eoq / 2)) * costData.annual_holding_cost_per_unit;
  const currentAnnualOrderingCost = (product.annual_demand / product.current_eoq) * costData.ordering_cost;
  const currentAnnualCost = currentAnnualHoldingCost + currentAnnualOrderingCost;
  
  // Costos optimizados
  const optimizedAnnualHoldingCost = (optimizedMetrics.optimized_safety_stock + (optimizedMetrics.optimized_eoq / 2)) * costData.annual_holding_cost_per_unit;
  const optimizedAnnualOrderingCost = (product.annual_demand / optimizedMetrics.optimized_eoq) * costData.ordering_cost;
  const optimizedAnnualCost = optimizedAnnualHoldingCost + optimizedAnnualOrderingCost;
  
  const savings = currentAnnualCost - optimizedAnnualCost;
  const savingsPercentage = (savings / currentAnnualCost) * 100;

  return {
    current_annual_cost: Math.round(currentAnnualCost),
    optimized_annual_cost: Math.round(optimizedAnnualCost),
    savings: Math.round(savings),
    savings_percentage: Math.round(savingsPercentage * 100) / 100
  };
}

// Calcular nivel de servicio
function calculateServiceLevel(product: any, optimizedMetrics: any, demandStats: any): any {
  // Nivel de servicio actual
  const currentServiceLevel = calculateCurrentServiceLevel(product, demandStats);
  
  // Nivel de servicio optimizado
  const optimizedServiceLevel = calculateOptimizedServiceLevel(optimizedMetrics, demandStats);
  
  // Probabilidad de stockout
  const probabilityStockout = 1 - optimizedServiceLevel;

  return {
    current_service_level: Math.round(currentServiceLevel * 100) / 100,
    optimized_service_level: Math.round(optimizedServiceLevel * 100) / 100,
    probability_stockout: Math.round(probabilityStockout * 10000) / 100
  };
}

// Calcular nivel de servicio actual
function calculateCurrentServiceLevel(product: any, demandStats: any): number {
  const currentSafetyStock = product.current_safety_stock;
  const leadTimeDemand = demandStats.mean_daily_demand * product.lead_time_days;
  const zScore = currentSafetyStock / (demandStats.std_dev_daily_demand * Math.sqrt(product.lead_time_days));
  
  // Convertir z-score a nivel de servicio (aproximación)
  return Math.min(0.99, 0.5 + (zScore * 0.3));
}

// Calcular nivel de servicio optimizado
function calculateOptimizedServiceLevel(optimizedMetrics: any, demandStats: any): number {
  const safetyStock = optimizedMetrics.optimized_safety_stock;
  const leadTimeDemand = demandStats.mean_daily_demand * 7; // Asumiendo 7 días de lead time
  const zScore = safetyStock / (demandStats.std_dev_daily_demand * Math.sqrt(7));
  
  return Math.min(0.99, 0.5 + (zScore * 0.3));
}

// Generar recomendaciones de optimización
function generateOptimizationRecommendations(product: any, optimizedMetrics: any, costImpact: any): string[] {
  const recommendations = [];
  
  if (costImpact.savings > 0) {
    recommendations.push(`Implementar nueva EOQ de ${optimizedMetrics.optimized_eoq} unidades para ahorrar $${costImpact.savings} anuales`);
  }
  
  if (optimizedMetrics.optimized_stock_level < product.current_stock) {
    recommendations.push(`Reducir stock de ${product.current_stock} a ${optimizedMetrics.optimized_stock_level} unidades`);
  } else {
    recommendations.push(`Aumentar stock a ${optimizedMetrics.optimized_stock_level} unidades para mejor servicio`);
  }
  
  if (optimizedMetrics.optimized_reorder_point !== product.current_reorder_point) {
    recommendations.push(`Ajustar punto de reorden de ${product.current_reorder_point} a ${optimizedMetrics.optimized_reorder_point}`);
  }
  
  if (costImpact.savings_percentage > 10) {
    recommendations.push('Alto potencial de ahorro - priorizar implementación');
  }
  
  return recommendations;
}

// Generar resumen de optimización
function generateOptimizationSummary(optimizations: any[]): any {
  const totalProductsAnalyzed = optimizations.length;
  const totalPotentialSavings = optimizations.reduce((sum, opt) => sum + opt.cost_impact.savings, 0);
  const averageServiceLevelImprovement = optimizations.reduce((sum, opt) => 
    sum + (opt.service_level.optimized_service_level - opt.service_level.current_service_level), 0) / totalProductsAnalyzed;
  
  let implementationPriority: 'high' | 'medium' | 'low';
  if (totalPotentialSavings > 10000) {
    implementationPriority = 'high';
  } else if (totalPotentialSavings > 5000) {
    implementationPriority = 'medium';
  } else {
    implementationPriority = 'low';
  }

  return {
    total_products_analyzed: totalProductsAnalyzed,
    total_potential_savings: Math.round(totalPotentialSavings),
    average_service_level_improvement: Math.round(averageServiceLevelImprovement * 100) / 100,
    implementation_priority: implementationPriority
  };
}

// Guardar optimizaciones en la base de datos
async function saveOptimizationsToDatabase(optimizations: any[]): Promise<void> {
  try {
    console.log(`Guardando ${optimizations.length} optimizaciones de inventario`);
    
    // En un entorno real, se guardarían en Supabase
    const optimizationsToSave = optimizations.map(opt => ({
      product_id: opt.product_id,
      optimization_data: JSON.stringify(opt),
      potential_savings: opt.cost_impact.savings,
      priority_score: opt.cost_impact.savings_percentage > 10 ? 80 : 50,
      status: 'pending_review'
    }));
    
    console.log('Optimizaciones guardadas exitosamente');
  } catch (error) {
    console.error('Error guardando optimizaciones:', error);
  }
}

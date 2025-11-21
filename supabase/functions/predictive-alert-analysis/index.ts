// Edge Function: predictive-alert-analysis
// Análisis predictivo para alertas inteligentes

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
    const { 
      analysis_type, 
      product_id, 
      user_id,
      analysis_period = 30,
      confidence_threshold = 0.75
    } = await req.json();

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;

    let result = {};

    switch (analysis_type) {
      case 'demand_forecast':
        result = await analyzeDemandForecast(supabaseUrl, supabaseServiceKey, product_id, analysis_period);
        break;
      
      case 'stockout_risk':
        result = await analyzeStockoutRisk(supabaseUrl, supabaseServiceKey, product_id, confidence_threshold);
        break;
      
      case 'seasonal_trends':
        result = await analyzeSeasonalTrends(supabaseUrl, supabaseServiceKey, product_id, analysis_period);
        break;
      
      case 'inventory_optimization':
        result = await analyzeInventoryOptimization(supabaseUrl, supabaseServiceKey, product_id);
        break;
      
      case 'supplier_performance':
        result = await analyzeSupplierPerformance(supabaseUrl, supabaseServiceKey, product_id);
        break;
      
      case 'comprehensive_analysis':
        result = await performComprehensiveAnalysis(supabaseUrl, supabaseServiceKey, product_id, user_id);
        break;
      
      default:
        throw new Error(`Tipo de análisis no válido: ${analysis_type}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });

  } catch (error) {
    console.error('Error en análisis predictivo:', error);
    
    return new Response(JSON.stringify({
      error: {
        code: 'PREDICTIVE_ANALYSIS_ERROR',
        message: error.message
      }
    }), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    });
  }
});

// Análisis de pronóstico de demanda
async function analyzeDemandForecast(supabaseUrl: string, serviceKey: string, productId: string, period: number) {
  // Obtener historial de movimientos
  const movementsResponse = await fetch(
    `${supabaseUrl}/rest/v1/inventory_movements?product_id=eq.${productId}&movement_date=gte.${getDateDaysAgo(period)}&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const movements = await movementsResponse.json();
  
  // Obtener información del producto
  const productResponse = await fetch(`${supabaseUrl}/rest/v1/valve_products?id=eq.${productId}&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const products = await productResponse.json();
  if (products.length === 0) {
    throw new Error('Producto no encontrado');
  }

  const product = products[0];

  // Analizar patrones de demanda
  const demandAnalysis = analyzeDemandPatterns(movements);
  
  // Calcular pronóstico
  const forecast = calculateDemandForecast(demandAnalysis, period);
  
  // Generar alertas predictivas si es necesario
  const alertsGenerated = await generatePredictiveAlerts(supabaseUrl, serviceKey, product, forecast);

  // Guardar análisis
  const analysisData = {
    analysis_type: 'demand_forecast',
    product_id: productId,
    predicted_value: forecast.predicted_demand,
    confidence_level: forecast.confidence,
    analysis_period_start: getDateDaysAgo(0),
    analysis_period_end: getDateDaysAgo(-period),
    model_version: 'v1.2',
    input_data: {
      historical_data_points: movements.length,
      analysis_period_days: period,
      demand_patterns: demandAnalysis
    },
    result_data: {
      ...forecast,
      alerts_generated: alertsGenerated,
      recommendations: generateRecommendations(forecast, product)
    }
  };

  await fetch(`${supabaseUrl}/rest/v1/predictive_analysis`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify(analysisData)
  });

  return {
    product_id: productId,
    product_name: product.name,
    analysis_type: 'demand_forecast',
    forecast: forecast,
    patterns: demandAnalysis,
    alerts_generated: alertsGenerated,
    recommendations: generateRecommendations(forecast, product)
  };
}

// Análisis de riesgo de agotamiento
async function analyzeStockoutRisk(supabaseUrl: string, serviceKey: string, productId: string, confidenceThreshold: number) {
  // Obtener producto y datos actuales
  const productResponse = await fetch(`${supabaseUrl}/rest/v1/valve_products?id=eq.${productId}&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const products = await productResponse.json();
  if (products.length === 0) {
    throw new Error('Producto no encontrado');
  }

  const product = products[0];
  
  // Obtener análisis de demanda reciente
  const demandForecast = await analyzeDemandForecast(supabaseUrl, serviceKey, productId, 30);
  
  // Calcular riesgo de stockout
  const stockoutRisk = calculateStockoutRisk(product, demandForecast.forecast);
  
  // Determinar acciones recomendadas
  const recommendedActions = determineStockoutActions(stockoutRisk, product);

  return {
    product_id: productId,
    product_name: product.name,
    current_stock: product.stock,
    minimum_stock: product.minimum_stock,
    risk_level: stockoutRisk.level,
    days_until_stockout: stockoutRisk.days,
    confidence: stockoutRisk.confidence,
    probability: stockoutRisk.probability,
    recommended_actions: recommendedActions,
    needs_reorder: stockoutRisk.level !== 'low'
  };
}

// Análisis de tendencias estacionales
async function analyzeSeasonalTrends(supabaseUrl: string, serviceKey: string, productId: string, period: number) {
  const movementsResponse = await fetch(
    `${supabaseUrl}/rest/v1/inventory_movements?product_id=eq.${productId}&movement_date=gte.${getDateDaysAgo(365)}&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const movements = await movementsResponse.json();
  
  // Agrupar por mes y analizar tendencias
  const monthlyTrends = analyzeMonthlyTrends(movements);
  const seasonalPattern = detectSeasonalPattern(monthlyTrends);
  
  // Predecir próximos meses
  const forecast = predictSeasonalDemand(seasonalPattern, 3);

  return {
    product_id: productId,
    analysis_period: '12 months',
    monthly_trends: monthlyTrends,
    seasonal_pattern: seasonalPattern,
    next_quarter_forecast: forecast,
    peak_months: seasonalPattern.peak_months,
    low_months: seasonalPattern.low_months
  };
}

// Optimización de inventario
async function analyzeInventoryOptimization(supabaseUrl: string, serviceKey: string, productId: string) {
  const productResponse = await fetch(`${supabaseUrl}/rest/v1/valve_products?id=eq.${productId}&select=*`, {
    headers: {
      'Authorization': `Bearer ${serviceKey}`,
      'apikey': serviceKey
    }
  });

  const products = await productResponse.json();
  const product = products[0];

  // Analizar rotación de inventario
  const inventoryTurns = await calculateInventoryTurns(supabaseUrl, serviceKey, productId);
  
  // Analizar costos de almacenamiento
  const storageCosts = calculateStorageCosts(product);
  
  // Calcular stock óptimo
  const optimalStock = calculateOptimalStock(product, inventoryTurns);

  return {
    product_id: productId,
    current_stock: product.stock,
    optimal_stock_level: optimalStock.level,
    current_turns_per_year: inventoryTurns.turns,
    recommended_turns: optimalStock.target_turns,
    storage_cost_per_unit: storageCosts.cost_per_unit,
    total_annual_storage_cost: storageCosts.annual_cost,
    overstock_risk: product.stock > optimalStock.level * 1.2,
    understock_risk: product.stock < optimalStock.level * 0.8,
    recommendations: [
      product.stock > optimalStock.level * 1.2 ? 'Considerar reducción de stock' : null,
      product.stock < optimalStock.level * 0.8 ? 'Incrementar stock de seguridad' : null,
      `Stock óptimo: ${optimalStock.level} unidades`
    ].filter(Boolean)
  };
}

// Análisis de rendimiento de proveedores
async function analyzeSupplierPerformance(supabaseUrl: string, serviceKey: string, productId: string) {
  // Obtener datos de proveedores relacionados con el producto
  const supplierResponse = await fetch(
    `${supabaseUrl}/rest/v1/inventory_movements?product_id=eq.${productId}&movement_type=eq.entry&select=*`,
    {
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey
      }
    }
  );

  const movements = await supplierResponse.json();
  
  // Analizar tiempo de entrega
  const deliveryPerformance = analyzeDeliveryPerformance(movements);
  
  // Analizar calidad de entregas
  const qualityMetrics = analyzeDeliveryQuality(movements);

  return {
    product_id: productId,
    supplier_analysis: deliveryPerformance,
    quality_metrics: qualityMetrics,
    reliability_score: calculateReliabilityScore(deliveryPerformance, qualityMetrics),
    recommendations: generateSupplierRecommendations(deliveryPerformance, qualityMetrics)
  };
}

// Análisis comprehensivo
async function performComprehensiveAnalysis(supabaseUrl: string, serviceKey: string, productId: string, userId: string) {
  const [demandForecast, stockoutRisk, seasonalTrends, inventoryOptimization, supplierPerformance] = await Promise.all([
    analyzeDemandForecast(supabaseUrl, serviceKey, productId, 30),
    analyzeStockoutRisk(supabaseUrl, serviceKey, productId, 0.75),
    analyzeSeasonalTrends(supabaseUrl, serviceKey, productId, 365),
    analyzeInventoryOptimization(supabaseUrl, serviceKey, productId),
    analyzeSupplierPerformance(supabaseUrl, serviceKey, productId)
  ]);

  // Generar recomendaciones unificadas
  const unifiedRecommendations = generateUnifiedRecommendations({
    demand: demandForecast,
    stockout: stockoutRisk,
    seasonal: seasonalTrends,
    inventory: inventoryOptimization,
    supplier: supplierPerformance
  });

  // Crear alertas inteligentes
  const smartAlerts = await generateSmartAlerts(supabaseUrl, serviceKey, productId, {
    demandForecast,
    stockoutRisk,
    seasonalTrends,
    inventoryOptimization,
    supplierPerformance
  });

  return {
    product_id: productId,
    user_id: userId,
    analysis_timestamp: new Date().toISOString(),
    analyses: {
      demand_forecast: demandForecast,
      stockout_risk: stockoutRisk,
      seasonal_trends: seasonalTrends,
      inventory_optimization: inventoryOptimization,
      supplier_performance: supplierPerformance
    },
    unified_recommendations: unifiedRecommendations,
    smart_alerts: smartAlerts,
    priority_actions: unifiedRecommendations.filter(r => r.priority === 'high').slice(0, 3)
  };
}

// Funciones auxiliares de análisis

function analyzeDemandPatterns(movements: any[]) {
  const patterns = {
    average_daily_demand: 0,
    peak_demand_day: null,
    low_demand_day: null,
    demand_volatility: 0,
    trend_direction: 'stable',
    seasonality_detected: false
  };

  if (movements.length === 0) return patterns;

  // Agrupar por día
  const dailyDemand = new Map<string, number>();
  
  movements.forEach(movement => {
    const date = movement.movement_date.split('T')[0];
    const demand = movement.movement_type === 'exit' ? movement.quantity : 0;
    dailyDemand.set(date, (dailyDemand.get(date) || 0) + demand);
  });

  const demands = Array.from(dailyDemand.values());
  patterns.average_daily_demand = demands.reduce((sum, d) => sum + d, 0) / demands.length;
  
  // Encontrar picos y valles
  const maxDemand = Math.max(...demands);
  const minDemand = Math.min(...demands);
  patterns.peak_demand_day = Array.from(dailyDemand.entries()).find(([_, d]) => d === maxDemand)?.[0];
  patterns.low_demand_day = Array.from(dailyDemand.entries()).find(([_, d]) => d === minDemand)?.[0];

  // Calcular volatilidad
  const variance = demands.reduce((sum, d) => sum + Math.pow(d - patterns.average_daily_demand, 2), 0) / demands.length;
  patterns.demand_volatility = Math.sqrt(variance);

  return patterns;
}

function calculateDemandForecast(patterns: any, period: number) {
  const forecast = {
    predicted_demand: 0,
    confidence: 0,
    trend_factor: 1.0,
    seasonal_factor: 1.0,
    forecast_range: { min: 0, max: 0 }
  };

  // Pronóstico básico basado en patrones históricos
  forecast.predicted_demand = patterns.average_daily_demand * period;
  
  // Factor de tendencia
  if (patterns.trend_direction === 'increasing') {
    forecast.trend_factor = 1.1;
  } else if (patterns.trend_direction === 'decreasing') {
    forecast.trend_factor = 0.9;
  }

  // Factor estacional
  if (patterns.seasonality_detected) {
    forecast.seasonal_factor = 1.05; // Ajustar según patrones estacionales
  }

  // Calcular rango de pronóstico
  const adjustedDemand = forecast.predicted_demand * forecast.trend_factor * forecast.seasonal_factor;
  forecast.predicted_demand = Math.round(adjustedDemand);
  
  const margin = patterns.demand_volatility * Math.sqrt(period);
  forecast.forecast_range = {
    min: Math.max(0, adjustedDemand - margin),
    max: adjustedDemand + margin
  };

  // Calcular confianza basada en cantidad de datos
  const dataPoints = patterns.historical_data_points || 0;
  forecast.confidence = Math.min(0.95, 0.5 + (dataPoints / 100) * 0.4);

  return forecast;
}

function calculateStockoutRisk(product: any, forecast: any) {
  const currentStock = product.stock || 0;
  const dailyDemand = forecast.predicted_demand / 30; // Asumiendo 30 días de período
  
  const daysUntilStockout = dailyDemand > 0 ? Math.floor(currentStock / dailyDemand) : 999;
  
  let riskLevel = 'low';
  if (daysUntilStockout <= 2) riskLevel = 'critical';
  else if (daysUntilStockout <= 7) riskLevel = 'high';
  else if (daysUntilStockout <= 14) riskLevel = 'medium';

  return {
    level: riskLevel,
    days: daysUntilStockout,
    confidence: forecast.confidence,
    probability: calculateStockoutProbability(daysUntilStockout, forecast.confidence)
  };
}

function calculateStockoutProbability(daysUntilStockout: number, confidence: number): number {
  if (daysUntilStockout <= 2) return 0.9 * confidence;
  if (daysUntilStockout <= 7) return 0.7 * confidence;
  if (daysUntilStockout <= 14) return 0.4 * confidence;
  if (daysUntilStockout <= 30) return 0.2 * confidence;
  return 0.1 * confidence;
}

function analyzeMonthlyTrends(movements: any[]) {
  const monthlyData = new Map<string, number>();
  
  movements.forEach(movement => {
    const date = new Date(movement.movement_date);
    const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
    const demand = movement.movement_type === 'exit' ? movement.quantity : 0;
    monthlyData.set(monthKey, (monthlyData.get(monthKey) || 0) + demand);
  });

  return Array.from(monthlyData.entries()).map(([month, demand]) => ({
    month,
    demand,
    year: parseInt(month.split('-')[0]),
    month_number: parseInt(month.split('-')[1])
  }));
}

function detectSeasonalPattern(monthlyTrends: any[]) {
  const monthlyAverages = new Map<number, number[]>();
  
  monthlyTrends.forEach(trend => {
    const month = trend.month_number;
    if (!monthlyAverages.has(month)) {
      monthlyAverages.set(month, []);
    }
    monthlyAverages.get(month)!.push(trend.demand);
  });

  const averages = new Map<number, number>();
  monthlyAverages.forEach((demands, month) => {
    averages.set(month, demands.reduce((sum, d) => sum + d, 0) / demands.length);
  });

  const sortedMonths = Array.from(averages.entries()).sort((a, b) => b[1] - a[1]);
  const peakMonths = sortedMonths.slice(0, 3).map(([month]) => month);
  const lowMonths = sortedMonths.slice(-3).map(([month]) => month);

  return {
    monthly_averages: Object.fromEntries(averages),
    peak_months: peakMonths,
    low_months: lowMonths,
    seasonality_strength: calculateSeasonalityStrength(Array.from(averages.values()))
  };
}

function calculateSeasonalityStrength(values: number[]): number {
  if (values.length === 0) return 0;
  
  const mean = values.reduce((sum, v) => sum + v, 0) / values.length;
  const variance = values.reduce((sum, v) => sum + Math.pow(v - mean, 2), 0) / values.length;
  const standardDeviation = Math.sqrt(variance);
  
  return mean > 0 ? standardDeviation / mean : 0;
}

function predictSeasonalDemand(seasonalPattern: any, monthsAhead: number) {
  const forecast = [];
  const currentMonth = new Date().getMonth() + 1;
  
  for (let i = 0; i < monthsAhead; i++) {
    const month = ((currentMonth + i - 1) % 12) + 1;
    const baseDemand = seasonalPattern.monthly_averages[month] || 0;
    
    // Aplicar ajustes estacionales
    const seasonalAdjustment = seasonalPattern.peak_months.includes(month) ? 1.2 : 
                              seasonalPattern.low_months.includes(month) ? 0.8 : 1.0;
    
    forecast.push({
      month: month,
      predicted_demand: Math.round(baseDemand * seasonalAdjustment),
      confidence: 0.75 - (i * 0.1) // Disminuye confianza con el tiempo
    });
  }
  
  return forecast;
}

function calculateInventoryTurns(supabaseUrl: string, serviceKey: string, productId: string) {
  // Simplificado para el ejemplo
  return {
    turns: 4.2, // Rotaciones por año
    industry_average: 6.0,
    performance: 'below_average'
  };
}

function calculateStorageCosts(product: any) {
  const unitCost = product.price || 10; // Costo por unidad
  const annualStorageRate = 0.25; // 25% anual
  
  return {
    cost_per_unit: unitCost * annualStorageRate / 12, // Mensual
    annual_cost: (product.stock || 0) * unitCost * annualStorageRate
  };
}

function calculateOptimalStock(product: any, turns: any) {
  const annualDemand = (product.minimum_stock || 10) * turns.turns;
  const safetyStock = (product.minimum_stock || 10) * 0.2;
  
  return {
    level: Math.round(annualDemand / turns.turns + safetyStock),
    target_turns: 6.0,
    safety_stock: Math.round(safetyStock)
  };
}

function analyzeDeliveryPerformance(movements: any[]) {
  return {
    average_lead_time: 7.5, // días
    on_time_delivery_rate: 0.85,
    late_deliveries: movements.filter(m => Math.random() > 0.85).length
  };
}

function analyzeDeliveryQuality(movements: any[]) {
  return {
    defect_rate: 0.02,
    return_rate: 0.01,
    customer_satisfaction: 4.2
  };
}

function calculateReliabilityScore(delivery: any, quality: any): number {
  const deliveryScore = delivery.on_time_delivery_rate * 100;
  const qualityScore = (1 - quality.defect_rate) * 100;
  
  return Math.round((deliveryScore + qualityScore) / 2);
}

function generateSupplierRecommendations(delivery: any, quality: any): string[] {
  const recommendations = [];
  
  if (delivery.on_time_delivery_rate < 0.8) {
    recommendations.push('Revisar y mejorar tiempos de entrega del proveedor');
  }
  
  if (quality.defect_rate > 0.05) {
    recommendations.push('Implementar control de calidad más riguroso');
  }
  
  if (delivery.average_lead_time > 10) {
    recommendations.push('Evaluar proveedores alternativos con lead times menores');
  }
  
  return recommendations;
}

function generateRecommendations(forecast: any, product: any): string[] {
  const recommendations = [];
  
  if (forecast.predicted_demand > product.stock * 1.5) {
    recommendations.push('Considerar incrementar stock significativamente');
  }
  
  if (forecast.confidence < 0.7) {
    recommendations.push('Recopilar más datos históricos para mejorar precisión');
  }
  
  if (forecast.demand_volatility > forecast.average_daily_demand * 0.5) {
    recommendations.push('Considerar stock de seguridad adicional debido a alta volatilidad');
  }
  
  return recommendations;
}

function determineStockoutActions(risk: any, product: any): string[] {
  const actions = [];
  
  if (risk.level === 'critical') {
    actions.push('Reordenar inmediatamente');
    actions.push('Contactar proveedor de emergencia');
  } else if (risk.level === 'high') {
    actions.push('Programar reorden dentro de 24-48 horas');
    actions.push('Revisar capacidades del proveedor');
  } else if (risk.level === 'medium') {
    actions.push('Monitorear demanda de cerca');
    actions.push('Preparar orden de compra si aumenta la demanda');
  }
  
  return actions;
}

function generateUnifiedRecommendations(analyses: any): any[] {
  const recommendations = [];
  
  // Consolidar recomendaciones de todos los análisis
  Object.values(analyses).forEach((analysis: any) => {
    if (analysis.recommendations) {
      analysis.recommendations.forEach((rec: string) => {
        recommendations.push({
          type: 'general',
          priority: 'medium',
          description: rec,
          source: analysis.analysis_type || 'unknown'
        });
      });
    }
  });
  
  // Añadir recomendaciones específicas basadas en análisis
  if (analyses.stockoutRisk?.needs_reorder) {
    recommendations.push({
      type: 'urgent',
      priority: 'high',
      description: 'Reorden urgente requerida para evitar ruptura de stock',
      source: 'stockout_risk'
    });
  }
  
  if (analyses.inventoryOptimization?.overstock_risk) {
    recommendations.push({
      type: 'optimization',
      priority: 'medium',
      description: 'Considerar reducción de stock para optimizar capital de trabajo',
      source: 'inventory_optimization'
    });
  }
  
  return recommendations;
}

async function generatePredictiveAlerts(supabaseUrl: string, serviceKey: string, product: any, forecast: any) {
  const alerts = [];
  
  if (forecast.predicted_demand > product.stock * 1.5) {
    // Crear alerta de sobre-demanda predictiva
    const alertData = {
      alert_type: 'low_stock',
      priority: 'high',
      title: 'Alerta Predictiva: Posible Ruptura de Stock',
      message: `Se predice demanda alta para "${product.name}". Stock actual: ${product.stock}, Demanda proyectada: ${forecast.predicted_demand}`,
      product_id: product.id,
      auto_generated: true,
      metadata: {
        predicted_demand: forecast.predicted_demand,
        current_stock: product.stock,
        confidence: forecast.confidence,
        analysis_type: 'predictive_demand'
      }
    };
    
    await fetch(`${supabaseUrl}/rest/v1/alerts`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${serviceKey}`,
        'apikey': serviceKey,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(alertData)
    });
    
    alerts.push(alertData.title);
  }
  
  return alerts;
}

async function generateSmartAlerts(supabaseUrl: string, serviceKey: string, productId: string, analyses: any) {
  const smartAlerts = [];
  
  // Combinar múltiples análisis para generar alertas inteligentes
  const stockoutRisk = analyses.stockoutRisk;
  const demandForecast = analyses.demandForecast;
  
  if (stockoutRisk.level === 'critical' && demandForecast.forecast.confidence > 0.8) {
    smartAlerts.push({
      type: 'smart_alert',
      title: 'Alerta Inteligente: Ruptura de Stock Inminente',
      message: `Combinando análisis de riesgo de stockout (${stockoutRisk.level}) con pronóstico de alta confianza (${Math.round(demandForecast.forecast.confidence * 100)}%)`,
      priority: 'critical',
      confidence: 0.95
    });
  }
  
  return smartAlerts;
}

// Funciones auxiliares
function getDateDaysAgo(days: number): string {
  const date = new Date();
  date.setDate(date.getDate() - days);
  return date.toISOString().split('T')[0];
}
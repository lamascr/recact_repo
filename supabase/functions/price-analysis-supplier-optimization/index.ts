/**
 * Edge Function: Price Analysis & Supplier Optimization
 * Servicio de análisis de precios dinámicos y optimización de proveedores
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

interface PriceAnalysisRequest {
  product_ids?: string[];
  supplier_ids?: string[];
  analysis_type?: 'current' | 'historical' | 'predictive' | 'comparative';
  timeframe?: number; // días
}

interface PriceAnalysisResponse {
  price_analysis: {
    current_prices: PricePoint[];
    price_trends: PriceTrend[];
    market_opportunities: PriceOpportunity[];
  };
  supplier_optimization: {
    supplier_rankings: SupplierRanking[];
    optimization_recommendations: OptimizationRecommendation[];
    cost_savings_analysis: CostSavingsAnalysis;
  };
  market_intelligence: {
    price_volatility: PriceVolatility;
    seasonal_patterns: SeasonalPattern[];
    competitive_analysis: CompetitiveInsight[];
  };
}

interface PricePoint {
  product_id: string;
  product_name: string;
  supplier_id: string;
  supplier_name: string;
  current_price: number;
  price_change_24h: number;
  price_change_7d: number;
  price_change_30d: number;
  availability: 'in_stock' | 'limited' | 'out_of_stock';
  min_order_quantity: number;
  lead_time_days: number;
  last_updated: string;
}

interface PriceTrend {
  product_id: string;
  trend_direction: 'increasing' | 'decreasing' | 'stable' | 'volatile';
  trend_strength: number; // 0-1
  volatility_score: number; // 0-1
  predicted_change_7d: number;
  confidence: number;
  key_factors: string[];
}

interface PriceOpportunity {
  opportunity_type: 'price_drop' | 'bulk_discount' | 'promotional' | 'market_gap';
  product_id: string;
  description: string;
  potential_savings: number;
  urgency: 'low' | 'medium' | 'high' | 'critical';
  expires_at: string;
  recommended_action: string;
}

interface SupplierRanking {
  supplier_id: string;
  supplier_name: string;
  overall_score: number;
  price_score: number; // 0-1
  quality_score: number; // 0-1
  delivery_score: number; // 0-1
  reliability_score: number; // 0-1
  total_orders: number;
  average_lead_time: number;
  recommendation_reasons: string[];
}

interface OptimizationRecommendation {
  recommendation_type: 'supplier_switch' | 'consolidation' | 'timing' | 'negotiation';
  current_supplier: string;
  recommended_supplier: string;
  estimated_savings: number;
  implementation_complexity: 'low' | 'medium' | 'high';
  risk_assessment: 'low' | 'medium' | 'high';
  action_plan: string[];
}

interface CostSavingsAnalysis {
  total_potential_savings: number;
  immediate_opportunities: number;
  medium_term_opportunities: number;
  long_term_opportunities: number;
  implementation_roadmap: ImplementationStep[];
}

interface ImplementationStep {
  phase: 'immediate' | 'short_term' | 'medium_term' | 'long_term';
  action: string;
  estimated_savings: number;
  timeline: string;
  dependencies: string[];
}

interface PriceVolatility {
  product_id: string;
  volatility_score: number;
  volatility_trend: 'increasing' | 'decreasing' | 'stable';
  risk_level: 'low' | 'medium' | 'high';
  hedging_recommendations: string[];
}

interface SeasonalPattern {
  product_id: string;
  season: string;
  price_tendency: 'higher' | 'lower' | 'variable';
  price_variation: number; // percentage
  best_buying_period: string;
  worst_buying_period: string;
}

interface CompetitiveInsight {
  market_position: 'leader' | 'challenger' | 'follower';
  price_competitiveness: number; // 0-1
  unique_advantages: string[];
  market_threats: string[];
  strategic_recommendations: string[];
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
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const requestData: PriceAnalysisRequest = await req.json();
    const { 
      product_ids, 
      supplier_ids, 
      analysis_type = 'current', 
      timeframe = 30 
    } = requestData;

    // Obtener productos del inventario
    let productsQuery = supabaseClient
      .from('valve_products')
      .select('*')
      .eq('status', 'active');

    if (product_ids && product_ids.length > 0) {
      productsQuery = productsQuery.in('id', product_ids);
    }

    const { data: products, error: productsError } = await productsQuery;

    if (productsError) {
      throw new Error(`Error fetching products: ${productsError.message}`);
    }

    if (!products || products.length === 0) {
      throw new Error('No products found');
    }

    // Obtener datos de análisis de proveedores
    const { data: supplierAnalysis } = await supabaseClient
      .from('supplier_analysis')
      .select('*');

    // Realizar análisis de precios
    const priceAnalysis = await performPriceAnalysis(products, timeframe);

    // Realizar optimización de proveedores
    const supplierOptimization = await performSupplierOptimization(products, supplierAnalysis || []);

    // Generar inteligencia de mercado
    const marketIntelligence = await generateMarketIntelligence(products, timeframe);

    const response: PriceAnalysisResponse = {
      price_analysis: priceAnalysis,
      supplier_optimization: supplierOptimization,
      market_intelligence: marketIntelligence
    };

    return new Response(
      JSON.stringify({ success: true, data: response }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Price Analysis Error:', error);
    
    return new Response(
      JSON.stringify({
        error: {
          code: 'PRICE_ANALYSIS_ERROR',
          message: error.message
        }
      }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});

/**
 * Realizar análisis de precios
 */
async function performPriceAnalysis(products: any[], timeframe: number): Promise<any> {
  const current_prices: PricePoint[] = [];
  const price_trends: PriceTrend[] = [];
  const market_opportunities: PriceOpportunity[] = [];

  for (const product of products) {
    // Simular datos de precios actuales (en producción vendrían de APIs de proveedores)
    const pricePoint = generatePricePoint(product);
    current_prices.push(pricePoint);

    // Analizar tendencias de precios
    const trend = analyzePriceTrend(product, timeframe);
    price_trends.push(trend);

    // Identificar oportunidades
    const opportunities = identifyPriceOpportunities(product, pricePoint, trend);
    market_opportunities.push(...opportunities);
  }

  return {
    current_prices,
    price_trends,
    market_opportunities: market_opportunities.sort((a, b) => b.potential_savings - a.potential_savings)
  };
}

/**
 * Generar punto de precio actual
 */
function generatePricePoint(product: any): PricePoint {
  const basePrice = product.unit_price || Math.random() * 1000 + 100;
  const priceVariation = (Math.random() - 0.5) * 0.2; // ±10%
  const currentPrice = basePrice * (1 + priceVariation);

  const suppliers = ['ValvesCorp Industries', 'HydroTech Solutions', 'FlowControl Systems'];
  const randomSupplier = suppliers[Math.floor(Math.random() * suppliers.length)];

  return {
    product_id: product.id,
    product_name: product.name,
    supplier_id: `supplier_${Math.floor(Math.random() * 3) + 1}`,
    supplier_name: randomSupplier,
    current_price: Math.round(currentPrice * 100) / 100,
    price_change_24h: (Math.random() - 0.5) * 0.05, // ±2.5%
    price_change_7d: (Math.random() - 0.5) * 0.15, // ±7.5%
    price_change_30d: (Math.random() - 0.5) * 0.30, // ±15%
    availability: Math.random() > 0.1 ? 'in_stock' : (Math.random() > 0.5 ? 'limited' : 'out_of_stock'),
    min_order_quantity: Math.floor(Math.random() * 10) + 1,
    lead_time_days: Math.floor(Math.random() * 14) + 7,
    last_updated: new Date().toISOString()
  };
}

/**
 * Analizar tendencia de precios
 */
function analyzePriceTrend(product: any, timeframe: number): PriceTrend {
  const directions = ['increasing', 'decreasing', 'stable', 'volatile'] as const;
  const direction = directions[Math.floor(Math.random() * directions.length)];
  
  const trendStrength = Math.random();
  const volatilityScore = Math.random();
  
  let predictedChange = 0;
  switch (direction) {
    case 'increasing':
      predictedChange = Math.random() * 0.1; // Hasta +10%
      break;
    case 'decreasing':
      predictedChange = -Math.random() * 0.1; // Hasta -10%
      break;
    case 'stable':
      predictedChange = (Math.random() - 0.5) * 0.02; // ±1%
      break;
    case 'volatile':
      predictedChange = (Math.random() - 0.5) * 0.2; // ±10%
      break;
  }

  const factors = generateTrendFactors(direction, volatilityScore);

  return {
    product_id: product.id,
    trend_direction: direction,
    trend_strength: trendStrength,
    volatility_score: volatilityScore,
    predicted_change_7d: Math.round(predictedChange * 10000) / 100, // percentage
    confidence: Math.max(0.3, 1 - volatilityScore * 0.7),
    key_factors: factors
  };
}

/**
 * Identificar oportunidades de precio
 */
function identifyPriceOpportunities(product: any, pricePoint: PricePoint, trend: PriceTrend): PriceOpportunity[] {
  const opportunities: PriceOpportunity[] = [];

  // Oportunidad de caída de precios
  if (trend.trend_direction === 'decreasing' && Math.abs(trend.predicted_change_7d) > 5) {
    opportunities.push({
      opportunity_type: 'price_drop',
      product_id: product.id,
      description: `Precio en tendencia bajista. Predicción: ${trend.predicted_change_7d.toFixed(1)}% en 7 días`,
      potential_savings: product.unit_price * Math.abs(trend.predicted_change_7d) / 100 * (product.stock_minimum || 10),
      urgency: 'medium',
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
      recommended_action: 'Esperar 7 días antes de comprar para aprovechar menor precio'
    });
  }

  // Oportunidad de descuento por volumen
  if (pricePoint.min_order_quantity <= 10) {
    opportunities.push({
      opportunity_type: 'bulk_discount',
      product_id: product.id,
      description: `Pedido mínimo: ${pricePoint.min_order_quantity} unidades. Posible descuento por volumen`,
      potential_savings: product.unit_price * 0.15 * pricePoint.min_order_quantity,
      urgency: 'low',
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      recommended_action: `Consolidar pedidos para aprovechar descuentos en pedidos de ${pricePoint.min_order_quantity * 2}+ unidades`
    });
  }

  // Oportunidad de promoción
  if (Math.random() < 0.1) { // 10% probabilidad
    opportunities.push({
      opportunity_type: 'promotional',
      product_id: product.id,
      description: 'Promoción especial detectada - descuento temporal disponible',
      potential_savings: product.unit_price * 0.2 * (product.stock_minimum || 10),
      urgency: 'high',
      expires_at: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      recommended_action: 'Aprovechar promoción inmediatamente - expira en 3 días'
    });
  }

  // Vacío de mercado
  if (pricePoint.availability === 'out_of_stock') {
    opportunities.push({
      opportunity_type: 'market_gap',
      product_id: product.id,
      description: 'Producto sin stock - identificar proveedores alternativos',
      potential_savings: 0,
      urgency: 'critical',
      expires_at: new Date(Date.now() + 1 * 24 * 60 * 60 * 1000).toISOString(),
      recommended_action: 'Contactar proveedores alternativos o buscar productos sustitutos'
    });
  }

  return opportunities;
}

/**
 * Realizar optimización de proveedores
 */
async function performSupplierOptimization(products: any[], supplierAnalysis: any[]): Promise<any> {
  // Generar rankings de proveedores
  const supplierRankings = generateSupplierRankings(products, supplierAnalysis);

  // Generar recomendaciones de optimización
  const optimizationRecommendations = generateOptimizationRecommendations(products, supplierRankings);

  // Analizar ahorros potenciales
  const costSavingsAnalysis = calculateCostSavingsAnalysis(products, optimizationRecommendations);

  return {
    supplier_rankings: supplierRankings,
    optimization_recommendations: optimizationRecommendations,
    cost_savings_analysis: costSavingsAnalysis
  };
}

/**
 * Generar rankings de proveedores
 */
function generateSupplierRankings(products: any[], supplierAnalysis: any[]): SupplierRanking[] {
  const supplierNames = ['ValvesCorp Industries', 'HydroTech Solutions', 'FlowControl Systems'];
  
  return supplierNames.map((name, index) => {
    const priceScore = Math.random() * 0.4 + 0.6; // 0.6-1.0
    const qualityScore = Math.random() * 0.3 + 0.7; // 0.7-1.0
    const deliveryScore = Math.random() * 0.4 + 0.6; // 0.6-1.0
    const reliabilityScore = Math.random() * 0.3 + 0.7; // 0.7-1.0

    const overallScore = (priceScore * 0.3 + qualityScore * 0.25 + deliveryScore * 0.25 + reliabilityScore * 0.2);

    return {
      supplier_id: `supplier_${index + 1}`,
      supplier_name: name,
      overall_score: Math.round(overallScore * 100) / 100,
      price_score: Math.round(priceScore * 100) / 100,
      quality_score: Math.round(qualityScore * 100) / 100,
      delivery_score: Math.round(deliveryScore * 100) / 100,
      reliability_score: Math.round(reliabilityScore * 100) / 100,
      total_orders: Math.floor(Math.random() * 50) + 20,
      average_lead_time: Math.floor(Math.random() * 10) + 10,
      recommendation_reasons: generateRecommendationReasons(priceScore, qualityScore, deliveryScore, reliabilityScore)
    };
  }).sort((a, b) => b.overall_score - a.overall_score);
}

/**
 * Generar recomendaciones de optimización
 */
function generateOptimizationRecommendations(products: any[], supplierRankings: SupplierRanking[]): OptimizationRecommendation[] {
  const recommendations: OptimizationRecommendation[] = [];

  // Recomendación de cambio de proveedor
  if (supplierRankings.length >= 2) {
    const topSupplier = supplierRankings[0];
    const currentSupplier = supplierRankings[supplierRankings.length - 1];
    
    if (topSupplier.overall_score - currentSupplier.overall_score > 0.2) {
      recommendations.push({
        recommendation_type: 'supplier_switch',
        current_supplier: currentSupplier.supplier_name,
        recommended_supplier: topSupplier.supplier_name,
        estimated_savings: Math.random() * 5000 + 1000,
        implementation_complexity: 'medium',
        risk_assessment: 'low',
        action_plan: [
          'Evaluar capacidad del proveedor recomendado',
          'Solicitar muestras para validación de calidad',
          'Negociar términos de transición',
          'Implementar cambio gradual',
          'Monitorear rendimiento inicial'
        ]
      });
    }
  }

  // Recomendación de consolidación
  if (products.length > 5) {
    recommendations.push({
      recommendation_type: 'consolidation',
      current_supplier: 'Múltiples proveedores',
      recommended_supplier: supplierRankings[0]?.supplier_name || 'Proveedor principal',
      estimated_savings: Math.random() * 8000 + 2000,
      implementation_complexity: 'high',
      risk_assessment: 'medium',
      action_plan: [
        'Analizar portfolio completo de proveedores',
        'Identificar productos duplicados o similares',
        'Negociar descuentos por volumen consolidado',
        'Implementar estrategia de consolidación gradual',
        'Establecer acuerdos marco con proveedor principal'
      ]
    });
  }

  // Recomendación de timing
  recommendations.push({
    recommendation_type: 'timing',
    current_supplier: 'Timing actual',
    recommended_supplier: 'Timing optimizado',
    estimated_savings: Math.random() * 3000 + 500,
    implementation_complexity: 'low',
    risk_assessment: 'low',
    action_plan: [
      'Analizar patrones de consumo históricos',
      'Identificar ventanas óptimas de compra',
      'Coordinar con horarios de proveedores',
      'Implementar calendario de compras optimizado',
      'Revisar y ajustar periódicamente'
    ]
  });

  // Recomendación de negociación
  recommendations.push({
    recommendation_type: 'negotiation',
    current_supplier: 'Términos actuales',
    recommended_supplier: 'Términos negociados',
    estimated_savings: Math.random() * 4000 + 800,
    implementation_complexity: 'medium',
    risk_assessment: 'low',
    action_plan: [
      'Preparar análisis de mercado y competencia',
      'Identificar oportunidades de mejora en términos',
      'Programar reuniones de revisión con proveedores',
      'Proponer estructura de incentivos por rendimiento',
      'Establecer KPIs de seguimiento y evaluación'
    ]
  });

  return recommendations.sort((a, b) => b.estimated_savings - a.estimated_savings);
}

/**
 * Calcular análisis de ahorros
 */
function calculateCostSavingsAnalysis(products: any[], recommendations: OptimizationRecommendation[]): CostSavingsAnalysis {
  const immediateSavings = recommendations
    .filter(r => r.implementation_complexity === 'low')
    .reduce((sum, r) => sum + r.estimated_savings, 0);

  const shortTermSavings = recommendations
    .filter(r => r.implementation_complexity === 'medium')
    .reduce((sum, r) => sum + r.estimated_savings, 0);

  const mediumTermSavings = recommendations
    .filter(r => r.implementation_complexity === 'high')
    .reduce((sum, r) => sum + r.estimated_savings, 0);

  const totalPotentialSavings = immediateSavings + shortTermSavings + mediumTermSavings;

  const implementationRoadmap: ImplementationStep[] = [
    {
      phase: 'immediate',
      action: 'Implementar recomendaciones de baja complejidad',
      estimated_savings: immediateSavings,
      timeline: '1-2 semanas',
      dependencies: ['Aprobación gerencial', 'Validación técnica']
    },
    {
      phase: 'short_term',
      action: 'Ejecutar negociaciones y cambios de proveedor',
      estimated_savings: shortTermSavings,
      timeline: '1-3 meses',
      dependencies: ['Contratos vigentes', 'Evaluación de proveedores']
    },
    {
      phase: 'medium_term',
      action: 'Consolidar proveedores y optimizar procesos',
      estimated_savings: mediumTermSavings,
      timeline: '3-6 meses',
      dependencies: ['Planificación estratégica', 'Recursos dedicados']
    }
  ];

  return {
    total_potential_savings: Math.round(totalPotentialSavings * 100) / 100,
    immediate_opportunities: Math.round(immediateSavings * 100) / 100,
    medium_term_opportunities: Math.round((shortTermSavings + mediumTermSavings) * 100) / 100,
    long_term_opportunities: Math.round(mediumTermSavings * 100) / 100,
    implementation_roadmap: implementationRoadmap
  };
}

/**
 * Generar inteligencia de mercado
 */
async function generateMarketIntelligence(products: any[], timeframe: number): Promise<any> {
  const price_volatility = generatePriceVolatility(products);
  const seasonal_patterns = generateSeasonalPatterns(products);
  const competitive_analysis = generateCompetitiveInsights(products);

  return {
    price_volatility,
    seasonal_patterns,
    competitive_analysis
  };
}

/**
 * Generar volatilidad de precios
 */
function generatePriceVolatility(products: any[]): PriceVolatility[] {
  return products.map(product => {
    const volatilityScore = Math.random();
    const trends = ['increasing', 'decreasing', 'stable'] as const;
    const volatilityTrend = trends[Math.floor(Math.random() * trends.length)];
    
    const riskLevel = volatilityScore > 0.7 ? 'high' : volatilityScore > 0.4 ? 'medium' : 'low';

    return {
      product_id: product.id,
      volatility_score: Math.round(volatilityScore * 100) / 100,
      volatility_trend: volatilityTrend,
      risk_level: riskLevel,
      hedging_recommendations: generateHedgingRecommendations(volatilityScore, riskLevel)
    };
  });
}

/**
 * Generar patrones estacionales
 */
function generateSeasonalPatterns(products: any[]): SeasonalPattern[] {
  const seasons = ['Spring', 'Summer', 'Fall', 'Winter'];
  const patterns: SeasonalPattern[] = [];

  products.forEach(product => {
    seasons.forEach(season => {
      const priceVariation = (Math.random() - 0.5) * 0.4; // ±20%
      const tendencies = ['higher', 'lower', 'variable'] as const;
      const tendency = tendencies[Math.floor(Math.random() * tendencies.length)];

      patterns.push({
        product_id: product.id,
        season,
        price_tendency: tendency,
        price_variation: Math.round(Math.abs(priceVariation) * 100),
        best_buying_period: `End of ${season}`,
        worst_buying_period: `Middle of ${season}`
      });
    });
  });

  return patterns;
}

/**
 * Generar análisis competitivo
 */
function generateCompetitiveInsights(products: any[]): CompetitiveInsight[] {
  const positions = ['leader', 'challenger', 'follower'] as const;
  
  return products.map(product => {
    const position = positions[Math.floor(Math.random() * positions.length)];
    const priceCompetitiveness = Math.random();

    return {
      market_position: position,
      price_competitiveness: Math.round(priceCompetitiveness * 100) / 100,
      unique_advantages: generateUniqueAdvantages(position),
      market_threats: generateMarketThreats(),
      strategic_recommendations: generateStrategicRecommendations(position, priceCompetitiveness)
    };
  });
}

// Funciones auxiliares

function generateTrendFactors(direction: string, volatilityScore: number): string[] {
  const factors = ['Market demand changes', 'Raw material costs', 'Seasonal variations'];
  
  if (volatilityScore > 0.7) {
    factors.push('High market volatility');
  }
  
  if (direction === 'increasing') {
    factors.push('Supply constraints');
  } else if (direction === 'decreasing') {
    factors.push('Increased competition');
  }
  
  return factors.slice(0, 3); // Máximo 3 factores
}

function generateRecommendationReasons(priceScore: number, qualityScore: number, deliveryScore: number, reliabilityScore: number): string[] {
  const reasons = [];
  
  if (priceScore > 0.8) reasons.push('Competitive pricing');
  if (qualityScore > 0.8) reasons.push('High quality standards');
  if (deliveryScore > 0.8) reasons.push('Reliable delivery');
  if (reliabilityScore > 0.8) reasons.push('Proven reliability');
  
  return reasons.length > 0 ? reasons : ['Balanced performance across all metrics'];
}

function generateHedgingRecommendations(volatilityScore: number, riskLevel: string): string[] {
  const recommendations = [];
  
  if (riskLevel === 'high') {
    recommendations.push('Consider fixed-price contracts');
    recommendations.push('Diversify supplier base');
  }
  
  if (volatilityScore > 0.6) {
    recommendations.push('Monitor market trends closely');
    recommendations.push('Negotiate flexible pricing clauses');
  }
  
  recommendations.push('Maintain strategic inventory buffer');
  
  return recommendations;
}

function generateUniqueAdvantages(position: string): string[] {
  const advantages = [];
  
  switch (position) {
    case 'leader':
      advantages.push('Market leadership position');
      advantages.push('Established brand recognition');
      advantages.push('Superior technology');
      break;
    case 'challenger':
      advantages.push('Competitive pricing');
      advantages.push('Innovative solutions');
      advantages.push('Agile market response');
      break;
    case 'follower':
      advantages.push('Cost-effective production');
      advantages.push('Reliable supply chain');
      advantages.push('Steady market presence');
      break;
  }
  
  return advantages;
}

function generateMarketThreats(): string[] {
  const threats = [
    'New market entrants',
    'Price competition',
    'Technology disruption',
    'Supply chain disruptions',
    'Regulatory changes'
  ];
  
  return threats.slice(0, Math.floor(Math.random() * 3) + 2); // 2-4 threats
}

function generateStrategicRecommendations(position: string, priceCompetitiveness: number): string[] {
  const recommendations = [];
  
  if (position === 'leader') {
    recommendations.push('Maintain innovation leadership');
    recommendations.push('Expand market share');
  } else if (position === 'challenger') {
    recommendations.push('Differentiate through innovation');
    recommendations.push('Aggressive market penetration');
  } else {
    recommendations.push('Focus on operational efficiency');
    recommendations.push('Seek strategic partnerships');
  }
  
  if (priceCompetitiveness < 0.5) {
    recommendations.push('Improve cost competitiveness');
  }
  
  return recommendations;
}
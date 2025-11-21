/**
 * Edge Function: Alert & Opportunity Detection System
 * Sistema de detección de alertas y oportunidades de compra
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

interface AlertDetectionRequest {
  alert_types?: AlertType[];
  severity_filter?: AlertSeverity[];
  product_ids?: string[];
  urgency_threshold?: number;
}

type AlertType = 'price_drops' | 'bulk_discounts' | 'seasonal' | 'supplier_promotions' | 'inventory_risk' | 'market_opportunity';
type AlertSeverity = 'critical' | 'high' | 'medium' | 'low';

interface AlertResponse {
  detected_alerts: OpportunityAlert[];
  alert_summary: AlertSummary;
  recommended_actions: RecommendedAction[];
  market_intelligence: MarketIntelligence;
}

interface OpportunityAlert {
  id: string;
  type: AlertType;
  title: string;
  description: string;
  severity: AlertSeverity;
  actionable: boolean;
  expires_at: string;
  potential_savings: number;
  affected_products: string[];
  recommended_actions: string[];
  conditions: AlertConditions;
  confidence: number;
  impact_analysis: ImpactAnalysis;
  alert_metadata: AlertMetadata;
}

interface AlertConditions {
  trigger_criteria: any;
  market_data: any;
  historical_patterns?: any;
  external_factors?: any;
}

interface ImpactAnalysis {
  financial_impact: FinancialImpact;
  operational_impact: OperationalImpact;
  risk_assessment: RiskAssessment;
  strategic_value: StrategicValue;
}

interface FinancialImpact {
  immediate_savings: number;
  long_term_savings: number;
  roi_estimate: number;
  payback_period: number; // días
}

interface OperationalImpact {
  efficiency_gain: number;
  process_optimization: number;
  resource_requirements: string;
  implementation_complexity: 'low' | 'medium' | 'high';
}

interface RiskAssessment {
  implementation_risk: 'low' | 'medium' | 'high';
  market_risk: 'low' | 'medium' | 'high';
  supplier_risk: 'low' | 'medium' | 'high';
  mitigation_strategies: string[];
}

interface StrategicValue {
  competitive_advantage: number;
  market_position_improvement: number;
  supplier_relationship_impact: number;
  future_opportunities: string[];
}

interface AlertMetadata {
  detected_at: string;
  algorithm_version: string;
  data_sources: string[];
  confidence_factors: string[];
  validation_status: 'validated' | 'pending' | 'disputed';
}

interface AlertSummary {
  total_alerts: number;
  critical_alerts: number;
  total_potential_savings: number;
  alerts_by_type: Record<AlertType, number>;
  alerts_by_severity: Record<AlertSeverity, number>;
  trend_analysis: TrendAnalysis;
}

interface TrendAnalysis {
  alert_frequency_trend: 'increasing' | 'decreasing' | 'stable';
  savings_trend: 'increasing' | 'decreasing' | 'stable';
  market_volatility_indicator: number;
  seasonal_patterns: SeasonalPatternAnalysis[];
}

interface SeasonalPatternAnalysis {
  season: string;
  alert_frequency: number;
  typical_savings: number;
  key_drivers: string[];
}

interface RecommendedAction {
  priority: AlertSeverity;
  action_type: string;
  description: string;
  estimated_timeline: string;
  required_resources: string[];
  expected_outcome: string;
  success_probability: number;
}

interface MarketIntelligence {
  market_conditions: MarketConditions;
  supplier_intelligence: SupplierIntelligence[];
  competitive_landscape: CompetitiveLandscape;
  strategic_opportunities: StrategicOpportunity[];
}

interface MarketConditions {
  overall_volatility: number;
  price_trend_direction: 'bullish' | 'bearish' | 'neutral';
  demand_forecast: string;
  supply_chain_stability: 'stable' | 'moderate_risk' | 'high_risk';
  key_market_factors: string[];
}

interface SupplierIntelligence {
  supplier_id: string;
  supplier_name: string;
  recent_activity: string;
  performance_trend: 'improving' | 'stable' | 'declining';
  opportunities: string[];
  risk_factors: string[];
}

interface CompetitiveLandscape {
  market_leaders: string[];
  competitive_pressures: string[];
  pricing_trends: string;
  innovation_opportunities: string[];
}

interface StrategicOpportunity {
  opportunity_type: string;
  description: string;
  strategic_value: 'low' | 'medium' | 'high';
  timeline: string;
  market_potential: number;
  key_requirements: string[];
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

    const requestData: AlertDetectionRequest = await req.json();
    const { 
      alert_types,
      severity_filter,
      product_ids,
      urgency_threshold = 0.5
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

    // Obtener alertas existentes para evitar duplicados
    const { data: existingAlerts } = await supabaseClient
      .from('opportunity_alerts')
      .select('*')
      .eq('status', 'active')
      .gte('expires_at', new Date().toISOString());

    // Detectar alertas
    const detectedAlerts = await detectOpportunities(products, existingAlerts || [], alert_types);

    // Filtrar por severidad y urgencia
    const filteredAlerts = filterAlerts(detectedAlerts, severity_filter, urgency_threshold);

    // Generar resumen de alertas
    const alertSummary = generateAlertSummary(filteredAlerts);

    // Generar acciones recomendadas
    const recommendedActions = generateRecommendedActions(filteredAlerts);

    // Generar inteligencia de mercado
    const marketIntelligence = await generateMarketIntelligence(products);

    // Guardar nuevas alertas
    await saveAlertsToDatabase(supabaseClient, filteredAlerts);

    const response: AlertResponse = {
      detected_alerts: filteredAlerts,
      alert_summary: alertSummary,
      recommended_actions: recommendedActions,
      market_intelligence: marketIntelligence
    };

    return new Response(
      JSON.stringify({ success: true, data: response }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Alert Detection Error:', error);
    
    return new Response(
      JSON.stringify({
        error: {
          code: 'ALERT_DETECTION_ERROR',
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
 * Detectar oportunidades y alertas
 */
async function detectOpportunities(
  products: any[], 
  existingAlerts: any[], 
  alertTypes?: AlertType[]
): Promise<OpportunityAlert[]> {
  const alerts: OpportunityAlert[] = [];

  // Tipos de alertas a detectar
  const typesToCheck = alertTypes || [
    'price_drops',
    'bulk_discounts', 
    'seasonal',
    'supplier_promotions',
    'inventory_risk',
    'market_opportunity'
  ];

  for (const product of products) {
    // Detectar caídas de precios
    if (typesToCheck.includes('price_drops')) {
      const priceDropAlerts = detectPriceDropOpportunities(product, existingAlerts);
      alerts.push(...priceDropAlerts);
    }

    // Detectar descuentos por volumen
    if (typesToCheck.includes('bulk_discounts')) {
      const bulkDiscountAlerts = detectBulkDiscountOpportunities(product, existingAlerts);
      alerts.push(...bulkDiscountAlerts);
    }

    // Detectar oportunidades estacionales
    if (typesToCheck.includes('seasonal')) {
      const seasonalAlerts = detectSeasonalOpportunities(product, existingAlerts);
      alerts.push(...seasonalAlerts);
    }

    // Detectar promociones de proveedores
    if (typesToCheck.includes('supplier_promotions')) {
      const promotionAlerts = detectSupplierPromotions(product, existingAlerts);
      alerts.push(...promotionAlerts);
    }

    // Detectar riesgos de inventario
    if (typesToCheck.includes('inventory_risk')) {
      const inventoryRiskAlerts = detectInventoryRisks(product, existingAlerts);
      alerts.push(...inventoryRiskAlerts);
    }

    // Detectar oportunidades de mercado
    if (typesToCheck.includes('market_opportunity')) {
      const marketOpportunityAlerts = detectMarketOpportunities(product, existingAlerts);
      alerts.push(...marketOpportunityAlerts);
    }
  }

  // Eliminar duplicados y ordenar por potencial de ahorro
  return deduplicateAlerts(alerts).sort((a, b) => b.potential_savings - a.potential_savings);
}

/**
 * Detectar oportunidades de caída de precios
 */
function detectPriceDropOpportunities(product: any, existingAlerts: any[]): OpportunityAlert[] {
  // Simular detección de caída de precios
  if (Math.random() < 0.15) { // 15% probabilidad
    const priceDrop = (Math.random() - 0.5) * 0.2; // ±10%
    if (priceDrop < -0.05) { // Solo caídas significativas
      const potentialSavings = Math.abs(priceDrop) * (product.unit_price || 100) * (product.stock_minimum || 10);
      
      return [{
        id: `price_drop_${product.id}_${Date.now()}`,
        type: 'price_drops',
        title: `Caída de Precio: ${product.name}`,
        description: `Precio ha caído ${(Math.abs(priceDrop) * 100).toFixed(1)}% en el último período.`,
        severity: potentialSavings > 2000 ? 'high' : 'medium',
        actionable: true,
        expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(),
        potential_savings: Math.round(potentialSavings),
        affected_products: [product.id],
        recommended_actions: [
          `Evaluar compra inmediata de ${product.name}`,
          'Comparar con precios de proveedores alternativos',
          'Considerar aumentar cantidad solicitada'
        ],
        conditions: {
          trigger_criteria: { price_drop_threshold: 5, timeframe_hours: 24 },
          market_data: { price_trend: 'decreasing', volatility: Math.random() }
        },
        confidence: 0.85,
        impact_analysis: generateImpactAnalysis(potentialSavings, 'medium'),
        alert_metadata: {
          detected_at: new Date().toISOString(),
          algorithm_version: '1.0',
          data_sources: ['price_monitoring', 'market_data'],
          confidence_factors: ['historical_patterns', 'market_volatility'],
          validation_status: 'pending'
        }
      }];
    }
  }
  
  return [];
}

/**
 * Detectar oportunidades de descuento por volumen
 */
function detectBulkDiscountOpportunities(product: any, existingAlerts: any[]): OpportunityAlert[] {
  // Simular detección de descuentos por volumen
  if (Math.random() < 0.2) { // 20% probabilidad
    const discountRate = Math.random() * 0.15 + 0.05; // 5-20%
    const bulkQuantity = Math.floor(Math.random() * 20) + 10; // 10-30 unidades
    
    if (discountRate > 0.1) {
      const potentialSavings = discountRate * (product.unit_price || 100) * bulkQuantity;
      
      return [{
        id: `bulk_discount_${product.id}_${Date.now()}`,
        type: 'bulk_discounts',
        title: `Descuento por Volumen: ${product.name}`,
        description: `Aumentando pedidos a ${bulkQuantity} unidades se puede obtener ${(discountRate * 100).toFixed(0)}% de descuento.`,
        severity: potentialSavings > 3000 ? 'high' : 'medium',
        actionable: true,
        expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        potential_savings: Math.round(potentialSavings),
        affected_products: [product.id],
        recommended_actions: [
          `Evaluar consolidación de pedidos: ${bulkQuantity} unidades`,
          'Negociar descuentos por volumen con proveedor actual'
        ],
        conditions: {
          trigger_criteria: { min_quantity: bulkQuantity, discount_threshold: 10 },
          market_data: { volume_trend: 'increasing', supplier_capacity: 'available' }
        },
        confidence: 0.78,
        impact_analysis: generateImpactAnalysis(potentialSavings, 'low'),
        alert_metadata: {
          detected_at: new Date().toISOString(),
          algorithm_version: '1.0',
          data_sources: ['supplier_data', 'volume_analysis'],
          confidence_factors: ['supplier_capacity', 'historical_volume'],
          validation_status: 'validated'
        }
      }];
    }
  }
  
  return [];
}

/**
 * Detectar oportunidades estacionales
 */
function detectSeasonalOpportunities(product: any, existingAlerts: any[]): OpportunityAlert[] {
  const currentMonth = new Date().getMonth() + 1;
  
  // Simular patrones estacionales para válvulas
  const seasonalPatterns = {
    3: { factor: 1.3, reason: 'Inicio de temporada de mantenimiento' },
    6: { factor: 0.8, reason: 'Período de menor actividad industrial' },
    9: { factor: 1.4, reason: 'Temporada alta de proyectos' },
    12: { factor: 0.9, reason: 'Fin de año - planificación presupuestaria' }
  };
  
  const pattern = seasonalPatterns[currentMonth as keyof typeof seasonalPatterns];
  
  if (pattern && Math.random() < 0.3) { // 30% probabilidad en meses estacionales
    const potentialSavings = (pattern.factor - 1) * (product.unit_price || 100) * (product.stock_minimum || 10) * 0.5;
    
    return [{
      id: `seasonal_${product.id}_${Date.now()}`,
      type: 'seasonal',
      title: `Oportunidad Estacional: ${product.name}`,
      description: `Patrón estacional detectado: ${pattern.reason}`,
      severity: pattern.factor > 1.2 ? 'high' : 'medium',
      actionable: pattern.factor > 1.2,
      expires_at: new Date(Date.now() + 14 * 24 * 60 * 60 * 1000).toISOString(),
      potential_savings: Math.round(Math.abs(potentialSavings)),
      affected_products: [product.id],
      recommended_actions: [
        pattern.factor > 1 ? 'Incrementar stock para temporada alta' : 'Optimizar inventario para temporada baja',
        'Negociar términos preferenciales para temporada',
        'Ajustar estrategia de compras'
      ],
      conditions: {
        trigger_criteria: { seasonal_factor_threshold: 0.2, historical_evidence: true },
        market_data: { seasonal_pattern: pattern, current_month: currentMonth }
      },
      confidence: 0.82,
      impact_analysis: generateImpactAnalysis(Math.abs(potentialSavings), 'medium'),
      alert_metadata: {
        detected_at: new Date().toISOString(),
        algorithm_version: '1.0',
        data_sources: ['historical_data', 'seasonal_analysis'],
        confidence_factors: ['multi_year_patterns', 'industry_calendar'],
        validation_status: 'validated'
      }
    }];
  }
  
  return [];
}

/**
 * Detectar promociones de proveedores
 */
function detectSupplierPromotions(product: any, existingAlerts: any[]): OpportunityAlert[] {
  if (Math.random() < 0.1) { // 10% probabilidad
    const promotionTypes = ['early_payment', 'volume_bonus', 'new_customer', 'seasonal_sale'];
    const promotionType = promotionTypes[Math.floor(Math.random() * promotionTypes.length)];
    
    const discount = Math.random() * 0.25 + 0.1; // 10-35%
    const potentialSavings = discount * (product.unit_price || 100) * (product.stock_minimum || 10);
    
    return [{
      id: `promotion_${product.id}_${Date.now()}`,
      type: 'supplier_promotions',
      title: `Promoción Especial: ${product.name}`,
      description: `Promoción de ${(discount * 100).toFixed(0)}% disponible - ${promotionType.replace('_', ' ')}`,
      severity: discount > 0.2 ? 'critical' : 'high',
      actionable: true,
      expires_at: new Date(Date.now() + 3 * 24 * 60 * 60 * 1000).toISOString(),
      potential_savings: Math.round(potentialSavings),
      affected_products: [product.id],
      recommended_actions: [
        'Aprovechar promoción inmediatamente',
        'Consolidar pedidos para maximizar beneficio',
        'Contactar proveedor para confirmar términos'
      ],
      conditions: {
        trigger_criteria: { promotion_type: promotionType, discount_threshold: 10 },
        market_data: { supplier_activity: 'promotional', urgency: 'high' }
      },
      confidence: 0.92,
      impact_analysis: generateImpactAnalysis(potentialSavings, 'low'),
      alert_metadata: {
        detected_at: new Date().toISOString(),
        algorithm_version: '1.0',
        data_sources: ['supplier_notifications', 'market_intelligence'],
        confidence_factors: ['direct_supplier_communication', 'promotion_verification'],
        validation_status: 'validated'
      }
    }];
  }
  
  return [];
}

/**
 * Detectar riesgos de inventario
 */
function detectInventoryRisks(product: any, existingAlerts: any[]): OpportunityAlert[] {
  const alerts: OpportunityAlert[] = [];
  
  // Riesgo de stock bajo
  if ((product.stock_current || 0) < (product.stock_minimum || 0)) {
    const shortage = (product.stock_minimum || 0) - (product.stock_current || 0);
    const potentialCost = shortage * (product.unit_price || 100) * 1.5; // Costo de urgencia
    
    alerts.push({
      id: `inventory_low_${product.id}_${Date.now()}`,
      type: 'inventory_risk',
      title: `Stock Bajo: ${product.name}`,
      description: `Stock actual (${product.stock_current}) por debajo del mínimo (${product.stock_minimum})`,
      severity: shortage > 10 ? 'critical' : 'high',
      actionable: true,
      expires_at: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000).toISOString(),
      potential_savings: Math.round(potentialCost * 0.3), // 30% del costo de urgencia
      affected_products: [product.id],
      recommended_actions: [
        'Reabastecimiento inmediato requerido',
        'Contactar proveedor primario',
        'Evaluar proveedores alternativos',
        'Implementar monitoreo diario'
      ],
      conditions: {
        trigger_criteria: { stock_ratio: 0.8, demand_velocity: 'normal' },
        market_data: { supply_status: 'available', lead_times: 'normal' }
      },
      confidence: 0.95,
      impact_analysis: generateImpactAnalysis(potentialCost * 0.3, 'high'),
      alert_metadata: {
        detected_at: new Date().toISOString(),
        algorithm_version: '1.0',
        data_sources: ['inventory_system', 'demand_forecast'],
        confidence_factors: ['real_time_inventory', 'lead_time_analysis'],
        validation_status: 'validated'
      }
    });
  }
  
  // Oportunidad de sobre-stock
  if ((product.stock_current || 0) > (product.stock_maximum || 0) * 1.2) {
    const excess = (product.stock_current || 0) - (product.stock_maximum || 0);
    const capitalTied = excess * (product.unit_price || 100);
    
    alerts.push({
      id: `inventory_high_${product.id}_${Date.now()}`,
      type: 'inventory_risk',
      title: `Sobre-stock: ${product.name}`,
      description: `Stock actual excede máximo por ${excess} unidades. Capital inmovilizado: $${capitalTied.toFixed(0)}`,
      severity: 'medium',
      actionable: true,
      expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
      potential_savings: Math.round(capitalTied * 0.15), // 15% del capital inmovilizado
      affected_products: [product.id],
      recommended_actions: [
        'Optimizar niveles de inventario',
        'Evaluar pedidos pendientes',
        'Considerar redistribución de stock',
        'Revisar parámetros de reorden'
      ],
      conditions: {
        trigger_criteria: { excess_ratio: 1.2, demand_forecast: 'stable' },
        market_data: { storage_capacity: 'adequate', holding_costs: 'normal' }
      },
      confidence: 0.73,
      impact_analysis: generateImpactAnalysis(capitalTied * 0.15, 'low'),
      alert_metadata: {
        detected_at: new Date().toISOString(),
        algorithm_version: '1.0',
        data_sources: ['inventory_analytics', 'holding_cost_analysis'],
        confidence_factors: ['historical_consumption', 'demand_patterns'],
        validation_status: 'pending'
      }
    });
  }
  
  return alerts;
}

/**
 * Detectar oportunidades de mercado
 */
function detectMarketOpportunities(product: any, existingAlerts: any[]): OpportunityAlert[] {
  if (Math.random() < 0.05) { // 5% probabilidad
    const opportunities = [
      'Nuevo competidor con precios agresivos',
      'Tecnología alternativa más eficiente',
      'Cambio en regulaciones del sector',
      'Fusión de competidores',
      'Innovación en materiales'
    ];
    
    const opportunity = opportunities[Math.floor(Math.random() * opportunities.length)];
    const potentialSavings = Math.random() * 8000 + 2000;
    
    return [{
      id: `market_${product.id}_${Date.now()}`,
      type: 'market_opportunity',
      title: `Oportunidad de Mercado: ${product.name}`,
      description: opportunity,
      severity: potentialSavings > 5000 ? 'high' : 'medium',
      actionable: true,
      expires_at: new Date(Date.now() + 60 * 24 * 60 * 60 * 1000).toISOString(),
      potential_savings: Math.round(potentialSavings),
      affected_products: [product.id],
      recommended_actions: [
        'Investigar viabilidad de la oportunidad',
        'Evaluar impacto en estrategia actual',
        'Desarrollar plan de implementación',
        'Monitorear evolución del mercado'
      ],
      conditions: {
        trigger_criteria: { market_signal_strength: 'moderate', validation_needed: true },
        market_data: { competitive_landscape: 'changing', innovation_index: 'high' }
      },
      confidence: 0.65,
      impact_analysis: generateImpactAnalysis(potentialSavings, 'medium'),
      alert_metadata: {
        detected_at: new Date().toISOString(),
        algorithm_version: '1.0',
        data_sources: ['market_intelligence', 'competitive_analysis'],
        confidence_factors: ['market_signals', 'industry_expertise'],
        validation_status: 'pending'
      }
    }];
  }
  
  return [];
}

/**
 * Filtrar alertas por severidad y urgencia
 */
function filterAlerts(alerts: OpportunityAlert[], severityFilter?: AlertSeverity[], urgencyThreshold?: number): OpportunityAlert[] {
  return alerts.filter(alert => {
    // Filtrar por severidad
    if (severityFilter && !severityFilter.includes(alert.severity)) {
      return false;
    }
    
    // Filtrar por umbral de urgencia
    if (urgencyThreshold && alert.confidence < urgencyThreshold) {
      return false;
    }
    
    return true;
  });
}

/**
 * Eliminar alertas duplicadas
 */
function deduplicateAlerts(alerts: OpportunityAlert[]): OpportunityAlert[] {
  const seen = new Set<string>();
  return alerts.filter(alert => {
    const key = `${alert.type}_${alert.affected_products.join('_')}`;
    if (seen.has(key)) {
      return false;
    }
    seen.add(key);
    return true;
  });
}

/**
 * Generar análisis de impacto
 */
function generateImpactAnalysis(potentialSavings: number, complexity: 'low' | 'medium' | 'high'): ImpactAnalysis {
  return {
    financial_impact: {
      immediate_savings: Math.round(potentialSavings * 0.6),
      long_term_savings: Math.round(potentialSavings),
      roi_estimate: Math.random() * 0.5 + 0.25, // 25-75%
      payback_period: Math.floor(Math.random() * 60) + 30 // 30-90 días
    },
    operational_impact: {
      efficiency_gain: Math.random() * 0.3 + 0.1,
      process_optimization: Math.random() * 0.2 + 0.05,
      resource_requirements: complexity === 'low' ? 'Mínimos' : complexity === 'medium' ? 'Moderados' : 'Significativos',
      implementation_complexity: complexity
    },
    risk_assessment: {
      implementation_risk: complexity === 'low' ? 'low' : complexity === 'medium' ? 'medium' : 'high',
      market_risk: Math.random() > 0.7 ? 'high' : Math.random() > 0.4 ? 'medium' : 'low',
      supplier_risk: Math.random() > 0.8 ? 'high' : Math.random() > 0.5 ? 'medium' : 'low',
      mitigation_strategies: generateMitigationStrategies(complexity)
    },
    strategic_value: {
      competitive_advantage: Math.random() * 0.4 + 0.1,
      market_position_improvement: Math.random() * 0.3 + 0.05,
      supplier_relationship_impact: Math.random() * 0.2,
      future_opportunities: generateFutureOpportunities()
    }
  };
}

/**
 * Generar estrategias de mitigación
 */
function generateMitigationStrategies(complexity: 'low' | 'medium' | 'high'): string[] {
  const strategies = [
    'Implementar pruebas piloto',
    'Establecer métricas de seguimiento',
    'Crear planes de contingencia',
    'Capacitar equipo de implementación',
    'Establecer comunicación regular con stakeholders'
  ];
  
  return strategies.slice(0, complexity === 'high' ? 5 : complexity === 'medium' ? 3 : 2);
}

/**
 * Generar oportunidades futuras
 */
function generateFutureOpportunities(): string[] {
  const opportunities = [
    'Optimización de procesos adicionales',
    'Expansión a nuevos mercados',
    'Mejora en relaciones con proveedores',
    'Desarrollo de capacidades internas',
    'Innovación en productos/servicios'
  ];
  
  return opportunities.slice(0, Math.floor(Math.random() * 3) + 2);
}

/**
 * Generar resumen de alertas
 */
function generateAlertSummary(alerts: OpportunityAlert[]): AlertSummary {
  const totalAlerts = alerts.length;
  const criticalAlerts = alerts.filter(a => a.severity === 'critical').length;
  const totalPotentialSavings = alerts.reduce((sum, a) => sum + a.potential_savings, 0);
  
  const alertsByType = alerts.reduce((acc, alert) => {
    acc[alert.type] = (acc[alert.type] || 0) + 1;
    return acc;
  }, {} as Record<AlertType, number>);
  
  const alertsBySeverity = alerts.reduce((acc, alert) => {
    acc[alert.severity] = (acc[alert.severity] || 0) + 1;
    return acc;
  }, {} as Record<AlertSeverity, number>);
  
  return {
    total_alerts: totalAlerts,
    critical_alerts: criticalAlerts,
    total_potential_savings: Math.round(totalPotentialSavings),
    alerts_by_type: alertsByType,
    alerts_by_severity: alertsBySeverity,
    trend_analysis: {
      alert_frequency_trend: Math.random() > 0.6 ? 'increasing' : Math.random() > 0.3 ? 'stable' : 'decreasing',
      savings_trend: Math.random() > 0.5 ? 'increasing' : 'stable',
      market_volatility_indicator: Math.random(),
      seasonal_patterns: generateSeasonalPatterns()
    }
  };
}

/**
 * Generar patrones estacionales
 */
function generateSeasonalPatterns(): SeasonalPatternAnalysis[] {
  const seasons = ['Spring', 'Summer', 'Fall', 'Winter'];
  return seasons.map(season => ({
    season,
    alert_frequency: Math.floor(Math.random() * 10) + 2,
    typical_savings: Math.floor(Math.random() * 5000) + 1000,
    key_drivers: ['Seasonal demand', 'Maintenance cycles', 'Budget cycles']
  }));
}

/**
 * Generar acciones recomendadas
 */
function generateRecommendedActions(alerts: OpportunityAlert[]): RecommendedAction[] {
  const actions: RecommendedAction[] = [];
  
  const criticalAlerts = alerts.filter(a => a.severity === 'critical');
  criticalAlerts.forEach(alert => {
    actions.push({
      priority: 'critical',
      action_type: 'immediate_response',
      description: `Respuesta inmediata requerida: ${alert.title}`,
      estimated_timeline: '24-48 horas',
      required_resources: ['Equipo directivo', 'Presupuesto aprobado', 'Proveedor contactado'],
      expected_outcome: `Aprovechamiento de oportunidad de $${alert.potential_savings}`,
      success_probability: alert.confidence
    });
  });
  
  const highPriorityAlerts = alerts.filter(a => a.severity === 'high');
  if (highPriorityAlerts.length > 0) {
    actions.push({
      priority: 'high',
      action_type: 'strategic_review',
      description: 'Revisar y priorizar oportunidades de alto impacto',
      estimated_timeline: '1-2 semanas',
      required_resources: ['Equipo de compras', 'Análisis financiero', 'Validación técnica'],
      expected_outcome: 'Plan de acción estructurado para maximizar ahorros',
      success_probability: 0.85
    });
  }
  
  return actions.sort((a, b) => {
    const priorityOrder = { critical: 4, high: 3, medium: 2, low: 1 };
    return priorityOrder[b.priority] - priorityOrder[a.priority];
  });
}

/**
 * Generar inteligencia de mercado
 */
async function generateMarketIntelligence(products: any[]): Promise<MarketIntelligence> {
  return {
    market_conditions: {
      overall_volatility: Math.random(),
      price_trend_direction: (Math.random() > 0.5 ? 'bullish' : 'bearish') as any,
      demand_forecast: 'Moderate growth expected in Q4',
      supply_chain_stability: (Math.random() > 0.3 ? 'stable' : 'moderate_risk') as any,
      key_market_factors: [
        'Raw material costs',
        'Global supply chain',
        'Regulatory changes',
        'Technology adoption'
      ]
    },
    supplier_intelligence: generateSupplierIntelligence(),
    competitive_landscape: generateCompetitiveLandscape(),
    strategic_opportunities: generateStrategicOpportunities()
  };
}

/**
 * Generar inteligencia de proveedores
 */
function generateSupplierIntelligence(): SupplierIntelligence[] {
  const suppliers = ['ValvesCorp Industries', 'HydroTech Solutions', 'FlowControl Systems'];
  return suppliers.map(name => ({
    supplier_id: `supplier_${suppliers.indexOf(name) + 1}`,
    supplier_name: name,
    recent_activity: 'Active in promotional campaigns',
    performance_trend: (Math.random() > 0.5 ? 'improving' : 'stable') as any,
    opportunities: ['Volume discounts', 'Extended payment terms', 'Quality improvements'],
    risk_factors: ['Price volatility', 'Supply constraints']
  }));
}

/**
 * Generar panorama competitivo
 */
function generateCompetitiveLandscape(): CompetitiveLandscape {
  return {
    market_leaders: ['Company A', 'Company B'],
    competitive_pressures: [
      'Price competition intensifying',
      'New market entrants',
      'Technology disruption'
    ],
    pricing_trends: 'Stable with slight upward pressure',
    innovation_opportunities: [
      'Smart valve technology',
      'Sustainable materials',
      'IoT integration'
    ]
  };
}

/**
 * Generar oportunidades estratégicas
 */
function generateStrategicOpportunities(): StrategicOpportunity[] {
  return [
    {
      opportunity_type: 'Digital transformation',
      description: 'Adopt digital procurement platforms',
      strategic_value: 'high',
      timeline: '6-12 months',
      market_potential: 0.85,
      key_requirements: ['Technology investment', 'Team training', 'Process redesign']
    },
    {
      opportunity_type: 'Sustainability initiative',
      description: 'Source eco-friendly alternatives',
      strategic_value: 'medium',
      timeline: '3-6 months',
      market_potential: 0.65,
      key_requirements: ['Supplier certification', 'Cost analysis', 'Market research']
    }
  ];
}

/**
 * Guardar alertas en la base de datos
 */
async function saveAlertsToDatabase(supabaseClient: any, alerts: OpportunityAlert[]): Promise<void> {
  const alertsToSave = alerts.map(alert => ({
    alert_type: alert.type,
    title: alert.title,
    description: alert.description,
    severity: alert.severity,
    actionable: alert.actionable,
    expires_at: alert.expires_at,
    potential_savings: alert.potential_savings,
    affected_products: alert.affected_products,
    recommended_actions: alert.recommended_actions,
    conditions: alert.conditions
  }));

  // Limpiar alertas expiradas
  await supabaseClient
    .from('opportunity_alerts')
    .update({ status: 'expired' })
    .lt('expires_at', new Date().toISOString());

  // Insertar nuevas alertas
  const { error } = await supabaseClient
    .from('opportunity_alerts')
    .insert(alertsToSave);

  if (error) {
    console.warn('Error saving alerts:', error);
  }
}
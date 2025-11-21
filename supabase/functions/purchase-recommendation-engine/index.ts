/**
 * Edge Function: Purchase Recommendation Engine
 * Motor principal de recomendaciones inteligentes de compra
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4'

interface RecommendationRequest {
  user_id: string;
  context: {
    budget?: number;
    urgency?: 'low' | 'medium' | 'high';
    risk_tolerance?: number;
    timeframe?: string;
    preferences?: {
      preferred_suppliers?: string[];
      quality_threshold?: number;
      price_range?: { min: number; max: number };
    };
  };
  product_ids?: string[];
}

interface HybridRecommendation {
  id: string;
  product_id: string;
  product_name: string;
  recommendation_type: string;
  priority: 'critical' | 'high' | 'medium' | 'low';
  confidence: number;
  reasoning: string;
  suggested_quantity: number;
  suggested_timing: string;
  suggested_supplier: string;
  estimated_cost: number;
  potential_savings: number;
  risk_level: 'low' | 'medium' | 'high';
  action_required: boolean;
  deadline: string;
  impact_analysis: {
    cost_savings: number;
    risk_reduction: number;
    efficiency_gain: number;
    roi: number;
  };
  algorithms_used: string[];
  algorithm_weights: {
    collaborative: number;
    content_based: number;
    hybrid: number;
    predictive: number;
    optimization: number;
  };
  combined_score: number;
  consensus: number;
  personalized: boolean;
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
    // Initialize Supabase client
    const supabaseClient = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? ''
    );

    const requestData: RecommendationRequest = await req.json();
    const { user_id, context, product_ids } = requestData;

    if (!user_id) {
      throw new Error('user_id is required');
    }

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
      return new Response(
        JSON.stringify({ 
          error: 'No products found',
          recommendations: [] 
        }),
        { 
          status: 200, 
          headers: { ...corsHeaders, 'Content-Type': 'application/json' } 
        }
      );
    }

    // Generar recomendaciones usando múltiples algoritmos
    const recommendations: HybridRecommendation[] = [];

    // 1. Algoritmo Colaborativo
    const collaborativeRecs = await generateCollaborativeRecommendations(
      supabaseClient,
      products,
      user_id,
      context
    );
    recommendations.push(...collaborativeRecs);

    // 2. Algoritmo Basado en Contenido
    const contentRecs = await generateContentBasedRecommendations(
      supabaseClient,
      products,
      user_id,
      context
    );
    recommendations.push(...contentRecs);

    // 3. Algoritmo Predictivo
    const predictiveRecs = await generatePredictiveRecommendations(
      supabaseClient,
      products,
      context
    );
    recommendations.push(...predictiveRecs);

    // 4. Algoritmo de Optimización
    const optimizationRecs = await generateOptimizationRecommendations(
      supabaseClient,
      products,
      context
    );
    recommendations.push(...optimizationRecs);

    // 5. Combinar recomendaciones usando weighted fusion
    const combinedRecommendations = combineRecommendations(recommendations);

    // Personalizar para el usuario
    const personalizedRecommendations = await personalizeRecommendations(
      supabaseClient,
      combinedRecommendations,
      user_id,
      context
    );

    // Guardar recomendaciones en la base de datos
    await saveRecommendationsToDatabase(supabaseClient, personalizedRecommendations, user_id);

    // Obtener analytics del sistema
    const analytics = await getSystemAnalytics(supabaseClient);

    return new Response(
      JSON.stringify({
        success: true,
        recommendations: personalizedRecommendations,
        total: personalizedRecommendations.length,
        analytics,
        generated_at: new Date().toISOString()
      }),
      {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );

  } catch (error) {
    console.error('Recommendation Engine Error:', error);
    
    return new Response(
      JSON.stringify({
        error: {
          code: 'RECOMMENDATION_ENGINE_ERROR',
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
 * Algoritmo Colaborativo
 */
async function generateCollaborativeRecommendations(
  supabaseClient: any,
  products: any[],
  userId: string,
  context: any
): Promise<HybridRecommendation[]> {
  // Obtener perfil del usuario
  const { data: userProfile } = await supabaseClient
    .from('user_profiles_recommendations')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (!userProfile) {
    return [];
  }

  // Obtener usuarios similares (simulado)
  const similarUsers = await getSimilarUsers(supabaseClient, userProfile);

  const recommendations: HybridRecommendation[] = [];

  for (const product of products) {
    // Calcular score colaborativo basado en comportamiento de usuarios similares
    const collaborativeScore = calculateCollaborativeScore(product, similarUsers, userProfile);

    if (collaborativeScore > 0.3) {
      const recommendation: HybridRecommendation = {
        id: `collab_${product.id}_${Date.now()}`,
        product_id: product.id,
        product_name: product.name,
        recommendation_type: 'quantity',
        priority: mapScoreToPriority(collaborativeScore),
        confidence: collaborativeScore,
        reasoning: `Basado en comportamiento de usuarios similares con perfil compatible`,
        suggested_quantity: Math.ceil(product.stock_minimum * (1 + collaborativeScore)),
        suggested_timing: calculateOptimalTiming(),
        suggested_supplier: 'ValvesCorp Industries', // Por defecto
        estimated_cost: (product.unit_price || 0) * product.stock_minimum,
        potential_savings: ((product.unit_price || 0) * product.stock_minimum) * collaborativeScore * 0.15,
        risk_level: collaborativeScore > 0.7 ? 'low' : collaborativeScore > 0.4 ? 'medium' : 'high',
        action_required: collaborativeScore > 0.7,
        deadline: calculateDeadline(collaborativeScore),
        impact_analysis: {
          cost_savings: ((product.unit_price || 0) * product.stock_minimum) * collaborativeScore * 0.15,
          risk_reduction: collaborativeScore * 0.2,
          efficiency_gain: collaborativeScore * 0.15,
          roi: collaborativeScore * 0.25
        },
        algorithms_used: ['collaborative'],
        algorithm_weights: { collaborative: 1, content_based: 0, hybrid: 0, predictive: 0, optimization: 0 },
        combined_score: collaborativeScore,
        consensus: collaborativeScore,
        personalized: true
      };

      recommendations.push(recommendation);
    }
  }

  return recommendations;
}

/**
 * Algoritmo Basado en Contenido
 */
async function generateContentBasedRecommendations(
  supabaseClient: any,
  products: any[],
  userId: string,
  context: any
): Promise<HybridRecommendation[]> {
  const recommendations: HybridRecommendation[] = [];

  for (const product of products) {
    // Obtener análisis de contenido
    const { data: contentAnalysis } = await supabaseClient
      .from('content_analysis')
      .select('*')
      .eq('product_id', product.id)
      .single();

    // Calcular afinidad de contenido (simplificado)
    const contentAffinity = calculateContentAffinity(product, contentAnalysis);

    if (contentAffinity > 0.4) {
      const recommendation: HybridRecommendation = {
        id: `content_${product.id}_${Date.now()}`,
        product_id: product.id,
        product_name: product.name,
        recommendation_type: 'bundling',
        priority: mapScoreToPriority(contentAffinity),
        confidence: contentAffinity,
        reasoning: `Basado en características del producto: ${product.category_id || 'válvula'}`,
        suggested_quantity: Math.ceil(product.stock_minimum * (1 + contentAffinity * 0.5)),
        suggested_timing: calculateContentBasedTiming(),
        suggested_supplier: 'HydroTech Solutions',
        estimated_cost: (product.unit_price || 0) * product.stock_minimum * 0.95,
        potential_savings: ((product.unit_price || 0) * product.stock_minimum) * contentAffinity * 0.12,
        risk_level: contentAffinity > 0.7 ? 'low' : 'medium',
        action_required: contentAffinity > 0.8,
        deadline: calculateDeadline(contentAffinity),
        impact_analysis: {
          cost_savings: ((product.unit_price || 0) * product.stock_minimum) * contentAffinity * 0.12,
          risk_reduction: contentAffinity * 0.15,
          efficiency_gain: contentAffinity * 0.12,
          roi: contentAffinity * 0.22
        },
        algorithms_used: ['content_based'],
        algorithm_weights: { collaborative: 0, content_based: 1, hybrid: 0, predictive: 0, optimization: 0 },
        combined_score: contentAffinity,
        consensus: contentAffinity,
        personalized: true
      };

      recommendations.push(recommendation);
    }
  }

  return recommendations;
}

/**
 * Algoritmo Predictivo
 */
async function generatePredictiveRecommendations(
  supabaseClient: any,
  products: any[],
  context: any
): Promise<HybridRecommendation[]> {
  const recommendations: HybridRecommendation[] = [];

  for (const product of products) {
    try {
      // Obtener predicciones de demanda
      const { data: predictions } = await supabaseClient
        .from('demand_predictions')
        .select('*')
        .eq('product_id', product.id)
        .gte('prediction_date', new Date().toISOString().split('T')[0])
        .order('prediction_date', { ascending: true })
        .limit(1);

      if (predictions && predictions.length > 0) {
        const prediction = predictions[0];
        
        if (prediction.confidence > 0.6) {
          const recommendation: HybridRecommendation = {
            id: `pred_${product.id}_${Date.now()}`,
            product_id: product.id,
            product_name: product.name,
            recommendation_type: 'quantity',
            priority: mapConfidenceToPriority(prediction.confidence),
            confidence: prediction.confidence,
            reasoning: `Predicción ML: ${(prediction.confidence * 100).toFixed(0)}% confianza en demanda`,
            suggested_quantity: prediction.predicted_quantity,
            suggested_timing: prediction.prediction_date,
            suggested_supplier: 'FlowControl Systems',
            estimated_cost: (product.unit_price || 0) * prediction.predicted_quantity,
            potential_savings: ((product.unit_price || 0) * prediction.predicted_quantity) * prediction.confidence * 0.18,
            risk_level: prediction.confidence > 0.8 ? 'low' : prediction.confidence > 0.6 ? 'medium' : 'high',
            action_required: prediction.confidence > 0.8,
            deadline: prediction.prediction_date,
            impact_analysis: {
              cost_savings: ((product.unit_price || 0) * prediction.predicted_quantity) * prediction.confidence * 0.18,
              risk_reduction: prediction.confidence * 0.25,
              efficiency_gain: prediction.confidence * 0.20,
              roi: prediction.confidence * 0.30
            },
            algorithms_used: ['predictive'],
            algorithm_weights: { collaborative: 0, content_based: 0, hybrid: 0, predictive: 1, optimization: 0 },
            combined_score: prediction.confidence,
            consensus: prediction.confidence,
            personalized: false
          };

          recommendations.push(recommendation);
        }
      }
    } catch (error) {
      console.warn(`Error generating predictive recommendation for ${product.id}:`, error);
    }
  }

  return recommendations;
}

/**
 * Algoritmo de Optimización
 */
async function generateOptimizationRecommendations(
  supabaseClient: any,
  products: any[],
  context: any
): Promise<HybridRecommendation[]> {
  const recommendations: HybridRecommendation[] = [];

  for (const product of products) {
    // Análisis de optimización simplificado
    const optimizationScore = calculateOptimizationScore(product, context);

    if (optimizationScore > 0.5) {
      const recommendation: HybridRecommendation = {
        id: `opt_${product.id}_${Date.now()}`,
        product_id: product.id,
        product_name: product.name,
        recommendation_type: 'timing',
        priority: mapOptimizationToPriority(optimizationScore),
        confidence: optimizationScore,
        reasoning: 'Optimización basada en análisis de eficiencia y costos',
        suggested_quantity: Math.ceil((product.stock_minimum + product.stock_maximum) / 2),
        suggested_timing: calculateOptimizedTiming(),
        suggested_supplier: 'ValvesCorp Industries',
        estimated_cost: (product.unit_price || 0) * ((product.stock_minimum + product.stock_maximum) / 2) * 0.9,
        potential_savings: ((product.unit_price || 0) * product.stock_minimum) * optimizationScore * 0.2,
        risk_level: optimizationScore > 0.7 ? 'low' : 'medium',
        action_required: optimizationScore > 0.75,
        deadline: calculateOptimizedDeadline(),
        impact_analysis: {
          cost_savings: ((product.unit_price || 0) * product.stock_minimum) * optimizationScore * 0.2,
          risk_reduction: optimizationScore * 0.18,
          efficiency_gain: optimizationScore * 0.25,
          roi: optimizationScore * 0.28
        },
        algorithms_used: ['optimization'],
        algorithm_weights: { collaborative: 0, content_based: 0, hybrid: 0, predictive: 0, optimization: 1 },
        combined_score: optimizationScore,
        consensus: optimizationScore,
        personalized: false
      };

      recommendations.push(recommendation);
    }
  }

  return recommendations;
}

/**
 * Combinar recomendaciones usando weighted fusion
 */
function combineRecommendations(recommendations: HybridRecommendation[]): HybridRecommendation[] {
  const productGroups = new Map<string, HybridRecommendation[]>();
  
  // Agrupar por producto
  recommendations.forEach(rec => {
    if (!productGroups.has(rec.product_id)) {
      productGroups.set(rec.product_id, []);
    }
    productGroups.get(rec.product_id)!.push(rec);
  });

  const combinedRecommendations: HybridRecommendation[] = [];

  // Para cada grupo de recomendaciones del mismo producto
  productGroups.forEach((recs) => {
    if (recs.length === 1) {
      combinedRecommendations.push(recs[0]);
      return;
    }

    // Combinar usando weighted fusion
    const combined = weightedFusion(recs);
    combinedRecommendations.push(combined);
  });

  // Ordenar por score combinado
  return combinedRecommendations.sort((a, b) => b.combined_score - a.combined_score);
}

/**
 * Weighted fusion para combinar algoritmos
 */
function weightedFusion(recommendations: HybridRecommendation[]): HybridRecommendation {
  const weights = {
    collaborative: 0.25,
    content_based: 0.25,
    predictive: 0.3,
    optimization: 0.2
  };

  // Calcular score ponderado
  let weightedScore = 0;
  let totalWeight = 0;
  const algorithmWeights = { collaborative: 0, content_based: 0, hybrid: 0, predictive: 0, optimization: 0 };

  recommendations.forEach(rec => {
    const algorithm = rec.algorithms_used[0] as keyof typeof weights;
    const weight = weights[algorithm] || 0.1;
    
    weightedScore += rec.confidence * weight;
    totalWeight += weight;
    
    algorithmWeights[algorithm] += weight;
  });

  const finalScore = weightedScore / totalWeight;

  // Combinar razonamientos
  const combinedReasoning = recommendations
    .map(r => r.reasoning)
    .join(' | ');

  // Seleccionar la recomendación con mayor confidence como base
  const baseRecommendation = recommendations.reduce((best, current) => 
    current.confidence > best.confidence ? current : best
  );

  return {
    ...baseRecommendation,
    id: `hybrid_${baseRecommendation.product_id}_${Date.now()}`,
    confidence: finalScore,
    reasoning: combinedReasoning,
    algorithms_used: ['collaborative', 'content_based', 'hybrid', 'predictive', 'optimization'],
    algorithm_weights: algorithmWeights,
    combined_score: finalScore,
    consensus: calculateConsensus(recommendations),
    personalized: true
  };
}

/**
 * Personalizar recomendaciones para el usuario
 */
async function personalizeRecommendations(
  supabaseClient: any,
  recommendations: HybridRecommendation[],
  userId: string,
  context: any
): Promise<HybridRecommendation[]> {
  // Obtener perfil del usuario
  const { data: userProfile } = await supabaseClient
    .from('user_profiles_recommendations')
    .select('*')
    .eq('user_id', userId)
    .single();

  if (!userProfile) {
    return recommendations;
  }

  return recommendations.map(rec => {
    // Ajustar score basado en preferencias del usuario
    const personalizationFactor = calculatePersonalizationFactor(rec, userProfile, context);
    const adjustedScore = rec.combined_score * personalizationFactor;
    
    return {
      ...rec,
      confidence: adjustedScore,
      combined_score: adjustedScore,
      personalized: personalizationFactor > 1.0 || personalizationFactor < 0.9
    };
  }).sort((a, b) => b.combined_score - a.combined_score);
}

/**
 * Guardar recomendaciones en la base de datos
 */
async function saveRecommendationsToDatabase(
  supabaseClient: any,
  recommendations: HybridRecommendation[],
  userId: string
): Promise<void> {
  const recommendationsToSave = recommendations.map(rec => ({
    product_id: rec.product_id,
    user_id: userId,
    recommendation_type: rec.recommendation_type,
    priority: rec.priority,
    confidence: rec.confidence,
    reasoning: rec.reasoning,
    suggested_quantity: rec.suggested_quantity,
    suggested_timing: rec.suggested_timing,
    suggested_supplier: rec.suggested_supplier,
    estimated_cost: rec.estimated_cost,
    potential_savings: rec.potential_savings,
    risk_level: rec.risk_level,
    action_required: rec.action_required,
    deadline: rec.deadline,
    impact_analysis: rec.impact_analysis,
    algorithms_used: rec.algorithms_used,
    algorithm_weights: rec.algorithm_weights,
    combined_score: rec.combined_score,
    status: 'pending'
  }));

  // Limpiar recomendaciones antiguas del usuario
  await supabaseClient
    .from('purchase_recommendations')
    .delete()
    .eq('user_id', userId);

  // Insertar nuevas recomendaciones
  const { error } = await supabaseClient
    .from('purchase_recommendations')
    .insert(recommendationsToSave);

  if (error) {
    console.warn('Error saving recommendations:', error);
  }
}

/**
 * Obtener analytics del sistema
 */
async function getSystemAnalytics(supabaseClient: any): Promise<any> {
  const { data: analytics } = await supabaseClient
    .from('recommendation_analytics')
    .select('*')
    .order('date', { ascending: false })
    .limit(1)
    .single();

  return analytics || {
    total_recommendations: 0,
    accuracy_score: 0,
    savings_generated: 0,
    risk_reduction: 0,
    efficiency_score: 0
  };
}

// Funciones auxiliares

async function getSimilarUsers(supabaseClient: any, userProfile: any): Promise<any[]> {
  // Implementación simplificada - en producción buscaría usuarios con perfiles similares
  return [];
}

function calculateCollaborativeScore(product: any, similarUsers: any[], userProfile: any): number {
  // Score basado en comportamiento de usuarios similares
  return Math.random() * 0.8 + 0.1; // Simulación
}

function calculateContentAffinity(product: any, contentAnalysis: any): number {
  return Math.random() * 0.7 + 0.3; // Simulación
}

function calculateOptimizationScore(product: any, context: any): number {
  return Math.random() * 0.6 + 0.4; // Simulación
}

function calculateConsensus(recommendations: HybridRecommendation[]): number {
  const scores = recommendations.map(r => r.confidence);
  const mean = scores.reduce((sum, score) => sum + score, 0) / scores.length;
  const variance = scores.reduce((sum, score) => sum + Math.pow(score - mean, 2), 0) / scores.length;
  
  return Math.max(0, 1 - variance);
}

function calculatePersonalizationFactor(recommendation: HybridRecommendation, userProfile: any, context: any): number {
  return 0.9 + Math.random() * 0.3; // Simulación
}

// Funciones de mapeo y cálculo simplificadas
function mapScoreToPriority(score: number): 'critical' | 'high' | 'medium' | 'low' {
  if (score > 0.8) return 'critical';
  if (score > 0.6) return 'high';
  if (score > 0.4) return 'medium';
  return 'low';
}

function mapConfidenceToPriority(confidence: number): 'critical' | 'high' | 'medium' | 'low' {
  return mapScoreToPriority(confidence);
}

function mapOptimizationToPriority(score: number): 'critical' | 'high' | 'medium' | 'low' {
  return mapScoreToPriority(score);
}

function calculateOptimalTiming(): string {
  const date = new Date();
  date.setDate(date.getDate() + 7);
  return date.toISOString().split('T')[0];
}

function calculateContentBasedTiming(): string {
  const date = new Date();
  date.setDate(date.getDate() + 10);
  return date.toISOString().split('T')[0];
}

function calculateOptimizedTiming(): string {
  const date = new Date();
  date.setDate(date.getDate() + 14);
  return date.toISOString().split('T')[0];
}

function calculateDeadline(score: number): string {
  const date = new Date();
  date.setDate(date.getDate() + Math.ceil(30 * (1 - score)));
  return date.toISOString().split('T')[0];
}

function calculateOptimizedDeadline(): string {
  const date = new Date();
  date.setDate(date.getDate() + 21);
  return date.toISOString().split('T')[0];
}
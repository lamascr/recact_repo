// Edge Function para motor de recomendaciones de compra inteligente
// Implementada en TypeScript para Supabase

import { serve } from "https://deno.land/std@0.168.0/http/server.ts"
import { createClient } from "https://esm.sh/@supabase/supabase-js@2"

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, GET, OPTIONS, PUT, DELETE, PATCH',
  'Access-Control-Max-Age': '86400',
  'Access-Control-Allow-Credentials': 'false'
}

interface Product {
  id: string
  name: string
  category: string
  cost_per_unit: number
  holding_cost_rate: number
  demand_rate: number
  lead_time: number
  supplier_cost: number
  storage_space: number
  current_stock: number
  min_stock: number
  max_stock: number
}

interface OptimizationResult {
  best_solution: Record<string, Record<string, number>>
  metrics: {
    total_cost: number
    service_level: number
    total_space: number
    [key: string]: any
  }
  recommendations: any[]
}

interface RecommendationRequest {
  products: Product[]
  optimization_result: OptimizationResult
  preferences?: {
    urgency_threshold?: number
    cost_sensitivity?: number
    service_priority?: number
    space_constraints?: number
  }
  constraints?: {
    max_budget?: number
    max_orders_per_day?: number
    preferred_suppliers?: string[]
    exclude_categories?: string[]
  }
}

interface PurchaseRecommendation {
  product_id: string
  product_name: string
  category: string
  current_stock: number
  recommended_order: number
  reorder_point: number
  safety_stock: number
  urgency_level: string
  reason: string
  cost_impact: number
  priority_score: number
  expected_delivery: string
  supplier_suggestions: string[]
  alternative_actions: string[]
  risk_assessment: {
    stockout_risk: number
    overstock_risk: number
    cost_risk: number
  }
}

class RecommendationEngine {
  private products: Product[]
  private optimizationResult: OptimizationResult
  private preferences: any
  private constraints: any

  constructor(
    products: Product[], 
    optimizationResult: OptimizationResult, 
    preferences?: any, 
    constraints?: any
  ) {
    this.products = products
    this.optimizationResult = optimizationResult
    this.preferences = {
      urgency_threshold: 0.7,
      cost_sensitivity: 0.5,
      service_priority: 0.8,
      space_constraints: 0.6,
      ...preferences
    }
    this.constraints = {
      max_budget: Infinity,
      max_orders_per_day: 50,
      preferred_suppliers: [],
      exclude_categories: [],
      ...constraints
    }
  }

  generateRecommendations(): PurchaseRecommendation[] {
    const recommendations = []
    const productMap = new Map(this.products.map(p => [p.id, p]))
    
    // Generate base recommendations from optimization result
    for (const [productId, solution] of Object.entries(this.optimizationResult.best_solution)) {
      const product = productMap.get(productId)
      if (!product) continue
      
      // Skip excluded categories
      if (this.constraints.exclude_categories.includes(product.category)) {
        continue
      }
      
      const recommendation = this.analyzeProduct(product, solution)
      if (recommendation) {
        recommendations.push(recommendation)
      }
    }
    
    // Apply constraints and preferences
    const filteredRecommendations = this.applyConstraints(recommendations)
    const prioritizedRecommendations = this.prioritizeRecommendations(filteredRecommendations)
    
    // Generate batch recommendations
    const batchRecommendations = this.generateBatchRecommendations(prioritizedRecommendations)
    
    return batchRecommendations
  }

  private analyzeProduct(product: Product, solution: Record<string, number>): PurchaseRecommendation | null {
    const currentStock = product.current_stock
    const inventoryLevel = solution.inventory_level || currentStock
    const reorderPoint = solution.reorder_point || 0
    const safetyStock = solution.safety_stock || 0
    const orderQuantity = solution.order_quantity || 0
    
    // Calculate need for reordering
    const needsReorder = currentStock <= reorderPoint
    const isCritical = currentStock <= safetyStock
    
    if (!needsReorder) {
      return null // No recommendation needed
    }
    
    // Calculate recommended order quantity
    let recommendedOrder = Math.max(orderQuantity, reorderPoint + safetyStock - currentStock)
    
    // Apply constraints
    if (recommendedOrder < product.min_stock) {
      recommendedOrder = product.min_stock
    }
    if (recommendedOrder > product.max_stock - currentStock) {
      recommendedOrder = Math.max(0, product.max_stock - currentStock)
    }
    
    // Calculate priority score
    const priorityScore = this.calculatePriorityScore(product, currentStock, reorderPoint, isCritical)
    
    // Generate reason
    const reason = this.generateReason(product, currentStock, reorderPoint, safetyStock)
    
    // Calculate cost impact
    const costImpact = recommendedOrder * product.cost_per_unit
    
    // Estimate delivery time
    const expectedDelivery = this.estimateDeliveryTime(product)
    
    // Generate supplier suggestions
    const supplierSuggestions = this.generateSupplierSuggestions(product)
    
    // Generate alternative actions
    const alternativeActions = this.generateAlternativeActions(product, currentStock, reorderPoint)
    
    // Assess risks
    const riskAssessment = this.assessRisks(product, currentStock, recommendedOrder)
    
    return {
      product_id: product.id,
      product_name: product.name,
      category: product.category,
      current_stock: currentStock,
      recommended_order: Math.max(0, Math.floor(recommendedOrder)),
      reorder_point: reorderPoint,
      safety_stock: safetyStock,
      urgency_level: this.determineUrgencyLevel(isCritical, priorityScore),
      reason,
      cost_impact: costImpact,
      priority_score: priorityScore,
      expected_delivery: expectedDelivery,
      supplier_suggestions: supplierSuggestions,
      alternative_actions: alternativeActions,
      risk_assessment
    }
  }

  private calculatePriorityScore(
    product: Product, 
    currentStock: number, 
    reorderPoint: number, 
    isCritical: boolean
  ): number {
    let score = 0.0
    
    // Base urgency score
    if (isCritical) {
      score += 0.9
    } else if (currentStock <= reorderPoint * 0.7) {
      score += 0.7
    } else {
      score += 0.4
    }
    
    // Product importance factors
    if (product.demand_rate > 100) {
      score += 0.3 // High demand products
    } else if (product.demand_rate > 50) {
      score += 0.2 // Medium demand
    }
    
    // Cost importance
    if (product.cost_per_unit > 1000) {
      score += 0.2 // High-value items
    } else if (product.cost_per_unit > 500) {
      score += 0.1
    }
    
    // Lead time consideration
    if (product.lead_time > 14) {
      score += 0.15 // Long lead time items need more attention
    }
    
    // Storage space consideration
    if (product.storage_space > 10) {
      score += 0.1 // Large items
    }
    
    // Apply preferences
    score *= this.preferences.service_priority
    
    return Math.min(1.0, score)
  }

  private generateReason(
    product: Product, 
    currentStock: number, 
    reorderPoint: number, 
    safetyStock: number
  ): string {
    if (currentStock <= 0) {
      return `Stock agotado para ${product.name}. Pedido urgente necesario para evitar paradas de producción.`
    } else if (currentStock <= safetyStock) {
      return `Stock crítico (${currentStock}) por debajo del stock de seguridad (${safetyStock}). Riesgo alto de desabastecimiento.`
    } else if (currentStock <= reorderPoint * 0.5) {
      return `Stock bajo (${currentStock}) - punto de reorden: ${reorderPoint}. Programar pedido para mantener niveles óptimos.`
    } else {
      return `Reorden preventivo - stock actual: ${currentStock}, punto de reorden: ${reorderPoint}.`
    }
  }

  private estimateDeliveryTime(product: Product): string {
    const baseLeadTime = product.lead_time || 7
    
    // Factor in supplier reliability
    const reliabilityFactor = 0.8 + Math.random() * 0.4 // Simulate reliability
    const estimatedDays = Math.ceil(baseLeadTime / reliabilityFactor)
    
    const today = new Date()
    const deliveryDate = new Date(today.getTime() + estimatedDays * 24 * 60 * 60 * 1000)
    
    return deliveryDate.toISOString().split('T')[0]
  }

  private generateSupplierSuggestions(product: Product): string[] {
    const suggestions = []
    
    // Primary supplier
    suggestions.push(`Proveedor principal: ${product.supplier_cost > 0 ? 'Proveedor actual' : 'A determinar'}`)
    
    // Alternative suggestions based on product characteristics
    if (product.category === 'Electronic') {
      suggestions.push('Proveedores especializados en componentes electrónicos')
    } else if (product.category === 'Mechanical') {
      suggestions.push('Distribuidores de equipos industriales')
    } else if (product.category === 'Hydraulic') {
      suggestions.push('Proveedores de sistemas hidráulicos')
    }
    
    // Lead time considerations
    if (product.lead_time > 10) {
      suggestions.push('Proveedores con entrega express')
    }
    
    return suggestions
  }

  private generateAlternativeActions(
    product: Product, 
    currentStock: number, 
    reorderPoint: number
  ): string[] {
    const actions = []
    
    // Immediate alternatives
    if (currentStock < reorderPoint * 0.3) {
      actions.push('Solicitar entrega urgente')
      actions.push('Contactar proveedores alternativos')
    }
    
    // Medium-term alternatives
    if (currentStock > 0) {
      actions.push('Monitorear consumo diario')
      actions.push('Ajustar parámetros de reorden')
    }
    
    // Strategic alternatives
    actions.push('Revisar pronóstico de demanda')
    actions.push('Evaluar opciones de abastecimiento')
    
    if (product.storage_space > 5) {
      actions.push('Considerar distribución en múltiples ubicaciones')
    }
    
    return actions
  }

  private assessRisks(product: Product, currentStock: number, recommendedOrder: number): any {
    const demandRate = product.demand_rate || 10
    const leadTime = product.lead_time || 7
    
    // Stockout risk
    const daysUntilStockout = currentStock / demandRate
    const stockoutRisk = daysUntilStockout < leadTime ? 0.8 : 0.2
    
    // Overstock risk
    const totalStock = currentStock + recommendedOrder
    const overstockRisk = totalStock > (product.max_stock || 1000) ? 0.7 : 0.1
    
    // Cost risk (depends on budget constraints)
    const costImpact = recommendedOrder * product.cost_per_unit
    const budgetUtilization = costImpact / (this.constraints.max_budget || Infinity)
    const costRisk = budgetUtilization > 0.8 ? 0.6 : budgetUtilization > 0.5 ? 0.3 : 0.1
    
    return {
      stockout_risk: stockoutRisk,
      overstock_risk: overstockRisk,
      cost_risk: costRisk
    }
  }

  private determineUrgencyLevel(isCritical: boolean, priorityScore: number): string {
    if (isCritical || priorityScore > 0.8) {
      return 'high'
    } else if (priorityScore > 0.5) {
      return 'medium'
    } else {
      return 'low'
    }
  }

  private applyConstraints(recommendations: PurchaseRecommendation[]): PurchaseRecommendation[] {
    let filtered = recommendations
    
    // Apply budget constraint
    if (this.constraints.max_budget !== Infinity) {
      let totalBudget = 0
      filtered = filtered.filter(rec => {
        const newTotal = totalBudget + rec.cost_impact
        if (newTotal <= this.constraints.max_budget) {
          totalBudget = newTotal
          return true
        }
        return false
      })
    }
    
    // Apply daily orders constraint
    if (this.constraints.max_orders_per_day) {
      // Sort by priority and take top recommendations
      filtered = filtered
        .sort((a, b) => b.priority_score - a.priority_score)
        .slice(0, this.constraints.max_orders_per_day)
    }
    
    // Apply supplier preferences
    if (this.constraints.preferred_suppliers.length > 0) {
      // Prioritize recommendations with preferred suppliers
      filtered.forEach(rec => {
        if (this.constraints.preferred_suppliers.some(supplier => 
          rec.supplier_suggestions.some(suggestion => 
            suggestion.toLowerCase().includes(supplier.toLowerCase())
          )
        )) {
          rec.priority_score *= 1.1
        }
      })
    }
    
    return filtered
  }

  private prioritizeRecommendations(recommendations: PurchaseRecommendation[]): PurchaseRecommendation[] {
    // Sort by priority score, then by urgency, then by cost impact
    return recommendations.sort((a, b) => {
      // First by priority score
      if (a.priority_score !== b.priority_score) {
        return b.priority_score - a.priority_score
      }
      
      // Then by urgency level
      const urgencyOrder = { 'high': 3, 'medium': 2, 'low': 1 }
      const urgencyDiff = urgencyOrder[b.urgency_level] - urgencyOrder[a.urgency_level]
      if (urgencyDiff !== 0) {
        return urgencyDiff
      }
      
      // Finally by cost impact (higher cost first for immediate consideration)
      return b.cost_impact - a.cost_impact
    })
  }

  private generateBatchRecommendations(recommendations: PurchaseRecommendation[]): PurchaseRecommendation[] {
    // Group recommendations by urgency level
    const urgent = recommendations.filter(r => r.urgency_level === 'high')
    const medium = recommendations.filter(r => r.urgency_level === 'medium')
    const low = recommendations.filter(r => r.urgency_level === 'low')
    
    // Add batch-specific information
    const addBatchInfo = (recs: PurchaseRecommendation[], batchType: string) => {
      return recs.map((rec, index) => ({
        ...rec,
        batch_info: {
          batch_type: batchType,
          batch_order: index + 1,
          total_batches: recs.length,
          suggested_execution_date: this.calculateBatchExecutionDate(batchType, index)
        }
      }))
    }
    
    return [
      ...addBatchInfo(urgent, 'immediate'),
      ...addBatchInfo(medium, 'scheduled'),
      ...addBatchInfo(low, 'future')
    ]
  }

  private calculateBatchExecutionDate(batchType: string, index: number): string {
    const today = new Date()
    const offsetDays = batchType === 'immediate' ? 1 : 
                      batchType === 'scheduled' ? 7 : 30
    
    const executionDate = new Date(today.getTime() + (offsetDays + index * 2) * 24 * 60 * 60 * 1000)
    return executionDate.toISOString().split('T')[0]
  }
}

serve(async (req) => {
  // Handle CORS
  if (req.method === 'OPTIONS') {
    return new Response(null, { status: 200, headers: corsHeaders })
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')

    if (!supabaseUrl || !supabaseKey) {
      throw new Error('Missing Supabase configuration')
    }

    const supabase = createClient(supabaseUrl, supabaseKey)

    // Parse request
    const requestData: RecommendationRequest = await req.json()
    
    // Validate request
    if (!requestData.products || requestData.products.length === 0) {
      throw new Error('Products array is required')
    }
    
    if (!requestData.optimization_result) {
      throw new Error('Optimization result is required')
    }

    // Initialize recommendation engine
    const engine = new RecommendationEngine(
      requestData.products,
      requestData.optimization_result,
      requestData.preferences,
      requestData.constraints
    )

    // Generate recommendations
    const recommendations = engine.generateRecommendations()

    // Generate summary statistics
    const summary = {
      total_recommendations: recommendations.length,
      urgent_recommendations: recommendations.filter(r => r.urgency_level === 'high').length,
      medium_recommendations: recommendations.filter(r => r.urgency_level === 'medium').length,
      low_recommendations: recommendations.filter(r => r.urgency_level === 'low').length,
      total_cost_impact: recommendations.reduce((sum, r) => sum + r.cost_impact, 0),
      average_priority_score: recommendations.length > 0 ? 
        recommendations.reduce((sum, r) => sum + r.priority_score, 0) / recommendations.length : 0,
      categories_affected: [...new Set(recommendations.map(r => r.category))],
      high_risk_items: recommendations.filter(r => 
        r.risk_assessment.stockout_risk > 0.5 || 
        r.risk_assessment.overstock_risk > 0.5
      ).length
    }

    // Store recommendations in database (optional)
    try {
      await supabase
        .from('purchase_recommendations')
        .insert({
          summary,
          recommendations: recommendations,
          preferences: requestData.preferences,
          constraints: requestData.constraints,
          created_at: new Date().toISOString()
        })
    } catch (dbError) {
      console.warn('Could not store recommendations in database:', dbError)
    }

    // Log generation
    console.log(`Generated ${recommendations.length} purchase recommendations`)

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        data: {
          recommendations,
          summary,
          metadata: {
            total_products: requestData.products.length,
            products_with_recommendations: recommendations.length,
            generation_timestamp: new Date().toISOString()
          }
        },
        timestamp: new Date().toISOString()
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Recommendation generation error:', error)

    // Return error response
    const errorResponse = {
      success: false,
      error: {
        code: 'RECOMMENDATION_ERROR',
        message: error.message
      },
      timestamp: new Date().toISOString()
    }

    return new Response(JSON.stringify(errorResponse), {
      status: 500,
      headers: { ...corsHeaders, 'Content-Type': 'application/json' }
    })
  }
})
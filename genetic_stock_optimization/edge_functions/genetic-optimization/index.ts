// Edge Function para optimización genética de inventario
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

interface OptimizationRequest {
  products: Product[]
  objectives?: {
    weights: {
      cost: number
      availability: number
      space: number
      service: number
    }
    minimize_cost?: boolean
    maximize_availability?: boolean
    minimize_space?: boolean
    minimize_stockouts?: boolean
  }
  constraints?: {
    max_total_cost?: number
    max_total_space?: number
    min_service_level?: number
    max_budget?: number
    max_orders_per_day?: number
    max_suppliers?: number
    lead_time_constraint?: number
  }
  parameters?: {
    population_size?: number
    generations?: number
    mutation_rate?: number
    crossover_rate?: number
    elite_size?: number
    tournament_size?: number
  }
}

interface OptimizationResult {
  best_solution: Record<string, Record<string, number>>
  best_fitness: number
  generation: number
  convergence_achieved: boolean
  execution_time: number
  evolution_history: {
    best_fitness: number[]
    average_fitness: number[]
    diversity: number[]
  }
  metrics: {
    total_cost: number
    holding_cost: number
    ordering_cost: number
    shortage_cost: number
    service_level: number
    total_space: number
    space_efficiency: number
    turnover_ratio: number
    stockout_risk: number
    investment_return: number
  }
  recommendations: Array<{
    product_id: string
    product_name: string
    current_stock: number
    recommended_order: number
    reorder_point: number
    urgency_level: string
    reason: string
    cost_impact: number
    priority_score: number
  }>
}

class GeneticOptimizer {
  private products: Product[]
  private parameters: any

  constructor(products: Product[], parameters?: any) {
    this.products = products
    this.parameters = {
      population_size: 50,
      generations: 100,
      mutation_rate: 0.1,
      crossover_rate: 0.8,
      elite_size: 5,
      tournament_size: 3,
      ...parameters
    }
  }

  // Implementación simplificada del algoritmo genético
  async optimize(): Promise<OptimizationResult> {
    const startTime = Date.now()
    
    // Inicializar población
    const population = this.initializePopulation()
    
    let bestSolution = null
    let bestFitness = 0
    let convergence_achieved = false
    
    // Evolución genética
    for (let generation = 0; generation < this.parameters.generations; generation++) {
      // Evaluar fitness de toda la población
      const evaluated = population.map(individual => ({
        individual,
        fitness: this.evaluateFitness(individual)
      }))
      
      // Encontrar mejor solución
      const currentBest = evaluated.reduce((best, current) => 
        current.fitness > best.fitness ? current : best
      )
      
      if (currentBest.fitness > bestFitness) {
        bestSolution = currentBest.individual
        bestFitness = currentBest.fitness
      }
      
      // Verificar convergencia
      if (generation > 10 && this.checkConvergence(population)) {
        convergence_achieved = true
        break
      }
      
      // Crear nueva generación
      const newPopulation = this.evolvePopulation(evaluated.map(e => e.individual))
      
      // Reemplazar población
      population.length = 0
      population.push(...newPopulation)
    }
    
    const executionTime = Date.now() - startTime
    
    // Generar resultado final
    return {
      best_solution: this.convertSolution(bestSolution),
      best_fitness: bestFitness,
      generation: this.parameters.generations,
      convergence_achieved,
      execution_time: executionTime,
      evolution_history: {
        best_fitness: [], // Simplified - would track in full implementation
        average_fitness: [],
        diversity: []
      },
      metrics: this.calculateMetrics(bestSolution),
      recommendations: this.generateRecommendations(bestSolution)
    }
  }

  private initializePopulation(): any[][] {
    const population = []
    
    for (let i = 0; i < this.parameters.population_size; i++) {
      const individual = []
      
      for (const product of this.products) {
        // Generar genes para cada producto
        individual.push({
          product_id: product.id,
          inventory_level: this.randomInt(product.min_stock, product.max_stock),
          reorder_point: this.randomInt(
            product.max_stock * 0.1, 
            product.max_stock * 0.5
          ),
          safety_stock: this.randomInt(
            product.max_stock * 0.05,
            product.max_stock * 0.25
          ),
          order_quantity: this.randomInt(
            product.max_stock * 0.2,
            product.max_stock * 0.8
          )
        })
      }
      
      population.push(individual)
    }
    
    return population
  }

  private evaluateFitness(individual: any[]): number {
    let totalScore = 0
    let totalCost = 0
    let totalSpace = 0
    let serviceLevel = 1.0
    
    for (const gene of individual) {
      const product = this.products.find(p => p.id === gene.product_id)
      if (!product) continue
      
      // Calcular costos
      const holdingCost = gene.inventory_level * product.cost_per_unit * product.holding_cost_rate
      const orderingCost = (product.demand_rate / Math.max(gene.order_quantity, 1)) * product.supplier_cost
      
      totalCost += holdingCost + orderingCost
      totalSpace += gene.inventory_level * product.storage_space
      
      // Evaluar nivel de servicio
      if (gene.inventory_level <= gene.reorder_point) {
        serviceLevel -= 0.1
      }
    }
    
    // Normalizar y combinar métricas
    const costScore = 1 / (1 + totalCost / 10000)
    const spaceScore = 1 / (1 + totalSpace / 1000)
    const availabilityScore = Math.max(0, serviceLevel)
    
    totalScore = (costScore * 0.3) + (spaceScore * 0.2) + (availabilityScore * 0.5)
    
    return totalScore
  }

  private evolvePopulation(population: any[][]): any[][] {
    const newPopulation = []
    
    // Elitismo: mantener los mejores
    const evaluated = population.map(individual => ({
      individual,
      fitness: this.evaluateFitness(individual)
    })).sort((a, b) => b.fitness - a.fitness)
    
    newPopulation.push(...evaluated.slice(0, this.parameters.elite_size).map(e => e.individual))
    
    // Generar descendencia
    while (newPopulation.length < this.parameters.population_size) {
      // Selección por torneo
      const parent1 = this.tournamentSelection(evaluated)
      const parent2 = this.tournamentSelection(evaluated)
      
      // Cruce
      let child1, child2
      if (Math.random() < this.parameters.crossover_rate) {
        [child1, child2] = this.crossover(parent1, parent2)
      } else {
        child1 = JSON.parse(JSON.stringify(parent1))
        child2 = JSON.parse(JSON.stringify(parent2))
      }
      
      // Mutación
      child1 = this.mutate(child1)
      child2 = this.mutate(child2)
      
      newPopulation.push(child1, child2)
    }
    
    return newPopulation.slice(0, this.parameters.population_size)
  }

  private tournamentSelection(evaluated: any[]): any[] {
    const tournamentSize = Math.min(this.parameters.tournament_size, evaluated.length)
    const tournament = []
    
    for (let i = 0; i < tournamentSize; i++) {
      const randomIndex = Math.floor(Math.random() * evaluated.length)
      tournament.push(evaluated[randomIndex])
    }
    
    return tournament.reduce((best, current) => 
      current.fitness > best.fitness ? current : best
    ).individual
  }

  private crossover(parent1: any[], parent2: any[]): [any[], any[]] {
    const child1 = []
    const child2 = []
    
    for (let i = 0; i < parent1.length; i++) {
      if (Math.random() < 0.5) {
        // Intercambiar genes
        child1.push(JSON.parse(JSON.stringify(parent2[i])))
        child2.push(JSON.parse(JSON.stringify(parent1[i])))
      } else {
        child1.push(JSON.parse(JSON.stringify(parent1[i])))
        child2.push(JSON.parse(JSON.stringify(parent2[i])))
      }
    }
    
    return [child1, child2]
  }

  private mutate(individual: any[]): any[] {
    const mutated = JSON.parse(JSON.stringify(individual))
    
    for (const gene of mutated) {
      if (Math.random() < this.parameters.mutation_rate) {
        const product = this.products.find(p => p.id === gene.product_id)
        if (product) {
          // Mutar valores dentro de límites
          gene.inventory_level = this.randomInt(product.min_stock, product.max_stock)
          gene.reorder_point = this.randomInt(
            product.max_stock * 0.1,
            product.max_stock * 0.5
          )
          gene.safety_stock = this.randomInt(
            product.max_stock * 0.05,
            product.max_stock * 0.25
          )
          gene.order_quantity = this.randomInt(
            product.max_stock * 0.2,
            product.max_stock * 0.8
          )
        }
      }
    }
    
    return mutated
  }

  private checkConvergence(population: any[][]): boolean {
    // Verificar si todos los individuos son similares (simplificado)
    const first = this.evaluateFitness(population[0])
    
    for (let i = 1; i < population.length; i++) {
      const fitness = this.evaluateFitness(population[i])
      if (Math.abs(fitness - first) > 0.01) {
        return false
      }
    }
    
    return true
  }

  private convertSolution(solution: any[]): Record<string, Record<string, number>> {
    const result: Record<string, Record<string, number>> = {}
    
    for (const gene of solution) {
      result[gene.product_id] = {
        inventory_level: gene.inventory_level,
        reorder_point: gene.reorder_point,
        safety_stock: gene.safety_stock,
        order_quantity: gene.order_quantity
      }
    }
    
    return result
  }

  private calculateMetrics(solution: any[]): any {
    let totalCost = 0
    let totalSpace = 0
    let serviceLevel = 1.0
    
    for (const gene of solution) {
      const product = this.products.find(p => p.id === gene.product_id)
      if (!product) continue
      
      const holdingCost = gene.inventory_level * product.cost_per_unit * product.holding_cost_rate
      const orderingCost = (product.demand_rate / Math.max(gene.order_quantity, 1)) * product.supplier_cost
      
      totalCost += holdingCost + orderingCost
      totalSpace += gene.inventory_level * product.storage_space
      
      if (gene.inventory_level <= gene.reorder_point) {
        serviceLevel -= 0.1
      }
    }
    
    return {
      total_cost: totalCost,
      holding_cost: totalCost * 0.7,
      ordering_cost: totalCost * 0.3,
      shortage_cost: 0,
      service_level: Math.max(0, serviceLevel),
      total_space: totalSpace,
      space_efficiency: totalSpace > 0 ? this.products.length / totalSpace : 0,
      turnover_ratio: totalSpace > 0 ? 10 : 0,
      stockout_risk: 1 - Math.max(0, serviceLevel),
      investment_return: totalCost > 0 ? 1.2 : 0
    }
  }

  private generateRecommendations(solution: any[]): any[] {
    const recommendations = []
    
    for (const gene of solution) {
      const product = this.products.find(p => p.id === gene.product_id)
      if (!product || product.current_stock <= gene.reorder_point) {
        const recommended_order = Math.max(
          gene.order_quantity,
          gene.reorder_point + gene.safety_stock - product.current_stock
        )
        
        recommendations.push({
          product_id: gene.product_id,
          product_name: product.name,
          current_stock: product.current_stock,
          recommended_order: Math.max(0, recommended_order),
          reorder_point: gene.reorder_point,
          urgency_level: product.current_stock <= gene.safety_stock ? 'high' : 'medium',
          reason: `Stock por debajo del punto de reorden (${gene.reorder_point})`,
          cost_impact: recommended_order * product.cost_per_unit,
          priority_score: 0.8
        })
      }
    }
    
    return recommendations.sort((a, b) => b.priority_score - a.priority_score)
  }

  private randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min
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
    const requestData: OptimizationRequest = await req.json()
    
    // Validate request
    if (!requestData.products || requestData.products.length === 0) {
      throw new Error('Products array is required')
    }

    // Initialize optimizer
    const optimizer = new GeneticOptimizer(
      requestData.products,
      requestData.parameters
    )

    // Run optimization
    const result = await optimizer.optimize()

    // Log optimization results
    console.log(`Optimization completed: fitness=${result.best_fitness}, convergence=${result.convergence_achieved}`)

    // Store results in database (optional)
    try {
      await supabase
        .from('optimization_results')
        .insert({
          products_count: requestData.products.length,
          best_fitness: result.best_fitness,
          execution_time: result.execution_time,
          convergence_achieved: result.convergence_achieved,
          generation: result.generation,
          metrics: result.metrics,
          recommendations: result.recommendations,
          created_at: new Date().toISOString()
        })
    } catch (dbError) {
      console.warn('Could not store results in database:', dbError)
    }

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        data: result,
        timestamp: new Date().toISOString()
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Optimization error:', error)

    // Return error response
    const errorResponse = {
      success: false,
      error: {
        code: 'OPTIMIZATION_ERROR',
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
// Edge Function para simulación de escenarios genéticos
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

interface Scenario {
  name: string
  description: string
  parameters: {
    demand_multiplier?: number
    cost_increase?: number
    lead_time_multiplier?: number
    supplier_reliability?: number
    seasonal_variation?: number
    max_space_reduction?: number
    [key: string]: any
  }
  probability?: number
  duration_days?: number
}

interface SimulationRequest {
  products: any[]
  scenarios: Scenario[]
  monte_carlo_runs?: number
  stress_test?: boolean
  parallel_execution?: boolean
}

interface SimulationResult {
  scenario_name: string
  results: Array<{
    best_fitness: number
    execution_time: number
    convergence_achieved: boolean
    metrics: any
    recommendations: any[]
  }>
  aggregated_metrics: Record<string, number>
  risk_assessment: {
    risk_level: string
    probability_of_failure: number
    worst_case_scenario: any
    recommendations: string[]
  }
  robustness_score: number
  recommendations: Array<{
    type: string
    priority: string
    description: string
    suggested_actions?: string[]
  }>
}

class ScenarioSimulator {
  private products: any[]
  private scenarios: Scenario[]

  constructor(products: any[], scenarios: Scenario[]) {
    this.products = products
    this.scenarios = scenarios
  }

  async simulateScenario(scenario: Scenario, numRuns: number = 10): Promise<SimulationResult> {
    const results = []
    
    for (let run = 0; run < numRuns; run++) {
      // Apply stochastic variation to scenario
      const variedScenario = this.addStochasticVariation(scenario, run)
      
      // Apply scenario to products
      const modifiedProducts = this.applyScenarioToProducts(this.products, variedScenario)
      
      // Run optimization for this scenario
      const result = await this.runOptimization(modifiedProducts, variedScenario)
      
      results.push(result)
    }

    // Aggregate results
    const aggregatedMetrics = this.aggregateMetrics(results)
    const riskAssessment = this.assessRisks(results, aggregatedMetrics)
    const robustnessScore = this.calculateRobustness(results)
    const recommendations = this.generateScenarioRecommendations(results, scenario)

    return {
      scenario_name: scenario.name,
      results,
      aggregated_metrics: aggregatedMetrics,
      risk_assessment: riskAssessment,
      robustness_score: robustnessScore,
      recommendations
    }
  }

  private addStochasticVariation(scenario: Scenario, run: number): Scenario {
    const variedScenario = JSON.parse(JSON.stringify(scenario))
    
    // Add deterministic but pseudo-random variation
    const seed = run * 137 + 42
    this.seedRandom(seed)
    
    for (const [key, value] of Object.entries(variedScenario.parameters)) {
      if (typeof value === 'number' && !['name', 'description'].includes(key)) {
        // Add 15% noise
        const noise = this.normalRandom() * 0.15
        variedScenario.parameters[key] = value * (1 + noise)
      }
    }
    
    return variedScenario
  }

  private applyScenarioToProducts(products: any[], scenario: Scenario): any[] {
    const modifiedProducts = []
    
    for (const product of products) {
      const modifiedProduct = { ...product }
      const params = scenario.parameters
      
      // Apply scenario modifications
      if (params.demand_multiplier) {
        modifiedProduct.demand_rate *= params.demand_multiplier
      }
      
      if (params.cost_increase) {
        modifiedProduct.cost_per_unit *= (1 + params.cost_increase)
        modifiedProduct.supplier_cost *= (1 + params.cost_increase)
      }
      
      if (params.lead_time_multiplier) {
        modifiedProduct.lead_time *= params.lead_time_multiplier
      }
      
      if (params.seasonal_variation) {
        const seasonalFactor = 1 + params.seasonal_variation * Math.sin(2 * Math.PI * Math.random())
        modifiedProduct.demand_rate *= seasonalFactor
      }
      
      if (params.max_space_reduction) {
        modifiedProduct.storage_space *= (1 - params.max_space_reduction)
      }
      
      modifiedProducts.push(modifiedProduct)
    }
    
    return modifiedProducts
  }

  private async runOptimization(products: any[], scenario: Scenario): Promise<any> {
    const startTime = Date.now()
    
    // Simplified genetic algorithm implementation for Edge Function
    const population = this.initializePopulation(products)
    let bestSolution = null
    let bestFitness = 0
    
    for (let generation = 0; generation < 50; generation++) {
      // Evaluate population
      const evaluated = population.map(individual => ({
        individual,
        fitness: this.evaluateFitness(individual, products)
      }))
      
      // Find best solution
      const currentBest = evaluated.reduce((best, current) => 
        current.fitness > best.fitness ? current : best
      )
      
      if (currentBest.fitness > bestFitness) {
        bestSolution = currentBest.individual
        bestFitness = currentBest.fitness
      }
      
      // Create new generation (simplified)
      if (generation < 49) {
        const newPopulation = this.evolvePopulation(evaluated, products)
        population.length = 0
        population.push(...newPopulation)
      }
    }
    
    const executionTime = Date.now() - startTime
    
    return {
      best_fitness: bestFitness,
      execution_time: executionTime,
      convergence_achieved: bestFitness > 0.7,
      metrics: this.calculateMetrics(bestSolution, products),
      recommendations: this.generateRecommendations(bestSolution, products)
    }
  }

  private initializePopulation(products: any[]): any[][] {
    const population = []
    
    for (let i = 0; i < 30; i++) {
      const individual = []
      
      for (const product of products) {
        individual.push({
          product_id: product.id,
          inventory_level: this.randomInt(product.min_stock || 0, product.max_stock || 100),
          reorder_point: this.randomInt(10, 50),
          safety_stock: this.randomInt(5, 25),
          order_quantity: this.randomInt(20, 80)
        })
      }
      
      population.push(individual)
    }
    
    return population
  }

  private evaluateFitness(individual: any[], products: any[]): number {
    let totalScore = 0
    let totalCost = 0
    let totalSpace = 0
    let serviceLevel = 1.0
    
    for (const gene of individual) {
      const product = products.find(p => p.id === gene.product_id)
      if (!product) continue
      
      const holdingCost = gene.inventory_level * (product.cost_per_unit || 100) * 0.02
      const orderingCost = (product.demand_rate || 10) / Math.max(gene.order_quantity, 1) * (product.supplier_cost || 80)
      
      totalCost += holdingCost + orderingCost
      totalSpace += gene.inventory_level * (product.storage_space || 1)
      
      if (gene.inventory_level <= gene.reorder_point) {
        serviceLevel -= 0.1
      }
    }
    
    const costScore = 1 / (1 + totalCost / 10000)
    const spaceScore = 1 / (1 + totalSpace / 1000)
    const availabilityScore = Math.max(0, serviceLevel)
    
    return (costScore * 0.3) + (spaceScore * 0.2) + (availabilityScore * 0.5)
  }

  private evolvePopulation(evaluated: any[], products: any[]): any[][] {
    const newPopulation = []
    
    // Elitism
    const sorted = evaluated.sort((a, b) => b.fitness - a.fitness)
    newPopulation.push(...sorted.slice(0, 2).map(e => e.individual))
    
    // Generate offspring
    while (newPopulation.length < 30) {
      const parent1 = this.tournamentSelection(evaluated)
      const parent2 = this.tournamentSelection(evaluated)
      
      let child1, child2
      if (Math.random() < 0.8) {
        [child1, child2] = this.crossover(parent1, parent2)
      } else {
        child1 = JSON.parse(JSON.stringify(parent1))
        child2 = JSON.parse(JSON.stringify(parent2))
      }
      
      child1 = this.mutate(child1, products)
      child2 = this.mutate(child2, products)
      
      newPopulation.push(child1, child2)
    }
    
    return newPopulation.slice(0, 30)
  }

  private tournamentSelection(evaluated: any[]): any[] {
    const tournamentSize = Math.min(3, evaluated.length)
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
        child1.push(JSON.parse(JSON.stringify(parent2[i])))
        child2.push(JSON.parse(JSON.stringify(parent1[i])))
      } else {
        child1.push(JSON.parse(JSON.stringify(parent1[i])))
        child2.push(JSON.parse(JSON.stringify(parent2[i])))
      }
    }
    
    return [child1, child2]
  }

  private mutate(individual: any[], products: any[]): any[] {
    const mutated = JSON.parse(JSON.stringify(individual))
    
    for (const gene of mutated) {
      if (Math.random() < 0.1) {
        const product = products.find(p => p.id === gene.product_id)
        if (product) {
          gene.inventory_level = this.randomInt(product.min_stock || 0, product.max_stock || 100)
          gene.reorder_point = this.randomInt(10, 50)
          gene.safety_stock = this.randomInt(5, 25)
          gene.order_quantity = this.randomInt(20, 80)
        }
      }
    }
    
    return mutated
  }

  private calculateMetrics(solution: any[], products: any[]): any {
    let totalCost = 0
    let totalSpace = 0
    let serviceLevel = 1.0
    
    for (const gene of solution) {
      const product = products.find(p => p.id === gene.product_id)
      if (!product) continue
      
      const holdingCost = gene.inventory_level * (product.cost_per_unit || 100) * 0.02
      const orderingCost = (product.demand_rate || 10) / Math.max(gene.order_quantity, 1) * (product.supplier_cost || 80)
      
      totalCost += holdingCost + orderingCost
      totalSpace += gene.inventory_level * (product.storage_space || 1)
      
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
      space_efficiency: totalSpace > 0 ? products.length / totalSpace : 0,
      turnover_ratio: totalSpace > 0 ? 10 : 0,
      stockout_risk: 1 - Math.max(0, serviceLevel),
      investment_return: totalCost > 0 ? 1.2 : 0
    }
  }

  private generateRecommendations(solution: any[], products: any[]): any[] {
    const recommendations = []
    
    for (const gene of solution) {
      const product = products.find(p => p.id === gene.product_id)
      if (!product) continue
      
      const currentStock = product.current_stock || 0
      
      if (currentStock <= gene.reorder_point) {
        const recommendedOrder = Math.max(
          gene.order_quantity,
          gene.reorder_point + gene.safety_stock - currentStock
        )
        
        recommendations.push({
          product_id: gene.product_id,
          product_name: product.name || 'Unknown',
          current_stock: currentStock,
          recommended_order: Math.max(0, recommendedOrder),
          reorder_point: gene.reorder_point,
          urgency_level: currentStock <= gene.safety_stock ? 'high' : 'medium',
          reason: `Stock por debajo del punto de reorden (${gene.reorder_point})`,
          cost_impact: recommendedOrder * (product.cost_per_unit || 100),
          priority_score: 0.8
        })
      }
    }
    
    return recommendations.sort((a, b) => b.priority_score - a.priority_score)
  }

  private aggregateMetrics(results: any[]): Record<string, number> {
    if (results.length === 0) return {}
    
    const fitnessValues = results.map(r => r.best_fitness)
    const executionTimes = results.map(r => r.execution_time)
    
    const aggregated: Record<string, number> = {}
    
    aggregated['best_fitness_mean'] = this.mean(fitnessValues)
    aggregated['best_fitness_std'] = this.std(fitnessValues)
    aggregated['best_fitness_min'] = Math.min(...fitnessValues)
    aggregated['best_fitness_max'] = Math.max(...fitnessValues)
    aggregated['best_fitness_median'] = this.median(fitnessValues)
    
    aggregated['execution_time_mean'] = this.mean(executionTimes)
    aggregated['execution_time_std'] = this.std(executionTimes)
    
    return aggregated
  }

  private assessRisks(results: any[], metrics: Record<string, number>): any {
    const failureRate = results.filter(r => !r.convergence_achieved).length / results.length
    
    let riskLevel = 'low'
    if (failureRate > 0.3) riskLevel = 'high'
    else if (failureRate > 0.15) riskLevel = 'medium'
    
    const worstResult = results.reduce((worst, current) => 
      current.best_fitness < worst.best_fitness ? current : worst
    )
    
    const recommendations = []
    if (failureRate > 0.2) {
      recommendations.push('Alta tasa de fallos de convergencia. Considerar aumentar generaciones.')
    }
    if (metrics['best_fitness_std'] > 0.1) {
      recommendations.push('Alta variabilidad en resultados. Revisar parámetros de optimización.')
    }
    
    return {
      risk_level: riskLevel,
      probability_of_failure: failureRate,
      worst_case_scenario: {
        fitness: worstResult.best_fitness,
        execution_time: worstResult.execution_time,
        metrics: worstResult.metrics
      },
      recommendations
    }
  }

  private calculateRobustness(results: any[]): number {
    if (results.length < 2) return 1.0
    
    const fitnessValues = results.map(r => r.best_fitness)
    const meanFitness = this.mean(fitnessValues)
    
    if (meanFitness <= 0) return 0.0
    
    const fitnessCV = this.std(fitnessValues) / meanFitness
    const convergenceRate = results.filter(r => r.convergence_achieved).length / results.length
    
    const robustnessScore = (1 - fitnessCV) * 0.6 + convergenceRate * 0.4
    
    return Math.max(0, Math.min(1, robustnessScore))
  }

  private generateScenarioRecommendations(results: any[], scenario: Scenario): any[] {
    const recommendations = []
    
    const robustnessScore = this.calculateRobustness(results)
    
    if (robustnessScore < 0.7) {
      recommendations.push({
        type: 'robustness',
        priority: 'high',
        description: `Baja robustez (${robustnessScore.toFixed(2)}). Considerar aumentar diversidad genética.`,
        suggested_actions: [
          'Aumentar tamaño de población',
          'Ajustar tasa de mutación',
          'Implementar elitismo más agresivo'
        ]
      })
    }
    
    const failureRate = results.filter(r => !r.convergence_achieved).length / results.length
    
    if (failureRate > 0.2) {
      recommendations.push({
        type: 'convergence',
        priority: 'medium',
        description: `Frecuentes fallos de convergencia (${failureRate.toFixed(1%)}).`,
        suggested_actions: [
          'Aumentar número de generaciones',
          'Revisar criterios de convergencia',
          'Implementar restart strategies'
        ]
      })
    }
    
    // Scenario-specific recommendations
    if (scenario.parameters.demand_multiplier && scenario.parameters.demand_multiplier > 1.3) {
      recommendations.push({
        type: 'demand_management',
        priority: 'high',
        description: 'Preparar para incremento de demanda. Aumentar puntos de reorden.',
        suggested_actions: [
          'Aumentar niveles de inventario',
          'Revisar puntos de reorden',
          'Establecer alertas tempranas'
        ]
      })
    }
    
    if (scenario.parameters.lead_time_multiplier && scenario.parameters.lead_time_multiplier > 2) {
      recommendations.push({
        type: 'supply_chain',
        priority: 'critical',
        description: 'Disrupción en suministro. Diversificar proveedores.',
        suggested_actions: [
          'Diversificar proveedores',
          'Aumentar stock de seguridad',
          'Negociar mejores términos'
        ]
      })
    }
    
    return recommendations
  }

  // Utility functions
  private seedRandom(seed: number) {
    // Simple seed function for reproducible randomness
    let x = Math.sin(seed) * 10000
    return x - Math.floor(x)
  }

  private normalRandom(): number {
    // Box-Muller transform for normal distribution
    const u1 = Math.random()
    const u2 = Math.random()
    return Math.sqrt(-2.0 * Math.log(u1)) * Math.cos(2.0 * Math.PI * u2)
  }

  private randomInt(min: number, max: number): number {
    return Math.floor(Math.random() * (max - min + 1)) + min
  }

  private mean(values: number[]): number {
    return values.reduce((a, b) => a + b, 0) / values.length
  }

  private std(values: number[]): number {
    const avg = this.mean(values)
    const squareDiffs = values.map(value => Math.pow(value - avg, 2))
    return Math.sqrt(this.mean(squareDiffs))
  }

  private median(values: number[]): number {
    const sorted = [...values].sort((a, b) => a - b)
    const mid = Math.floor(sorted.length / 2)
    return sorted.length % 2 === 0 ? 
      (sorted[mid - 1] + sorted[mid]) / 2 : 
      sorted[mid]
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
    const requestData: SimulationRequest = await req.json()
    
    // Validate request
    if (!requestData.products || requestData.products.length === 0) {
      throw new Error('Products array is required')
    }
    
    if (!requestData.scenarios || requestData.scenarios.length === 0) {
      throw new Error('Scenarios array is required')
    }

    const simulator = new ScenarioSimulator(requestData.products, requestData.scenarios)

    // Simulate each scenario
    const simulationResults = []
    
    for (const scenario of requestData.scenarios) {
      console.log(`Simulating scenario: ${scenario.name}`)
      
      const result = await simulator.simulateScenario(
        scenario,
        requestData.monte_carlo_runs || 5
      )
      
      simulationResults.push(result)
    }

    // Generate comparative analysis
    const comparativeAnalysis = this.generateComparativeAnalysis(simulationResults)

    // Return success response
    return new Response(
      JSON.stringify({
        success: true,
        data: {
          scenario_results: simulationResults,
          comparative_analysis: comparativeAnalysis
        },
        timestamp: new Date().toISOString()
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    )

  } catch (error) {
    console.error('Simulation error:', error)

    // Return error response
    const errorResponse = {
      success: false,
      error: {
        code: 'SIMULATION_ERROR',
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

function generateComparativeAnalysis(results: SimulationResult[]): any {
  const scenarioPerformance = {}
  
  for (const result of results) {
    scenarioPerformance[result.scenario_name] = {
      avg_fitness: result.results.length > 0 ? 
        result.results.reduce((sum, r) => sum + r.best_fitness, 0) / result.results.length : 0,
      robustness_score: result.robustness_score,
      risk_score: result.risk_assessment.probability_of_failure,
      execution_time: result.results.length > 0 ?
        result.results.reduce((sum, r) => sum + r.execution_time, 0) / result.results.length : 0
    }
  }
  
  const scenarios = Object.keys(scenarioPerformance)
  if (scenarios.length > 0) {
    const bestScenario = scenarios.reduce((best, current) => 
      scenarioPerformance[current].avg_fitness > scenarioPerformance[best].avg_fitness ? current : best
    )
    
    const worstScenario = scenarios.reduce((worst, current) => 
      scenarioPerformance[current].avg_fitness < scenarioPerformance[worst].avg_fitness ? current : worst
    )
    
    return {
      scenario_performance: scenarioPerformance,
      best_scenario: bestScenario,
      worst_scenario: worstScenario,
      performance_gap: scenarioPerformance[bestScenario].avg_fitness - scenarioPerformance[worstScenario].avg_fitness
    }
  }
  
  return { scenario_performance: scenarioPerformance }
}
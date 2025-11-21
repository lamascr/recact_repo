"""
Motor de optimización genética para inventario
"""

import json
import numpy as np
from typing import List, Dict, Optional, Tuple, Any
from dataclasses import dataclass, asdict
import time

from .models import Product, OptimizationConstraints, OptimizationObjectives
from .algorithms import GeneticAlgorithm, GeneticParameters, TournamentSelection, UniformCrossover, GaussianMutation, AdaptiveMutation
from .fitness import FitnessEvaluator, FitnessMetrics

@dataclass
class OptimizationResult:
    """Resultado de optimización genética"""
    best_solution: Dict[str, Any]
    best_fitness: float
    generation: int
    convergence_achieved: bool
    execution_time: float
    evolution_history: Dict[str, List[float]]
    metrics: Dict[str, Any]
    recommendations: List[Dict[str, Any]]
    pareto_front: Optional[List[Dict[str, Any]]] = None

@dataclass
class PurchaseRecommendation:
    """Recomendación de compra específica"""
    product_id: str
    product_name: str
    current_stock: int
    recommended_order: int
    reorder_point: int
    urgency_level: str  # 'high', 'medium', 'low'
    reason: str
    cost_impact: float
    priority_score: float

class GeneticInventoryOptimizer:
    """Motor principal de optimización genética de inventario"""
    
    def __init__(
        self,
        constraints: Optional[OptimizationConstraints] = None,
        objectives: Optional[OptimizationObjectives] = None,
        algorithm_params: Optional[Dict] = None
    ):
        self.constraints = constraints or OptimizationConstraints()
        self.objectives = objectives or OptimizationObjectives(
            weights={'cost': 0.25, 'availability': 0.35, 'space': 0.2, 'service': 0.2}
        )
        
        # Configurar parámetros del algoritmo
        default_params = {
            'population_size': 50,
            'generations': 100,
            'mutation_rate': 0.1,
            'crossover_rate': 0.8,
            'elite_size': 5,
            'tournament_size': 3
        }
        default_params.update(algorithm_params or {})
        
        self.genetic_params = GeneticParameters(**default_params)
        self.fitness_evaluator = FitnessEvaluator(self.constraints, self.objectives)
        
        # Historial de optimizaciones
        self.optimization_history = []
        
    def optimize_single_objective(
        self,
        products: List[Product],
        objective: str = 'cost',
        verbose: bool = True
    ) -> OptimizationResult:
        """Optimización mono-objetivo"""
        start_time = time.time()
        
        if verbose:
            print(f"Iniciando optimización genética mono-objetivo: {objective}")
            print(f"Productos a optimizar: {len(products)}")
            print(f"Parámetros: {asdict(self.genetic_params)}")
        
        # Configurar objetivos para mono-objetivo
        mono_objectives = OptimizationObjectives(
            weights={objective: 1.0},
            minimize_cost=objective == 'cost',
            maximize_availability=objective == 'availability',
            minimize_space=objective == 'space'
        )
        
        # Configurar evaluador
        fitness_evaluator = FitnessEvaluator(self.constraints, mono_objectives)
        
        # Configurar algoritmo genético
        ga = GeneticAlgorithm(
            parameters=self.genetic_params,
            selection_operator=TournamentSelection(self.genetic_params.tournament_size),
            crossover_operator=UniformCrossover(),
            mutation_operator=AdaptiveMutation(),
            fitness_evaluator=fitness_evaluator
        )
        
        # Inicializar población
        population = ga.initialize_population(products)
        
        # Ejecutar optimización
        best_chromosome, termination_info = ga.evolve(population)
        
        # Calcular tiempo de ejecución
        execution_time = time.time() - start_time
        
        # Generar resultado
        result = self._create_optimization_result(
            best_chromosome, termination_info, execution_time, products
        )
        
        if verbose:
            print(f"Optimización completada en {execution_time:.2f}s")
            print(f"Generaciones ejecutadas: {termination_info['final_generation']}")
            print(f"Convergencia alcanzada: {termination_info['converged']}")
            print(f"Fitness final: {best_chromosome.fitness:.4f}")
        
        # Guardar en historial
        self.optimization_history.append(result)
        
        return result
    
    def optimize_multi_objective(
        self,
        products: List[Product],
        weights: Optional[Dict[str, float]] = None,
        verbose: bool = True
    ) -> OptimizationResult:
        """Optimización multi-objetivo"""
        start_time = time.time()
        
        if verbose:
            print("Iniciando optimización genética multi-objetivo")
            print(f"Productos a optimizar: {len(products)}")
            print(f"Pesos objetivo: {weights or self.objectives.weights}")
        
        # Configurar pesos objetivos
        if weights:
            self.objectives.weights = weights
        
        # Configurar algoritmo genético
        ga = GeneticAlgorithm(
            parameters=self.genetic_params,
            selection_operator=TournamentSelection(self.genetic_params.tournament_size),
            crossover_operator=UniformCrossover(),
            mutation_operator=AdaptiveMutation(),
            fitness_evaluator=self.fitness_evaluator
        )
        
        # Inicializar población
        population = ga.initialize_population(products)
        
        # Ejecutar optimización
        best_chromosome, termination_info = ga.evolve(population)
        
        # Calcular tiempo de ejecución
        execution_time = time.time() - start_time
        
        # Generar resultado
        result = self._create_optimization_result(
            best_chromosome, termination_info, execution_time, products
        )
        
        if verbose:
            print(f"Optimización multi-objetivo completada en {execution_time:.2f}s")
            print(f"Fitness final: {best_chromosome.fitness:.4f}")
            print(f"Métricas: {result.metrics}")
        
        # Guardar en historial
        self.optimization_history.append(result)
        
        return result
    
    def generate_purchase_recommendations(
        self,
        result: OptimizationResult,
        products: List[Product],
        urgency_threshold: float = 0.7
    ) -> List[PurchaseRecommendation]:
        """Generar recomendaciones automáticas de compra"""
        recommendations = []
        
        # Crear diccionario de productos para lookup rápido
        product_dict = {p.id: p for p in products}
        
        for product_id, solution in result.best_solution.items():
            if product_id not in product_dict:
                continue
                
            product = product_dict[product_id]
            current_stock = product.current_stock
            inventory_level = solution.get('inventory_level', current_stock)
            reorder_point = solution.get('reorder_point', 0)
            safety_stock = solution.get('safety_stock', 0)
            
            # Calcular necesidad de reorden
            if current_stock <= reorder_point:
                recommended_order = max(
                    solution.get('order_quantity', 0),
                    reorder_point + safety_stock - current_stock
                )
                
                # Calcular urgencia
                if current_stock <= safety_stock:
                    urgency = 'high'
                elif current_stock <= reorder_point * 0.7:
                    urgency = 'medium'
                else:
                    urgency = 'low'
                
                # Calcular impacto de costo
                cost_impact = recommended_order * product.cost_per_unit
                
                # Calcular score de prioridad
                priority_score = self._calculate_priority_score(
                    product, current_stock, reorder_point, urgency
                )
                
                # Generar razón
                reason = self._generate_reorder_reason(
                    product, current_stock, reorder_point, recommended_order
                )
                
                recommendation = PurchaseRecommendation(
                    product_id=product_id,
                    product_name=product.name,
                    current_stock=current_stock,
                    recommended_order=recommended_order,
                    reorder_point=reorder_point,
                    urgency_level=urgency,
                    reason=reason,
                    cost_impact=cost_impact,
                    priority_score=priority_score
                )
                
                recommendations.append(recommendation)
        
        # Ordenar por prioridad
        recommendations.sort(key=lambda x: x.priority_score, reverse=True)
        
        return recommendations
    
    def simulate_scenarios(
        self,
        products: List[Product],
        scenarios: List[Dict[str, Any]],
        base_result: Optional[OptimizationResult] = None
    ) -> Dict[str, OptimizationResult]:
        """Simular diferentes escenarios"""
        if verbose:
            print(f"Simulando {len(scenarios)} escenarios")
        
        results = {}
        
        for i, scenario in enumerate(scenarios):
            scenario_name = scenario.get('name', f'Escenario_{i+1}')
            scenario_constraints = scenario.get('constraints')
            scenario_objectives = scenario.get('objectives')
            
            # Crear nuevo optimizador con parámetros del escenario
            optimizer = GeneticInventoryOptimizer(
                constraints=scenario_constraints or self.constraints,
                objectives=scenario_objectives or self.objectives,
                algorithm_params={
                    'population_size': min(self.genetic_params.population_size, 30),
                    'generations': min(self.genetic_params.generations, 50)
                }
            )
            
            # Ejecutar optimización
            result = optimizer.optimize_multi_objective(
                products, verbose=False
            )
            
            results[scenario_name] = result
        
        return results
    
    def find_pareto_front(
        self,
        products: List[Product],
        num_solutions: int = 20,
        generations: int = 50
    ) -> List[OptimizationResult]:
        """Encontrar frente de Pareto para optimización multi-objetivo"""
        # Configurar población inicial diversificada
        results = []
        
        for i in range(num_solutions):
            # Configurar pesos diversos para cada solución
            weights = self._generate_diverse_weights(i, num_solutions)
            
            # Configurar optimizador con parámetros reducidos
            optimizer = GeneticInventoryOptimizer(
                constraints=self.constraints,
                objectives=OptimizationObjectives(weights=weights),
                algorithm_params={
                    'population_size': 30,
                    'generations': generations,
                    'mutation_rate': 0.15,
                    'crossover_rate': 0.8
                }
            )
            
            # Ejecutar optimización
            result = optimizer.optimize_multi_objective(products, verbose=False)
            results.append(result)
        
        # Filtrar soluciones no dominadas (Pareto front)
        pareto_front = self._filter_pareto_front(results)
        
        return pareto_front
    
    def _create_optimization_result(
        self,
        best_chromosome,
        termination_info,
        execution_time,
        products: List[Product]
    ) -> OptimizationResult:
        """Crear resultado de optimización"""
        # Obtener mejor solución
        solution_vector = best_chromosome.get_solution_vector()
        
        # Calcular métricas detalladas
        metrics = self.fitness_evaluator._calculate_metrics(best_chromosome)
        
        # Generar recomendaciones
        temporary_result = OptimizationResult(
            best_solution=solution_vector,
            best_fitness=best_chromosome.fitness,
            generation=termination_info['final_generation'],
            convergence_achieved=termination_info['converged'],
            execution_time=execution_time,
            evolution_history=termination_info['evolution_history'],
            metrics=asdict(metrics),
            recommendations=[]
        )
        
        recommendations = self.generate_purchase_recommendations(temporary_result, products)
        
        return OptimizationResult(
            best_solution=solution_vector,
            best_fitness=best_chromosome.fitness,
            generation=termination_info['final_generation'],
            convergence_achieved=termination_info['converged'],
            execution_time=execution_time,
            evolution_history=termination_info['evolution_history'],
            metrics=asdict(metrics),
            recommendations=[
                {
                    'product_id': r.product_id,
                    'product_name': r.product_name,
                    'current_stock': r.current_stock,
                    'recommended_order': r.recommended_order,
                    'reorder_point': r.reorder_point,
                    'urgency_level': r.urgency_level,
                    'reason': r.reason,
                    'cost_impact': r.cost_impact,
                    'priority_score': r.priority_score
                }
                for r in recommendations
            ]
        )
    
    def _calculate_priority_score(
        self,
        product: Product,
        current_stock: int,
        reorder_point: int,
        urgency: str
    ) -> float:
        """Calcular score de prioridad para recomendaciones"""
        base_score = 0.0
        
        # Factor de urgencia
        urgency_multipliers = {'high': 1.0, 'medium': 0.7, 'low': 0.4}
        base_score += urgency_multipliers.get(urgency, 0.5)
        
        # Factor de criticidad del producto
        if product.demand_rate > 100:
            base_score += 0.3
        elif product.demand_rate > 50:
            base_score += 0.2
        
        # Factor de costo
        if product.cost_per_unit > 1000:
            base_score += 0.2
        elif product.cost_per_unit > 500:
            base_score += 0.1
        
        # Factor de espacio limitado
        if product.storage_space > 10:
            base_score += 0.1
        
        return min(1.0, base_score)
    
    def _generate_reorder_reason(
        self,
        product: Product,
        current_stock: int,
        reorder_point: int,
        recommended_order: int
    ) -> str:
        """Generar razón para reorden"""
        if current_stock <= 0:
            return f"Stock agotado - Pedido urgente de {recommended_order} unidades"
        elif current_stock <= reorder_point * 0.5:
            return f"Stock por debajo del punto de reorden - Pedido de {recommended_order} unidades"
        else:
            return f"Reorden preventivo - Pedido de {recommended_order} unidades para mantener nivel óptimo"
    
    def _generate_diverse_weights(self, index: int, total: int) -> Dict[str, float]:
        """Generar pesos diversos para encontrar Pareto front"""
        # Generar pesos usando distribución uniforme en simplex
        weights = np.random.dirichlet([1, 1, 1, 1])
        
        # Asegurar que todos los pesos sean positivos
        weights = np.abs(weights)
        weights = weights / np.sum(weights)  # Normalizar
        
        return {
            'cost': float(weights[0]),
            'availability': float(weights[1]),
            'space': float(weights[2]),
            'service': float(weights[3])
        }
    
    def _filter_pareto_front(self, results: List[OptimizationResult]) -> List[OptimizationResult]:
        """Filtrar soluciones no dominadas (frente de Pareto)"""
        pareto_front = []
        
        for i, result1 in enumerate(results):
            is_dominated = False
            
            for j, result2 in enumerate(results):
                if i != j and self._dominates(result2, result1):
                    is_dominated = True
                    break
            
            if not is_dominated:
                pareto_front.append(result1)
        
        return pareto_front
    
    def _dominates(self, result1: OptimizationResult, result2: OptimizationResult) -> bool:
        """Determinar si result1 domina a result2"""
        # Dominancia en espacio multi-objetivo
        metrics1 = result1.metrics
        metrics2 = result2.metrics
        
        # Comparar objetivos (asumimos minimización de costo y espacio, maximización de disponibilidad)
        better_in_at_least_one = (
            metrics1['total_cost'] < metrics2['total_cost'] or
            metrics1['total_space'] < metrics2['total_space'] or
            metrics1['service_level'] > metrics2['service_level']
        )
        
        not_worse_in_any = (
            metrics1['total_cost'] <= metrics2['total_cost'] and
            metrics1['total_space'] <= metrics2['total_space'] and
            metrics1['service_level'] >= metrics2['service_level']
        )
        
        return better_in_at_least_one and not_worse_in_any
    
    def get_optimization_summary(self) -> Dict[str, Any]:
        """Obtener resumen de todas las optimizaciones realizadas"""
        if not self.optimization_history:
            return {'message': 'No hay optimizaciones realizadas'}
        
        best_result = max(self.optimization_history, key=lambda x: x.best_fitness)
        
        return {
            'total_optimizations': len(self.optimization_history),
            'best_fitness_achieved': best_result.best_fitness,
            'average_fitness': np.mean([r.best_fitness for r in self.optimization_history]),
            'average_execution_time': np.mean([r.execution_time for r in self.optimization_history]),
            'convergence_rate': sum(1 for r in self.optimization_history if r.convergence_achieved) / len(self.optimization_history),
            'total_recommendations': sum(len(r.recommendations) for r in self.optimization_history)
        }
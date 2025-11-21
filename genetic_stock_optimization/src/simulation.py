"""
Simulador de escenarios para análisis de robustez genética
"""

import numpy as np
import json
import random
from typing import List, Dict, Optional, Tuple, Any
from dataclasses import dataclass, asdict
import itertools
from concurrent.futures import ThreadPoolExecutor, as_completed

from .models import Product, OptimizationConstraints, OptimizationObjectives
from .optimization import GeneticInventoryOptimizer, OptimizationResult
from .simulation_utils import ScenarioGenerator, MonteCarloSimulation

@dataclass
class ScenarioDefinition:
    """Definición de escenario de simulación"""
    name: str
    description: str
    parameters: Dict[str, Any]
    probability: float = 1.0
    duration_days: int = 30
    
    def __post_init__(self):
        if not self.name:
            raise ValueError("El nombre del escenario es obligatorio")
        
        if self.probability < 0 or self.probability > 1:
            raise ValueError("La probabilidad debe estar entre 0 y 1")

@dataclass
class SimulationResults:
    """Resultados de simulación de escenarios"""
    scenario_name: str
    results: List[OptimizationResult]
    aggregated_metrics: Dict[str, float]
    risk_assessment: Dict[str, Any]
    robustness_score: float
    recommendations: List[Dict[str, Any]]

class GeneticScenarioSimulator:
    """Simulador de escenarios con poblaciones genéticas"""
    
    def __init__(
        self,
        base_optimizer: Optional[GeneticInventoryOptimizer] = None,
        scenario_generator: Optional[ScenarioGenerator] = None
    ):
        self.base_optimizer = base_optimizer or GeneticInventoryOptimizer()
        self.scenario_generator = scenario_generator or ScenarioGenerator()
        self.monte_carlo = MonteCarloSimulation()
        
        # Configuración por defecto
        self.default_scenarios = self._create_default_scenarios()
        
        # Historial de simulaciones
        self.simulation_history = []
    
    def _create_default_scenarios(self) -> List[ScenarioDefinition]:
        """Crear escenarios de simulación por defecto"""
        return [
            ScenarioDefinition(
                name="demand_surge",
                description="Incremento repentino de la demanda (+50%)",
                parameters={
                    "demand_multiplier": 1.5,
                    "duration": 30,
                    "affects": "all_products"
                }
            ),
            ScenarioDefinition(
                name="supply_disruption",
                description="Disrupción en la cadena de suministro (doble tiempo de entrega)",
                parameters={
                    "lead_time_multiplier": 2.0,
                    "supplier_reliability": 0.7,
                    "duration": 45
                }
            ),
            ScenarioDefinition(
                name="cost_inflation",
                description="Inflación de costos (+25%)",
                parameters={
                    "cost_increase": 0.25,
                    "affects": "all_products"
                }
            ),
            ScenarioDefinition(
                name="space_constraint",
                description="Restricción de espacio (-30%)",
                parameters={
                    "max_space_reduction": 0.3,
                    "affects": "warehouse_capacity"
                }
            ),
            ScenarioDefinition(
                name="seasonal_demand",
                description="Demanda estacional variable",
                parameters={
                    "seasonal_variation": 0.4,
                    "pattern": "sinusoidal",
                    "period": 90
                }
            ),
            ScenarioDefinition(
                name="supplier_concentration",
                description="Dependencia de pocos proveedores",
                parameters={
                    "supplier_diversification": 0.5,
                    "risk_factor": 0.8
                }
            ),
            ScenarioDefinition(
                name="economic_downturn",
                description="Crisis económica general",
                parameters={
                    "demand_reduction": 0.3,
                    "cost_increase": 0.15,
                    "budget_constraint": 0.7
                }
            ),
            ScenarioDefinition(
                name="technology_disruption",
                description="Disrupción tecnológica",
                parameters={
                    "obsolescence_rate": 0.2,
                    "innovation_factor": 1.3
                }
            )
        ]
    
    def simulate_single_scenario(
        self,
        products: List[Product],
        scenario: ScenarioDefinition,
        num_runs: int = 10,
        parallel_execution: bool = True
    ) -> SimulationResults:
        """Simular un escenario específico"""
        
        results = []
        metrics_collection = []
        
        if parallel_execution and num_runs > 1:
            # Ejecutar en paralelo
            results = self._simulate_parallel(products, scenario, num_runs)
        else:
            # Ejecutar secuencialmente
            for run in range(num_runs):
                # Aplicar variación al escenario
                varied_scenario = self._add_noise_to_scenario(scenario, run)
                
                # Crear productos modificados para el escenario
                modified_products = self._apply_scenario_to_products(products, varied_scenario)
                
                # Ejecutar optimización
                optimizer = self._create_scenario_optimizer(scenario)
                result = optimizer.optimize_multi_objective(
                    modified_products, verbose=False
                )
                
                results.append(result)
                metrics_collection.append(result.metrics)
        
        # Agregar resultados
        aggregated_metrics = self._aggregate_metrics(metrics_collection)
        
        # Evaluar robustez
        robustness_score = self._calculate_robustness_score(results)
        
        # Evaluación de riesgo
        risk_assessment = self._assess_risks(results, scenario)
        
        # Generar recomendaciones
        recommendations = self._generate_scenario_recommendations(results, scenario)
        
        return SimulationResults(
            scenario_name=scenario.name,
            results=results,
            aggregated_metrics=aggregated_metrics,
            risk_assessment=risk_assessment,
            robustness_score=robustness_score,
            recommendations=recommendations
        )
    
    def simulate_multiple_scenarios(
        self,
        products: List[Product],
        scenarios: Optional[List[ScenarioDefinition]] = None,
        monte_carlo_runs: int = 100,
        risk_tolerance: float = 0.1
    ) -> Dict[str, SimulationResults]:
        """Simular múltiples escenarios con análisis de Monte Carlo"""
        
        scenarios = scenarios or self.default_scenarios
        simulation_results = {}
        
        print(f"Iniciando simulación de {len(scenarios)} escenarios con {monte_carlo_runs} iteraciones cada uno")
        
        for scenario in scenarios:
            print(f"Simulando escenario: {scenario.name}")
            
            # Ejecutar simulación Monte Carlo
            mc_results = self.monte_carlo.run_monte_carlo_simulation(
                products=products,
                scenario=scenario,
                num_runs=monte_carlo_runs,
                optimizer_factory=self._create_scenario_optimizer
            )
            
            simulation_results[scenario.name] = mc_results
        
        # Análisis comparativo
        comparative_analysis = self._comparative_analysis(simulation_results)
        
        # Recomendaciones de estrategia
        strategy_recommendations = self._generate_strategy_recommendations(
            simulation_results, risk_tolerance
        )
        
        return {
            'scenario_results': simulation_results,
            'comparative_analysis': comparative_analysis,
            'strategy_recommendations': strategy_recommendations
        }
    
    def simulate_genetic_diversity_scenarios(
        self,
        products: List[Product],
        diversity_levels: List[float],
        scenario: ScenarioDefinition
    ) -> Dict[str, List[OptimizationResult]]:
        """Simular escenarios con diferentes niveles de diversidad genética"""
        
        diversity_results = {}
        
        for diversity_level in diversity_levels:
            # Configurar algoritmo con diversidad específica
            optimizer = self._create_diversity_optimized_optimizer(diversity_level)
            
            # Ejecutar optimización múltiples veces
            results = []
            for run in range(10):
                result = optimizer.optimize_multi_objective(
                    self._apply_scenario_to_products(products, scenario),
                    verbose=False
                )
                results.append(result)
            
            diversity_results[f"diversity_{diversity_level}"] = results
        
        return diversity_results
    
    def stress_test_optimization(
        self,
        products: List[Product],
        stress_scenarios: Optional[List[Dict[str, Any]]] = None
    ) -> Dict[str, Any]:
        """Ejecutar pruebas de estrés del algoritmo genético"""
        
        if stress_scenarios is None:
            stress_scenarios = [
                {"population_size": [10, 20, 50, 100], "generations": [20, 50, 100]},
                {"mutation_rate": [0.01, 0.05, 0.1, 0.2, 0.3]},
                {"crossover_rate": [0.5, 0.7, 0.8, 0.9, 1.0]},
                {"tournament_size": [2, 3, 5, 10]}
            ]
        
        stress_results = {}
        
        for scenario in stress_scenarios:
            scenario_name = list(scenario.keys())[0]
            param_values = scenario[scenario_name]
            param_results = []
            
            for value in param_values:
                # Crear optimizer con parámetro específico
                params = {scenario_name: value}
                optimizer = GeneticInventoryOptimizer(
                    algorithm_params=params
                )
                
                # Ejecutar optimización
                result = optimizer.optimize_multi_objective(
                    products, verbose=False
                )
                
                param_results.append({
                    'parameter_value': value,
                    'fitness': result.best_fitness,
                    'execution_time': result.execution_time,
                    'convergence': result.convergence_achieved
                })
            
            stress_results[scenario_name] = param_results
        
        # Análisis de sensibilidad
        sensitivity_analysis = self._analyze_parameter_sensitivity(stress_results)
        
        return {
            'stress_test_results': stress_results,
            'sensitivity_analysis': sensitivity_analysis,
            'optimal_parameters': self._find_optimal_parameters(stress_results)
        }
    
    def _simulate_parallel(
        self,
        products: List[Product],
        scenario: ScenarioDefinition,
        num_runs: int
    ) -> List[OptimizationResult]:
        """Ejecutar simulación en paralelo"""
        results = []
        
        with ThreadPoolExecutor(max_workers=min(num_runs, 8)) as executor:
            futures = []
            
            for run in range(num_runs):
                future = executor.submit(
                    self._run_single_optimization,
                    products, scenario, run
                )
                futures.append(future)
            
            # Recopilar resultados
            for future in as_completed(futures):
                try:
                    result = future.result()
                    results.append(result)
                except Exception as e:
                    print(f"Error en optimización: {e}")
        
        return results
    
    def _run_single_optimization(
        self,
        products: List[Product],
        scenario: ScenarioDefinition,
        run: int
    ) -> OptimizationResult:
        """Ejecutar una sola optimización con variación aleatoria"""
        
        # Aplicar variación aleatoria al escenario
        varied_scenario = self._add_noise_to_scenario(scenario, run)
        
        # Crear productos modificados
        modified_products = self._apply_scenario_to_products(products, varied_scenario)
        
        # Crear optimizer específico para el escenario
        optimizer = self._create_scenario_optimizer(varied_scenario)
        
        # Ejecutar optimización
        return optimizer.optimize_multi_objective(modified_products, verbose=False)
    
    def _add_noise_to_scenario(self, scenario: ScenarioDefinition, run: int) -> ScenarioDefinition:
        """Añadir ruido aleatorio al escenario para Monte Carlo"""
        
        varied_params = scenario.parameters.copy()
        
        # Añadir variación basada en run (determinística pero pseudoaleatoria)
        np.random.seed(run * 42)  # Seed basado en run
        
        for param, value in varied_params.items():
            if isinstance(value, (int, float)):
                # Añadir ruido del 10%
                noise = np.random.normal(0, 0.1)
                varied_params[param] = value * (1 + noise)
            elif isinstance(value, str) and value in ["sinusoidal", "random", "step"]:
                # Cambiar patrón ocasionalmente
                if np.random.random() < 0.3:
                    patterns = ["sinusoidal", "random", "step"]
                    varied_params[param] = np.random.choice(patterns)
        
        return ScenarioDefinition(
            name=f"{scenario.name}_run_{run}",
            description=scenario.description,
            parameters=varied_params,
            probability=scenario.probability,
            duration_days=scenario.duration_days
        )
    
    def _apply_scenario_to_products(self, products: List[Product], scenario: ScenarioDefinition) -> List[Product]:
        """Aplicar escenario a lista de productos"""
        
        modified_products = []
        params = scenario.parameters
        
        for product in products:
            modified_product = Product(
                id=product.id,
                name=product.name,
                category=product.category,
                cost_per_unit=product.cost_per_unit,
                holding_cost_rate=product.holding_cost_rate,
                demand_rate=product.demand_rate,
                lead_time=product.lead_time,
                supplier_cost=product.supplier_cost,
                storage_space=product.storage_space,
                current_stock=product.current_stock,
                min_stock=product.min_stock,
                max_stock=product.max_stock
            )
            
            # Aplicar modificaciones del escenario
            if "demand_multiplier" in params:
                modified_product.demand_rate *= params["demand_multiplier"]
            
            if "cost_increase" in params:
                modified_product.cost_per_unit *= (1 + params["cost_increase"])
                modified_product.supplier_cost *= (1 + params["cost_increase"])
            
            if "lead_time_multiplier" in params:
                modified_product.lead_time *= params["lead_time_multiplier"]
            
            if "max_space_reduction" in params:
                modified_product.storage_space *= (1 - params["max_space_reduction"])
            
            if "seasonal_variation" in params:
                # Aplicar variación estacional
                seasonal_factor = 1 + params["seasonal_variation"] * np.sin(
                    2 * np.pi * run / params.get("period", 90)
                )
                modified_product.demand_rate *= seasonal_factor
            
            modified_products.append(modified_product)
        
        return modified_products
    
    def _create_scenario_optimizer(self, scenario: ScenarioDefinition) -> GeneticInventoryOptimizer:
        """Crear optimizer específico para escenario"""
        
        constraints = self.base_optimizer.constraints
        objectives = self.base_optimizer.objectives
        
        # Modificar restricciones según el escenario
        if "budget_constraint" in scenario.parameters:
            budget_factor = scenario.parameters["budget_constraint"]
            # Ajustar presupuesto si existe
            if hasattr(constraints, 'max_budget') and constraints.max_budget:
                constraints.max_budget *= budget_factor
        
        return GeneticInventoryOptimizer(
            constraints=constraints,
            objectives=objectives,
            algorithm_params={
                'population_size': min(self.base_optimizer.genetic_params.population_size, 30),
                'generations': min(self.base_optimizer.genetic_params.generations, 50)
            }
        )
    
    def _create_diversity_optimized_optimizer(self, diversity_level: float) -> GeneticInventoryOptimizer:
        """Crear optimizer optimizado para diversidad específica"""
        
        # Configurar parámetros basados en nivel de diversidad
        base_params = {
            'population_size': int(20 + diversity_level * 30),  # 20-50
            'mutation_rate': 0.1 + diversity_level * 0.2,       # 0.1-0.3
            'crossover_rate': 0.8,
            'elite_size': max(2, int(diversity_level * 10))     # 2-10
        }
        
        return GeneticInventoryOptimizer(
            constraints=self.base_optimizer.constraints,
            objectives=self.base_optimizer.objectives,
            algorithm_params=base_params
        )
    
    def _aggregate_metrics(self, metrics_list: List[Dict[str, Any]]) -> Dict[str, float]:
        """Agregar métricas de múltiples ejecuciones"""
        
        if not metrics_list:
            return {}
        
        # Calcular estadísticas agregadas
        aggregated = {}
        
        for metric_name in metrics_list[0].keys():
            values = [metrics[metric_name] for metrics in metrics_list if metric_name in metrics]
            
            aggregated[f"{metric_name}_mean"] = np.mean(values)
            aggregated[f"{metric_name}_std"] = np.std(values)
            aggregated[f"{metric_name}_min"] = np.min(values)
            aggregated[f"{metric_name}_max"] = np.max(values)
            aggregated[f"{metric_name}_median"] = np.median(values)
        
        return aggregated
    
    def _calculate_robustness_score(self, results: List[OptimizationResult]) -> float:
        """Calcular score de robustez de la solución"""
        
        if len(results) < 2:
            return 1.0
        
        # Calcular variabilidad del fitness
        fitness_values = [result.best_fitness for result in results]
        fitness_variance = np.var(fitness_values)
        fitness_cv = np.sqrt(fitness_variance) / max(np.mean(fitness_values), 1e-10)
        
        # Calcular estabilidad de métricas clave
        metrics_stability = self._calculate_metrics_stability(results)
        
        # Robustez = 1 - variabilidad normalizada
        robustness_score = max(0, 1 - (fitness_cv + (1 - metrics_stability)) / 2)
        
        return robustness_score
    
    def _calculate_metrics_stability(self, results: List[OptimizationResult]) -> float:
        """Calcular estabilidad de métricas clave"""
        
        key_metrics = ['total_cost', 'service_level', 'total_space']
        stability_scores = []
        
        for metric in key_metrics:
            values = [result.metrics.get(metric, 0) for result in results]
            if len(values) > 1:
                cv = np.std(values) / max(np.mean(values), 1e-10)
                stability_score = max(0, 1 - cv)
                stability_scores.append(stability_score)
        
        return np.mean(stability_scores) if stability_scores else 1.0
    
    def _assess_risks(self, results: List[OptimizationResult], scenario: ScenarioDefinition) -> Dict[str, Any]:
        """Evaluar riesgos del escenario"""
        
        risk_factors = {
            'high_cost_variance': False,
            'low_service_stability': False,
            'space_constraint_violation': False,
            'convergence_failures': 0
        }
        
        if not results:
            return risk_factors
        
        # Evaluar variabilidad de costos
        costs = [result.metrics.get('total_cost', 0) for result in results]
        if len(costs) > 1:
            cost_cv = np.std(costs) / max(np.mean(costs), 1e-10)
            risk_factors['high_cost_variance'] = cost_cv > 0.3
        
        # Evaluar estabilidad del servicio
        service_levels = [result.metrics.get('service_level', 0) for result in results]
        if len(service_levels) > 1:
            min_service = min(service_levels)
            risk_factors['low_service_stability'] = min_service < 0.8
        
        # Evaluar violaciones de espacio
        spaces = [result.metrics.get('total_space', 0) for result in results]
        max_allowed_space = getattr(scenario.parameters, 'max_space', float('inf'))
        if max_allowed_space != float('inf'):
            risk_factors['space_constraint_violation'] = any(s > max_allowed_space for s in spaces)
        
        # Evaluar fallos de convergencia
        risk_factors['convergence_failures'] = sum(1 for result in results if not result.convergence_achieved)
        
        # Calcular score de riesgo general
        risk_factors['overall_risk_score'] = (
            (1 if risk_factors['high_cost_variance'] else 0) +
            (1 if risk_factors['low_service_stability'] else 0) +
            (1 if risk_factors['space_constraint_violation'] else 0) +
            (risk_factors['convergence_failures'] / len(results))
        ) / 4
        
        return risk_factors
    
    def _generate_scenario_recommendations(
        self,
        results: List[OptimizationResult],
        scenario: ScenarioDefinition
    ) -> List[Dict[str, Any]]:
        """Generar recomendaciones específicas para el escenario"""
        
        recommendations = []
        
        if not results:
            return recommendations
        
        # Analizar tendencias en las soluciones
        best_result = max(results, key=lambda x: x.best_fitness)
        worst_result = min(results, key=lambda x: x.best_fitness)
        
        # Recomendación de robustez
        robustness_score = self._calculate_robustness_score(results)
        if robustness_score < 0.7:
            recommendations.append({
                'type': 'robustness',
                'priority': 'high',
                'description': f"La solución es poco robusta ({robustness_score:.2f}). Considerar aumentar diversidad genética o población.",
                'action': 'increase_population_diversity'
            })
        
        # Recomendación de costos
        cost_variance = np.std([r.metrics.get('total_cost', 0) for r in results])
        if cost_variance > 0.2 * np.mean([r.metrics.get('total_cost', 0) for r in results]):
            recommendations.append({
                'type': 'cost_optimization',
                'priority': 'medium',
                'description': 'Alta variabilidad en costos. Revisar parámetros de optimización de costos.',
                'action': 'adjust_cost_parameters'
            })
        
        # Recomendación de servicio
        min_service = min(r.metrics.get('service_level', 0) for r in results)
        if min_service < 0.9:
            recommendations.append({
                'type': 'service_level',
                'priority': 'high',
                'description': f'Niveau de servicio inconsistente (mínimo: {min_service:.2f}). Aumentar stock de seguridad.',
                'action': 'increase_safety_stock'
            })
        
        # Recomendación específica del escenario
        scenario_specific = self._get_scenario_specific_recommendations(scenario, results)
        recommendations.extend(scenario_specific)
        
        return recommendations
    
    def _get_scenario_specific_recommendations(
        self,
        scenario: ScenarioDefinition,
        results: List[OptimizationResult]
    ) -> List[Dict[str, Any]]:
        """Recomendaciones específicas por tipo de escenario"""
        
        recommendations = []
        
        scenario_name = scenario.name.lower()
        
        if 'demand_surge' in scenario_name:
            recommendations.append({
                'type': 'demand_management',
                'priority': 'high',
                'description': 'Preparar para incremento de demanda. Aumentar puntos de reorden y cantidades de pedido.',
                'action': 'increase_reorder_parameters'
            })
        
        elif 'supply_disruption' in scenario_name:
            recommendations.append({
                'type': 'supply_chain',
                'priority': 'critical',
                'description': 'Disrupción en suministro. Diversificar proveedores y aumentar stock de seguridad.',
                'action': 'supplier_diversification'
            })
        
        elif 'cost_inflation' in scenario_name:
            recommendations.append({
                'type': 'cost_control',
                'priority': 'medium',
                'description': 'Inflación de costos. Revisar proveedores y negociar mejores precios.',
                'action': 'cost_negotiation'
            })
        
        elif 'space_constraint' in scenario_name:
            recommendations.append({
                'type': 'space_optimization',
                'priority': 'high',
                'description': 'Restricción de espacio. Optimizar niveles de inventario y considerar soluciones de almacenamiento vertical.',
                'action': 'space_optimization'
            })
        
        return recommendations
    
    def _comparative_analysis(self, simulation_results: Dict[str, SimulationResults]) -> Dict[str, Any]:
        """Análisis comparativo entre escenarios"""
        
        scenario_performance = {}
        
        for scenario_name, results in simulation_results.items():
            scenario_performance[scenario_name] = {
                'avg_fitness': np.mean([r.best_fitness for r in results.results]),
                'robustness_score': results.robustness_score,
                'risk_score': results.risk_assessment.get('overall_risk_score', 0),
                'execution_time': np.mean([r.execution_time for r in results.results])
            }
        
        # Encontrar mejor y peor escenario
        best_scenario = max(
            scenario_performance.keys(),
            key=lambda x: scenario_performance[x]['avg_fitness']
        )
        worst_scenario = min(
            scenario_performance.keys(),
            key=lambda x: scenario_performance[x]['avg_fitness']
        )
        
        return {
            'scenario_performance': scenario_performance,
            'best_scenario': best_scenario,
            'worst_scenario': worst_scenario,
            'performance_gap': scenario_performance[best_scenario]['avg_fitness'] - scenario_performance[worst_scenario]['avg_fitness']
        }
    
    def _generate_strategy_recommendations(
        self,
        simulation_results: Dict[str, SimulationResults],
        risk_tolerance: float
    ) -> List[Dict[str, Any]]:
        """Generar recomendaciones estratégicas basadas en análisis de escenarios"""
        
        recommendations = []
        
        # Analizar robustez general
        avg_robustness = np.mean([r.robustness_score for r in simulation_results.values()])
        
        if avg_robustness < 0.7:
            recommendations.append({
                'category': 'strategy',
                'priority': 'critical',
                'title': 'Mejorar Robustez General',
                'description': f'La robustez promedio ({avg_robustness:.2f}) es baja. Considerar estrategias más defensivas.',
                'actions': [
                    'Aumentar diversidad en la población genética',
                    'Implementar múltiples estrategias de backup',
                    'Diversificar proveedores y productos'
                ]
            })
        
        # Analizar riesgos más frecuentes
        high_risk_scenarios = [
            name for name, results in simulation_results.items()
            if results.risk_assessment.get('overall_risk_score', 0) > risk_tolerance
        ]
        
        if high_risk_scenarios:
            recommendations.append({
                'category': 'risk_management',
                'priority': 'high',
                'title': 'Gestión de Riesgos Específicos',
                'description': f'{len(high_risk_scenarios)} escenarios presentan alto riesgo.',
                'affected_scenarios': high_risk_scenarios,
                'actions': [
                    'Desarrollar planes de contingencia para escenarios de alto riesgo',
                    'Monitorear indicadores tempranos de riesgo',
                    'Establecer límites operativos conservadores'
                ]
            })
        
        # Recomendación de estrategia de portafolio
        recommendations.append({
            'category': 'portfolio_strategy',
            'priority': 'medium',
            'title': 'Estrategia de Portafolio Diversificado',
            'description': 'Implementar una combinación de estrategias para diferentes escenarios.',
            'actions': [
                'Mantener múltiples configuraciones optimizadas',
                'Establecer sistema de alerta temprana',
                'Preparar protocolos de cambio rápido de estrategia'
            ]
        })
        
        return recommendations
    
    def _analyze_parameter_sensitivity(self, stress_results: Dict[str, List[Dict]]) -> Dict[str, Any]:
        """Analizar sensibilidad de parámetros"""
        
        sensitivity_analysis = {}
        
        for param_name, param_results in stress_results.items():
            fitness_values = [result['fitness'] for result in param_results]
            execution_times = [result['execution_time'] for result in param_results]
            
            # Calcular sensibilidad (pendiente normalizada)
            param_values = [result['parameter_value'] for result in param_results]
            
            if len(param_values) > 1:
                fitness_slope = np.polyfit(param_values, fitness_values, 1)[0]
                time_slope = np.polyfit(param_values, execution_times, 1)[0]
                
                # Normalizar pendientes
                fitness_sensitivity = abs(fitness_slope) / max(np.mean(np.abs(fitness_values)), 1e-10)
                time_sensitivity = abs(time_slope) / max(np.mean(np.abs(execution_times)), 1e-10)
                
                sensitivity_analysis[param_name] = {
                    'fitness_sensitivity': fitness_sensitivity,
                    'time_sensitivity': time_sensitivity,
                    'optimal_value': param_values[np.argmax(fitness_values)],
                    'performance_range': [min(fitness_values), max(fitness_values)]
                }
        
        return sensitivity_analysis
    
    def _find_optimal_parameters(self, stress_results: Dict[str, List[Dict]]) -> Dict[str, Any]:
        """Encontrar parámetros óptimos basados en stress testing"""
        
        optimal_params = {}
        
        for param_name, param_results in stress_results.items():
            # Encontrar valor que maximiza fitness
            best_result = max(param_results, key=lambda x: x['fitness'])
            optimal_params[param_name] = {
                'value': best_result['parameter_value'],
                'fitness': best_result['fitness'],
                'execution_time': best_result['execution_time'],
                'converged': best_result['convergence']
            }
        
        return optimal_params
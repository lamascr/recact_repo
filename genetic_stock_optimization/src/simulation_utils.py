"""
Utilidades de simulación para algoritmos genéticos de inventario
"""

import numpy as np
import json
import random
from typing import List, Dict, Optional, Tuple, Any, Callable
from dataclasses import dataclass, asdict
import math

from .models import Product, OptimizationConstraints, OptimizationObjectives
from .optimization import GeneticInventoryOptimizer, OptimizationResult

@dataclass
class MarketCondition:
    """Condición de mercado para simulación"""
    demand_volatility: float = 0.2  # 0.2 = ±20% de variación
    cost_volatility: float = 0.15   # 0.15 = ±15% de variación
    supply_reliability: float = 0.9  # 0.9 = 90% de confiabilidad
    seasonal_factor: float = 1.0     # Factor estacional
    economic_indicator: float = 1.0  # Indicador económico general

class ScenarioGenerator:
    """Generador de escenarios para simulación"""
    
    def __init__(self, random_seed: Optional[int] = None):
        if random_seed:
            np.random.seed(random_seed)
            random.seed(random_seed)
    
    def generate_random_scenario(self) -> Dict[str, Any]:
        """Generar escenario aleatorio"""
        
        # Tipos de escenarios posibles
        scenario_types = [
            "demand_shock",
            "supply_disruption", 
            "cost_inflation",
            "regulatory_change",
            "technology_disruption",
            "competitive_pressure",
            "seasonal_variation"
        ]
        
        scenario_type = random.choice(scenario_types)
        
        # Generar parámetros según el tipo
        if scenario_type == "demand_shock":
            return {
                "type": scenario_type,
                "demand_change": random.uniform(-0.5, 0.8),  # -50% a +80%
                "duration": random.randint(15, 90),
                "probability": random.uniform(0.1, 0.3)
            }
        
        elif scenario_type == "supply_disruption":
            return {
                "type": scenario_type,
                "lead_time_multiplier": random.uniform(1.5, 3.0),
                "supplier_reliability": random.uniform(0.5, 0.9),
                "cost_increase": random.uniform(0.1, 0.4),
                "duration": random.randint(30, 180)
            }
        
        elif scenario_type == "cost_inflation":
            return {
                "type": scenario_type,
                "inflation_rate": random.uniform(0.05, 0.25),
                "material_cost_increase": random.uniform(0.1, 0.3),
                "labor_cost_increase": random.uniform(0.05, 0.2),
                "duration": random.randint(60, 365)
            }
        
        elif scenario_type == "seasonal_variation":
            return {
                "type": scenario_type,
                "seasonal_amplitude": random.uniform(0.2, 0.6),
                "seasonal_period": random.choice([30, 60, 90, 180, 365]),
                "base_demand_factor": random.uniform(0.8, 1.2)
            }
        
        else:
            return {
                "type": scenario_type,
                "impact_factor": random.uniform(0.1, 0.4),
                "duration": random.randint(30, 120)
            }
    
    def generate_systematic_scenarios(self, num_scenarios: int = 20) -> List[Dict[str, Any]]:
        """Generar escenarios sistemáticos para análisis completo"""
        
        scenarios = []
        
        # Escenarios de demanda
        for demand_change in np.linspace(-0.5, 0.8, 5):
            scenarios.append({
                "type": "demand_shock",
                "demand_change": demand_change,
                "duration": 60,
                "probability": 0.2
            })
        
        # Escenarios de suministro
        for lead_multiplier in [1.0, 1.5, 2.0, 2.5, 3.0]:
            scenarios.append({
                "type": "supply_disruption",
                "lead_time_multiplier": lead_multiplier,
                "supplier_reliability": max(0.5, 1.0 - (lead_multiplier - 1.0) * 0.2),
                "duration": 90
            })
        
        # Escenarios de costo
        for inflation_rate in [0.0, 0.05, 0.1, 0.15, 0.2]:
            scenarios.append({
                "type": "cost_inflation",
                "inflation_rate": inflation_rate,
                "duration": 120
            })
        
        # Escenarios combinados
        scenarios.extend([
            {
                "type": "combined_shock",
                "demand_change": 0.3,
                "cost_increase": 0.15,
                "lead_time_multiplier": 1.8,
                "duration": 75
            },
            {
                "type": "economic_crisis",
                "demand_reduction": 0.25,
                "cost_increase": 0.2,
                "supply_disruption": 0.7,
                "duration": 180
            }
        ])
        
        return scenarios[:num_scenarios]
    
    def generate_adversarial_scenarios(self) -> List[Dict[str, Any]]:
        """Generar escenarios adversarialmente difíciles"""
        
        adversarial_scenarios = [
            # Escenario 1: Demanda volátil extrema
            {
                "name": "extreme_volatility",
                "type": "demand_volatility",
                "volatility": 0.8,  # ±80% de variación
                "frequency": 7,     # Cambios cada 7 días
                "duration": 365
            },
            
            # Escenario 2: Múltiples shocks simultáneos
            {
                "name": "compound_shock",
                "type": "multiple_shocks",
                "demand_shock": 0.5,
                "cost_inflation": 0.3,
                "supply_disruption": True,
                "duration": 120
            },
            
            # Escenario 3: Cambios de régimen abruptos
            {
                "name": "regime_change",
                "type": "regime_shift",
                "shift_magnitude": 0.6,
                "shift_frequency": 30,  # Cambio cada 30 días
                "duration": 365
            },
            
            # Escenario 4: Dependencia de eventos raros
            {
                "name": "rare_events",
                "type": "tail_risk",
                "event_probability": 0.01,  # 1% de probabilidad
                "event_impact": 2.0,        # 200% de impacto
                "duration": 365
            },
            
            # Escenario 5: Correlaciones complejas
            {
                "name": "complex_correlations",
                "type": "correlation_changes",
                "demand_cost_correlation": -0.8,  # Correlación negativa fuerte
                "supply_demand_correlation": 0.9, # Correlación positiva fuerte
                "duration": 180
            }
        ]
        
        return adversarial_scenarios

class MonteCarloSimulation:
    """Simulación Monte Carlo para análisis de incertidumbre"""
    
    def __init__(self, num_simulations: int = 1000):
        self.num_simulations = num_simulations
    
    def run_monte_carlo_simulation(
        self,
        products: List[Product],
        scenario: Dict[str, Any],
        num_runs: int,
        optimizer_factory: Callable
    ) -> Any:
        """Ejecutar simulación Monte Carlo completa"""
        
        from .simulation import SimulationResults
        
        results = []
        
        print(f"Ejecutando {num_runs} simulaciones Monte Carlo para escenario: {scenario.get('name', 'Unknown')}")
        
        for run in range(num_runs):
            # Añadir variabilidad estocástica a cada ejecución
            stochastic_scenario = self._add_stochastic_variation(scenario, run)
            
            # Aplicar escenario a productos
            modified_products = self._apply_stochastic_scenario(products, stochastic_scenario)
            
            # Ejecutar optimización
            optimizer = optimizer_factory(stochastic_scenario)
            result = optimizer.optimize_multi_objective(modified_products, verbose=False)
            
            results.append(result)
            
            # Mostrar progreso
            if (run + 1) % max(1, num_runs // 10) == 0:
                print(f"Progreso: {run + 1}/{num_runs}")
        
        # Procesar resultados
        return self._process_monte_carlo_results(results, scenario)
    
    def _add_stochastic_variation(self, scenario: Dict[str, Any], run: int) -> Dict[str, Any]:
        """Añadir variación estocástica al escenario"""
        
        varied_scenario = scenario.copy()
        
        # Usar seed determinista pero variado
        seed = run * 137 + 42
        np.random.seed(seed)
        
        # Añadir ruido a parámetros numéricos
        for key, value in varied_scenario.items():
            if isinstance(value, (int, float)) and key not in ['type', 'name', 'duration']:
                # Añadir ruido del 15%
                noise = np.random.normal(0, 0.15)
                varied_scenario[key] = value * (1 + noise)
            
            elif isinstance(value, list) and len(value) > 0:
                # Añadir ruido a listas de parámetros
                if all(isinstance(x, (int, float)) for x in value):
                    varied_scenario[key] = [
                        x * (1 + np.random.normal(0, 0.1)) for x in value
                    ]
        
        return varied_scenario
    
    def _apply_stochastic_scenario(self, products: List[Product], scenario: Dict[str, Any]) -> List[Product]:
        """Aplicar escenario estocástico a productos"""
        
        modified_products = []
        scenario_type = scenario.get('type', 'unknown')
        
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
            
            # Aplicar modificaciones según tipo de escenario
            if scenario_type == "demand_shock":
                demand_change = scenario.get('demand_change', 0)
                modified_product.demand_rate *= (1 + demand_change)
            
            elif scenario_type == "supply_disruption":
                lead_multiplier = scenario.get('lead_time_multiplier', 1.0)
                modified_product.lead_time *= lead_multiplier
                
                if np.random.random() > scenario.get('supplier_reliability', 0.9):
                    # Simular disrupción aleatoria
                    modified_product.lead_time *= np.random.uniform(2, 5)
            
            elif scenario_type == "cost_inflation":
                inflation_rate = scenario.get('inflation_rate', 0)
                modified_product.cost_per_unit *= (1 + inflation_rate)
                modified_product.supplier_cost *= (1 + inflation_rate)
            
            elif scenario_type == "seasonal_variation":
                # Aplicar variación estacional con ruido
                seasonal_amplitude = scenario.get('seasonal_amplitude', 0.2)
                seasonal_factor = 1 + seasonal_amplitude * np.sin(2 * np.pi * np.random.random())
                modified_product.demand_rate *= seasonal_factor
            
            elif "volatility" in scenario_type:
                # Añadir volatilidad a demanda
                volatility = scenario.get('volatility', 0.2)
                volatility_factor = 1 + np.random.normal(0, volatility)
                modified_product.demand_rate *= max(0.1, volatility_factor)  # Evitar valores negativos
            
            modified_products.append(modified_product)
        
        return modified_products
    
    def _process_monte_carlo_results(self, results: List[OptimizationResult], scenario: Dict[str, Any]) -> Any:
        """Procesar resultados de Monte Carlo"""
        
        from .simulation import SimulationResults
        
        # Calcular estadísticas agregadas
        fitness_values = [r.best_fitness for r in results]
        execution_times = [r.execution_time for r in results]
        
        # Métricas agregadas
        aggregated_metrics = {}
        
        # Recopilar todas las métricas clave
        all_metrics = {}
        for result in results:
            for key, value in result.metrics.items():
                if key not in all_metrics:
                    all_metrics[key] = []
                all_metrics[key].append(value)
        
        # Calcular estadísticas para cada métrica
        for metric_name, values in all_metrics.items():
            aggregated_metrics[f"{metric_name}_mean"] = np.mean(values)
            aggregated_metrics[f"{metric_name}_std"] = np.std(values)
            aggregated_metrics[f"{metric_name}_min"] = np.min(values)
            aggregated_metrics[f"{metric_name}_max"] = np.max(values)
            aggregated_metrics[f"{metric_name}_percentile_5"] = np.percentile(values, 5)
            aggregated_metrics[f"{metric_name}_percentile_95"] = np.percentile(values, 95)
        
        # Calcular score de robustez
        robustness_score = self._calculate_monte_carlo_robustness(results)
        
        # Evaluación de riesgo
        risk_assessment = self._assess_monte_carlo_risks(results, aggregated_metrics)
        
        # Generar recomendaciones
        recommendations = self._generate_monte_carlo_recommendations(results, aggregated_metrics)
        
        return SimulationResults(
            scenario_name=scenario.get('name', 'Monte Carlo Simulation'),
            results=results,
            aggregated_metrics=aggregated_metrics,
            risk_assessment=risk_assessment,
            robustness_score=robustness_score,
            recommendations=recommendations
        )
    
    def _calculate_monte_carlo_robustness(self, results: List[OptimizationResult]) -> float:
        """Calcular robustez basada en múltiples ejecuciones"""
        
        if len(results) < 2:
            return 1.0
        
        # Calcular coeficiente de variación del fitness
        fitness_values = [r.best_fitness for r in results]
        mean_fitness = np.mean(fitness_values)
        
        if mean_fitness <= 0:
            return 0.0
        
        fitness_cv = np.std(fitness_values) / mean_fitness
        
        # Calcular tasa de convergencia
        convergence_rate = sum(1 for r in results if r.convergence_achieved) / len(results)
        
        # Calcular estabilidad de métricas clave
        key_metrics = ['total_cost', 'service_level', 'total_space']
        stability_scores = []
        
        for metric in key_metrics:
            values = [r.metrics.get(metric, 0) for r in results]
            if len(values) > 1:
                metric_cv = np.std(values) / max(np.mean(np.abs(values)), 1e-10)
                stability_score = max(0, 1 - metric_cv)
                stability_scores.append(stability_score)
        
        avg_stability = np.mean(stability_scores) if stability_scores else 1.0
        
        # Robustez combinada
        robustness_score = (1 - fitness_cv) * 0.4 + convergence_rate * 0.3 + avg_stability * 0.3
        
        return max(0, min(1, robustness_score))
    
    def _assess_monte_carlo_risks(self, results: List[OptimizationResult], aggregated_metrics: Dict[str, float]) -> Dict[str, Any]:
        """Evaluar riesgos basados en distribución de resultados"""
        
        risk_assessment = {
            'risk_level': 'low',
            'probability_of_failure': 0.0,
            'worst_case_scenario': {},
            'recommendations': []
        }
        
        if not results:
            return risk_assessment
        
        # Evaluar riesgo de convergencia fallida
        convergence_failure_rate = sum(1 for r in results if not r.convergence_achieved) / len(results)
        
        # Evaluar variabilidad extrema
        fitness_cv = aggregated_metrics.get('best_fitness_std', 0) / max(aggregated_metrics.get('best_fitness_mean', 1), 1e-10)
        
        # Evaluar escenarios de fallo
        service_level_failures = 0
        cost_overruns = 0
        
        for result in results:
            if result.metrics.get('service_level', 1.0) < 0.8:
                service_level_failures += 1
            
            # Evaluar si costo excede significativamente la media
            mean_cost = aggregated_metrics.get('total_cost_mean', 0)
            result_cost = result.metrics.get('total_cost', 0)
            if result_cost > mean_cost * 1.5:
                cost_overruns += 1
        
        # Calcular probabilidad de fallo
        failure_probability = max(
            convergence_failure_rate,
            service_level_failures / len(results),
            cost_overruns / len(results)
        )
        
        risk_assessment['probability_of_failure'] = failure_probability
        
        # Clasificar nivel de riesgo
        if failure_probability > 0.3:
            risk_assessment['risk_level'] = 'high'
        elif failure_probability > 0.15:
            risk_assessment['risk_level'] = 'medium'
        
        # Escenario del peor caso
        worst_result = min(results, key=lambda x: x.best_fitness)
        risk_assessment['worst_case_scenario'] = {
            'fitness': worst_result.best_fitness,
            'total_cost': worst_result.metrics.get('total_cost', 0),
            'service_level': worst_result.metrics.get('service_level', 0),
            'execution_time': worst_result.execution_time
        }
        
        # Recomendaciones de riesgo
        if failure_probability > 0.2:
            risk_assessment['recommendations'].append(
                "Alta probabilidad de fallo. Considerar estrategias más conservadoras."
            )
        
        if fitness_cv > 0.3:
            risk_assessment['recommendations'].append(
                "Alta variabilidad en resultados. Revisar parámetros de optimización."
            )
        
        if convergence_failure_rate > 0.2:
            risk_assessment['recommendations'].append(
                "Frecuentes fallos de convergencia. Aumentar número de generaciones."
            )
        
        return risk_assessment
    
    def _generate_monte_carlo_recommendations(self, results: List[OptimizationResult], aggregated_metrics: Dict[str, float]) -> List[Dict[str, Any]]:
        """Generar recomendaciones basadas en análisis Monte Carlo"""
        
        recommendations = []
        
        if not results:
            return recommendations
        
        # Análisis de distribución de resultados
        fitness_mean = aggregated_metrics.get('best_fitness_mean', 0)
        fitness_std = aggregated_metrics.get('best_fitness_std', 0)
        fitness_cv = fitness_std / max(fitness_mean, 1e-10) if fitness_mean > 0 else float('inf')
        
        # Recomendación de estabilidad
        if fitness_cv > 0.25:
            recommendations.append({
                'type': 'stability_improvement',
                'priority': 'high',
                'description': f'Alta variabilidad en resultados (CV={fitness_cv:.2f}). Optimizar parámetros para mayor consistencia.',
                'suggested_actions': [
                    'Aumentar tamaño de población',
                    'Ajustar tasa de mutación',
                    'Implementar elitismo más agresivo'
                ]
            })
        
        # Análisis de convergencia
        convergence_rate = sum(1 for r in results if r.convergence_achieved) / len(results)
        
        if convergence_rate < 0.8:
            recommendations.append({
                'type': 'convergence_improvement',
                'priority': 'medium',
                'description': f'Baja tasa de convergencia ({convergence_rate:.1%}). El algoritmo necesita más generaciones.',
                'suggested_actions': [
                    'Aumentar número de generaciones',
                    'Revisar criterios de convergencia',
                    'Implementar restart strategies'
                ]
            })
        
        # Análisis de trade-offs
        cost_mean = aggregated_metrics.get('total_cost_mean', 0)
        service_mean = aggregated_metrics.get('service_level_mean', 0)
        space_mean = aggregated_metrics.get('total_space_mean', 0)
        
        # Identificar trade-offs dominantes
        cost_std = aggregated_metrics.get('total_cost_std', 0)
        service_std = aggregated_metrics.get('service_level_std', 0)
        space_std = aggregated_metrics.get('total_space_std', 0)
        
        highest_variance_metric = max(
            [('cost', cost_std), ('service', service_std), ('space', space_std)],
            key=lambda x: x[1]
        )
        
        if highest_variance_metric[1] > 0:
            recommendations.append({
                'type': 'variance_reduction',
                'priority': 'medium',
                'description': f'Alta variabilidad en {highest_variance_metric[0]}. Enfocar optimización en esta métrica.',
                'suggested_actions': [
                    f'Revisar parámetros de optimización para {highest_variance_metric[0]}',
                    'Implementar restricciones más estrictas',
                    'Considerar objetivos más específicos'
                ]
            })
        
        # Recomendación de robustez general
        robustness_score = self._calculate_monte_carlo_robustness(results)
        
        if robustness_score < 0.7:
            recommendations.append({
                'type': 'robustness_enhancement',
                'priority': 'high',
                'description': f'Baja robustez general ({robustness_score:.2f}). Implementar estrategias defensivas.',
                'suggested_actions': [
                    'Diversificar parámetros de optimización',
                    'Implementar múltiples configuraciones',
                    'Considerar enfoques más conservadores'
                ]
            })
        
        return recommendations

class SensitivityAnalyzer:
    """Analizador de sensibilidad para parámetros de optimización"""
    
    def __init__(self):
        self.sensitivity_results = {}
    
    def analyze_parameter_sensitivity(
        self,
        products: List[Product],
        parameter_ranges: Dict[str, List[float]],
        base_optimizer: Optional[GeneticInventoryOptimizer] = None
    ) -> Dict[str, Any]:
        """Analizar sensibilidad a parámetros"""
        
        base_optimizer = base_optimizer or GeneticInventoryOptimizer()
        sensitivity_results = {}
        
        for param_name, param_values in parameter_ranges.items():
            param_results = []
            
            for value in param_values:
                # Crear optimizer con parámetro específico
                optimizer = GeneticInventoryOptimizer(
                    algorithm_params={param_name: value}
                )
                
                # Ejecutar optimización
                result = optimizer.optimize_multi_objective(products, verbose=False)
                
                param_results.append({
                    'parameter_value': value,
                    'fitness': result.best_fitness,
                    'execution_time': result.execution_time,
                    'convergence': result.convergence_achieved,
                    'service_level': result.metrics.get('service_level', 0),
                    'total_cost': result.metrics.get('total_cost', 0)
                })
            
            sensitivity_results[param_name] = self._calculate_sensitivity_metrics(param_results)
        
        return sensitivity_results
    
    def _calculate_sensitivity_metrics(self, param_results: List[Dict[str, Any]]) -> Dict[str, float]:
        """Calcular métricas de sensibilidad para un parámetro"""
        
        if len(param_results) < 2:
            return {}
        
        values = [r['parameter_value'] for r in param_results]
        fitness_values = [r['fitness'] for r in param_results]
        time_values = [r['execution_time'] for r in param_results]
        
        # Calcular pendientes de regresión
        fitness_slope, fitness_intercept = np.polyfit(values, fitness_values, 1)
        time_slope, time_intercept = np.polyfit(values, time_values, 1)
        
        # Calcular sensibilidad normalizada
        fitness_range = max(fitness_values) - min(fitness_values)
        time_range = max(time_values) - min(time_values)
        param_range = max(values) - min(values)
        
        fitness_sensitivity = abs(fitness_slope) * param_range / max(fitness_range, 1e-10)
        time_sensitivity = abs(time_slope) * param_range / max(time_range, 1e-10)
        
        # Calcular correlación
        fitness_correlation = np.corrcoef(values, fitness_values)[0, 1]
        
        # Encontrar valor óptimo
        best_result = max(param_results, key=lambda x: x['fitness'])
        
        return {
            'fitness_sensitivity': fitness_sensitivity,
            'time_sensitivity': time_sensitivity,
            'fitness_correlation': fitness_correlation if not np.isnan(fitness_correlation) else 0,
            'optimal_value': best_result['parameter_value'],
            'optimal_fitness': best_result['fitness'],
            'fitness_range': fitness_range,
            'time_range': time_range,
            'convergence_rate': sum(1 for r in param_results if r['convergence']) / len(param_results)
        }
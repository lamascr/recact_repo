"""
Evaluador de fitness para algoritmos genéticos de inventario
"""

import numpy as np
from typing import Dict, List, Optional, Tuple
from dataclasses import dataclass
from .models import InventoryChromosome, InventoryGene, GeneType, Product, OptimizationConstraints, OptimizationObjectives

@dataclass
class FitnessMetrics:
    """Métricas detalladas de fitness"""
    total_cost: float
    holding_cost: float
    ordering_cost: float
    shortage_cost: float
    service_level: float
    total_space: float
    space_efficiency: float
    turnover_ratio: float
    stockout_risk: float
    investment_return: float

class FitnessEvaluator:
    """Evaluador de fitness para soluciones de inventario"""
    
    def __init__(
        self,
        constraints: Optional[OptimizationConstraints] = None,
        objectives: Optional[OptimizationObjectives] = None
    ):
        self.constraints = constraints or OptimizationConstraints()
        self.objectives = objectives or OptimizationObjectives(
            weights={
                'cost': 0.3,
                'availability': 0.3,
                'space': 0.2,
                'service': 0.2
            }
        )
    
    def evaluate(self, chromosome: InventoryChromosome) -> float:
        """Evaluar fitness total del cromosoma"""
        metrics = self._calculate_metrics(chromosome)
        fitness = self._calculate_fitness_score(metrics, chromosome)
        chromosome.fitness_details = metrics.__dict__
        return fitness
    
    def _calculate_metrics(self, chromosome: InventoryChromosome) -> FitnessMetrics:
        """Calcular métricas detalladas del inventario"""
        total_cost = 0.0
        holding_cost = 0.0
        ordering_cost = 0.0
        shortage_cost = 0.0
        total_space = 0.0
        total_demand = 0.0
        total_inventory = 0.0
        stockout_events = 0
        
        for product in chromosome.products:
            # Obtener genes del producto
            inventory_level = self._get_gene_value(chromosome, product.id, GeneType.INVENTORY_LEVEL)
            reorder_point = self._get_gene_value(chromosome, product.id, GeneType.REORDER_POINT)
            safety_stock = self._get_gene_value(chromosome, product.id, GeneType.SAFETY_STOCK)
            order_quantity = self._get_gene_value(chromosome, product.id, GeneType.ORDER_QUANTITY)
            
            # Calcular métricas del producto
            product_holding_cost = inventory_level * product.cost_per_unit * product.holding_cost_rate
            product_ordering_cost = (product.demand_rate / max(order_quantity, 1)) * product.supplier_cost
            
            # Calcular riesgo de stockout
            if inventory_level < reorder_point:
                shortage_risk = (reorder_point - inventory_level) / max(reorder_point, 1)
                product_shortage_cost = shortage_risk * product.demand_rate * product.cost_per_unit * 2  # Penalización
                stockout_events += 1
            else:
                product_shortage_cost = 0.0
            
            product_space = inventory_level * product.storage_space
            
            # Acumular métricas
            holding_cost += product_holding_cost
            ordering_cost += product_ordering_cost
            shortage_cost += product_shortage_cost
            total_space += product_space
            
            total_demand += product.demand_rate
            total_inventory += inventory_level
        
        # Calcular métricas globales
        total_cost = holding_cost + ordering_cost + shortage_cost
        service_level = max(0, 1 - stockout_events / max(len(chromosome.products), 1))
        space_efficiency = total_demand / max(total_space, 1e-6)
        turnover_ratio = total_demand / max(total_inventory, 1e-6)
        
        # Calcular inversión y retorno
        investment = sum(
            self._get_gene_value(chromosome, product.id, GeneType.INVENTORY_LEVEL) * product.cost_per_unit
            for product in chromosome.products
        )
        investment_return = total_demand / max(investment, 1e-6)
        
        return FitnessMetrics(
            total_cost=total_cost,
            holding_cost=holding_cost,
            ordering_cost=ordering_cost,
            shortage_cost=shortage_cost,
            service_level=service_level,
            total_space=total_space,
            space_efficiency=space_efficiency,
            turnover_ratio=turnover_ratio,
            stockout_risk=1 - service_level,
            investment_return=investment_return
        )
    
    def _calculate_fitness_score(self, metrics: FitnessMetrics, chromosome: InventoryChromosome) -> float:
        """Calcular score de fitness ponderado"""
        # Normalizar métricas a [0,1]
        normalized_metrics = self._normalize_metrics(metrics)
        
        # Calcular componentes del fitness
        cost_component = self._calculate_cost_component(normalized_metrics)
        availability_component = self._calculate_availability_component(normalized_metrics)
        space_component = self._calculate_space_component(normalized_metrics)
        service_component = self._calculate_service_component(normalized_metrics)
        
        # Ponderar componentes según objetivos
        fitness = (
            self.objectives.weights.get('cost', 0) * cost_component +
            self.objectives.weights.get('availability', 0) * availability_component +
            self.objectives.weights.get('space', 0) * space_component +
            self.objectives.weights.get('service', 0) * service_component
        )
        
        # Aplicar penalizaciones por restricciones
        penalty = self._calculate_penalties(metrics, chromosome)
        fitness -= penalty
        
        # Aplicar multiplicadores de calidad
        quality_multiplier = self._calculate_quality_multiplier(metrics)
        fitness *= quality_multiplier
        
        return max(0, fitness)  # Asegurar fitness no negativo
    
    def _normalize_metrics(self, metrics: FitnessMetrics) -> Dict[str, float]:
        """Normalizar métricas a [0,1]"""
        # Normalizaciones basadas en rangos típicos
        return {
            'cost': 1 / (1 + metrics.total_cost / 10000),  # Menor costo es mejor
            'availability': metrics.service_level,  # Mayor disponibilidad es mejor
            'space': 1 / (1 + metrics.total_space / 1000),  # Menor espacio es mejor
            'turnover': min(1.0, metrics.turnover_ratio / 12),  # Rotación anual deseable
            'efficiency': min(1.0, metrics.space_efficiency / 100),  # Eficiencia espacial
            'return': min(1.0, metrics.investment_return)  # Retorno de inversión
        }
    
    def _calculate_cost_component(self, normalized: Dict[str, float]) -> float:
        """Calcular componente de costo del fitness"""
        base_score = normalized['cost']
        
        # Bonificar baja rotación de inventario (menor costo de capital)
        turnover_bonus = normalized['turnover'] * 0.2
        
        # Penalizar desbalance entre costos de posesión y pedidos
        cost_balance_bonus = 0.1  # Bonus por balance
        
        return min(1.0, base_score + turnover_bonus + cost_balance_bonus)
    
    def _calculate_availability_component(self, normalized: Dict[str, float]) -> float:
        """Calcular componente de disponibilidad del fitness"""
        base_score = normalized['availability']
        
        # Bonificar alta eficiencia de espacio
        efficiency_bonus = normalized['efficiency'] * 0.3
        
        return min(1.0, base_score + efficiency_bonus)
    
    def _calculate_space_component(self, normalized: Dict[str, float]) -> float:
        """Calcular componente de espacio del fitness"""
        return normalized['space']
    
    def _calculate_service_component(self, normalized: Dict[str, float]) -> float:
        """Calcular componente de servicio del fitness"""
        base_score = normalized['availability']
        
        # Bonificar alto retorno de inversión
        return_bonus = normalized['return'] * 0.2
        
        return min(1.0, base_score + return_bonus)
    
    def _calculate_penalties(self, metrics: FitnessMetrics, chromosome: InventoryChromosome) -> float:
        """Calcular penalizaciones por violación de restricciones"""
        penalty = 0.0
        
        # Penalizar nivel de servicio bajo
        if metrics.service_level < self.constraints.min_service_level:
            service_penalty = (self.constraints.min_service_level - metrics.service_level) * 2
            penalty += service_penalty
        
        # Penalizar costo total excesivo
        if self.constraints.max_total_cost and metrics.total_cost > self.constraints.max_total_cost:
            cost_ratio = metrics.total_cost / self.constraints.max_total_cost
            penalty += (cost_ratio - 1) * 0.5
        
        # Penalizar espacio excesivo
        if self.constraints.max_total_space and metrics.total_space > self.constraints.max_total_space:
            space_ratio = metrics.total_space / self.constraints.max_total_space
            penalty += (space_ratio - 1) * 0.3
        
        # Penalizar presupuesto excedido
        if self.constraints.max_budget:
            total_investment = sum(
                self._get_gene_value(chromosome, product.id, GeneType.INVENTORY_LEVEL) * product.cost_per_unit
                for product in chromosome.products
            )
            if total_investment > self.constraints.max_budget:
                budget_ratio = total_investment / self.constraints.max_budget
                penalty += (budget_ratio - 1) * 0.4
        
        # Penalizar lead time excesivo
        max_lead_time = max(product.lead_time for product in chromosome.products)
        if max_lead_time > self.constraints.lead_time_constraint:
            lead_time_penalty = (max_lead_time - self.constraints.lead_time_constraint) / self.constraints.lead_time_constraint
            penalty += lead_time_penalty * 0.2
        
        return penalty
    
    def _calculate_quality_multiplier(self, metrics: FitnessMetrics) -> float:
        """Calcular multiplicador de calidad"""
        multiplier = 1.0
        
        # Bonificar configuraciones balanceadas
        if (0.85 <= metrics.service_level <= 0.98 and
            metrics.holding_cost > 0 and
            metrics.ordering_cost > 0):
            multiplier *= 1.1
        
        # Bonificar alta eficiencia
        if metrics.space_efficiency > 0.5:
            multiplier *= 1.05
        
        # Bonificar rotación adecuada (entre 6 y 24 veces por año)
        if 6 <= metrics.turnover_ratio <= 24:
            multiplier *= 1.08
        
        return multiplier
    
    def _get_gene_value(self, chromosome: InventoryChromosome, product_id: str, gene_type: GeneType) -> float:
        """Obtener valor de gen específico"""
        gene = chromosome.get_gene(product_id, gene_type)
        if gene and isinstance(gene.value, (int, float)):
            return float(gene.value)
        return 0.0
    
    def evaluate_population(self, population: List[InventoryChromosome]) -> List[Tuple[InventoryChromosome, float]]:
        """Evaluar fitness de toda la población"""
        results = []
        for chromosome in population:
            fitness = self.evaluate(chromosome)
            results.append((chromosome, fitness))
        return sorted(results, key=lambda x: x[1], reverse=True)
    
    def compare_solutions(self, chromosome1: InventoryChromosome, chromosome2: InventoryChromosome) -> Dict[str, str]:
        """Comparar dos soluciones y mostrar diferencias"""
        metrics1 = self._calculate_metrics(chromosome1)
        metrics2 = self._calculate_metrics(chromosome2)
        
        comparison = {}
        
        # Comparar costos
        if metrics1.total_cost < metrics2.total_cost:
            comparison['cost'] = 'Solución 1 es mejor (menor costo)'
        elif metrics1.total_cost > metrics2.total_cost:
            comparison['cost'] = 'Solución 2 es mejor (menor costo)'
        else:
            comparison['cost'] = 'Empate en costo'
        
        # Comparar disponibilidad
        if metrics1.service_level > metrics2.service_level:
            comparison['availability'] = 'Solución 1 es mejor (mayor disponibilidad)'
        elif metrics1.service_level < metrics2.service_level:
            comparison['availability'] = 'Solución 2 es mejor (mayor disponibilidad)'
        else:
            comparison['availability'] = 'Empate en disponibilidad'
        
        # Comparar espacio
        if metrics1.total_space < metrics2.total_space:
            comparison['space'] = 'Solución 1 es mejor (menor espacio)'
        elif metrics1.total_space > metrics2.total_space:
            comparison['space'] = 'Solución 2 es mejor (menor espacio)'
        else:
            comparison['space'] = 'Empate en espacio'
        
        return comparison
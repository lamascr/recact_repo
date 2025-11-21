"""
Algoritmos genéticos base para optimización de inventario
"""

import numpy as np
import random
from typing import List, Dict, Optional, Tuple, Callable
from abc import ABC, abstractmethod
from dataclasses import dataclass
import copy

from .models import InventoryChromosome, InventoryGene, GeneType, Product
from .fitness import FitnessEvaluator

@dataclass
class GeneticParameters:
    """Parámetros del algoritmo genético"""
    population_size: int = 50
    generations: int = 100
    mutation_rate: float = 0.1
    crossover_rate: float = 0.8
    elite_size: int = 5
    tournament_size: int = 3
    stagnation_threshold: int = 10
    convergence_threshold: float = 0.001

class SelectionOperator(ABC):
    """Operador de selección base"""
    
    @abstractmethod
    def select(self, population: List[InventoryChromosome], fitness_function: Callable) -> List[InventoryChromosome]:
        pass

class TournamentSelection(SelectionOperator):
    """Selección por torneo"""
    
    def __init__(self, tournament_size: int = 3):
        self.tournament_size = tournament_size
    
    def select(self, population: List[InventoryChromosome], fitness_function: Callable) -> List[InventoryChromosome]:
        selected = []
        for _ in range(len(population)):
            # Seleccionar individuos para el torneo
            tournament = random.sample(population, min(self.tournament_size, len(population)))
            
            # Evaluar fitness si no está evaluado
            for individual in tournament:
                if individual.fitness == 0.0:
                    individual.fitness = fitness_function(individual)
            
            # Seleccionar el mejor del torneo
            winner = max(tournament, key=lambda x: x.fitness)
            selected.append(copy.deepcopy(winner))
        
        return selected

class RouletteWheelSelection(SelectionOperator):
    """Selección por ruleta"""
    
    def select(self, population: List[InventoryChromosome], fitness_function: Callable) -> List[InventoryChromosome]:
        # Evaluar fitness si no está evaluado
        for individual in population:
            if individual.fitness == 0.0:
                individual.fitness = fitness_function(individual)
        
        # Calcular probabilidades de selección
        total_fitness = sum(individual.fitness for individual in population)
        
        if total_fitness == 0:
            # Si todos tienen fitness 0, seleccionar aleatoriamente
            return [copy.deepcopy(random.choice(population)) for _ in range(len(population))]
        
        probabilities = [individual.fitness / total_fitness for individual in population]
        
        # Seleccionar individuos usando probabilidades acumuladas
        selected = []
        for _ in range(len(population)):
            r = random.random()
            cumulative = 0
            for individual, prob in zip(population, probabilities):
                cumulative += prob
                if r <= cumulative:
                    selected.append(copy.deepcopy(individual))
                    break
        
        return selected

class CrossoverOperator(ABC):
    """Operador de cruce base"""
    
    @abstractmethod
    def crossover(self, parent1: InventoryChromosome, parent2: InventoryChromosome) -> Tuple[InventoryChromosome, InventoryChromosome]:
        pass

class UniformCrossover(CrossoverOperator):
    """Cruce uniforme"""
    
    def crossover(self, parent1: InventoryChromosome, parent2: InventoryChromosome) -> Tuple[InventoryChromosome, InventoryChromosome]:
        child1 = parent1.copy()
        child2 = parent2.copy()
        
        # Cruzar cada gen independientemente
        for i, (gene1, gene2) in enumerate(zip(child1.genes, child2.genes)):
            if random.random() < 0.5:
                # Intercambiar valores
                gene1.value, gene2.value = gene2.value, gene1.value
        
        return child1, child2

class SinglePointCrossover(CrossoverOperator):
    """Cruce de un punto"""
    
    def crossover(self, parent1: InventoryChromosome, parent2: InventoryChromosome) -> Tuple[InventoryChromosome, InventoryChromosome]:
        child1 = parent1.copy()
        child2 = parent2.copy()
        
        # Seleccionar punto de corte
        crossover_point = random.randint(1, len(child1.genes) - 1)
        
        # Intercambiar genes después del punto de corte
        for i in range(crossover_point, len(child1.genes)):
            child1.genes[i].value, child2.genes[i].value = child2.genes[i].value, child1.genes[i].value
        
        return child1, child2

class MultiPointCrossover(CrossoverOperator):
    """Cruce multi-punto"""
    
    def __init__(self, num_points: int = 3):
        self.num_points = num_points
    
    def crossover(self, parent1: InventoryChromosome, parent2: InventoryChromosome) -> Tuple[InventoryChromosome, InventoryChromosome]:
        child1 = parent1.copy()
        child2 = parent2.copy()
        
        # Seleccionar puntos de corte
        crossover_points = sorted(random.sample(range(1, len(child1.genes)), self.num_points))
        
        # Alternar genes entre los padres
        toggle = True
        prev_point = 0
        
        for point in crossover_points + [len(child1.genes)]:
            if toggle:
                # Usar genes del padre 1
                for i in range(prev_point, point):
                    if i < len(child1.genes):
                        child2.genes[i].value = parent1.genes[i].value
            else:
                # Usar genes del padre 2
                for i in range(prev_point, point):
                    if i < len(child1.genes):
                        child1.genes[i].value = parent2.genes[i].value
            
            toggle = not toggle
            prev_point = point
        
        return child1, child2

class MutationOperator(ABC):
    """Operador de mutación base"""
    
    @abstractmethod
    def mutate(self, chromosome: InventoryChromosome, mutation_rate: float) -> InventoryChromosome:
        pass

class GaussianMutation(MutationOperator):
    """Mutación gaussiana"""
    
    def __init__(self, sigma: float = 0.1):
        self.sigma = sigma
    
    def mutate(self, chromosome: InventoryChromosome, mutation_rate: float) -> InventoryChromosome:
        mutated = chromosome.copy()
        
        for gene in mutated.genes:
            if random.random() < mutation_rate:
                # Aplicar mutación gaussiana
                if isinstance(gene.value, (int, float)):
                    # Mutar valores numéricos
                    min_val, max_val = gene.bounds
                    if isinstance(min_val, int) and isinstance(max_val, int):
                        # Valores enteros
                        mutation = int(np.random.normal(0, self.sigma * (max_val - min_val)))
                        gene.value = max(min_val, min(max_val, gene.value + mutation))
                    else:
                        # Valores continuos
                        mutation = np.random.normal(0, self.sigma)
                        gene.value = max(min_val, min(max_val, gene.value + mutation))
        
        return mutated

class UniformMutation(MutationOperator):
    """Mutación uniforme"""
    
    def mutate(self, chromosome: InventoryChromosome, mutation_rate: float) -> InventoryChromosome:
        mutated = chromosome.copy()
        
        for gene in mutated.genes:
            if random.random() < mutation_rate:
                # Aplicar mutación uniforme (valor aleatorio dentro de bounds)
                min_val, max_val = gene.bounds
                if isinstance(min_val, int) and isinstance(max_val, int):
                    gene.value = random.randint(int(min_val), int(max_val))
                else:
                    gene.value = random.uniform(min_val, max_val)
        
        return mutated

class AdaptiveMutation(MutationOperator):
    """Mutación adaptativa"""
    
    def __init__(self, initial_rate: float = 0.1, min_rate: float = 0.01, adaptation_factor: float = 0.9):
        self.initial_rate = initial_rate
        self.min_rate = min_rate
        self.adaptation_factor = adaptation_factor
        self.current_rate = initial_rate
    
    def mutate(self, chromosome: InventoryChromosome, mutation_rate: float) -> InventoryChromosome:
        mutated = chromosome.copy()
        
        # Usar tasa adaptativa
        for gene in mutated.genes:
            if random.random() < self.current_rate:
                min_val, max_val = gene.bounds
                range_size = max_val - min_val
                
                # Mutar con magnitud proporcional al rango
                if isinstance(min_val, int) and isinstance(max_val, int):
                    mutation_size = int(self.current_rate * range_size)
                    if mutation_size > 0:
                        mutation = random.randint(-mutation_size, mutation_size)
                        gene.value = max(min_val, min(max_val, gene.value + mutation))
                    else:
                        gene.value = random.randint(int(min_val), int(max_val))
        
        return mutated
    
    def update_rate(self, generation: int, diversity_score: float):
        """Actualizar tasa de mutación basada en diversidad"""
        if diversity_score < 0.5:
            # Baja diversidad, aumentar mutación
            self.current_rate = min(self.initial_rate, self.current_rate / self.adaptation_factor)
        else:
            # Alta diversidad, reducir mutación
            self.current_rate = max(self.min_rate, self.current_rate * self.adaptation_factor)

class GeneticAlgorithm:
    """Algoritmo genético principal"""
    
    def __init__(
        self,
        parameters: GeneticParameters,
        selection_operator: SelectionOperator = None,
        crossover_operator: CrossoverOperator = None,
        mutation_operator: MutationOperator = None,
        fitness_evaluator: FitnessEvaluator = None
    ):
        self.parameters = parameters
        self.selection_operator = selection_operator or TournamentSelection(parameters.tournament_size)
        self.crossover_operator = crossover_operator or UniformCrossover()
        self.mutation_operator = mutation_operator or GaussianMutation()
        self.fitness_evaluator = fitness_evaluator or FitnessEvaluator()
        
        # Métricas de evolución
        self.evolution_history = {
            'best_fitness': [],
            'average_fitness': [],
            'diversity': [],
            'stagnation_count': 0
        }
    
    def initialize_population(self, products: List[Product]) -> List[InventoryChromosome]:
        """Inicializar población aleatoria"""
        population = []
        for _ in range(self.parameters.population_size):
            chromosome = InventoryChromosome(products)
            population.append(chromosome)
        return population
    
    def evaluate_population(self, population: List[InventoryChromosome]) -> List[InventoryChromosome]:
        """Evaluar fitness de toda la población"""
        for chromosome in population:
            if chromosome.fitness == 0.0:  # Solo evaluar si no ha sido evaluado
                chromosome.fitness = self.fitness_evaluator.evaluate(chromosome)
        return population
    
    def elitism_selection(self, population: List[InventoryChromosome]) -> List[InventoryChromosome]:
        """Selección de élite"""
        # Ordenar por fitness (descendente)
        sorted_population = sorted(population, key=lambda x: x.fitness, reverse=True)
        return sorted_population[:self.parameters.elite_size]
    
    def calculate_diversity(self, population: List[InventoryChromosome]) -> float:
        """Calcular diversidad poblacional"""
        if len(population) < 2:
            return 1.0
        
        total_variance = 0.0
        num_genes = len(population[0])
        
        # Calcular varianza para cada posición de gen
        for gene_idx in range(num_genes):
            values = [chromosome[gene_idx].value for chromosome in population if hasattr(chromosome[gene_idx], 'value')]
            if len(values) > 1:
                variance = np.var(values)
                total_variance += variance
        
        # Normalizar diversidad
        normalized_diversity = total_variance / num_genes if num_genes > 0 else 0
        return min(1.0, normalized_diversity / 100.0)  # Normalizar a [0,1]
    
    def check_convergence(self, generation: int) -> bool:
        """Verificar convergencia del algoritmo"""
        if generation < 10:
            return False
        
        # Verificar si la mejor solución se ha estancado
        best_fitness_history = self.evolution_history['best_fitness'][-10:]
        improvement = (best_fitness_history[-1] - best_fitness_history[0]) / max(abs(best_fitness_history[0]), 1e-10)
        
        return improvement < self.parameters.convergence_threshold
    
    def check_stagnation(self, generation: int) -> bool:
        """Verificar estancamiento"""
        if generation < 5:
            return False
        
        best_fitness_history = self.evolution_history['best_fitness'][-5:]
        if len(set(best_fitness_history)) == 1:  # Todos los valores son iguales
            self.evolution_history['stagnation_count'] += 1
        else:
            self.evolution_history['stagnation_count'] = 0
        
        return self.evolution_history['stagnation_count'] >= self.parameters.stagnation_threshold
    
    def evolve(self, initial_population: List[InventoryChromosome]) -> Tuple[InventoryChromosome, Dict]:
        """Ejecutar evolución completa"""
        population = initial_population.copy()
        best_chromosome = None
        
        for generation in range(self.parameters.generations):
            # Evaluar fitness
            population = self.evaluate_population(population)
            
            # Encontrar mejor solución
            current_best = max(population, key=lambda x: x.fitness)
            if best_chromosome is None or current_best.fitness > best_chromosome.fitness:
                best_chromosome = current_best.copy()
            
            # Registrar métricas
            avg_fitness = np.mean([ch.fitness for ch in population])
            diversity = self.calculate_diversity(population)
            
            self.evolution_history['best_fitness'].append(best_chromosome.fitness)
            self.evolution_history['average_fitness'].append(avg_fitness)
            self.evolution_history['diversity'].append(diversity)
            
            # Verificar convergencia o estancamiento
            if self.check_convergence(generation) or self.check_stagnation(generation):
                break
            
            # Crear nueva generación
            new_population = self.elitism_selection(population)
            
            # Generar descendencia
            while len(new_population) < self.parameters.population_size:
                # Selección
                if isinstance(self.selection_operator, TournamentSelection):
                    parents = [
                        self.selection_operator.select(population, self.fitness_evaluator.evaluate)[0]
                        for _ in range(2)
                    ]
                else:
                    parents = self.selection_operator.select(population, self.fitness_evaluator.evaluate)[:2]
                
                # Cruce
                if random.random() < self.parameters.crossover_rate:
                    child1, child2 = self.crossover_operator.crossover(parents[0], parents[1])
                else:
                    child1, child2 = parents[0].copy(), parents[1].copy()
                
                # Mutación
                child1 = self.mutation_operator.mutate(child1, self.parameters.mutation_rate)
                child2 = self.mutation_operator.mutate(child2, self.parameters.mutation_rate)
                
                new_population.extend([child1, child2])
            
            # Recortar población si es necesario
            population = new_population[:self.parameters.population_size]
            
            # Actualizar mutación adaptativa si es el caso
            if isinstance(self.mutation_operator, AdaptiveMutation):
                self.mutation_operator.update_rate(generation, diversity)
        
        # Información de terminación
        termination_info = {
            'final_generation': generation,
            'converged': self.check_convergence(generation),
            'stagnated': self.check_stagnation(generation),
            'evolution_history': self.evolution_history,
            'best_fitness': best_chromosome.fitness
        }
        
        return best_chromosome, termination_info
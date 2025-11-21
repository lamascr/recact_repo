"""
Sistema de Optimización Genética de Inventario

Módulo principal que exporta las clases y funciones principales
"""

from .models import (
    Product,
    InventoryChromosome,
    InventoryGene,
    GeneType,
    OptimizationConstraints,
    OptimizationObjectives
)

from .algorithms import (
    GeneticAlgorithm,
    GeneticParameters,
    TournamentSelection,
    RouletteWheelSelection,
    UniformCrossover,
    SinglePointCrossover,
    MultiPointCrossover,
    GaussianMutation,
    UniformMutation,
    AdaptiveMutation
)

from .fitness import (
    FitnessEvaluator,
    FitnessMetrics
)

from .optimization import (
    GeneticInventoryOptimizer,
    OptimizationResult,
    PurchaseRecommendation
)

from .simulation import (
    GeneticScenarioSimulator,
    ScenarioDefinition,
    SimulationResults
)

from .simulation_utils import (
    ScenarioGenerator,
    MonteCarloSimulation,
    SensitivityAnalyzer,
    MarketCondition
)

__version__ = "1.0.0"
__author__ = "Genetic Stock Optimization System"

__all__ = [
    # Models
    'Product',
    'InventoryChromosome',
    'InventoryGene',
    'GeneType',
    'OptimizationConstraints',
    'OptimizationObjectives',
    'FitnessMetrics',
    
    # Algorithms
    'GeneticAlgorithm',
    'GeneticParameters',
    'TournamentSelection',
    'RouletteWheelSelection',
    'UniformCrossover',
    'SinglePointCrossover',
    'MultiPointCrossover',
    'GaussianMutation',
    'UniformMutation',
    'AdaptiveMutation',
    
    # Fitness
    'FitnessEvaluator',
    
    # Optimization
    'GeneticInventoryOptimizer',
    'OptimizationResult',
    'PurchaseRecommendation',
    
    # Simulation
    'GeneticScenarioSimulator',
    'ScenarioDefinition',
    'SimulationResults',
    
    # Utilities
    'ScenarioGenerator',
    'MonteCarloSimulation',
    'SensitivityAnalyzer',
    'MarketCondition'
]
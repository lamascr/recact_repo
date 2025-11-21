"""
Modelos de datos y cromosomas para algoritmos genéticos de inventario
"""

from dataclasses import dataclass
from typing import List, Dict, Optional, Tuple, Union
from enum import Enum
import numpy as np
from abc import ABC, abstractmethod

class GeneType(Enum):
    """Tipos de genes en el cromosoma de inventario"""
    INVENTORY_LEVEL = "inventory_level"
    REORDER_POINT = "reorder_point"
    SAFETY_STOCK = "safety_stock"
    ORDER_QUANTITY = "order_quantity"
    SUPPLIER = "supplier"

@dataclass
class Product:
    """Modelo de producto con características relevantes"""
    id: str
    name: str
    category: str
    cost_per_unit: float
    holding_cost_rate: float
    demand_rate: float
    lead_time: float
    supplier_cost: float
    storage_space: float
    current_stock: int = 0
    min_stock: int = 0
    max_stock: int = 1000

@dataclass
class InventoryGene:
    """Gen individual del cromosoma de inventario"""
    product_id: str
    gene_type: GeneType
    value: Union[int, float, str]
    bounds: Tuple[Union[int, float], Union[int, float]]
    encoded: str = ""

class InventoryChromosome:
    """Cromosoma que representa una solución de inventario"""
    
    def __init__(self, products: List[Product], genes: Optional[List[InventoryGene]] = None):
        self.products = products
        self.genes = genes or []
        self.fitness = 0.0
        self.fitness_details = {}
        self.generation = 0
        
        # Si no hay genes, crear cromosoma inicial
        if not self.genes:
            self._initialize_genes()
    
    def _initialize_genes(self):
        """Inicializar genes con valores aleatorios dentro de límites"""
        self.genes = []
        
        for product in self.products:
            # Nivel de inventario (entre min_stock y max_stock)
            inventory_level = np.random.randint(
                product.min_stock, 
                product.max_stock + 1
            )
            self.genes.append(InventoryGene(
                product_id=product.id,
                gene_type=GeneType.INVENTORY_LEVEL,
                value=inventory_level,
                bounds=(product.min_stock, product.max_stock)
            ))
            
            # Punto de reorden (entre 10% y 50% del max_stock)
            reorder_point = np.random.randint(
                int(product.max_stock * 0.1),
                int(product.max_stock * 0.5) + 1
            )
            self.genes.append(InventoryGene(
                product_id=product.id,
                gene_type=GeneType.REORDER_POINT,
                value=reorder_point,
                bounds=(product.min_stock, int(product.max_stock * 0.5))
            ))
            
            # Stock de seguridad (entre 5% y 25% del max_stock)
            safety_stock = np.random.randint(
                int(product.max_stock * 0.05),
                int(product.max_stock * 0.25) + 1
            )
            self.genes.append(InventoryGene(
                product_id=product.id,
                gene_type=GeneType.SAFETY_STOCK,
                value=safety_stock,
                bounds=(0, int(product.max_stock * 0.25))
            ))
            
            # Cantidad de pedido (entre 20% y 80% del max_stock)
            order_quantity = np.random.randint(
                int(product.max_stock * 0.2),
                int(product.max_stock * 0.8) + 1
            )
            self.genes.append(InventoryGene(
                product_id=product.id,
                gene_type=GeneType.ORDER_QUANTITY,
                value=order_quantity,
                bounds=(int(product.max_stock * 0.2), int(product.max_stock * 0.8))
            ))
    
    def get_gene(self, product_id: str, gene_type: GeneType) -> Optional[InventoryGene]:
        """Obtener gen específico por producto y tipo"""
        for gene in self.genes:
            if gene.product_id == product_id and gene.gene_type == gene_type:
                return gene
        return None
    
    def set_gene_value(self, product_id: str, gene_type: GeneType, value: Union[int, float]):
        """Establecer valor de un gen específico"""
        gene = self.get_gene(product_id, gene_type)
        if gene:
            # Validar bounds
            min_val, max_val = gene.bounds
            if isinstance(min_val, int) and isinstance(max_val, int):
                value = int(value)
            gene.value = max(min_val, min(max_val, value))
    
    def get_solution_vector(self) -> Dict[str, Dict[str, Union[int, float]]]:
        """Obtener vector de solución completo"""
        solution = {}
        
        for product in self.products:
            product_solution = {}
            for gene_type in GeneType:
                gene = self.get_gene(product.id, gene_type)
                if gene:
                    product_solution[gene_type.value] = gene.value
            solution[product.id] = product_solution
        
        return solution
    
    def copy(self) -> 'InventoryChromosome':
        """Crear copia del cromosoma"""
        new_chromosome = InventoryChromosome(self.products.copy())
        new_chromosome.genes = [InventoryGene(
            product_id=gene.product_id,
            gene_type=gene.gene_type,
            value=gene.value,
            bounds=gene.bounds,
            encoded=gene.encoded
        ) for gene in self.genes]
        new_chromosome.fitness = self.fitness
        new_chromosome.fitness_details = self.fitness_details.copy()
        new_chromosome.generation = self.generation
        return new_chromosome
    
    def __len__(self):
        return len(self.genes)
    
    def __getitem__(self, index):
        return self.genes[index]
    
    def __repr__(self):
        return f"InventoryChromosome(genes={len(self.genes)}, fitness={self.fitness:.4f})"

@dataclass
class OptimizationConstraints:
    """Restricciones para la optimización"""
    max_total_cost: Optional[float] = None
    max_total_space: Optional[float] = None
    min_service_level: float = 0.95
    max_budget: Optional[float] = None
    max_orders_per_day: int = 100
    max_suppliers: int = 10
    lead_time_constraint: float = 7.0

@dataclass
class OptimizationObjectives:
    """Objetivos de optimización multi-objetivo"""
    weights: Dict[str, float]  # pesos para cada objetivo
    minimize_cost: bool = True
    maximize_availability: bool = True
    minimize_space: bool = True
    minimize_stockouts: bool = True
    
    def __post_init__(self):
        # Normalizar pesos
        total_weight = sum(self.weights.values())
        if total_weight > 0:
            self.weights = {k: v/total_weight for k, v in self.weights.items()}
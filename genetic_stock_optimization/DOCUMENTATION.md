# Documentación Completa - Sistema de Optimización Genética de Inventario

## 📋 Índice

1. [Descripción General](#descripción-general)
2. [Arquitectura del Sistema](#arquitectura-del-sistema)
3. [Componentes Principales](#componentes-principales)
4. [Algoritmos Genéticos](#algoritmos-genéticos)
5. [Instalación y Configuración](#instalación-y-configuración)
6. [Uso del Sistema](#uso-del-sistema)
7. [Edge Functions](#edge-functions)
8. [API Reference](#api-reference)
9. [Ejemplos de Uso](#ejemplos-de-uso)
10. [Monitoreo y Analytics](#monitoreo-y-analytics)
11. [Troubleshooting](#troubleshooting)

## Descripción General

El **Sistema de Optimización Genética de Inventario** es una solución avanzada que implementa algoritmos evolutivos para la optimización inteligente de stock. El sistema utiliza técnicas de computación evolutiva para minimizar costos de inventario mientras mantiene niveles óptimos de disponibilidad y servicio.

### 🎯 Objetivos Principales

- **Optimización de Costos**: Minimización automática de costos de inventario total
- **Algoritmos Evolutivos**: Implementación de algoritmos genéticos para reorder points
- **Multi-Objetivo**: Balanceo automático entre costo, disponibilidad y espacio
- **Simulación Avanzada**: Poblaciones genéticas para análisis de escenarios complejos
- **Recomendaciones IA**: Sistema automático de recomendaciones de compra
- **Deployment Escalable**: Edge Functions para procesamiento distribuido

### 🚀 Características Innovadoras

- **Algoritmos Genéticos Adaptativos** con mutación y cruce dinámicos
- **Optimización Multi-Objetivo** con análisis de Pareto
- **Simulación Monte Carlo** para análisis de incertidumbre
- **Requerimientos Automáticos** de compra con análisis de riesgo
- **Analytics en Tiempo Real** de performance del algoritmo
- **APIs RESTful** para integración empresarial

## Arquitectura del Sistema

```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   Frontend UI   │    │  Edge Functions  │    │   Base de Datos │
│                 │    │                  │    │                 │
│ • Dashboard     │◄──►│ • Optimization   │◄──►│ • Resultados    │
│ • Analytics     │    │ • Simulation     │    │ • Configuraciones│
│ • Configuración │    │ • Recommendations│    │ • Logs          │
└─────────────────┘    │ • Analytics      │    └─────────────────┘
                       └──────────────────┘
                              │
                       ┌──────────────────┐
                       │   Python Core    │
                       │                  │
                       │ • Algoritmos GA  │
                       │ • Fitness Eval   │
                       │ • Optimización   │
                       │ • Simulación     │
                       └──────────────────┘
```

### Componentes Principales

#### 1. **Motor de Algoritmos Genéticos** (`src/algorithms.py`)

```python
from genetic_stock_optimization import GeneticAlgorithm, GeneticParameters

# Configurar parámetros genéticos
params = GeneticParameters(
    population_size=50,
    generations=100,
    mutation_rate=0.1,
    crossover_rate=0.8,
    elite_size=5,
    tournament_size=3
)

# Inicializar algoritmo
ga = GeneticAlgorithm(params)
```

**Operadores Genéticos Implementados:**

- **Selección**: Torneo, Ruleta
- **Cruce**: Uniforme, Un punto, Multi-punto
- **Mutación**: Gaussiana, Uniforme, Adaptativa
- **Elitismo**: Preservación de mejores soluciones

#### 2. **Evaluador de Fitness** (`src/fitness.py`)

Sistema multi-objetivo que considera:
- Costo total de inventario
- Nivel de servicio
- Eficiencia de espacio
- Riesgo de stockout
- Retorno de inversión

```python
from genetic_stock_optimization import FitnessEvaluator, OptimizationObjectives

# Configurar objetivos
objectives = OptimizationObjectives(
    weights={'cost': 0.3, 'availability': 0.35, 'space': 0.2, 'service': 0.15},
    minimize_cost=True,
    maximize_availability=True,
    minimize_space=True
)

evaluator = FitnessEvaluator(objectives=objectives)
```

#### 3. **Motor de Optimización** (`src/optimization.py`)

Interfaz principal que combina todos los componentes:

```python
from genetic_stock_optimization import GeneticInventoryOptimizer

optimizer = GeneticInventoryOptimizer()
result = optimizer.optimize_multi_objective(products)
recommendations = optimizer.generate_purchase_recommendations(result, products)
```

#### 4. **Simulador de Escenarios** (`src/simulation.py`)

Análisis de robustez mediante:
- Simulación Monte Carlo
- Escenarios sistemáticos
- Pruebas de estrés
- Análisis de sensibilidad

#### 5. **Utilidades de Simulación** (`src/simulation_utils.py`)

Herramientas auxiliares:
- Generador de escenarios
- Análisis de sensibilidad
- Condiciones de mercado
- Variabilidad estocástica

## Instalación y Configuración

### Prerrequisitos

- Python 3.8+
- Node.js 16+
- npm o yarn
- Cuenta de Supabase
- Git

### Instalación Local

```bash
# Clonar repositorio
git clone <repository-url>
cd genetic_stock_optimization

# Instalar dependencias Python
pip install -r requirements.txt

# Instalar dependencias Node.js para Edge Functions
npm install -g @supabase/cli
supabase init
```

### Configuración de Base de Datos

```bash
# Aplicar migración
supabase db push

# Verificar tablas creadas
supabase db diff
```

### Deployment en Supabase

```bash
# Hacer ejecutable el script de deployment
chmod +x deploy.sh

# Ejecutar deployment completo
./deploy.sh
```

## Uso del Sistema

### Ejemplo Básico

```python
import sys
sys.path.append('/path/to/genetic_stock_optimization')

from src import Product, GeneticInventoryOptimizer

# Crear productos de ejemplo
products = [
    Product(
        id="P001",
        name="Válvula Principal",
        category="Hydraulic",
        cost_per_unit=150.0,
        holding_cost_rate=0.02,
        demand_rate=50,
        lead_time=7,
        supplier_cost=120.0,
        storage_space=2.5,
        current_stock=100,
        min_stock=20,
        max_stock=300
    )
    # ... más productos
]

# Ejecutar optimización
optimizer = GeneticInventoryOptimizer()
result = optimizer.optimize_multi_objective(products, verbose=True)

# Generar recomendaciones
recommendations = optimizer.generate_purchase_recommendations(result, products)

# Mostrar resultados
print(f"Mejor fitness: {result.best_fitness:.4f}")
print(f"Costo total: ${result.metrics['total_cost']:.2f}")
print(f"Nivel de servicio: {result.metrics['service_level']:.2%}")
```

### Optimización Multi-Objetivo

```python
# Configurar pesos para objetivos
weights = {
    'cost': 0.4,           # 40% importancia al costo
    'availability': 0.3,   # 30% importancia a disponibilidad
    'space': 0.2,          # 20% importancia al espacio
    'service': 0.1         # 10% importancia al servicio
}

result = optimizer.optimize_multi_objective(
    products, 
    weights=weights,
    verbose=True
)
```

### Simulación de Escenarios

```python
from src import GeneticScenarioSimulator, ScenarioDefinition

# Definir escenarios
scenarios = [
    ScenarioDefinition(
        name="demand_surge",
        description="Incremento de demanda del 50%",
        parameters={"demand_multiplier": 1.5}
    ),
    ScenarioDefinition(
        name="supply_crisis", 
        description="Crisis de suministro",
        parameters={
            "lead_time_multiplier": 2.5,
            "supplier_reliability": 0.6
        }
    )
]

# Ejecutar simulaciones
simulator = GeneticScenarioSimulator()
simulation_results = simulator.simulate_multiple_scenarios(
    products, 
    scenarios, 
    monte_carlo_runs=100
)
```

## Edge Functions

### 1. Función de Optimización Genética

**Endpoint**: `POST /functions/v1/genetic-optimization`

**Request Body**:
```json
{
    "products": [
        {
            "id": "P001",
            "name": "Producto",
            "category": "Category",
            "cost_per_unit": 100,
            "holding_cost_rate": 0.02,
            "demand_rate": 50,
            "lead_time": 7,
            "supplier_cost": 80,
            "storage_space": 1.0,
            "current_stock": 100,
            "min_stock": 10,
            "max_stock": 500
        }
    ],
    "parameters": {
        "population_size": 50,
        "generations": 100,
        "mutation_rate": 0.1
    }
}
```

**Response**:
```json
{
    "success": true,
    "data": {
        "best_solution": {...},
        "best_fitness": 0.85,
        "execution_time": 3200,
        "convergence_achieved": true,
        "metrics": {...},
        "recommendations": [...]
    }
}
```

### 2. Función de Simulación

**Endpoint**: `POST /functions/v1/genetic-simulation`

### 3. Motor de Recomendaciones

**Endpoint**: `POST /functions/v1/recommendation-engine`

### 4. Analytics de Performance

**Endpoint**: `POST /functions/v1/performance-analytics`

## API Reference

### GeneticInventoryOptimizer

#### `optimize_multi_objective(products, weights=None, verbose=False)`

Optimización multi-objetivo principal.

**Parámetros:**
- `products`: Lista de productos `Product`
- `weights`: Dict con pesos de objetivos (opcional)
- `verbose`: Mostrar progreso (opcional)

**Retorna:**
- `OptimizationResult` con solución y métricas

#### `generate_purchase_recommendations(result, products)`

Genera recomendaciones de compra inteligentes.

**Parámetros:**
- `result`: Resultado de optimización
- `products`: Lista de productos

**Retorna:**
- Lista de `PurchaseRecommendation`

### GeneticScenarioSimulator

#### `simulate_single_scenario(products, scenario, num_runs=10)`

Simula un escenario específico.

#### `simulate_multiple_scenarios(products, scenarios, monte_carlo_runs=100)`

Simula múltiples escenarios con análisis de Monte Carlo.

#### `stress_test_optimization(products, stress_scenarios=None)`

Ejecuta pruebas de estrés del algoritmo genético.

### Product Model

```python
@dataclass
class Product:
    id: str
    name: str
    category: str
    cost_per_unit: float
    holding_cost_rate: float
    demand_rate: float
    lead_time: float
    supplier_cost: float
    storage_space: float
    current_stock: int
    min_stock: int
    max_stock: int
```

## Ejemplos de Uso

### Ejemplo 1: Optimización Básica

```python
#!/usr/bin/env python3
"""
Ejemplo básico de optimización genética
"""

from src import Product, GeneticInventoryOptimizer

def main():
    # Productos de ejemplo
    products = [
        Product(
            id="V001",
            name="Válvula Principal",
            category="Hydraulic",
            cost_per_unit=150.0,
            holding_cost_rate=0.02,
            demand_rate=50,
            lead_time=7,
            supplier_cost=120.0,
            storage_space=2.5,
            current_stock=100,
            min_stock=20,
            max_stock=300
        )
    ]
    
    # Optimizar
    optimizer = GeneticInventoryOptimizer()
    result = optimizer.optimize_multi_objective(products)
    
    # Mostrar resultados
    print(f"✅ Optimización completada")
    print(f"Fitness: {result.best_fitness:.4f}")
    print(f"Costo total: ${result.metrics['total_cost']:.2f}")
    print(f"Servicio: {result.metrics['service_level']:.2%}")

if __name__ == "__main__":
    main()
```

### Ejemplo 2: Simulación Avanzada

```python
#!/usr/bin/env python3
"""
Ejemplo de simulación de escenarios
"""

from src import Product, GeneticScenarioSimulator, ScenarioDefinition

def main():
    products = create_sample_products()
    
    # Definir escenarios críticos
    scenarios = [
        ScenarioDefinition(
            name="economic_crisis",
            description="Crisis económica con reducción de demanda",
            parameters={
                "demand_multiplier": 0.7,
                "cost_increase": 0.25,
                "duration": 180
            }
        ),
        ScenarioDefinition(
            name="supply_chain_disruption",
            description="Disrupción en cadena de suministro",
            parameters={
                "lead_time_multiplier": 3.0,
                "supplier_reliability": 0.5,
                "cost_increase": 0.4
            }
        )
    ]
    
    # Ejecutar simulaciones
    simulator = GeneticScenarioSimulator()
    results = simulator.simulate_multiple_scenarios(
        products, 
        scenarios, 
        monte_carlo_runs=50
    )
    
    # Analizar resultados
    for scenario_name, result in results.items():
        print(f"Escenario: {scenario_name}")
        print(f"Robustez: {result.robustness_score:.3f}")
        print(f"Riesgo: {result.risk_assessment['risk_level']}")

def create_sample_products():
    # ... implementación de productos de ejemplo
    pass
```

### Ejemplo 3: Análisis de Sensibilidad

```python
#!/usr/bin/env python3
"""
Análisis de sensibilidad de parámetros
"""

from src import GeneticScenarioSimulator, Product

def main():
    products = create_products()
    
    # Parámetros a analizar
    parameter_ranges = {
        'population_size': [20, 30, 50, 75, 100],
        'mutation_rate': [0.05, 0.1, 0.15, 0.2, 0.25],
        'generations': [50, 75, 100, 150, 200]
    }
    
    # Ejecutar análisis
    simulator = GeneticScenarioSimulator()
    sensitivity_results = simulator.stress_test_optimization(
        products,
        [{'population_size': parameter_ranges['population_size']}]
    )
    
    # Mostrar resultados
    for param, results in sensitivity_results.items():
        print(f"\nParámetro: {param}")
        for result in results:
            print(f"  {result['parameter_value']}: Fitness {result['fitness']:.4f}")

def create_products():
    # ... implementación de productos
    pass
```

## Monitoreo y Analytics

### Métricas de Performance del Algoritmo

- **Tasa de Convergencia**: Porcentaje de ejecuciones que convergen
- **Tiempo de Ejecución**: Tiempo promedio de optimización
- **Diversidad Poblacional**: Medida de diversidad genética
- **Efectividad de Mutación**: Impacto de la mutación en la convergencia

### Impacto en el Negocio

- **Optimización de Costos**: Porcentaje de ahorro en costos
- **Mejora de Servicio**: Aumento en nivel de servicio
- **Eficiencia Espacial**: Ganancia en uso de espacio
- **Reducción de Stockout**: Disminución en eventos de desabastecimiento

### Sistema de Monitoreo

```javascript
// Endpoint de analytics
POST /functions/v1/performance-analytics

{
    "analysis_type": "performance",
    "time_period": {
        "start_date": "2024-01-01",
        "end_date": "2024-12-31"
    },
    "parameters": {
        "metrics": ["fitness", "execution_time", "convergence_rate"],
        "granularity": "daily"
    }
}
```

## Troubleshooting

### Problemas Comunes

#### 1. Convergencia Lenta

**Síntomas**: El algoritmo tarda muchas generaciones en converger.

**Soluciones**:
- Aumentar tasa de mutación
- Reducir tamaño de población
- Ajustar criterios de convergencia
- Implementar restart strategies

```python
# Configurar para convergencia más rápida
params = GeneticParameters(
    population_size=30,      # Reducir población
    mutation_rate=0.15,      # Aumentar mutación
    generations=200,         # Más generaciones
    convergence_threshold=0.01  # Criterio menos estricto
)
```

#### 2. Baja Diversidad

**Síntomas**: La población converge prematuramente a soluciones subóptimas.

**Soluciones**:
- Aumentar tasa de mutación
- Implementar diversidad forzada
- Usar múltiples poblaciones (islas)
- Ajustar presión de selección

```python
# Configurar para mayor diversidad
optimizer = GeneticInventoryOptimizer(
    algorithm_params={
        'mutation_rate': 0.2,
        'elite_size': 2,        # Menos elitismo
        'tournament_size': 5    # Mayor presión de selección
    }
)
```

#### 3. Problemas de Memoria

**Síntomas**: Error de memoria en poblaciones grandes.

**Soluciones**:
- Reducir tamaño de población
- Implementar evaluación perezosa (lazy evaluation)
- Usar poblaciones paralelas
- Optimizar almacenamiento de cromosomas

#### 4. Configuración de Edge Functions

**Problema**: Edge Functions no responden correctamente.

**Soluciones**:
```bash
# Verificar deployment
supabase functions list

# Ver logs
supabase functions logs genetic-optimization

# Re-deployar función específica
supabase functions deploy genetic-optimization --verify-jwt=false
```

### Logs y Debugging

```python
import logging

# Configurar logging detallado
logging.basicConfig(
    level=logging.DEBUG,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)

# El sistema genera logs detallados automáticamente
optimizer = GeneticInventoryOptimizer()
result = optimizer.optimize_multi_objective(products, verbose=True)
```

### Verificación de Instalación

```bash
# Verificar instalación Python
python -c "import src; print('✅ Instalación correcta')"

# Verificar dependencias
pip install -r requirements.txt

# Ejecutar tests
python -m pytest tests/ -v

# Verificar Edge Functions
supabase functions list
```

### Contacto y Soporte

Para soporte técnico o reportar problemas:

1. **Documentación**: Revisar esta documentación completa
2. **Logs del Sistema**: Verificar logs en `genetic_system_logs`
3. **Base de Datos**: Consultar tablas de resultados y configuración
4. **Edge Functions**: Verificar estado y logs de functions

---

**Versión del Sistema**: 1.0.0  
**Última Actualización**: Noviembre 2024  
**Desarrollado por**: Equipo de Algoritmos Genéticos  
**Licencia**: MIT License
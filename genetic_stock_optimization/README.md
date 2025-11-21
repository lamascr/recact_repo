# Sistema de Optimización Genética de Inventario

## Descripción
Sistema avanzado que implementa algoritmos genéticos para optimización inteligente de stock, minimizando costos mediante algoritmos evolutivos para reorder points y optimización multi-objetivo.

## Características Principales

### 🧬 Algoritmos Genéticos
- Optimización de niveles de inventario minimizando costos
- Algoritmos evolutivos para reorder points
- Optimización multi-objetivo (costo, disponibilidad, espacio)
- Simulación de escenarios con poblaciones genéticas
- Recomendaciones automáticas de compra

### 🎯 Funcionalidades
- **Optimización de Costos**: Minimización automática de costos de inventario
- **Reorder Points Evolutivos**: Algoritmos que evolucionan puntos de reorden óptimos
- **Multi-Objetivo**: Balanceo automático entre costo, disponibilidad y espacio
- **Simulación Avanzada**: Poblaciones genéticas para escenarios complejos
- **Recomendaciones IA**: Sistema automático de recomendaciones de compra

### 📊 Métricas de Rendimiento
- Función fitness multi-dimensional
- Convergencia genética automática
- Análisis de diversidad poblacional
- Optimización Pareto para trade-offs

## Estructura del Proyecto

```
genetic_stock_optimization/
├── src/
│   ├── algorithms/          # Algoritmos genéticos base
│   ├── models/             # Modelos de datos y cromosomas
│   ├── optimization/       # Motor de optimización
│   ├── simulation/         # Simulador de escenarios
│   └── visualization/      # Gráficos y análisis
├── edge_functions/         # Edge Functions para deployment
├── tests/                 # Suite de pruebas
└── docs/                  # Documentación
```

## Tecnologías
- Python para algoritmos genéticos
- Supabase Edge Functions para deployment
- TypeScript para interfaces
- PWA para acceso móvil

## Instalación
```bash
# Instalar dependencias
pip install -r requirements.txt

# Configurar Supabase
supabase init

# Deploy Edge Functions
supabase functions deploy genetic-optimization
```

## Uso
```python
from genetic_stock_optimization import GeneticOptimizer

# Inicializar optimizador
optimizer = GeneticOptimizer()

# Ejecutar optimización
results = optimizer.optimize_multi_objective(
    products=products_data,
    constraints=constraints,
    objectives=['cost', 'availability', 'space']
)

# Generar recomendaciones
recommendations = optimizer.generate_purchase_recommendations(results)
```

## Autor
Sistema desarrollado con algoritmos genéticos avanzados para optimización de inventario empresarial.
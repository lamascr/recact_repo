"""
Ejemplo de uso del sistema de optimización genética de inventario
"""

import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from src import (
    Product,
    OptimizationConstraints,
    OptimizationObjectives,
    GeneticInventoryOptimizer,
    GeneticScenarioSimulator,
    ScenarioDefinition,
    ScenarioGenerator
)

def create_sample_products():
    """Crear productos de ejemplo para demostración"""
    products = [
        Product(
            id="P001",
            name="Valvula Principal",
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
        ),
        Product(
            id="P002",
            name="Sensor de Presion",
            category="Electronic",
            cost_per_unit=85.0,
            holding_cost_rate=0.025,
            demand_rate=75,
            lead_time=10,
            supplier_cost=70.0,
            storage_space=1.0,
            current_stock=150,
            min_stock=30,
            max_stock=400
        ),
        Product(
            id="P003",
            name="Bomba Hidraulica",
            category="Mechanical",
            cost_per_unit=320.0,
            holding_cost_rate=0.018,
            demand_rate=25,
            lead_time=14,
            supplier_cost=280.0,
            storage_space=5.0,
            current_stock=50,
            min_stock=10,
            max_stock=150
        ),
        Product(
            id="P004",
            name="Filtro de Aceite",
            category="Consumable",
            cost_per_unit=25.0,
            holding_cost_rate=0.03,
            demand_rate=200,
            lead_time=3,
            supplier_cost=20.0,
            storage_space=0.5,
            current_stock=500,
            min_stock=100,
            max_stock=1000
        ),
        Product(
            id="P005",
            name="Actuador Neumatico",
            category="Pneumatic",
            cost_per_unit=180.0,
            holding_cost_rate=0.02,
            demand_rate=40,
            lead_time=8,
            supplier_cost=160.0,
            storage_space=3.0,
            current_stock=80,
            min_stock=15,
            max_stock=200
        ),
        Product(
            id="P006",
            name="Manometro Digital",
            category="Measurement",
            cost_per_unit=95.0,
            holding_cost_rate=0.022,
            demand_rate=60,
            lead_time=5,
            supplier_cost=80.0,
            storage_space=1.2,
            current_stock=120,
            min_stock=25,
            max_stock=300
        ),
        Product(
            id="P007",
            name="Tubería Reforzada",
            category="Structural",
            cost_per_unit=45.0,
            holding_cost_rate=0.015,
            demand_rate=30,
            lead_time=12,
            supplier_cost=38.0,
            storage_space=4.0,
            current_stock=60,
            min_stock=15,
            max_stock=180
        ),
        Product(
            id="P008",
            name="Conector Rapido",
            category="Fastening",
            cost_per_unit=12.0,
            holding_cost_rate=0.035,
            demand_rate=300,
            lead_time=2,
            supplier_cost=10.0,
            storage_space=0.2,
            current_stock=800,
            min_stock=200,
            max_stock=1500
        )
    ]
    
    return products

def demo_single_objective_optimization():
    """Demostración de optimización mono-objetivo"""
    print("\n" + "="*60)
    print("DEMO: OPTIMIZACIÓN MONO-OBJETIVO")
    print("="*60)
    
    # Crear productos
    products = create_sample_products()
    
    # Configurar optimizador
    optimizer = GeneticInventoryOptimizer(
        algorithm_params={
            'population_size': 30,
            'generations': 50,
            'mutation_rate': 0.1
        }
    )
    
    # Optimizar por costo
    print("\n--- Optimización por Costo ---")
    cost_result = optimizer.optimize_single_objective(
        products, 
        objective='cost',
        verbose=True
    )
    
    print(f"\nResultado:")
    print(f"- Fitness: {cost_result.best_fitness:.4f}")
    print(f"- Costo total: ${cost_result.metrics['total_cost']:.2f}")
    print(f"- Nivel de servicio: {cost_result.metrics['service_level']:.2%}")
    
    # Optimizar por disponibilidad
    print("\n--- Optimización por Disponibilidad ---")
    availability_result = optimizer.optimize_single_objective(
        products,
        objective='availability',
        verbose=True
    )
    
    print(f"\nResultado:")
    print(f"- Fitness: {availability_result.best_fitness:.4f}")
    print(f"- Costo total: ${availability_result.metrics['total_cost']:.2f}")
    print(f"- Nivel de servicio: {availability_result.metrics['service_level']:.2%}")
    
    return cost_result, availability_result

def demo_multi_objective_optimization():
    """Demostración de optimización multi-objetivo"""
    print("\n" + "="*60)
    print("DEMO: OPTIMIZACIÓN MULTI-OBJETIVO")
    print("="*60)
    
    products = create_sample_products()
    
    # Configurar objetivos con diferentes pesos
    objectives_config = {
        'balanced': {
            'weights': {'cost': 0.25, 'availability': 0.35, 'space': 0.2, 'service': 0.2}
        },
        'cost_focused': {
            'weights': {'cost': 0.5, 'availability': 0.2, 'space': 0.15, 'service': 0.15}
        },
        'service_focused': {
            'weights': {'cost': 0.2, 'availability': 0.4, 'space': 0.1, 'service': 0.3}
        }
    }
    
    results = {}
    
    for strategy_name, config in objectives_config.items():
        print(f"\n--- Estrategia: {strategy_name.replace('_', ' ').title()} ---")
        
        optimizer = GeneticInventoryOptimizer(
            objectives=OptimizationObjectives(**config),
            algorithm_params={
                'population_size': 40,
                'generations': 60
            }
        )
        
        result = optimizer.optimize_multi_objective(
            products,
            weights=config['weights'],
            verbose=True
        )
        
        results[strategy_name] = result
        
        print(f"\nResultado:")
        print(f"- Fitness: {result.best_fitness:.4f}")
        print(f"- Costo total: ${result.metrics['total_cost']:.2f}")
        print(f"- Nivel de servicio: {result.metrics['service_level']:.2%}")
        print(f"- Espacio total: {result.metrics['total_space']:.1f} m³")
    
    return results

def demo_purchase_recommendations():
    """Demostración de recomendaciones de compra"""
    print("\n" + "="*60)
    print("DEMO: RECOMENDACIONES DE COMPRA")
    print("="*60)
    
    products = create_sample_products()
    
    # Crear stock actual más crítico para generar recomendaciones
    critical_products = []
    for product in products:
        critical_product = Product(
            id=product.id,
            name=product.name,
            category=product.category,
            cost_per_unit=product.cost_per_unit,
            holding_cost_rate=product.holding_cost_rate,
            demand_rate=product.demand_rate,
            lead_time=product.lead_time,
            supplier_cost=product.supplier_cost,
            storage_space=product.storage_space,
            current_stock=max(5, int(product.current_stock * 0.1)),  # 10% del stock actual
            min_stock=product.min_stock,
            max_stock=product.max_stock
        )
        critical_products.append(critical_product)
    
    optimizer = GeneticInventoryOptimizer()
    result = optimizer.optimize_multi_objective(critical_products, verbose=False)
    
    recommendations = optimizer.generate_purchase_recommendations(result, critical_products)
    
    print(f"\nGeneradas {len(recommendations)} recomendaciones de compra:")
    print("-" * 50)
    
    for i, rec in enumerate(recommendations, 1):
        urgency_symbol = {"high": "🔴", "medium": "🟡", "low": "🟢"}[rec.urgency_level]
        print(f"\n{i}. {urgency_symbol} {rec.product_name}")
        print(f"   Stock actual: {rec.current_stock}")
        print(f"   Punto de reorden: {rec.reorder_point}")
        print(f"   Recomendación: Pedir {rec.recommended_order} unidades")
        print(f"   Urgencia: {rec.urgency_level.upper()}")
        print(f"   Impacto de costo: ${rec.cost_impact:.2f}")
        print(f"   Razón: {rec.reason}")
    
    return recommendations

def demo_scenario_simulation():
    """Demostración de simulación de escenarios"""
    print("\n" + "="*60)
    print("DEMO: SIMULACIÓN DE ESCENARIOS")
    print("="*60)
    
    products = create_sample_products()
    
    # Crear simulador
    simulator = GeneticScenarioSimulator()
    
    # Escenarios específicos para probar
    test_scenarios = [
        ScenarioDefinition(
            name="demand_surge_50",
            description="Incremento de demanda del 50%",
            parameters={
                "demand_multiplier": 1.5,
                "duration": 30
            }
        ),
        ScenarioDefinition(
            name="supply_crisis",
            description="Crisis de suministro",
            parameters={
                "lead_time_multiplier": 2.5,
                "supplier_reliability": 0.6,
                "cost_increase": 0.2
            }
        ),
        ScenarioDefinition(
            name="budget_cuts",
            description="Recortes presupuestarios",
            parameters={
                "budget_constraint": 0.7,
                "max_space_reduction": 0.2
            }
        )
    ]
    
    simulation_results = {}
    
    for scenario in test_scenarios:
        print(f"\n--- Simulando: {scenario.description} ---")
        
        result = simulator.simulate_single_scenario(
            products,
            scenario,
            num_runs=10,
            parallel_execution=True
        )
        
        simulation_results[scenario.name] = result
        
        print(f"Robustez: {result.robustness_score:.3f}")
        print(f"Score de riesgo: {result.risk_assessment.get('overall_risk_score', 0):.3f}")
        print(f"Recomendaciones generadas: {len(result.recommendations)}")
    
    return simulation_results

def demo_stress_testing():
    """Demostración de pruebas de estrés"""
    print("\n" + "="*60)
    print("DEMO: PRUEBAS DE ESTRÉS")
    print("="*60)
    
    products = create_sample_products()
    
    # Definir escenarios de estrés
    stress_scenarios = {
        'population_sizes': {
            'population_size': [10, 20, 30, 50, 100]
        },
        'mutation_rates': {
            'mutation_rate': [0.01, 0.05, 0.1, 0.15, 0.2, 0.3]
        },
        'generations': {
            'generations': [20, 50, 100, 150, 200]
        }
    }
    
    simulator = GeneticScenarioSimulator()
    
    for scenario_name, parameters in stress_scenarios.items():
        print(f"\n--- Testing: {scenario_name.replace('_', ' ').title()} ---")
        
        stress_result = simulator.stress_test_optimization(
            products,
            [parameters]
        )
        
        optimal_params = stress_result['optimal_parameters']
        sensitivity = stress_result['sensitivity_analysis']
        
        print("Parámetros óptimos encontrados:")
        for param, info in optimal_params.items():
            print(f"  {param}: {info['value']} (fitness: {info['fitness']:.4f})")
        
        print("\nAnálisis de sensibilidad:")
        for param, info in sensitivity.items():
            print(f"  {param}:")
            print(f"    Sensibilidad fitness: {info['fitness_sensitivity']:.3f}")
            print(f"    Correlación: {info['fitness_correlation']:.3f}")

def main():
    """Función principal que ejecuta todas las demostraciones"""
    print("🚀 SISTEMA DE OPTIMIZACIÓN GENÉTICA DE INVENTARIO")
    print("=" * 60)
    print("Demostración completa de funcionalidades")
    
    try:
        # Demo 1: Optimización mono-objetivo
        cost_result, availability_result = demo_single_objective_optimization()
        
        # Demo 2: Optimización multi-objetivo
        multi_results = demo_multi_objective_optimization()
        
        # Demo 3: Recomendaciones de compra
        recommendations = demo_purchase_recommendations()
        
        # Demo 4: Simulación de escenarios
        scenario_results = demo_scenario_simulation()
        
        # Demo 5: Pruebas de estrés
        demo_stress_testing()
        
        print("\n" + "="*60)
        print("✅ DEMOSTRACIÓN COMPLETADA EXITOSAMENTE")
        print("="*60)
        
        # Resumen final
        print("\n📊 RESUMEN DE RESULTADOS:")
        print(f"- Optimizaciones mono-objetivo: 2")
        print(f"- Optimizaciones multi-objetivo: {len(multi_results)}")
        print(f"- Recomendaciones de compra generadas: {len(recommendations)}")
        print(f"- Escenarios simulados: {len(scenario_results)}")
        
        print(f"\n🏆 MEJORES RESULTADOS:")
        if cost_result:
            print(f"- Mejor costo: ${cost_result.metrics['total_cost']:.2f}")
            print(f"- Mejor disponibilidad: {availability_result.metrics['service_level']:.2%}")
        
        # Recomendaciones urgentes
        urgent_recs = [r for r in recommendations if r.urgency_level == 'high']
        if urgent_recs:
            print(f"\n🚨 RECOMENDACIONES URGENTES ({len(urgent_recs)}):")
            for rec in urgent_recs[:3]:  # Mostrar solo las primeras 3
                print(f"  - {rec.product_name}: Pedir {rec.recommended_order} unidades")
        
        print("\n✨ Sistema listo para deployment en Edge Functions")
        
    except Exception as e:
        print(f"\n❌ Error durante la demostración: {e}")
        import traceback
        traceback.print_exc()
        return False
    
    return True

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
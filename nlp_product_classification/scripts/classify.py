"""
Script para clasificar productos usando el sistema NLP entrenado
"""

import json
import argparse
import sys
from pathlib import Path
from typing import Dict, Any

# Agregar el directorio src al path
sys.path.append(str(Path(__file__).parent / "src"))

from nlp_classification import ProductClassificationSystem
from config.config import Config

def load_test_data(data_path: str) -> list:
    """Cargar datos de prueba desde archivo JSON"""
    
    with open(data_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    return data

def format_classification_result(result) -> str:
    """Formatear resultado de clasificación para mostrar"""
    
    output = []
    output.append(f"=== RESULTADO DE CLASIFICACIÓN ===")
    output.append(f"ID del Producto: {result.product_id}")
    output.append(f"Tiempo de Procesamiento: {result.processing_time:.3f}s")
    output.append(f"Confianza General: {result.confidence_score:.2f}")
    
    if result.error_message:
        output.append(f"ERROR: {result.error_message}")
        return "\n".join(output)
    
    # Información de entrada
    input_data = result.input_data
    output.append(f"\n--- DATOS DE ENTRADA ---")
    output.append(f"Nombre: {input_data.get('name', 'N/A')}")
    output.append(f"Descripción: {input_data.get('description', 'N/A')}")
    output.append(f"Categoría Original: {input_data.get('category', 'N/A')}")
    
    # Clasificación
    if result.classification:
        classification = result.classification
        output.append(f"\n--- CLASIFICACIÓN SEMÁNTICA ---")
        output.append(f"Categoría Predicha: {classification.predicted_category}")
        output.append(f"Confianza: {classification.confidence:.2f}")
        output.append(f"Ruta Jerárquica: {' > '.join(classification.hierarchical_path)}")
        
        if classification.all_probabilities:
            output.append(f"Probabilidades:")
            for cat, prob in sorted(classification.all_probabilities.items(), key=lambda x: x[1], reverse=True)[:5]:
                output.append(f"  {cat}: {prob:.2f}")
    
    # Características extraídas
    if result.extracted_features:
        features = result.extracted_features
        output.append(f"\n--- CARACTERÍSTICAS EXTRAÍDAS ---")
        
        if features.material:
            output.append(f"Material: {features.material.value} {features.material.unit} (conf: {features.material.confidence:.2f})")
        
        if features.pressure:
            output.append(f"Presión: {features.pressure.value} {features.pressure.unit} (conf: {features.pressure.confidence:.2f})")
        
        if features.temperature:
            output.append(f"Temperatura: {features.temperature.value} {features.temperature.unit} (conf: {features.temperature.confidence:.2f})")
        
        if features.dimensions:
            output.append(f"Dimensiones:")
            for dim in features.dimensions:
                output.append(f"  {dim.value} {dim.unit} (conf: {dim.confidence:.2f})")
        
        if features.materials:
            output.append(f"Materiales Identificados: {', '.join(features.materials)}")
        
        if features.standards:
            output.append(f"Estándares: {', '.join(features.standards)}")
        
        if features.product_types:
            output.append(f"Tipos de Producto: {', '.join(features.product_types)}")
    
    # Metadatos generados
    if result.metadata:
        metadata = result.metadata
        output.append(f"\n--- METADATOS GENERADOS ---")
        
        if metadata.auto_tags:
            output.append(f"Tags Automáticos: {', '.join(metadata.auto_tags)}")
        
        if metadata.categories:
            output.append(f"Categorías Inferidas:")
            for cat, conf in sorted(metadata.categories.items(), key=lambda x: x[1], reverse=True)[:5]:
                output.append(f"  {cat}: {conf:.2f}")
        
        if metadata.application_areas:
            output.append(f"Áreas de Aplicación: {', '.join(metadata.application_areas)}")
        
        if metadata.compliance_info.get('standards'):
            output.append(f"Cumplimiento - Estándares: {', '.join(metadata.compliance_info['standards'])}")
        
        if metadata.compliance_info.get('certifications'):
            output.append(f"Cumplimiento - Certificaciones: {', '.join(metadata.compliance_info['certifications'])}")
    
    # Productos similares
    if result.similar_products:
        output.append(f"\n--- PRODUCTOS SIMILARES ---")
        for i, similar in enumerate(result.similar_products[:5], 1):
            output.append(f"{i}. ID: {similar.product_id}, Similitud: {similar.similarity_score:.2f}")
    
    return "\n".join(output)

def create_test_samples(output_path: str):
    """Crear muestras de prueba"""
    
    test_samples = [
        {
            "id": "test_001",
            "name": "Válvula Mariposa Acero Inoxidable 4 pulgadas",
            "description": "Válvula de mariposa de acero inoxidable 316, tamaño 4 pulgadas (DN100), presión de trabajo 16 bar, temperatura -20°C a 200°C. Actuador manual con volante. Aplicación: agua, vapor, aire.",
            "category": "Válvulas",
            "manufacturer": "ValveCorp"
        },
        {
            "id": "test_002",
            "name": "Sensor de Presión Diferencial",
            "description": "Transmisor de presión diferencial para medición de flujo, rango 0-100 mbar, precisión 0.1%, salida 4-20mA, alimentación 24VDC, conexión 1/4 NPT.",
            "category": "Sensores",
            "manufacturer": "PressureSensor Inc"
        },
        {
            "id": "test_003",
            "name": "Bomba Sumergible 3 HP",
            "description": "Bomba sumergible para agua limpia, potencia 3 HP, caudal 20 m³/h, altura 25 m, voltaje 220V monofásico, protección IP68.",
            "category": "Bombas",
            "manufacturer": "SubPump Corp"
        },
        {
            "id": "test_004",
            "name": "Filtro de Aire Compresor",
            "description": "Filtro de aire para compresores industriales, caudal 1000 m³/h, filtrado 1 micrón, diferencial de presión máximo 0.5 bar, корпус de aluminio.",
            "category": "Filtros",
            "manufacturer": "AirFilter Tech"
        },
        {
            "id": "test_005",
            "name": "Válvula Globo Bronce 1/2 pulgada",
            "description": "Válvula globo de bronce 1/2 pulgada, presión máxima 10 bar, temperatura máxima 120°C, vástago ascendente, volante manual.",
            "category": "Válvulas",
            "manufacturer": "BronzeValve Ltd"
        }
    ]
    
    with open(output_path, 'w', encoding='utf-8') as f:
        json.dump(test_samples, f, indent=2, ensure_ascii=False)
    
    print(f"Muestras de prueba creadas en {output_path}")

def interactive_mode(classification_system: ProductClassificationSystem):
    """Modo interactivo para clasificar productos"""
    
    print("\n=== MODO INTERACTIVO ===")
    print("Ingresa datos de productos para clasificar (escribe 'salir' para terminar)")
    print("Formato: nombre | descripción | categoría (opcional)")
    print()
    
    while True:
        try:
            user_input = input("Producto: ").strip()
            
            if user_input.lower() in ['salir', 'exit', 'quit']:
                break
            
            # Parsear entrada
            parts = [p.strip() for p in user_input.split('|')]
            
            if len(parts) < 2:
                print("Error: Formato debe ser 'nombre | descripción | categoría (opcional)'")
                continue
            
            product_data = {
                "id": f"interactive_{len(user_input)}",
                "name": parts[0],
                "description": parts[1],
                "category": parts[2] if len(parts) > 2 else "General"
            }
            
            # Clasificar
            result = classification_system.classify_product(product_data)
            
            # Mostrar resultado
            print("\n" + "="*50)
            print(format_classification_result(result))
            print("="*50 + "\n")
        
        except KeyboardInterrupt:
            print("\nSaliendo del modo interactivo...")
            break
        except Exception as e:
            print(f"Error: {e}")

def main():
    parser = argparse.ArgumentParser(description="Clasificar productos con sistema NLP")
    parser.add_argument("--model", type=str, default="./models", help="Directorio con modelos entrenados")
    parser.add_argument("--data", type=str, help="Archivo con productos a clasificar")
    parser.add_argument("--config", type=str, help="Archivo de configuración")
    parser.add_argument("--output", type=str, help="Archivo de salida para resultados")
    parser.add_argument("--create-samples", action="store_true", help="Crear muestras de prueba")
    parser.add_argument("--sample-output", type=str, default="./data/test_samples.json",
                       help="Archivo para muestras de prueba")
    parser.add_argument("--interactive", action="store_true", help="Modo interactivo")
    parser.add_argument("--no-similar", action="store_true", help="No buscar productos similares")
    parser.add_argument("--no-metadata", action="store_true", help="No generar metadatos")
    
    args = parser.parse_args()
    
    # Crear muestras de prueba si se solicita
    if args.create_samples:
        create_test_samples(args.sample_output)
        print(f"Ejecuta clasificación con: python classify.py --data {args.sample_output}")
        return
    
    # Cargar configuración
    config = Config()
    if args.config and Path(args.config).exists():
        config = Config(args.config)
    
    # Inicializar sistema
    print("Inicializando sistema de clasificación NLP...")
    classification_system = ProductClassificationSystem(config)
    
    try:
        classification_system.initialize()
    except Exception as e:
        print(f"Error inicializando sistema: {e}")
        print("¿Has entrenado el sistema primero? Usa: python train.py --create-sample && python train.py --data data/sample_training_data.json")
        return
    
    # Modo interactivo
    if args.interactive:
        interactive_mode(classification_system)
        return
    
    # Validar datos de entrada
    if not args.data:
        print("Error: Especifica un archivo de productos con --data")
        print("Usa --create-samples para generar muestras de prueba")
        print("Usa --interactive para modo interactivo")
        return
    
    if not Path(args.data).exists():
        print(f"Error: Archivo {args.data} no existe")
        return
    
    # Cargar datos
    print(f"Cargando datos desde {args.data}...")
    products_data = load_test_data(args.data)
    print(f"Cargados {len(products_data)} productos")
    
    # Clasificar productos
    print("Iniciando clasificación...")
    results = classification_system.classify_batch(
        products_data,
        find_similar=not args.no_similar,
        include_metadata=not args.no_metadata
    )
    
    # Mostrar resultados individuales
    for result in results:
        print("\n" + "="*60)
        print(format_classification_result(result))
        print("="*60)
    
    # Resumen
    successful = sum(1 for r in results if r.error_message is None)
    avg_confidence = sum(r.confidence_score for r in results if r.error_message is None) / successful if successful > 0 else 0
    avg_time = sum(r.processing_time for r in results) / len(results)
    
    print(f"\n=== RESUMEN ===")
    print(f"Productos procesados: {len(results)}")
    print(f"Clasificaciones exitosas: {successful}")
    print(f"Confianza promedio: {avg_confidence:.2f}")
    print(f"Tiempo promedio: {avg_time:.3f}s")
    
    # Guardar resultados si se especifica archivo de salida
    if args.output:
        classification_system.export_results(results, args.output, ['json', 'csv'])
        print(f"Resultados guardados en {args.output}")

if __name__ == "__main__":
    main()

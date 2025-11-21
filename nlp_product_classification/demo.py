#!/usr/bin/env python3
"""
Demostración completa del Sistema NLP de Clasificación de Productos Industriales

Este script demuestra todas las funcionalidades del sistema:
1. Procesamiento de texto técnico
2. Extracción de características
3. Clasificación semántica
4. Fuzzy matching
5. Generación de metadatos
6. Clustering de productos
"""

import json
import time
import sys
from pathlib import Path

# Agregar el directorio src al path
sys.path.append(str(Path(__file__).parent / "src"))

# Importar el sistema principal
from nlp_classification import ProductClassificationSystem
from config.config import Config

def create_demo_data():
    """Crear datos de demostración"""
    
    # Productos de entrenamiento
    training_data = [
        {
            "id": "train_001",
            "name": "Válvula de Compuerta Acero Inoxidable 2 pulgadas",
            "description": "Válvula de compuerta de acero inoxidable 316, presión máxima 150 PSI, temperatura -20°C a 200°C. Rosca NPT 2 pulgadas. Aplicación: agua, vapor, químicos.",
            "category": "Válvulas",
            "subcategory": "Compuerta",
            "materials": ["acero inoxidable 316"],
            "specifications": {
                "pressure": "150 PSI",
                "temperature": "-20°C a 200°C",
                "size": "2 pulgadas",
                "connection": "NPT"
            },
            "standards": ["API 600", "ASME B16.5"],
            "manufacturer": "ValveCorp"
        },
        {
            "id": "train_002",
            "name": "Bomba Centrífuga Horizontal 5 HP",
            "description": "Bomba centrífuga horizontal de 5 HP, caudal 50 m³/h, altura 30 m, motor eléctrico AC 220V. Material: hierro fundido.",
            "category": "Bombas",
            "subcategory": "Centrífuga",
            "materials": ["hierro fundido"],
            "specifications": {
                "power": "5 HP",
                "flow": "50 m³/h",
                "head": "30 m",
                "voltage": "220V AC"
            },
            "standards": ["ISO 2858"],
            "manufacturer": "PumpTech"
        },
        {
            "id": "train_003",
            "name": "Sensor de Temperatura RTD PT100",
            "description": "Sensor de temperatura RTD PT100, rango -50°C a 300°C, precisión ±0.1°C, conexión 1/2 NPT, acero inoxidable 316.",
            "category": "Sensores",
            "subcategory": "Temperatura",
            "materials": ["acero inoxidable 316"],
            "specifications": {
                "type": "RTD PT100",
                "range": "-50°C a 300°C",
                "accuracy": "±0.1°C",
                "connection": "1/2 NPT"
            },
            "standards": ["IEC 60751"],
            "manufacturer": "SensorCorp"
        }
    ]
    
    # Productos para testing y demostración
    demo_products = [
        {
            "id": "demo_001",
            "name": "Válvula Mariposa Acero Inoxidable 4 pulgadas",
            "description": "Válvula de mariposa de acero inoxidable 316, tamaño 4 pulgadas (DN100), presión de trabajo 16 bar, temperatura -20°C a 200°C. Actuador manual con volante.",
            "category": "Válvulas",
            "manufacturer": "ValveCorp"
        },
        {
            "id": "demo_002",
            "name": "Sensor de Presión Diferencial",
            "description": "Transmisor de presión diferencial para medición de flujo, rango 0-100 mbar, precisión 0.1%, salida 4-20mA, alimentación 24VDC, conexión 1/4 NPT.",
            "category": "Sensores",
            "manufacturer": "PressureSensor Inc"
        },
        {
            "id": "demo_003",
            "name": "Bomba Sumergible 3 HP",
            "description": "Bomba sumergible para agua limpia, potencia 3 HP, caudal 20 m³/h, altura 25 m, voltaje 220V monofásico, protección IP68.",
            "category": "Bombas",
            "manufacturer": "SubPump Corp"
        },
        {
            "id": "demo_004",
            "name": "Válvula de Bola PVC 1/2 pulgada",
            "description": "Válvula de bola de PVC 1/2 pulgada, presión máxima 16 bar, temperatura máxima 60°C, conexión roscada.",
            "category": "Válvulas",
            "manufacturer": "PlasticValve"
        },
        {
            "id": "demo_005",
            "name": "Motor Eléctrico Trifásico 10 kW",
            "description": "Motor eléctrico trifásico de 10 kW, 1500 RPM, protección IP55, voltaje 380V, eficiencia IE3.",
            "category": "Motores",
            "manufacturer": "ElectricMotor Corp"
        }
    ]
    
    return training_data, demo_products

def demonstrate_text_processing(text_processor):
    """Demostrar procesamiento de texto"""
    
    print("\n" + "="*60)
    print("1. PROCESAMIENTO DE TEXTO TÉCNICO")
    print("="*60)
    
    sample_texts = [
        "Válvula de compuerta de acero inoxidable 316, presión máxima 150 PSI, temperatura -20°C a 200°C",
        "Bomba centrífuga horizontal de 5 HP, caudal 50 m³/h, altura 30 m, motor eléctrico AC 220V",
        "Sensor RTD PT100 rango -50°C a 300°C, precisión ±0.1°C, conexión 1/2 NPT"
    ]
    
    for i, text in enumerate(sample_texts, 1):
        print(f"\n--- Ejemplo {i} ---")
        print(f"Texto original: {text}")
        
        result = text_processor.process_text(text)
        print(f"Texto limpio: {result.cleaned_text}")
        print(f"Términos técnicos: {result.technical_terms}")
        print(f"Entidades extraídas: {len(result.entities)}")
        print(f"Confianza: {result.confidence_score:.2f}")

def demonstrate_feature_extraction(feature_extractor):
    """Demostrar extracción de características"""
    
    print("\n" + "="*60)
    print("2. EXTRACCIÓN DE CARACTERÍSTICAS CLAVE")
    print("="*60)
    
    sample_texts = [
        "Válvula de acero inoxidable 316, presión 150 PSI, temperatura -20°C a 200°C, tamaño 2 pulgadas",
        "Bomba de hierro fundido, potencia 5 HP, caudal 50 m³/h, voltaje 220V AC",
        "Sensor de titanio, rango temperatura -50°C a 300°C, presión máxima 100 bar"
    ]
    
    for i, text in enumerate(sample_texts, 1):
        print(f"\n--- Producto {i} ---")
        print(f"Descripción: {text}")
        
        features = feature_extractor.extract_features(text)
        
        if features.material:
            print(f"Material: {features.material.value} {features.material.unit} (conf: {features.material.confidence:.2f})")
        
        if features.pressure:
            print(f"Presión: {features.pressure.value} {features.pressure.unit} (conf: {features.pressure.confidence:.2f})")
        
        if features.temperature:
            print(f"Temperatura: {features.temperature.value} {features.temperature.unit} (conf: {features.temperature.confidence:.2f})")
        
        if features.dimensions:
            print(f"Dimensiones:")
            for dim in features.dimensions:
                print(f"  - {dim.value} {dim.unit} (conf: {dim.confidence:.2f})")
        
        print(f"Materiales identificados: {features.materials}")
        print(f"Estándares: {features.standards}")
        print(f"Tipos de producto: {features.product_types}")
        print(f"Confianza general: {features.overall_confidence:.2f}")

def demonstrate_metadata_generation(metadata_generator):
    """Demostrar generación de metadatos"""
    
    print("\n" + "="*60)
    print("5. GENERACIÓN AUTOMÁTICA DE METADATOS")
    print("="*60)
    
    sample_product = {
        "id": "meta_demo_001",
        "name": "Válvula de Compuerta Acero Inoxidable 2 pulgadas",
        "description": "Válvula de compuerta de acero inoxidable 316, presión máxima 150 PSI, temperatura -20°C a 200°C. Rosca NPT 2 pulgadas. Aplicación: agua, vapor, químicos.",
        "category": "Válvulas",
        "materials": ["acero inoxidable 316"],
        "specifications": {
            "pressure": "150 PSI",
            "temperature": "-20°C a 200°C",
            "size": "2 pulgadas",
            "connection": "NPT"
        },
        "standards": ["API 600", "ASME B16.5"],
        "manufacturer": "ValveCorp"
    }
    
    print(f"Producto: {sample_product['name']}")
    
    metadata = metadata_generator.generate_metadata(sample_product)
    
    print(f"\nTags automáticos generados: {metadata.auto_tags}")
    print(f"Categorías inferidas: {list(metadata.categories.keys())}")
    print(f"Áreas de aplicación: {metadata.application_areas}")
    print(f"Cumplimiento - Estándares: {metadata.compliance_info.get('standards', [])}")
    print(f"Cumplimiento - Certificaciones: {metadata.compliance_info.get('certifications', [])}")
    
    if metadata.compatibility_info:
        print(f"Información de compatibilidad:")
        for material, info in metadata.compatibility_info.items():
            print(f"  {material}:")
            print(f"    - Fluidos compatibles: {info.get('fluids', [])}")
            print(f"    - Rango temperatura: {info.get('temperature_range', {})}")
            print(f"    - Rango presión: {info.get('pressure_range', {})}")
    
    print(f"Confianza de generación: {metadata.generation_confidence:.2f}")

def demonstrate_full_classification(classification_system, demo_products):
    """Demostrar clasificación completa"""
    
    print("\n" + "="*60)
    print("6. CLASIFICACIÓN COMPLETA DE PRODUCTOS")
    print("="*60)
    
    for i, product in enumerate(demo_products, 1):
        print(f"\n--- Producto {i} ---")
        print(f"Nombre: {product['name']}")
        print(f"Descripción: {product['description']}")
        
        # Clasificar producto
        result = classification_system.classify_product(product)
        
        print(f"\nResultados:")
        print(f"Categoría predicha: {result.classification.predicted_category}")
        print(f"Confianza: {result.confidence_score:.2f}")
        print(f"Tiempo procesamiento: {result.processing_time:.3f}s")
        
        # Características extraídas
        if result.extracted_features.materials:
            print(f"Materiales: {', '.join(result.extracted_features.materials)}")
        
        # Metadatos generados
        if result.metadata and result.metadata.auto_tags:
            print(f"Tags: {', '.join(result.metadata.auto_tags[:5])}")
        
        # Productos similares
        if result.similar_products:
            print(f"Productos similares encontrados: {len(result.similar_products)}")

def demonstrate_fuzzy_matching(fuzzy_matcher):
    """Demostrar fuzzy matching"""
    
    print("\n" + "="*60)
    print("4. FUZZY MATCHING - PRODUCTOS SIMILARES")
    print("="*60)
    
    target_product = {
        "id": "target_001",
        "name": "Válvula de Compuerta Acero Inoxidable 3 pulgadas",
        "description": "Válvula de compuerta de acero inoxidable 316, presión máxima 150 PSI, temperatura -20°C a 200°C. Rosca NPT 3 pulgadas.",
        "category": "Válvulas",
        "materials": ["acero inoxidable 316"],
        "manufacturer": "ValveCorp"
    }
    
    print(f"Producto objetivo: {target_product['name']}")
    print(f"Buscando productos similares...")
    
    similar_products = fuzzy_matcher.find_similar_products(
        target_product=target_product,
        max_results=5,
        similarity_threshold=0.7
    )
    
    print(f"\nProductos similares encontrados: {len(similar_products)}")
    
    for i, similar in enumerate(similar_products, 1):
        print(f"{i}. ID: {similar.product_id}")
        print(f"   Similitud: {similar.similarity_score:.2f}")
        print(f"   Características coincidentes: {similar.matched_features}")
        if similar.match_details:
            print(f"   Detalles: {similar.match_details}")

def demonstrate_clustering(fuzzy_matcher):
    """Demostrar clustering de productos"""
    
    print("\n" + "="*60)
    print("7. CLUSTERING DE PRODUCTOS SIMILARES")
    print("="*60)
    
    clusters = fuzzy_matcher.cluster_similar_products(
        similarity_threshold=0.8,
        min_cluster_size=2
    )
    
    print(f"Clusters encontrados: {len(clusters)}")
    
    for i, cluster in enumerate(clusters, 1):
        print(f"\nCluster {i}:")
        print(f"  ID: {cluster.group_id}")
        print(f"  Productos: {len(cluster.product_ids)}")
        print(f"  Producto representativo: {cluster.representative_product}")
        print(f"  Productos en cluster: {cluster.product_ids}")
        
        if cluster.cluster_characteristics:
            characteristics = cluster.cluster_characteristics
            print(f"  Características del cluster:")
            print(f"    - Tamaño: {characteristics['size']}")
            if 'dominant_material' in characteristics:
                material = characteristics['dominant_material']
                print(f"    - Material dominante: {material['name']} ({material['percentage']:.1f}%)")

def main():
    """Función principal de demostración"""
    
    print("""
    ╔══════════════════════════════════════════════════════════════════════════════╗
    ║                                                                              ║
    ║           SISTEMA NLP DE CLASIFICACIÓN AUTOMÁTICA DE PRODUCTOS              ║
    ║                           INDUSTRIALES                                     ║
    ║                                                                              ║
    ║  Este sistema demuestra capacidades avanzadas de NLP para:                  ║
    ║  • Procesamiento de descripciones técnicas                                  ║
    ║  • Extracción de características clave (material, presión, temperatura)    ║
    ║  • Clasificación semántica automática con transformers                     ║
    ║  • Fuzzy matching para productos similares                                  ║
    ║  • Generación automática de metadatos                                      ║
    ║  • Clustering inteligente de productos                                     ║
    ║                                                                              ║
    ╚══════════════════════════════════════════════════════════════════════════════╝
    """)
    
    try:
        # Crear datos de demostración
        print("Creando datos de demostración...")
        training_data, demo_products = create_demo_data()
        
        # Inicializar sistema
        print("\nInicializando sistema...")
        config = Config()
        config.model.max_epochs = 3  # Reducir épocas para demo rápida
        config.model.batch_size = 2  # Lote pequeño para demo
        
        system = ProductClassificationSystem(config)
        system.initialize()
        
        # Demostrar procesamiento de texto
        demonstrate_text_processing(system.text_processor)
        
        # Demostrar extracción de características
        demonstrate_feature_extraction(system.feature_extractor)
        
        # Entrenar clasificador
        print("\n" + "="*60)
        print("3. ENTRENAMIENTO DEL CLASIFICADOR SEMÁNTICO")
        print("="*60)
        
        print(f"Iniciando entrenamiento con {len(training_data)} ejemplos...")
        training_results = system.train_classifier(training_data)
        
        print(f"Entrenamiento completado:")
        for key, value in training_results.items():
            if isinstance(value, (int, float)):
                print(f"  {key}: {value:.4f}")
        
        # Cargar productos para fuzzy matching
        print(f"\nCargando productos para fuzzy matching...")
        system.load_products_for_matching(training_data + demo_products)
        
        # Demostrar fuzzy matching
        demonstrate_fuzzy_matching(system.fuzzy_matcher)
        
        # Demostrar generación de metadatos
        demonstrate_metadata_generation(system.metadata_generator)
        
        # Demostrar clasificación completa
        demonstrate_full_classification(system, demo_products)
        
        # Demostrar clustering
        demonstrate_clustering(system.fuzzy_matcher)
        
        # Estadísticas finales
        print("\n" + "="*60)
        print("ESTADÍSTICAS DEL SISTEMA")
        print("="*60)
        
        stats = system.get_system_statistics()
        
        print(f"Estado del sistema:")
        print(f"  - Inicializado: {stats['system_status']['initialized']}")
        print(f"  - Entrenado: {stats['system_status']['trained']}")
        print(f"  - Componentes activos: {stats['system_status']['components_active']}/5")
        
        print(f"\nProcesamiento:")
        print(f"  - Total procesado: {stats['processing_stats']['total_processed']}")
        print(f"  - Exitosas: {stats['processing_stats']['successful_classifications']}")
        print(f"  - Tiempo promedio: {stats['processing_stats']['average_processing_time']:.3f}s")
        
        print(f"\nComponentes:")
        for component, component_stats in stats['component_stats'].items():
            if component_stats:
                print(f"  {component}:")
                if 'total_products' in component_stats:
                    print(f"    - Productos: {component_stats['total_products']}")
                if 'has_tfidf_index' in component_stats:
                    print(f"    - Índice TF-IDF: {'Sí' if component_stats['has_tfidf_index'] else 'No'}")
                if 'has_embedding_index' in component_stats:
                    print(f"    - Índice Embeddings: {'Sí' if component_stats['has_embedding_index'] else 'No'}")
        
        # Guardar resultados
        print(f"\nGuardando resultados de demostración...")
        
        # Clasificar todos los productos para exportación
        all_results = system.classify_batch(
            training_data + demo_products,
            find_similar=True,
            include_metadata=True
        )
        
        # Exportar resultados
        output_dir = Path("./demo_output")
        system.export_results(all_results, str(output_dir), ['json', 'csv'])
        
        print(f"✓ Demostración completada exitosamente!")
        print(f"✓ Resultados guardados en: {output_dir}")
        print(f"✓ Archivos generados:")
        for file in output_dir.glob("*"):
            print(f"    - {file.name}")
        
    except Exception as e:
        print(f"\n✗ Error durante la demostración: {e}")
        print("\nAsegúrate de:")
        print("1. Instalar dependencias: pip install -r requirements.txt")
        print("2. Tener suficiente espacio en disco para modelos")
        print("3. Conexión a internet para descargar modelos pre-entrenados")
        import traceback
        traceback.print_exc()

if __name__ == "__main__":
    main()

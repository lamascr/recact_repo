"""
Script de evaluación del sistema NLP de clasificación de productos
"""

import json
import time
import argparse
import sys
from pathlib import Path
from typing import List, Dict, Any
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, classification_report

# Agregar el directorio src al path
sys.path.append(str(Path(__file__).parent / "src"))

from nlp_classification import ProductClassificationSystem, ProductClassificationResult
from config.config import Config

def load_evaluation_data(data_path: str) -> List[Dict[str, Any]]:
    """Cargar datos de evaluación"""
    
    with open(data_path, 'r', encoding='utf-8') as f:
        data = json.load(f)
    
    return data

def calculate_metrics(results: List[ProductClassificationResult]) -> Dict[str, Any]:
    """Calcular métricas de evaluación"""
    
    # Filtrar resultados exitosos
    successful_results = [r for r in results if r.error_message is None and r.classification]
    
    if not successful_results:
        return {"error": "No hay resultados exitosos para evaluar"}
    
    # Preparar datos para métricas
    y_true = []
    y_pred = []
    confidences = []
    processing_times = []
    
    for result in successful_results:
        # Obtener categoría real
        real_category = result.input_data.get('category', 'General')
        predicted_category = result.classification.predicted_category
        
        y_true.append(real_category)
        y_pred.append(predicted_category)
        confidences.append(result.confidence_score)
        processing_times.append(result.processing_time)
    
    # Calcular métricas básicas
    accuracy = accuracy_score(y_true, y_pred)
    precision, recall, f1, support = precision_recall_fscore_support(
        y_true, y_pred, average='weighted', zero_division=0
    )
    
    # Estadísticas adicionales
    metrics = {
        'accuracy': accuracy,
        'precision': precision,
        'recall': recall,
        'f1_score': f1,
        'total_samples': len(successful_results),
        'average_confidence': sum(confidences) / len(confidences),
        'confidence_std': _calculate_std(confidences),
        'average_processing_time': sum(processing_times) / len(processing_times),
        'processing_time_std': _calculate_std(processing_times),
        'min_processing_time': min(processing_times),
        'max_processing_time': max(processing_times)
    }
    
    # Reporte detallado por categoría
    classification_rep = classification_report(
        y_true, y_pred, average=None, zero_division=0
    )
    
    metrics['classification_report'] = classification_rep
    
    # Análisis de confianza por categoría
    confidence_by_category = _analyze_confidence_by_category(successful_results)
    metrics['confidence_by_category'] = confidence_by_category
    
    # Análisis de errores comunes
    error_analysis = _analyze_errors(successful_results)
    metrics['error_analysis'] = error_analysis
    
    return metrics

def _calculate_std(values: List[float]) -> float:
    """Calcular desviación estándar"""
    if len(values) < 2:
        return 0.0
    
    mean = sum(values) / len(values)
    variance = sum((x - mean) ** 2 for x in values) / (len(values) - 1)
    return variance ** 0.5

def _analyze_confidence_by_category(results: List[ProductClassificationResult]) -> Dict[str, Dict[str, float]]:
    """Analizar confianza por categoría"""
    
    category_stats = {}
    
    for result in results:
        real_category = result.input_data.get('category', 'General')
        confidence = result.confidence_score
        
        if real_category not in category_stats:
            category_stats[real_category] = {
                'count': 0,
                'total_confidence': 0.0,
                'confidences': []
            }
        
        category_stats[real_category]['count'] += 1
        category_stats[real_category]['total_confidence'] += confidence
        category_stats[real_category]['confidences'].append(confidence)
    
    # Calcular promedios
    for category, stats in category_stats.items():
        count = stats['count']
        stats['average_confidence'] = stats['total_confidence'] / count
        stats['confidence_std'] = _calculate_std(stats['confidences'])
        
        # Limpiar datos temporales
        del stats['total_confidence']
        del stats['confidences']
    
    return category_stats

def _analyze_errors(results: List[ProductClassificationResult]) -> Dict[str, Any]:
    """Analizar errores comunes"""
    
    errors = []
    low_confidence = []
    
    for result in results:
        real_category = result.input_data.get('category', 'General')
        predicted_category = result.classification.predicted_category
        confidence = result.confidence_score
        
        # Errores de clasificación
        if real_category != predicted_category:
            errors.append({
                'real': real_category,
                'predicted': predicted_category,
                'confidence': confidence,
                'product_name': result.input_data.get('name', 'N/A')
            })
        
        # Baja confianza
        if confidence < 0.5:
            low_confidence.append({
                'category': real_category,
                'confidence': confidence,
                'product_name': result.input_data.get('name', 'N/A')
            })
    
    return {
        'total_errors': len(errors),
        'error_rate': len(errors) / len(results),
        'low_confidence_count': len(low_confidence),
        'low_confidence_rate': len(low_confidence) / len(results),
        'common_errors': _find_common_errors(errors),
        'low_confidence_examples': low_confidence[:10]  # Primeros 10 ejemplos
    }

def _find_common_errors(errors: List[Dict[str, Any]]) -> List[Dict[str, str]]:
    """Encontrar errores más comunes"""
    
    error_pairs = {}
    
    for error in errors:
        pair = f"{error['real']} -> {error['predicted']}"
        error_pairs[pair] = error_pairs.get(pair, 0) + 1
    
    # Ordenar por frecuencia
    common_errors = sorted(error_pairs.items(), key=lambda x: x[1], reverse=True)
    
    return [{'error': pair, 'count': count} for pair, count in common_errors[:10]]

def run_performance_benchmark(classification_system: ProductClassificationSystem, 
                            test_data: List[Dict[str, Any]], 
                            batch_sizes: List[int] = [1, 5, 10, 20]) -> Dict[str, Any]:
    """Ejecutar benchmark de rendimiento"""
    
    benchmark_results = {}
    
    for batch_size in batch_sizes:
        print(f"Ejecutando benchmark con tamaño de lote {batch_size}...")
        
        # Preparar datos
        if len(test_data) < batch_size:
            continue
        
        batch_data = test_data[:batch_size]
        
        # Benchmark
        start_time = time.time()
        
        results = classification_system.classify_batch(
            batch_data,
            find_similar=False,  # Desactivar para benchmark más limpio
            include_metadata=False
        )
        
        end_time = time.time()
        
        total_time = end_time - start_time
        avg_time_per_product = total_time / len(results)
        throughput = len(results) / total_time
        
        benchmark_results[f'batch_size_{batch_size}'] = {
            'total_time': total_time,
            'products_processed': len(results),
            'average_time_per_product': avg_time_per_product,
            'throughput_products_per_second': throughput,
            'success_rate': sum(1 for r in results if r.error_message is None) / len(results)
        }
    
    return benchmark_results

def generate_evaluation_report(metrics: Dict[str, Any], 
                             benchmark_results: Dict[str, Any], 
                             output_path: str):
    """Generar reporte de evaluación"""
    
    report = []
    report.append("# REPORTE DE EVALUACIÓN - SISTEMA NLP DE CLASIFICACIÓN DE PRODUCTOS")
    report.append("=" * 80)
    report.append("")
    
    # Métricas generales
    report.append("## MÉTRICAS GENERALES")
    report.append(f"Productos evaluados: {metrics['total_samples']}")
    report.append(f"Exactitud: {metrics['accuracy']:.4f}")
    report.append(f"Precisión: {metrics['precision']:.4f}")
    report.append(f"Recall: {metrics['recall']:.4f}")
    report.append(f"F1-Score: {metrics['f1_score']:.4f}")
    report.append("")
    
    # Confianza y tiempo
    report.append("## CONFIANZA Y TIEMPO DE PROCESAMIENTO")
    report.append(f"Confianza promedio: {metrics['average_confidence']:.4f}")
    report.append(f"Desviación estándar de confianza: {metrics['confidence_std']:.4f}")
    report.append(f"Tiempo promedio de procesamiento: {metrics['average_processing_time']:.4f}s")
    report.append(f"Tiempo mínimo: {metrics['min_processing_time']:.4f}s")
    report.append(f"Tiempo máximo: {metrics['max_processing_time']:.4f}s")
    report.append("")
    
    # Confianza por categoría
    report.append("## CONFIANZA POR CATEGORÍA")
    for category, stats in metrics['confidence_by_category'].items():
        report.append(f"{category}:")
        report.append(f"  Muestras: {stats['count']}")
        report.append(f"  Confianza promedio: {stats['average_confidence']:.4f}")
        report.append(f"  Desv. estándar: {stats['confidence_std']:.4f}")
    report.append("")
    
    # Análisis de errores
    report.append("## ANÁLISIS DE ERRORES")
    error_analysis = metrics['error_analysis']
    report.append(f"Total de errores: {error_analysis['total_errors']}")
    report.append(f"Tasa de error: {error_analysis['error_rate']:.4f}")
    report.append(f"Productos con baja confianza: {error_analysis['low_confidence_count']}")
    report.append(f"Tasa de baja confianza: {error_analysis['low_confidence_rate']:.4f}")
    
    if error_analysis['common_errors']:
        report.append("Errores más comunes:")
        for error in error_analysis['common_errors']:
            report.append(f"  {error['error']}: {error['count']} veces")
    report.append("")
    
    # Benchmark de rendimiento
    if benchmark_results:
        report.append("## BENCHMARK DE RENDIMIENTO")
        for batch_size, results in benchmark_results.items():
            report.append(f"{batch_size}:")
            report.append(f"  Tiempo total: {results['total_time']:.4f}s")
            report.append(f"  Throughput: {results['throughput_products_per_second']:.2f} productos/s")
            report.append(f"  Tasa de éxito: {results['success_rate']:.4f}")
        report.append("")
    
    # Reporte de clasificación
    if 'classification_report' in metrics:
        report.append("## REPORTE DETALLADO DE CLASIFICACIÓN")
        report.append("```")
        report.append(metrics['classification_report'])
        report.append("```")
        report.append("")
    
    # Guardar reporte
    with open(output_path, 'w', encoding='utf-8') as f:
        f.write("\n".join(report))
    
    print(f"Reporte de evaluación guardado en {output_path}")

def main():
    parser = argparse.ArgumentParser(description="Evaluar sistema NLP de clasificación de productos")
    parser.add_argument("--model", type=str, default="./models", help="Directorio con modelos entrenados")
    parser.add_argument("--test-data", type=str, required=True, help="Archivo con datos de prueba")
    parser.add_argument("--config", type=str, help="Archivo de configuración")
    parser.add_argument("--output", type=str, default="./evaluation_report.md", help="Archivo de salida para reporte")
    parser.add_argument("--benchmark", action="store_true", help="Ejecutar benchmark de rendimiento")
    parser.add_argument("--batch-sizes", type=str, default="1,5,10,20", help="Tamaños de lote para benchmark")
    
    args = parser.parse_args()
    
    # Cargar configuración
    config = Config()
    if args.config and Path(args.config).exists():
        config = Config(args.config)
    
    # Cargar datos de prueba
    print(f"Cargando datos de prueba desde {args.test_data}...")
    test_data = load_evaluation_data(args.test_data)
    print(f"Cargados {len(test_data)} productos de prueba")
    
    # Inicializar sistema
    print("Inicializando sistema de clasificación...")
    classification_system = ProductClassificationSystem(config)
    
    try:
        classification_system.initialize()
    except Exception as e:
        print(f"Error inicializando sistema: {e}")
        print("¿Has entrenado el sistema primero?")
        return
    
    # Ejecutar clasificación en datos de prueba
    print("Ejecutando clasificación en datos de prueba...")
    
    start_time = time.time()
    results = classification_system.classify_batch(
        test_data,
        find_similar=False,  # Desactivar para evaluación más rápida
        include_metadata=True
    )
    total_time = time.time() - start_time
    
    print(f"Clasificación completada en {total_time:.2f}s")
    
    # Calcular métricas
    print("Calculando métricas de evaluación...")
    metrics = calculate_metrics(results)
    
    # Benchmark de rendimiento si se solicita
    benchmark_results = {}
    if args.benchmark:
        print("Ejecutando benchmark de rendimiento...")
        batch_sizes = [int(x.strip()) for x in args.batch_sizes.split(',')]
        benchmark_results = run_performance_benchmark(
            classification_system, test_data, batch_sizes
        )
    
    # Generar reporte
    print("Generando reporte de evaluación...")
    generate_evaluation_report(metrics, benchmark_results, args.output)
    
    # Mostrar resumen en consola
    print("\n" + "="*60)
    print("RESUMEN DE EVALUACIÓN")
    print("="*60)
    print(f"Productos evaluados: {metrics['total_samples']}")
    print(f"Exactitud: {metrics['accuracy']:.4f}")
    print(f"F1-Score: {metrics['f1_score']:.4f}")
    print(f"Confianza promedio: {metrics['average_confidence']:.4f}")
    print(f"Tiempo promedio: {metrics['average_processing_time']:.4f}s")
    
    if 'error_analysis' in metrics:
        error_analysis = metrics['error_analysis']
        print(f"Tasa de error: {error_analysis['error_rate']:.4f}")
        print(f"Tasa de baja confianza: {error_analysis['low_confidence_rate']:.4f}")
    
    print(f"\nReporte completo guardado en: {args.output}")

if __name__ == "__main__":
    main()

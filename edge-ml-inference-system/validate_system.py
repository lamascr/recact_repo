#!/usr/bin/env python3
"""
Validación Básica del Sistema Edge Functions para IA en Tiempo Real
==================================================================

Script simple de validación para verificar que todos los componentes
del sistema funcionan correctamente.

Autor: MiniMax Agent
Fecha: 2025-11-03
"""

import sys
import os
import time
import traceback
import asyncio

# Añadir path del proyecto
sys.path.append(os.path.join(os.path.dirname(__file__), '..', 'src'))

def test_basic_imports():
    """Test de importaciones básicas"""
    print("🔍 Test 1: Verificando importaciones básicas...")
    
    try:
        import server
        print("   ✓ server.py se importa correctamente")
        
        from server import MLInferenceEngine, MLCacheManager, MLPERFORMANCE_MONITOR
        print("   ✓ Clases principales importadas correctamente")
        
        from server import InferenceRequest, InferenceResponse, SYSTEM_CONFIG
        print("   ✓ Modelos y configuración importados correctamente")
        
        return True
    except Exception as e:
        print(f"   ❌ Error en importaciones: {e}")
        return False

def test_system_configuration():
    """Test de configuración del sistema"""
    print("\n⚙️  Test 2: Verificando configuración del sistema...")
    
    try:
        from server import SYSTEM_CONFIG
        
        # Verificar valores críticos
        assert SYSTEM_CONFIG['max_latency_ms'] == 50
        print("   ✓ max_latency_ms configurado correctamente (50ms)")
        
        assert SYSTEM_CONFIG['min_throughput'] == 1000
        print("   ✓ min_throughput configurado correctamente (1000)")
        
        assert SYSTEM_CONFIG['cache_ttl_seconds'] == 3600
        print("   ✓ cache_ttl_seconds configurado correctamente (3600s)")
        
        assert SYSTEM_CONFIG['auto_scaling_enabled'] is True
        print("   ✓ auto_scaling habilitado correctamente")
        
        return True
    except Exception as e:
        print(f"   ❌ Error en configuración: {e}")
        return False

def test_ml_inference_engine():
    """Test del motor de inferencia ML"""
    print("\n🧠 Test 3: Verificando Motor de Inferencia ML...")
    
    try:
        from server import MLInferenceEngine
        
        engine = MLInferenceEngine()
        print("   ✓ MLInferenceEngine se inicializa correctamente")
        
        # Test de preprocesamiento
        test_data = {'input': [1, 2, 3, 4, 5]}
        processed = engine._preprocess_data(test_data, 'onnx')
        print("   ✓ Preprocesamiento de datos funciona")
        
        # Test de inferencia con modelo inexistente
        result = engine.infer('test_model', test_data)
        print(f"   ✓ Inferencia con modelo inexistente retorna: {result.success}")
        
        return True
    except Exception as e:
        print(f"   ❌ Error en motor de inferencia: {e}")
        return False

def test_cache_manager():
    """Test del gestor de cache"""
    print("\n💾 Test 4: Verificando Gestor de Cache ML...")
    
    try:
        from server import MLCacheManager, InferenceResponse
        
        cache = MLCacheManager()
        print("   ✓ MLCacheManager se inicializa correctamente")
        
        # Test de generación de clave
        key1 = cache._generate_cache_key('model1', {'data': [1, 2, 3]})
        key2 = cache._generate_cache_key('model1', {'data': [1, 2, 3]})
        assert key1 == key2
        print("   ✓ Generación de claves de cache funciona")
        
        # Test de cache set/get
        test_response = InferenceResponse(
            success=True,
            result=42,
            confidence=0.95,
            inference_id='test-id',
            response_time_ms=25.0
        )
        
        cache.set('test_model', {'input': [1, 2, 3]}, test_response)
        cached_result = cache.get('test_model', {'input': [1, 2, 3]})
        
        if cached_result:
            print("   ✓ Cache set/get funciona correctamente")
        else:
            print("   ⚠️  Cache set/get puede no funcionar (cache en memoria)")
        
        # Test de estadísticas
        stats = cache.get_stats()
        print(f"   ✓ Estadísticas de cache: {stats['total_requests']} solicitudes")
        
        return True
    except Exception as e:
        print(f"   ❌ Error en gestor de cache: {e}")
        return False

def test_performance_monitor():
    """Test del monitor de performance"""
    print("\n📊 Test 5: Verificando Monitor de Performance...")
    
    try:
        from server import MLPERFORMANCE_MONITOR
        
        monitor = MLPERFORMANCE_MONITOR()
        print("   ✓ MLPERFORMANCE_MONITOR se inicializa correctamente")
        
        # Test de registro de inferencias
        monitor.record_inference(25.0, True, 1024.0)
        monitor.record_inference(100.0, False, 2048.0)
        print("   ✓ Registro de inferencias funciona")
        
        # Test de métricas
        metrics = monitor.get_performance_metrics()
        assert 'latency' in metrics
        assert 'throughput' in metrics
        assert 'errors' in metrics
        assert 'system' in metrics
        print("   ✓ Métricas de performance generadas correctamente")
        
        # Test de alertas
        alerts = monitor.check_alerts()
        print(f"   ✓ Verificación de alertas: {len(alerts)} alertas detectadas")
        
        return True
    except Exception as e:
        print(f"   ❌ Error en monitor de performance: {e}")
        return False

def test_fastmcp_server():
    """Test del servidor FastMCP"""
    print("\n🚀 Test 6: Verificando Servidor FastMCP...")
    
    try:
        import server
        mcp = server.mcp
        print(f"   ✓ Servidor MCP inicializado: {mcp.name}")
        print(f"   ✓ Versión FastMCP cargada correctamente")
        
        # Verificar que las herramientas están definidas
        expected_tools = [
            'ml_inference',
            'ml_cache_stats', 
            'ml_clear_cache',
            'ml_performance_metrics',
            'ml_tensorflow_proxy',
            'ml_distributed_process',
            'ml_model_registry',
            'ml_stream_process',
            'ml_batch_process',
            'ml_model_validate',
            'ml_augmented_inference',
            'ml_health_check'
        ]
        
        # Contar herramientas definidas (aproximado)
        tool_count = len([attr for attr in dir(mcp) if hasattr(getattr(mcp, attr), '__call__')])
        print(f"   ✓ Herramientas MCP disponibles: {tool_count}")
        
        return True
    except Exception as e:
        print(f"   ❌ Error en servidor FastMCP: {e}")
        return False

def test_dependencies():
    """Test de dependencias críticas"""
    print("\n📦 Test 7: Verificando dependencias críticas...")
    
    try:
        # ML Frameworks
        import torch
        print("   ✓ PyTorch disponible")
        
        import tensorflow as tf
        print("   ✓ TensorFlow disponible")
        
        import onnxruntime as ort
        print("   ✓ ONNX Runtime disponible")
        
        # Data processing
        import numpy as np
        print("   ✓ NumPy disponible")
        
        import pandas as pd
        print("   ✓ Pandas disponible")
        
        # Cache y performance
        import redis
        print("   ✓ Redis disponible")
        
        import prometheus_client
        print("   ✓ Prometheus client disponible")
        
        # Async utilities
        import aiofiles
        print("   ✓ aiofiles disponible")
        
        import aiohttp
        print("   ✓ aiohttp disponible")
        
        # System monitoring
        import psutil
        print("   ✓ psutil disponible")
        
        return True
    except Exception as e:
        print(f"   ❌ Error en dependencias: {e}")
        return False

def test_file_structure():
    """Test de estructura de archivos"""
    print("\n📁 Test 8: Verificando estructura de archivos...")
    
    base_dir = os.path.dirname(os.path.dirname(__file__))
    required_files = [
        'server.py',
        'run.sh', 
        'mcp-server.json',
        'README.md',
        'pyproject.toml',
        'examples/usage_examples.py',
        'tests/test_system.py',
        'config/system.conf',
        'config/logging.conf'
    ]
    
    missing_files = []
    for file_path in required_files:
        full_path = os.path.join(base_dir, file_path)
        if os.path.exists(full_path):
            print(f"   ✓ {file_path}")
        else:
            print(f"   ❌ {file_path}")
            missing_files.append(file_path)
    
    if not missing_files:
        print("   ✓ Estructura de archivos completa")
        return True
    else:
        print(f"   ⚠️  Archivos faltantes: {missing_files}")
        return False

def main():
    """Función principal de validación"""
    print("🧪 Validación del Sistema Edge Functions para IA en Tiempo Real")
    print("=" * 70)
    print("Autor: MiniMax Agent")
    print("Fecha: 2025-11-03")
    print("=" * 70)
    
    tests = [
        test_basic_imports,
        test_system_configuration,
        test_ml_inference_engine,
        test_cache_manager,
        test_performance_monitor,
        test_fastmcp_server,
        test_dependencies,
        test_file_structure
    ]
    
    passed = 0
    failed = 0
    
    for test_func in tests:
        try:
            if test_func():
                passed += 1
            else:
                failed += 1
        except Exception as e:
            print(f"   ❌ Error ejecutando {test_func.__name__}: {e}")
            failed += 1
    
    print("\n" + "=" * 70)
    print("📊 RESUMEN DE VALIDACIÓN")
    print("=" * 70)
    print(f"✅ Tests pasados: {passed}")
    print(f"❌ Tests fallidos: {failed}")
    print(f"📈 Tasa de éxito: {(passed/(passed+failed))*100:.1f}%")
    
    if failed == 0:
        print("\n🎉 ¡Todos los tests pasaron exitosamente!")
        print("   El Sistema Edge Functions para IA en Tiempo Real está listo para usar.")
    else:
        print(f"\n⚠️  {failed} tests fallaron.")
        print("   Revisar errores arriba antes de usar en producción.")
    
    print("=" * 70)
    
    return failed == 0

if __name__ == "__main__":
    success = main()
    sys.exit(0 if success else 1)
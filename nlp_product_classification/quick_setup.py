#!/usr/bin/env python3
"""
Script de configuración rápida para el Sistema NLP de Clasificación de Productos
"""

import os
import sys
import subprocess
import json
from pathlib import Path
import argparse

def check_python_version():
    """Verificar versión de Python"""
    if sys.version_info < (3, 8):
        print("❌ Error: Python 3.8 o superior requerido")
        print(f"   Versión actual: {sys.version}")
        return False
    
    print(f"✅ Python {sys.version_info.major}.{sys.version_info.minor}.{sys.version_info.micro}")
    return True

def check_system_requirements():
    """Verificar requisitos del sistema"""
    print("\n🔍 Verificando requisitos del sistema...")
    
    # Verificar memoria (simplificado)
    try:
        import psutil
        memory_gb = psutil.virtual_memory().total / (1024**3)
        print(f"💾 RAM disponible: {memory_gb:.1f} GB")
        
        if memory_gb < 4:
            print("⚠️  Advertencia: Se recomiendan al menos 4GB de RAM")
    except ImportError:
        print("⚠️  psutil no disponible, saltando verificación de memoria")
    
    # Verificar espacio en disco
    try:
        disk = Path.cwd().statvfs()
        free_gb = (disk.f_bavail * disk.f_frsize) / (1024**3)
        print(f"💿 Espacio libre: {free_gb:.1f} GB")
        
        if free_gb < 2:
            print("⚠️  Advertencia: Se recomienda al menos 2GB de espacio libre")
    except:
        print("⚠️  No se pudo verificar espacio en disco")
    
    return True

def install_dependencies(dev_mode=False, gpu_support=False):
    """Instalar dependencias"""
    print(f"\n📦 Instalando dependencias...")
    
    try:
        # Actualizar pip
        subprocess.run([sys.executable, "-m", "pip", "install", "--upgrade", "pip"], 
                      check=True, capture_output=True)
        
        # Instalar dependencias básicas
        requirements_file = Path(__file__).parent / "requirements.txt"
        cmd = [sys.executable, "-m", "pip", "install", "-r", str(requirements_file)]
        
        if dev_mode:
            cmd.append("-e")
        
        # Instalar PyTorch (con o sin CUDA)
        if gpu_support:
            try:
                # Intentar instalar versión CUDA
                subprocess.run([
                    sys.executable, "-m", "pip", "install", "torch", "torchvision", 
                    "torchaudio", "--index-url", "https://download.pytorch.org/whl/cu118"
                ], check=True, capture_output=True)
                print("✅ PyTorch con CUDA instalado")
            except subprocess.CalledProcessError:
                print("⚠️  No se pudo instalar PyTorch con CUDA, usando CPU")
        else:
            # Instalar versión CPU
            subprocess.run([
                sys.executable, "-m", "pip", "install", "torch", "torchvision", "torchaudio"
            ], check=True, capture_output=True)
            print("✅ PyTorch CPU instalado")
        
        subprocess.run(cmd, check=True)
        print("✅ Dependencias instaladas correctamente")
        return True
        
    except subprocess.CalledProcessError as e:
        print(f"❌ Error instalando dependencias: {e}")
        return False

def create_directories():
    """Crear directorios necesarios"""
    print("\n📁 Creando estructura de directorios...")
    
    directories = [
        "data/raw",
        "data/processed", 
        "data/training",
        "data/evaluation",
        "data/cache",
        "data/vector_index",
        "models",
        "models/classifier",
        "models/embeddings",
        "models/ner",
        "logs",
        "output",
        "output/exports",
        "evaluation_reports",
        "demo_output"
    ]
    
    for directory in directories:
        Path(directory).mkdir(parents=True, exist_ok=True)
    
    print("✅ Estructura de directorios creada")
    return True

def create_config_file():
    """Crear archivo de configuración"""
    print("\n⚙️  Creando archivo de configuración...")
    
    config_path = Path("config.json")
    if config_path.exists():
        response = input("¿Sobrescribir configuración existente? (y/N): ")
        if response.lower() != 'y':
            print("Manteniendo configuración existente")
            return True
    
    # Detectar dispositivo disponible
    device = "cuda" if is_gpu_available() else "cpu"
    
    config = {
        "model": {
            "base_classifier": "distilbert-base-uncased",
            "embedding_model": "all-MiniLM-L6-v2",
            "embedding_dim": 384,
            "max_epochs": 10,
            "learning_rate": 2e-5,
            "batch_size": 16 if device == "cuda" else 8,
            "warmup_steps": 500
        },
        "processing": {
            "max_sequence_length": 512,
            "min_text_length": 10,
            "lowercase_text": True,
            "remove_special_chars": True
        },
        "matching": {
            "similarity_threshold": 0.8,
            "algorithm": "hybrid",
            "name_weight": 0.4,
            "description_weight": 0.4
        },
        "system": {
            "device": device,
            "n_jobs": -1,
            "cache_dir": "data/cache",
            "confidence_threshold": 0.6
        },
        "logging": {
            "level": "INFO",
            "file_path": "logs/nlp_classification.log"
        }
    }
    
    with open(config_path, 'w', encoding='utf-8') as f:
        json.dump(config, f, indent=2, ensure_ascii=False)
    
    print(f"✅ Configuración guardada en {config_path}")
    return True

def is_gpu_available():
    """Verificar si GPU está disponible"""
    try:
        import torch
        return torch.cuda.is_available()
    except ImportError:
        return False

def create_sample_data():
    """Crear datos de muestra"""
    print("\n📝 Creando datos de muestra...")
    
    sample_data = [
        {
            "id": "sample_001",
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
            "id": "sample_002", 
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
        }
    ]
    
    sample_path = Path("data/sample_training_data.json")
    with open(sample_path, 'w', encoding='utf-8') as f:
        json.dump(sample_data, f, indent=2, ensure_ascii=False)
    
    print(f"✅ Datos de muestra guardados en {sample_path}")
    return True

def run_quick_test():
    """Ejecutar prueba rápida del sistema"""
    print("\n🧪 Ejecutando prueba rápida...")
    
    try:
        # Test import
        sys.path.insert(0, str(Path(__file__).parent / "src"))
        from nlp_classification import ProductClassificationSystem, Config
        
        # Crear sistema
        config = Config()
        system = ProductClassificationSystem(config)
        
        # Test producto simple
        test_product = {
            "id": "test_001",
            "name": "Válvula de prueba",
            "description": "Válvula de acero inoxidable, presión 100 PSI, temperatura 50°C",
            "category": "Válvulas"
        }
        
        # Inicializar (sin entrenar)
        system.initialize()
        
        # Clasificar
        result = system.classify_product(test_product, find_similar=False, include_metadata=True)
        
        print(f"✅ Prueba exitosa!")
        print(f"   - Producto procesado: {result.product_id}")
        print(f"   - Confianza: {result.confidence_score:.2f}")
        print(f"   - Tiempo: {result.processing_time:.3f}s")
        
        return True
        
    except Exception as e:
        print(f"❌ Error en prueba: {e}")
        return False

def print_completion_message():
    """Mostrar mensaje de finalización"""
    device_info = "GPU" if is_gpu_available() else "CPU"
    
    print(f"""
╔══════════════════════════════════════════════════════════════════════════════╗
║                                                                              ║
║           ✅ SISTEMA NLP CONFIGURADO EXITOSAMENTE                            ║
║                                                                              ║
║  Configuración completada para {device_info}                                                ║
║                                                                              ║
║  🚀 PRÓXIMOS PASOS:                                                         ║
║                                                                              ║
║  1. Entrenar el clasificador:                                               ║
║     python scripts/train.py --create-sample                                  ║
║     python scripts/train.py --data data/sample_training_data.json            ║
║                                                                              ║
║  2. Clasificar productos:                                                   ║
║     python scripts/classify.py --data data/sample_training_data.json         ║
║                                                                              ║
║  3. Ejecutar demostración completa:                                         ║
║     python demo.py                                                          ║
║                                                                              ║
║  4. Evaluar sistema:                                                        ║
║     python scripts/evaluate.py --test-data data/sample_training_data.json    ║
║                                                                              ║
╚══════════════════════════════════════════════════════════════════════════════╝
""")

def main():
    parser = argparse.ArgumentParser(description="Configuración rápida del Sistema NLP")
    parser.add_argument("--dev", action="store_true", help="Instalar dependencias de desarrollo")
    parser.add_argument("--gpu", action="store_true", help="Intentar instalar soporte GPU")
    parser.add_argument("--skip-deps", action="store_true", help="Saltar instalación de dependencias")
    parser.add_argument("--test", action="store_true", help="Ejecutar prueba rápida después de la configuración")
    
    args = parser.parse_args()
    
    print("""
    ╔══════════════════════════════════════════════════════════════════════════════╗
    ║                                                                              ║
    ║         🔧 CONFIGURACIÓN DEL SISTEMA NLP DE CLASIFICACIÓN                     ║
    ║                   DE PRODUCTOS INDUSTRIALES                                  ║
    ║                                                                              ║
    ╚══════════════════════════════════════════════════════════════════════════════╝
    """)
    
    success = True
    
    # Verificar Python
    if not check_python_version():
        sys.exit(1)
    
    # Verificar requisitos del sistema
    check_system_requirements()
    
    # Instalar dependencias
    if not args.skip_deps:
        if not install_dependencies(dev_mode=args.dev, gpu_support=args.gpu):
            success = False
    
    # Crear estructura de directorios
    if not create_directories():
        success = False
    
    # Crear configuración
    if not create_config_file():
        success = False
    
    # Crear datos de muestra
    if not create_sample_data():
        success = False
    
    # Prueba rápida
    if args.test or success:
        if run_quick_test():
            print("\n✅ Todas las pruebas pasaron correctamente")
        else:
            success = False
    
    # Mensaje final
    if success:
        print_completion_message()
    else:
        print("❌ CONFIGURACIÓN INCOMPLETA")
        sys.exit(1)

if __name__ == "__main__":
    main()
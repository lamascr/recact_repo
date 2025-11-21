"""
Sistema NLP para Clasificación Automática de Productos Industriales
====================================================================

Este paquete proporciona un sistema completo de procesamiento de lenguaje natural
para clasificación automática de productos industriales, incluyendo:

- Procesamiento de descripciones técnicas
- Extracción de características clave (material, presión, temperatura, dimensiones)
- Clasificación semántica automática con transformers
- Fuzzy matching para productos similares
- Generación automática de metadatos

Uso básico:
-----------

    from nlp_product_classification import ProductClassificationSystem
    from config.config import Config
    
    # Inicializar sistema
    config = Config()
    system = ProductClassificationSystem(config)
    system.initialize()
    
    # Entrenar clasificador (opcional)
    training_data = [...]  # Tus datos de entrenamiento
    system.train_classifier(training_data)
    
    # Clasificar producto
    product = {
        'name': 'Válvula de Compuerta Acero Inoxidable 2"',
        'description': 'Válvula de compuerta de acero inoxidable 316, presión máxima 150 PSI',
        'category': 'Válvulas'
    }
    
    result = system.classify_product(product)
    print(f"Categoría predicha: {result.classification.predicted_category}")
    print(f"Confianza: {result.confidence_score:.2f}")
    print(f"Materiales: {result.extracted_features.materials}")
    print(f"Tags automáticos: {result.metadata.auto_tags}")

Componentes principales:
-----------------------

- ProductClassificationSystem: Sistema principal integrado
- IndustrialTextPreprocessor: Procesamiento de texto técnico
- IndustrialFeatureExtractor: Extracción de características
- SemanticClassifier: Clasificación semántica con transformers
- FuzzyMatcher: Búsqueda de productos similares
- MetadataGenerator: Generación automática de metadatos

Autor: Sistema NLP
Versión: 1.0.0
"""

__version__ = "1.0.0"
__author__ = "Sistema NLP de Clasificación"
__email__ = "nlp-classification@example.com"
__description__ = "Sistema NLP para clasificación automática de productos industriales"

# Importar clases principales
from .src.nlp_classification import ProductClassificationSystem, ProductClassificationResult
from .src.config.config import Config
from .src.processors.text_processor import IndustrialTextPreprocessor, TechnicalTextProcessor
from .src.extractors.feature_extractor import IndustrialFeatureExtractor, ExtractedFeatures
from .src.classifiers.semantic_classifier import SemanticClassifier
from .src.matchers.fuzzy_matcher import FuzzyMatcher
from .src.generators.metadata_generator import MetadataGenerator

# Importar utilidades
from .src.utils.general import (
    setup_logging, 
    FileUtils, 
    TextProcessor, 
    PerformanceMonitor
)

# Configuración de logging por defecto
import logging

# Configurar logger del paquete
logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)

# Handler por defecto si no existe
if not logger.handlers:
    handler = logging.StreamHandler()
    formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    handler.setFormatter(formatter)
    logger.addHandler(handler)

# Funciones de utilidad del paquete
def get_version():
    """Obtener versión del paquete"""
    return __version__

def get_system_info():
    """Obtener información del sistema"""
    import platform
    import sys
    
    try:
        import torch
        torch_version = torch.__version__
        cuda_available = torch.cuda.is_available()
    except ImportError:
        torch_version = "No instalado"
        cuda_available = False
    
    return {
        'version': __version__,
        'python_version': sys.version,
        'platform': platform.platform(),
        'torch_version': torch_version,
        'cuda_available': cuda_available,
        'transformers_available': True  # Asumimos que está disponible
    }

def check_dependencies():
    """Verificar dependencias requeridas"""
    required_packages = [
        'torch',
        'transformers', 
        'scikit-learn',
        'pandas',
        'numpy',
        'sentence_transformers',
        'faiss'
    ]
    
    missing = []
    available = []
    
    for package in required_packages:
        try:
            __import__(package.replace('-', '_'))
            available.append(package)
        except ImportError:
            missing.append(package)
    
    return {
        'missing': missing,
        'available': available,
        'all_installed': len(missing) == 0
    }

# Ejemplo de uso rápido
def quick_demo():
    """Demostración rápida del sistema"""
    print("=== DEMO RÁPIDO - SISTEMA NLP DE CLASIFICACIÓN ===")
    
    # Verificar dependencias
    deps = check_dependencies()
    if not deps['all_installed']:
        print(f"Dependencias faltantes: {deps['missing']}")
        print("Instala con: pip install -r requirements.txt")
        return
    
    # Datos de ejemplo
    sample_product = {
        "id": "demo_001",
        "name": "Válvula de Compuerta Acero Inoxidable 2 pulgadas",
        "description": "Válvula de compuerta de acero inoxidable 316, presión máxima 150 PSI, temperatura -20°C a 200°C. Rosca NPT 2 pulgadas.",
        "category": "Válvulas"
    }
    
    try:
        # Inicializar sistema
        print("1. Inicializando sistema...")
        config = Config()
        system = ProductClassificationSystem(config)
        system.initialize()
        
        # Clasificar producto
        print("2. Clasificando producto de ejemplo...")
        result = system.classify_product(sample_product)
        
        # Mostrar resultados
        print("3. Resultados:")
        print(f"   - Categoría predicha: {result.classification.predicted_category}")
        print(f"   - Confianza: {result.confidence_score:.2f}")
        print(f"   - Material extraído: {result.extracted_features.materials}")
        print(f"   - Presión: {result.extracted_features.pressure.value if result.extracted_features.pressure else 'No detectada'}")
        print(f"   - Temperatura: {result.extracted_features.temperature.value if result.extracted_features.temperature else 'No detectada'}")
        print(f"   - Tags automáticos: {result.metadata.auto_tags[:5] if result.metadata else 'N/A'}")
        
        print("✓ Demo completado exitosamente!")
        
    except Exception as e:
        print(f"✗ Error en demo: {e}")
        print("Asegúrate de haber entrenado el sistema primero.")

# Exports principales
__all__ = [
    # Clases principales
    'ProductClassificationSystem',
    'ProductClassificationResult',
    'Config',
    'IndustrialTextPreprocessor',
    'TechnicalTextProcessor',
    'IndustrialFeatureExtractor',
    'ExtractedFeatures',
    'SemanticClassifier',
    'FuzzyMatcher',
    'MetadataGenerator',
    
    # Utilidades
    'setup_logging',
    'FileUtils',
    'TextProcessor',
    'PerformanceMonitor',
    
    # Funciones del paquete
    'get_version',
    'get_system_info',
    'check_dependencies',
    'quick_demo'
]

# Banner de importación
def _show_banner():
    """Mostrar banner al importar el paquete"""
    banner = f"""
    ███████╗███████╗ █████╗ ██╗    ███████╗ ██████╗ ██╗
    ██╔════╝██╔════╝██╔══██╗██║    ██╔════╝██╔═══██╗██║
    ███████╗█████╗  ███████║██║    █████╗  ██║   ██║██║
    ╚════██║██╔══╝  ██╔══██║██║    ██╔══╝  ██║   ██║██║
    ███████║███████╗██║  ██║███████╗███████╗╚██████╔╝███████╗
    ╚══════╝╚══════╝╚═╝  ╚═╝╚══════╝╚══════╝ ╚═════╝ ╚══════╝
    
    Sistema NLP para Clasificación Automática de Productos Industriales
    Versión: {__version__}
    
    Uso: from nlp_product_classification import ProductClassificationSystem
    
    Demo rápido: nlp_product_classification.quick_demo()
    """
    print(banner)

# Mostrar banner en importación (opcional, comentado por defecto)
# _show_banner()

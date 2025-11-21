# Sistema NLP para Clasificación Automática de Productos Industriales

## 📋 Descripción General

Sistema avanzado de procesamiento de lenguaje natural diseñado específicamente para la clasificación automática de productos industriales. Combina múltiples técnicas de NLP, machine learning y matching semántico para proporcionar una solución integral para empresas que necesitan automatizar la clasificación de inventarios complejos.

## ✨ Características Principales

### 🔍 **Procesamiento de Descripciones Técnicas**
- Normalización y limpieza especializada de texto industrial
- Detección y preservación de terminología técnica
- Análisis contextual para términos especializados
- Soporte multiidioma (español/inglés)

### 🏷️ **Extracción de Características Clave**
- **Material**: Identificación automática de materiales (acero inoxidable, aluminio, PVC, etc.)
- **Presión**: Extracción de rangos de presión (PSI, bar, MPa, etc.)
- **Temperatura**: Detección de rangos operativos (°C, °F, K)
- **Dimensiones**: Análisis de medidas y tamaños
- **Voltaje/Frecuencia**: Identificación de especificaciones eléctricas
- **Estándares**: Detección de normas y certificaciones (ISO, DIN, ANSI, etc.)

### 🧠 **Clasificación Semántica Automática**
- Modelos transformer pre-entrenados (DistilBERT, BERT)
- Fine-tuning específico para dominio industrial
- Clasificación jerárquica de productos
- Categorización automática basada en contexto técnico

### 🔗 **Fuzzy Matching Inteligente**
- Algoritmos de similitud semántica avanzados
- Matching por embeddings de sentences
- Clustering automático de productos similares
- Detección de duplicados y variantes

### 📊 **Generación Automática de Metadatos**
- Tags automáticos basados en contenido
- Categorización jerárquica inteligente
- Información de compatibilidad de materiales
- Metadatos de ciclo de vida y mantenimiento
- Cumplimiento de estándares y certificaciones

## 🏗️ Arquitectura del Sistema

```
nlp_product_classification/
├── src/                          # Código fuente principal
│   ├── config/                   # Configuración del sistema
│   │   └── config.py
│   ├── processors/               # Procesadores de texto
│   │   └── text_processor.py
│   ├── extractors/               # Extracción de características
│   │   └── feature_extractor.py
│   ├── classifiers/              # Modelos de clasificación
│   │   └── semantic_classifier.py
│   ├── matchers/                 # Algoritmos de matching
│   │   └── fuzzy_matcher.py
│   ├── generators/               # Generación de metadatos
│   │   └── metadata_generator.py
│   ├── utils/                    # Utilidades generales
│   │   └── general.py
│   └── nlp_classification.py     # Sistema principal integrado
├── scripts/                      # Scripts de entrenamiento y evaluación
│   ├── train.py                  # Entrenamiento del modelo
│   ├── classify.py               # Clasificación de productos
│   └── evaluate.py               # Evaluación del sistema
├── data/                         # Datos del sistema
│   ├── raw/                      # Datos sin procesar
│   ├── processed/                # Datos procesados
│   ├── training/                 # Datos de entrenamiento
│   └── cache/                    # Cache de modelos
├── models/                       # Modelos entrenados
├── docs/                         # Documentación
└── demo.py                       # Demostración completa
```

## 🚀 Instalación

### Prerrequisitos

- Python 3.8 o superior
- pip o conda
- 4GB RAM mínimo (8GB recomendado)
- GPU opcional para entrenamiento más rápido

### Instalación Rápida

```bash
# Clonar el repositorio
git clone <repository-url>
cd nlp_product_classification

# Crear entorno virtual
python -m venv venv
source venv/bin/activate  # Linux/Mac
# o
venv\Scripts\activate     # Windows

# Instalar dependencias
pip install -r requirements.txt

# Verificar instalación
python -c "import nlp_product_classification; print('Instalación exitosa')"
```

### Dependencias Principales

```txt
# Core ML/NLP
torch>=2.0.0
transformers>=4.30.0
sentence-transformers>=2.2.0
scikit-learn>=1.3.0

# Data Processing
pandas>=2.0.0
numpy>=1.24.0
datasets>=2.14.0

# Similarity and Search
faiss-cpu>=1.7.4
fuzzywuzzy>=0.18.0
python-Levenshtein>=0.20.0

# Development and Utilities
jupyter>=1.0.0
tqdm>=4.65.0
```

## 📖 Guía de Uso

### Uso Básico

```python
from nlp_product_classification import ProductClassificationSystem
from config.config import Config

# Inicializar sistema
config = Config()
system = ProductClassificationSystem(config)
system.initialize()

# Clasificar un producto
product = {
    'name': 'Válvula de Compuerta Acero Inoxidable 2"',
    'description': 'Válvula de compuerta de acero inoxidable 316, presión máxima 150 PSI, temperatura -20°C a 200°C',
    'category': 'Válvulas'
}

result = system.classify_product(product)

print(f"Categoría predicha: {result.classification.predicted_category}")
print(f"Confianza: {result.confidence_score:.2f}")
print(f"Materiales: {result.extracted_features.materials}")
print(f"Tags automáticos: {result.metadata.auto_tags}")
```

### Entrenamiento Personalizado

```python
# Preparar datos de entrenamiento
training_data = [
    {
        "name": "Válvula de Compuerta Acero Inoxidable",
        "description": "Descripción técnica del producto...",
        "category": "Válvulas",
        "subcategory": "Compuerta",
        "materials": ["acero inoxidable 316"],
        "specifications": {"pressure": "150 PSI", "temperature": "-20°C a 200°C"},
        "standards": ["API 600", "ASME B16.5"]
    },
    # ... más ejemplos
]

# Entrenar clasificador
results = system.train_classifier(
    training_data=training_data,
    validation_split=0.2,
    epochs=10,
    batch_size=16,
    learning_rate=2e-5
)
```

### Clasificación por Lotes

```python
# Clasificar múltiples productos
products = [...]  # Lista de productos

results = system.classify_batch(
    products_data=products,
    find_similar=True,
    include_metadata=True,
    batch_size=32
)

# Exportar resultados
system.export_results(results, "output/", ["json", "csv"])
```

### Búsqueda de Productos Similares

```python
# Buscar productos similares
target_product = {...}

similar_products = system.fuzzy_matcher.find_similar_products(
    target_product=target_product,
    max_results=10,
    similarity_threshold=0.8
)

for similar in similar_products:
    print(f"Producto: {similar.product_id}")
    print(f"Similitud: {similar.similarity_score:.2f}")
    print(f"Características coincidentes: {similar.matched_features}")
```

## 🎯 Scripts Disponibles

### Entrenamiento
```bash
# Crear datos de ejemplo
python scripts/train.py --create-sample

# Entrenar con datos personalizados
python scripts/train.py --data data/training_data.json --epochs 10

# Entrenar con configuración personalizada
python scripts/train.py --data data/training.json --batch-size 32 --learning-rate 1e-5
```

### Clasificación
```bash
# Clasificar productos desde archivo
python scripts/classify.py --data data/test_products.json

# Modo interactivo
python scripts/classify.py --interactive

# Clasificar y exportar resultados
python scripts/classify.py --data data/products.json --output results/
```

### Evaluación
```bash
# Evaluar rendimiento del sistema
python scripts/evaluate.py --test-data data/test_set.json

# Evaluación con benchmark de rendimiento
python scripts/evaluate.py --test-data data/test_set.json --benchmark

# Generar reporte detallado
python scripts/evaluate.py --test-data data/eval.json --output evaluation_report.md
```

### Demostración Completa
```bash
# Ejecutar demostración completa del sistema
python demo.py
```

## ⚙️ Configuración Avanzada

### Archivo de Configuración

Crea un archivo `config.json` personalizado:

```json
{
  "model": {
    "base_classifier": "distilbert-base-uncased",
    "embedding_model": "all-MiniLM-L6-v2",
    "max_epochs": 10,
    "learning_rate": 2e-5,
    "batch_size": 16
  },
  "processing": {
    "max_sequence_length": 512,
    "min_text_length": 10,
    "lowercase_text": true
  },
  "extraction": {
    "pressure_units": ["PSI", "bar", "MPa", "kPa"],
    "temperature_units": ["°C", "°F", "K"],
    "dimension_units": ["mm", "cm", "m", "in"]
  },
  "matching": {
    "similarity_threshold": 0.8,
    "algorithm": "hybrid",
    "name_weight": 0.4,
    "description_weight": 0.4
  }
}
```

### Configuración por Variables de Entorno

```bash
export NLP_DEVICE="cuda"              # GPU si está disponible
export NLP_N_JOBS="-1"                # Usar todos los CPUs
export NLP_CACHE_DIR="./cache"        # Directorio de cache
export NLP_LOG_LEVEL="INFO"           # Nivel de logging
```

## 📊 Métricas y Evaluación

### Métricas Principales

- **Accuracy**: Porcentaje de clasificaciones correctas
- **Precision/Recall/F1**: Métricas por categoría
- **Confianza promedio**: Calidad de las predicciones
- **Tiempo de procesamiento**: Velocidad del sistema
- **Tasa de extracción**: Eficiencia de extracción de características

### Análisis de Rendimiento

```python
# Obtener estadísticas del sistema
stats = system.get_system_statistics()

print(f"Productos procesados: {stats['processing_stats']['total_processed']}")
print(f"Tasa de éxito: {stats['processing_stats']['successful_classifications']}")
print(f"Tiempo promedio: {stats['processing_stats']['average_processing_time']:.3f}s")
```

## 🛠️ Personalización

### Agregar Nuevas Características

```python
# Extender el extractor de características
class CustomFeatureExtractor(IndustrialFeatureExtractor):
    def __init__(self):
        super().__init__()
        # Agregar nuevos patrones
        self.custom_patterns = [
            r'\b(\d+)\s*(rpm|revoluciones\s+por\s+minuto)\b',
            r'\b(eficiencia)\s*[:\-]?\s*(\d+)%\b'
        ]
    
    def extract_custom_features(self, text: str) -> Dict[str, Any]:
        # Lógica personalizada
        return custom_features
```

### Nuevas Categorías de Clasificación

```python
# Agregar reglas de clasificación personalizadas
custom_rules = {
    "Hidrónicos": [r'calefacción', r'radiador', r'caldera'],
    "Refrigeración": [r'compresor', r'condensador', r'evaporador'],
    "Neumática": [r'compresor\s+aire', r'cilindro\s+neumático']
}

# Aplicar reglas en el clasificador
```

## 🔧 Resolución de Problemas

### Errores Comunes

**Error: "Modelo no encontrado"**
```bash
# Solución: Descargar modelos manualmente
python -c "from transformers import AutoModel; AutoModel.from_pretrained('distilbert-base-uncased')"
```

**Error: "Memoria insuficiente"**
```bash
# Reducir tamaño de lote o usar CPU
export NLP_DEVICE="cpu"
# O editar config: batch_size = 4
```

**Error: "Dependencias faltantes"**
```bash
# Reinstalar dependencias
pip install -r requirements.txt --force-reinstall
```

### Optimización de Rendimiento

```python
# Configuración optimizada para producción
config = Config()
config.model.batch_size = 64           # Lotes más grandes
config.model.learning_rate = 1e-5      # Menor tasa de aprendizaje
config.processing.max_sequence_length = 256  # Secuencias más cortas

# Usar GPU si está disponible
if torch.cuda.is_available():
    config.device = "cuda"
```

## 📈 Casos de Uso

### 1. **Inventario Industrial**
- Clasificación automática de productos nuevos
- Detección de duplicados en el catálogo
- Enriquecimiento de descripciones técnicas

### 2. **E-commerce Industrial**
- Categorización inteligente para tiendas online
- Recomendaciones de productos similares
- Búsqueda semántica avanzada

### 3. **Mantenimiento Predictivo**
- Agrupación de equipos similares
- Identificación de patrones de falla
- Optimización de inventarios de repuestos

### 4. **Cumplimiento y Auditoría**
- Verificación automática de estándares
- Clasificación de equipos por riesgo
- Generación de reportes técnicos

## 🤝 Contribución

### Desarrollo

```bash
# Clonar repositorio para desarrollo
git clone <repository-url>
cd nlp_product_classification

# Instalar en modo desarrollo
pip install -e .

# Ejecutar tests
python -m pytest tests/

# Formatear código
black src/ tests/
flake8 src/ tests/
```

### Agregar Funcionalidades

1. Fork del repositorio
2. Crear branch para nueva funcionalidad
3. Implementar cambios con tests
4. Documentar API y cambios
5. Submit pull request

## 📝 Licencia

Este proyecto está licenciado bajo la Licencia MIT - ver el archivo [LICENSE](LICENSE) para detalles.

## 📞 Soporte

- **Documentación**: [docs/](docs/)
- **Issues**: Reportar problemas en GitHub Issues
- **Email**: nlp-support@example.com
- **Wiki**: Documentación adicional en el repositorio

## 🔄 Changelog

### v1.0.0 (2025-11-03)
- ✅ Lanzamiento inicial del sistema
- ✅ Procesamiento de texto técnico
- ✅ Extracción de características industriales
- ✅ Clasificación semántica con transformers
- ✅ Fuzzy matching y clustering
- ✅ Generación automática de metadatos
- ✅ Scripts de entrenamiento y evaluación
- ✅ Documentación completa

---

**Desarrollado con ❤️ para la industria 4.0**
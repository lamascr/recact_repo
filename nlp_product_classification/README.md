# Sistema NLP para Clasificación Automática de Productos Industriales

## Descripción General
Sistema avanzado de procesamiento de lenguaje natural para clasificación automática de productos industriales, con capacidades de extracción de características, clasificación semántica y generación automática de metadatos.

## Características Principales

### 🔍 Procesamiento de Descripciones Técnicas
- Normalización y limpieza de texto
- Detección de idioma
- Tokenización especializada para términos técnicos
- Análisis sintáctico para contexto industrial

### 🏷️ Extracción de Características Clave
- **Material**: Extracción de tipos de materiales (acero, aluminio, plástico, etc.)
- **Presión**: Identificación de rangos de presión (PSI, bar, MPa)
- **Temperatura**: Detección de rangos operativos (°C, °F, K)
- **Dimensiones**: Extracción de medidas (mm, cm, m, pulgadas)

### 🧠 Clasificación Semántica Automática
- Modelos transformer pre-entrenados
- Fine-tuning para dominio industrial
- Clasificación jerárquica de productos
- Categorización automática basada en descripciones

### 🔗 Fuzzy Matching para Productos Similares
- Algoritmos de similaridad semántica
- Detección de duplicados
- Agrupación de productos similares
- Matching aproximado con tolerancias configurables

### 📊 Generación Automática de Metadatos
- Atributos técnicos estructurados
- Tags automáticos basados en contenido
- Metadatos de compatibilidad y aplicación
- Información de estándares y certificaciones

## Arquitectura del Sistema

```
nlp_product_classification/
├── src/
│   ├── processors/          # Procesadores de texto
│   ├── extractors/          # Extracción de características
│   ├── classifiers/         # Modelos de clasificación
│   ├── matchers/           # Algoritmos de matching
│   ├── generators/         # Generación de metadatos
│   ├── models/             # Modelos pre-entrenados
│   └── utils/              # Utilidades generales
├── data/
│   ├── raw/                # Datos sin procesar
│   ├── processed/          # Datos procesados
│   ├── training/           # Datos de entrenamiento
│   └── evaluation/         # Datos de evaluación
├── notebooks/              # Jupyter notebooks para análisis
├── scripts/                # Scripts de entrenamiento y evaluación
├── models/                 # Modelos entrenados
├── tests/                  # Pruebas unitarias
├── docs/                   # Documentación
└── config/                 # Archivos de configuración
```

## Instalación y Configuración

```bash
# Clonar el repositorio
git clone [repository-url]
cd nlp_product_classification

# Instalar dependencias
pip install -r requirements.txt

# Descargar modelos pre-entrenados
python scripts/download_models.py

# Configurar variables de entorno
cp .env.example .env
```

## Uso Rápido

```python
from nlp_classification import ProductClassifier

# Inicializar clasificador
classifier = ProductClassifier()

# Clasificar producto
result = classifier.classify_product({
    "name": "Válvula de Compuerta Acero Inoxidable 2\"",
    "description": "Válvula de compuerta de acero inoxidable 316, presión máxima 150 PSI, temperatura -20°C a 200°C"
})

print(result)
# {
#     "category": "Válvulas > Compuerta > Acero Inoxidable",
#     "characteristics": {
#         "material": "acero inoxidable 316",
#         "pressure": "150 PSI",
#         "temperature": "-20°C a 200°C",
#         "size": "2 pulgadas"
#     },
#     "confidence": 0.95,
#     "tags": ["industrial", "alta_presion", "resistente_corrosion"]
# }
```

## Documentación Detallada
- [Guía de Instalación](docs/installation.md)
- [API Reference](docs/api_reference.md)
- [Tutorial de Uso](docs/tutorial.md)
- [Modelos y Entrenamiento](docs/models_training.md)
- [Configuración Avanzada](docs/advanced_configuration.md)

## Licencia
MIT License - Ver archivo LICENSE para detalles.
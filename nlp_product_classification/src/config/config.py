"""
Configuración central del sistema NLP de clasificación de productos
"""

import os
from dataclasses import dataclass
from typing import Dict, List, Optional, Any

@dataclass
class ModelConfig:
    """Configuración de modelos"""
    # Modelo base para clasificación semántica
    base_classifier: str = "distilbert-base-uncased"
    
    # Modelo para embeddings semánticos
    embedding_model: str = "all-MiniLM-L6-v2"
    
    # Modelo para NER industrial
    ner_model: str = "dbmdz/bert-large-cased-finetuned-conll03-english"
    
    # Dimensiones de embeddings
    embedding_dim: int = 384
    
    # Configuración de entrenamiento
    max_epochs: int = 10
    learning_rate: float = 2e-5
    batch_size: int = 16
    warmup_steps: int = 500

@dataclass
class ProcessingConfig:
    """Configuración de procesamiento"""
    # Configuración de texto
    max_sequence_length: int = 512
    min_text_length: int = 10
    
    # Configuración de limpieza
    remove_special_chars: bool = True
    normalize_whitespace: bool = True
    lowercase_text: bool = True
    
    # Configuración de tokenización
    preserve_technical_terms: bool = True

@dataclass
class ExtractionConfig:
    """Configuración de extracción de características"""
    # Patrones para extracción de unidades
    pressure_units: List[str] = None
    temperature_units: List[str] = None
    dimension_units: List[str] = None
    
    # Configuración de precisión
    number_precision: int = 2
    tolerance_range: float = 0.1
    
    # Materiales industriales comunes
    common_materials: List[str] = None
    
    def __post_init__(self):
        if self.pressure_units is None:
            self.pressure_units = ["PSI", "bar", "MPa", "kPa", "atm", "torr"]
        
        if self.temperature_units is None:
            self.temperature_units = ["°C", "°F", "K", "°R", "Celsius", "Fahrenheit"]
        
        if self.dimension_units is None:
            self.dimension_units = ["mm", "cm", "m", "in", "inch", "ft", "yard"]
        
        if self.common_materials is None:
            self.common_materials = [
                "acero", "aluminio", "acero inoxidable", "hierro", "cobre",
                "latón", "bronce", "titanio", "níquel", "cromo", "zinc",
                "plástico", "PVC", "ABS", "polietileno", "cerámica",
                "vidrio", "goma", "elastómero"
            ]

@dataclass
class MatchingConfig:
    """Configuración de fuzzy matching"""
    # Umbrales de similitud
    similarity_threshold: float = 0.8
    fuzzy_threshold: float = 75
    
    # Configuración de algoritmo
    algorithm: str = "sentence_transformers"  # "fuzzy", "embeddings", "hybrid"
    
    # Configuración de grupos
    max_cluster_size: int = 100
    min_cluster_size: int = 2
    
    # Pesos para matching híbrido
    name_weight: float = 0.4
    description_weight: float = 0.4
    features_weight: float = 0.2

@dataclass
class DatabaseConfig:
    """Configuración de base de datos"""
    # Vector database para embeddings
    vector_db_type: str = "faiss"  # "faiss", "chroma", "pinecone"
    vector_db_path: str = "data/vector_index"
    
    # Configuración de índices
    index_type: str = "IVF"  # "Flat", "IVF", "HNSW"
    nlist: int = 100  # Para índices IVF
    
    # Configuración de persistencia
    persist_directory: str = "data/persistent_storage"

@dataclass
class LoggingConfig:
    """Configuración de logging"""
    level: str = "INFO"
    format: str = "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
    file_path: str = "logs/nlp_classification.log"
    max_file_size: int = 10 * 1024 * 1024  # 10MB
    backup_count: int = 5

class Config:
    """Configuración principal del sistema"""
    
    def __init__(self, config_path: Optional[str] = None):
        self.model = ModelConfig()
        self.processing = ProcessingConfig()
        self.extraction = ExtractionConfig()
        self.matching = MatchingConfig()
        self.database = DatabaseConfig()
        self.logging = LoggingConfig()
        
        # Directorios del proyecto
        self.base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
        self.data_dir = os.path.join(self.base_dir, "data")
        self.models_dir = os.path.join(self.base_dir, "models")
        self.output_dir = os.path.join(self.base_dir, "output")
        
        # Crear directorios si no existen
        os.makedirs(self.data_dir, exist_ok=True)
        os.makedirs(self.models_dir, exist_ok=True)
        os.makedirs(self.output_dir, exist_ok=True)
        
        # Variables de entorno
        self.device = os.getenv("NLP_DEVICE", "cpu")
        self.n_jobs = int(os.getenv("NLP_N_JOBS", "-1"))
        self.cache_dir = os.getenv("NLP_CACHE_DIR", os.path.join(self.data_dir, "cache"))
        
        # Cargar configuración desde archivo si se proporciona
        if config_path and os.path.exists(config_path):
            self._load_from_file(config_path)
    
    def _load_from_file(self, config_path: str):
        """Cargar configuración desde archivo JSON"""
        import json
        
        try:
            with open(config_path, 'r', encoding='utf-8') as f:
                config_data = json.load(f)
            
            # Actualizar configuración con datos del archivo
            for section, values in config_data.items():
                if hasattr(self, section):
                    section_obj = getattr(self, section)
                    for key, value in values.items():
                        if hasattr(section_obj, key):
                            setattr(section_obj, key, value)
        except Exception as e:
            print(f"Error cargando configuración: {e}")
    
    def save_to_file(self, config_path: str):
        """Guardar configuración a archivo JSON"""
        import json
        
        config_data = {
            "model": self.model.__dict__,
            "processing": self.processing.__dict__,
            "extraction": self.extraction.__dict__,
            "matching": self.matching.__dict__,
            "database": self.database.__dict__,
            "logging": self.logging.__dict__
        }
        
        with open(config_path, 'w', encoding='utf-8') as f:
            json.dump(config_data, f, indent=2, ensure_ascii=False)
    
    def get_model_paths(self) -> Dict[str, str]:
        """Obtener rutas de modelos"""
        return {
            "classifier": os.path.join(self.models_dir, "classifier_model"),
            "embeddings": os.path.join(self.models_dir, "embeddings_model"),
            "ner": os.path.join(self.models_dir, "ner_model"),
            "vector_index": os.path.join(self.database.vector_db_path, "product_index")
        }
    
    def get_data_paths(self) -> Dict[str, str]:
        """Obtener rutas de datos"""
        return {
            "raw": os.path.join(self.data_dir, "raw"),
            "processed": os.path.join(self.data_dir, "processed"),
            "training": os.path.join(self.data_dir, "training"),
            "evaluation": os.path.join(self.data_dir, "evaluation"),
            "cache": self.cache_dir
        }

# Instancia global de configuración
config = Config()
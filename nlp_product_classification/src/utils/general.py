"""
Utilidades generales del sistema NLP
"""

import os
import re
import string
import logging
import hashlib
from typing import List, Dict, Any, Optional, Tuple, Union
from functools import lru_cache
from pathlib import Path
import pickle
import json
from datetime import datetime
import time

# Configurar logging
def setup_logging(log_level: str = "INFO", log_file: str = None) -> logging.Logger:
    """Configurar sistema de logging"""
    
    logger = logging.getLogger("nlp_classification")
    logger.setLevel(getattr(logging, log_level.upper()))
    
    # Limpiar handlers existentes
    logger.handlers.clear()
    
    # Formatter
    formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(message)s',
        datefmt='%Y-%m-%d %H:%M:%S'
    )
    
    # Console handler
    console_handler = logging.StreamHandler()
    console_handler.setLevel(getattr(logging, log_level.upper()))
    console_handler.setFormatter(formatter)
    logger.addHandler(console_handler)
    
    # File handler si se proporciona archivo
    if log_file:
        # Crear directorio si no existe
        os.makedirs(os.path.dirname(log_file), exist_ok=True)
        
        file_handler = logging.FileHandler(log_file, encoding='utf-8')
        file_handler.setLevel(getattr(logging, log_level.upper()))
        file_handler.setFormatter(formatter)
        logger.addHandler(file_handler)
    
    return logger

# Cache utilities
class FileCache:
    """Sistema de cache basado en archivos"""
    
    def __init__(self, cache_dir: str, ttl: int = 3600):
        self.cache_dir = Path(cache_dir)
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        self.ttl = ttl
    
    def _get_cache_path(self, key: str) -> Path:
        """Obtener ruta de archivo de cache"""
        # Crear hash de la clave para evitar problemas con nombres largos
        key_hash = hashlib.md5(key.encode()).hexdigest()
        return self.cache_dir / f"{key_hash}.cache"
    
    def get(self, key: str) -> Optional[Any]:
        """Obtener valor del cache"""
        cache_path = self._get_cache_path(key)
        
        if not cache_path.exists():
            return None
        
        # Verificar TTL
        if time.time() - cache_path.stat().st_mtime > self.ttl:
            cache_path.unlink()
            return None
        
        try:
            with open(cache_path, 'rb') as f:
                return pickle.load(f)
        except Exception:
            return None
    
    def set(self, key: str, value: Any) -> None:
        """Guardar valor en cache"""
        cache_path = self._get_cache_path(key)
        
        try:
            with open(cache_path, 'wb') as f:
                pickle.dump(value, f)
        except Exception as e:
            print(f"Error guardando en cache: {e}")
    
    def clear(self) -> None:
        """Limpiar cache"""
        for cache_file in self.cache_dir.glob("*.cache"):
            cache_file.unlink()

# Text processing utilities
class TextProcessor:
    """Procesador de texto avanzado"""
    
    @staticmethod
    def normalize_text(text: str, lowercase: bool = True, 
                      remove_special: bool = True) -> str:
        """Normalizar texto"""
        if not isinstance(text, str):
            return ""
        
        # Remover caracteres especiales si se especifica
        if remove_special:
            text = re.sub(r'[^\w\s\-.,;:/]', ' ', text)
        
        # Normalizar espacios en blanco
        text = re.sub(r'\s+', ' ', text)
        
        # Convertir a minúsculas si se especifica
        if lowercase:
            text = text.lower()
        
        return text.strip()
    
    @staticmethod
    def clean_text(text: str, remove_stopwords: bool = False, 
                   min_length: int = 2) -> str:
        """Limpiar texto removiendo palabras muy cortas"""
        if not isinstance(text, str):
            return ""
        
        # Remover puntuación al inicio y final
        text = text.strip(string.punctuation)
        
        # Filtrar palabras muy cortas
        if min_length > 1:
            words = text.split()
            words = [w for w in words if len(w) >= min_length]
            text = ' '.join(words)
        
        return text
    
    @staticmethod
    def extract_technical_terms(text: str) -> List[str]:
        """Extraer términos técnicos del texto"""
        if not isinstance(text, str):
            return []
        
        # Patrones para términos técnicos comunes
        technical_patterns = [
            r'\b(?:acero|aluminio|hierro|cobre|acero\s+inoxidable)\b',
            r'\b(?:válvula|torneado|soldadura|mecanizado|forjado)\b',
            r'\b(?:presión|temperatura|voltaje|corriente|frecuencia)\b',
            r'\b(?:ISO|DIN|ANSI|ASME|IEEE|IEC)\b',
            r'\b\d+(?:\.\d+)?\s*(?:mm|cm|m|in|psi|bar|pa|c|f|k)\b',
            r'\b(?:rosca|macho|hembra|brida|soldable|roscado)\b'
        ]
        
        terms = []
        for pattern in technical_patterns:
            matches = re.findall(pattern, text, re.IGNORECASE)
            terms.extend(matches)
        
        return list(set(terms))
    
    @staticmethod
    def calculate_text_similarity(text1: str, text2: str) -> float:
        """Calcular similitud entre dos textos"""
        from difflib import SequenceMatcher
        
        if not text1 or not text2:
            return 0.0
        
        return SequenceMatcher(None, text1.lower(), text2.lower()).ratio()

# File utilities
class FileUtils:
    """Utilidades para manejo de archivos"""
    
    @staticmethod
    def ensure_directory(path: Union[str, Path]) -> Path:
        """Asegurar que el directorio existe"""
        path = Path(path)
        path.mkdir(parents=True, exist_ok=True)
        return path
    
    @staticmethod
    def save_json(data: Any, filepath: Union[str, Path], 
                  ensure_ascii: bool = False, indent: int = 2) -> None:
        """Guardar datos en formato JSON"""
        filepath = Path(filepath)
        FileUtils.ensure_directory(filepath.parent)
        
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(data, f, ensure_ascii=ensure_ascii, indent=indent)
    
    @staticmethod
    def load_json(filepath: Union[str, Path]) -> Any:
        """Cargar datos desde archivo JSON"""
        with open(filepath, 'r', encoding='utf-8') as f:
            return json.load(f)
    
    @staticmethod
    def save_csv(data: List[Dict], filepath: Union[str, Path]) -> None:
        """Guardar datos en formato CSV"""
        import pandas as pd
        
        filepath = Path(filepath)
        FileUtils.ensure_directory(filepath.parent)
        
        df = pd.DataFrame(data)
        df.to_csv(filepath, index=False, encoding='utf-8')
    
    @staticmethod
    def load_csv(filepath: Union[str, Path]) -> List[Dict]:
        """Cargar datos desde archivo CSV"""
        import pandas as pd
        
        df = pd.read_csv(filepath)
        return df.to_dict('records')

# Database utilities
class DatabaseUtils:
    """Utilidades para bases de datos"""
    
    @staticmethod
    def create_connection_string(db_type: str, **kwargs) -> str:
        """Crear string de conexión para base de datos"""
        if db_type.lower() == "sqlite":
            return f"sqlite:///{kwargs.get('path', 'data.db')}"
        elif db_type.lower() == "postgresql":
            return f"postgresql://{kwargs.get('user', 'user')}:{kwargs.get('password', 'pass')}@{kwargs.get('host', 'localhost')}:{kwargs.get('port', 5432)}/{kwargs.get('database', 'nlp_classification')}"
        else:
            raise ValueError(f"Tipo de base de datos no soportado: {db_type}")

# Performance utilities
class PerformanceMonitor:
    """Monitor de rendimiento"""
    
    def __init__(self):
        self.metrics = {}
        self.start_times = {}
    
    def start_timer(self, operation: str) -> None:
        """Iniciar temporizador para operación"""
        self.start_times[operation] = time.time()
    
    def end_timer(self, operation: str) -> float:
        """Finalizar temporizador y obtener duración"""
        if operation not in self.start_times:
            return 0.0
        
        duration = time.time() - self.start_times[operation]
        self.metrics[operation] = duration
        
        if operation in self.start_times:
            del self.start_times[operation]
        
        return duration
    
    def get_metrics(self) -> Dict[str, float]:
        """Obtener métricas de rendimiento"""
        return self.metrics.copy()
    
    def reset_metrics(self) -> None:
        """Resetear métricas"""
        self.metrics.clear()
        self.start_times.clear()

# Validation utilities
class Validator:
    """Validador de datos"""
    
    @staticmethod
    def validate_text(text: str, min_length: int = 1, max_length: int = 10000) -> bool:
        """Validar texto"""
        if not isinstance(text, str):
            return False
        
        length = len(text.strip())
        return min_length <= length <= max_length
    
    @staticmethod
    def validate_number(value: Union[int, float], min_val: float = None, 
                       max_val: float = None) -> bool:
        """Validar número"""
        try:
            num_val = float(value)
            
            if min_val is not None and num_val < min_val:
                return False
            
            if max_val is not None and num_val > max_val:
                return False
            
            return True
        except (ValueError, TypeError):
            return False
    
    @staticmethod
    def validate_email(email: str) -> bool:
        """Validar formato de email"""
        import re
        pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
        return bool(re.match(pattern, email))

# Utility functions
@lru_cache(maxsize=1000)
def cached_similarity(text1: str, text2: str) -> float:
    """Función de similitud con cache"""
    return TextProcessor.calculate_text_similarity(text1, text2)

def get_timestamp() -> str:
    """Obtener timestamp formateado"""
    return datetime.now().strftime("%Y%m%d_%H%M%S")

def create_data_version(data: Any) -> str:
    """Crear versión hash de datos"""
    return hashlib.md5(str(data).encode()).hexdigest()[:8]

# Exportar funciones principales
__all__ = [
    'setup_logging',
    'FileCache',
    'TextProcessor',
    'FileUtils',
    'DatabaseUtils',
    'PerformanceMonitor',
    'Validator',
    'cached_similarity',
    'get_timestamp',
    'create_data_version'
]
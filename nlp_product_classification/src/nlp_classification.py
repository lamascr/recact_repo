"""
Sistema principal de clasificación NLP para productos industriales
Integra todos los componentes: procesamiento, extracción, clasificación, matching y generación de metadatos
"""

import json
import time
from typing import List, Dict, Any, Optional, Tuple
from dataclasses import dataclass, asdict
from pathlib import Path

# Importar componentes del sistema
from ..config.config import Config
from ..utils.general import setup_logging, FileUtils, PerformanceMonitor
from ..processors.text_processor import IndustrialTextPreprocessor, ProcessingResult
from ..extractors.feature_extractor import IndustrialFeatureExtractor, ExtractedFeatures
from ..classifiers.semantic_classifier import SemanticClassifier, ClassificationResult, TrainingExample
from ..matchers.fuzzy_matcher import FuzzyMatcher, SimilarityMatch, ProductGroup
from ..generators.metadata_generator import MetadataGenerator, GeneratedMetadata

@dataclass
class ProductClassificationResult:
    """Resultado completo de clasificación de producto"""
    product_id: str
    input_data: Dict[str, Any]
    
    # Resultados de procesamiento
    text_processing: ProcessingResult
    
    # Características extraídas
    extracted_features: ExtractedFeatures
    
    # Clasificación semántica
    classification: ClassificationResult
    
    # Metadatos generados
    metadata: GeneratedMetadata
    
    # Productos similares (opcional)
    similar_products: Optional[List[SimilarityMatch]] = None
    
    # Productos en el mismo cluster (opcional)
    cluster_products: Optional[List[str]] = None
    
    # Métricas de procesamiento
    processing_time: float = 0.0
    confidence_score: float = 0.0
    error_message: Optional[str] = None

class ProductClassificationSystem:
    """Sistema principal de clasificación NLP para productos industriales"""
    
    def __init__(self, config: Config = None):
        """Inicializar sistema con configuración"""
        self.config = config or Config()
        
        # Configurar logging
        self.logger = setup_logging(
            self.config.logging.level,
            self.config.logging.file_path
        )
        
        # Inicializar componentes
        self.text_processor = IndustrialTextPreprocessor()
        self.feature_extractor = IndustrialFeatureExtractor()
        self.classifier = None  # Se inicializará cuando se entrene
        self.fuzzy_matcher = None  # Se inicializará cuando se carguen productos
        self.metadata_generator = MetadataGenerator()
        
        # Métricas del sistema
        self.performance_monitor = PerformanceMonitor()
        self.system_stats = {
            'total_processed': 0,
            'successful_classifications': 0,
            'average_processing_time': 0.0,
            'components_initialized': {
                'text_processor': False,
                'feature_extractor': False,
                'classifier': False,
                'fuzzy_matcher': False,
                'metadata_generator': False
            }
        }
        
        # Estado del sistema
        self.is_initialized = False
        self.is_trained = False
        
        self.logger.info("Sistema de clasificación NLP inicializado")
    
    def initialize(self):
        """Inicializar todos los componentes del sistema"""
        self.performance_monitor.start_timer("system_initialization")
        
        try:
            # Inicializar text processor
            self.logger.info("Inicializando procesador de texto...")
            # Ya está inicializado en __init__
            self.system_stats['components_initialized']['text_processor'] = True
            
            # Inicializar extractor de características
            self.logger.info("Inicializando extractor de características...")
            # Ya está inicializado en __init__
            self.system_stats['components_initialized']['feature_extractor'] = True
            
            # Inicializar generador de metadatos
            self.logger.info("Inicializando generador de metadatos...")
            # Ya está inicializado en __init__
            self.system_stats['components_initialized']['metadata_generator'] = True
            
            # Inicializar clasificador si existe modelo entrenado
            model_paths = self.config.get_model_paths()
            classifier_path = model_paths['classifier']
            if Path(classifier_path).exists():
                self.logger.info(f"Cargando clasificador desde {classifier_path}")
                self.classifier = SemanticClassifier(
                    model_name=self.config.model.base_classifier,
                    cache_dir=self.config.cache_dir
                )
                self.classifier.load_model(classifier_path)
                self.system_stats['components_initialized']['classifier'] = True
                self.is_trained = True
            
            # Inicializar fuzzy matcher si existe índice
            similarity_cache_path = Path(self.config.database.vector_db_path) / "similarity_index.cache"
            if similarity_cache_path.exists():
                self.logger.info(f"Cargando índice de similitud desde {similarity_cache_path}")
                self.fuzzy_matcher = FuzzyMatcher(
                    algorithm=self.config.matching.algorithm,
                    similarity_threshold=self.config.matching.similarity_threshold,
                    cache_dir=self.config.cache_dir
                )
                self.fuzzy_matcher.load_index(str(similarity_cache_path))
                self.system_stats['components_initialized']['fuzzy_matcher'] = True
            
            self.is_initialized = True
            initialization_time = self.performance_monitor.end_timer("system_initialization")
            
            self.logger.info(f"Sistema inicializado en {initialization_time:.2f} segundos")
            self.logger.info(f"Componentes activos: {sum(self.system_stats['components_initialized'].values())}/5")
            
        except Exception as e:
            self.logger.error(f"Error durante la inicialización: {e}")
            raise
    
    def train_classifier(self, training_data: List[Dict[str, Any]], 
                        validation_split: float = 0.2) -> Dict[str, Any]:
        """Entrenar el clasificador semántico"""
        
        if not self.is_initialized:
            self.initialize()
        
        self.performance_monitor.start_timer("classifier_training")
        
        try:
            self.logger.info(f"Iniciando entrenamiento con {len(training_data)} ejemplos")
            
            # Preparar datos de entrenamiento
            self.classifier = SemanticClassifier(
                model_name=self.config.model.base_classifier,
                cache_dir=self.config.cache_dir
            )
            
            training_examples = self.classifier.prepare_training_data(training_data)
            
            # Entrenar modelo
            model_paths = self.config.get_model_paths()
            model_output_dir = model_paths['classifier']
            
            training_results = self.classifier.train(
                training_examples=training_examples,
                validation_split=validation_split,
                output_dir=model_output_dir,
                epochs=self.config.model.max_epochs,
                batch_size=self.config.model.batch_size,
                learning_rate=self.config.model.learning_rate
            )
            
            self.system_stats['components_initialized']['classifier'] = True
            self.is_trained = True
            
            training_time = self.performance_monitor.end_timer("classifier_training")
            
            self.logger.info(f"Entrenamiento completado en {training_time:.2f} segundos")
            self.logger.info(f"Resultados del entrenamiento: {training_results}")
            
            return training_results
            
        except Exception as e:
            self.logger.error(f"Error durante el entrenamiento: {e}")
            raise
    
    def load_products_for_matching(self, products: List[Dict[str, Any]]):
        """Cargar productos para fuzzy matching"""
        
        if not self.is_initialized:
            self.initialize()
        
        if not self.fuzzy_matcher:
            self.fuzzy_matcher = FuzzyMatcher(
                algorithm=self.config.matching.algorithm,
                similarity_threshold=self.config.matching.similarity_threshold,
                cache_dir=self.config.cache_dir
            )
        
        self.fuzzy_matcher.add_products(products)
        self.system_stats['components_initialized']['fuzzy_matcher'] = True
        
        # Guardar índice para uso futuro
        similarity_cache_path = Path(self.config.database.vector_db_path) / "similarity_index.cache"
        self.fuzzy_matcher.save_index(str(similarity_cache_path))
        
        self.logger.info(f"Productos cargados para matching: {len(products)}")
    
    def classify_product(self, product_data: Dict[str, Any], 
                        find_similar: bool = True,
                        include_metadata: bool = True) -> ProductClassificationResult:
        """Clasificar un producto completo"""
        
        start_time = time.time()
        product_id = product_data.get('id', f"prod_{self.system_stats['total_processed']}")
        
        self.performance_monitor.start_timer(f"classification_{product_id}")
        
        try:
            # Validar datos de entrada
            if not self._validate_input_data(product_data):
                raise ValueError("Datos de producto inválidos")
            
            # 1. Procesamiento de texto
            text_data = product_data.get('description', '') or product_data.get('name', '')
            text_processing = self.text_processor.process_text(text_data)
            
            # 2. Extracción de características
            extracted_features = self.feature_extractor.extract_features(text_data)
            
            # 3. Clasificación semántica
            classification_result = None
            if self.classifier and self.is_trained:
                # Preparar datos para clasificación
                features_dict = {}
                if extracted_features.materials:
                    features_dict['materials'] = [m.value if hasattr(m, 'value') else m for m in extracted_features.materials]
                if extracted_features.standards:
                    features_dict['standards'] = extracted_features.standards
                
                classification_result = self.classifier.classify(
                    text=text_data,
                    features=features_dict,
                    metadata=product_data.get('metadata', {})
                )
            else:
                # Clasificación simple sin modelo entrenado
                classification_result = self._simple_classification(product_data, text_processing)
            
            # 4. Generación de metadatos
            metadata = None
            if include_metadata:
                metadata = self.metadata_generator.generate_metadata(product_data)
            
            # 5. Búsqueda de productos similares
            similar_products = None
            if find_similar and self.fuzzy_matcher and self.fuzzy_matcher.products:
                try:
                    similar_products = self.fuzzy_matcher.find_similar_products(
                        target_product=product_data,
                        max_results=10,
                        similarity_threshold=self.config.matching.similarity_threshold
                    )
                except Exception as e:
                    self.logger.warning(f"Error buscando productos similares: {e}")
            
            # 6. Calcular confianza general
            confidence_score = self._calculate_overall_confidence(
                text_processing, extracted_features, classification_result, metadata
            )
            
            processing_time = time.time() - start_time
            
            # Crear resultado
            result = ProductClassificationResult(
                product_id=product_id,
                input_data=product_data,
                text_processing=text_processing,
                extracted_features=extracted_features,
                classification=classification_result,
                metadata=metadata,
                similar_products=similar_products,
                processing_time=processing_time,
                confidence_score=confidence_score
            )
            
            # Actualizar estadísticas
            self._update_processing_stats(result)
            
            self.performance_monitor.end_timer(f"classification_{product_id}")
            
            self.logger.info(f"Producto {product_id} clasificado en {processing_time:.2f}s (confianza: {confidence_score:.2f})")
            
            return result
            
        except Exception as e:
            processing_time = time.time() - start_time
            self.logger.error(f"Error clasificando producto {product_id}: {e}")
            
            # Crear resultado de error
            return ProductClassificationResult(
                product_id=product_id,
                input_data=product_data,
                text_processing=ProcessingResult("", "", [], [], [], [], 0.0),
                extracted_features=ExtractedFeatures(None, None, None, [], None, None, None, None, [], [], [], 0.0),
                classification=ClassificationResult("error", 0.0, {}, [], [], 0.0),
                metadata=None,
                processing_time=processing_time,
                confidence_score=0.0,
                error_message=str(e)
            )
    
    def classify_batch(self, products_data: List[Dict[str, Any]], 
                      find_similar: bool = True,
                      include_metadata: bool = True,
                      batch_size: int = 32) -> List[ProductClassificationResult]:
        """Clasificar lote de productos"""
        
        self.logger.info(f"Iniciando clasificación por lotes de {len(products_data)} productos")
        
        results = []
        
        for i in range(0, len(products_data), batch_size):
            batch = products_data[i:i + batch_size]
            batch_results = []
            
            for product_data in batch:
                result = self.classify_product(
                    product_data, 
                    find_similar=find_similar,
                    include_metadata=include_metadata
                )
                batch_results.append(result)
            
            results.extend(batch_results)
            
            self.logger.info(f"Lote {i//batch_size + 1}/{(len(products_data)-1)//batch_size + 1} completado")
        
        self.logger.info(f"Clasificación por lotes completada: {len(results)} productos procesados")
        
        return results
    
    def _validate_input_data(self, product_data: Dict[str, Any]) -> bool:
        """Validar datos de entrada"""
        if not isinstance(product_data, dict):
            return False
        
        # Verificar que tenga al menos nombre o descripción
        has_text_content = bool(
            product_data.get('name') or 
            product_data.get('description')
        )
        
        return has_text_content
    
    def _simple_classification(self, product_data: Dict[str, Any], 
                             text_processing: ProcessingResult) -> ClassificationResult:
        """Clasificación simple sin modelo entrenado"""
        
        text = text_processing.cleaned_text.lower()
        
        # Reglas simples de clasificación
        category_rules = {
            'Válvulas': [r'válvula', r'valve'],
            'Bombas': [r'bomba', r'pump'],
            'Motores': [r'motor', r'engine'],
            'Sensores': [r'sensor', r'probe'],
            'Actuadores': [r'actuador', r'actuator'],
            'Filtros': [r'filtro', r'filter'],
            'Tuberías': [r'tubería', r'pipe', r'conduit']
        }
        
        predicted_category = "General"
        confidence = 0.5
        
        for category, patterns in category_rules.items():
            for pattern in patterns:
                if re.search(pattern, text, re.IGNORECASE):
                    predicted_category = category
                    confidence = 0.7
                    break
            if confidence > 0.5:
                break
        
        return ClassificationResult(
            predicted_category=predicted_category,
            confidence=confidence,
            all_probabilities={predicted_category: confidence},
            hierarchical_path=[predicted_category],
            features_used=list(text_processing.technical_terms),
            processing_time=0.0
        )
    
    def _calculate_overall_confidence(self, 
                                    text_processing: ProcessingResult,
                                    extracted_features: ExtractedFeatures,
                                    classification: ClassificationResult,
                                    metadata: GeneratedMetadata) -> float:
        """Calcular confianza general del procesamiento"""
        
        confidence_factors = []
        
        # Factor 1: Procesamiento de texto
        text_confidence = text_processing.confidence_score
        confidence_factors.append(text_confidence)
        
        # Factor 2: Extracción de características
        feature_confidence = extracted_features.overall_confidence
        confidence_factors.append(feature_confidence)
        
        # Factor 3: Clasificación
        class_confidence = classification.confidence if classification else 0.5
        confidence_factors.append(class_confidence)
        
        # Factor 4: Metadatos
        meta_confidence = metadata.generation_confidence if metadata else 0.5
        confidence_factors.append(meta_confidence)
        
        # Calcular promedio
        overall_confidence = sum(confidence_factors) / len(confidence_factors)
        
        return min(overall_confidence, 1.0)
    
    def _update_processing_stats(self, result: ProductClassificationResult):
        """Actualizar estadísticas de procesamiento"""
        self.system_stats['total_processed'] += 1
        
        if result.error_message is None:
            self.system_stats['successful_classifications'] += 1
        
        # Actualizar tiempo promedio
        total = self.system_stats['total_processed']
        current_avg = self.system_stats['average_processing_time']
        self.system_stats['average_processing_time'] = (
            (current_avg * (total - 1) + result.processing_time) / total
        )
    
    def cluster_products(self, similarity_threshold: float = 0.85) -> List[ProductGroup]:
        """Clusterizar productos similares"""
        
        if not self.fuzzy_matcher or not self.fuzzy_matcher.products:
            self.logger.warning("No hay productos cargados para clustering")
            return []
        
        self.logger.info(f"Iniciando clustering con umbral {similarity_threshold}")
        
        clusters = self.fuzzy_matcher.cluster_similar_products(
            similarity_threshold=similarity_threshold,
            min_cluster_size=2
        )
        
        self.logger.info(f"Clustering completado: {len(clusters)} clusters encontrados")
        
        return clusters
    
    def export_results(self, results: List[ProductClassificationResult], 
                      output_dir: str,
                      formats: List[str] = ['json', 'csv']):
        """Exportar resultados de clasificación"""
        
        output_path = Path(output_dir)
        output_path.mkdir(parents=True, exist_ok=True)
        
        # Preparar datos para exportación
        export_data = []
        for result in results:
            result_dict = {
                'product_id': result.product_id,
                'input_data': result.input_data,
                'classification': asdict(result.classification) if result.classification else None,
                'extracted_features': asdict(result.extracted_features) if result.extracted_features else None,
                'metadata': asdict(result.metadata) if result.metadata else None,
                'processing_time': result.processing_time,
                'confidence_score': result.confidence_score,
                'error_message': result.error_message
            }
            export_data.append(result_dict)
        
        # Exportar en diferentes formatos
        if 'json' in formats:
            json_path = output_path / "classification_results.json"
            FileUtils.save_json(export_data, json_path)
            self.logger.info(f"Resultados exportados a JSON: {json_path}")
        
        if 'csv' in formats:
            # Simplificar datos para CSV
            csv_data = []
            for result in results:
                csv_row = {
                    'product_id': result.product_id,
                    'predicted_category': result.classification.predicted_category if result.classification else '',
                    'confidence': result.classification.confidence if result.classification else 0,
                    'materials': ','.join(result.extracted_features.materials) if result.extracted_features else '',
                    'standards': ','.join(result.extracted_features.standards) if result.extracted_features else '',
                    'auto_tags': ','.join(result.metadata.auto_tags) if result.metadata else '',
                    'processing_time': result.processing_time,
                    'overall_confidence': result.confidence_score
                }
                csv_data.append(csv_row)
            
            csv_path = output_path / "classification_results.csv"
            FileUtils.save_csv(csv_data, csv_path)
            self.logger.info(f"Resultados exportados a CSV: {csv_path}")
    
    def get_system_statistics(self) -> Dict[str, Any]:
        """Obtener estadísticas del sistema"""
        
        stats = {
            'system_status': {
                'initialized': self.is_initialized,
                'trained': self.is_trained,
                'components_active': sum(self.system_stats['components_initialized'].values())
            },
            'processing_stats': self.system_stats,
            'performance_metrics': self.performance_monitor.get_metrics(),
            'component_stats': {
                'classifier': self.classifier.get_statistics() if self.classifier else {},
                'fuzzy_matcher': self.fuzzy_matcher.get_statistics() if self.fuzzy_matcher else {},
                'metadata_generator': self.metadata_generator.get_statistics()
            }
        }
        
        return stats
    
    def save_system_state(self, filepath: str):
        """Guardar estado del sistema"""
        
        state = {
            'config': asdict(self.config),
            'system_stats': self.system_stats,
            'is_initialized': self.is_initialized,
            'is_trained': self.is_trained
        }
        
        FileUtils.save_json(state, filepath)
        self.logger.info(f"Estado del sistema guardado en {filepath}")
    
    def load_system_state(self, filepath: str):
        """Cargar estado del sistema"""
        
        state = FileUtils.load_json(filepath)
        
        # Restaurar configuración
        if 'config' in state:
            # Crear nueva configuración basada en el estado guardado
            pass  # La configuración se carga automáticamente
        
        # Restaurar estado
        self.system_stats = state.get('system_stats', {})
        self.is_initialized = state.get('is_initialized', False)
        self.is_trained = state.get('is_trained', False)
        
        self.logger.info(f"Estado del sistema cargado desde {filepath}")
        
        # Re-inicializar si es necesario
        if self.is_initialized:
            self.initialize()

# Import regex para clasificación simple
import re

# Exportar clase principal
__all__ = [
    'ProductClassificationSystem',
    'ProductClassificationResult'
]
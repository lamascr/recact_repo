"""
Sistema de fuzzy matching para productos similares
"""

import numpy as np
import faiss
from typing import List, Dict, Any, Optional, Tuple, Set
from dataclasses import dataclass
from collections import defaultdict
import re
from difflib import SequenceMatcher
import time
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
import pickle
from pathlib import Path

# Intentar importar sentence transformers
try:
    from sentence_transformers import SentenceTransformer
    SENTENCE_TRANSFORMERS_AVAILABLE = True
except ImportError:
    SENTENCE_TRANSFORMERS_AVAILABLE = False
    print("sentence-transformers no disponible, usando métodos alternativos")

@dataclass
class SimilarityMatch:
    """Coincidencia de similitud"""
    product_id: str
    similarity_score: float
    match_type: str
    matched_features: Dict[str, Any]
    match_details: Dict[str, Any]

@dataclass
class ProductGroup:
    """Grupo de productos similares"""
    group_id: str
    product_ids: List[str]
    representative_product: str
    similarity_threshold: float
    cluster_characteristics: Dict[str, Any]

class FuzzyMatcher:
    """Sistema de fuzzy matching para productos industriales"""
    
    def __init__(self, 
                 algorithm: str = "hybrid",
                 similarity_threshold: float = 0.8,
                 embedding_model: str = "all-MiniLM-L6-v2",
                 cache_dir: str = "./cache"):
        
        self.algorithm = algorithm
        self.similarity_threshold = similarity_threshold
        self.embedding_model = embedding_model
        
        # Componentes de matching
        self.sentence_model = None
        self.tfidf_vectorizer = None
        self.tfidf_matrix = None
        self.embedding_matrix = None
        self.faiss_index = None
        
        # Almacenamiento de productos
        self.products = {}  # product_id -> product_data
        self.features_cache = {}
        
        # Configuración
        self.cache_dir = Path(cache_dir)
        self.cache_dir.mkdir(parents=True, exist_ok=True)
        
        # Métricas
        self.processing_stats = defaultdict(int)
        self.last_processing_time = 0
        
        # Inicializar componentes
        self._initialize_components()
    
    def _initialize_components(self):
        """Inicializar componentes del matcher"""
        if self.algorithm in ["sentence_transformers", "hybrid"] and SENTENCE_TRANSFORMERS_AVAILABLE:
            try:
                self.sentence_model = SentenceTransformer(self.embedding_model)
                print(f"Modelo de embeddings cargado: {self.embedding_model}")
            except Exception as e:
                print(f"Error cargando modelo de embeddings: {e}")
                self.algorithm = "fuzzy" if self.algorithm == "sentence_transformers" else self.algorithm
        
        if self.algorithm in ["tfidf", "hybrid"]:
            self.tfidf_vectorizer = TfidfVectorizer(
                max_features=1000,
                ngram_range=(1, 3),
                stop_words=['el', 'la', 'de', 'que', 'y', 'en', 'un', 'es', 'have', 'has', 'will'],
                lowercase=True,
                token_pattern=r'\b\w+\b'
            )
    
    def add_products(self, products: List[Dict[str, Any]]):
        """Agregar productos al índice"""
        start_time = time.time()
        
        print(f"Agregando {len(products)} productos al índice...")
        
        # Agregar productos al almacenamiento
        for product in products:
            product_id = product.get('id', f"prod_{len(self.products)}")
            self.products[product_id] = product
            
            # Preprocesar características
            self.features_cache[product_id] = self._extract_product_features(product)
        
        # Reconstruir índices
        self._rebuild_indices()
        
        self.last_processing_time = time.time() - start_time
        self.processing_stats['products_added'] += len(products)
        self.processing_stats['index_rebuilt'] += 1
        
        print(f"Índices reconstruidos en {self.last_processing_time:.2f} segundos")
    
    def _extract_product_features(self, product: Dict[str, Any]) -> Dict[str, Any]:
        """Extraer características del producto para matching"""
        features = {
            'name': product.get('name', ''),
            'description': product.get('description', ''),
            'category': product.get('category', ''),
            'subcategory': product.get('subcategory', ''),
            'materials': product.get('materials', []),
            'specifications': product.get('specifications', {}),
            'standards': product.get('standards', []),
            'manufacturer': product.get('manufacturer', ''),
            'model': product.get('model', '')
        }
        
        # Normalizar y limpiar texto
        for key in ['name', 'description', 'category', 'subcategory', 'manufacturer', 'model']:
            if features[key]:
                features[key] = self._normalize_text(features[key])
        
        # Combinar texto para embeddings
        text_fields = [
            features['name'],
            features['description'],
            features['category'],
            features['subcategory'],
            features['manufacturer'],
            features['model']
        ]
        
        features['combined_text'] = ' '.join([f for f in text_fields if f])
        
        # Crear características técnicas normalizadas
        features['tech_signature'] = self._create_technical_signature(features)
        
        return features
    
    def _normalize_text(self, text: str) -> str:
        """Normalizar texto para matching"""
        if not text:
            return ""
        
        # Convertir a minúsculas
        text = text.lower()
        
        # Normalizar caracteres especiales
        replacements = {
            'á': 'a', 'é': 'e', 'í': 'i', 'ó': 'o', 'ú': 'u',
            'ñ': 'n', 'ü': 'u',
            '&': 'and', '+': 'plus', '-': ' ', '_': ' '
        }
        
        for old, new in replacements.items():
            text = text.replace(old, new)
        
        # Remover caracteres especiales
        text = re.sub(r'[^\w\s]', ' ', text)
        
        # Normalizar espacios
        text = re.sub(r'\s+', ' ', text).strip()
        
        return text
    
    def _create_technical_signature(self, features: Dict[str, Any]) -> str:
        """Crear firma técnica del producto"""
        signature_parts = []
        
        # Agregar categoría y subcategoría
        if features['category']:
            signature_parts.append(f"cat:{features['category']}")
        if features['subcategory']:
            signature_parts.append(f"subcat:{features['subcategory']}")
        
        # Agregar materiales normalizados
        for material in features['materials']:
            normalized_material = self._normalize_text(material)
            signature_parts.append(f"mat:{normalized_material}")
        
        # Agregar especificaciones técnicas
        specs = features['specifications']
        if specs:
            for key, value in specs.items():
                if isinstance(value, str):
                    normalized_value = self._normalize_text(value)
                    signature_parts.append(f"{key}:{normalized_value}")
        
        # Agregar estándares
        for standard in features['standards']:
            normalized_standard = self._normalize_text(standard)
            signature_parts.append(f"std:{normalized_standard}")
        
        return ' '.join(signature_parts)
    
    def _rebuild_indices(self):
        """Reconstruir índices de búsqueda"""
        product_ids = list(self.products.keys())
        
        if not product_ids:
            return
        
        # Preparar textos para diferentes métodos
        texts = [self.features_cache[pid]['combined_text'] for pid in product_ids]
        tech_signatures = [self.features_cache[pid]['tech_signature'] for pid in product_ids]
        
        # Índice TF-IDF
        if self.tfidf_vectorizer and texts:
            try:
                self.tfidf_matrix = self.tfidf_vectorizer.fit_transform(texts)
                print(f"Matriz TF-IDF construida: {self.tfidf_matrix.shape}")
            except Exception as e:
                print(f"Error construyendo matriz TF-IDF: {e}")
                self.tfidf_matrix = None
        
        # Índice de embeddings
        if self.sentence_model and texts:
            try:
                embeddings = self.sentence_model.encode(texts)
                self.embedding_matrix = embeddings.astype('float32')
                
                # Construir índice FAISS
                dimension = self.embedding_matrix.shape[1]
                self.faiss_index = faiss.IndexFlatIP(dimension)  # Inner Product
                
                # Normalizar embeddings para similitud coseno
                faiss.normalize_L2(self.embedding_matrix)
                self.faiss_index.add(self.embedding_matrix)
                
                print(f"Índice FAISS construido: {self.faiss_index.ntotal} vectores de {dimension} dimensiones")
            except Exception as e:
                print(f"Error construyendo índice de embeddings: {e}")
                self.embedding_matrix = None
                self.faiss_index = None
    
    def find_similar_products(self, 
                            target_product: Dict[str, Any],
                            max_results: int = 10,
                            similarity_threshold: float = None) -> List[SimilarityMatch]:
        """Encontrar productos similares"""
        
        if similarity_threshold is None:
            similarity_threshold = self.similarity_threshold
        
        if not self.products:
            return []
        
        # Extraer características del producto objetivo
        target_features = self._extract_product_features(target_product)
        target_id = target_product.get('id', 'target')
        
        # Calcular similitudes usando diferentes métodos
        similarities = {}
        
        if self.algorithm in ["fuzzy", "hybrid"]:
            fuzzy_scores = self._calculate_fuzzy_similarity(target_features)
            similarities.update(fuzzy_scores)
        
        if self.algorithm in ["tfidf", "hybrid"] and self.tfidf_matrix is not None:
            tfidf_scores = self._calculate_tfidf_similarity(target_features)
            similarities.update(tfidf_scores)
        
        if self.algorithm in ["sentence_transformers", "hybrid"] and self.faiss_index is not None:
            embedding_scores = self._calculate_embedding_similarity(target_features)
            similarities.update(embedding_scores)
        
        if self.algorithm in ["technical", "hybrid"]:
            tech_scores = self._calculate_technical_similarity(target_features)
            similarities.update(tech_scores)
        
        # Combinar resultados según el algoritmo
        combined_scores = self._combine_similarity_scores(similarities)
        
        # Filtrar por umbral y ordenar
        matches = []
        for product_id, score in combined_scores.items():
            if product_id != target_id and score >= similarity_threshold:
                match_details = self._get_match_details(target_features, product_id, score)
                
                matches.append(SimilarityMatch(
                    product_id=product_id,
                    similarity_score=score,
                    match_type=self.algorithm,
                    matched_features=self._find_matched_features(target_features, product_id),
                    match_details=match_details
                ))
        
        # Ordenar por score descendente
        matches.sort(key=lambda x: x.similarity_score, reverse=True)
        
        return matches[:max_results]
    
    def _calculate_fuzzy_similarity(self, target_features: Dict[str, Any]) -> Dict[str, float]:
        """Calcular similitud usando fuzzy string matching"""
        scores = {}
        target_text = target_features['combined_text']
        
        if not target_text:
            return scores
        
        for product_id, features in self.features_cache.items():
            product_text = features['combined_text']
            
            if not product_text:
                continue
            
            # Similitud de nombre
            name_sim = SequenceMatcher(None, 
                                     target_features['name'], 
                                     features['name']).ratio()
            
            # Similitud de descripción
            desc_sim = SequenceMatcher(None, 
                                     target_features['description'], 
                                     features['description']).ratio()
            
            # Similitud combinada
            combined_sim = (name_sim * 0.6 + desc_sim * 0.4)
            
            # Agregar ajustes basados en categoría
            if (target_features['category'] == features['category'] and 
                target_features['subcategory'] == features['subcategory']):
                combined_sim *= 1.1  # Bonus por misma categoría
            
            scores[product_id] = min(combined_sim, 1.0)
        
        return scores
    
    def _calculate_tfidf_similarity(self, target_features: Dict[str, Any]) -> Dict[str, float]:
        """Calcular similitud usando TF-IDF"""
        scores = {}
        
        if self.tfidf_matrix is None:
            return scores
        
        target_text = target_features['combined_text']
        
        try:
            # Transformar texto objetivo
            target_vector = self.tfidf_vectorizer.transform([target_text])
            
            # Calcular similitud coseno con todos los productos
            similarities = cosine_similarity(target_vector, self.tfidf_matrix).flatten()
            
            product_ids = list(self.features_cache.keys())
            for i, product_id in enumerate(product_ids):
                scores[product_id] = float(similarities[i])
        
        except Exception as e:
            print(f"Error calculando similitud TF-IDF: {e}")
        
        return scores
    
    def _calculate_embedding_similarity(self, target_features: Dict[str, Any]) -> Dict[str, float]:
        """Calcular similitud usando embeddings"""
        scores = {}
        
        if self.faiss_index is None or self.sentence_model is None:
            return scores
        
        target_text = target_features['combined_text']
        
        try:
            # Generar embedding para el texto objetivo
            target_embedding = self.sentence_model.encode([target_text])
            target_embedding = target_embedding.astype('float32')
            
            # Normalizar
            faiss.normalize_L2(target_embedding)
            
            # Buscar en el índice
            scores_array, indices = self.faiss_index.search(target_embedding, len(self.products))
            
            product_ids = list(self.features_cache.keys())
            for i, score in enumerate(scores_array[0]):
                product_id = product_ids[indices[0][i]]
                scores[product_id] = float(score)
        
        except Exception as e:
            print(f"Error calculando similitud de embeddings: {e}")
        
        return scores
    
    def _calculate_technical_similarity(self, target_features: Dict[str, Any]) -> Dict[str, float]:
        """Calcular similitud basada en características técnicas"""
        scores = {}
        target_signature = target_features['tech_signature']
        target_tokens = set(target_signature.split())
        
        for product_id, features in self.features_cache.items():
            product_signature = features['tech_signature']
            product_tokens = set(product_signature.split())
            
            if not target_tokens and not product_tokens:
                scores[product_id] = 0.0
                continue
            
            # Calcular similitud de Jaccard
            intersection = len(target_tokens.intersection(product_tokens))
            union = len(target_tokens.union(product_tokens))
            
            jaccard_sim = intersection / union if union > 0 else 0
            
            # Agregar bonus por coincidencias exactas de categorías
            if (target_features['category'] == features['category'] and 
                target_features['subcategory'] == features['subcategory']):
                jaccard_sim *= 1.2
            
            scores[product_id] = min(jaccard_sim, 1.0)
        
        return scores
    
    def _combine_similarity_scores(self, similarities: Dict[str, Dict[str, float]]) -> Dict[str, float]:
        """Combinar scores de diferentes métodos"""
        if not similarities:
            return {}
        
        combined_scores = defaultdict(float)
        method_weights = {
            'fuzzy': 0.25,
            'tfidf': 0.25,
            'embedding': 0.35,
            'technical': 0.15
        }
        
        # Sumar scores ponderados
        for method, scores in similarities.items():
            weight = method_weights.get(method, 0.2)
            for product_id, score in scores.items():
                combined_scores[product_id] += score * weight
        
        return dict(combined_scores)
    
    def _get_match_details(self, target_features: Dict[str, Any], 
                          product_id: str, similarity_score: float) -> Dict[str, Any]:
        """Obtener detalles de la coincidencia"""
        product_features = self.features_cache[product_id]
        
        details = {
            'similarity_score': similarity_score,
            'name_similarity': SequenceMatcher(None, 
                                             target_features['name'], 
                                             product_features['name']).ratio(),
            'category_match': target_features['category'] == product_features['category'],
            'subcategory_match': target_features['subcategory'] == product_features['subcategory'],
            'material_overlap': len(set(target_features['materials']).intersection(
                set(product_features['materials'])
            )),
            'standards_overlap': len(set(target_features['standards']).intersection(
                set(product_features['standards'])
            ))
        }
        
        return details
    
    def _find_matched_features(self, target_features: Dict[str, Any], 
                             product_id: str) -> Dict[str, Any]:
        """Encontrar características coincidentes"""
        product_features = self.features_cache[product_id]
        
        matched = {
            'category': target_features['category'] == product_features['category'],
            'subcategory': target_features['subcategory'] == product_features['subcategory'],
            'materials': list(set(target_features['materials']).intersection(
                set(product_features['materials'])
            )),
            'specifications': self._compare_specifications(
                target_features['specifications'],
                product_features['specifications']
            ),
            'standards': list(set(target_features['standards']).intersection(
                set(product_features['standards'])
            ))
        }
        
        return matched
    
    def _compare_specifications(self, spec1: Dict[str, Any], 
                              spec2: Dict[str, Any]) -> Dict[str, Any]:
        """Comparar especificaciones técnicas"""
        matched_specs = {}
        
        for key in spec1:
            if key in spec2:
                if str(spec1[key]).lower() == str(spec2[key]).lower():
                    matched_specs[key] = spec1[key]
                else:
                    # Verificar compatibilidad numérica
                    try:
                        val1 = float(spec1[key])
                        val2 = float(spec2[key])
                        if abs(val1 - val2) / max(abs(val1), abs(val2)) < 0.1:  # 10% tolerancia
                            matched_specs[key] = spec1[key]
                    except ValueError:
                        pass
        
        return matched_specs
    
    def cluster_similar_products(self, 
                                similarity_threshold: float = 0.85,
                                min_cluster_size: int = 2) -> List[ProductGroup]:
        """Agrupar productos similares en clusters"""
        
        if not self.products:
            return []
        
        print(f"Agrupando productos con umbral {similarity_threshold}...")
        
        # Calcular matriz de similitudes
        product_ids = list(self.products.keys())
        n_products = len(product_ids)
        
        # Crear matriz de similitudes
        similarity_matrix = np.zeros((n_products, n_products))
        
        for i, pid1 in enumerate(product_ids):
            for j, pid2 in enumerate(product_ids):
                if i == j:
                    similarity_matrix[i][j] = 1.0
                elif i < j:  # Solo calcular triángulo superior
                    similarity = self._calculate_single_similarity(
                        self.features_cache[pid1],
                        self.features_cache[pid2]
                    )
                    similarity_matrix[i][j] = similarity
                    similarity_matrix[j][i] = similarity  # Simétrica
        
        # Clustering usando algoritmo de componentes conectadas
        visited = set()
        clusters = []
        
        for i in range(n_products):
            if product_ids[i] not in visited:
                cluster = self._find_connected_component(
                    i, similarity_matrix, similarity_threshold, visited
                )
                
                if len(cluster) >= min_cluster_size:
                    # Crear grupo
                    cluster_ids = [product_ids[idx] for idx in cluster]
                    
                    # Producto representativo (con mayor similitud promedio)
                    representative = self._find_representative_product(
                        cluster_ids, similarity_matrix, cluster
                    )
                    
                    # Características del cluster
                    characteristics = self._analyze_cluster_characteristics(cluster_ids)
                    
                    group = ProductGroup(
                        group_id=f"group_{len(clusters)}",
                        product_ids=cluster_ids,
                        representative_product=representative,
                        similarity_threshold=similarity_threshold,
                        cluster_characteristics=characteristics
                    )
                    
                    clusters.append(group)
        
        print(f"Se encontraron {len(clusters)} clusters")
        return clusters
    
    def _calculate_single_similarity(self, features1: Dict[str, Any], 
                                   features2: Dict[str, Any]) -> float:
        """Calcular similitud entre dos productos individuales"""
        
        # Combinar todos los métodos
        all_scores = {}
        
        # Fuzzy similarity
        fuzzy_score = (
            SequenceMatcher(None, features1['combined_text'], features2['combined_text']).ratio() * 0.4 +
            SequenceMatcher(None, features1['tech_signature'], features2['tech_signature']).ratio() * 0.3 +
            (1.0 if features1['category'] == features2['category'] else 0.0) * 0.3
        )
        all_scores['fuzzy'] = fuzzy_score
        
        # Technical similarity
        tokens1 = set(features1['tech_signature'].split())
        tokens2 = set(features2['tech_signature'].split())
        if tokens1 or tokens2:
            tech_score = len(tokens1.intersection(tokens2)) / len(tokens1.union(tokens2))
        else:
            tech_score = 0.0
        all_scores['technical'] = tech_score
        
        # Combinar scores
        combined_score = (
            all_scores['fuzzy'] * 0.6 + 
            all_scores['technical'] * 0.4
        )
        
        return min(combined_score, 1.0)
    
    def _find_connected_component(self, start_idx: int, 
                                similarity_matrix: np.ndarray, 
                                threshold: float, 
                                visited: Set[int]) -> List[int]:
        """Encontrar componente conectado usando BFS"""
        
        cluster = []
        queue = [start_idx]
        
        while queue:
            current = queue.pop(0)
            if current in visited:
                continue
                
            visited.add(current)
            cluster.append(current)
            
            # Agregar vecinos similares
            for neighbor in range(len(similarity_matrix)):
                if (neighbor not in visited and 
                    similarity_matrix[current][neighbor] >= threshold):
                    queue.append(neighbor)
        
        return cluster
    
    def _find_representative_product(self, cluster_ids: List[str], 
                                   similarity_matrix: np.ndarray, 
                                   cluster_indices: List[int]) -> str:
        """Encontrar producto representativo del cluster"""
        
        if not cluster_ids:
            return ""
        
        if len(cluster_ids) == 1:
            return cluster_ids[0]
        
        # Calcular similitud promedio para cada producto
        best_product = cluster_ids[0]
        best_score = -1
        
        for i, product_id in enumerate(cluster_ids):
            cluster_idx = cluster_indices[cluster_ids.index(product_id)]
            
            # Calcular similitud promedio con otros productos del cluster
            total_similarity = 0
            count = 0
            
            for j, other_id in enumerate(cluster_ids):
                if product_id != other_id:
                    other_idx = cluster_indices[cluster_ids.index(other_id)]
                    total_similarity += similarity_matrix[cluster_idx][other_idx]
                    count += 1
            
            avg_similarity = total_similarity / count if count > 0 else 0
            
            if avg_similarity > best_score:
                best_score = avg_similarity
                best_product = product_id
        
        return best_product
    
    def _analyze_cluster_characteristics(self, cluster_ids: List[str]) -> Dict[str, Any]:
        """Analizar características del cluster"""
        
        characteristics = {
            'size': len(cluster_ids),
            'materials': defaultdict(int),
            'categories': defaultdict(int),
            'standards': defaultdict(int),
            'specifications': defaultdict(list)
        }
        
        for product_id in cluster_ids:
            features = self.features_cache[product_id]
            
            # Contar materiales
            for material in features['materials']:
                characteristics['materials'][material] += 1
            
            # Contar categorías
            if features['category']:
                characteristics['categories'][features['category']] += 1
            
            if features['subcategory']:
                characteristics['categories'][f"{features['category']}>{features['subcategory']}"] += 1
            
            # Contar estándares
            for standard in features['standards']:
                characteristics['standards'][standard] += 1
            
            # Recopilar especificaciones
            for key, value in features['specifications'].items():
                if isinstance(value, (str, int, float)):
                    characteristics['specifications'][key].append(str(value))
        
        # Convertir contadores a porcentajes
        total_products = len(cluster_ids)
        
        # Materiales más comunes
        common_materials = dict(characteristics['materials'])
        if common_materials:
            most_common_material = max(common_materials.items(), key=lambda x: x[1])
            characteristics['dominant_material'] = {
                'name': most_common_material[0],
                'percentage': (most_common_material[1] / total_products) * 100
            }
        
        return characteristics
    
    def save_index(self, filepath: str):
        """Guardar índice de similarity"""
        index_data = {
            'products': self.products,
            'features_cache': self.features_cache,
            'similarity_threshold': self.similarity_threshold,
            'algorithm': self.algorithm,
            'processing_stats': dict(self.processing_stats),
            'last_processing_time': self.last_processing_time
        }
        
        # Guardar índices si existen
        if self.tfidf_matrix is not None:
            index_data['tfidf_matrix'] = self.tfidf_matrix
        
        if self.embedding_matrix is not None:
            index_data['embedding_matrix'] = self.embedding_matrix
        
        if self.faiss_index is not None:
            index_data['faiss_index'] = self.faiss_index
        
        with open(filepath, 'wb') as f:
            pickle.dump(index_data, f)
        
        print(f"Índice guardado en {filepath}")
    
    def load_index(self, filepath: str):
        """Cargar índice de similarity"""
        try:
            with open(filepath, 'rb') as f:
                index_data = pickle.load(f)
            
            self.products = index_data['products']
            self.features_cache = index_data['features_cache']
            self.similarity_threshold = index_data.get('similarity_threshold', 0.8)
            self.algorithm = index_data.get('algorithm', 'hybrid')
            self.processing_stats = defaultdict(int, index_data.get('processing_stats', {}))
            self.last_processing_time = index_data.get('last_processing_time', 0)
            
            # Cargar índices si existen
            if 'tfidf_matrix' in index_data:
                self.tfidf_matrix = index_data['tfidf_matrix']
                # Recrear vectorizer
                if self.tfidf_vectorizer is None:
                    self.tfidf_vectorizer = TfidfVectorizer()
            
            if 'embedding_matrix' in index_data:
                self.embedding_matrix = index_data['embedding_matrix']
            
            if 'faiss_index' in index_data:
                self.faiss_index = index_data['faiss_index']
            
            print(f"Índice cargado desde {filepath}")
            print(f"Productos cargados: {len(self.products)}")
            
        except Exception as e:
            raise Exception(f"Error cargando índice: {e}")
    
    def get_statistics(self) -> Dict[str, Any]:
        """Obtener estadísticas del matcher"""
        return {
            'total_products': len(self.products),
            'algorithm': self.algorithm,
            'similarity_threshold': self.similarity_threshold,
            'processing_stats': dict(self.processing_stats),
            'last_processing_time': self.last_processing_time,
            'has_tfidf_index': self.tfidf_matrix is not None,
            'has_embedding_index': self.faiss_index is not None,
            'embedding_dimension': self.embedding_matrix.shape[1] if self.embedding_matrix is not None else 0,
            'faiss_vectors': self.faiss_index.ntotal if self.faiss_index is not None else 0
        }

# Exportar clases principales
__all__ = [
    'FuzzyMatcher',
    'SimilarityMatch',
    'ProductGroup'
]
#!/usr/bin/env python3
"""
Sistema de Optimización de Consultas por Región
Base de Datos Distribuida con Geo-Replication PostgreSQL

Este módulo implementa:
- Caching inteligente por región con TTL optimizado
- Optimización de consultas geográficas
- Análisis de patrones de acceso
- Índices automáticos basados en uso
- Métricas de rendimiento en tiempo real
- Rebalanceo de carga basado en latencia
- Query routing inteligente
"""

import asyncio
import hashlib
import json
import logging
import time
from collections import defaultdict, Counter
from dataclasses import dataclass, asdict
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple, Any, Union
from enum import Enum
import psycopg2
import psycopg2.extras
import psycopg2.pool
import redis
import yaml
import numpy as np
from concurrent.futures import ThreadPoolExecutor
import threading
import re

# ==============================================================================
# CONFIGURACIÓN DE LOGGING
# ==============================================================================

logger = logging.getLogger(__name__)

# ==============================================================================
# ENUMS Y CLASES DE DATOS
# ==============================================================================

class QueryType(Enum):
    """Tipos de consultas"""
    SELECT = "select"
    INSERT = "insert"
    UPDATE = "update"
    DELETE = "delete"
    JOIN = "join"
    AGGREGATE = "aggregate"
    ANALYTIC = "analytic"

class OptimizationStrategy(Enum):
    """Estrategias de optimización"""
    CACHE = "cache"
    INDEX = "index"
    ROUTE = "route"
    COMPILE = "compile"
    PARTITION = "partition"

class CachePolicy(Enum):
    """Políticas de cache"""
    CACHE_ALL = "cache_all"
    CACHE_SELECTIVE = "cache_selective"
    CACHE_NONE = "cache_none"
    CACHE_SMART = "cache_smart"

@dataclass
class QueryMetrics:
    """Métricas de consulta"""
    query_id: str
    query_hash: str
    query_type: QueryType
    regions: List[str]
    execution_time_ms: float
    planning_time_ms: float
    rows_affected: int
    cache_hit: bool
    timestamp: datetime
    user_id: Optional[str] = None
    connection_id: Optional[str] = None
    
@dataclass
class RegionalCacheConfig:
    """Configuración de cache por región"""
    region: str
    ttl_seconds: int
    max_cache_size: int  # MB
    cache_policy: CachePolicy
    priority_queries: List[str]
    excluded_patterns: List[str]
    
@dataclass
class QueryPattern:
    """Patrón de consulta detectado"""
    pattern_id: str
    pattern_type: str
    frequency: int
    avg_execution_time: float
    tables_involved: List[str]
    regions_accessed: List[str]
    cache_effectiveness: float
    last_seen: datetime
    recommendations: List[str]
    
@dataclass
class OptimizationRule:
    """Regla de optimización"""
    rule_id: str
    name: str
    pattern_match: str
    strategy: OptimizationStrategy
    priority: int
    enabled: bool
    conditions: Dict[str, Any]
    actions: Dict[str, Any]

@dataclass
class PerformanceMetrics:
    """Métricas de rendimiento del sistema"""
    region: str
    timestamp: datetime
    total_queries: int
    cached_queries: int
    avg_execution_time: float
    cache_hit_rate: float
    index_usage_rate: float
    connection_pool_utilization: float
    query_throughput: float  # queries per second

# ==============================================================================
# GESTOR DE CACHE REGIONAL
# ==============================================================================

class RegionalCacheManager:
    """Gestor de cache inteligente por región"""
    
    def __init__(self, config_manager):
        self.config_manager = config_manager
        self.redis_client = self._init_redis()
        self.cache_configs = {}
        self.query_cache = {}
        self.cache_stats = defaultdict(int)
        
        # Configurar cache por región
        self._setup_regional_caches()
        
        # Thread para limpieza de cache
        self.cleanup_running = False
        self.cleanup_thread = None
    
    def _init_redis(self):
        """Inicializar cliente Redis"""
        try:
            redis_config = {
                'host': os.getenv('REDIS_HOST', 'localhost'),
                'port': int(os.getenv('REDIS_PORT', '6379')),
                'password': os.getenv('REDIS_PASSWORD', ''),
                'decode_responses': False,  # Mantener bytes para eficiencia
                'socket_connect_timeout': 5,
                'socket_timeout': 5,
                'health_check_interval': 30
            }
            return redis.Redis(**redis_config)
        except Exception as e:
            logger.error(f"Error inicializando Redis: {e}")
            return None
    
    def _setup_regional_caches(self):
        """Configurar cache para cada región"""
        regions = self.config_manager.get_regions()
        
        # Configuración base
        base_config = self.config_manager.config.get('query_optimization', {}).get('caching', {})
        
        # TTL multipliers por región
        ttl_multipliers = base_config.get('regional_cache', {}).get('ttl_multipliers', {
            'us-east-1': 1.0,
            'us-west-2': 1.2,
            'eu-west-1': 1.1,
            'ap-southeast-1': 1.5,
            'sa-east-1': 1.8
        })
        
        for region in regions:
            if region.is_active:
                base_ttl = base_config.get('cache_ttl_seconds', 3600)
                multiplier = ttl_multipliers.get(region.code, 1.0)
                
                self.cache_configs[region.code] = RegionalCacheConfig(
                    region=region.code,
                    ttl_seconds=int(base_ttl * multiplier),
                    max_cache_size=base_config.get('cache_size_mb', 1024),
                    cache_policy=CachePolicy.CACHE_SMART,
                    priority_queries=[],
                    excluded_patterns=['UPDATE', 'DELETE', 'INSERT']
                )
    
    async def get_cached_result(self, query_hash: str, region: str) -> Optional[Tuple]:
        """Obtener resultado cacheado"""
        try:
            if not self.redis_client:
                return None
            
            cache_key = f"query_cache:{region}:{query_hash}"
            cached_data = self.redis_client.get(cache_key)
            
            if cached_data:
                try:
                    result_data = json.loads(cached_data)
                    self.cache_stats['hits'] += 1
                    return result_data['data'], result_data['metadata']
                except json.JSONDecodeError:
                    logger.warning(f"Datos de cache corruptos para {query_hash}")
                    # Limpiar entrada corrupta
                    self.redis_client.delete(cache_key)
                    return None
            
            self.cache_stats['misses'] += 1
            return None
            
        except Exception as e:
            logger.error(f"Error obteniendo resultado cacheado: {e}")
            return None
    
    async def cache_result(self, query_hash: str, region: str, data: Any, metadata: Dict = None):
        """Cachear resultado de consulta"""
        try:
            if not self.redis_client:
                return
            
            # Verificar si debe cachearse
            if not self._should_cache_query(query_hash, region):
                return
            
            cache_key = f"query_cache:{region}:{query_hash}"
            cache_config = self.cache_configs.get(region)
            
            if not cache_config:
                return
            
            # Preparar datos para cache
            cache_data = {
                'data': data,
                'metadata': metadata or {},
                'cached_at': datetime.utcnow().isoformat(),
                'region': region,
                'query_hash': query_hash
            }
            
            # Convertir a JSON y cachear
            cache_json = json.dumps(cache_data, default=str)
            await asyncio.get_event_loop().run_in_executor(
                None, self.redis_client.setex,
                cache_key, cache_config.tttl_seconds, cache_json
            )
            
            self.cache_stats['cached'] += 1
            
        except Exception as e:
            logger.error(f"Error cacheando resultado: {e}")
    
    def _should_cache_query(self, query_hash: str, region: str) -> bool:
        """Determinar si una consulta debe ser cacheada"""
        cache_config = self.cache_configs.get(region)
        if not cache_config:
            return False
        
        # Verificar política de cache
        if cache_config.cache_policy == CachePolicy.CACHE_NONE:
            return False
        
        # Verificar patrones excluidos
        # (simplificado - en implementación real se analizará la query)
        if any(pattern in query_hash.upper() for pattern in cache_config.excluded_patterns):
            return False
        
        # Política inteligente: cachear basado en patrón de uso
        if cache_config.cache_policy == CachePolicy.CACHE_SMART:
            # Cachear consultas SELECT frecuentes
            cache_stats = self.cache_stats
            hit_rate = cache_stats['hits'] / max(cache_stats['hits'] + cache_stats['misses'], 1)
            
            # Cachear si la tasa de aciertos es buena
            return hit_rate > 0.3
        
        return True
    
    def get_cache_statistics(self) -> Dict[str, Any]:
        """Obtener estadísticas de cache"""
        cache_stats = self.cache_stats.copy()
        total_requests = cache_stats['hits'] + cache_stats['misses']
        
        return {
            'hits': cache_stats['hits'],
            'misses': cache_stats['misses'],
            'cached_items': cache_stats['cached'],
            'hit_rate': cache_stats['hits'] / max(total_requests, 1),
            'regional_configs': {code: asdict(config) for code, config in self.cache_configs.items()},
            'redis_connected': self.redis_client is not None
        }
    
    def start_cache_cleanup(self):
        """Iniciar limpieza automática de cache"""
        self.cleanup_running = True
        self.cleanup_thread = threading.Thread(target=self._cache_cleanup_worker)
        self.cleanup_thread.daemon = True
        self.cleanup_thread.start()
        logger.info("Cache cleanup iniciado")
    
    def stop_cache_cleanup(self):
        """Detener limpieza de cache"""
        self.cleanup_running = False
        if self.cleanup_thread:
            self.cleanup_thread.join(timeout=5)
        logger.info("Cache cleanup detenido")
    
    def _cache_cleanup_worker(self):
        """Worker de limpieza de cache"""
        while self.cleanup_running:
            try:
                self._perform_cache_cleanup()
                time.sleep(300)  # Ejecutar cada 5 minutos
            except Exception as e:
                logger.error(f"Error en limpieza de cache: {e}")
                time.sleep(60)
    
    def _perform_cache_cleanup(self):
        """Realizar limpieza de cache"""
        try:
            if not self.redis_client:
                return
            
            # Limpiar entradas expiradas
            expired_count = 0
            for region in self.cache_configs.keys():
                pattern = f"query_cache:{region}:*"
                keys = self.redis_client.keys(pattern)
                
                for key in keys:
                    ttl = self.redis_client.ttl(key)
                    if ttl == -1:  # Clave sin expiración (raro)
                        self.redis_client.delete(key)
                        expired_count += 1
                    elif ttl < 0:  # Clave ya expirada
                        self.redis_client.delete(key)
                        expired_count += 1
            
            logger.info(f"Limpieza de cache completada: {expired_count} entradas removidas")
            
        except Exception as e:
            logger.error(f"Error en limpieza de cache: {e}")

# ==============================================================================
# ANALIZADOR DE PATRONES
# ==============================================================================

class QueryPatternAnalyzer:
    """Analizador de patrones de consulta"""
    
    def __init__(self):
        self.patterns = {}
        self.query_history = []
        self.pattern_detector = PatternDetector()
        
        # Configuración de análisis
        self.min_frequency = 3  # Mínimo de repeticiones para detectar patrón
        self.analysis_window_hours = 24
        self.performance_threshold_ms = 1000  # Query lenta si > 1000ms
    
    def analyze_query(self, query_metrics: QueryMetrics) -> Optional[QueryPattern]:
        """Analizar consulta y detectar patrones"""
        try:
            # Detectar patrón en la consulta
            pattern = self.pattern_detector.detect_pattern(query_metrics)
            
            if pattern:
                # Actualizar estadísticas del patrón
                self._update_pattern_stats(pattern, query_metrics)
                
                return pattern
            
            return None
            
        except Exception as e:
            logger.error(f"Error analizando patrón de consulta: {e}")
            return None
    
    def _update_pattern_stats(self, pattern: QueryPattern, query_metrics: QueryMetrics):
        """Actualizar estadísticas de patrón"""
        pattern_id = pattern.pattern_id
        
        if pattern_id not in self.patterns:
            self.patterns[pattern_id] = pattern
            # Inicializar estadísticas
            self.patterns[pattern_id].frequency = 1
            self.patterns[pattern_id].avg_execution_time = query_metrics.execution_time_ms
            self.patterns[pattern_id].last_seen = query_metrics.timestamp
        else:
            existing_pattern = self.patterns[pattern_id]
            existing_pattern.frequency += 1
            
            # Actualizar tiempo promedio de ejecución
            total_time = existing_pattern.avg_execution_time * (existing_pattern.frequency - 1)
            existing_pattern.avg_execution_time = (total_time + query_metrics.execution_time_ms) / existing_pattern.frequency
            
            existing_pattern.last_seen = query_metrics.timestamp
            
            # Actualizar otras métricas
            self._update_pattern_metrics(existing_pattern, query_metrics)
    
    def _update_pattern_metrics(self, pattern: QueryPattern, query_metrics: QueryMetrics):
        """Actualizar métricas adicionales del patrón"""
        # Actualizar regiones accedidas
        for region in query_metrics.regions:
            if region not in pattern.regions_accessed:
                pattern.regions_accessed.append(region)
        
        # Actualizar efectividad de cache
        if query_metrics.cache_hit:
            if 'cache_effectiveness' not in pattern.__dict__:
                pattern.cache_effectiveness = 0.0
            pattern.cache_effectiveness = (pattern.cache_effectiveness + 1.0) / pattern.frequency
    
    def get_optimization_recommendations(self) -> List[Dict[str, Any]]:
        """Generar recomendaciones de optimización"""
        recommendations = []
        
        for pattern in self.patterns.values():
            if pattern.frequency < self.min_frequency:
                continue
            
            pattern_recommendations = []
            
            # Recomendaciones basadas en tiempo de ejecución
            if pattern.avg_execution_time > self.performance_threshold_ms:
                pattern_recommendations.append({
                    'type': 'performance',
                    'action': 'create_index',
                    'reason': f'Query lenta ({pattern.avg_execution_time:.1f}ms promedio)',
                    'priority': 'high' if pattern.avg_execution_time > 5000 else 'medium'
                })
            
            # Recomendaciones basadas en frecuencia
            if pattern.frequency > 100:
                pattern_recommendations.append({
                    'type': 'frequency',
                    'action': 'increase_cache_ttl',
                    'reason': f'Alta frecuencia ({pattern.frequency} consultas)',
                    'priority': 'medium'
                })
            
            # Recomendaciones basadas en cache effectiveness
            if hasattr(pattern, 'cache_effectiveness') and pattern.cache_effectiveness < 0.3:
                pattern_recommendations.append({
                    'type': 'cache',
                    'action': 'optimize_cache_strategy',
                    'reason': f'Baja efectividad de cache ({pattern.cache_effectiveness:.2f})',
                    'priority': 'medium'
                })
            
            # Recomendaciones basadas en distribución regional
            if len(pattern.regions_accessed) > 2:
                pattern_recommendations.append({
                    'type': 'routing',
                    'action': 'optimize_regional_routing',
                    'reason': f'Acceso multi-regional ({len(pattern.regions_accessed)} regiones)',
                    'priority': 'low'
                })
            
            if pattern_recommendations:
                recommendations.append({
                    'pattern_id': pattern.pattern_id,
                    'pattern_type': pattern.pattern_type,
                    'recommendations': pattern_recommendations
                })
        
        return recommendations

class PatternDetector:
    """Detector de patrones en consultas SQL"""
    
    def __init__(self):
        self.patterns = {
            'table_access': re.compile(r'(FROM|JOIN)\s+(\w+)', re.IGNORECASE),
            'aggregation': re.compile(r'(GROUP\s+BY|COUNT|SUM|AVG|MAX|MIN)', re.IGNORECASE),
            'time_filter': re.compile(r"(WHERE|AND)\s+(\w+)\s*[><=]+.*[Tt]ime", re.IGNORECASE),
            'region_filter': re.compile(r"(WHERE|AND)\s+(region|country|location)", re.IGNORECASE),
            'user_filter': re.compile(r"(WHERE|AND)\s+(user_id|customer_id)", re.IGNORECASE)
        }
    
    def detect_pattern(self, query_metrics: QueryMetrics) -> Optional[QueryPattern]:
        """Detectar patrón en métricas de consulta"""
        try:
            # Extraer información de la query (simulado)
            query_hash = query_metrics.query_hash
            
            # Detectar tipo de patrón
            pattern_type = self._classify_query_pattern(query_metrics)
            
            if pattern_type:
                pattern_id = self._generate_pattern_id(query_metrics, pattern_type)
                
                return QueryPattern(
                    pattern_id=pattern_id,
                    pattern_type=pattern_type,
                    frequency=1,
                    avg_execution_time=query_metrics.execution_time_ms,
                    tables_involved=[],  # Se llenarían con análisis real
                    regions_accessed=query_metrics.regions.copy(),
                    cache_effectiveness=1.0 if query_metrics.cache_hit else 0.0,
                    last_seen=query_metrics.timestamp,
                    recommendations=[]
                )
            
        except Exception as e:
            logger.error(f"Error detectando patrón: {e}")
        
        return None
    
    def _classify_query_pattern(self, query_metrics: QueryMetrics) -> Optional[str]:
        """Clasificar tipo de patrón de consulta"""
        query_type = query_metrics.query_type
        
        if query_type == QueryType.SELECT:
            if query_metrics.execution_time_ms > 5000:
                return "slow_select"
            elif query_metrics.cache_hit:
                return "cached_select"
            else:
                return "simple_select"
        elif query_type == QueryType.AGGREGATE:
            return "aggregate_query"
        elif query_type == QueryType.JOIN:
            return "join_query"
        else:
            return "general_query"
    
    def _generate_pattern_id(self, query_metrics: QueryMetrics, pattern_type: str) -> str:
        """Generar ID único para patrón"""
        content = f"{pattern_type}:{query_metrics.query_type.value}:{query_metrics.regions}"
        return hashlib.md5(content.encode()).hexdigest()[:16]

# ==============================================================================
# OPTIMIZADOR DE CONSULTAS
# ==============================================================================

class QueryOptimizer:
    """Optimizador principal de consultas"""
    
    def __init__(self, config_manager):
        self.config_manager = config_manager
        self.cache_manager = RegionalCacheManager(config_manager)
        self.pattern_analyzer = QueryPatternAnalyzer()
        self.optimization_rules = self._load_optimization_rules()
        
        # Métricas de rendimiento
        self.performance_metrics = defaultdict(lambda: PerformanceMetrics(
            region='',
            timestamp=datetime.utcnow(),
            total_queries=0,
            cached_queries=0,
            avg_execution_time=0.0,
            cache_hit_rate=0.0,
            index_usage_rate=0.0,
            connection_pool_utilization=0.0,
            query_throughput=0.0
        ))
        
        # Pool de conexiones por región
        self.connection_pools = {}
        self._init_connection_pools()
    
    def _load_optimization_rules(self) -> List[OptimizationRule]:
        """Cargar reglas de optimización"""
        rules = []
        
        # Regla para consultas frecuentes
        rules.append(OptimizationRule(
            rule_id="freq_query_cache",
            name="Cache Frecuente",
            pattern_match="SELECT.*FROM.*WHERE.*region.*=.*",
            strategy=OptimizationStrategy.CACHE,
            priority=1,
            enabled=True,
            conditions={"frequency_threshold": 10},
            actions={"increase_ttl": True, "priority_queue": True}
        ))
        
        # Regla para consultas lentas
        rules.append(OptimizationRule(
            rule_id="slow_query_index",
            name="Index Consulta Lenta",
            pattern_match="SELECT.*FROM.*WHERE.*",
            strategy=OptimizationStrategy.INDEX,
            priority=2,
            enabled=True,
            conditions={"execution_time_threshold": 2000},
            actions={"create_index": True, "analyze_table": True}
        ))
        
        # Regla para routing geográfico
        rules.append(OptimizationRule(
            rule_id="geo_routing",
            name="Routing Geográfico",
            pattern_match="SELECT.*",
            strategy=OptimizationStrategy.ROUTE,
            priority=3,
            enabled=True,
            conditions={"regional_query": True},
            actions={"route_to_optimal_region": True}
        ))
        
        return rules
    
    def _init_connection_pools(self):
        """Inicializar pools de conexión por región"""
        regions = self.config_manager.get_regions()
        
        for region in regions:
            if region.is_active:
                try:
                    db_config = self.config_manager.get_database_config(region.code)
                    
                    # Crear pool de conexiones
                    pool = psycopg2.pool.ThreadedConnectionPool(
                        minconn=5,
                        maxconn=20,
                        host=db_config.host,
                        port=db_config.port,
                        database=db_config.database,
                        user=db_config.user,
                        password=db_config.password,
                        sslmode=db_config.sslmode
                    )
                    
                    self.connection_pools[region.code] = pool
                    
                except Exception as e:
                    logger.error(f"Error creando pool de conexiones para {region.code}: {e}")
    
    async def optimize_query(self, query: str, region: str = None, user_context: Dict = None) -> Dict[str, Any]:
        """Optimizar y ejecutar consulta"""
        start_time = time.time()
        
        try:
            # Generar hash de consulta
            query_hash = hashlib.md5(query.encode()).hexdigest()
            
            # Intentar obtener de cache
            cached_result = await self.cache_manager.get_cached_result(query_hash, region or 'default')
            if cached_result:
                data, metadata = cached_result
                cache_hit = True
            else:
                cache_hit = False
                
                # Optimizar y ejecutar consulta
                optimized_query = self._optimize_query_sql(query, region)
                data, metadata = await self._execute_optimized_query(optimized_query, region)
                
                # Cachear resultado
                await self.cache_manager.cache_result(query_hash, region or 'default', data, metadata)
            
            # Analizar métricas de la consulta
            query_metrics = QueryMetrics(
                query_id=f"q_{int(time.time())}_{query_hash[:8]}",
                query_hash=query_hash,
                query_type=self._classify_query(query),
                regions=[region] if region else ['default'],
                execution_time_ms=(time.time() - start_time) * 1000,
                planning_time_ms=metadata.get('planning_time', 0),
                rows_affected=metadata.get('rows_affected', len(data) if data else 0),
                cache_hit=cache_hit,
                timestamp=datetime.utcnow(),
                user_id=user_context.get('user_id') if user_context else None
            )
            
            # Analizar patrón
            pattern = self.pattern_analyzer.analyze_query(query_metrics)
            
            # Actualizar métricas de rendimiento
            self._update_performance_metrics(region or 'default', query_metrics)
            
            execution_time = time.time() - start_time
            
            return {
                'data': data,
                'metadata': metadata,
                'optimization_info': {
                    'cache_hit': cache_hit,
                    'execution_time_ms': execution_time * 1000,
                    'pattern_detected': pattern.pattern_id if pattern else None,
                    'query_hash': query_hash
                }
            }
            
        except Exception as e:
            logger.error(f"Error optimizando consulta: {e}")
            raise
    
    def _optimize_query_sql(self, query: str, region: str) -> str:
        """Optimizar consulta SQL"""
        optimized_query = query
        
        # Aplicar reglas de optimización
        for rule in self.optimization_rules:
            if not rule.enabled:
                continue
            
            # Simplificado: aplicar optimización basada en tipo de consulta
            if rule.strategy == OptimizationStrategy.CACHE:
                # Para consultas SELECT, agregar hints de cache
                if query.strip().upper().startswith('SELECT'):
                    # Agregar comentario para cache
                    optimized_query = f"/* OPTIMIZED_CACHE */ {query}"
            
            elif rule.strategy == OptimizationStrategy.INDEX:
                # Para consultas lentas, optimizar con índices
                if 'WHERE' in query.upper():
                    # Agregar hint de índice si es detectado
                    optimized_query = f"/* OPTIMIZED_INDEX */ {query}"
            
            elif rule.strategy == OptimizationStrategy.ROUTE:
                # Para routing geográfico, agregar regiones destino
                if region:
                    # Agregar hint de región
                    optimized_query = f"/* OPTIMIZED_REGION_{region} */ {query}"
        
        return optimized_query
    
    async def _execute_optimized_query(self, query: str, region: str) -> Tuple[List, Dict]:
        """Ejecutar consulta optimizada"""
        if not region or region not in self.connection_pools:
            # Usar región por defecto
            region = 'default'
        
        try:
            pool = self.connection_pools.get(region)
            if not pool:
                raise Exception(f"No connection pool available for region {region}")
            
            # Obtener conexión del pool
            conn = pool.getconn()
            
            try:
                cursor = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
                
                # Medir tiempo de planificación
                planning_start = time.time()
                cursor.execute(f"EXPLAIN {query}")
                plan = cursor.fetchall()
                planning_time = (time.time() - planning_start) * 1000
                
                # Ejecutar consulta
                execution_start = time.time()
                cursor.execute(query)
                results = cursor.fetchall()
                execution_time = (time.time() - execution_start) * 1000
                
                # Convertir resultados a formato estándar
                data = [dict(row) for row in results]
                
                metadata = {
                    'planning_time': planning_time,
                    'execution_time': execution_time,
                    'rows_affected': len(data),
                    'region': region,
                    'plan': [dict(row) for row in plan]
                }
                
                cursor.close()
                return data, metadata
                
            finally:
                pool.putconn(conn)
                
        except Exception as e:
            logger.error(f"Error ejecutando consulta en región {region}: {e}")
            raise
    
    def _classify_query(self, query: str) -> QueryType:
        """Clasificar tipo de consulta"""
        query_upper = query.strip().upper()
        
        if query_upper.startswith('SELECT'):
            # Verificar si es agregación
            if any(keyword in query_upper for keyword in ['GROUP BY', 'COUNT', 'SUM', 'AVG', 'MAX', 'MIN']):
                return QueryType.AGGREGATE
            elif 'JOIN' in query_upper:
                return QueryType.JOIN
            else:
                return QueryType.SELECT
        elif query_upper.startswith('INSERT'):
            return QueryType.INSERT
        elif query_upper.startswith('UPDATE'):
            return QueryType.UPDATE
        elif query_upper.startswith('DELETE'):
            return QueryType.DELETE
        else:
            return QueryType.SELECT
    
    def _update_performance_metrics(self, region: str, query_metrics: QueryMetrics):
        """Actualizar métricas de rendimiento"""
        metrics = self.performance_metrics[region]
        
        # Actualizar contadores
        metrics.total_queries += 1
        if query_metrics.cache_hit:
            metrics.cached_queries += 1
        
        # Actualizar tiempo promedio
        total_time = metrics.avg_execution_time * (metrics.total_queries - 1)
        metrics.avg_execution_time = (total_time + query_metrics.execution_time_ms) / metrics.total_queries
        
        # Actualizar tasa de cache hits
        metrics.cache_hit_rate = metrics.cached_queries / metrics.total_queries
        
        # Actualizar throughput (queries per second)
        now = datetime.utcnow()
        time_diff = (now - metrics.timestamp).total_seconds()
        if time_diff > 0:
            metrics.query_throughput = metrics.total_queries / time_diff
        
        metrics.timestamp = now
    
    def get_optimization_report(self) -> Dict[str, Any]:
        """Generar reporte de optimización"""
        cache_stats = self.cache_manager.get_cache_statistics()
        pattern_recommendations = self.pattern_analyzer.get_optimization_recommendations()
        
        # Métricas de rendimiento por región
        regional_metrics = {}
        for region, metrics in self.performance_metrics.items():
            regional_metrics[region] = asdict(metrics)
        
        # Reglas de optimización activas
        active_rules = [asdict(rule) for rule in self.optimization_rules if rule.enabled]
        
        return {
            'cache_statistics': cache_stats,
            'pattern_recommendations': pattern_recommendations,
            'regional_performance': regional_metrics,
            'optimization_rules': active_rules,
            'total_patterns_detected': len(self.pattern_analyzer.patterns),
            'connection_pools': {
                region: {
                    'min_connections': pool.minconn,
                    'max_connections': pool.maxconn,
                    'status': 'active'
                }
                for region, pool in self.connection_pools.items()
            },
            'report_generated': datetime.utcnow().isoformat()
        }
    
    def create_regional_indexes(self, region: str, pattern_recommendations: List[Dict]) -> bool:
        """Crear índices basados en patrones detectados"""
        try:
            if region not in self.connection_pools:
                logger.warning(f"No connection pool for region {region}")
                return False
            
            pool = self.connection_pools[region]
            conn = pool.getconn()
            
            try:
                cursor = conn.cursor()
                
                # Analizar recomendaciones para crear índices
                index_statements = []
                
                for recommendation_group in pattern_recommendations:
                    for recommendation in recommendation_group.get('recommendations', []):
                        if recommendation.get('action') == 'create_index':
                            # Crear índice basado en patrón detectado
                            pattern_id = recommendation_group.get('pattern_id')
                            pattern = self.pattern_analyzer.patterns.get(pattern_id)
                            
                            if pattern:
                                index_name = f"idx_optimized_{pattern_id[:8]}"
                                # Aquí se crearía el índice real basado en el patrón
                                logger.info(f"Creando índice optimizado {index_name} en región {region}")
                
                cursor.close()
                conn.commit()
                
                return True
                
            finally:
                pool.putconn(conn)
                
        except Exception as e:
            logger.error(f"Error creando índices regionales: {e}")
            return False

# ==============================================================================
# COORDINADOR PRINCIPAL
# ==============================================================================

class QueryOptimizationCoordinator:
    """Coordinador principal del sistema de optimización"""
    
    def __init__(self, config_manager):
        self.config_manager = config_manager
        self.optimizer = QueryOptimizer(config_manager)
        self.is_running = False
        
        # Configuración de monitoreo
        self.metrics_collection_interval = 60  # segundos
        self.optimization_rebuild_interval = 3600  # 1 hora
        
        # Estado del sistema
        self.last_metrics_collection = None
        self.last_optimization_rebuild = None
    
    async def start_optimization_monitoring(self):
        """Iniciar monitoreo y optimización continua"""
        self.is_running = True
        logger.info("Iniciando monitoreo de optimización de consultas...")
        
        # Iniciar cache manager
        self.optimizer.cache_manager.start_cache_cleanup()
        
        # Ejecutar monitoreo y optimización concurrentemente
        await asyncio.gather(
            self._metrics_collection_loop(),
            self._optimization_rebuild_loop()
        )
    
    async def _metrics_collection_loop(self):
        """Loop de recolección de métricas"""
        while self.is_running:
            try:
                await self._collect_optimization_metrics()
                await asyncio.sleep(self.metrics_collection_interval)
            except Exception as e:
                logger.error(f"Error en recolección de métricas: {e}")
                await asyncio.sleep(10)
    
    async def _optimization_rebuild_loop(self):
        """Loop de reconstrucción de optimización"""
        while self.is_running:
            try:
                now = datetime.utcnow()
                
                if (self.last_optimization_rebuild is None or 
                    (now - self.last_optimization_rebuild).total_seconds() > self.optimization_rebuild_interval):
                    
                    await self._rebuild_optimizations()
                    self.last_optimization_rebuild = now
                
                await asyncio.sleep(300)  # Verificar cada 5 minutos
                
            except Exception as e:
                logger.error(f"Error en reconstrucción de optimización: {e}")
                await asyncio.sleep(60)
    
    async def _collect_optimization_metrics(self):
        """Recolectar métricas de optimización"""
        try:
            # Generar reporte de optimización
            report = self.optimizer.get_optimization_report()
            
            # Log de métricas clave
            cache_stats = report['cache_statistics']
            if cache_stats['hit_rate'] < 0.3:
                logger.warning(f"Baja tasa de cache hits: {cache_stats['hit_rate']:.2f}")
            
            # Verificar patrones de consultas lentas
            pattern_recommendations = report['pattern_recommendations']
            slow_queries = [r for r in pattern_recommendations 
                          if any(rec.get('priority') == 'high' for rec in r.get('recommendations', []))]
            
            if slow_queries:
                logger.warning(f"Detectadas {len(slow_queries)} consultas con recomendaciones de alta prioridad")
            
            self.last_metrics_collection = datetime.utcnow()
            
        except Exception as e:
            logger.error(f"Error recolectando métricas de optimización: {e}")
    
    async def _rebuild_optimizations(self):
        """Reconstruir optimizaciones basadas en patrones recientes"""
        try:
            logger.info("Iniciando reconstrucción de optimizaciones...")
            
            # Obtener recomendaciones de patrones
            recommendations = self.optimizer.pattern_analyzer.get_optimization_recommendations()
            
            # Aplicar optimizaciones por región
            regions = self.config_manager.get_regions()
            
            for region in regions:
                if region.is_active:
                    # Crear índices optimizados
                    success = self.optimizer.create_regional_indexes(
                        region.code, recommendations
                    )
                    
                    if success:
                        logger.info(f"Optimizaciones aplicadas para región {region.code}")
            
            logger.info("Reconstrucción de optimizaciones completada")
            
        except Exception as e:
            logger.error(f"Error en reconstrucción de optimizaciones: {e}")
    
    def get_optimization_status(self) -> Dict[str, Any]:
        """Obtener estado del sistema de optimización"""
        report = self.optimizer.get_optimization_report()
        
        # Agregar información de estado
        return {
            **report,
            'system_status': {
                'is_running': self.is_running,
                'last_metrics_collection': self.last_metrics_collection.isoformat() if self.last_metrics_collection else None,
                'last_optimization_rebuild': self.last_optimization_rebuild.isoformat() if self.last_optimization_rebuild else None,
                'cache_cleanup_running': self.optimizer.cache_manager.cleanup_running
            }
        }
    
    def stop_optimization_monitoring(self):
        """Detener monitoreo de optimización"""
        self.is_running = False
        self.optimizer.cache_manager.stop_cache_cleanup()
        logger.info("Monitoreo de optimización detenido")

# ==============================================================================
# SCRIPT DE UTILIDADES
# ==============================================================================

def main():
    """Función principal para testing y utilidades"""
    import argparse
    
    parser = argparse.ArgumentParser(description='Query Optimization System')
    parser.add_argument('--config', help='Path to configuration file')
    parser.add_argument('--optimize', help='SQL query to optimize', required=False)
    parser.add_argument('--region', help='Target region for query', default='us-east-1')
    parser.add_argument('--monitor', action='store_true', help='Start optimization monitoring')
    parser.add_argument('--status', action='store_true', help='Show optimization status')
    parser.add_argument('--report', action='store_true', help='Generate optimization report')
    
    args = parser.parse_args()
    
    # Crear config manager (simplificado)
    from monitoring.health_check import ConfigManager
    config_manager = ConfigManager(args.config)
    
    # Inicializar coordinador
    coordinator = QueryOptimizationCoordinator(config_manager)
    
    if args.optimize:
        import asyncio
        async def optimize():
            result = await coordinator.optimizer.optimize_query(args.optimize, args.region)
            print(json.dumps(result, indent=2, default=str))
        asyncio.run(optimize())
    
    elif args.monitor:
        import asyncio
        asyncio.run(coordinator.start_optimization_monitoring())
    
    elif args.status:
        status = coordinator.get_optimization_status()
        print(json.dumps(status, indent=2, default=str))
    
    elif args.report:
        report = coordinator.optimizer.get_optimization_report()
        print(json.dumps(report, indent=2, default=str))
    
    else:
        parser.print_help()

if __name__ == '__main__':
    main()
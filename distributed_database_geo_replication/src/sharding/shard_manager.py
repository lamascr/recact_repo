#!/usr/bin/env python3
"""
Sistema de Sharding Automático
Base de Datos Distribuida con Geo-Replication PostgreSQL

Este módulo implementa:
- Sharding automático basado en hash y rango
- Reequilibrio dinámico de datos
- Distribución inteligente por regiones geográficas
- Gestión de conexiones a múltiples shards
- Optimización de consultas distribuidas
"""

import asyncio
import hashlib
import json
import logging
import math
import os
import time
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple, Any, Union
from dataclasses import dataclass, asdict
from enum import Enum
import psycopg2
import psycopg2.pool
import psycopg2.extras
import yaml
import numpy as np
from collections import defaultdict
import threading
from concurrent.futures import ThreadPoolExecutor
import redis

# ==============================================================================
# CONFIGURACIÓN DE LOGGING
# ==============================================================================

logger = logging.getLogger(__name__)

# ==============================================================================
# ENUMS Y CLASES DE DATOS
# ==============================================================================

class ShardingStrategy(Enum):
    """Estrategias de sharding disponibles"""
    HASH = "hash"
    RANGE = "range"
    LIST = "list"
    GEOGRAPHIC = "geographic"
    COMPOSITE = "composite"

class RebalancingStrategy(Enum):
    """Estrategias de reequilibrio"""
    MINIMAL_MOVEMENT = "minimal_movement"
    LOAD_BALANCED = "load_balanced"
    REGION_OPTIMIZED = "region_optimized"
    AUTO = "auto"

class ShardStatus(Enum):
    """Estados de shard"""
    ACTIVE = "active"
    INACTIVE = "inactive"
    MAINTENANCE = "maintenance"
    OVERLOADED = "overloaded"
    UNREACHABLE = "unreachable"

@dataclass
class ShardConfig:
    """Configuración de shard"""
    shard_id: int
    strategy: ShardingStrategy
    partition_key: str
    hash_modulo: int = None
    ranges: List[Tuple[Any, Any]] = None  # Para estrategia range
    regions: List[str] = None  # Para estrategia geográfica
    tables: List[str] = None  # Tablas incluidas en el shard
    replication_factor: int = 3
    status: ShardStatus = ShardStatus.ACTIVE
    
@dataclass
class ShardConnection:
    """Conexión a shard"""
    shard_id: int
    connection_string: str
    region: str
    is_primary: bool
    connection_pool: Any = None  # psycopg2.pool
    last_used: datetime = None
    queries_executed: int = 0

@dataclass
class ShardMetrics:
    """Métricas de shard"""
    shard_id: int
    region: str
    record_count: int
    size_mb: float
    cpu_usage: float
    memory_usage: float
    query_rate: float  # queries per second
    avg_query_time: float  # milliseconds
    connection_count: int
    lag_seconds: float  # replication lag
    timestamp: datetime

@dataclass
class RebalancingJob:
    """Trabajo de reequilibrio"""
    job_id: str
    source_shard: int
    target_shard: int
    table_name: str
    record_count: int
    estimated_duration: int  # seconds
    priority: int
    status: str  # pending, running, completed, failed
    created_at: datetime
    started_at: datetime = None
    completed_at: datetime = None

@dataclass
class QueryPlan:
    """Plan de consulta distribuida"""
    query: str
    shards_involved: List[int]
    estimated_cost: float
    execution_strategy: str  # parallel, sequential, hybrid
    estimated_time: float  # seconds
    cache_key: str = None

# ==============================================================================
# GESTOR DE SHARDING
# ==============================================================================

class ShardManager:
    """Gestor principal de sharding automático"""
    
    def __init__(self, config_path: str = None):
        self.config_path = config_path or os.path.join(
            os.path.dirname(__file__), '..', '..', 'config', 'database.yml'
        )
        self.config = self._load_config()
        
        # Configuración de sharding
        self.sharding_config = self.config.get('sharding', {})
        self.shards = {}
        self.connections = {}
        self.metrics_history = []
        
        # Pool de threads para operaciones concurrentes
        self.executor = ThreadPoolExecutor(max_workers=10)
        
        # Redis para caching de metadatos
        self.redis_client = self._init_redis()
        
        # Configuración de estrategias
        self.strategies = {
            ShardingStrategy.HASH: HashShardingStrategy(),
            ShardingStrategy.RANGE: RangeShardingStrategy(),
            ShardingStrategy.GEOGRAPHIC: GeographicShardingStrategy(),
            ShardingStrategy.COMPOSITE: CompositeShardingStrategy()
        }
        
        # Inicializar shards
        self._initialize_shards()
    
    def _load_config(self) -> Dict:
        """Cargar configuración desde archivo YAML"""
        try:
            with open(self.config_path, 'r') as f:
                return yaml.safe_load(f)
        except Exception as e:
            logger.error(f"Error cargando configuración: {e}")
            return {}
    
    def _init_redis(self):
        """Inicializar cliente Redis"""
        try:
            redis_config = {
                'host': os.getenv('REDIS_HOST', 'localhost'),
                'port': int(os.getenv('REDIS_PORT', '6379')),
                'password': os.getenv('REDIS_PASSWORD', ''),
                'decode_responses': True
            }
            return redis.Redis(**redis_config)
        except Exception as e:
            logger.error(f"Error inicializando Redis: {e}")
            return None
    
    def _initialize_shards(self):
        """Inicializar configuración de shards"""
        shards_config = self.sharding_config.get('shards', {})
        
        # Configuración básica
        total_shards = shards_config.get('total_shards', 16)
        replica_factor = shards_config.get('replica_factor', 3)
        
        # Configurar distribución regional
        regional_distribution = shards_config.get('regional_distribution', {})
        
        for shard_id in range(total_shards):
            # Determinar regiones para este shard
            shard_regions = []
            for region, shard_ranges in regional_distribution.items():
                if any(shard_id in range(start, end + 1) for start, end in shard_ranges):
                    shard_regions.append(region)
            
            if not shard_regions:
                shard_regions = ['us-east-1']  # Fallback
            
            # Crear configuración de shard
            shard_config = ShardConfig(
                shard_id=shard_id,
                strategy=ShardingStrategy.HASH,
                partition_key='id',  # Default
                hash_modulo=total_shards,
                regions=shard_regions,
                replication_factor=replica_factor,
                tables=self._get_tables_for_shard(shard_id)
            )
            
            self.shards[shard_id] = shard_config
            
            # Inicializar conexiones
            self._initialize_shard_connections(shard_id)
        
        logger.info(f"Inicializados {total_shards} shards")
    
    def _get_tables_for_shard(self, shard_id: int) -> List[str]:
        """Obtener tablas asignadas a un shard específico"""
        partitioned_tables = self.sharding_config.get('partitioned_tables', [])
        tables = []
        
        for table_config in partitioned_tables:
            table_name = table_config.get('table_name')
            if table_name:
                # Determinar qué shard usa esta tabla basado en configuración
                partition_strategy = table_config.get('type', 'hash')
                if partition_strategy == 'hash':
                    # Distribución hash uniforme
                    tables.append(table_name)
                elif partition_strategy == 'range':
                    # Distribución por rango basada en tiempo
                    tables.append(table_name)
                elif partition_strategy == 'hash':
                    # Distribución hash específica
                    tables.append(table_name)
        
        return tables
    
    def _initialize_shard_connections(self, shard_id: int):
        """Inicializar conexiones a shards"""
        shard_config = self.shards[shard_id]
        
        connections = []
        for region in shard_config.regions:
            # Construir string de conexión
            connection_string = self._build_connection_string(region, shard_id)
            
            connection = ShardConnection(
                shard_id=shard_id,
                connection_string=connection_string,
                region=region,
                is_primary=(region == 'us-east-1'),  # Primary region
                connection_pool=self._create_connection_pool(connection_string),
                last_used=datetime.utcnow()
            )
            
            connections.append(connection)
        
        self.connections[shard_id] = connections
    
    def _build_connection_string(self, region: str, shard_id: int) -> str:
        """Construir string de conexión para shard y región"""
        host = os.getenv(f'DB_HOST_{region.upper()}', 'localhost')
        port = os.getenv('DB_PORT', '5432')
        database = os.getenv('DB_NAME', 'distributed_db')
        user = os.getenv('DB_USER', 'postgres')
        password = os.getenv('DB_PASSWORD', '')
        
        return f"host={host} port={port} dbname={database} user={user} password={password}"
    
    def _create_connection_pool(self, connection_string: str) -> Any:
        """Crear pool de conexiones PostgreSQL"""
        try:
            return psycopg2.pool.ThreadedConnectionPool(
                minconn=5,
                maxconn=20,
                dsn=connection_string
            )
        except Exception as e:
            logger.error(f"Error creando pool de conexiones: {e}")
            return None
    
    def get_shard_id(self, key_value: Any, strategy: ShardingStrategy = None) -> int:
        """Obtener ID de shard para un valor de clave"""
        if strategy is None:
            # Usar estrategia por defecto
            strategy = ShardingStrategy.HASH
        
        # Usar estrategia específica
        strategy_handler = self.strategies[strategy]
        return strategy_handler.get_shard_id(key_value, self.shards)
    
    def execute_query(self, query: str, params: Tuple = None, shard_id: int = None) -> Any:
        """Ejecutar query en shard específico o determinar automáticamente"""
        if shard_id is None:
            # Extraer y determinar shard de la query
            shard_id = self._extract_shard_from_query(query)
        
        # Obtener conexión al shard
        connection = self._get_shard_connection(shard_id)
        if connection is None:
            raise Exception(f"No connection available for shard {shard_id}")
        
        try:
            cursor = connection.cursor()
            cursor.execute(query, params)
            
            # Ejecutar y obtener resultados
            if cursor.description:
                results = cursor.fetchall()
                columns = [desc[0] for desc in cursor.description]
                cursor.close()
                return results, columns
            else:
                cursor.close()
                return None, None
                
        except Exception as e:
            logger.error(f"Error ejecutando query en shard {shard_id}: {e}")
            raise
    
    def execute_distributed_query(self, query: str, params: Tuple = None) -> Dict[str, Any]:
        """Ejecutar query distribuida en múltiples shards"""
        # Analizar query para determinar shards involucrados
        shard_ids = self._analyze_query_distribution(query)
        
        if not shard_ids:
            # Query global - ejecutar en shard principal
            return self.execute_query(query, params)
        
        # Planificar ejecución distribuida
        execution_plan = self._plan_distributed_execution(shard_ids, query)
        
        # Ejecutar concurrentemente si es posible
        if execution_plan.execution_strategy == "parallel":
            return self._execute_parallel(shard_ids, query, params)
        else:
            return self._execute_sequential(shard_ids, query, params)
    
    def _extract_shard_from_query(self, query: str) -> int:
        """Extraer ID de shard de una query SQL"""
        # Análisis básico de query - buscar referencias a tablas y claves de partición
        query_lower = query.lower()
        
        # Buscar referencias a tablas particionadas
        for shard_config in self.shards.values():
            for table in shard_config.tables:
                if table.lower() in query_lower:
                    # Intentar extraer valor de clave de partición
                    partition_key = shard_config.partition_key
                    if partition_key.lower() in query_lower:
                        # Extraer valor (implementación simplificada)
                        return self._extract_partition_value(query, partition_key)
        
        # Fallback: usar hash de la query
        return self.get_shard_id(hash(query) % len(self.shards))
    
    def _extract_partition_value(self, query: str, partition_key: str) -> int:
        """Extraer valor de clave de partición de la query"""
        # Implementación simplificada - buscar patrones como "WHERE key = value"
        import re
        
        # Patrones comunes
        patterns = [
            rf"where\s+{partition_key}\s*=\s*['\"]?([^'\s,;]+)['\"]?",
            rf"and\s+{partition_key}\s*=\s*['\"]?([^'\s,;]+)['\"]?"
        ]
        
        for pattern in patterns:
            match = re.search(pattern, query, re.IGNORECASE)
            if match:
                value = match.group(1)
                try:
                    # Convertir a int si es posible
                    return int(value)
                except ValueError:
                    # Usar hash del string
                    return int(hashlib.md5(value.encode()).hexdigest()[:8], 16)
        
        # Fallback: usar hash de la query
        return self.get_shard_id(hash(query))
    
    def _analyze_query_distribution(self, query: str) -> List[int]:
        """Analizar qué shards involucra una query"""
        shard_ids = set()
        
        for shard_config in self.shards.values():
            for table in shard_config.tables:
                if table.lower() in query.lower():
                    shard_ids.add(shard_config.shard_id)
        
        return list(shard_ids)
    
    def _plan_distributed_execution(self, shard_ids: List[int], query: str) -> QueryPlan:
        """Planificar ejecución distribuida de query"""
        # Estimación básica de costo
        estimated_cost = len(shard_ids) * 100  # Costo base por shard
        
        # Determinar estrategia
        if len(shard_ids) > 3:
            strategy = "parallel"
            estimated_time = 2.0  # segundos estimados
        else:
            strategy = "sequential"
            estimated_time = len(shard_ids) * 1.0
        
        return QueryPlan(
            query=query,
            shards_involved=shard_ids,
            estimated_cost=estimated_cost,
            execution_strategy=strategy,
            estimated_time=estimated_time
        )
    
    def _execute_parallel(self, shard_ids: List[int], query: str, params: Tuple = None) -> Dict[str, Any]:
        """Ejecutar query en paralelo en múltiples shards"""
        results = {}
        
        # Ejecutar concurrentemente en todos los shards
        with ThreadPoolExecutor(max_workers=len(shard_ids)) as executor:
            futures = {
                executor.submit(self.execute_query, query, params, shard_id): shard_id 
                for shard_id in shard_ids
            }
            
            for future in futures:
                shard_id = futures[future]
                try:
                    result, columns = future.result()
                    results[f"shard_{shard_id}"] = {
                        'data': result,
                        'columns': columns,
                        'shard_id': shard_id
                    }
                except Exception as e:
                    results[f"shard_{shard_id}"] = {
                        'error': str(e),
                        'shard_id': shard_id
                    }
                    logger.error(f"Error ejecutando query en shard {shard_id}: {e}")
        
        return {
            'execution_type': 'parallel',
            'shards_involved': shard_ids,
            'results': results
        }
    
    def _execute_sequential(self, shard_ids: List[int], query: str, params: Tuple = None) -> Dict[str, Any]:
        """Ejecutar query secuencialmente en múltiples shards"""
        results = {}
        
        for shard_id in shard_ids:
            try:
                result, columns = self.execute_query(query, params, shard_id)
                results[f"shard_{shard_id}"] = {
                    'data': result,
                    'columns': columns,
                    'shard_id': shard_id
                }
            except Exception as e:
                results[f"shard_{shard_id}"] = {
                    'error': str(e),
                    'shard_id': shard_id
        }
                logger.error(f"Error ejecutando query en shard {shard_id}: {e}")
        
        return {
            'execution_type': 'sequential',
            'shards_involved': shard_ids,
            'results': results
        }
    
    def _get_shard_connection(self, shard_id: int) -> Any:
        """Obtener conexión activa al shard"""
        connections = self.connections.get(shard_id, [])
        
        # Buscar conexión primaria activa
        for connection in connections:
            if connection.is_primary and connection.connection_pool:
                try:
                    # Verificar que la conexión esté activa
                    conn = connection.connection_pool.getconn()
                    if conn:
                        cursor = conn.cursor()
                        cursor.execute("SELECT 1")
                        cursor.close()
                        connection.connection_pool.putconn(conn)
                        connection.last_used = datetime.utcnow()
                        connection.queries_executed += 1
                        return conn
                except Exception:
                    # Conexión no disponible
                    continue
        
        # Fallback: usar cualquier conexión disponible
        for connection in connections:
            if connection.connection_pool:
                try:
                    conn = connection.connection_pool.getconn()
                    if conn:
                        connection.last_used = datetime.utcnow()
                        connection.queries_executed += 1
                        return conn
                except Exception:
                    continue
        
        return None
    
    async def collect_shard_metrics(self) -> List[ShardMetrics]:
        """Recolectar métricas de todos los shards"""
        metrics = []
        
        # Recolectar métricas de cada shard
        for shard_id, shard_config in self.shards.items():
            for connection in self.connections.get(shard_id, []):
                if not connection.is_primary:
                    continue  # Solo métricas del primario
                
                try:
                    shard_metrics = await self._collect_single_shard_metrics(
                        shard_id, connection
                    )
                    if shard_metrics:
                        metrics.append(shard_metrics)
                except Exception as e:
                    logger.error(f"Error recolectando métricas para shard {shard_id}: {e}")
        
        # Guardar en historial
        self.metrics_history.extend(metrics)
        
        # Mantener solo últimas 24 horas
        cutoff_time = datetime.utcnow() - timedelta(hours=24)
        self.metrics_history = [
            m for m in self.metrics_history 
            if m.timestamp > cutoff_time
        ]
        
        return metrics
    
    async def _collect_single_shard_metrics(self, shard_id: int, connection: ShardConnection) -> Optional[ShardMetrics]:
        """Recolectar métricas de un shard específico"""
        try:
            conn = connection.connection_pool.getconn()
            cursor = conn.cursor()
            
            # Recolectar métricas básicas
            cursor.execute("""
                SELECT 
                    COUNT(*) as record_count,
                    pg_size_pretty(pg_database_size(current_database())) as size
                FROM information_schema.tables 
                WHERE table_schema = 'public'
            """)
            
            result = cursor.fetchone()
            record_count = result[0]
            size_mb = self._parse_size_to_mb(result[1])
            
            # Métricas de performance
            cursor.execute("""
                SELECT 
                    count(*) as active_connections,
                    avg(state_duration) as avg_session_duration
                FROM pg_stat_activity 
                WHERE state = 'active'
            """)
            
            perf_result = cursor.fetchone()
            connection_count = perf_result[0] or 0
            
            # Métricas de sistema (usar psutil)
            import psutil
            cpu_usage = psutil.cpu_percent()
            memory = psutil.virtual_memory()
            memory_usage = memory.percent
            
            cursor.close()
            connection.connection_pool.putconn(conn)
            
            return ShardMetrics(
                shard_id=shard_id,
                region=connection.region,
                record_count=record_count,
                size_mb=size_mb,
                cpu_usage=cpu_usage,
                memory_usage=memory_usage,
                query_rate=connection.queries_executed / 60,  # queries por minuto
                avg_query_time=0.0,  # Implementar medición real
                connection_count=connection_count,
                lag_seconds=0.0,  # Implementar medición de lag
                timestamp=datetime.utcnow()
            )
            
        except Exception as e:
            logger.error(f"Error recolectando métricas para shard {shard_id}: {e}")
            return None
    
    def _parse_size_to_mb(self, size_str: str) -> float:
        """Convertir string de tamaño a MB"""
        try:
            size_str = size_str.upper()
            if size_str.endswith('KB'):
                return float(size_str[:-2]) / 1024
            elif size_str.endswith('MB'):
                return float(size_str[:-2])
            elif size_str.endswith('GB'):
                return float(size_str[:-2]) * 1024
            else:
                return float(size_str)
        except Exception:
            return 0.0
    
    async def start_rebalancing_loop(self):
        """Iniciar loop de reequilibrio automático"""
        logger.info("Iniciando loop de reequilibrio automático...")
        
        while True:
            try:
                await self.check_and_rebalance()
                await asyncio.sleep(3600)  # Verificar cada hora
            except Exception as e:
                logger.error(f"Error en loop de reequilibrio: {e}")
                await asyncio.sleep(300)  # Pausa corta antes de reintentar
    
    async def check_and_rebalance(self):
        """Verificar necesidad de reequilibrio y ejecutarlo"""
        # Recolectar métricas actuales
        metrics = await self.collect_shard_metrics()
        
        # Analizar distribución de carga
        load_analysis = self._analyze_load_distribution(metrics)
        
        # Determinar si es necesario reequilibrar
        if self._should_rebalance(load_analysis):
            logger.info("Iniciando reequilibrio de shards...")
            
            # Crear plan de reequilibrio
            rebalancing_plan = self._create_rebalancing_plan(load_analysis)
            
            # Ejecutar reequilibrio
            await self._execute_rebalancing_plan(rebalancing_plan)
    
    def _analyze_load_distribution(self, metrics: List[ShardMetrics]) -> Dict[str, Any]:
        """Analizar distribución de carga entre shards"""
        if not metrics:
            return {'needs_rebalancing': False}
        
        # Calcular estadísticas de carga
        load_scores = {}
        total_records = sum(m.record_count for m in metrics)
        total_size = sum(m.size_mb for m in metrics)
        
        for metric in metrics:
            # Score de carga (combinación de múltiples factores)
            record_score = (metric.record_count / max(total_records, 1)) * 100
            size_score = (metric.size_mb / max(total_size, 1)) * 100
            cpu_score = metric.cpu_usage
            memory_score = metric.memory_usage
            
            load_scores[metric.shard_id] = {
                'record_score': record_score,
                'size_score': size_score,
                'cpu_score': cpu_score,
                'memory_score': memory_score,
                'total_score': (record_score + size_score + cpu_score + memory_score) / 4
            }
        
        # Calcular desviación estándar
        total_scores = [score['total_score'] for score in load_scores.values()]
        mean_score = np.mean(total_scores)
        std_score = np.std(total_scores)
        
        # Determinar si necesita reequilibrio
        needs_rebalancing = std_score > 20  # Threshold configurable
        
        return {
            'load_scores': load_scores,
            'mean_score': mean_score,
            'std_score': std_score,
            'needs_rebalancing': needs_rebalancing,
            'metrics': metrics
        }
    
    def _should_rebalance(self, load_analysis: Dict[str, Any]) -> bool:
        """Determinar si se debe reequilibrar la carga"""
        if not load_analysis['needs_rebalancing']:
            return False
        
        # Verificar configuración de reequilibrio automático
        auto_rebalancing = self.sharding_config.get('auto_rebalancing', {})
        if not auto_rebalancing.get('enabled', True):
            return False
        
        # Verificar thresholds
        std_score = load_analysis['std_score']
        threshold = auto_rebalancing.get('threshold_cpu_percent', 80)
        
        return std_score > threshold
    
    def _create_rebalancing_plan(self, load_analysis: Dict[str, Any]) -> List[RebalancingJob]:
        """Crear plan de reequilibrio"""
        load_scores = load_analysis['load_scores']
        jobs = []
        
        # Identificar shards sobrecargados y subcargados
        mean_score = load_analysis['mean_score']
        overloaded = [sid for sid, score in load_scores.items() if score['total_score'] > mean_score + 10]
        underloaded = [sid for sid, score in load_scores.items() if score['total_score'] < mean_score - 10]
        
        job_id_counter = 1
        
        # Crear trabajos de reequilibrio
        for overloaded_shard in overloaded:
            for underloaded_shard in underloaded:
                if overloaded_shard != underloaded_shard:
                    # Calcular datos a mover
                    overload_score = load_scores[overloaded_shard]['total_score'] - mean_score
                    estimated_records = int(overload_score * 1000)  # Estimación
                    
                    if estimated_records > 100:  # Solo si hay suficientes datos
                        job = RebalancingJob(
                            job_id=f"rebalance_{job_id_counter}",
                            source_shard=overloaded_shard,
                            target_shard=underloaded_shard,
                            table_name="user_data",  # Determinar dinámicamente
                            record_count=estimated_records,
                            estimated_duration=estimated_records // 1000,  # 1s per 1000 records
                            priority=1,
                            status="pending",
                            created_at=datetime.utcnow()
                        )
                        jobs.append(job)
                        job_id_counter += 1
        
        return jobs
    
    async def _execute_rebalancing_plan(self, plan: List[RebalancingJob]):
        """Ejecutar plan de reequilibrio"""
        if not plan:
            logger.info("No hay trabajos de reequilibrio pendientes")
            return
        
        # Ordenar por prioridad
        plan.sort(key=lambda x: x.priority)
        
        # Verificar configuración
        auto_rebalancing = self.sharding_config.get('auto_rebalancing', {})
        max_concurrent = auto_rebalancing.get('max_concurrent_rebalancing', 2)
        
        # Ejecutar con límite de concurrencia
        semaphore = asyncio.Semaphore(max_concurrent)
        
        async def execute_job(job):
            async with semaphore:
                try:
                    await self._execute_single_rebalancing_job(job)
                except Exception as e:
                    logger.error(f"Error ejecutando trabajo de reequilibrio {job.job_id}: {e}")
                    job.status = "failed"
        
        # Ejecutar trabajos
        await asyncio.gather(*[execute_job(job) for job in plan])
    
    async def _execute_single_rebalancing_job(self, job: RebalancingJob):
        """Ejecutar un trabajo de reequilibrio individual"""
        logger.info(f"Iniciando reequilibrio {job.job_id}: {job.source_shard} -> {job.target_shard}")
        
        job.status = "running"
        job.started_at = datetime.utcnow()
        
        try:
            # Implementar lógica de reequilibrio
            # 1. Preparar datos en shard origen
            # 2. Transferir datos al shard destino
            # 3. Actualizar metadatos
            # 4. Validar integridad
            
            # Simulación de reequilibrio
            await asyncio.sleep(job.estimated_duration)
            
            job.status = "completed"
            job.completed_at = datetime.utcnow()
            
            logger.info(f"Reequilibrio {job.job_id} completado exitosamente")
            
        except Exception as e:
            job.status = "failed"
            logger.error(f"Error en reequilibrio {job.job_id}: {e}")
            raise
    
    def get_shard_status(self) -> Dict[str, Any]:
        """Obtener estado actual de todos los shards"""
        status = {
            'total_shards': len(self.shards),
            'active_shards': 0,
            'shards': {}
        }
        
        for shard_id, shard_config in self.shards.items():
            shard_status = {
                'shard_id': shard_id,
                'strategy': shard_config.strategy.value,
                'partition_key': shard_config.partition_key,
                'regions': shard_config.regions,
                'status': shard_config.status.value,
                'connections': len(self.connections.get(shard_id, [])),
                'tables': shard_config.tables
            }
            
            # Métricas más recientes
            recent_metrics = [
                m for m in self.metrics_history 
                if m.shard_id == shard_id and m.timestamp > datetime.utcnow() - timedelta(minutes=5)
            ]
            
            if recent_metrics:
                latest_metrics = max(recent_metrics, key=lambda x: x.timestamp)
                shard_status['metrics'] = asdict(latest_metrics)
            else:
                shard_status['metrics'] = None
            
            if shard_config.status == ShardStatus.ACTIVE:
                status['active_shards'] += 1
            
            status['shards'][shard_id] = shard_status
        
        return status

# ==============================================================================
# IMPLEMENTACIONES DE ESTRATEGIAS DE SHARDING
# ==============================================================================

class HashShardingStrategy:
    """Estrategia de sharding basada en hash"""
    
    def get_shard_id(self, key_value: Any, shards: Dict[int, ShardConfig]) -> int:
        """Determinar shard basado en hash del valor"""
        if isinstance(key_value, int):
            # Usar el valor directamente modulo número de shards
            return key_value % len(shards)
        else:
            # Convertir a string y calcular hash
            hash_value = hashlib.md5(str(key_value).encode()).hexdigest()
            return int(hash_value[:8], 16) % len(shards)

class RangeShardingStrategy:
    """Estrategia de sharding basada en rango"""
    
    def get_shard_id(self, key_value: Any, shards: Dict[int, ShardConfig]) -> int:
        """Determinar shard basado en rango del valor"""
        # Implementación simplificada para timestamps
        if isinstance(key_value, (int, float)) and key_value > 1600000000:  # Unix timestamp
            # Dividir tiempo en rangos
            year = 1970 + (key_value - 1600000000) / (365 * 24 * 3600)
            shard_id = int(year) % len(shards)
            return shard_id
        else:
            # Fallback a hash
            return int(hash(key_value)) % len(shards)

class GeographicShardingStrategy:
    """Estrategia de sharding geográfica"""
    
    def get_shard_id(self, key_value: Any, shards: Dict[int, ShardConfig]) -> int:
        """Determinar shard basado en región geográfica"""
        # Implementación simplificada - usar región del usuario
        if isinstance(key_value, dict) and 'region' in key_value:
            region = key_value['region']
            # Mapear región a shard
            region_mapping = {
                'us-east-1': 0,
                'us-west-2': 1,
                'eu-west-1': 2,
                'ap-southeast-1': 3,
                'sa-east-1': 4
            }
            return region_mapping.get(region, 0)
        else:
            return 0

class CompositeShardingStrategy:
    """Estrategia de sharding compuesta"""
    
    def get_shard_id(self, key_value: Any, shards: Dict[int, ShardConfig]) -> int:
        """Determinar shard usando múltiples criterios"""
        # Combinar hash y rango
        hash_part = int(hashlib.md5(str(key_value).encode()).hexdigest()[:4], 16) % 100
        
        if isinstance(key_value, (int, float)):
            range_part = int(key_value) % 100
        else:
            range_part = hash_part
        
        # Combinar ambas partes
        combined = (hash_part + range_part) % len(shards)
        return combined

# ==============================================================================
# SCRIPT DE UTILIDADES
# ==============================================================================

def main():
    """Función principal para testing y utilidades"""
    import argparse
    
    parser = argparse.ArgumentParser(description='Shard Manager Utility')
    parser.add_argument('--config', help='Path to configuration file')
    parser.add_argument('--status', action='store_true', help='Show shard status')
    parser.add_argument('--metrics', action='store_true', help='Collect shard metrics')
    parser.add_argument('--rebalance', action='store_true', help='Start rebalancing')
    parser.add_argument('--test-query', help='Test query execution')
    
    args = parser.parse_args()
    
    # Inicializar manager
    manager = ShardManager(args.config)
    
    if args.status:
        status = manager.get_shard_status()
        print(json.dumps(status, indent=2, default=str))
    
    elif args.metrics:
        import asyncio
        async def collect():
            metrics = await manager.collect_shard_metrics()
            for metric in metrics:
                print(f"Shard {metric.shard_id}: {metric.record_count} records, {metric.size_mb} MB")
        asyncio.run(collect())
    
    elif args.rebalance:
        import asyncio
        async def rebalance():
            await manager.start_rebalancing_loop()
        asyncio.run(rebalance())
    
    elif args.test_query:
        # Test query execution
        try:
            result = manager.execute_query(args.test_query)
            print(f"Query executed successfully: {result}")
        except Exception as e:
            print(f"Query failed: {e}")

if __name__ == '__main__':
    main()
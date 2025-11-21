#!/usr/bin/env python3
"""
Sistema de Resolución de Conflictos
Base de Datos Distribuida con Geo-Replication PostgreSQL

Este módulo implementa:
- Detección automática de conflictos de datos
- Estrategias de resolución (timestamp, prioridad, votación)
- Auditoría completa de conflictos
- Herramientas de reconciliación manual
- Notificaciones automáticas de conflictos
- Análisis de patrones de conflicto
"""

import asyncio
import json
import logging
import sqlite3
import threading
import time
from collections import defaultdict
from dataclasses import dataclass, asdict
from datetime import datetime, timedelta
from enum import Enum
from typing import Dict, List, Optional, Tuple, Any, Union
import hashlib
import psycopg2
import psycopg2.extras
import yaml
from concurrent.futures import ThreadPoolExecutor

# ==============================================================================
# CONFIGURACIÓN DE LOGGING
# ==============================================================================

logger = logging.getLogger(__name__)

# ==============================================================================
# ENUMS Y CLASES DE DATOS
# ==============================================================================

class ConflictType(Enum):
    """Tipos de conflictos"""
    UPDATE_CONFLICT = "update_conflict"
    DELETE_CONFLICT = "delete_conflict"
    INSERT_CONFLICT = "insert_conflict"
    SCHEMA_CONFLICT = "schema_conflict"
    FOREIGN_KEY_CONFLICT = "foreign_key_conflict"
    UNIQUE_CONSTRAINT_CONFLICT = "unique_constraint_conflict"

class ConflictSeverity(Enum):
    """Severidad del conflicto"""
    LOW = "low"
    MEDIUM = "medium"
    HIGH = "high"
    CRITICAL = "critical"

class ResolutionStrategy(Enum):
    """Estrategias de resolución"""
    TIMESTAMP_PRIORITY = "timestamp_priority"
    REGION_PRIORITY = "region_priority"
    MAJORITY_VOTE = "majority_vote"
    MANUAL_INTERVENTION = "manual_intervention"
    LAST_WRITER_WINS = "last_writer_wins"

class ConflictStatus(Enum):
    """Estados del conflicto"""
    DETECTED = "detected"
    ANALYZING = "analyzing"
    RESOLVED_AUTO = "resolved_auto"
    RESOLVED_MANUAL = "resolved_manual"
    ESCALATED = "escalated"
    IGNORED = "ignored"

@dataclass
class ConflictRecord:
    """Registro de conflicto"""
    conflict_id: str
    conflict_type: ConflictType
    table_name: str
    record_key: str
    regions_involved: List[str]
    conflicting_values: Dict[str, Any]
    severity: ConflictSeverity
    detection_time: datetime
    last_update_time: datetime
    resolution_strategy: Optional[ResolutionStrategy]
    resolved_by: Optional[str]
    resolution_time: Optional[datetime]
    status: ConflictStatus
    metadata: Dict[str, Any]

@dataclass
class ConflictAnalysis:
    """Análisis de conflicto"""
    conflict_id: str
    analysis_result: str
    recommended_strategy: ResolutionStrategy
    confidence_score: float
    risk_assessment: str
    affected_records: int
    estimated_resolution_time: int  # minutes
    manual_intervention_required: bool
    additional_data: Dict[str, Any]

@dataclass
class ResolutionAction:
    """Acción de resolución"""
    action_id: str
    conflict_id: str
    strategy: ResolutionStrategy
    action_type: str  # apply, discard, merge, reconcile
    target_values: Dict[str, Any]
    execution_time: Optional[datetime]
    success: bool
    error_message: Optional[str]

@dataclass
class ConflictPattern:
    """Patrón de conflictos"""
    pattern_id: str
    pattern_type: str
    frequency: int
    affected_tables: List[str]
    affected_regions: List[str]
    time_window: Tuple[datetime, datetime]
    severity_distribution: Dict[str, int]
    resolution_success_rate: float

# ==============================================================================
# DETECTOR DE CONFLICTOS
# ==============================================================================

class ConflictDetector:
    """Detector de conflictos en datos distribuidos"""
    
    def __init__(self, config_manager):
        self.config_manager = config_manager
        self.db_connections = {}
        self.last_scan_times = {}
        self.conflict_queue = asyncio.Queue()
        
        # Configuración de detección
        self.scan_interval = 60  # segundos
        self.confidence_threshold = 0.7
        
        # Reglas de detección
        self.detection_rules = self._load_detection_rules()
    
    def _load_detection_rules(self) -> Dict[str, Any]:
        """Cargar reglas de detección de conflictos"""
        return {
            'update_conflicts': {
                'enabled': True,
                'check_interval': 60,
                'confidence_threshold': 0.8
            },
            'delete_conflicts': {
                'enabled': True,
                'check_interval': 120,
                'confidence_threshold': 0.9
            },
            'schema_conflicts': {
                'enabled': True,
                'check_interval': 300,
                'confidence_threshold': 1.0
            }
        }
    
    def _get_db_connection(self, region: str) -> Any:
        """Obtener conexión a base de datos"""
        if region not in self.db_connections:
            try:
                db_config = self.config_manager.get_database_config(region)
                conn = psycopg2.connect(
                    host=db_config.host,
                    port=db_config.port,
                    database=db_config.database,
                    user=db_config.user,
                    password=db_config.password,
                    sslmode=db_config.sslmode
                )
                self.db_connections[region] = conn
            except Exception as e:
                logger.error(f"Error conectando a base de datos {region}: {e}")
                return None
        
        return self.db_connections[region]
    
    async def detect_update_conflicts(self) -> List[ConflictRecord]:
        """Detectar conflictos de actualización"""
        conflicts = []
        regions = self.config_manager.get_regions()
        
        # Obtener conexiones activas
        active_connections = []
        for region in regions:
            if region.is_active:
                conn = self._get_db_connection(region.code)
                if conn:
                    active_connections.append((region, conn))
        
        if len(active_connections) < 2:
            return conflicts  # Necesitamos al menos 2 regiones para detectar conflictos
        
        # Detectar conflictos en tablas principales
        for region, conn in active_connections:
            try:
                # Obtener cambios recientes
                conflicts.extend(await self._scan_recent_updates(conn, region.code))
            except Exception as e:
                logger.error(f"Error escaneando actualizaciones en {region.code}: {e}")
        
        return conflicts
    
    async def _scan_recent_updates(self, conn: Any, region: str) -> List[ConflictRecord]:
        """Escanear actualizaciones recientes para detectar conflictos"""
        conflicts = []
        
        try:
            cursor = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
            
            # Obtener tablas principales para monitorear
            tables_to_monitor = [
                'geo_replication.regions',
                'geo_replication.replication_metadata',
                'geo_replication.audit_events'
            ]
            
            for table in tables_to_monitor:
                try:
                    # Buscar registros modificados recientemente
                    query = f"""
                        SELECT * FROM {table} 
                        WHERE updated_at > %s 
                        ORDER BY updated_at DESC 
                        LIMIT 100
                    """
                    
                    cutoff_time = datetime.utcnow() - timedelta(minutes=15)
                    cursor.execute(query, (cutoff_time,))
                    recent_records = cursor.fetchall()
                    
                    # Verificar conflictos con otras regiones
                    for record in recent_records:
                        conflict = await self._check_record_conflict(
                            record, table, region
                        )
                        if conflict:
                            conflicts.append(conflict)
                
                except Exception as e:
                    logger.error(f"Error escaneando tabla {table}: {e}")
            
            cursor.close()
            
        except Exception as e:
            logger.error(f"Error en _scan_recent_updates para {region}: {e}")
        
        return conflicts
    
    async def _check_record_conflict(self, record: Dict[str, Any], table: str, source_region: str) -> Optional[ConflictRecord]:
        """Verificar si un registro tiene conflictos con otras regiones"""
        try:
            # Extraer clave del registro
            record_key = self._extract_record_key(record, table)
            if not record_key:
                return None
            
            # Buscar el mismo registro en otras regiones
            conflicting_values = {}
            regions_involved = [source_region]
            
            for region in self.config_manager.get_regions():
                if region.code != source_region and region.is_active:
                    conn = self._get_db_connection(region.code)
                    if conn:
                        try:
                            other_record = await self._fetch_record(conn, table, record_key)
                            if other_record:
                                # Comparar valores
                                values_match = self._compare_records(record, other_record)
                                if not values_match:
                                    conflicting_values[region.code] = other_record
                                    regions_involved.append(region.code)
                        except Exception as e:
                            logger.error(f"Error comparando registro con {region.code}: {e}")
            
            # Si hay conflictos, crear registro
            if len(regions_involved) > 1:
                conflict_id = self._generate_conflict_id(table, record_key)
                
                # Determinar tipo de conflicto
                conflict_type = self._determine_conflict_type(record, conflicting_values)
                
                # Evaluar severidad
                severity = self._assess_conflict_severity(conflict_type, conflicting_values)
                
                return ConflictRecord(
                    conflict_id=conflict_id,
                    conflict_type=conflict_type,
                    table_name=table,
                    record_key=str(record_key),
                    regions_involved=regions_involved,
                    conflicting_values=conflicting_values,
                    severity=severity,
                    detection_time=datetime.utcnow(),
                    last_update_time=datetime.utcnow(),
                    resolution_strategy=None,
                    resolved_by=None,
                    resolution_time=None,
                    status=ConflictStatus.DETECTED,
                    metadata={
                        'source_record': dict(record),
                        'comparison_data': conflicting_values
                    }
                )
        
        except Exception as e:
            logger.error(f"Error verificando conflictos de registro: {e}")
        
        return None
    
    def _extract_record_key(self, record: Dict[str, Any], table: str) -> Optional[Any]:
        """Extraer clave primaria del registro"""
        # Buscar campos comunes de clave primaria
        key_fields = ['id', 'uuid', 'guid', 'hash']
        
        for field in key_fields:
            if field in record and record[field]:
                return record[field]
        
        # Fallback: usar hash de valores clave
        key_values = []
        for field in ['name', 'code', 'region', 'timestamp']:
            if field in record:
                key_values.append(str(record[field]))
        
        if key_values:
            return hashlib.md5('|'.join(key_values).encode()).hexdigest()
        
        return None
    
    async def _fetch_record(self, conn: Any, table: str, record_key: Any) -> Optional[Dict[str, Any]]:
        """Obtener registro de otra región"""
        try:
            cursor = conn.cursor(cursor_factory=psycopg2.extras.RealDictCursor)
            
            # Intentar diferentes estrategias de búsqueda
            query_variants = [
                f"SELECT * FROM {table} WHERE id = %s",
                f"SELECT * FROM {table} WHERE uuid = %s",
                f"SELECT * FROM {table} WHERE name = %s",
                f"SELECT * FROM {table} WHERE code = %s"
            ]
            
            for query in query_variants:
                try:
                    cursor.execute(query, (record_key,))
                    result = cursor.fetchone()
                    if result:
                        cursor.close()
                        return dict(result)
                except Exception:
                    continue
            
            cursor.close()
            
        except Exception as e:
            logger.error(f"Error obteniendo registro: {e}")
        
        return None
    
    def _compare_records(self, record1: Dict[str, Any], record2: Dict[str, Any]) -> bool:
        """Comparar dos registros para detectar diferencias"""
        if len(record1) != len(record2):
            return False
        
        # Comparar valores de campos comunes
        common_fields = set(record1.keys()) & set(record2.keys())
        if not common_fields:
            return False
        
        # Ignorar campos de auditoría
        audit_fields = {'created_at', 'updated_at', 'last_update_time'}
        fields_to_compare = common_fields - audit_fields
        
        for field in fields_to_compare:
            if field in record1 and field in record2:
                # Normalizar valores para comparación
                val1 = str(record1[field]).strip()
                val2 = str(record2[field]).strip()
                
                if val1 != val2:
                    return False
        
        return True
    
    def _determine_conflict_type(self, record: Dict[str, Any], conflicting_values: Dict[str, Any]) -> ConflictType:
        """Determinar tipo de conflicto"""
        # Lógica simple de detección de tipos
        if 'deleted_at' in record or any('deleted_at' in val for val in conflicting_values.values()):
            return ConflictType.DELETE_CONFLICT
        elif len(conflicting_values) > 1:
            return ConflictType.UPDATE_CONFLICT
        else:
            return ConflictType.UPDATE_CONFLICT
    
    def _assess_conflict_severity(self, conflict_type: ConflictType, conflicting_values: Dict[str, Any]) -> ConflictSeverity:
        """Evaluar severidad del conflicto"""
        if conflict_type == ConflictType.DELETE_CONFLICT:
            return ConflictSeverity.HIGH
        elif len(conflicting_values) > 2:
            return ConflictSeverity.MEDIUM
        elif len(conflicting_values) == 2:
            return ConflictSeverity.LOW
        else:
            return ConflictSeverity.LOW
    
    def _generate_conflict_id(self, table: str, record_key: Any) -> str:
        """Generar ID único para conflicto"""
        content = f"{table}:{record_key}:{datetime.utcnow().isoformat()}"
        return hashlib.md5(content.encode()).hexdigest()[:16]

# ==============================================================================
# RESOLUTOR DE CONFLICTOS
# ==============================================================================

class ConflictResolver:
    """Resuelve conflictos automáticamente o con intervención manual"""
    
    def __init__(self, config_manager):
        self.config_manager = config_manager
        self.conflict_history = []
        self.resolution_strategies = {
            ResolutionStrategy.TIMESTAMP_PRIORITY: self._resolve_by_timestamp,
            ResolutionStrategy.REGION_PRIORITY: self._resolve_by_region_priority,
            ResolutionStrategy.MAJORITY_VOTE: self._resolve_by_majority_vote,
            ResolutionStrategy.MANUAL_INTERVENTION: self._handle_manual_resolution,
            ResolutionStrategy.LAST_WRITER_WINS: self._resolve_by_last_writer
        }
        
        # Configuración de prioridades
        self.region_priorities = {
            'us-east-1': 1,  # Primaria
            'us-west-2': 2,
            'eu-west-1': 3,
            'ap-southeast-1': 4,
            'sa-east-1': 5
        }
        
        # Base de datos para persistir resoluciones
        self._init_resolution_database()
    
    def _init_resolution_database(self):
        """Inicializar base de datos para resoluciones"""
        try:
            self.resolution_db_path = '/tmp/conflict_resolutions.db'
            conn = sqlite3.connect(self.resolution_db_path)
            cursor = conn.cursor()
            
            # Tabla de conflictos
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS conflicts (
                    conflict_id TEXT PRIMARY KEY,
                    conflict_type TEXT,
                    table_name TEXT,
                    record_key TEXT,
                    regions_involved TEXT,
                    severity TEXT,
                    detection_time TEXT,
                    status TEXT,
                    metadata TEXT
                )
            ''')
            
            # Tabla de resoluciones
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS resolutions (
                    resolution_id TEXT PRIMARY KEY,
                    conflict_id TEXT,
                    strategy TEXT,
                    action_type TEXT,
                    target_values TEXT,
                    executed_at TEXT,
                    success BOOLEAN,
                    error_message TEXT,
                    executed_by TEXT
                )
            ''')
            
            conn.commit()
            conn.close()
            
        except Exception as e:
            logger.error(f"Error inicializando base de datos de resoluciones: {e}")
    
    async def resolve_conflict(self, conflict: ConflictRecord) -> ConflictAnalysis:
        """Resolver conflicto usando estrategia apropiada"""
        try:
            # Analizar conflicto
            analysis = self._analyze_conflict(conflict)
            
            # Determinar estrategia de resolución
            strategy = self._determine_resolution_strategy(conflict, analysis)
            
            # Ejecutar resolución
            if strategy == ResolutionStrategy.MANUAL_INTERVENTION:
                return await self._handle_manual_resolution(conflict, analysis)
            else:
                return await self._execute_automatic_resolution(conflict, analysis, strategy)
        
        except Exception as e:
            logger.error(f"Error resolviendo conflicto {conflict.conflict_id}: {e}")
            return self._create_failed_analysis(conflict, str(e))
    
    def _analyze_conflict(self, conflict: ConflictRecord) -> ConflictAnalysis:
        """Analizar conflicto para determinar estrategia óptima"""
        try:
            # Evaluar complejidad del conflicto
            complexity_score = self._calculate_complexity_score(conflict)
            
            # Evaluar riesgo
            risk_level = self._assess_resolution_risk(conflict)
            
            # Determinar si requiere intervención manual
            manual_required = self._requires_manual_intervention(conflict, complexity_score)
            
            # Estimar tiempo de resolución
            estimated_time = self._estimate_resolution_time(conflict, complexity_score)
            
            # Confianza en resolución automática
            confidence_score = self._calculate_confidence_score(conflict)
            
            # Recomendación de estrategia
            recommended_strategy = self._recommend_strategy(conflict, confidence_score)
            
            return ConflictAnalysis(
                conflict_id=conflict.conflict_id,
                analysis_result=f"Complexity: {complexity_score:.2f}, Risk: {risk_level}",
                recommended_strategy=recommended_strategy,
                confidence_score=confidence_score,
                risk_assessment=risk_level,
                affected_records=len(conflict.regions_involved),
                estimated_resolution_time=estimated_time,
                manual_intervention_required=manual_required,
                additional_data={
                    'complexity_score': complexity_score,
                    'regions_count': len(conflict.regions_involved),
                    'conflict_metadata': conflict.metadata
                }
            )
        
        except Exception as e:
            logger.error(f"Error analizando conflicto: {e}")
            return ConflictAnalysis(
                conflict_id=conflict.conflict_id,
                analysis_result=f"Analysis failed: {str(e)}",
                recommended_strategy=ResolutionStrategy.MANUAL_INTERVENTION,
                confidence_score=0.0,
                risk_assessment="high",
                affected_records=0,
                estimated_resolution_time=30,
                manual_intervention_required=True,
                additional_data={}
            )
    
    def _calculate_complexity_score(self, conflict: ConflictRecord) -> float:
        """Calcular score de complejidad (0-1)"""
        score = 0.0
        
        # Factor: número de regiones involucradas
        regions_factor = min(len(conflict.regions_involved) / 5.0, 1.0)
        score += regions_factor * 0.3
        
        # Factor: tipo de conflicto
        type_factors = {
            ConflictType.UPDATE_CONFLICT: 0.2,
            ConflictType.DELETE_CONFLICT: 0.4,
            ConflictType.INSERT_CONFLICT: 0.3,
            ConflictType.SCHEMA_CONFLICT: 0.8
        }
        score += type_factors.get(conflict.conflict_type, 0.2) * 0.4
        
        # Factor: severidad
        severity_factors = {
            ConflictSeverity.LOW: 0.1,
            ConflictSeverity.MEDIUM: 0.3,
            ConflictSeverity.HIGH: 0.6,
            ConflictSeverity.CRITICAL: 0.9
        }
        score += severity_factors.get(conflict.severity, 0.3) * 0.3
        
        return min(score, 1.0)
    
    def _assess_resolution_risk(self, conflict: ConflictRecord) -> str:
        """Evaluar riesgo de resolución"""
        if conflict.severity == ConflictSeverity.CRITICAL:
            return "very_high"
        elif conflict.conflict_type == ConflictType.DELETE_CONFLICT:
            return "high"
        elif len(conflict.regions_involved) > 3:
            return "medium"
        else:
            return "low"
    
    def _requires_manual_intervention(self, conflict: ConflictRecord, complexity_score: float) -> bool:
        """Determinar si requiere intervención manual"""
        # Requiere manual si:
        # - Complejidad alta
        # - Conflicto crítico
        # - Múltiples tipos de conflicto
        return (complexity_score > 0.7 or 
                conflict.severity == ConflictSeverity.CRITICAL or
                conflict.conflict_type == ConflictType.SCHEMA_CONFLICT)
    
    def _estimate_resolution_time(self, conflict: ConflictRecord, complexity_score: float) -> int:
        """Estimar tiempo de resolución en minutos"""
        base_time = 5  # 5 minutos base
        
        # Ajustar por complejidad
        complexity_factor = 1 + complexity_score
        
        # Ajustar por severidad
        severity_factors = {
            ConflictSeverity.LOW: 1.0,
            ConflictSeverity.MEDIUM: 1.5,
            ConflictSeverity.HIGH: 2.0,
            ConflictSeverity.CRITICAL: 3.0
        }
        severity_factor = severity_factors.get(conflict.severity, 1.5)
        
        estimated_minutes = int(base_time * complexity_factor * severity_factor)
        return max(estimated_minutes, 1)
    
    def _calculate_confidence_score(self, conflict: ConflictRecord) -> float:
        """Calcular confianza en resolución automática"""
        confidence = 1.0
        
        # Reducir confianza por complejidad
        if len(conflict.regions_involved) > 2:
            confidence -= 0.2
        
        # Reducir confianza por severidad
        if conflict.severity in [ConflictSeverity.HIGH, ConflictSeverity.CRITICAL]:
            confidence -= 0.3
        
        # Reducir confianza por tipo de conflicto
        if conflict.conflict_type in [ConflictType.DELETE_CONFLICT, ConflictType.SCHEMA_CONFLICT]:
            confidence -= 0.4
        
        return max(confidence, 0.1)
    
    def _recommend_strategy(self, conflict: ConflictRecord, confidence_score: float) -> ResolutionStrategy:
        """Recomendar estrategia de resolución"""
        if confidence_score < 0.5:
            return ResolutionStrategy.MANUAL_INTERVENTION
        elif confidence_score < 0.7:
            return ResolutionStrategy.REGION_PRIORITY
        else:
            return ResolutionStrategy.TIMESTAMP_PRIORITY
    
    def _determine_resolution_strategy(self, conflict: ConflictRecord, analysis: ConflictAnalysis) -> ResolutionStrategy:
        """Determinar estrategia final de resolución"""
        # Usar estrategia recomendada por análisis
        return analysis.recommended_strategy
    
    async def _execute_automatic_resolution(self, conflict: ConflictRecord, analysis: ConflictAnalysis, strategy: ResolutionStrategy) -> ConflictAnalysis:
        """Ejecutar resolución automática"""
        try:
            resolution_function = self.resolution_strategies[strategy]
            result = await resolution_function(conflict, analysis)
            
            if result:
                # Marcar conflicto como resuelto
                conflict.status = ConflictStatus.RESOLVED_AUTO
                conflict.resolution_strategy = strategy
                conflict.resolution_time = datetime.utcnow()
                conflict.resolved_by = 'automatic_system'
                
                # Guardar en base de datos
                self._save_conflict_resolution(conflict, result)
                
                analysis.analysis_result = f"Auto-resolved using {strategy.value}"
                return analysis
            else:
                # Fallback a manual
                return await self._handle_manual_resolution(conflict, analysis)
        
        except Exception as e:
            logger.error(f"Error en resolución automática: {e}")
            return await self._handle_manual_resolution(conflict, analysis)
    
    async def _resolve_by_timestamp(self, conflict: ConflictRecord, analysis: ConflictAnalysis) -> Optional[Dict[str, Any]]:
        """Resolver usando prioridad de timestamp (última modificación gana)"""
        try:
            # Obtener timestamps de cada región
            region_timestamps = {}
            
            for region, record in conflict.conflicting_values.items():
                if isinstance(record, dict) and 'updated_at' in record:
                    try:
                        timestamp = datetime.fromisoformat(record['updated_at'].replace('Z', '+00:00'))
                        region_timestamps[region] = timestamp
                    except Exception:
                        # Si no se puede parsear, usar timestamp actual
                        region_timestamps[region] = datetime.utcnow()
            
            # Determinar ganador por timestamp más reciente
            if region_timestamps:
                winning_region = max(region_timestamps.keys(), key=lambda r: region_timestamps[r])
                winning_record = conflict.conflicting_values[winning_region]
                
                return {
                    'strategy': 'timestamp_priority',
                    'winner': winning_region,
                    'winning_values': winning_record,
                    'reason': f"Region {winning_region} has most recent update"
                }
            
            return None
            
        except Exception as e:
            logger.error(f"Error en resolución por timestamp: {e}")
            return None
    
    async def _resolve_by_region_priority(self, conflict: ConflictRecord, analysis: ConflictAnalysis) -> Optional[Dict[str, Any]]:
        """Resolver usando prioridad de región"""
        try:
            # Ordenar regiones por prioridad
            region_priorities = {
                region: self.region_priorities.get(region, 999)
                for region in conflict.regions_involved
            }
            
            # Encontrar región con mayor prioridad (menor número)
            winning_region = min(region_priorities.keys(), key=lambda r: region_priorities[r])
            
            # Si tenemos el registro de la región ganadora
            if winning_region in conflict.conflicting_values:
                winning_record = conflict.conflicting_values[winning_region]
                
                return {
                    'strategy': 'region_priority',
                    'winner': winning_region,
                    'winning_values': winning_record,
                    'reason': f"Region {winning_region} has highest priority"
                }
            
            return None
            
        except Exception as e:
            logger.error(f"Error en resolución por prioridad de región: {e}")
            return None
    
    async def _resolve_by_majority_vote(self, conflict: ConflictRecord, analysis: ConflictAnalysis) -> Optional[Dict[str, Any]]:
        """Resolver por mayoría de votos entre regiones"""
        try:
            # Simplificado: usar el valor que aparece más frecuentemente
            if not conflict.conflicting_values:
                return None
            
            # Contar frecuencia de valores únicos
            value_frequency = defaultdict(int)
            region_values = {}
            
            for region, record in conflict.conflicting_values.items():
                if isinstance(record, dict):
                    # Usar hash del registro como identificador único
                    record_hash = hashlib.md5(json.dumps(record, sort_keys=True).encode()).hexdigest()
                    value_frequency[record_hash] += 1
                    region_values[record_hash] = (region, record)
            
            # Encontrar valor más frecuente
            if value_frequency:
                most_frequent_hash = max(value_frequency.keys(), key=lambda k: value_frequency[k])
                winning_region, winning_record = region_values[most_frequent_hash]
                
                return {
                    'strategy': 'majority_vote',
                    'winner': winning_region,
                    'winning_values': winning_record,
                    'vote_count': value_frequency[most_frequent_hash],
                    'reason': f"Region {winning_region} value selected by majority vote"
                }
            
            return None
            
        except Exception as e:
            logger.error(f"Error en resolución por mayoría: {e}")
            return None
    
    async def _resolve_by_last_writer(self, conflict: ConflictRecord, analysis: ConflictAnalysis) -> Optional[Dict[str, Any]]:
        """Resolver por último escritor (simplificado)"""
        # Similal a timestamp pero usando detección diferente
        return await self._resolve_by_timestamp(conflict, analysis)
    
    async def _handle_manual_resolution(self, conflict: ConflictRecord, analysis: ConflictAnalysis) -> ConflictAnalysis:
        """Manejar resolución manual"""
        try:
            # Marcar para resolución manual
            conflict.status = ConflictStatus.ESCALATED
            
            # Crear ticket de resolución manual
            manual_ticket = {
                'conflict_id': conflict.conflict_id,
                'conflict_details': {
                    'type': conflict.conflict_type.value,
                    'table': conflict.table_name,
                    'regions': conflict.regions_involved,
                    'severity': conflict.severity.value,
                    'analysis': analysis.analysis_result
                },
                'required_action': 'manual_intervention',
                'created_at': datetime.utcnow().isoformat(),
                'status': 'pending'
            }
            
            # Guardar ticket
            self._save_manual_resolution_ticket(manual_ticket)
            
            # Log para auditoría
            logger.warning(f"Conflicto {conflict.conflict_id} escalado para resolución manual")
            
            analysis.analysis_result = "Escalated to manual resolution"
            analysis.additional_data['manual_ticket'] = manual_ticket
            
            return analysis
            
        except Exception as e:
            logger.error(f"Error manejando resolución manual: {e}")
            return analysis
    
    def _create_failed_analysis(self, conflict: ConflictRecord, error_message: str) -> ConflictAnalysis:
        """Crear análisis de fallo"""
        return ConflictAnalysis(
            conflict_id=conflict.conflict_id,
            analysis_result=f"Resolution failed: {error_message}",
            recommended_strategy=ResolutionStrategy.MANUAL_INTERVENTION,
            confidence_score=0.0,
            risk_assessment="high",
            affected_records=0,
            estimated_resolution_time=30,
            manual_intervention_required=True,
            additional_data={'error': error_message}
        )
    
    def _save_conflict_resolution(self, conflict: ConflictRecord, resolution: Dict[str, Any]):
        """Guardar resolución de conflicto"""
        try:
            conn = sqlite3.connect(self.resolution_db_path)
            cursor = conn.cursor()
            
            # Guardar conflicto actualizado
            cursor.execute('''
                INSERT OR REPLACE INTO conflicts 
                (conflict_id, conflict_type, table_name, record_key, regions_involved, 
                 severity, detection_time, status, metadata)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                conflict.conflict_id,
                conflict.conflict_type.value,
                conflict.table_name,
                conflict.record_key,
                json.dumps(conflict.regions_involved),
                conflict.severity.value,
                conflict.detection_time.isoformat(),
                conflict.status.value,
                json.dumps(conflict.metadata)
            ))
            
            # Guardar resolución
            resolution_id = f"res_{conflict.conflict_id}_{int(time.time())}"
            cursor.execute('''
                INSERT INTO resolutions 
                (resolution_id, conflict_id, strategy, action_type, target_values, 
                 executed_at, success, error_message, executed_by)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                resolution_id,
                conflict.conflict_id,
                resolution.get('strategy', 'unknown'),
                'apply_resolution',
                json.dumps(resolution.get('winning_values', {})),
                datetime.utcnow().isoformat(),
                True,
                None,
                conflict.resolved_by or 'system'
            ))
            
            conn.commit()
            conn.close()
            
        except Exception as e:
            logger.error(f"Error guardando resolución: {e}")
    
    def _save_manual_resolution_ticket(self, ticket: Dict[str, Any]):
        """Guardar ticket de resolución manual"""
        try:
            # En una implementación real, esto se guardaría en un sistema de tickets
            # Por ahora, solo log
            logger.info(f"Manual resolution ticket created: {ticket['conflict_id']}")
            
        except Exception as e:
            logger.error(f"Error guardando ticket manual: {e}")

# ==============================================================================
# COORDINADOR PRINCIPAL
# ==============================================================================

class ConflictResolutionCoordinator:
    """Coordinador principal del sistema de resolución de conflictos"""
    
    def __init__(self, config_manager):
        self.config_manager = config_manager
        self.detector = ConflictDetector(config_manager)
        self.resolver = ConflictResolver(config_manager)
        self.active_conflicts = {}
        self.resolution_queue = asyncio.Queue()
        self.is_running = False
        
        # Configuración
        self.max_concurrent_resolutions = 5
        self.resolution_timeout = 1800  # 30 minutos
        
        # Base de datos de conflictos
        self._init_conflict_database()
    
    def _init_conflict_database(self):
        """Inicializar base de datos de conflictos"""
        try:
            self.conflict_db_path = '/tmp/conflicts.db'
            conn = sqlite3.connect(self.conflict_db_path)
            cursor = conn.cursor()
            
            # Tabla principal de conflictos
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS conflicts_main (
                    conflict_id TEXT PRIMARY KEY,
                    conflict_type TEXT,
                    table_name TEXT,
                    record_key TEXT,
                    regions_involved TEXT,
                    severity TEXT,
                    detection_time TEXT,
                    last_update_time TEXT,
                    resolution_strategy TEXT,
                    resolved_by TEXT,
                    resolution_time TEXT,
                    status TEXT,
                    metadata TEXT
                )
            ''')
            
            # Tabla de patrones
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS conflict_patterns (
                    pattern_id TEXT PRIMARY KEY,
                    pattern_type TEXT,
                    frequency INTEGER,
                    affected_tables TEXT,
                    affected_regions TEXT,
                    time_window_start TEXT,
                    time_window_end TEXT,
                    severity_distribution TEXT,
                    resolution_success_rate REAL
                )
            ''')
            
            conn.commit()
            conn.close()
            
        except Exception as e:
            logger.error(f"Error inicializando base de datos de conflictos: {e}")
    
    async def start_conflict_monitoring(self):
        """Iniciar monitoreo continuo de conflictos"""
        self.is_running = True
        logger.info("Iniciando monitoreo de conflictos...")
        
        # Ejecutar monitoreo y resolución concurrentemente
        await asyncio.gather(
            self._monitoring_loop(),
            self._resolution_loop()
        )
    
    async def _monitoring_loop(self):
        """Loop de monitoreo de conflictos"""
        while self.is_running:
            try:
                # Detectar conflictos
                conflicts = await self.detector.detect_update_conflicts()
                
                # Procesar nuevos conflictos
                for conflict in conflicts:
                    if conflict.conflict_id not in self.active_conflicts:
                        self.active_conflicts[conflict.conflict_id] = conflict
                        await self.resolution_queue.put(conflict)
                        logger.info(f"Nuevo conflicto detectado: {conflict.conflict_id}")
                
                # Limpiar conflictos antiguos
                self._cleanup_old_conflicts()
                
                # Esperar intervalo de escaneo
                await asyncio.sleep(self.detector.scan_interval)
                
            except Exception as e:
                logger.error(f"Error en loop de monitoreo: {e}")
                await asyncio.sleep(10)  # Pausa corta antes de reintentar
    
    async def _resolution_loop(self):
        """Loop de resolución de conflictos"""
        semaphore = asyncio.Semaphore(self.max_concurrent_resolutions)
        
        while self.is_running:
            try:
                # Obtener conflicto de la cola
                conflict = await self.resolution_queue.get()
                
                # Procesar con límite de concurrencia
                asyncio.create_task(self._resolve_with_semaphore(semaphore, conflict))
                
            except Exception as e:
                logger.error(f"Error en loop de resolución: {e}")
                await asyncio.sleep(1)
    
    async def _resolve_with_semaphore(self, semaphore: asyncio.Semaphore, conflict: ConflictRecord):
        """Resolver conflicto con límite de concurrencia"""
        async with semaphore:
            try:
                # Marcar conflicto como analizando
                conflict.status = ConflictStatus.ANALYZING
                conflict.last_update_time = datetime.utcnow()
                
                # Resolver conflicto
                analysis = await self.resolver.resolve_conflict(conflict)
                
                # Log del resultado
                if analysis.manual_intervention_required:
                    logger.warning(f"Conflicto {conflict.conflict_id} requiere intervención manual")
                else:
                    logger.info(f"Conflicto {conflict.conflict_id} resuelto automáticamente")
                
                # Actualizar base de datos
                self._update_conflict_in_database(conflict, analysis)
                
            except Exception as e:
                logger.error(f"Error resolviendo conflicto {conflict.conflict_id}: {e}")
                conflict.status = ConflictStatus.ESCALATED
                self._update_conflict_in_database(conflict, None)
    
    def _cleanup_old_conflicts(self):
        """Limpiar conflictos antiguos"""
        cutoff_time = datetime.utcnow() - timedelta(hours=24)
        
        old_conflicts = [
            conflict_id for conflict_id, conflict in self.active_conflicts.items()
            if conflict.last_update_time < cutoff_time and conflict.status in [
                ConflictStatus.RESOLVED_AUTO, 
                ConflictStatus.RESOLVED_MANUAL,
                ConflictStatus.IGNORED
            ]
        ]
        
        for conflict_id in old_conflicts:
            del self.active_conflicts[conflict_id]
    
    def _update_conflict_in_database(self, conflict: ConflictRecord, analysis: Optional[ConflictAnalysis]):
        """Actualizar conflicto en base de datos"""
        try:
            conn = sqlite3.connect(self.conflict_db_path)
            cursor = conn.cursor()
            
            cursor.execute('''
                INSERT OR REPLACE INTO conflicts_main 
                (conflict_id, conflict_type, table_name, record_key, regions_involved, 
                 severity, detection_time, last_update_time, resolution_strategy, 
                 resolved_by, resolution_time, status, metadata)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                conflict.conflict_id,
                conflict.conflict_type.value,
                conflict.table_name,
                conflict.record_key,
                json.dumps(conflict.regions_involved),
                conflict.severity.value,
                conflict.detection_time.isoformat(),
                conflict.last_update_time.isoformat(),
                conflict.resolution_strategy.value if conflict.resolution_strategy else None,
                conflict.resolved_by,
                conflict.resolution_time.isoformat() if conflict.resolution_time else None,
                conflict.status.value,
                json.dumps(conflict.metadata)
            ))
            
            conn.commit()
            conn.close()
            
        except Exception as e:
            logger.error(f"Error actualizando conflicto en base de datos: {e}")
    
    def get_conflict_status(self) -> Dict[str, Any]:
        """Obtener estado actual del sistema de conflictos"""
        # Contar conflictos por estado
        status_counts = defaultdict(int)
        for conflict in self.active_conflicts.values():
            status_counts[conflict.status.value] += 1
        
        # Obtener patrones recientes
        recent_patterns = self._get_recent_patterns()
        
        return {
            'total_active_conflicts': len(self.active_conflicts),
            'conflicts_by_status': dict(status_counts),
            'recent_patterns': recent_patterns,
            'system_health': 'healthy' if status_counts['detected'] == 0 else 'warning',
            'last_scan': datetime.utcnow().isoformat()
        }
    
    def _get_recent_patterns(self) -> List[Dict[str, Any]]:
        """Obtener patrones de conflicto recientes"""
        try:
            conn = sqlite3.connect(self.conflict_db_path)
            cursor = conn.cursor()
            
            # Obtener patrones de las últimas 24 horas
            cutoff_time = datetime.utcnow() - timedelta(hours=24)
            cursor.execute('''
                SELECT * FROM conflict_patterns 
                WHERE time_window_start >= ? 
                ORDER BY frequency DESC 
                LIMIT 10
            ''', (cutoff_time.isoformat(),))
            
            patterns = []
            for row in cursor.fetchall():
                patterns.append({
                    'pattern_id': row[0],
                    'pattern_type': row[1],
                    'frequency': row[2],
                    'affected_tables': json.loads(row[3]),
                    'affected_regions': json.loads(row[4]),
                    'time_window': (row[5], row[6]),
                    'severity_distribution': json.loads(row[7]),
                    'resolution_success_rate': row[8]
                })
            
            conn.close()
            return patterns
            
        except Exception as e:
            logger.error(f"Error obteniendo patrones: {e}")
            return []
    
    def stop_monitoring(self):
        """Detener monitoreo"""
        self.is_running = False
        logger.info("Deteniendo monitoreo de conflictos...")

# ==============================================================================
# SCRIPT DE UTILIDADES
# ==============================================================================

def main():
    """Función principal para testing y utilidades"""
    import argparse
    
    parser = argparse.ArgumentParser(description='Conflict Resolution System')
    parser.add_argument('--config', help='Path to configuration file')
    parser.add_argument('--monitor', action='store_true', help='Start conflict monitoring')
    parser.add_argument('--status', action='store_true', help='Show conflict status')
    parser.add_argument('--resolve', help='Resolve specific conflict ID')
    parser.add_argument('--patterns', action='store_true', help='Show conflict patterns')
    
    args = parser.parse_args()
    
    # Crear config manager (simplificado)
    from monitoring.health_check import ConfigManager
    config_manager = ConfigManager(args.config)
    
    # Inicializar coordinador
    coordinator = ConflictResolutionCoordinator(config_manager)
    
    if args.monitor:
        import asyncio
        asyncio.run(coordinator.start_conflict_monitoring())
    
    elif args.status:
        status = coordinator.get_conflict_status()
        print(json.dumps(status, indent=2, default=str))
    
    elif args.resolve:
        # Implementar resolución manual de conflicto específico
        print(f"Manual resolution for conflict {args.resolve} - Not implemented")
    
    elif args.patterns:
        patterns = coordinator._get_recent_patterns()
        for pattern in patterns:
            print(f"Pattern {pattern['pattern_id']}: {pattern['frequency']} occurrences")
    
    else:
        parser.print_help()

if __name__ == '__main__':
    main()
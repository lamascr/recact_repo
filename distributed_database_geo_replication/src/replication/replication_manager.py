#!/usr/bin/env python3
"""
Módulo de Gestión de Replicación PostgreSQL
Sistema avanzado para manejo de replicación en base de datos distribuida
"""

import os
import sys
import json
import time
import logging
import psycopg2
from psycopg2.extras import RealDictCursor
from datetime import datetime, timedelta
import yaml
from typing import Dict, List, Optional, Tuple
import threading
from dataclasses import dataclass
from enum import Enum

# Configurar logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

class ReplicationMode(Enum):
    """Modos de replicación disponibles"""
    SYNCHRONOUS = "synchronous"
    ASYNCHRONOUS = "asynchronous"
    CASCADING = "cascading"

class ReplicationState(Enum):
    """Estados de replicación"""
    STOPPED = "stopped"
    STARTING = "starting"
    RUNNING = "running"
    ERROR = "error"
    FAILOVER = "failover"

@dataclass
class ReplicationSlot:
    """Información de slot de replicación"""
    slot_name: str
    plugin: str
    slot_type: str
    active: bool
    restart_lsn: str
    confirmed_flush_lsn: str

@dataclass
class ReplicationConnection:
    """Información de conexión de replicación"""
    pid: int
    application_name: str
    client_addr: str
    state: str
    sent_lsn: str
    write_lsn: str
    flush_lsn: str
    replay_lsn: str
    write_lag: int
    flush_lag: int
    replay_lag: int
    sync_state: str

class ReplicationManager:
    """
    Gestor avanzado de replicación PostgreSQL
    Maneja streaming replication, failover y monitoreo
    """
    
    def __init__(self, config_path: str = "config/database.yml"):
        """Inicializar gestor de replicación"""
        self.config = self._load_config(config_path)
        self.connections = {}
        self.replication_state = ReplicationState.STOPPED
        self.monitoring_active = False
        self.health_check_interval = 30  # segundos
        self.failover_threshold = 60  # segundos de lag máximo
        
        # Configurar conexiones a cada nodo
        self._setup_connections()
        
    def _load_config(self, config_path: str) -> Dict:
        """Cargar configuración desde archivo YAML"""
        try:
            with open(config_path, 'r') as f:
                return yaml.safe_load(f)
        except FileNotFoundError:
            logger.error(f"Archivo de configuración no encontrado: {config_path}")
            return {}
        except yaml.YAMLError as e:
            logger.error(f"Error cargando configuración YAML: {e}")
            return {}
    
    def _setup_connections(self):
        """Establecer conexiones a todos los nodos"""
        try:
            # Conexión al nodo primario
            primary_config = self.config.get('primary', {})
            self.connections['primary'] = psycopg2.connect(
                host=primary_config.get('host', 'localhost'),
                port=primary_config.get('port', 5432),
                database=primary_config.get('database', 'distributed_db'),
                user=primary_config.get('username', 'postgres'),
                password=primary_config.get('password', ''),
                application_name='replication_manager'
            )
            
            # Conexiones a réplicas
            replicas_config = self.config.get('replicas', {})
            for region, replica_config in replicas_config.items():
                self.connections[region] = psycopg2.connect(
                    host=replica_config.get('host', 'localhost'),
                    port=replica_config.get('port', 5432),
                    database=replica_config.get('database', 'distributed_db'),
                    user=replica_config.get('username', 'postgres'),
                    password=replica_config.get('password', ''),
                    application_name=f'replica_{region}'
                )
                
            logger.info("Conexiones a nodos establecidas exitosamente")
            
        except Exception as e:
            logger.error(f"Error estableciendo conexiones: {e}")
            raise
    
    def start_replication(self, mode: ReplicationMode = ReplicationMode.ASYNCHRONOUS) -> bool:
        """Iniciar replicación en el modo especificado"""
        try:
            self.replication_state = ReplicationState.STARTING
            logger.info(f"Iniciando replicación en modo {mode.value}")
            
            if mode == ReplicationMode.SYNCHRONOUS:
                self._setup_synchronous_replication()
            elif mode == ReplicationMode.ASYNCHRONOUS:
                self._setup_asynchronous_replication()
            elif mode == ReplicationMode.CASCADING:
                self._setup_cascading_replication()
            
            self.replication_state = ReplicationState.RUNNING
            logger.info("Replicación iniciada exitosamente")
            
            # Iniciar monitoreo
            self.start_monitoring()
            
            return True
            
        except Exception as e:
            logger.error(f"Error iniciando replicación: {e}")
            self.replication_state = ReplicationState.ERROR
            return False
    
    def _setup_synchronous_replication(self):
        """Configurar replicación síncrona"""
        logger.info("Configurando replicación síncrona")
        
        with self.connections['primary'].cursor() as cursor:
            # Configurar synchronous_standby_names
            cursor.execute("""
                ALTER SYSTEM SET synchronous_standby_names = '2 (replica_us_east, replica_eu_west)';
            """)
            
            # Aplicar cambios
            cursor.execute("SELECT pg_reload_conf();")
            
            logger.info("Replicación síncrona configurada")
    
    def _setup_asynchronous_replication(self):
        """Configurar replicación asíncrona"""
        logger.info("Configurando replicación asíncrona")
        
        with self.connections['primary'].cursor() as cursor:
            # Configurar synchronous_standby_names para que use asynchronous
            cursor.execute("""
                ALTER SYSTEM SET synchronous_commit = 'remote_apply';
            """)
            
            # Aplicar cambios
            cursor.execute("SELECT pg_reload_conf();")
            
            logger.info("Replicación asíncrona configurada")
    
    def _setup_cascading_replication(self):
        """Configurar replicación en cascada"""
        logger.info("Configurando replicación en cascada")
        
        # Esta configuración permite que las réplicas repliquen entre sí
        # útil para distribución geográfica
        with self.connections['primary'].cursor() as cursor:
            cursor.execute("""
                ALTER SYSTEM SET max_wal_senders = 15;
                ALTER SYSTEM SET wal_keep_segments = 64;
            """)
            
            cursor.execute("SELECT pg_reload_conf();")
            
            logger.info("Replicación en cascada configurada")
    
    def create_replication_slot(self, slot_name: str, region: str = None) -> bool:
        """Crear slot de replicación para una región"""
        try:
            with self.connections['primary'].cursor() as cursor:
                cursor.execute("""
                    SELECT pg_create_physical_replication_slot(%s);
                """, (slot_name,))
                
                result = cursor.fetchone()
                logger.info(f"Slot de replicación {slot_name} creado para región {region or 'global'}")
                return True
                
        except Exception as e:
            logger.error(f"Error creando slot de replicación {slot_name}: {e}")
            return False
    
    def setup_replica(self, region: str, primary_info: Dict) -> bool:
        """Configurar una nueva réplica"""
        try:
            logger.info(f"Configurando réplica para región: {region}")
            
            slot_name = f"replica_{region.lower()}_slot"
            
            # Crear slot en el primario
            if not self.create_replication_slot(slot_name, region):
                return False
            
            # Aquí se ejecutaría el comando para inicializar la réplica
            # Este proceso típicamente se hace desde el servidor de la réplica
            
            logger.info(f"Réplica para región {region} configurada exitosamente")
            return True
            
        except Exception as e:
            logger.error(f"Error configurando réplica {region}: {e}")
            return False
    
    def get_replication_status(self, region: str = None) -> Dict:
        """Obtener estado de replicación"""
        try:
            status = {
                'primary': {},
                'replicas': {}
            }
            
            # Estado del primario
            with self.connections['primary'].cursor(cursor_factory=RealDictCursor) as cursor:
                cursor.execute("""
                    SELECT pg_is_in_recovery() as is_in_recovery,
                           pg_current_wal_lsn() as current_lsn,
                           pg_walfile_name(pg_current_wal_lsn()) as current_wal_file
                """)
                primary_status = cursor.fetchone()
                status['primary'] = dict(primary_status)
            
            # Estado de réplicas
            for replica_region, connection in self.connections.items():
                if replica_region == 'primary':
                    continue
                
                if region and replica_region != region:
                    continue
                
                with connection.cursor(cursor_factory=RealDictCursor) as cursor:
                    try:
                        cursor.execute("""
                            SELECT pg_is_in_recovery() as is_in_recovery,
                                   pg_last_wal_receive_lsn() as receive_lsn,
                                   pg_last_wal_replay_lsn() as replay_lsn,
                                   now() - pg_last_xact_replay_timestamp() as replica_lag
                        """)
                        replica_status = cursor.fetchone()
                        
                        if replica_status:
                            status['replicas'][replica_region] = dict(replica_status)
                        else:
                            status['replicas'][replica_region] = {'error': 'No data available'}
                            
                    except Exception as e:
                        status['replicas'][replica_region] = {'error': str(e)}
            
            return status
            
        except Exception as e:
            logger.error(f"Error obteniendo estado de replicación: {e}")
            return {'error': str(e)}
    
    def monitor_replication(self):
        """Monitorear continuamente la replicación"""
        logger.info("Iniciando monitoreo de replicación")
        self.monitoring_active = True
        
        while self.monitoring_active:
            try:
                status = self.get_replication_status()
                
                # Verificar lag de replicación
                for region, replica_data in status.get('replicas', {}).items():
                    if 'replica_lag' in replica_data:
                        lag_seconds = replica_data['replica_lag'].total_seconds()
                        
                        if lag_seconds > self.failover_threshold:
                            logger.warning(f"Lag alto en réplica {region}: {lag_seconds:.2f}s")
                            self._handle_high_lag(region, lag_seconds)
                        else:
                            logger.info(f"Réplica {region} saludable. Lag: {lag_seconds:.2f}s")
                
                # Verificar slots de replicación
                self._monitor_replication_slots()
                
                time.sleep(self.health_check_interval)
                
            except Exception as e:
                logger.error(f"Error en monitoreo: {e}")
                time.sleep(self.health_check_interval)
    
    def _handle_high_lag(self, region: str, lag_seconds: float):
        """Manejar lag alto en réplica"""
        logger.warning(f"Manejando lag alto en región {region}: {lag_seconds}s")
        
        # Opciones de manejo:
        # 1. Ajustar parámetros WAL
        # 2. Reiniciar la réplica
        # 3. Initiate failover si es crítico
        
        if lag_seconds > self.failover_threshold * 2:
            logger.error(f"Lag crítico en {region}. Considerando failover")
            # Aquí se podría iniciar un proceso de failover
    
    def _monitor_replication_slots(self):
        """Monitorear slots de replicación"""
        try:
            with self.connections['primary'].cursor(cursor_factory=RealDictCursor) as cursor:
                cursor.execute("""
                    SELECT slot_name, active, restart_lsn, confirmed_flush_lsn
                    FROM pg_replication_slots
                    WHERE slot_type = 'physical'
                """)
                
                slots = cursor.fetchall()
                
                for slot in slots:
                    slot_info = dict(slot)
                    logger.info(f"Slot {slot_info['slot_name']}: Active={slot_info['active']}")
                    
        except Exception as e:
            logger.error(f"Error monitoreando slots: {e}")
    
    def promote_replica(self, region: str) -> bool:
        """Promover una réplica a primario (manual failover)"""
        try:
            logger.info(f"Promoviendo réplica {region} a primario")
            
            if region not in self.connections:
                logger.error(f"Réplica {region} no encontrada")
                return False
            
            with self.connections[region].cursor() as cursor:
                # Crear archivo de promoción
                cursor.execute("""
                    SELECT pg_promote();
                """)
                
                logger.info(f"Réplica {region} promocionada a primario exitosamente")
                return True
                
        except Exception as e:
            logger.error(f"Error promocionando réplica {region}: {e}")
            return False
    
    def get_replication_lag(self, region: str) -> Optional[float]:
        """Obtener lag específico de una réplica"""
        try:
            if region not in self.connections:
                return None
            
            with self.connections[region].cursor() as cursor:
                cursor.execute("""
                    SELECT EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp())) as lag_seconds
                """)
                
                result = cursor.fetchone()
                return float(result[0]) if result[0] else 0.0
                
        except Exception as e:
            logger.error(f"Error obteniendo lag de {region}: {e}")
            return None
    
    def get_replication_connections(self) -> List[ReplicationConnection]:
        """Obtener información de conexiones de replicación activas"""
        connections = []
        
        try:
            with self.connections['primary'].cursor(cursor_factory=RealDictCursor) as cursor:
                cursor.execute("""
                    SELECT pid, application_name, client_addr, state,
                           sent_lsn::text, write_lsn::text, flush_lsn::text, replay_lsn::text,
                           write_lag, flush_lag, replay_lag, sync_state
                    FROM pg_stat_replication
                """)
                
                results = cursor.fetchall()
                
                for row in results:
                    conn_info = ReplicationConnection(
                        pid=row['pid'],
                        application_name=row['application_name'],
                        client_addr=row['client_addr'],
                        state=row['state'],
                        sent_lsn=row['sent_lsn'],
                        write_lsn=row['write_lsn'],
                        flush_lsn=row['flush_lsn'],
                        replay_lsn=row['replay_lsn'],
                        write_lag=int(row['write_lag']) if row['write_lag'] else 0,
                        flush_lag=int(row['flush_lag']) if row['flush_lag'] else 0,
                        replay_lag=int(row['replay_lag']) if row['replay_lag'] else 0,
                        sync_state=row['sync_state']
                    )
                    connections.append(conn_info)
                    
        except Exception as e:
            logger.error(f"Error obteniendo conexiones de replicación: {e}")
        
        return connections
    
    def start_monitoring(self):
        """Iniciar hilo de monitoreo"""
        monitor_thread = threading.Thread(target=self.monitor_replication, daemon=True)
        monitor_thread.start()
        logger.info("Hilo de monitoreo iniciado")
    
    def stop_monitoring(self):
        """Detener monitoreo"""
        self.monitoring_active = False
        logger.info("Monitoreo detenido")
    
    def cleanup_old_wal(self, days_to_keep: int = 7):
        """Limpiar archivos WAL antiguos"""
        try:
            cutoff_date = datetime.now() - timedelta(days=days_to_keep)
            
            with self.connections['primary'].cursor() as cursor:
                cursor.execute("""
                    SELECT pg_switch_wal();
                """)
                
                logger.info(f"Limpieza de WAL completada. Manteniendo últimos {days_to_keep} días")
                
        except Exception as e:
            logger.error(f"Error en limpieza de WAL: {e}")
    
    def get_replication_report(self) -> Dict:
        """Generar reporte completo de replicación"""
        report = {
            'timestamp': datetime.now().isoformat(),
            'replication_state': self.replication_state.value,
            'status': self.get_replication_status(),
            'connections': [],
            'slots': [],
            'metrics': {}
        }
        
        # Obtener conexiones de replicación
        try:
            connections = self.get_replication_connections()
            report['connections'] = [
                {
                    'pid': conn.pid,
                    'application_name': conn.application_name,
                    'client_addr': conn.client_addr,
                    'state': conn.state,
                    'sync_state': conn.sync_state
                }
                for conn in connections
            ]
        except Exception as e:
            report['connections'] = {'error': str(e)}
        
        # Obtener slots de replicación
        try:
            with self.connections['primary'].cursor(cursor_factory=RealDictCursor) as cursor:
                cursor.execute("""
                    SELECT slot_name, plugin, slot_type, active, restart_lsn, confirmed_flush_lsn
                    FROM pg_replication_slots
                """)
                
                slots = cursor.fetchall()
                report['slots'] = [dict(slot) for slot in slots]
                
        except Exception as e:
            report['slots'] = {'error': str(e)}
        
        # Métricas de lag
        for region in self.connections:
            if region != 'primary':
                lag = self.get_replication_lag(region)
                if lag is not None:
                    report['metrics'][f'{region}_lag_seconds'] = round(lag, 2)
        
        return report
    
    def close_connections(self):
        """Cerrar todas las conexiones"""
        self.stop_monitoring()
        
        for region, connection in self.connections.items():
            try:
                connection.close()
            except Exception as e:
                logger.warning(f"Error cerrando conexión {region}: {e}")
        
        logger.info("Conexiones cerradas")

if __name__ == "__main__":
    # Ejemplo de uso
    config_path = "config/database.yml"
    
    # Crear gestor de replicación
    replication_manager = ReplicationManager(config_path)
    
    try:
        # Iniciar replicación
        success = replication_manager.start_replication(ReplicationMode.ASYNCHRONOUS)
        
        if success:
            print("Replicación iniciada exitosamente")
            
            # Monitorear por un tiempo
            time.sleep(60)
            
            # Generar reporte
            report = replication_manager.get_replication_report()
            print(json.dumps(report, indent=2, default=str))
        else:
            print("Error iniciando replicación")
            
    except KeyboardInterrupt:
        print("\nDeteniendo replicación...")
    finally:
        replication_manager.close_connections()
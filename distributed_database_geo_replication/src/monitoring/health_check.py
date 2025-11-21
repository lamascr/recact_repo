#!/usr/bin/env python3
"""
Sistema de Monitoreo y Health Checks
Base de Datos Distribuida con Geo-Replication PostgreSQL

Este módulo proporciona monitoreo completo del sistema incluyendo:
- Health checks de bases de datos y réplicas
- Métricas de performance y recursos
- Alertas automáticas
- Dashboard de monitoreo en tiempo real
- Configuración de thresholds personalizables
"""

import asyncio
import logging
import os
import sys
import time
import json
import yaml
import argparse
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Tuple, Any
from dataclasses import dataclass, asdict
from pathlib import Path
import psycopg2
import redis
import psutil
import requests
from prometheus_client import Counter, Histogram, Gauge, generate_latest
import smtplib
from email.mime.text import MimeText
from email.mime.multipart import MimeMultipart
import sqlite3
import threading
from functools import wraps

# ==============================================================================
# CONFIGURACIÓN DE LOGGING
# ==============================================================================

logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.FileHandler('/var/log/monitoring/system.log'),
        logging.StreamHandler()
    ]
)
logger = logging.getLogger(__name__)

# ==============================================================================
# CLASES DE DATOS Y MODELOS
# ==============================================================================

@dataclass
class DatabaseConfig:
    """Configuración de conexión a base de datos"""
    host: str
    port: int
    database: str
    user: str
    password: str
    sslmode: str = 'require'

@dataclass
class RegionInfo:
    """Información de región geográfica"""
    name: str
    code: str
    role: str  # primary, replica
    priority: int
    is_active: bool
    connection_string: str

@dataclass
class HealthCheckResult:
    """Resultado de health check"""
    component: str
    region: str
    status: str  # healthy, warning, critical, unknown
    message: str
    timestamp: datetime
    response_time: float
    details: Dict[str, Any]

@dataclass
class MetricData:
    """Datos de métrica"""
    name: str
    value: float
    unit: str
    region: str
    timestamp: datetime
    tags: Dict[str, str] = None

@dataclass
class AlertRule:
    """Regla de alerta"""
    name: str
    metric: str
    condition: str  # >, <, >=, <=, ==
    threshold: float
    duration: int  # seconds
    severity: str  # info, warning, critical
    enabled: bool
    notification_channels: List[str]

@dataclass
class Alert:
    """Alerta generada"""
    rule_name: str
    metric_name: str
    current_value: float
    threshold: float
    severity: str
    region: str
    timestamp: datetime
    message: str
    resolved: bool = False

# ==============================================================================
# CONFIGURACIÓN Y CONFIGURADOR
# ==============================================================================

class ConfigManager:
    """Gestor de configuración del sistema"""
    
    def __init__(self, config_path: str = None):
        self.config_path = config_path or os.path.join(
            os.path.dirname(__file__), '..', '..', 'config', 'database.yml'
        )
        self.config = self._load_config()
        
    def _load_config(self) -> Dict:
        """Cargar configuración desde archivo YAML"""
        try:
            with open(self.config_path, 'r') as f:
                return yaml.safe_load(f)
        except FileNotFoundError:
            logger.error(f"Archivo de configuración no encontrado: {self.config_path}")
            return self._get_default_config()
        except yaml.YAMLError as e:
            logger.error(f"Error al cargar configuración: {e}")
            return self._get_default_config()
    
    def _get_default_config(self) -> Dict:
        """Configuración por defecto"""
        return {
            'monitoring': {
                'health_checks': {
                    'interval_seconds': 30,
                    'timeout_seconds': 10,
                    'failure_threshold': 3
                },
                'alerts': {
                    'enabled': True,
                    'email_notifications': {
                        'smtp_server': 'localhost',
                        'smtp_port': 587,
                        'recipients': ['admin@example.com']
                    }
                }
            }
        }
    
    def get_database_config(self, region: str) -> DatabaseConfig:
        """Obtener configuración de base de datos por región"""
        db_config = self.config.get('global', {})
        replication_config = self.config.get('replication', {})
        
        if region == 'primary':
            primary_config = replication_config.get('primary', {})
            host = os.getenv('DB_HOST', 'localhost')
        else:
            # Buscar configuración de réplica
            replicas = replication_config.get('replicas', [])
            replica_config = next(
                (r for r in replicas if region in r.get('region', '')), 
                replicas[0] if replicas else {}
            )
            host = os.getenv(f'DB_HOST_{region.upper()}', 'localhost')
        
        return DatabaseConfig(
            host=host,
            port=int(os.getenv('DB_PORT', '5432')),
            database=os.getenv('DB_NAME', 'distributed_db'),
            user=os.getenv('DB_USER', 'postgres'),
            password=os.getenv('DB_PASSWORD', '')
        )
    
    def get_redis_config(self) -> Dict:
        """Obtener configuración de Redis"""
        return {
            'host': os.getenv('REDIS_HOST', 'localhost'),
            'port': int(os.getenv('REDIS_PORT', '6379')),
            'password': os.getenv('REDIS_PASSWORD', ''),
            'decode_responses': True
        }
    
    def get_regions(self) -> List[RegionInfo]:
        """Obtener lista de regiones configuradas"""
        regions = []
        config = self.config.get('regions', {})
        
        # Agregar región primaria
        primary_region = config.get('us-east-1', {})
        if primary_region:
            regions.append(RegionInfo(
                name=primary_region.get('display_name', 'US East 1'),
                code='us-east-1',
                role='primary',
                priority=1,
                is_active=True,
                connection_string=os.getenv('DB_PRIMARY_URL', '')
            ))
        
        # Agregar réplicas
        for region_key, region_config in config.items():
            if region_key != 'us-east-1':
                regions.append(RegionInfo(
                    name=region_config.get('display_name', region_key),
                    code=region_key,
                    role='replica',
                    priority=region_config.get('priority', 99),
                    is_active=region_config.get('primary', False) == False,
                    connection_string=os.getenv(f'DB_REPLICA_URL_{region_key.upper()}', '')
                ))
        
        return regions
    
    def get_alert_rules(self) -> List[AlertRule]:
        """Obtener reglas de alerta configuradas"""
        monitoring_config = self.config.get('monitoring', {})
        alert_config = monitoring_config.get('alert_thresholds', {})
        
        rules = []
        
        # Reglas por defecto para CPU
        for region in ['us-east-1', 'us-west-2', 'eu-west-1', 'ap-southeast-1', 'sa-east-1']:
            rules.append(AlertRule(
                name=f'cpu_high_{region}',
                metric=f'cpu_utilization_{region}',
                condition='>',
                threshold=alert_config.get(region, {}).get('cpu_threshold', 80),
                duration=300,  # 5 minutes
                severity='warning',
                enabled=True,
                notification_channels=['email', 'slack']
            ))
        
        # Reglas para memoria
        for region in alert_config.keys():
            rules.append(AlertRule(
                name=f'memory_high_{region}',
                metric=f'memory_utilization_{region}',
                condition='>',
                threshold=alert_config.get(region, {}).get('memory_threshold', 85),
                duration=300,
                severity='warning',
                enabled=True,
                notification_channels=['email', 'slack']
            ))
        
        # Regla para lag de replicación
        rules.append(AlertRule(
            name='replication_lag_high',
            metric='replication_lag_seconds',
            condition='>',
            threshold=30,
            duration=120,  # 2 minutes
            severity='critical',
            enabled=True,
            notification_channels=['email', 'slack']
        ))
        
        return rules

# ==============================================================================
# MONITOR DE BASE DE DATOS
# ==============================================================================

class DatabaseMonitor:
    """Monitor de bases de datos PostgreSQL"""
    
    def __init__(self, config_manager: ConfigManager):
        self.config_manager = config_manager
        self.metrics = {}
        self.alert_states = {}
        
        # Métricas Prometheus
        self.db_connections = Gauge('db_connections_total', 'Total connections', ['region'])
        self.db_queries_per_second = Gauge('db_queries_per_second', 'Queries per second', ['region'])
        self.db_replication_lag = Gauge('db_replication_lag_seconds', 'Replication lag in seconds', ['region'])
        self.db_cache_hit_ratio = Gauge('db_cache_hit_ratio', 'Cache hit ratio', ['region'])
        self.db_transaction_rate = Gauge('db_transaction_rate', 'Transactions per second', ['region'])
        
        self.query_counter = Counter('db_queries_total', 'Total queries', ['region'])
        self.query_duration = Histogram('db_query_duration_seconds', 'Query duration', ['region'])
    
    async def check_connection(self, region: str) -> HealthCheckResult:
        """Verificar conexión a base de datos"""
        start_time = time.time()
        
        try:
            db_config = self.config_manager.get_database_config(region)
            conn = psycopg2.connect(
                host=db_config.host,
                port=db_config.port,
                database=db_config.database,
                user=db_config.user,
                password=db_config.password,
                sslmode=db_config.sslmode,
                connect_timeout=10
            )
            
            # Ejecutar query de verificación
            cursor = conn.cursor()
            cursor.execute("SELECT 1")
            result = cursor.fetchone()
            cursor.close()
            conn.close()
            
            response_time = time.time() - start_time
            
            if result[0] == 1:
                return HealthCheckResult(
                    component='database',
                    region=region,
                    status='healthy',
                    message='Connection successful',
                    timestamp=datetime.utcnow(),
                    response_time=response_time,
                    details={'database': db_config.database}
                )
            else:
                return HealthCheckResult(
                    component='database',
                    region=region,
                    status='critical',
                    message='Connection failed',
                    timestamp=datetime.utcnow(),
                    response_time=response_time,
                    details={}
                )
                
        except Exception as e:
            response_time = time.time() - start_time
            return HealthCheckResult(
                component='database',
                region=region,
                status='critical',
                message=f'Connection failed: {str(e)}',
                timestamp=datetime.utcnow(),
                response_time=response_time,
                details={'error': str(e)}
            )
    
    async def get_replication_lag(self, region: str) -> Optional[float]:
        """Obtener lag de replicación en segundos"""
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
            
            cursor = conn.cursor()
            cursor.execute("""
                SELECT EXTRACT(EPOCH FROM (now() - pg_last_xact_replay_timestamp()))
            """)
            result = cursor.fetchone()
            cursor.close()
            conn.close()
            
            lag = result[0] if result and result[0] is not None else 0.0
            return float(lag)
            
        except Exception as e:
            logger.error(f"Error obteniendo lag de replicación para {region}: {e}")
            return None
    
    async def get_connection_stats(self, region: str) -> Dict[str, int]:
        """Obtener estadísticas de conexiones"""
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
            
            cursor = conn.cursor()
            cursor.execute("""
                SELECT state, COUNT(*) 
                FROM pg_stat_activity 
                WHERE datname = %s
                GROUP BY state
            """, (db_config.database,))
            
            results = cursor.fetchall()
            cursor.close()
            conn.close()
            
            stats = {'total': 0, 'active': 0, 'idle': 0, 'idle_in_transaction': 0}
            
            for state, count in results:
                stats['total'] += count
                if state in stats:
                    stats[state] += count
            
            return stats
            
        except Exception as e:
            logger.error(f"Error obteniendo estadísticas de conexión para {region}: {e}")
            return {'total': 0, 'active': 0, 'idle': 0, 'idle_in_transaction': 0}
    
    async def get_performance_metrics(self, region: str) -> Dict[str, float]:
        """Obtener métricas de performance"""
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
            
            cursor = conn.cursor()
            
            # Cache hit ratio
            cursor.execute("""
                SELECT 
                    (sum(blks_hit) * 100.0) / (sum(blks_hit) + sum(blks_read)) as cache_hit_ratio
                FROM pg_stat_database
            """)
            cache_result = cursor.fetchone()
            cache_hit_ratio = cache_result[0] if cache_result and cache_result[0] is not None else 0.0
            
            # Transaction rate
            cursor.execute("""
                SELECT xact_commit + xact_rollback
                FROM pg_stat_database
            """)
            transaction_result = cursor.fetchone()
            transaction_rate = transaction_result[0] if transaction_result else 0
            
            cursor.close()
            conn.close()
            
            return {
                'cache_hit_ratio': float(cache_hit_ratio),
                'transaction_rate': float(transaction_rate)
            }
            
        except Exception as e:
            logger.error(f"Error obteniendo métricas de performance para {region}: {e}")
            return {'cache_hit_ratio': 0.0, 'transaction_rate': 0.0}
    
    async def collect_metrics(self) -> List[MetricData]:
        """Recolectar métricas de todas las regiones"""
        metrics = []
        regions = self.config_manager.get_regions()
        
        for region in regions:
            if not region.is_active:
                continue
            
            # Lag de replicación
            lag = await self.get_replication_lag(region.code)
            if lag is not None:
                metrics.append(MetricData(
                    name='replication_lag_seconds',
                    value=lag,
                    unit='seconds',
                    region=region.code,
                    timestamp=datetime.utcnow()
                ))
                self.db_replication_lag.labels(region=region.code).set(lag)
            
            # Estadísticas de conexión
            conn_stats = await self.get_connection_stats(region.code)
            metrics.append(MetricData(
                name='db_connections_total',
                value=conn_stats['total'],
                unit='connections',
                region=region.code,
                timestamp=datetime.utcnow()
            ))
            self.db_connections.labels(region=region.code).set(conn_stats['total'])
            
            # Métricas de performance
            perf_metrics = await self.get_performance_metrics(region.code)
            for metric_name, value in perf_metrics.items():
                metrics.append(MetricData(
                    name=f'db_{metric_name}',
                    value=value,
                    unit='ratio',
                    region=region.code,
                    timestamp=datetime.utcnow()
                ))
                
                if metric_name == 'cache_hit_ratio':
                    self.db_cache_hit_ratio.labels(region=region.code).set(value)
                elif metric_name == 'transaction_rate':
                    self.db_transaction_rate.labels(region=region.code).set(value)
        
        return metrics

# ==============================================================================
# MONITOR DE SISTEMA
# ==============================================================================

class SystemMonitor:
    """Monitor de recursos del sistema"""
    
    def __init__(self):
        # Métricas Prometheus
        self.cpu_usage = Gauge('system_cpu_usage_percent', 'CPU usage percentage', ['region'])
        self.memory_usage = Gauge('system_memory_usage_percent', 'Memory usage percentage', ['region'])
        self.disk_usage = Gauge('system_disk_usage_percent', 'Disk usage percentage', ['region'])
        self.network_io = Gauge('system_network_io_bytes', 'Network IO bytes', ['region', 'direction'])
        self.disk_io = Gauge('system_disk_io_bytes', 'Disk IO bytes', ['region', 'operation'])
    
    async def get_system_metrics(self, region: str = 'local') -> Dict[str, float]:
        """Obtener métricas del sistema"""
        try:
            # CPU
            cpu_percent = psutil.cpu_percent(interval=1)
            
            # Memoria
            memory = psutil.virtual_memory()
            memory_percent = memory.percent
            
            # Disco
            disk = psutil.disk_usage('/')
            disk_percent = (disk.used / disk.total) * 100
            
            # Red
            network = psutil.net_io_counters()
            
            # Actualizar métricas Prometheus
            self.cpu_usage.labels(region=region).set(cpu_percent)
            self.memory_usage.labels(region=region).set(memory_percent)
            self.disk_usage.labels(region=region).set(disk_percent)
            self.network_io.labels(region=region, direction='bytes_sent').set(network.bytes_sent)
            self.network_io.labels(region=region, direction='bytes_recv').set(network.bytes_recv)
            
            # Disco IO
            disk_io = psutil.disk_io_counters()
            if disk_io:
                self.disk_io.labels(region=region, operation='read').set(disk_io.read_bytes)
                self.disk_io.labels(region=region, operation='write').set(disk_io.write_bytes)
            
            return {
                'cpu_percent': cpu_percent,
                'memory_percent': memory_percent,
                'disk_percent': disk_percent,
                'network_bytes_sent': network.bytes_sent,
                'network_bytes_recv': network.bytes_recv,
                'disk_read_bytes': disk_io.read_bytes if disk_io else 0,
                'disk_write_bytes': disk_io.write_bytes if disk_io else 0
            }
            
        except Exception as e:
            logger.error(f"Error obteniendo métricas del sistema: {e}")
            return {
                'cpu_percent': 0.0,
                'memory_percent': 0.0,
                'disk_percent': 0.0,
                'network_bytes_sent': 0,
                'network_bytes_recv': 0,
                'disk_read_bytes': 0,
                'disk_write_bytes': 0
            }

# ==============================================================================
# GESTOR DE ALERTAS
# ==============================================================================

class AlertManager:
    """Gestor de alertas del sistema"""
    
    def __init__(self, config_manager: ConfigManager):
        self.config_manager = config_manager
        self.alert_rules = config_manager.get_alert_rules()
        self.active_alerts = {}
        self.alert_history = []
        
        # Configuración de notificaciones
        self.email_config = self._get_email_config()
        self.slack_config = self._get_slack_config()
        
        # Base de datos para persistir alertas
        self.alert_db_path = '/tmp/alerts.db'
        self._init_alert_database()
    
    def _get_email_config(self) -> Dict:
        """Obtener configuración de email"""
        return {
            'smtp_server': os.getenv('SMTP_SERVER', 'localhost'),
            'smtp_port': int(os.getenv('SMTP_PORT', '587')),
            'username': os.getenv('SMTP_USERNAME', ''),
            'password': os.getenv('SMTP_PASSWORD', ''),
            'recipients': os.getenv('ALERT_RECIPIENTS', 'admin@example.com').split(',')
        }
    
    def _get_slack_config(self) -> Dict:
        """Obtener configuración de Slack"""
        return {
            'webhook_url': os.getenv('SLACK_WEBHOOK_URL', ''),
            'channel': os.getenv('SLACK_CHANNEL', '#database-alerts')
        }
    
    def _init_alert_database(self):
        """Inicializar base de datos de alertas"""
        try:
            conn = sqlite3.connect(self.alert_db_path)
            cursor = conn.cursor()
            
            cursor.execute('''
                CREATE TABLE IF NOT EXISTS alerts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    rule_name TEXT NOT NULL,
                    metric_name TEXT NOT NULL,
                    current_value REAL NOT NULL,
                    threshold REAL NOT NULL,
                    severity TEXT NOT NULL,
                    region TEXT NOT NULL,
                    timestamp DATETIME NOT NULL,
                    message TEXT NOT NULL,
                    resolved BOOLEAN DEFAULT FALSE
                )
            ''')
            
            conn.commit()
            conn.close()
            
        except Exception as e:
            logger.error(f"Error inicializando base de datos de alertas: {e}")
    
    def evaluate_alert_rules(self, metrics: List[MetricData]) -> List[Alert]:
        """Evaluar reglas de alerta contra métricas"""
        alerts = []
        
        # Agrupar métricas por nombre
        metrics_by_name = {}
        for metric in metrics:
            if metric.name not in metrics_by_name:
                metrics_by_name[metric.name] = []
            metrics_by_name[metric.name].append(metric)
        
        # Evaluar cada regla
        for rule in self.alert_rules:
            if not rule.enabled or rule.metric not in metrics_by_name:
                continue
            
            matching_metrics = metrics_by_name[rule.metric]
            
            for metric in matching_metrics:
                # Verificar condición
                if self._check_condition(metric.value, rule.condition, rule.threshold):
                    # Crear alerta
                    alert = Alert(
                        rule_name=rule.name,
                        metric_name=metric.name,
                        current_value=metric.value,
                        threshold=rule.threshold,
                        severity=rule.severity,
                        region=metric.region,
                        timestamp=metric.timestamp,
                        message=f"Metric {metric.name} in {metric.region} is {metric.value} (threshold: {rule.threshold})"
                    )
                    alerts.append(alert)
        
        return alerts
    
    def _check_condition(self, value: float, condition: str, threshold: float) -> bool:
        """Verificar condición de alerta"""
        if condition == '>':
            return value > threshold
        elif condition == '>=':
            return value >= threshold
        elif condition == '<':
            return value < threshold
        elif condition == '<=':
            return value <= threshold
        elif condition == '==':
            return value == threshold
        else:
            logger.warning(f"Condición desconocida: {condition}")
            return False
    
    def send_email_alert(self, alert: Alert):
        """Enviar alerta por email"""
        try:
            msg = MimeMultipart()
            msg['From'] = self.email_config['username']
            msg['To'] = ', '.join(self.email_config['recipients'])
            msg['Subject'] = f"[{alert.severity.upper()}] Alert: {alert.rule_name}"
            
            body = f"""
            Alert Details:
            
            Rule: {alert.rule_name}
            Metric: {alert.metric_name}
            Current Value: {alert.current_value}
            Threshold: {alert.threshold}
            Region: {alert.region}
            Severity: {alert.severity}
            Timestamp: {alert.timestamp}
            
            Message: {alert.message}
            
            This is an automated alert from the Distributed Database Monitoring System.
            """
            
            msg.attach(MimeText(body, 'plain'))
            
            server = smtplib.SMTP(self.email_config['smtp_server'], self.email_config['smtp_port'])
            server.starttls()
            
            if self.email_config['username'] and self.email_config['password']:
                server.login(self.email_config['username'], self.email_config['password'])
            
            server.send_message(msg)
            server.quit()
            
            logger.info(f"Alerta enviada por email: {alert.rule_name}")
            
        except Exception as e:
            logger.error(f"Error enviando alerta por email: {e}")
    
    def send_slack_alert(self, alert: Alert):
        """Enviar alerta por Slack"""
        try:
            if not self.slack_config['webhook_url']:
                logger.warning("URL de webhook de Slack no configurada")
                return
            
            payload = {
                "channel": self.slack_config['channel'],
                "username": "DB Monitoring",
                "text": f"🚨 {alert.severity.upper()} Alert: {alert.rule_name}",
                "attachments": [
                    {
                        "color": "danger" if alert.severity == "critical" else "warning",
                        "fields": [
                            {"title": "Metric", "value": alert.metric_name, "short": True},
                            {"title": "Region", "value": alert.region, "short": True},
                            {"title": "Current Value", "value": f"{alert.current_value}", "short": True},
                            {"title": "Threshold", "value": f"{alert.threshold}", "short": True},
                            {"title": "Timestamp", "value": alert.timestamp.strftime("%Y-%m-%d %H:%M:%S UTC"), "short": False}
                        ],
                        "text": alert.message
                    }
                ]
            }
            
            response = requests.post(
                self.slack_config['webhook_url'],
                json=payload,
                timeout=10
            )
            
            response.raise_for_status()
            logger.info(f"Alerta enviada por Slack: {alert.rule_name}")
            
        except Exception as e:
            logger.error(f"Error enviando alerta por Slack: {e}")
    
    def process_alerts(self, alerts: List[Alert]):
        """Procesar alertas (enviar notificaciones, persistir, etc.)"""
        for alert in alerts:
            # Crear clave única para la alerta
            alert_key = f"{alert.rule_name}_{alert.region}"
            
            # Verificar si ya existe una alerta activa
            if alert_key in self.active_alerts:
                # Actualizar alerta existente
                self.active_alerts[alert_key] = alert
            else:
                # Nueva alerta
                self.active_alerts[alert_key] = alert
                
                # Enviar notificaciones
                rule = next((r for r in self.alert_rules if r.name == alert.rule_name), None)
                if rule:
                    for channel in rule.notification_channels:
                        if channel == 'email':
                            self.send_email_alert(alert)
                        elif channel == 'slack':
                            self.send_slack_alert(alert)
            
            # Persistir en base de datos
            self._persist_alert(alert)
    
    def _persist_alert(self, alert: Alert):
        """Persistir alerta en base de datos"""
        try:
            conn = sqlite3.connect(self.alert_db_path)
            cursor = conn.cursor()
            
            cursor.execute('''
                INSERT INTO alerts (rule_name, metric_name, current_value, threshold, 
                                  severity, region, timestamp, message)
                VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ''', (
                alert.rule_name, alert.metric_name, alert.current_value, alert.threshold,
                alert.severity, alert.region, alert.timestamp, alert.message
            ))
            
            conn.commit()
            conn.close()
            
        except Exception as e:
            logger.error(f"Error persistiendo alerta: {e}")

# ==============================================================================
# HEALTH CHECK COORDINADOR
# ==============================================================================

class HealthCheckCoordinator:
    """Coordinador de health checks del sistema"""
    
    def __init__(self):
        self.config_manager = ConfigManager()
        self.db_monitor = DatabaseMonitor(self.config_manager)
        self.system_monitor = SystemMonitor()
        self.alert_manager = AlertManager(self.config_manager)
        
        self.is_running = False
        self.check_interval = 30  # seconds
        
    async def run_health_checks(self) -> Dict[str, List[HealthCheckResult]]:
        """Ejecutar health checks completos"""
        results = {}
        regions = self.config_manager.get_regions()
        
        # Health checks de bases de datos
        db_results = await self._check_databases(regions)
        results.update(db_results)
        
        # Health checks de sistema
        system_result = await self._check_system()
        results['system'] = [system_result]
        
        # Health checks de Redis
        redis_result = await self._check_redis()
        results['redis'] = [redis_result]
        
        return results
    
    async def _check_databases(self, regions: List[RegionInfo]) -> Dict[str, List[HealthCheckResult]]:
        """Verificar bases de datos"""
        results = {}
        
        # Crear tareas concurrentes para todas las regiones
        tasks = []
        for region in regions:
            if region.is_active:
                task = asyncio.create_task(
                    self.db_monitor.check_connection(region.code)
                )
                tasks.append((region.code, task))
        
        # Ejecutar todas las verificaciones concurrentemente
        if tasks:
            task_results = await asyncio.gather(*[task[1] for task in tasks], return_exceptions=True)
            
            for (region_code, task_result) in zip([task[0] for task in tasks], task_results):
                if isinstance(task_result, Exception):
                    results[region_code] = [HealthCheckResult(
                        component='database',
                        region=region_code,
                        status='critical',
                        message=f'Health check failed: {str(task_result)}',
                        timestamp=datetime.utcnow(),
                        response_time=0.0,
                        details={'error': str(task_result)}
                    )]
                else:
                    if region_code not in results:
                        results[region_code] = []
                    results[region_code].append(task_result)
        
        return results
    
    async def _check_system(self) -> HealthCheckResult:
        """Verificar estado del sistema"""
        start_time = time.time()
        
        try:
            metrics = await self.system_monitor.get_system_metrics()
            
            # Verificar umbrales críticos
            issues = []
            if metrics['cpu_percent'] > 95:
                issues.append(f"CPU usage critical: {metrics['cpu_percent']}%")
            if metrics['memory_percent'] > 95:
                issues.append(f"Memory usage critical: {metrics['memory_percent']}%")
            if metrics['disk_percent'] > 95:
                issues.append(f"Disk usage critical: {metrics['disk_percent']}%")
            
            if issues:
                status = 'critical'
                message = '; '.join(issues)
            else:
                status = 'healthy'
                message = 'System resources within normal limits'
            
            return HealthCheckResult(
                component='system',
                region='local',
                status=status,
                message=message,
                timestamp=datetime.utcnow(),
                response_time=time.time() - start_time,
                details=metrics
            )
            
        except Exception as e:
            return HealthCheckResult(
                component='system',
                region='local',
                status='critical',
                message=f'System check failed: {str(e)}',
                timestamp=datetime.utcnow(),
                response_time=time.time() - start_time,
                details={'error': str(e)}
            )
    
    async def _check_redis(self) -> HealthCheckResult:
        """Verificar estado de Redis"""
        start_time = time.time()
        
        try:
            redis_config = self.config_manager.get_redis_config()
            
            r = redis.Redis(**redis_config)
            response = r.ping()
            
            if response:
                # Obtener estadísticas adicionales
                info = r.info()
                
                return HealthCheckResult(
                    component='redis',
                    region='local',
                    status='healthy',
                    message='Redis connection successful',
                    timestamp=datetime.utcnow(),
                    response_time=time.time() - start_time,
                    details={
                        'version': info.get('redis_version'),
                        'used_memory': info.get('used_memory_human'),
                        'connected_clients': info.get('connected_clients')
                    }
                )
            else:
                return HealthCheckResult(
                    component='redis',
                    region='local',
                    status='critical',
                    message='Redis ping failed',
                    timestamp=datetime.utcnow(),
                    response_time=time.time() - start_time,
                    details={}
                )
                
        except Exception as e:
            return HealthCheckResult(
                component='redis',
                region='local',
                status='critical',
                message=f'Redis check failed: {str(e)}',
                timestamp=datetime.utcnow(),
                response_time=time.time() - start_time,
                details={'error': str(e)}
            )
    
    async def start_monitoring_loop(self):
        """Iniciar loop de monitoreo continuo"""
        self.is_running = True
        logger.info("Iniciando loop de monitoreo continuo...")
        
        while self.is_running:
            try:
                # Ejecutar health checks
                health_results = await self.run_health_checks()
                
                # Recolectar métricas
                metrics = await self.db_monitor.collect_metrics()
                
                # Evaluar alertas
                alerts = self.alert_manager.evaluate_alert_rules(metrics)
                
                # Procesar alertas
                if alerts:
                    self.alert_manager.process_alerts(alerts)
                
                # Log de estado
                self._log_health_status(health_results)
                
                # Esperar intervalo
                await asyncio.sleep(self.check_interval)
                
            except Exception as e:
                logger.error(f"Error en loop de monitoreo: {e}")
                await asyncio.sleep(5)  # Pausa corta antes de reintentar
    
    def _log_health_status(self, health_results: Dict[str, List[HealthCheckResult]]):
        """Log del estado de salud"""
        total_checks = sum(len(results) for results in health_results.values())
        healthy_checks = sum(
            len([r for r in results if r.status == 'healthy']) 
            for results in health_results.values()
        )
        
        status_msg = f"Health checks completed: {healthy_checks}/{total_checks} healthy"
        
        # Log de problemas críticos
        critical_issues = []
        for component, results in health_results.items():
            for result in results:
                if result.status == 'critical':
                    critical_issues.append(f"{component} ({result.region}): {result.message}")
        
        if critical_issues:
            logger.warning(f"CRITICAL ISSUES: {len(critical_issues)} problems detected")
            for issue in critical_issues:
                logger.warning(f"  - {issue}")
        else:
            logger.info(status_msg)
    
    def stop_monitoring(self):
        """Detener monitoreo"""
        self.is_running = False
        logger.info("Deteniendo monitoreo...")

# ==============================================================================
# DASHBOARD HTTP
# ==============================================================================

class MonitoringDashboard:
    """Dashboard HTTP para monitoreo en tiempo real"""
    
    def __init__(self, coordinator: HealthCheckCoordinator):
        self.coordinator = coordinator
        self.server_running = False
        
    async def start_dashboard(self, host: str = '0.0.0.0', port: int = 8080):
        """Iniciar dashboard web"""
        try:
            from aiohttp import web, aiohttp_client
            
            app = web.Application()
            
            # Rutas
            app.router.add_get('/', self.dashboard_handler)
            app.router.add_get('/health', self.health_api_handler)
            app.router.add_get('/metrics', self.metrics_handler)
            app.router.add_get('/alerts', self.alerts_handler)
            app.router.add_get('/api/status', self.status_api_handler)
            
            runner = web.AppRunner(app)
            await runner.setup()
            
            site = web.TCPSite(runner, host, port)
            await site.start()
            
            self.server_running = True
            logger.info(f"Dashboard iniciado en http://{host}:{port}")
            
            # Mantener servidor corriendo
            while self.server_running:
                await asyncio.sleep(1)
                
        except Exception as e:
            logger.error(f"Error iniciando dashboard: {e}")
    
    def stop_dashboard(self):
        """Detener dashboard"""
        self.server_running = False
    
    async def dashboard_handler(self, request):
        """Handler de la página principal del dashboard"""
        try:
            # Obtener estado actual
            health_results = await self.coordinator.run_health_checks()
            
            # Generar HTML
            html = self._generate_dashboard_html(health_results)
            return web.Response(text=html, content_type='text/html')
            
        except Exception as e:
            return web.Response(text=f"Error: {str(e)}", status=500)
    
    async def health_api_handler(self, request):
        """API endpoint para health checks"""
        try:
            health_results = await self.coordinator.run_health_checks()
            
            # Convertir a formato serializable
            results_dict = {}
            for component, results in health_results.items():
                results_dict[component] = [asdict(result) for result in results]
            
            return web.json_response(results_dict)
            
        except Exception as e:
            return web.json_response({'error': str(e)}, status=500)
    
    async def metrics_handler(self, request):
        """Endpoint para métricas Prometheus"""
        try:
            metrics_output = generate_latest().decode('utf-8')
            return web.Response(text=metrics_output, content_type='text/plain')
        except Exception as e:
            return web.Response(text=f"Error: {str(e)}", status=500)
    
    async def alerts_handler(self, request):
        """Handler para alertas"""
        try:
            # Obtener alertas activas del alert manager
            active_alerts = list(self.coordinator.alert_manager.active_alerts.values())
            
            html = self._generate_alerts_html(active_alerts)
            return web.Response(text=html, content_type='text/html')
            
        except Exception as e:
            return web.Response(text=f"Error: {str(e)}", status=500)
    
    async def status_api_handler(self, request):
        """API endpoint para estado general"""
        try:
            health_results = await self.coordinator.run_health_checks()
            
            # Calcular estado general
            total_checks = sum(len(results) for results in health_results.values())
            healthy_checks = sum(
                len([r for r in results if r.status == 'healthy']) 
                for results in health_results.values()
            )
            
            status = 'healthy' if healthy_checks == total_checks else 'degraded'
            if any(r.status == 'critical' for results in health_results.values() for r in results):
                status = 'critical'
            
            response = {
                'status': status,
                'healthy_checks': healthy_checks,
                'total_checks': total_checks,
                'timestamp': datetime.utcnow().isoformat()
            }
            
            return web.json_response(response)
            
        except Exception as e:
            return web.json_response({'error': str(e)}, status=500)
    
    def _generate_dashboard_html(self, health_results: Dict[str, List[HealthCheckResult]]) -> str:
        """Generar HTML del dashboard"""
        html = """
        <!DOCTYPE html>
        <html>
        <head>
            <title>Distributed Database Monitoring</title>
            <meta http-equiv="refresh" content="30">
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
                .container { max-width: 1200px; margin: 0 auto; }
                .header { background: #2c3e50; color: white; padding: 20px; text-align: center; border-radius: 5px; }
                .status-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 20px; margin: 20px 0; }
                .status-card { background: white; padding: 20px; border-radius: 5px; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
                .status-healthy { border-left: 5px solid #27ae60; }
                .status-warning { border-left: 5px solid #f39c12; }
                .status-critical { border-left: 5px solid #e74c3c; }
                .status-unknown { border-left: 5px solid #95a5a6; }
                .status-header { font-size: 18px; font-weight: bold; margin-bottom: 10px; }
                .status-details { margin-top: 10px; }
                .metric { display: flex; justify-content: space-between; margin: 5px 0; }
                .timestamp { font-size: 12px; color: #7f8c8d; margin-top: 10px; }
                .summary { background: white; padding: 20px; border-radius: 5px; margin-bottom: 20px; }
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>Distributed Database Monitoring Dashboard</h1>
                    <p>Real-time monitoring of geo-replication system</p>
                </div>
        """
        
        # Resumen general
        total_checks = sum(len(results) for results in health_results.values())
        healthy_checks = sum(
            len([r for r in results if r.status == 'healthy']) 
            for results in health_results.values()
        )
        
        status_color = '#27ae60' if healthy_checks == total_checks else '#f39c12'
        if any(r.status == 'critical' for results in health_results.values() for r in results):
            status_color = '#e74c3c'
        
        html += f"""
                <div class="summary">
                    <h2>System Status</h2>
                    <p><span style="color: {status_color}; font-size: 24px; font-weight: bold;">
                        {healthy_checks}/{total_checks} Services Healthy
                    </span></p>
                    <p>Last updated: {datetime.utcnow().strftime('%Y-%m-%d %H:%M:%S')} UTC</p>
                </div>
        """
        
        # Tarjetas de estado
        html += '<div class="status-grid">'
        
        for component, results in health_results.items():
            for result in results:
                status_class = f"status-{result.status}"
                
                html += f"""
                    <div class="status-card {status_class}">
                        <div class="status-header">
                            {result.component.title()} - {result.region}
                            <span style="float: right; font-size: 14px;">{result.status.upper()}</span>
                        </div>
                        <div class="status-details">
                            <p><strong>Message:</strong> {result.message}</p>
                            <p><strong>Response Time:</strong> {result.response_time:.3f}s</p>
                """
                
                if result.details:
                    html += '<div><strong>Details:</strong><ul>'
                    for key, value in result.details.items():
                        html += f'<li><strong>{key}:</strong> {value}</li>'
                    html += '</ul></div>'
                
                html += f"""
                        </div>
                        <div class="timestamp">
                            {result.timestamp.strftime('%Y-%m-%d %H:%M:%S')} UTC
                        </div>
                    </div>
                """
        
        html += """
                </div>
                
                <div class="summary">
                    <h2>Quick Links</h2>
                    <p>
                        <a href="/health">Health Check JSON API</a> | 
                        <a href="/metrics">Prometheus Metrics</a> | 
                        <a href="/alerts">Active Alerts</a>
                    </p>
                </div>
            </div>
        </body>
        </html>
        """
        
        return html
    
    def _generate_alerts_html(self, active_alerts: List[Alert]) -> str:
        """Generar HTML para alertas"""
        html = """
        <!DOCTYPE html>
        <html>
        <head>
            <title>Active Alerts</title>
            <style>
                body { font-family: Arial, sans-serif; margin: 20px; background: #f5f5f5; }
                .container { max-width: 1200px; margin: 0 auto; }
                .alert { background: white; padding: 20px; border-radius: 5px; margin: 10px 0; box-shadow: 0 2px 5px rgba(0,0,0,0.1); }
                .alert-critical { border-left: 5px solid #e74c3c; }
                .alert-warning { border-left: 5px solid #f39c12; }
                .alert-info { border-left: 5px solid #3498db; }
                .severity { font-weight: bold; float: right; }
                .severity-critical { color: #e74c3c; }
                .severity-warning { color: #f39c12; }
                .severity-info { color: #3498db; }
            </style>
        </head>
        <body>
            <div class="container">
                <h1>Active Alerts</h1>
                <p>Currently active alerts in the system</p>
        """
        
        if not active_alerts:
            html += '<p>No active alerts 🎉</p>'
        else:
            for alert in active_alerts:
                severity_class = f"alert-{alert.severity}"
                severity_text_class = f"severity-{alert.severity}"
                
                html += f"""
                    <div class="alert {severity_class}">
                        <div class="severity {severity_text_class}">{alert.severity.upper()}</div>
                        <h3>{alert.rule_name}</h3>
                        <p><strong>Metric:</strong> {alert.metric_name}</p>
                        <p><strong>Region:</strong> {alert.region}</p>
                        <p><strong>Current Value:</strong> {alert.current_value}</p>
                        <p><strong>Threshold:</strong> {alert.threshold}</p>
                        <p><strong>Message:</strong> {alert.message}</p>
                        <p><strong>Timestamp:</strong> {alert.timestamp.strftime('%Y-%m-%d %H:%M:%S')} UTC</p>
                    </div>
                """
        
        html += """
                <p><a href="/">← Back to Dashboard</a></p>
            </div>
        </body>
        </html>
        """
        
        return html

# ==============================================================================
# UTILIDADES Y COMANDOS DE LÍNEA
# ==============================================================================

def setup_logging():
    """Configurar sistema de logging"""
    log_format = '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    logging.basicConfig(
        level=logging.INFO,
        format=log_format,
        handlers=[
            logging.FileHandler('/var/log/monitoring/health_check.log'),
            logging.StreamHandler(sys.stdout)
        ]
    )

def health_check_decorator(func):
    """Decorador para medir tiempo de ejecución de health checks"""
    @wraps(func)
    async def wrapper(*args, **kwargs):
        start_time = time.time()
        result = await func(*args, **kwargs)
        end_time = time.time()
        logger.info(f"{func.__name__} completed in {end_time - start_time:.3f} seconds")
        return result
    return wrapper

async def main():
    """Función principal"""
    parser = argparse.ArgumentParser(description='Distributed Database Health Check System')
    parser.add_argument('--init', action='store_true', help='Initialize monitoring system')
    parser.add_argument('--health', action='store_true', help='Run single health check')
    parser.add_argument('--full', action='store_true', help='Run full health check suite')
    parser.add_argument('--dashboard', action='store_true', help='Start monitoring dashboard')
    parser.add_argument('--daemon', action='store_true', help='Run as daemon')
    parser.add_argument('--config', type=str, help='Path to configuration file')
    parser.add_argument('--region', type=str, help='Check specific region')
    parser.add_argument('--verbose', action='store_true', help='Verbose output')
    
    args = parser.parse_args()
    
    # Configurar logging
    setup_logging()
    
    # Crear coordinador de monitoreo
    coordinator = HealthCheckCoordinator()
    
    if args.init:
        logger.info("Initializing monitoring system...")
        await coordinator.start_monitoring_loop()
    
    elif args.health or args.full:
        logger.info("Running health checks...")
        health_results = await coordinator.run_health_checks()
        
        # Mostrar resultados
        for component, results in health_results.items():
            for result in results:
                status_symbol = "✓" if result.status == "healthy" else "✗"
                logger.info(f"{status_symbol} {component} - {result.region}: {result.status} - {result.message}")
    
    elif args.dashboard:
        logger.info("Starting monitoring dashboard...")
        dashboard = MonitoringDashboard(coordinator)
        await dashboard.start_dashboard()
    
    elif args.daemon:
        logger.info("Starting monitoring daemon...")
        dashboard = MonitoringDashboard(coordinator)
        
        # Iniciar dashboard y loop de monitoreo concurrentemente
        await asyncio.gather(
            coordinator.start_monitoring_loop(),
            dashboard.start_dashboard()
        )
    
    else:
        parser.print_help()

if __name__ == '__main__':
    asyncio.run(main())
"""
Configuración para el Sistema de Métricas Collector
"""

import os
from typing import List, Dict, Any
from pathlib import Path
import yaml


class MetricsCollectorConfig:
    """Configuración principal del collector de métricas"""
    
    def __init__(self):
        # Configuración de logging
        self.log_level = os.getenv("LOG_LEVEL", "INFO")
        
        # URLs de servicios
        self.prometheus_url = os.getenv("PROMETHEUS_URL", "http://prometheus:9090")
        self.influxdb_url = os.getenv("INFLUXDB_URL", "http://influxdb:8086")
        self.redis_url = os.getenv("REDIS_URL", "redis://redis:6379")
        self.alertmanager_url = os.getenv("ALERTMANAGER_URL", "http://alertmanager:9093")
        
        # Configuración de regiones
        self.regions_config_path = os.getenv("REGIONS_CONFIG", "/config/regions.yml")
        self.regions = self._load_regions_config()
        
        # Intervalos de collection y processing
        self.collection_interval = int(os.getenv("COLLECTION_INTERVAL", "15"))
        self.aggregation_interval = int(os.getenv("AGGREGATION_INTERVAL", "60"))
        self.anomaly_detection_interval = int(os.getenv("ANOMALY_DETECTION_INTERVAL", "300"))
        self.health_check_interval = int(os.getenv("HEALTH_CHECK_INTERVAL", "30"))
        
        # Configuración de ML
        self.ml_models_path = os.getenv("ML_MODELS_PATH", "/models")
        self.anomaly_detection_enabled = os.getenv("ANOMALY_DETECTION_ENABLED", "true").lower() == "true"
        
        # Configuración de datos
        self.data_retention_days = int(os.getenv("DATA_RETENTION_DAYS", "30"))
        self.temp_data_path = os.getenv("TEMP_DATA_PATH", "/temp")
        self.logs_path = os.getenv("LOGS_PATH", "/logs")
        
        # Configuración de límites
        self.max_metrics_per_second = int(os.getenv("MAX_METRICS_PER_SECOND", "1000"))
        self.max_memory_usage_mb = int(os.getenv("MAX_MEMORY_USAGE_MB", "2048"))
        
        # Configuración de alertas
        self.alert_threshold_critical = float(os.getenv("ALERT_THRESHOLD_CRITICAL", "0.9"))
        self.alert_threshold_warning = float(os.getenv("ALERT_THRESHOLD_WARNING", "0.7"))
        
        # Configuración de rendimiento
        self.worker_threads = int(os.getenv("WORKER_THREADS", "4"))
        self.connection_pool_size = int(os.getenv("CONNECTION_POOL_SIZE", "10"))
        self.timeout_seconds = int(os.getenv("TIMEOUT_SECONDS", "30"))
        
        # Configuración de seguridad
        self.enable_authentication = os.getenv("ENABLE_AUTHENTICATION", "false").lower() == "true"
        self.api_key = os.getenv("API_KEY")
        self.allowed_ips = os.getenv("ALLOWED_IPS", "").split(",") if os.getenv("ALLOWED_IPS") else []
        
        # Configuración de cluster
        self.cluster_enabled = os.getenv("CLUSTER_ENABLED", "false").lower() == "true"
        self.node_id = os.getenv("NODE_ID", "metrics-collector-1")
        self.cluster_nodes = os.getenv("CLUSTER_NODES", "").split(",") if os.getenv("CLUSTER_NODES") else []
        
    def _load_regions_config(self) -> List[str]:
        """Cargar configuración de regiones"""
        try:
            if os.path.exists(self.regions_config_path):
                with open(self.regions_config_path, 'r') as f:
                    config = yaml.safe_load(f)
                    regions = config.get("regions", {})
                    return list(regions.keys())
            else:
                # Configuración por defecto
                return ["us-east-1", "eu-west-1", "ap-southeast-1"]
        except Exception as e:
            print(f"Error loading regions config: {e}")
            return ["us-east-1", "eu-west-1", "ap-southeast-1"]
    
    def get_region_config(self, region: str) -> Dict[str, Any]:
        """Obtener configuración específica de una región"""
        try:
            if os.path.exists(self.regions_config_path):
                with open(self.regions_config_path, 'r') as f:
                    config = yaml.safe_load(f)
                    return config.get("regions", {}).get(region, {})
        except Exception as e:
            print(f"Error loading region config for {region}: {e}")
        return {}
    
    def is_region_enabled(self, region: str) -> bool:
        """Verificar si una región está habilitada"""
        return region in self.regions
    
    def get_regional_endpoints(self, region: str) -> Dict[str, str]:
        """Obtener endpoints regionales"""
        region_config = self.get_region_config(region)
        endpoints = {}
        
        for service in region_config.get("services", []):
            service_name = service.get("name", "")
            endpoints[service_name] = service.get("endpoint", "")
            
        return endpoints
    
    def get_sla_targets(self, region: str) -> Dict[str, float]:
        """Obtener objetivos SLA para una región"""
        region_config = self.get_region_config(region)
        return region_config.get("sla_targets", {})
    
    def get_alerting_config(self, region: str) -> Dict[str, Any]:
        """Obtener configuración de alertas para una región"""
        region_config = self.get_region_config(region)
        return region_config.get("alerting", {})


# Configuración global de métricas
METRICS_CONFIG = {
    # Métricas del sistema
    "system_metrics": {
        "cpu_usage": {"type": "gauge", "help": "CPU usage percentage"},
        "memory_usage": {"type": "gauge", "help": "Memory usage percentage"},
        "disk_usage": {"type": "gauge", "help": "Disk usage percentage"},
        "network_io": {"type": "counter", "help": "Network I/O bytes"}
    },
    
    # Métricas de aplicación
    "application_metrics": {
        "requests_total": {"type": "counter", "help": "Total number of requests"},
        "request_duration": {"type": "histogram", "help": "Request duration"},
        "errors_total": {"type": "counter", "help": "Total number of errors"},
        "active_connections": {"type": "gauge", "help": "Active connections"}
    },
    
    # Métricas de negocio
    "business_metrics": {
        "transactions_total": {"type": "counter", "help": "Total transactions"},
        "revenue_usd": {"type": "gauge", "help": "Revenue in USD"},
        "user_satisfaction": {"type": "gauge", "help": "User satisfaction score"},
        "conversion_rate": {"type": "gauge", "help": "Conversion rate percentage"}
    }
}
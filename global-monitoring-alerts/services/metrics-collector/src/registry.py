"""
Registry de Métricas para el Global Monitoring System
Sistema centralizado para almacenar y gestionar métricas recolectadas
"""

import asyncio
import time
from typing import Dict, List, Any, Optional, Union
from dataclasses import dataclass, field
from datetime import datetime, timedelta
import json
import pickle
from collections import defaultdict, deque

import redis
import structlog
from prometheus_client import CollectorRegistry, Gauge, Counter, Histogram


@dataclass
class Metric:
    """Estructura de una métrica"""
    name: str
    value: Union[int, float]
    labels: Dict[str, str] = field(default_factory=dict)
    timestamp: datetime = field(default_factory=datetime.utcnow)
    type: str = "gauge"  # gauge, counter, histogram
    help: str = ""
    region: str = ""
    service: str = ""
    source: str = ""  # collector source
    
    def to_dict(self) -> Dict[str, Any]:
        """Convertir métrica a diccionario"""
        return {
            "name": self.name,
            "value": self.value,
            "labels": self.labels,
            "timestamp": self.timestamp.isoformat(),
            "type": self.type,
            "help": self.help,
            "region": self.region,
            "service": self.service,
            "source": self.source
        }
    
    @classmethod
    def from_dict(cls, data: Dict[str, Any]) -> 'Metric':
        """Crear métrica desde diccionario"""
        return cls(
            name=data["name"],
            value=data["value"],
            labels=data.get("labels", {}),
            timestamp=datetime.fromisoformat(data["timestamp"]),
            type=data.get("type", "gauge"),
            help=data.get("help", ""),
            region=data.get("region", ""),
            service=data.get("service", ""),
            source=data.get("source", "")
        )


class MetricsRegistry:
    """Registry centralizado para métricas"""
    
    def __init__(self, redis_url: str = "redis://redis:6379", max_memory_metrics: int = 100000):
        self.redis_client = redis.from_url(redis_url)
        self.logger = structlog.get_logger("metrics_registry")
        
        # Almacenamiento en memoria con límites
        self.memory_metrics = deque(maxlen=max_memory_metrics)
        self.metrics_by_name = defaultdict(lambda: deque(maxlen=1000))
        self.metrics_by_region = defaultdict(lambda: deque(maxlen=5000))
        self.metrics_by_service = defaultdict(lambda: deque(maxlen=5000))
        
        # Prometeus metrics
        self.registry = CollectorRegistry()
        self._setup_prometheus_metrics()
        
        # Estadísticas
        self.total_collected = 0
        self.total_errors = 0
        self.start_time = time.time()
        
    def _setup_prometheus_metrics(self):
        """Configurar métricas de Prometheus"""
        try:
            # Métricas del registry
            self.registry_total_metrics = Gauge(
                'registry_total_metrics',
                'Total number of metrics in registry',
                registry=self.registry
            )
            
            self.registry_memory_usage = Gauge(
                'registry_memory_usage_bytes',
                'Memory usage of registry in bytes',
                registry=self.registry
            )
            
            self.registry_collection_rate = Gauge(
                'registry_collection_rate',
                'Metrics collection rate per second',
                registry=self.registry
            )
            
            # Métricas por región
            self.metrics_by_region_gauge = Gauge(
                'metrics_by_region_total',
                'Total metrics by region',
                ['region'],
                registry=self.registry
            )
            
            # Métricas por servicio
            self.metrics_by_service_gauge = Gauge(
                'metrics_by_service_total',
                'Total metrics by service',
                ['service'],
                registry=self.registry
            )
            
            # Tasa de errores
            self.registry_errors = Counter(
                'registry_errors_total',
                'Total errors in metrics registry',
                registry=self.registry
            )
            
        except Exception as e:
            self.logger.error(f"Error setting up prometheus metrics: {e}")
    
    async def add_metric(self, 
                        source: str,
                        name: str, 
                        value: Union[int, float], 
                        labels: Dict[str, str] = None,
                        timestamp: datetime = None,
                        region: str = "",
                        service: str = "",
                        metric_type: str = "gauge"):
        """Agregar métrica al registry"""
        try:
            # Crear métrica
            metric = Metric(
                name=name,
                value=value,
                labels=labels or {},
                timestamp=timestamp or datetime.utcnow(),
                type=metric_type,
                region=region,
                service=service,
                source=source
            )
            
            # Agregar a almacenamiento en memoria
            self.memory_metrics.append(metric)
            self.metrics_by_name[name].append(metric)
            
            if region:
                self.metrics_by_region[region].append(metric)
            
            if service:
                self.metrics_by_service[service].append(metric)
            
            # Guardar en Redis para persistencia
            await self._save_to_redis(metric)
            
            # Actualizar Prometheus metrics
            await self._update_prometheus_metrics()
            
            # Actualizar contadores
            self.total_collected += 1
            
            self.logger.debug(f"Added metric: {name}={value} (region={region}, service={service})")
            
        except Exception as e:
            self.total_errors += 1
            self.registry_errors.inc()
            self.logger.error(f"Error adding metric {name}: {e}")
    
    async def get_metric(self, name: str, limit: int = 1) -> List[Metric]:
        """Obtener últimas métricas por nombre"""
        try:
            return list(self.metrics_by_name.get(name, []))[-limit:]
        except Exception as e:
            self.logger.error(f"Error getting metric {name}: {e}")
            return []
    
    async def get_metrics_by_region(self, region: str, limit: int = 100) -> List[Metric]:
        """Obtener métricas por región"""
        try:
            return list(self.metrics_by_region.get(region, []))[-limit:]
        except Exception as e:
            self.logger.error(f"Error getting metrics for region {region}: {e}")
            return []
    
    async def get_metrics_by_service(self, service: str, limit: int = 100) -> List[Metric]:
        """Obtener métricas por servicio"""
        try:
            return list(self.metrics_by_service.get(service, []))[-limit:]
        except Exception as e:
            self.logger.error(f"Error getting metrics for service {service}: {e}")
            return []
    
    async def get_all_metrics(self, limit: int = 1000) -> List[Dict[str, Any]]:
        """Obtener todas las métricas recientes"""
        try:
            recent_metrics = list(self.memory_metrics)[-limit:]
            return [metric.to_dict() for metric in recent_metrics]
        except Exception as e:
            self.logger.error(f"Error getting all metrics: {e}")
            return []
    
    async def search_metrics(self, 
                           name_pattern: str = None,
                           region: str = None,
                           service: str = None,
                           start_time: datetime = None,
                           end_time: datetime = None,
                           limit: int = 100) -> List[Dict[str, Any]]:
        """Buscar métricas por criterios"""
        try:
            results = []
            
            # Filtrar por tiempo primero si se especifica
            all_metrics = list(self.memory_metrics)
            if start_time or end_time:
                filtered_metrics = []
                for metric in all_metrics:
                    if start_time and metric.timestamp < start_time:
                        continue
                    if end_time and metric.timestamp > end_time:
                        continue
                    filtered_metrics.append(metric)
            else:
                filtered_metrics = all_metrics
            
            # Aplicar filtros
            for metric in filtered_metrics[-10000:]:  # Limitar búsqueda
                if name_pattern and name_pattern not in metric.name:
                    continue
                if region and metric.region != region:
                    continue
                if service and metric.service != service:
                    continue
                
                results.append(metric.to_dict())
                
                if len(results) >= limit:
                    break
            
            return results
            
        except Exception as e:
            self.logger.error(f"Error searching metrics: {e}")
            return []
    
    async def aggregate_metrics(self, 
                              name: str,
                              region: str = None,
                              service: str = None,
                              time_window_minutes: int = 60) -> Dict[str, Any]:
        """Agregar métricas por ventana de tiempo"""
        try:
            cutoff_time = datetime.utcnow() - timedelta(minutes=time_window_minutes)
            
            # Filtrar métricas
            matching_metrics = []
            for metric in self.metrics_by_name.get(name, []):
                if metric.timestamp < cutoff_time:
                    continue
                if region and metric.region != region:
                    continue
                if service and metric.service != service:
                    continue
                matching_metrics.append(metric.value)
            
            if not matching_metrics:
                return {"error": "No metrics found for aggregation"}
            
            # Calcular estadísticas
            import statistics
            
            return {
                "metric_name": name,
                "time_window_minutes": time_window_minutes,
                "count": len(matching_metrics),
                "min": min(matching_metrics),
                "max": max(matching_metrics),
                "mean": statistics.mean(matching_metrics),
                "median": statistics.median(matching_metrics),
                "stdev": statistics.stdev(matching_metrics) if len(matching_metrics) > 1 else 0,
                "region": region,
                "service": service
            }
            
        except Exception as e:
            self.logger.error(f"Error aggregating metrics {name}: {e}")
            return {"error": str(e)}
    
    async def get_metrics_summary(self) -> Dict[str, Any]:
        """Obtener resumen de métricas en el registry"""
        try:
            # Obtener métricas recientes (última hora)
            cutoff_time = datetime.utcnow() - timedelta(hours=1)
            recent_metrics = [m for m in self.memory_metrics if m.timestamp >= cutoff_time]
            
            # Agrupar por región y servicio
            regions = defaultdict(int)
            services = defaultdict(int)
            metric_types = defaultdict(int)
            
            for metric in recent_metrics:
                regions[metric.region or "unknown"] += 1
                services[metric.service or "unknown"] += 1
                metric_types[metric.type] += 1
            
            return {
                "timestamp": datetime.utcnow().isoformat(),
                "total_metrics_in_memory": len(self.memory_metrics),
                "recent_metrics_1h": len(recent_metrics),
                "total_collected": self.total_collected,
                "total_errors": self.total_errors,
                "uptime_seconds": time.time() - self.start_time,
                "regions_distribution": dict(regions),
                "services_distribution": dict(services),
                "metric_types_distribution": dict(metric_types),
                "unique_metric_names": len(self.metrics_by_name),
                "unique_regions": len(self.metrics_by_region),
                "unique_services": len(self.metrics_by_service)
            }
            
        except Exception as e:
            self.logger.error(f"Error getting metrics summary: {e}")
            return {"error": str(e)}
    
    async def _save_to_redis(self, metric: Metric):
        """Guardar métrica en Redis"""
        try:
            # Clave para la métrica
            key = f"metric:{metric.name}:{metric.timestamp.isoformat()}"
            
            # Guardar como JSON
            await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: self.redis_client.set(key, json.dumps(metric.to_dict()))
            )
            
            # Agregar a índices
            await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: self.redis_client.sadd(f"index:name:{metric.name}", key)
            )
            
            if metric.region:
                await asyncio.get_event_loop().run_in_executor(
                    None,
                    lambda: self.redis_client.sadd(f"index:region:{metric.region}", key)
                )
            
            if metric.service:
                await asyncio.get_event_loop().run_in_executor(
                    None,
                    lambda: self.redis_client.sadd(f"index:service:{metric.service}", key)
                )
            
            # Configurar TTL (7 días)
            await asyncio.get_event_loop().run_in_executor(
                None,
                lambda: self.redis_client.expire(key, 7 * 24 * 3600)
            )
            
        except Exception as e:
            self.logger.error(f"Error saving metric to Redis: {e}")
    
    async def _update_prometheus_metrics(self):
        """Actualizar métricas de Prometheus"""
        try:
            self.registry_total_metrics.set(len(self.memory_metrics))
            self.registry_memory_usage.set(sys.getsizeof(self.memory_metrics))
            
            # Métricas por región
            for region, metrics_queue in self.metrics_by_region.items():
                self.metrics_by_region_gauge.labels(region=region).set(len(metrics_queue))
            
            # Métricas por servicio
            for service, metrics_queue in self.metrics_by_service.items():
                self.metrics_by_service_gauge.labels(service=service).set(len(metrics_queue))
            
        except Exception as e:
            self.logger.error(f"Error updating prometheus metrics: {e}")
    
    def get_timestamp(self) -> str:
        """Obtener timestamp actual"""
        return datetime.utcnow().isoformat()
    
    async def cleanup_old_metrics(self, retention_days: int = 7):
        """Limpiar métricas antiguas"""
        try:
            cutoff_time = datetime.utcnow() - timedelta(days=retention_days)
            
            # Limpiar de colas en memoria
            while self.memory_metrics and self.memory_metrics[0].timestamp < cutoff_time:
                self.memory_metrics.popleft()
            
            # Limpiar índices por nombre
            for name_queue in self.metrics_by_name.values():
                while name_queue and name_queue[0].timestamp < cutoff_time:
                    name_queue.popleft()
            
            # Limpiar índices por región
            for region_queue in self.metrics_by_region.values():
                while region_queue and region_queue[0].timestamp < cutoff_time:
                    region_queue.popleft()
            
            # Limpiar índices por servicio
            for service_queue in self.metrics_by_service.values():
                while service_queue and service_queue[0].timestamp < cutoff_time:
                    service_queue.popleft()
            
            self.logger.info(f"Cleaned up metrics older than {retention_days} days")
            
        except Exception as e:
            self.logger.error(f"Error cleaning up old metrics: {e}")
    
    async def export_metrics(self, format_type: str = "json", filename: str = None) -> str:
        """Exportar métricas"""
        try:
            metrics_data = await self.get_all_metrics()
            
            if format_type.lower() == "json":
                import json
                return json.dumps(metrics_data, indent=2)
            
            elif format_type.lower() == "csv":
                import csv
                import io
                
                output = io.StringIO()
                if metrics_data:
                    fieldnames = metrics_data[0].keys()
                    writer = csv.DictWriter(output, fieldnames=fieldnames)
                    writer.writeheader()
                    writer.writerows(metrics_data)
                
                return output.getvalue()
            
            else:
                raise ValueError(f"Unsupported format: {format_type}")
                
        except Exception as e:
            self.logger.error(f"Error exporting metrics: {e}")
            raise
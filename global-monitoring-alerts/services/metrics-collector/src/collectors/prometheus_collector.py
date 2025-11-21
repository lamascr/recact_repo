"""
Collector de Prometheus para métricas distribuidas
Recolección de métricas desde endpoints de Prometheus multi-región
"""

import asyncio
import time
from typing import Dict, List, Any, Optional
from datetime import datetime, timedelta

import aiohttp
import structlog
from prometheus_client import CollectorRegistry, Gauge, Counter


class PrometheusCollector:
    """Collector que obtiene métricas de endpoints de Prometheus"""
    
    def __init__(self, prometheus_url: str, timeout: int = 30):
        self.prometheus_url = prometheus_url.rstrip('/')
        self.timeout = timeout
        self.logger = structlog.get_logger("prometheus_collector")
        
        # Métricas del collector
        self.registry = CollectorRegistry()
        self.prom_collection_success = Counter(
            'prometheus_collection_success_total',
            'Successful Prometheus collections',
            ['region', 'endpoint'],
            registry=self.registry
        )
        self.prom_collection_errors = Counter(
            'prometheus_collection_errors_total',
            'Failed Prometheus collections',
            ['region', 'endpoint'],
            registry=self.registry
        )
        self.prom_collection_duration = Gauge(
            'prometheus_collection_duration_seconds',
            'Time spent collecting from Prometheus',
            ['region', 'endpoint'],
            registry=self.registry
        )
        
        # Configuración de endpoints regionales
        self.endpoints = {
            "us-east-1": f"{self.prometheus_url}/api/v1/query",
            "eu-west-1": f"{self.prometheus_url}/api/v1/query", 
            "ap-southeast-1": f"{self.prometheus_url}/api/v1/query"
        }
    
    async def initialize(self):
        """Inicializar collector"""
        self.logger.info("Initializing Prometheus collector")
        
        # Verificar conectividad con Prometheus
        try:
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=self.timeout)) as session:
                async with session.get(f"{self.prometheus_url}/-/healthy") as response:
                    if response.status != 200:
                        raise Exception(f"Prometheus health check failed: {response.status}")
            
            self.logger.info("✅ Prometheus collector initialized successfully")
            
        except Exception as e:
            self.logger.error(f"❌ Failed to initialize Prometheus collector: {e}")
            raise
    
    async def collect_metrics(self) -> List[Dict[str, Any]]:
        """Recolectar métricas de todas las regiones"""
        try:
            start_time = time.time()
            all_metrics = []
            
            # Crear tareas para recolección paralela
            tasks = []
            for region, endpoint in self.endpoints.items():
                task = asyncio.create_task(
                    self._collect_region_metrics(region, endpoint)
                )
                tasks.append(task)
            
            # Ejecutar recolección paralela
            results = await asyncio.gather(*tasks, return_exceptions=True)
            
            # Procesar resultados
            for i, result in enumerate(results):
                region = list(self.endpoints.keys())[i]
                
                if isinstance(result, Exception):
                    self.logger.error(f"Error collecting metrics for {region}: {result}")
                    self.prom_collection_errors.labels(region=region, endpoint=self.endpoints[region]).inc()
                else:
                    all_metrics.extend(result)
                    self.prom_collection_success.labels(region=region, endpoint=self.endpoints[region]).inc()
            
            # Actualizar duración
            duration = time.time() - start_time
            for region in self.endpoints.keys():
                self.prom_collection_duration.labels(region=region, endpoint=self.endpoints[region]).set(duration)
            
            self.logger.info(
                f"✅ Collected {len(all_metrics)} metrics from {len(self.endpoints)} regions",
                duration=duration
            )
            
            return all_metrics
            
        except Exception as e:
            self.logger.error(f"❌ Error in collect_metrics: {e}")
            return []
    
    async def _collect_region_metrics(self, region: str, endpoint: str) -> List[Dict[str, Any]]:
        """Recolectar métricas de una región específica"""
        try:
            metrics = []
            
            # Definir queries importantes para recolección
            queries = await self._get_standard_queries()
            
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=self.timeout)) as session:
                for query_name, query in queries.items():
                    try:
                        # Ejecutar query
                        result = await self._execute_prometheus_query(session, endpoint, query)
                        
                        # Procesar resultados
                        if result.get("status") == "success":
                            query_metrics = self._process_query_result(
                                query_name, result["data"]["result"], region
                            )
                            metrics.extend(query_metrics)
                        
                    except Exception as e:
                        self.logger.error(f"Error executing query {query_name} for {region}: {e}")
                        continue
            
            return metrics
            
        except Exception as e:
            self.logger.error(f"Error collecting metrics for region {region}: {e}")
            return []
    
    async def _execute_prometheus_query(self, session: aiohttp.ClientSession, endpoint: str, query: str) -> Dict[str, Any]:
        """Ejecutar query de Prometheus"""
        params = {"query": query}
        
        async with session.get(endpoint, params=params) as response:
            if response.status != 200:
                raise Exception(f"Prometheus query failed with status {response.status}")
            
            return await response.json()
    
    def _process_query_result(self, query_name: str, results: List[Dict], region: str) -> List[Dict[str, Any]]:
        """Procesar resultado de query de Prometheus"""
        metrics = []
        
        for result in results:
            try:
                # Extraer labels y valor
                labels = result.get("metric", {})
                value = float(result["value"][1])
                timestamp = datetime.fromtimestamp(float(result["value"][0]))
                
                # Crear nombre de métrica
                metric_name = f"prometheus_{query_name}"
                
                # Preparar métrica
                metric = {
                    "name": metric_name,
                    "value": value,
                    "labels": {
                        "region": region,
                        "instance": labels.get("instance", ""),
                        "job": labels.get("job", ""),
                        "query": query_name
                    },
                    "timestamp": timestamp,
                    "type": "gauge",
                    "region": region,
                    "service": "prometheus",
                    "source": "prometheus_collector"
                }
                
                metrics.append(metric)
                
            except Exception as e:
                self.logger.error(f"Error processing query result: {e}")
                continue
        
        return metrics
    
    async def _get_standard_queries(self) -> Dict[str, str]:
        """Obtener queries estándar para recolección"""
        return {
            # Métricas de sistema
            "cpu_usage": "avg(rate(container_cpu_usage_seconds_total[5m])) * 100",
            "memory_usage": "avg(container_memory_usage_bytes) / avg(container_memory_limit_bytes) * 100",
            "disk_usage": "avg(100 - (avg by (device) (node_filesystem_avail_bytes{mountpoint=\"/\"} / node_filesystem_size_bytes{mountpoint=\"/\"}) * 100))",
            "network_bytes": "sum(rate(container_network_receive_bytes_total[5m])) + sum(rate(container_network_transmit_bytes_total[5m]))",
            
            # Métricas de aplicación
            "http_requests": "sum(rate(http_requests_total[5m]))",
            "http_request_duration": "histogram_quantile(0.95, sum(rate(http_request_duration_seconds_bucket[5m])) by (le))",
            "http_errors": "sum(rate(http_requests_total{status=~\"5..\"}[5m]))",
            "active_connections": "sum(http_connections)",
            
            # Métricas de base de datos
            "db_queries": "sum(rate(database_queries_total[5m]))",
            "db_query_duration": "histogram_quantile(0.95, sum(rate(database_query_duration_seconds_bucket[5m])) by (le))",
            "db_connections": "sum(database_connections_active)",
            
            # Métricas de cache
            "cache_hits": "sum(rate(cache_hits_total[5m]))",
            "cache_misses": "sum(rate(cache_misses_total[5m]))",
            "cache_hit_rate": "sum(rate(cache_hits_total[5m])) / (sum(rate(cache_hits_total[5m])) + sum(rate(cache_misses_total[5m]))) * 100",
            
            # Métricas de negocio
            "transactions": "sum(rate(transactions_total[5m]))",
            "revenue_rate": "sum(rate(revenue_total[5m]))",
            "user_satisfaction": "avg(user_satisfaction_score)",
            
            # Métricas de infraestructura
            "uptime": "time() - container_start_time_seconds",
            "restart_count": "container_restarts_total",
            "ready_state": "sum(kube_pod_status_ready)"
        }
    
    async def get_custom_metrics(self, query: str, time_range: str = "5m") -> List[Dict[str, Any]]:
        """Obtener métricas personalizadas usando query específica"""
        try:
            # Modificar query para incluir rate si es necesario
            if "rate(" not in query and time_range != "0s":
                if "[" in query:
                    # Query ya tiene rango temporal
                    pass
                else:
                    query = f"rate({query}[{time_range}])"
            
            # Ejecutar query
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=self.timeout)) as session:
                result = await self._execute_prometheus_query(session, self.prometheus_url, query)
            
            # Procesar resultados
            if result.get("status") == "success":
                return self._process_query_result("custom", result["data"]["result"], "global")
            else:
                return []
                
        except Exception as e:
            self.logger.error(f"Error getting custom metrics: {e}")
            return []
    
    async def get_instant_query(self, query: str, timestamp: datetime = None) -> Dict[str, Any]:
        """Ejecutar query instantánea en Prometheus"""
        try:
            params = {
                "query": query,
                "time": timestamp.isoformat() if timestamp else None
            }
            
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=self.timeout)) as session:
                async with session.get(f"{self.prometheus_url}/api/v1/query", params=params) as response:
                    return await response.json()
                    
        except Exception as e:
            self.logger.error(f"Error executing instant query: {e}")
            return {}
    
    async def get_range_query(self, query: str, start: datetime, end: datetime, step: str = "30s") -> Dict[str, Any]:
        """Ejecutar query de rango en Prometheus"""
        try:
            params = {
                "query": query,
                "start": start.isoformat(),
                "end": end.isoformat(),
                "step": step
            }
            
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=self.timeout)) as session:
                async with session.get(f"{self.prometheus_url}/api/v1/query_range", params=params) as response:
                    return await response.json()
                    
        except Exception as e:
            self.logger.error(f"Error executing range query: {e}")
            return {}
    
    async def get_targets(self) -> Dict[str, Any]:
        """Obtener targets de Prometheus"""
        try:
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=self.timeout)) as session:
                async with session.get(f"{self.prometheus_url}/api/v1/targets") as response:
                    return await response.json()
                    
        except Exception as e:
            self.logger.error(f"Error getting targets: {e}")
            return {}
    
    async def get_rules(self) -> Dict[str, Any]:
        """Obtener reglas de Prometheus"""
        try:
            async with aiohttp.ClientSession(timeout=aiohttp.ClientTimeout(total=self.timeout)) as session:
                async with session.get(f"{self.prometheus_url}/api/v1/rules") as response:
                    return await response.json()
                    
        except Exception as e:
            self.logger.error(f"Error getting rules: {e}")
            return {}
    
    async def trigger_collection(self):
        """Trigger manual de recolección"""
        self.logger.info("🔄 Manually triggered Prometheus collection")
        return await self.collect_metrics()
    
    async def cleanup(self):
        """Limpiar recursos"""
        self.logger.info("🧹 Cleaning up Prometheus collector")
        # El collector no necesita limpieza especial
        pass
    
    async def get_collector_stats(self) -> Dict[str, Any]:
        """Obtener estadísticas del collector"""
        try:
            # Obtener estadísticas del registry de Prometheus
            family = []
            try:
                # Esta es una forma simplificada - en implementación real
                # usarías una biblioteca más específica
                stats = {
                    "name": "prometheus_collector",
                    "status": "healthy",
                    "endpoints": len(self.endpoints),
                    "timeout": self.timeout,
                    "uptime": time.time()
                }
                return stats
            except Exception as e:
                self.logger.error(f"Error getting collector stats: {e}")
                return {"error": str(e)}
                
        except Exception as e:
            self.logger.error(f"Error getting collector stats: {e}")
            return {"error": str(e)}
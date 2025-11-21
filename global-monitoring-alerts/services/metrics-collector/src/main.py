"""
Sistema Global de Monitoreo - Métricas Collector
Servicio principal para recolección de métricas multi-región en tiempo real
"""

import asyncio
import signal
import sys
from typing import Dict, Any

import uvicorn
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from prometheus_client import Counter, Histogram, Gauge, start_http_server

from .core.config import MetricsCollectorConfig
from .core.logger import setup_logging
from .core.registry import MetricsRegistry
from .collectors.prometheus_collector import PrometheusCollector
from .collectors.system_collector import SystemCollector
from .collectors.network_collector import NetworkCollector
from .collectors.application_collector import ApplicationCollector
from .aggregators.regional_aggregator import RegionalAggregator
from .aggregators.global_aggregator import GlobalAggregator
from .ml.anomaly_detector import MetricsAnomalyDetector
from .utils.health_checker import HealthChecker
from .utils.rate_limiter import RateLimiter

# Prometheus Metrics
METRICS_COLLECTED = Counter(
    'metrics_collected_total',
    'Total number of metrics collected',
    ['region', 'service', 'metric_type']
)

COLLECTION_LATENCY = Histogram(
    'metrics_collection_latency_seconds',
    'Latency of metrics collection in seconds',
    ['region', 'service']
)

ACTIVE_COLLECTORS = Gauge(
    'active_collectors_count',
    'Number of active collectors'
)

REGIONAL_HEALTH_SCORE = Gauge(
    'regional_health_score',
    'Health score for each region',
    ['region']
)

# Global configuration
config = MetricsCollectorConfig()
logger = setup_logging(config.log_level)

# Initialize core components
metrics_registry = MetricsRegistry()
health_checker = HealthChecker()
rate_limiter = RateLimiter(rate_limit=1000)  # requests per minute

# Initialize collectors
collectors = {
    'prometheus': PrometheusCollector(config.prometheus_url),
    'system': SystemCollector(),
    'network': NetworkCollector(),
    'application': ApplicationCollector()
}

# Initialize aggregators
regional_aggregator = RegionalAggregator(config.regions_config)
global_aggregator = GlobalAggregator()

# Initialize ML components
anomaly_detector = MetricsAnomalyDetector()

# Initialize FastAPI app
app = FastAPI(
    title="Global Metrics Collector",
    description="Sistema de recolección de métricas multi-región",
    version="1.0.0"
)

# Add CORS middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup_event():
    """Initialize all collectors and aggregators"""
    logger.info("🚀 Starting Global Metrics Collector")
    
    try:
        # Start Prometheus metrics server
        start_http_server(8090)
        logger.info("📊 Prometheus metrics server started on port 8090")
        
        # Initialize collectors
        for name, collector in collectors.items():
            logger.info(f"Initializing collector: {name}")
            await collector.initialize()
            ACTIVE_COLLECTORS.inc()
        
        # Initialize aggregators
        await regional_aggregator.initialize()
        await global_aggregator.initialize()
        
        # Initialize ML components
        await anomaly_detector.initialize()
        
        # Start background tasks
        asyncio.create_task(metrics_collection_loop())
        asyncio.create_task(aggregation_loop())
        asyncio.create_task(anomaly_detection_loop())
        asyncio.create_task(health_check_loop())
        
        logger.info("✅ All systems initialized successfully")
        
    except Exception as e:
        logger.error(f"❌ Failed to initialize: {e}")
        sys.exit(1)


@app.on_event("shutdown")
async def shutdown_event():
    """Cleanup resources"""
    logger.info("🛑 Shutting down Metrics Collector")
    
    try:
        # Stop all collectors
        for collector in collectors.values():
            await collector.cleanup()
        
        # Stop aggregators
        await regional_aggregator.cleanup()
        await global_aggregator.cleanup()
        
        logger.info("✅ Shutdown completed")
        
    except Exception as e:
        logger.error(f"❌ Error during shutdown: {e}")


@app.get("/health")
async def health_check():
    """Health check endpoint"""
    health_status = await health_checker.check_all()
    
    return {
        "status": "healthy" if health_status["overall"] else "unhealthy",
        "timestamp": health_status["timestamp"],
        "services": health_status["services"],
        "collectors": health_status["collectors"],
        "aggregators": health_status["aggregators"],
        "ml_components": health_status["ml_components"]
    }


@app.get("/metrics")
async def get_metrics():
    """Get current metrics"""
    try:
        metrics = await metrics_registry.get_all_metrics()
        return {
            "timestamp": metrics_registry.get_timestamp(),
            "total_metrics": len(metrics),
            "metrics": metrics
        }
    except Exception as e:
        logger.error(f"Error getting metrics: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/metrics/region/{region}")
async def get_regional_metrics(region: str):
    """Get metrics for specific region"""
    try:
        if region not in config.regions:
            raise HTTPException(status_code=404, detail=f"Region {region} not found")
        
        metrics = await regional_aggregator.get_region_metrics(region)
        return {
            "region": region,
            "timestamp": metrics_registry.get_timestamp(),
            "metrics": metrics
        }
    except Exception as e:
        logger.error(f"Error getting regional metrics for {region}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/metrics/aggregate/global")
async def get_global_metrics():
    """Get globally aggregated metrics"""
    try:
        metrics = await global_aggregator.get_global_metrics()
        return {
            "scope": "global",
            "timestamp": metrics_registry.get_timestamp(),
            "metrics": metrics
        }
    except Exception as e:
        logger.error(f"Error getting global metrics: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/alerts/potential")
async def get_potential_alerts():
    """Get potential alerts from ML anomaly detection"""
    try:
        alerts = await anomaly_detector.get_potential_alerts()
        return {
            "timestamp": metrics_registry.get_timestamp(),
            "potential_alerts": alerts
        }
    except Exception as e:
        logger.error(f"Error getting potential alerts: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.get("/status/regions")
async def get_regional_status():
    """Get status of all regions"""
    try:
        status = {}
        for region in config.regions:
            region_health = await health_checker.check_region(region)
            status[region] = {
                "health_score": region_health["health_score"],
                "status": region_health["status"],
                "latency": region_health.get("latency", 0),
                "error_rate": region_health.get("error_rate", 0)
            }
        
        return {
            "timestamp": metrics_registry.get_timestamp(),
            "regions": status
        }
    except Exception as e:
        logger.error(f"Error getting regional status: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/collectors/{collector_name}/trigger")
async def trigger_collector(collector_name: str):
    """Manually trigger a collector"""
    try:
        if collector_name not in collectors:
            raise HTTPException(status_code=404, detail=f"Collector {collector_name} not found")
        
        await collectors[collector_name].trigger_collection()
        return {"status": "success", "message": f"Collector {collector_name} triggered"}
        
    except Exception as e:
        logger.error(f"Error triggering collector {collector_name}: {e}")
        raise HTTPException(status_code=500, detail=str(e))


async def metrics_collection_loop():
    """Main metrics collection loop"""
    logger.info("🔄 Starting metrics collection loop")
    
    while True:
        try:
            # Collect metrics from all collectors
            collection_tasks = []
            for name, collector in collectors.items():
                if await rate_limiter.is_allowed():
                    task = asyncio.create_task(
                        collect_from_collector(name, collector)
                    )
                    collection_tasks.append(task)
            
            # Wait for all collections to complete
            if collection_tasks:
                await asyncio.gather(*collection_tasks, return_exceptions=True)
            
            # Wait for next collection cycle
            await asyncio.sleep(config.collection_interval)
            
        except Exception as e:
            logger.error(f"Error in metrics collection loop: {e}")
            await asyncio.sleep(5)


async def collect_from_collector(collector_name: str, collector):
    """Collect metrics from a specific collector"""
    try:
        start_time = asyncio.get_event_loop().time()
        
        # Collect metrics
        metrics = await collector.collect_metrics()
        
        end_time = asyncio.get_event_loop().time()
        latency = end_time - start_time
        
        # Record metrics
        for metric in metrics:
            await metrics_registry.add_metric(
                collector_name,
                metric["name"],
                metric["value"],
                metric.get("labels", {}),
                metric.get("timestamp")
            )
            
            METRICS_COLLECTED.labels(
                region=metric.get("region", "unknown"),
                service=metric.get("service", "unknown"),
                metric_type=metric.get("type", "unknown")
            ).inc()
        
        COLLECTION_LATENCY.labels(
            region=collector_name,
            service="collector"
        ).observe(latency)
        
        logger.debug(f"✅ Collected {len(metrics)} metrics from {collector_name}")
        
    except Exception as e:
        logger.error(f"❌ Error collecting from {collector_name}: {e}")


async def aggregation_loop():
    """Metrics aggregation loop"""
    logger.info("🔄 Starting aggregation loop")
    
    while True:
        try:
            # Aggregate regional metrics
            await regional_aggregator.aggregate_all_regions()
            
            # Aggregate global metrics
            await global_aggregator.aggregate_global()
            
            # Update health scores
            for region in config.regions:
                health_score = await calculate_regional_health_score(region)
                REGIONAL_HEALTH_SCORE.labels(region=region).set(health_score)
            
            await asyncio.sleep(config.aggregation_interval)
            
        except Exception as e:
            logger.error(f"❌ Error in aggregation loop: {e}")
            await asyncio.sleep(10)


async def anomaly_detection_loop():
    """Anomaly detection loop using ML"""
    logger.info("🤖 Starting ML anomaly detection loop")
    
    while True:
        try:
            # Run anomaly detection on collected metrics
            anomalies = await anomaly_detector.detect_anomalies()
            
            # Log anomalies
            for anomaly in anomalies:
                logger.warning(
                    f"🚨 Anomaly detected: {anomaly['metric']} = {anomaly['value']} "
                    f"(expected: {anomaly['expected']}, confidence: {anomaly['confidence']})"
                )
            
            await asyncio.sleep(config.anomaly_detection_interval)
            
        except Exception as e:
            logger.error(f"❌ Error in anomaly detection: {e}")
            await asyncio.sleep(30)


async def health_check_loop():
    """Health check loop"""
    logger.info("🏥 Starting health check loop")
    
    while True:
        try:
            # Check all system health
            await health_checker.check_all_services()
            
            # Check regional health
            for region in config.regions:
                await health_checker.check_region(region)
            
            await asyncio.sleep(config.health_check_interval)
            
        except Exception as e:
            logger.error(f"❌ Error in health check: {e}")
            await asyncio.sleep(60)


async def calculate_regional_health_score(region: str) -> float:
    """Calculate health score for a region"""
    try:
        # Get recent metrics for the region
        region_metrics = await regional_aggregator.get_region_metrics(region)
        
        if not region_metrics:
            return 0.0
        
        # Calculate health score based on various factors
        factors = {
            "latency": calculate_latency_score(region_metrics.get("latency", {})),
            "availability": calculate_availability_score(region_metrics.get("availability", {})),
            "errors": calculate_error_score(region_metrics.get("errors", {})),
            "throughput": calculate_throughput_score(region_metrics.get("throughput", {}))
        }
        
        # Weighted average
        weights = {"latency": 0.3, "availability": 0.4, "errors": 0.2, "throughput": 0.1}
        
        health_score = sum(factors[factor] * weights[factor] for factor in factors)
        
        return max(0.0, min(1.0, health_score))
        
    except Exception as e:
        logger.error(f"Error calculating health score for {region}: {e}")
        return 0.0


def calculate_latency_score(latency_data: Dict) -> float:
    """Calculate latency health score"""
    if not latency_data:
        return 0.5
    
    p95_latency = latency_data.get("p95", 1000)
    
    if p95_latency < 50:
        return 1.0
    elif p95_latency < 100:
        return 0.8
    elif p95_latency < 200:
        return 0.6
    elif p95_latency < 500:
        return 0.4
    else:
        return 0.2


def calculate_availability_score(availability_data: Dict) -> float:
    """Calculate availability health score"""
    if not availability_data:
        return 0.5
    
    uptime = availability_data.get("uptime", 95.0)
    
    if uptime >= 99.9:
        return 1.0
    elif uptime >= 99.5:
        return 0.8
    elif uptime >= 99.0:
        return 0.6
    elif uptime >= 95.0:
        return 0.4
    else:
        return 0.2


def calculate_error_score(error_data: Dict) -> float:
    """Calculate error rate health score"""
    if not error_data:
        return 0.5
    
    error_rate = error_data.get("rate", 5.0)
    
    if error_rate < 0.1:
        return 1.0
    elif error_rate < 1.0:
        return 0.8
    elif error_rate < 2.0:
        return 0.6
    elif error_rate < 5.0:
        return 0.4
    else:
        return 0.2


def calculate_throughput_score(throughput_data: Dict) -> float:
    """Calculate throughput health score"""
    if not throughput_data:
        return 0.5
    
    current = throughput_data.get("current", 0)
    capacity = throughput_data.get("capacity", 1)
    
    utilization = current / capacity if capacity > 0 else 0
    
    if utilization < 0.5:
        return 1.0
    elif utilization < 0.7:
        return 0.8
    elif utilization < 0.85:
        return 0.6
    elif utilization < 0.95:
        return 0.4
    else:
        return 0.2


def signal_handler(signum, frame):
    """Handle shutdown signals"""
    logger.info(f"Received signal {signum}, shutting down...")
    sys.exit(0)


if __name__ == "__main__":
    # Register signal handlers
    signal.signal(signal.SIGINT, signal_handler)
    signal.signal(signal.SIGTERM, signal_handler)
    
    # Start the server
    uvicorn.run(
        "main:app",
        host="0.0.0.0",
        port=8080,
        reload=False,
        log_level=config.log_level.lower()
    )
"""
Sistema de logging para el Global Monitoring System
"""

import logging
import logging.handlers
import sys
from typing import Optional
from pathlib import Path
import structlog

from .config import MetricsCollectorConfig


def setup_logging(log_level: str = "INFO") -> structlog.BoundLogger:
    """
    Configurar sistema de logging estructurado
    """
    # Configurar nivel de logging
    numeric_level = getattr(logging, log_level.upper(), logging.INFO)
    
    # Configurar handlers
    handlers = []
    
    # Console handler
    console_handler = logging.StreamHandler(sys.stdout)
    console_formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    console_handler.setFormatter(console_formatter)
    handlers.append(console_handler)
    
    # File handler with rotation
    log_dir = Path("/logs")
    log_dir.mkdir(exist_ok=True)
    
    file_handler = logging.handlers.RotatingFileHandler(
        log_dir / "metrics_collector.log",
        maxBytes=50 * 1024 * 1024,  # 50MB
        backupCount=5
    )
    file_formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - %(filename)s:%(lineno)d - %(message)s'
    )
    file_handler.setFormatter(file_formatter)
    handlers.append(file_handler)
    
    # Error file handler
    error_handler = logging.handlers.RotatingFileHandler(
        log_dir / "metrics_collector_errors.log",
        maxBytes=10 * 1024 * 1024,  # 10MB
        backupCount=3
    )
    error_handler.setLevel(logging.ERROR)
    error_handler.setFormatter(file_formatter)
    handlers.append(error_handler)
    
    # Configurar root logger
    root_logger = logging.getLogger()
    root_logger.setLevel(numeric_level)
    root_logger.handlers = handlers
    
    # Configurar structlog para logging estructurado
    structlog.configure(
        processors=[
            structlog.stdlib.filter_by_level,
            structlog.stdlib.add_logger_name,
            structlog.stdlib.add_log_level,
            structlog.stdlib.PositionalArgumentsFormatter(),
            structlog.processors.TimeStamper(fmt="iso"),
            structlog.processors.StackInfoRenderer(),
            structlog.processors.format_exc_info,
            structlog.processors.UnicodeDecoder(),
            structlog.processors.JSONRenderer()
        ],
        context_class=dict,
        logger_factory=structlog.stdlib.LoggerFactory(),
        wrapper_class=structlog.stdlib.BoundLogger,
        cache_logger_on_first_use=True,
    )
    
    # Crear logger para el módulo
    logger = structlog.get_logger("metrics_collector")
    
    # Log inicial
    logger.info(
        "Logging system initialized",
        log_level=log_level,
        handlers=len(handlers),
        log_dir=str(log_dir)
    )
    
    return logger


class MetricsLogger:
    """Logger especializado para métricas y alertas"""
    
    def __init__(self, logger: structlog.BoundLogger):
        self.logger = logger
    
    def log_metric_collected(self, metric_name: str, value: float, labels: dict):
        """Log cuando se recolecta una métrica"""
        self.logger.info(
            "metric_collected",
            metric_name=metric_name,
            value=value,
            labels=labels,
            event_type="metric_collection"
        )
    
    def log_alert(self, alert_type: str, severity: str, message: str, details: dict):
        """Log cuando se genera una alerta"""
        self.logger.warning(
            "alert_generated",
            alert_type=alert_type,
            severity=severity,
            message=message,
            details=details,
            event_type="alert"
        )
    
    def log_anomaly_detected(self, metric_name: str, value: float, expected: float, confidence: float):
        """Log cuando se detecta una anomalía"""
        self.logger.warning(
            "anomaly_detected",
            metric_name=metric_name,
            value=value,
            expected=expected,
            confidence=confidence,
            event_type="anomaly_detection"
        )
    
    def log_region_health(self, region: str, health_score: float, issues: list):
        """Log del estado de salud regional"""
        self.logger.info(
            "region_health_check",
            region=region,
            health_score=health_score,
            issues=issues,
            event_type="health_check"
        )
    
    def log_performance_metric(self, operation: str, duration: float, success: bool, details: dict = None):
        """Log de métricas de rendimiento"""
        level = "info" if success else "warning"
        getattr(self.logger, level)(
            "performance_metric",
            operation=operation,
            duration=duration,
            success=success,
            details=details or {},
            event_type="performance"
        )
    
    def log_data_sync(self, source_region: str, target_region: str, records_synced: int, duration: float):
        """Log de sincronización de datos entre regiones"""
        self.logger.info(
            "data_sync",
            source_region=source_region,
            target_region=target_region,
            records_synced=records_synced,
            duration=duration,
            event_type="data_sync"
        )
    
    def log_ml_prediction(self, model_name: str, prediction: dict, confidence: float):
        """Log de predicciones de ML"""
        self.logger.info(
            "ml_prediction",
            model_name=model_name,
            prediction=prediction,
            confidence=confidence,
            event_type="ml_prediction"
        )


class AlertLogger:
    """Logger especializado para alertas y escalamiento"""
    
    def __init__(self, logger: structlog.BoundLogger):
        self.logger = logger
    
    def log_escalation_triggered(self, alert_id: str, severity: str, target_team: str, reason: str):
        """Log cuando se dispara escalamiento"""
        self.logger.warning(
            "escalation_triggered",
            alert_id=alert_id,
            severity=severity,
            target_team=target_team,
            reason=reason,
            event_type="escalation"
        )
    
    def log_oncall_notification(self, oncall_person: str, alert_type: str, method: str):
        """Log de notificaciones al equipo on-call"""
        self.logger.info(
            "oncall_notification",
            oncall_person=oncall_person,
            alert_type=alert_type,
            method=method,
            event_type="oncall_notification"
        )
    
    def log_sla_violation(self, service: str, sla_metric: str, current_value: float, threshold: float):
        """Log de violaciones de SLA"""
        self.logger.critical(
            "sla_violation",
            service=service,
            sla_metric=sla_metric,
            current_value=current_value,
            threshold=threshold,
            event_type="sla_violation"
        )


class PerformanceLogger:
    """Logger especializado para métricas de rendimiento"""
    
    def __init__(self, logger: structlog.BoundLogger):
        self.logger = logger
    
    def log_collection_performance(self, collector_name: str, metrics_collected: int, duration: float):
        """Log del rendimiento de recolección"""
        self.logger.info(
            "collection_performance",
            collector_name=collector_name,
            metrics_collected=metrics_collected,
            duration=duration,
            metrics_per_second=metrics_collected / duration if duration > 0 else 0,
            event_type="collection_performance"
        )
    
    def log_aggregation_performance(self, aggregation_type: str, regions_processed: int, duration: float):
        """Log del rendimiento de agregación"""
        self.logger.info(
            "aggregation_performance",
            aggregation_type=aggregation_type,
            regions_processed=regions_processed,
            duration=duration,
            regions_per_second=regions_processed / duration if duration > 0 else 0,
            event_type="aggregation_performance"
        )
    
    def log_api_performance(self, endpoint: str, method: str, response_time: float, status_code: int):
        """Log del rendimiento de API"""
        level = "info" if status_code < 400 else "warning" if status_code < 500 else "error"
        getattr(self.logger, level)(
            "api_performance",
            endpoint=endpoint,
            method=method,
            response_time=response_time,
            status_code=status_code,
            event_type="api_performance"
        )


# Instancias globales de loggers especializados
_global_logger = None
_metrics_logger = None
_alert_logger = None
_performance_logger = None


def get_metrics_logger() -> MetricsLogger:
    """Obtener logger de métricas"""
    global _metrics_logger
    if _metrics_logger is None:
        from .config import MetricsCollectorConfig
        config = MetricsCollectorConfig()
        base_logger = setup_logging(config.log_level)
        _metrics_logger = MetricsLogger(base_logger)
    return _metrics_logger


def get_alert_logger() -> AlertLogger:
    """Obtener logger de alertas"""
    global _alert_logger
    if _alert_logger is None:
        from .config import MetricsCollectorConfig
        config = MetricsCollectorConfig()
        base_logger = setup_logging(config.log_level)
        _alert_logger = AlertLogger(base_logger)
    return _alert_logger


def get_performance_logger() -> PerformanceLogger:
    """Obtener logger de rendimiento"""
    global _performance_logger
    if _performance_logger is None:
        from .config import MetricsCollectorConfig
        config = MetricsCollectorConfig()
        base_logger = setup_logging(config.log_level)
        _performance_logger = PerformanceLogger(base_logger)
    return _performance_logger
-- Migration: create_anomaly_dashboard_views
-- Created at: 1762130676

-- Vistas útiles para dashboard y reportes

-- Vista de resumen de anomalías por día
CREATE OR REPLACE VIEW anomaly_daily_summary AS
SELECT 
    DATE(created_at) as date,
    anomaly_type,
    severity,
    COUNT(*) as anomaly_count,
    AVG(score) as avg_score,
    COUNT(CASE WHEN resolved = true THEN 1 END) as resolved_count
FROM anomaly_results
GROUP BY DATE(created_at), anomaly_type, severity
ORDER BY date DESC, anomaly_count DESC;

-- Vista de métricas de alertas ML
CREATE OR REPLACE VIEW ml_alerts_metrics AS
SELECT 
    DATE(created_at) as date,
    severity,
    COUNT(*) as total_alerts,
    COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved_alerts,
    COUNT(CASE WHEN auto_resolved = true THEN 1 END) as auto_resolved_alerts,
    COUNT(CASE WHEN escalated_at IS NOT NULL THEN 1 END) as escalated_alerts,
    AVG(EXTRACT(EPOCH FROM (COALESCE(resolved_at, NOW()) - created_at)) / 60) as avg_resolution_minutes
FROM ml_alerts
GROUP BY DATE(created_at), severity
ORDER BY date DESC, severity;

-- Vista de performance del modelo ML
CREATE OR REPLACE VIEW ml_model_performance AS
SELECT 
    model_name,
    model_version,
    metric_type,
    calculation_period,
    AVG(metric_value) as avg_value,
    MIN(metric_value) as min_value,
    MAX(metric_value) as max_value,
    COUNT(*) as measurement_count,
    MAX(measurement_timestamp) as last_measurement
FROM ml_model_metrics
WHERE measurement_timestamp >= NOW() - INTERVAL '30 days'
GROUP BY model_name, model_version, metric_type, calculation_period
ORDER BY last_measurement DESC;

-- Vista de dashboard principal con métricas consolidadas
CREATE OR REPLACE VIEW anomaly_dashboard_summary AS
SELECT 
    'anomalies' as metric_type,
    COUNT(*) as total_count,
    COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_count,
    COUNT(CASE WHEN severity = 'high' THEN 1 END) as high_count,
    COUNT(CASE WHEN severity = 'medium' THEN 1 END) as medium_count,
    COUNT(CASE WHEN severity = 'low' THEN 1 END) as low_count,
    COUNT(CASE WHEN resolved = true THEN 1 END) as resolved_count,
    ROUND(COUNT(CASE WHEN resolved = true THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0), 2) as resolution_rate,
    AVG(score) as avg_anomaly_score,
    MAX(score) as max_anomaly_score,
    MIN(created_at) as earliest_detection,
    MAX(created_at) as latest_detection
FROM anomaly_results
WHERE created_at >= NOW() - INTERVAL '24 hours'

UNION ALL

SELECT 
    'alerts' as metric_type,
    COUNT(*) as total_count,
    COUNT(CASE WHEN severity = 'critical' THEN 1 END) as critical_count,
    COUNT(CASE WHEN severity = 'high' THEN 1 END) as high_count,
    COUNT(CASE WHEN severity = 'medium' THEN 1 END) as medium_count,
    COUNT(CASE WHEN severity = 'low' THEN 1 END) as low_count,
    COUNT(CASE WHEN status = 'resolved' THEN 1 END) as resolved_count,
    ROUND(COUNT(CASE WHEN status = 'resolved' THEN 1 END) * 100.0 / NULLIF(COUNT(*), 0), 2) as resolution_rate,
    0.0 as avg_anomaly_score,
    0.0 as max_anomaly_score,
    MIN(created_at) as earliest_detection,
    MAX(created_at) as latest_detection
FROM ml_alerts
WHERE created_at >= NOW() - INTERVAL '24 hours';;
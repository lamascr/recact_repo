-- Migration: anomaly_detection_ml_system_complete
-- Created at: 1762130625

-- Tablas para Sistema de Detección de Anomalías ML
-- Creado: 2025-11-03

-- Tabla principal de resultados de anomalías
CREATE TABLE IF NOT EXISTS anomaly_results (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    anomaly_type VARCHAR(100) NOT NULL,
    anomaly_data JSONB NOT NULL,
    score DECIMAL(5,4) NOT NULL,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    alert_processed BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de alertas generadas por ML
CREATE TABLE IF NOT EXISTS ml_alerts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    anomaly_id UUID REFERENCES anomaly_results(id) ON DELETE CASCADE,
    alert_title VARCHAR(255) NOT NULL,
    alert_description TEXT,
    anomaly_type VARCHAR(100) NOT NULL,
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    priority VARCHAR(20) NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'critical', 'emergency')),
    status VARCHAR(20) NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'escalated', 'closed')),
    assigned_to VARCHAR(100),
    escalation_level INTEGER DEFAULT 1,
    estimated_response_time INTEGER, -- minutos
    suggested_actions TEXT[],
    related_entities JSONB,
    assigned_at TIMESTAMP WITH TIME ZONE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    escalated_at TIMESTAMP WITH TIME ZONE,
    escalation_reason TEXT,
    resolution_method VARCHAR(50),
    auto_resolved BOOLEAN DEFAULT FALSE,
    resolution_notes TEXT,
    accuracy_verified BOOLEAN,
    alert_metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Configuración de reglas para alertas ML
CREATE TABLE IF NOT EXISTS ml_alert_configuration (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    configuration_name VARCHAR(100) NOT NULL UNIQUE,
    alert_rules JSONB NOT NULL,
    version VARCHAR(20) DEFAULT '1.0',
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Métricas de performance del modelo ML
CREATE TABLE IF NOT EXISTS ml_model_metrics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    model_name VARCHAR(100) NOT NULL,
    model_version VARCHAR(20) NOT NULL,
    metric_type VARCHAR(50) NOT NULL,
    metric_value DECIMAL(10,4) NOT NULL,
    calculation_period VARCHAR(20) NOT NULL, -- hourly, daily, weekly
    measurement_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Historial de predicciones ML
CREATE TABLE IF NOT EXISTS ml_predictions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    prediction_type VARCHAR(100) NOT NULL,
    input_data JSONB NOT NULL,
    predicted_value JSONB NOT NULL,
    confidence_score DECIMAL(5,4) NOT NULL,
    prediction_horizon_hours INTEGER NOT NULL,
    actual_value JSONB, -- Para validación posterior
    accuracy_calculated BOOLEAN DEFAULT FALSE,
    prediction_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    validation_timestamp TIMESTAMP WITH TIME ZONE,
    model_version VARCHAR(20) NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Umbrales de detección personalizados
CREATE TABLE IF NOT EXISTS ml_detection_thresholds (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    anomaly_type VARCHAR(100) NOT NULL,
    detection_method VARCHAR(50) NOT NULL, -- isolation_forest, statistical, temporal
    threshold_value DECIMAL(5,4) NOT NULL,
    threshold_type VARCHAR(20) NOT NULL CHECK (threshold_type IN ('score', 'percentage', 'count')),
    confidence_level DECIMAL(5,4) DEFAULT 0.95,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Datos históricos para entrenamiento de modelos
CREATE TABLE IF NOT EXISTS ml_training_data (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    data_type VARCHAR(50) NOT NULL, -- inventory, iot, behavior, stock
    feature_vector JSONB NOT NULL,
    label VARCHAR(50), -- normal, anomaly
    source_table VARCHAR(100),
    source_record_id UUID,
    preprocessing_applied JSONB,
    quality_score DECIMAL(3,2), -- 0.00 a 1.00
    is_training_ready BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Resultados de validación de anomalías
CREATE TABLE IF NOT EXISTS anomaly_validations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    anomaly_id UUID REFERENCES anomaly_results(id) ON DELETE CASCADE,
    validator_id UUID,
    validation_result VARCHAR(20) NOT NULL CHECK (validation_result IN ('true_positive', 'false_positive', 'true_negative', 'false_negative')),
    confidence_in_validation DECIMAL(3,2),
    validation_notes TEXT,
    validation_timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Configuración de notificaciones para alertas ML
CREATE TABLE IF NOT EXISTS ml_notification_settings (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    alert_severity VARCHAR(20) NOT NULL,
    notification_channels TEXT[] NOT NULL, -- email, sms, push, webhook
    recipients JSONB NOT NULL, -- array de destinatarios por canal
    escalation_rules JSONB,
    quiet_hours JSONB, -- configuración de horas silenciosas
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para optimización de consultas
CREATE INDEX IF NOT EXISTS idx_anomaly_results_type ON anomaly_results(anomaly_type);
CREATE INDEX IF NOT EXISTS idx_anomaly_results_score ON anomaly_results(score DESC);
CREATE INDEX IF NOT EXISTS idx_anomaly_results_created_at ON anomaly_results(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_anomaly_results_resolved ON anomaly_results(resolved);

CREATE INDEX IF NOT EXISTS idx_ml_alerts_status ON ml_alerts(status);
CREATE INDEX IF NOT EXISTS idx_ml_alerts_severity ON ml_alerts(severity);
CREATE INDEX IF NOT EXISTS idx_ml_alerts_priority ON ml_alerts(priority);
CREATE INDEX IF NOT EXISTS idx_ml_alerts_created_at ON ml_alerts(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_ml_alerts_assigned_to ON ml_alerts(assigned_to);

CREATE INDEX IF NOT EXISTS idx_ml_model_metrics_model ON ml_model_metrics(model_name, model_version);
CREATE INDEX IF NOT EXISTS idx_ml_model_metrics_timestamp ON ml_model_metrics(measurement_timestamp DESC);

CREATE INDEX IF NOT EXISTS idx_ml_predictions_type ON ml_predictions(prediction_type);
CREATE INDEX IF NOT EXISTS idx_ml_predictions_timestamp ON ml_predictions(prediction_timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_ml_predictions_confidence ON ml_predictions(confidence_score DESC);

-- Función para actualizar timestamp de actualización
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para actualizar updated_at
DROP TRIGGER IF EXISTS update_anomaly_results_updated_at ON anomaly_results;
CREATE TRIGGER update_anomaly_results_updated_at 
    BEFORE UPDATE ON anomaly_results 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ml_alerts_updated_at ON ml_alerts;
CREATE TRIGGER update_ml_alerts_updated_at 
    BEFORE UPDATE ON ml_alerts 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Función para calcular métricas de performance automáticamente
CREATE OR REPLACE FUNCTION calculate_ml_performance_metrics()
RETURNS TRIGGER AS $$
BEGIN
    -- Insertar métricas cuando se resuelva una alerta
    IF NEW.status = 'resolved' AND OLD.status != 'resolved' THEN
        INSERT INTO ml_model_metrics (
            model_name,
            model_version,
            metric_type,
            metric_value,
            calculation_period,
            measurement_timestamp,
            metadata
        ) VALUES (
            'anomaly_detection_ml',
            '1.0.0',
            'alert_resolution_time',
            EXTRACT(EPOCH FROM (NEW.resolved_at - NEW.created_at)) / 60, -- minutos
            'daily',
            NOW(),
            json_build_object('alert_id', NEW.id, 'severity', NEW.severity)
        );
    END IF;
    
    RETURN NEW;
END;
$$ language 'plpgsql';

DROP TRIGGER IF EXISTS calculate_ml_performance_metrics_trigger ON ml_alerts;
CREATE TRIGGER calculate_ml_performance_metrics_trigger
    AFTER UPDATE ON ml_alerts
    FOR EACH ROW EXECUTE FUNCTION calculate_ml_performance_metrics();

-- Función para limpieza automática de datos antiguos
CREATE OR REPLACE FUNCTION cleanup_old_anomaly_data()
RETURNS void AS $$
BEGIN
    -- Eliminar resultados de anomalías resueltas de más de 90 días
    DELETE FROM anomaly_results 
    WHERE resolved = true 
    AND resolved_at < NOW() - INTERVAL '90 days';
    
    -- Eliminar predicciones de más de 30 días si no tienen validación
    DELETE FROM ml_predictions 
    WHERE prediction_timestamp < NOW() - INTERVAL '30 days' 
    AND accuracy_calculated = false;
    
    -- Eliminar datos de entrenamiento de baja calidad de más de 180 días
    DELETE FROM ml_training_data 
    WHERE created_at < NOW() - INTERVAL '180 days' 
    AND quality_score < 0.7;
    
    -- Limpiar logs de alertas resueltas de más de 365 días
    DELETE FROM ml_alerts 
    WHERE status = 'resolved' 
    AND resolved_at < NOW() - INTERVAL '365 days';
END;
$$ language 'plpgsql';

-- Insertar configuración por defecto
INSERT INTO ml_alert_configuration (configuration_name, alert_rules) VALUES (
    'default_ml_config',
    json_build_object(
        'auto_escalation', json_build_object(
            'enabled', true,
            'levels', 3,
            'time_thresholds', json_build_object('level1', 60, 'level2', 120, 'level3', 240)
        ),
        'severity_thresholds', json_build_object(
            'critical', 0.9,
            'high', 0.7,
            'medium', 0.5,
            'low', 0.3
        ),
        'notification_rules', json_build_object(
            'email', true,
            'sms', true,
            'push', true,
            'webhook', false
        )
    )
) ON CONFLICT (configuration_name) DO NOTHING;

-- Insertar umbrales por defecto para diferentes tipos de anomalías
INSERT INTO ml_detection_thresholds (anomaly_type, detection_method, threshold_value, threshold_type) VALUES
('inventory_anomaly', 'isolation_forest', 0.6, 'score'),
('iot_outlier', 'statistical', 2.0, 'score'),
('iot_outlier', 'temporal', 0.5, 'score'),
('behavior_anomaly', 'behavioral', 0.7, 'score'),
('trend_anomaly', 'trend_analysis', 0.1, 'score'),
('velocity_anomaly', 'velocity_analysis', 0.8, 'score')
ON CONFLICT DO NOTHING;

-- Insertar configuración de notificaciones por defecto
INSERT INTO ml_notification_settings (alert_severity, notification_channels, recipients) VALUES
('critical', ARRAY['email', 'sms', 'push'], json_build_object(
    'email', json_build_array('admin@empresa.com', 'gerencia@empresa.com'),
    'sms', json_build_array('+1234567890'),
    'push', json_build_array('admin_user_id')
)),
('high', ARRAY['email', 'push'], json_build_object(
    'email', json_build_array('equipo@empresa.com'),
    'push', json_build_array('team_lead_id')
)),
('medium', ARRAY['email'], json_build_object(
    'email', json_build_array('notificaciones@empresa.com')
)),
('low', ARRAY['push'], json_build_object(
    'push', json_build_array('system_notification_id')
))
ON CONFLICT DO NOTHING;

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

-- Comentarios para documentación
COMMENT ON TABLE anomaly_results IS 'Resultados de detección de anomalías por algoritmos ML';
COMMENT ON TABLE ml_alerts IS 'Alertas generadas automáticamente basadas en anomalías detectadas';
COMMENT ON TABLE ml_model_metrics IS 'Métricas de performance y accuracy de los modelos ML';
COMMENT ON TABLE ml_predictions IS 'Predicciones futuras realizadas por modelos ML';
COMMENT ON TABLE ml_training_data IS 'Datos históricos usados para entrenar modelos ML';
COMMENT ON TABLE anomaly_validations IS 'Validaciones manuales de resultados de anomalías por expertos';;
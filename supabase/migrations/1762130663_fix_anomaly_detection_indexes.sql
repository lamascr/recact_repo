-- Migration: fix_anomaly_detection_indexes
-- Created at: 1762130663

-- Corregir índices para la tabla ml_predictions existente
-- Eliminar índices incorrectos
DROP INDEX IF EXISTS idx_ml_predictions_timestamp;
DROP INDEX IF EXISTS idx_ml_predictions_confidence;

-- Crear índices con nombres de columnas correctos
CREATE INDEX IF NOT EXISTS idx_ml_predictions_date ON ml_predictions(prediction_date DESC);
CREATE INDEX IF NOT EXISTS idx_ml_predictions_confidence_score ON ml_predictions(confidence_score DESC);

-- Función para actualizar timestamp de actualización
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Crear triggers para actualizar updated_at
DROP TRIGGER IF EXISTS update_anomaly_results_updated_at ON anomaly_results;
CREATE TRIGGER update_anomaly_results_updated_at 
    BEFORE UPDATE ON anomaly_results 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

DROP TRIGGER IF EXISTS update_ml_alerts_updated_at ON ml_alerts;
CREATE TRIGGER update_ml_alerts_updated_at 
    BEFORE UPDATE ON ml_alerts 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Insertar configuración por defecto si no existe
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
ON CONFLICT DO NOTHING;;
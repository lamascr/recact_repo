-- Script de inicialización con datos de ejemplo para el sistema ML
-- Ejecutar después de crear las tablas

-- Insertar datos de ejemplo en anomaly_results
INSERT INTO anomaly_results (anomaly_type, anomaly_data, score, severity) VALUES
('inventory_anomaly', '{"product_id": "prod_001", "expected_quantity": 100, "actual_quantity": 250}', 0.85, 'high'),
('iot_outlier', '{"device_id": "sensor_001", "value": 85.7, "normal_range": [20, 30]}', 0.92, 'critical'),
('behavior_anomaly', '{"user_id": "user_123", "action_count": 150, "normal_range": [10, 30]}', 0.78, 'medium'),
('trend_anomaly', '{"product_id": "prod_002", "trend_slope": 0.15, "expected_slope": 0.02}', 0.88, 'high'),
('inventory_anomaly', '{"product_id": "prod_003", "movement_frequency": 45, "normal_frequency": 5}', 0.95, 'critical'),
('iot_outlier', '{"device_id": "sensor_002", "value": -5.2, "normal_range": [15, 25]}', 0.73, 'medium'),
('behavior_anomaly', '{"user_id": "user_456", "access_time": "02:30", "normal_hours": [9, 18]}', 0.65, 'low'),
('trend_anomaly', '{"product_id": "prod_004", "velocity": 25.5, "normal_velocity": 3.2}', 0.91, 'high'),
('inventory_anomaly', '{"product_id": "prod_005", "discrepancy": 180, "threshold": 50}', 0.82, 'high'),
('iot_outlier', '{"device_id": "sensor_003", "reading": 150.8, "expected_max": 50}', 0.97, 'critical'),
('behavior_anomaly', '{"user_id": "user_789", "bulk_operations": 8, "normal_max": 1}', 0.86, 'high'),
('trend_anomaly', '{"product_id": "prod_006", "seasonal_deviation": 0.35, "tolerance": 0.1}', 0.74, 'medium');

-- Insertar datos de ejemplo en ml_alerts
INSERT INTO ml_alerts (anomaly_id, alert_title, alert_description, anomaly_type, severity, priority, status, assigned_to, suggested_actions) 
SELECT 
    a.id,
    CASE 
        WHEN a.anomaly_type = 'inventory_anomaly' THEN 'Anomalía Detectada en Inventario'
        WHEN a.anomaly_type = 'iot_outlier' THEN 'Outlier en Dispositivo IoT'
        WHEN a.anomaly_type = 'behavior_anomaly' THEN 'Patrón de Comportamiento Anómalo'
        WHEN a.anomaly_type = 'trend_anomaly' THEN 'Tendencia Anómala en Stock'
    END,
    'Sistema ML detectó comportamiento anómalo con score ' || a.score::text || '. Revisión requerida.',
    a.anomaly_type,
    a.severity,
    CASE 
        WHEN a.severity = 'critical' THEN 'critical'
        WHEN a.severity = 'high' THEN 'high'
        WHEN a.severity = 'medium' THEN 'medium'
        ELSE 'low'
    END,
    CASE 
        WHEN a.severity = 'critical' THEN 'open'
        WHEN a.severity = 'high' THEN 'open'
        WHEN a.severity = 'medium' THEN 'in_progress'
        ELSE 'resolved'
    END,
    CASE 
        WHEN a.severity = 'critical' THEN 'on_call_engineer'
        WHEN a.severity = 'high' THEN 'senior_engineer'
        WHEN a.severity = 'medium' THEN 'team_lead'
        ELSE 'support_agent'
    END,
    CASE 
        WHEN a.anomaly_type = 'inventory_anomaly' THEN ARRAY['Verificar stock físico', 'Revisar transacciones recientes', 'Contactar proveedor']
        WHEN a.anomaly_type = 'iot_outlier' THEN ARRAY['Verificar calibración del sensor', 'Revisar conectividad', 'Revisar logs del dispositivo']
        WHEN a.anomaly_type = 'behavior_anomaly' THEN ARRAY['Revisar logs de usuario', 'Verificar permisos', 'Contactar usuario']
        WHEN a.anomaly_type = 'trend_anomaly' THEN ARRAY['Analizar patrón temporal', 'Verificar eventos externos', 'Actualizar pronóstico']
    END
FROM anomaly_results a 
WHERE a.score > 0.7;

-- Marcar algunas alertas como resueltas para demos
UPDATE ml_alerts 
SET 
    status = 'resolved',
    resolved_at = NOW() - INTERVAL '2 hours',
    resolution_method = 'manual',
    resolution_notes = 'Anomalía investigada y confirmada como actividad normal.'
WHERE severity = 'low' AND status != 'resolved';

-- Marcar algunas como escaladas
UPDATE ml_alerts 
SET 
    status = 'escalated',
    escalated_at = NOW() - INTERVAL '30 minutes',
    escalation_reason = 'Requiere atención de nivel superior'
WHERE severity = 'critical' AND escalation_level < 2;

-- Insertar métricas de ejemplo en ml_model_metrics
INSERT INTO ml_model_metrics (model_name, model_version, metric_type, metric_value, calculation_period, measurement_timestamp, metadata) VALUES
('anomaly_detection_ml', '1.0.0', 'detection_accuracy', 0.872, 'daily', NOW() - INTERVAL '1 day', '{"total_predictions": 1250, "correct_predictions": 1090}'),
('anomaly_detection_ml', '1.0.0', 'false_positive_rate', 0.085, 'daily', NOW() - INTERVAL '1 day', '{"false_positives": 89, "total_alerts": 1047}'),
('anomaly_detection_ml', '1.0.0', 'precision', 0.924, 'daily', NOW() - INTERVAL '1 day', '{"true_positives": 456, "predicted_positives": 494}'),
('anomaly_detection_ml', '1.0.0', 'recall', 0.831, 'daily', NOW() - INTERVAL '1 day', '{"true_positives": 456, "actual_positives": 549}'),
('anomaly_detection_ml', '1.0.0', 'f1_score', 0.875, 'daily', NOW() - INTERVAL '1 day', '{"precision": 0.924, "recall": 0.831}'),
('anomaly_detection_ml', '1.0.0', 'avg_response_time', 45.3, 'hourly', NOW() - INTERVAL '1 hour', '{"alerts_processed": 23, "total_time": 1042}'),
('anomaly_detection_ml', '1.0.0', 'model_uptime', 99.97, 'daily', NOW() - INTERVAL '1 day', '{"uptime_hours": 23.93, "downtime_minutes": 4.2}'),
('anomaly_detection_ml', '1.0.0', 'auto_resolution_rate', 0.412, 'daily', NOW() - INTERVAL '1 day', '{"auto_resolved": 156, "total_eligible": 378}');

-- Insertar predicciones de ejemplo en ml_predictions
INSERT INTO ml_predictions (prediction_type, input_data, predicted_value, confidence_score, prediction_horizon_hours, model_version, prediction_timestamp) VALUES
('inventory_shortage', '{"product_id": "prod_007", "current_stock": 15, "daily_usage": 8}', '{"predicted_shortage_date": "2025-11-05", "confidence_level": "high"}', 48, '1.0.0', NOW() - INTERVAL '2 hours'),
('sensor_failure', '{"device_id": "sensor_004", "recent_readings": [28.1, 28.3, 27.8, 28.2, 29.1], "degradation_trend": 0.15}', '{"failure_probability": 0.73, "predicted_failure_date": "2025-11-04"}', 24, '1.0.0', NOW() - INTERVAL '1 hour'),
('demand_surge', '{"product_id": "prod_008", "historical_pattern": "seasonal", "current_trend": 0.12}', '{"surge_expected": true, "surge_magnitude": "high", "start_date": "2025-11-06"}', 72, '1.0.0', NOW() - INTERVAL '3 hours'),
('security_risk', '{"user_id": "user_999", "behavior_score": 0.84, "access_pattern": "anomalous"}', '{"risk_level": "medium", "recommended_actions": ["review_access", "monitor_activity"]}', 6, '1.0.0', NOW() - INTERVAL '30 minutes'),
('maintenance_required', '{"asset_id": "valve_123", "operating_hours": 8750, "maintenance_interval": 8000}', '{"maintenance_due": true, "urgency": "high", "scheduled_date": "2025-11-07"}', 96, '1.0.0', NOW() - INTERVAL '4 hours');

-- Insertar umbrales personalizados adicionales
INSERT INTO ml_detection_thresholds (anomaly_type, detection_method, threshold_value, threshold_type, confidence_level) VALUES
('inventory_anomaly', 'statistical', 0.75, 'score', 0.95),
('iot_outlier', 'machine_learning', 0.80, 'score', 0.92),
('behavior_anomaly', 'pattern_recognition', 0.70, 'score', 0.90),
('trend_anomaly', 'time_series', 0.85, 'score', 0.88),
('security_anomaly', 'behavioral_analysis', 0.65, 'score', 0.93),
('performance_anomaly', 'threshold_based', 0.60, 'score', 0.87);

-- Insertar configuración de notificaciones adicional
INSERT INTO ml_notification_settings (alert_severity, notification_channels, recipients, escalation_rules) VALUES
('emergency', ARRAY['email', 'sms', 'push', 'webhook'], json_build_object(
    'email', json_build_array('ceo@empresa.com', 'cto@empresa.com'),
    'sms', json_build_array('+1234567890', '+0987654321'),
    'push', json_build_array('emergency_contacts'),
    'webhook', json_build_array('https://emergency-system.empresa.com/webhook')
), json_build_object(
    'immediate_escalation', true,
    'notification_frequency', 'immediate',
    'follow_up_interval', 300
)),
('low', ARRAY['push'], json_build_object(
    'push', json_build_array('system_notifications')
), json_build_object(
    'quiet_hours', json_build_object('start', '22:00', 'end', '08:00'),
    'weekend_escalation', false
));

-- Insertar validaciones de ejemplo
INSERT INTO anomaly_validations (anomaly_id, validation_result, confidence_in_validation, validation_notes) 
SELECT 
    a.id,
    CASE 
        WHEN a.severity = 'low' AND random() > 0.3 THEN 'true_positive'
        WHEN a.severity = 'medium' AND random() > 0.5 THEN 'false_positive'
        ELSE 'true_positive'
    END,
    CASE 
        WHEN a.severity = 'critical' THEN 0.95
        WHEN a.severity = 'high' THEN 0.87
        WHEN a.severity = 'medium' THEN 0.78
        ELSE 0.65
    END,
    'Validación automática basada en patrones históricos y contexto.'
FROM anomaly_results a 
WHERE a.created_at > NOW() - INTERVAL '24 hours';

-- Insertar datos de entrenamiento de ejemplo
INSERT INTO ml_training_data (data_type, feature_vector, label, source_table, quality_score, is_training_ready) VALUES
('inventory', '{"quantity": 150, "price": 25.50, "movements_per_day": 12, "category": "electronics"}', 'normal', 'inventory_movements', 0.92, true),
('iot', '{"temperature": 23.5, "humidity": 45.2, "pressure": 1013.2, "device_age_days": 120}', 'normal', 'iot_sensors_data', 0.88, true),
('behavior', '{"login_frequency": 8, "session_duration": 120, "actions_per_session": 25}', 'normal', 'user_activity_logs', 0.85, true),
('stock', '{"current_stock": 45, "daily_demand": 8, "lead_time": 14, "seasonal_factor": 1.2}', 'normal', 'inventory_stock', 0.90, true),
('inventory', '{"quantity": 350, "price": 25.50, "movements_per_day": 45, "category": "electronics"}', 'anomaly', 'inventory_movements', 0.94, true),
('iot', '{"temperature": 85.7, "humidity": 12.3, "pressure": 1200.5, "device_age_days": 120}', 'anomaly', 'iot_sensors_data', 0.91, true),
('behavior', '{"login_frequency": 150, "session_duration": 8, "actions_per_session": 200}', 'anomaly', 'user_activity_logs', 0.87, true),
('stock', '{"current_stock": 5, "daily_demand": 25, "lead_time": 14, "seasonal_factor": 1.2}', 'anomaly', 'inventory_stock', 0.89, true);

-- Verificar que los datos se insertaron correctamente
SELECT 'anomaly_results' as table_name, COUNT(*) as record_count FROM anomaly_results
UNION ALL
SELECT 'ml_alerts' as table_name, COUNT(*) as record_count FROM ml_alerts
UNION ALL
SELECT 'ml_model_metrics' as table_name, COUNT(*) as record_count FROM ml_model_metrics
UNION ALL
SELECT 'ml_predictions' as table_name, COUNT(*) as record_count FROM ml_predictions
UNION ALL
SELECT 'ml_detection_thresholds' as table_name, COUNT(*) as record_count FROM ml_detection_thresholds
UNION ALL
SELECT 'ml_notification_settings' as table_name, COUNT(*) as record_count FROM ml_notification_settings
UNION ALL
SELECT 'anomaly_validations' as table_name, COUNT(*) as record_count FROM anomaly_validations
UNION ALL
SELECT 'ml_training_data' as table_name, COUNT(*) as record_count FROM ml_training_data;
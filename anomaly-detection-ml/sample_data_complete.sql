-- Datos de muestra para Sistema de Detección de Anomalías ML
-- Creado: 2025-11-03

-- 1. Insertar resultados de anomalías de inventario
INSERT INTO anomaly_results (anomaly_type, anomaly_data, score, severity, resolved, alert_processed, created_at) VALUES
('inventory_anomaly', '{"product_id": "550e8400-e29b-41d4-a716-446655440001", "movement_type": "massive_outbound", "quantity": 150, "normal_average": 25}', 0.89, 'critical', false, true, NOW() - INTERVAL '2 hours'),
('inventory_anomaly', '{"product_id": "550e8400-e29b-41d4-a716-446655440002", "movement_type": "unexpected_inbound", "quantity": 80, "location": "warehouse_b"}', 0.72, 'high', false, true, NOW() - INTERVAL '4 hours'),
('iot_outlier', '{"device_id": "sensor_temp_001", "value": 85.3, "expected_range": [18, 25], "sensor_type": "temperature"}', 0.95, 'critical', false, true, NOW() - INTERVAL '1 hour'),
('iot_outlier', '{"device_id": "sensor_humidity_002", "value": 5.2, "expected_range": [40, 60], "sensor_type": "humidity"}', 0.78, 'high', false, true, NOW() - INTERVAL '3 hours'),
('behavior_anomaly', '{"user_id": "user_001", "action": "bulk_deletion", "frequency": 50, "normal_frequency": 2}', 0.82, 'high', true, true, NOW() - INTERVAL '6 hours'),
('trend_anomaly', '{"product_category": "valves", "sales_decline": 45, "expected_decline": 5, "period": "weekly"}', 0.67, 'medium', false, true, NOW() - INTERVAL '8 hours'),
('inventory_anomaly', '{"product_id": "550e8400-e29b-41d4-a716-446655440003", "movement_type": "negative_stock", "quantity": -20, "location": "warehouse_c"}', 0.74, 'high', false, true, NOW() - INTERVAL '12 hours'),
('velocity_anomaly', '{"device_id": "conveyor_001", "speed_variance": 300, "normal_variance": 20, "timestamp": "2025-11-03T08:00:00Z"}', 0.58, 'medium', false, false, NOW() - INTERVAL '1 day'),
('iot_outlier', '{"device_id": "sensor_vibration_003", "value": 12.8, "expected_range": [0, 3], "sensor_type": "vibration"}', 0.84, 'high', true, true, NOW() - INTERVAL '1 day 2 hours'),
('behavior_anomaly', '{"user_id": "user_002", "action": "unusual_login_pattern", "location": "external_ip", "frequency": 8}', 0.43, 'low', true, false, NOW() - INTERVAL '2 days'),
('trend_anomaly', '{"product_category": "fittings", "sales_spike": 200, "expected_change": 10, "period": "monthly"}', 0.61, 'medium', false, true, NOW() - INTERVAL '2 days 4 hours'),
('inventory_anomaly', '{"product_id": "550e8400-e29b-41d4-a716-446655440004", "movement_type": "cross_warehouse_transfer", "quantity": 60, "timestamp": "2025-11-03T06:30:00Z"}', 0.39, 'low', true, false, NOW() - INTERVAL '3 days');

-- 2. Insertar alertas ML basadas en las anomalías
INSERT INTO ml_alerts (anomaly_id, alert_title, alert_description, anomaly_type, severity, priority, status, escalation_level, suggested_actions, related_entities, created_at) 
SELECT 
    ar.id,
    CASE 
        WHEN ar.anomaly_type = 'inventory_anomaly' THEN 'Movimiento de Inventario Anómalo Detectado'
        WHEN ar.anomaly_type = 'iot_outlier' THEN 'Outlier de Sensor IoT Identificado'
        WHEN ar.anomaly_type = 'behavior_anomaly' THEN 'Patrón de Comportamiento Anómalo'
        WHEN ar.anomaly_type = 'trend_anomaly' THEN 'Tendencia Anómala en Stock'
        ELSE 'Anomalía de Velocidad Detectada'
    END,
    CASE 
        WHEN ar.severity = 'critical' THEN 'ANOMALÍA CRÍTICA: Requiere atención inmediata. ' || ar.anomaly_data::text
        WHEN ar.severity = 'high' THEN 'ANOMALÍA ALTA: Revisar en las próximas 2 horas. ' || ar.anomaly_data::text
        WHEN ar.severity = 'medium' THEN 'ANOMALÍA MEDIA: Monitorear tendencia. ' || ar.anomaly_data::text
        ELSE 'ANOMALÍA BAJA: Registrar para análisis. ' || ar.anomaly_data::text
    END,
    ar.anomaly_type,
    ar.severity,
    CASE 
        WHEN ar.severity = 'critical' THEN 'emergency'
        WHEN ar.severity = 'high' THEN 'high'
        WHEN ar.severity = 'medium' THEN 'medium'
        ELSE 'low'
    END,
    CASE WHEN ar.resolved THEN 'resolved' ELSE 'open' END,
    CASE 
        WHEN ar.score > 0.8 THEN 2
        WHEN ar.score > 0.6 THEN 1
        ELSE 0
    END,
    CASE ar.anomaly_type
        WHEN 'inventory_anomaly' THEN ARRAY['Verificar stock físico', 'Revisar movimientos recientes', 'Contactar proveedor']
        WHEN 'iot_outlier' THEN ARRAY['Verificar sensor', 'Revisar calibración', 'Inspeccionar equipo']
        WHEN 'behavior_anomaly' THEN ARRAY['Verificar usuario', 'Revisar permisos', 'Monitorear actividad']
        WHEN 'trend_anomaly' THEN ARRAY['Analizar ventas', 'Revisar marketing', 'Ajustar inventario']
        ELSE ARRAY['Verificar sistema', 'Monitorear rendimiento']
    END,
    ar.anomaly_data,
    ar.created_at
FROM anomaly_results ar
WHERE ar.created_at >= NOW() - INTERVAL '3 days';

-- 3. Insertar métricas de modelo ML
INSERT INTO ml_model_metrics (model_name, model_version, metric_type, metric_value, calculation_period, measurement_timestamp, metadata) VALUES
('isolation_forest_inventory', '1.0.0', 'precision', 0.89, 'daily', NOW() - INTERVAL '1 day', '{"true_positives": 45, "false_positives": 8, "dataset_size": 1200}'),
('isolation_forest_inventory', '1.0.0', 'recall', 0.92, 'daily', NOW() - INTERVAL '1 day', '{"true_positives": 45, "false_negatives": 12, "dataset_size": 1200}'),
('isolation_forest_inventory', '1.0.0', 'f1_score', 0.90, 'daily', NOW() - INTERVAL '1 day', '{"precision": 0.89, "recall": 0.92}'),
('iot_statistical_detector', '2.1.0', 'precision', 0.85, 'daily', NOW() - INTERVAL '1 day', '{"true_positives": 38, "false_positives": 7, "dataset_size": 800}'),
('iot_statistical_detector', '2.1.0', 'recall', 0.88, 'daily', NOW() - INTERVAL '1 day', '{"true_positives": 38, "false_negatives": 15, "dataset_size": 800}'),
('behavior_analysis', '1.5.0', 'precision', 0.76, 'daily', NOW() - INTERVAL '1 day', '{"true_positives": 28, "false_positives": 12, "dataset_size": 500}'),
('trend_analysis', '1.2.0', 'mse', 0.045, 'daily', NOW() - INTERVAL '1 day', '{"predictions_count": 156, "actual_count": 145}'),
('anomaly_detection_ml', '1.0.0', 'alert_resolution_time', 145.5, 'daily', NOW() - INTERVAL '12 hours', '{"total_alerts": 8, "resolved_alerts": 6}'),
('anomaly_detection_ml', '1.0.0', 'false_positive_rate', 0.08, 'daily', NOW() - INTERVAL '12 hours', '{"total_detections": 120, "false_positives": 9}'),
('anomaly_detection_ml', '1.0.0', 'detection_accuracy', 0.91, 'daily', NOW() - INTERVAL '12 hours', '{"correct_detections": 89, "total_detections": 98}');

-- 4. Insertar predicciones ML
INSERT INTO ml_predictions (prediction_type, input_data, predicted_value, confidence_score, prediction_horizon_hours, actual_value, accuracy_calculated, prediction_timestamp, model_version) VALUES
('inventory_demand', '{"product_id": "550e8400-e29b-41d4-a716-446655440001", "historical_days": 30}', '{"predicted_demand": 120, "confidence_interval": [100, 145]}', 0.87, 168, '{"actual_demand": 125}', true, NOW() - INTERVAL '7 days', '1.0.0'),
('iot_sensor_failure', '{"device_id": "sensor_temp_001", "operating_hours": 8760, "maintenance_history": "good"}', '{"failure_probability": 0.15, "expected_failure_date": "2025-12-15"}', 0.82, 720, NULL, false, NOW() - INTERVAL '5 days', '2.1.0'),
('stock_trend', '{"category": "valves", "seasonal_factor": 0.8}', '{"trend_direction": "declining", "decline_rate": 0.12}', 0.78, 336, NULL, false, NOW() - INTERVAL '3 days', '1.2.0'),
('user_behavior', '{"user_id": "user_003", "activity_pattern": "standard"}', '{"suspicious_activity_probability": 0.08, "risk_score": 0.23}', 0.74, 24, '{"actual_behavior": "normal"}', true, NOW() - INTERVAL '2 days', '1.5.0'),
('inventory_restock', '{"product_id": "550e8400-e29b-41d4-a716-446655440002", "current_stock": 45}', '{"recommended_restock_quantity": 200, "restock_urgency": "high"}', 0.89, 48, NULL, false, NOW() - INTERVAL '1 day', '1.0.0');

-- 5. Insertar datos de entrenamiento
INSERT INTO ml_training_data (data_type, feature_vector, label, source_table, quality_score, is_training_ready, created_at) VALUES
('inventory', '{"movement_volume": 25, "time_of_day": 14, "day_of_week": 3, "product_category": "valves"}', 'normal', 'inventory_movements', 0.92, true, NOW() - INTERVAL '10 days'),
('inventory', '{"movement_volume": 150, "time_of_day": 23, "day_of_week": 1, "product_category": "fittings"}', 'anomaly', 'inventory_movements', 0.88, true, NOW() - INTERVAL '8 days'),
('iot', '{"temperature": 23.5, "humidity": 45, "vibration": 1.2, "device_age_days": 120}', 'normal', 'iot_sensor_data', 0.95, true, NOW() - INTERVAL '7 days'),
('iot', '{"temperature": 85.3, "humidity": 15, "vibration": 12.8, "device_age_days": 890}', 'anomaly', 'iot_sensor_data', 0.91, true, NOW() - INTERVAL '5 days'),
('behavior', '{"login_frequency": 8, "actions_per_session": 25, "access_locations": 3, "privilege_level": "standard"}', 'normal', 'user_activity_logs', 0.87, true, NOW() - INTERVAL '6 days'),
('behavior', '{"login_frequency": 50, "actions_per_session": 150, "access_locations": 15, "privilege_level": "standard"}', 'anomaly', 'user_activity_logs', 0.93, true, NOW() - INTERVAL '4 days'),
('stock', '{"sales_velocity": 2.5, "inventory_turnover": 4.2, "seasonal_factor": 0.8}', 'normal', 'stock_metrics', 0.89, true, NOW() - INTERVAL '9 days'),
('stock', '{"sales_velocity": -1.2, "inventory_turnover": 8.9, "seasonal_factor": 0.3}', 'anomaly', 'stock_metrics', 0.86, true, NOW() - INTERVAL '6 days');

-- 6. Actualizar algunas alertas como resueltas con notas
UPDATE ml_alerts 
SET 
    status = 'resolved',
    resolved_at = NOW() - INTERVAL '2 hours',
    resolution_notes = 'Verificado manualmente. Movimiento autorizado por supervisor.',
    auto_resolved = false
WHERE severity = 'low' 
AND created_at >= NOW() - INTERVAL '3 days';

UPDATE ml_alerts 
SET 
    status = 'in_progress',
    assigned_to = 'system_admin',
    assigned_at = NOW() - INTERVAL '30 minutes'
WHERE severity = 'high' 
AND status = 'open'
LIMIT 2;

-- 7. Simular escalada automática
UPDATE ml_alerts 
SET 
    status = 'escalated',
    escalated_at = NOW() - INTERVAL '1 hour',
    escalation_reason = 'No resuelto después de 2 horas',
    escalation_level = 2
WHERE severity = 'critical' 
AND created_at >= NOW() - INTERVAL '3 hours'
AND status = 'open';

-- 8. Actualizar algunas anomalías como resueltas
UPDATE anomaly_results 
SET 
    resolved = true,
    resolved_at = NOW() - INTERVAL '4 hours'
WHERE severity = 'low' 
AND created_at >= NOW() - INTERVAL '2 days';
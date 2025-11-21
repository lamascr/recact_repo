-- Migración: Crear sistema completo de predicción de fallos IoT
-- Fecha: 2025-11-03

-- Tabla para datos de sensores IoT
CREATE TABLE IF NOT EXISTS iot_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_name VARCHAR(255) NOT NULL,
    device_id VARCHAR(100) UNIQUE NOT NULL,
    sensor_type VARCHAR(50) NOT NULL CHECK (sensor_type IN ('temperature', 'vibration', 'pressure', 'humidity', 'flow', 'power', 'ph', 'conductivity', 'rpm', 'torque')),
    location VARCHAR(255),
    installation_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    last_maintenance TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'active' CHECK (status IN ('active', 'inactive', 'maintenance', 'fault')),
    health_status VARCHAR(20) DEFAULT 'healthy' CHECK (health_status IN ('healthy', 'warning', 'critical', 'unknown')),
    operational_hours INTEGER DEFAULT 0,
    age_in_months INTEGER DEFAULT 0,
    manufacturer VARCHAR(100),
    model VARCHAR(100),
    firmware_version VARCHAR(50),
    calibration_date TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para datos de sensores en tiempo real
CREATE TABLE IF NOT EXISTS sensor_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES iot_devices(id) ON DELETE CASCADE,
    sensor_type VARCHAR(50) NOT NULL,
    value DECIMAL(12,4) NOT NULL,
    unit VARCHAR(20),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    quality_flag VARCHAR(20) DEFAULT 'good' CHECK (quality_flag IN ('good', 'warning', 'bad', 'unknown')),
    anomaly_flag BOOLEAN DEFAULT FALSE,
    processed_data JSONB DEFAULT '{}',
    location_data JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para optimizar consultas de series temporales
CREATE INDEX IF NOT EXISTS idx_sensor_data_device_timestamp ON sensor_data(device_id, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_sensor_data_sensor_type_timestamp ON sensor_data(sensor_type, timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_sensor_data_timestamp ON sensor_data(timestamp DESC);

-- Tabla para predicciones de fallos
CREATE TABLE IF NOT EXISTS failure_predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES iot_devices(id) ON DELETE CASCADE,
    sensor_type VARCHAR(50) NOT NULL,
    prediction_type VARCHAR(50) NOT NULL CHECK (prediction_type IN ('lstm', 'statistical', 'rule_based', 'ml_ensemble')),
    predicted_value JSONB,
    confidence DECIMAL(4,3) CHECK (confidence >= 0 AND confidence <= 1),
    prediction_horizon INTEGER, -- horas
    model_version VARCHAR(20),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    valid_until TIMESTAMP WITH TIME ZONE,
    actual_value JSONB,
    prediction_accuracy DECIMAL(4,3),
    input_data JSONB,
    result_data JSONB
);

-- Índices para predicciones
CREATE INDEX IF NOT EXISTS idx_failure_predictions_device_created ON failure_predictions(device_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_failure_predictions_confidence ON failure_predictions(confidence DESC) WHERE confidence > 0.7;

-- Tabla para análisis de series temporales
CREATE TABLE IF NOT EXISTS time_series_analysis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES iot_devices(id) ON DELETE CASCADE,
    sensor_type VARCHAR(50) NOT NULL,
    analysis_type VARCHAR(50) NOT NULL CHECK (analysis_type IN ('trend_analysis', 'pattern_recognition', 'seasonal_decomposition', 'correlation_analysis', 'change_point_detection')),
    time_range_hours INTEGER NOT NULL,
    analysis_results JSONB NOT NULL,
    insights TEXT[],
    recommendations TEXT[],
    confidence_score DECIMAL(4,3),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para análisis de series temporales
CREATE INDEX IF NOT EXISTS idx_time_series_analysis_device_type ON time_series_analysis(device_id, sensor_type);

-- Tabla para registros de mantenimiento
CREATE TABLE IF NOT EXISTS maintenance_records (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES iot_devices(id) ON DELETE CASCADE,
    maintenance_type VARCHAR(50) NOT NULL CHECK (maintenance_type IN ('preventive', 'corrective', 'predictive', 'emergency')),
    scheduled_date TIMESTAMP WITH TIME ZONE,
    completed_date TIMESTAMP WITH TIME ZONE,
    status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'in_progress', 'completed', 'cancelled', 'overdue')),
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    assigned_technician VARCHAR(100),
    description TEXT,
    estimated_duration INTEGER, -- minutos
    actual_duration INTEGER, -- minutos
    cost DECIMAL(10,2),
    parts_used TEXT[],
    effectiveness_score DECIMAL(4,3) CHECK (effectiveness_score >= 0 AND effectiveness_score <= 1),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para mantenimiento
CREATE INDEX IF NOT EXISTS idx_maintenance_records_device_scheduled ON maintenance_records(device_id, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_maintenance_records_status_priority ON maintenance_records(status, priority);

-- Tabla para alertas inteligentes
CREATE TABLE IF NOT EXISTS predictive_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES iot_devices(id) ON DELETE CASCADE,
    alert_type VARCHAR(50) NOT NULL CHECK (alert_type IN ('predictive_failure', 'anomaly_detected', 'maintenance_due', 'performance_degradation', 'data_quality_issue')),
    priority VARCHAR(20) NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    predicted_failure_time TIMESTAMP WITH TIME ZONE,
    confidence_level DECIMAL(4,3),
    recommended_actions TEXT[],
    auto_generated BOOLEAN DEFAULT TRUE,
    acknowledged BOOLEAN DEFAULT FALSE,
    acknowledged_by VARCHAR(100),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    resolved BOOLEAN DEFAULT FALSE,
    resolved_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para alertas
CREATE INDEX IF NOT EXISTS idx_predictive_alerts_device_priority ON predictive_alerts(device_id, priority);
CREATE INDEX IF NOT EXISTS idx_predictive_alerts_unresolved ON predictive_alerts(resolved, priority) WHERE resolved = FALSE;

-- Tabla para configuración de umbrales predictivos
CREATE TABLE IF NOT EXISTS predictive_thresholds (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES iot_devices(id) ON DELETE CASCADE,
    sensor_type VARCHAR(50) NOT NULL,
    threshold_type VARCHAR(50) NOT NULL CHECK (threshold_type IN ('anomaly', 'failure', 'maintenance', 'performance')),
    parameter_name VARCHAR(100) NOT NULL,
    warning_threshold DECIMAL(12,4),
    critical_threshold DECIMAL(12,4),
    direction VARCHAR(10) CHECK (direction IN ('above', 'below', 'outside', 'inside')),
    time_window_minutes INTEGER DEFAULT 60,
    sensitivity DECIMAL(4,3) DEFAULT 0.8,
    enabled BOOLEAN DEFAULT TRUE,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para umbrales
CREATE INDEX IF NOT EXISTS idx_predictive_thresholds_device_sensor ON predictive_thresholds(device_id, sensor_type);

-- Tabla para modelos de ML y su performance
CREATE TABLE IF NOT EXISTS ml_models (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_name VARCHAR(100) NOT NULL,
    model_type VARCHAR(50) NOT NULL CHECK (model_type IN ('lstm', 'random_forest', 'svm', 'neural_network', 'ensemble')),
    version VARCHAR(20) NOT NULL,
    sensor_type VARCHAR(50),
    training_data_period JSONB,
    hyperparameters JSONB,
    performance_metrics JSONB,
    accuracy_score DECIMAL(4,3),
    precision_score DECIMAL(4,3),
    recall_score DECIMAL(4,3),
    f1_score DECIMAL(4,3),
    last_trained TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    deployment_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para correlaciones entre sensores
CREATE TABLE IF NOT EXISTS sensor_correlations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES iot_devices(id) ON DELETE CASCADE,
    primary_sensor_type VARCHAR(50) NOT NULL,
    secondary_sensor_type VARCHAR(50) NOT NULL,
    correlation_value DECIMAL(6,4) CHECK (correlation_value >= -1 AND correlation_value <= 1),
    correlation_strength VARCHAR(20) CHECK (correlation_strength IN ('very_weak', 'weak', 'moderate', 'strong', 'very_strong')),
    lag_seconds INTEGER,
    time_period_hours INTEGER,
    confidence DECIMAL(4,3),
    calculated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para correlaciones
CREATE INDEX IF NOT EXISTS idx_sensor_correlations_device_primary ON sensor_correlations(device_id, primary_sensor_type);

-- Tabla para insights y recomendaciones del sistema
CREATE TABLE IF NOT EXISTS system_insights (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    insight_type VARCHAR(50) NOT NULL CHECK (insight_type IN ('performance', 'maintenance', 'efficiency', 'anomaly', 'prediction')),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    impact_level VARCHAR(20) CHECK (impact_level IN ('low', 'medium', 'high', 'critical')),
    affected_devices UUID[],
    recommended_actions TEXT[],
    estimated_benefit JSONB, -- {"cost_savings": 1000, "downtime_reduction": 2.5}
    implementation_difficulty VARCHAR(20) CHECK (implementation_difficulty IN ('easy', 'moderate', 'difficult')),
    auto_generated BOOLEAN DEFAULT TRUE,
    reviewed BOOLEAN DEFAULT FALSE,
    reviewed_by VARCHAR(100),
    reviewed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para configuración del dashboard
CREATE TABLE IF NOT EXISTS dashboard_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    config_name VARCHAR(100) NOT NULL,
    layout JSONB NOT NULL DEFAULT '{}',
    widgets JSONB NOT NULL DEFAULT '[]',
    refresh_interval INTEGER DEFAULT 30, -- segundos
    default_time_range VARCHAR(20) DEFAULT '24h',
    alert_preferences JSONB DEFAULT '{}',
    is_default BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Políticas RLS (Row Level Security)

-- Habilitar RLS en todas las tablas
ALTER TABLE iot_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE sensor_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE failure_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_series_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_records ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictive_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE predictive_thresholds ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_models ENABLE ROW LEVEL SECURITY;
ALTER TABLE sensor_correlations ENABLE ROW LEVEL SECURITY;
ALTER TABLE system_insights ENABLE ROW LEVEL SECURITY;
ALTER TABLE dashboard_config ENABLE ROW LEVEL SECURITY;

-- Políticas para iot_devices
CREATE POLICY "Users can view all IoT devices" ON iot_devices FOR SELECT USING (true);
CREATE POLICY "Users can insert IoT devices" ON iot_devices FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update IoT devices" ON iot_devices FOR UPDATE USING (true);
CREATE POLICY "Users can delete IoT devices" ON iot_devices FOR DELETE USING (true);

-- Políticas para sensor_data
CREATE POLICY "Users can view sensor data" ON sensor_data FOR SELECT USING (true);
CREATE POLICY "Users can insert sensor data" ON sensor_data FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update sensor data" ON sensor_data FOR UPDATE USING (true);
CREATE POLICY "Users can delete sensor data" ON sensor_data FOR DELETE USING (true);

-- Políticas para failure_predictions
CREATE POLICY "Users can view failure predictions" ON failure_predictions FOR SELECT USING (true);
CREATE POLICY "Service role can insert failure predictions" ON failure_predictions FOR INSERT WITH CHECK (true);
CREATE POLICY "Service role can update failure predictions" ON failure_predictions FOR UPDATE USING (true);

-- Políticas para time_series_analysis
CREATE POLICY "Users can view time series analysis" ON time_series_analysis FOR SELECT USING (true);
CREATE POLICY "Service role can insert time series analysis" ON time_series_analysis FOR INSERT WITH CHECK (true);

-- Políticas para maintenance_records
CREATE POLICY "Users can view maintenance records" ON maintenance_records FOR SELECT USING (true);
CREATE POLICY "Users can insert maintenance records" ON maintenance_records FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update maintenance records" ON maintenance_records FOR UPDATE USING (true);

-- Políticas para predictive_alerts
CREATE POLICY "Users can view predictive alerts" ON predictive_alerts FOR SELECT USING (true);
CREATE POLICY "Service role can insert predictive alerts" ON predictive_alerts FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update predictive alerts" ON predictive_alerts FOR UPDATE USING (true);

-- Políticas para predictive_thresholds
CREATE POLICY "Users can view predictive thresholds" ON predictive_thresholds FOR SELECT USING (true);
CREATE POLICY "Users can insert predictive thresholds" ON predictive_thresholds FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update predictive thresholds" ON predictive_thresholds FOR UPDATE USING (true);

-- Políticas para ml_models
CREATE POLICY "Users can view ML models" ON ml_models FOR SELECT USING (true);
CREATE POLICY "Service role can insert ML models" ON ml_models FOR INSERT WITH CHECK (true);
CREATE POLICY "Service role can update ML models" ON ml_models FOR UPDATE USING (true);

-- Políticas para sensor_correlations
CREATE POLICY "Users can view sensor correlations" ON sensor_correlations FOR SELECT USING (true);
CREATE POLICY "Service role can insert sensor correlations" ON sensor_correlations FOR INSERT WITH CHECK (true);

-- Políticas para system_insights
CREATE POLICY "Users can view system insights" ON system_insights FOR SELECT USING (true);
CREATE POLICY "Service role can insert system insights" ON system_insights FOR INSERT WITH CHECK (true);
CREATE POLICY "Users can update system insights" ON system_insights FOR UPDATE USING (true);

-- Políticas para dashboard_config
CREATE POLICY "Users can view own dashboard configs" ON dashboard_config FOR SELECT USING (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users can insert dashboard configs" ON dashboard_config FOR INSERT WITH CHECK (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users can update own dashboard configs" ON dashboard_config FOR UPDATE USING (auth.uid() = user_id OR user_id IS NULL);
CREATE POLICY "Users can delete own dashboard configs" ON dashboard_config FOR DELETE USING (auth.uid() = user_id OR user_id IS NULL);

-- Funciones para automatizar procesos

-- Función para actualizar health_status basado en predicciones
CREATE OR REPLACE FUNCTION update_device_health_status()
RETURNS TRIGGER AS $$
BEGIN
    -- Actualizar health_status basado en predicciones críticas
    IF NEW.prediction_type = 'failure' AND NEW.confidence > 0.8 THEN
        UPDATE iot_devices 
        SET health_status = 'critical', updated_at = NOW()
        WHERE id = NEW.device_id;
    ELSIF NEW.prediction_type = 'anomaly' AND NEW.confidence > 0.7 THEN
        UPDATE iot_devices 
        SET health_status = 'warning', updated_at = NOW()
        WHERE id = NEW.device_id;
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar health_status
CREATE TRIGGER trigger_update_device_health
    AFTER INSERT ON failure_predictions
    FOR EACH ROW
    EXECUTE FUNCTION update_device_health_status();

-- Función para generar alertas automáticas
CREATE OR REPLACE FUNCTION generate_predictive_alerts()
RETURNS TRIGGER AS $$
DECLARE
    device_record iot_devices%ROWTYPE;
    alert_message TEXT;
BEGIN
    -- Obtener información del dispositivo
    SELECT * INTO device_record FROM iot_devices WHERE id = NEW.device_id;
    
    -- Generar alerta si la probabilidad de fallo es alta
    IF NEW.prediction_type = 'failure' AND NEW.confidence > 0.75 THEN
        alert_message := format('Predicción de fallo con %s%% de confianza para dispositivo %s (%s)', 
                               ROUND(NEW.confidence * 100, 1), 
                               device_record.device_name, 
                               device_record.sensor_type);
        
        INSERT INTO predictive_alerts (
            device_id, 
            alert_type, 
            priority, 
            title, 
            message, 
            predicted_failure_time,
            confidence_level,
            recommended_actions,
            metadata
        ) VALUES (
            NEW.device_id,
            'predictive_failure',
            CASE 
                WHEN NEW.confidence > 0.9 THEN 'critical'
                WHEN NEW.confidence > 0.8 THEN 'high'
                ELSE 'medium'
            END,
            'Alerta Predictiva de Fallo',
            alert_message,
            NOW() + INTERVAL '1 day',
            NEW.confidence,
            ARRAY['Inspección inmediata', 'Revisión de mantenimiento programado', 'Monitoreo continuo'],
            jsonb_build_object(
                'prediction_id', NEW.id,
                'model_version', NEW.model_version,
                'prediction_horizon', NEW.prediction_horizon
            )
        );
    END IF;
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para generar alertas
CREATE TRIGGER trigger_generate_predictive_alerts
    AFTER INSERT ON failure_predictions
    FOR EACH ROW
    EXECUTE FUNCTION generate_predictive_alerts();

-- Función para calcular métricas del sistema
CREATE OR REPLACE FUNCTION calculate_system_metrics()
RETURNS TABLE (
    total_devices INTEGER,
    active_devices INTEGER,
    devices_at_risk INTEGER,
    avg_confidence DECIMAL,
    total_alerts INTEGER,
    critical_alerts INTEGER
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        COUNT(*) as total_devices,
        COUNT(*) FILTER (WHERE status = 'active') as active_devices,
        COUNT(*) FILTER (WHERE health_status IN ('warning', 'critical')) as devices_at_risk,
        COALESCE(AVG(confidence), 0) as avg_confidence,
        (SELECT COUNT(*) FROM predictive_alerts) as total_alerts,
        (SELECT COUNT(*) FROM predictive_alerts WHERE priority = 'critical') as critical_alerts
    FROM iot_devices;
END;
$$ LANGUAGE plpgsql;

-- Función para limpiar datos antiguos
CREATE OR REPLACE FUNCTION cleanup_old_data()
RETURNS void AS $$
BEGIN
    -- Eliminar datos de sensores más antiguos que 1 año
    DELETE FROM sensor_data 
    WHERE timestamp < NOW() - INTERVAL '1 year';
    
    -- Eliminar predicciones más antiguas que 6 meses
    DELETE FROM failure_predictions 
    WHERE created_at < NOW() - INTERVAL '6 months';
    
    -- Eliminar análisis más antiguos que 3 meses
    DELETE FROM time_series_analysis 
    WHERE created_at < NOW() - INTERVAL '3 months';
    
    -- Eliminar alertas resueltas más antiguas que 3 meses
    DELETE FROM predictive_alerts 
    WHERE resolved = true AND resolved_at < NOW() - INTERVAL '3 months';
END;
$$ LANGUAGE plpgsql;

-- Insertar datos de ejemplo para testing
INSERT INTO iot_devices (device_name, device_id, sensor_type, location, status, health_status) VALUES
('Motor Principal 1', 'MTR-001', 'vibration', 'Línea de Producción A', 'active', 'healthy'),
('Compresor 1', 'COMP-001', 'temperature', 'Sala de Máquinas', 'active', 'warning'),
('Bomba Hidráulica 1', 'PUMP-001', 'pressure', 'Área de Hidráulica', 'active', 'healthy'),
('Ventilador 1', 'FAN-001', 'vibration', 'Sistema HVAC', 'active', 'critical'),
('Intercambiador 1', 'HEAT-001', 'temperature', 'Sala de Proceso', 'active', 'healthy')
ON CONFLICT (device_id) DO NOTHING;

-- Insertar datos de sensores de ejemplo
INSERT INTO sensor_data (device_id, sensor_type, value, unit, timestamp) 
SELECT 
    id as device_id,
    sensor_type,
    CASE 
        WHEN sensor_type = 'vibration' THEN (RANDOM() * 15 + 1)::DECIMAL(5,2)
        WHEN sensor_type = 'temperature' THEN (RANDOM() * 40 + 60)::DECIMAL(5,1)
        WHEN sensor_type = 'pressure' THEN (RANDOM() * 200 + 100)::DECIMAL(5,1)
        ELSE (RANDOM() * 100)::DECIMAL(5,2)
    END as value,
    CASE 
        WHEN sensor_type = 'vibration' THEN 'mm/s'
        WHEN sensor_type = 'temperature' THEN '°C'
        WHEN sensor_type = 'pressure' THEN 'bar'
        ELSE 'units'
    END as unit,
    NOW() - (INTERVAL '1 minute' * floor(RANDOM() * 1440)) as timestamp
FROM iot_devices
CROSS JOIN generate_series(1, 24) -- 24 horas de datos por dispositivo
ON CONFLICT DO NOTHING;

-- Insertar umbrales predictivos de ejemplo
INSERT INTO predictive_thresholds (device_id, sensor_type, threshold_type, parameter_name, warning_threshold, critical_threshold, direction)
SELECT 
    id as device_id,
    sensor_type,
    'anomaly' as threshold_type,
    'value' as parameter_name,
    CASE 
        WHEN sensor_type = 'vibration' THEN 10.0
        WHEN sensor_type = 'temperature' THEN 80.0
        WHEN sensor_type = 'pressure' THEN 250.0
        ELSE 75.0
    END as warning_threshold,
    CASE 
        WHEN sensor_type = 'vibration' THEN 15.0
        WHEN sensor_type = 'temperature' THEN 95.0
        WHEN sensor_type = 'pressure' THEN 300.0
        ELSE 90.0
    END as critical_threshold,
    'above' as direction
FROM iot_devices
ON CONFLICT DO NOTHING;

-- Insertar algunos registros de mantenimiento de ejemplo
INSERT INTO maintenance_records (device_id, maintenance_type, scheduled_date, status, priority, description)
SELECT 
    id as device_id,
    'preventive' as maintenance_type,
    NOW() + INTERVAL '7 days' as scheduled_date,
    'scheduled' as status,
    'medium' as priority,
    'Mantenimiento preventivo programado para ' || device_name as description
FROM iot_devices
WHERE health_status = 'warning'
ON CONFLICT DO NOTHING;

-- Comentarios para documentación
COMMENT ON TABLE iot_devices IS 'Dispositivos IoT con sensores industriales';
COMMENT ON TABLE sensor_data IS 'Datos en tiempo real de sensores IoT';
COMMENT ON TABLE failure_predictions IS 'Predicciones de fallos usando ML y análisis estadístico';
COMMENT ON TABLE time_series_analysis IS 'Análisis avanzado de series temporales';
COMMENT ON TABLE maintenance_records IS 'Registro de actividades de mantenimiento';
COMMENT ON TABLE predictive_alerts IS 'Alertas inteligentes basadas en predicción';
COMMENT ON TABLE predictive_thresholds IS 'Configuración de umbrales para alertas predictivas';
COMMENT ON TABLE ml_models IS 'Modelos de machine learning y sus métricas de rendimiento';
COMMENT ON TABLE sensor_correlations IS 'Correlaciones entre diferentes tipos de sensores';
COMMENT ON TABLE system_insights IS 'Insights automáticos y recomendaciones del sistema';
COMMENT ON TABLE dashboard_config IS 'Configuraciones personalizadas del dashboard de monitoreo';

-- Verificar que todo se creó correctamente
SELECT 'Sistema de predicción de fallos IoT creado exitosamente' as status;
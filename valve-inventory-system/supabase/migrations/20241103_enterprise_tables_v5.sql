-- =====================================================
-- TRANSFORMACIÓN EMPRESARIAL V5.0 - TABLAS ENTERPRISE
-- =====================================================
-- Fecha: 2025-11-03
-- Versión: 5.0
-- Descripción: Migración para crear 15 tablas empresariales avanzadas

-- 1. ERP SYNC LOGS AVANZADO
CREATE TABLE IF NOT EXISTS erp_sync_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sync_type VARCHAR(50) NOT NULL, -- 'sap', 'oracle', 'dynamics'
    direction VARCHAR(20) NOT NULL, -- 'inbound', 'outbound', 'bidirectional'
    status VARCHAR(20) NOT NULL DEFAULT 'pending', -- 'pending', 'running', 'success', 'failed', 'partial'
    records_processed INTEGER DEFAULT 0,
    records_success INTEGER DEFAULT 0,
    records_failed INTEGER DEFAULT 0,
    error_message TEXT,
    error_details JSONB,
    request_payload JSONB,
    response_payload JSONB,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER,
    retry_count INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    next_retry_at TIMESTAMPTZ,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. ML PREDICTIONS
CREATE TABLE IF NOT EXISTS ml_predictions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES valve_products(id) ON DELETE CASCADE,
    prediction_type VARCHAR(50) NOT NULL, -- 'demand', 'obsolescence', 'price', 'stock_optimization'
    model_name VARCHAR(100) NOT NULL, -- 'linear_regression', 'lstm', 'arima', 'isolation_forest'
    model_version VARCHAR(20) DEFAULT '1.0',
    predicted_value NUMERIC(15,2),
    confidence_score NUMERIC(5,4), -- 0.0000 to 1.0000
    prediction_date DATE NOT NULL,
    prediction_horizon_days INTEGER, -- días hacia el futuro
    actual_value NUMERIC(15,2), -- valor real para comparación
    accuracy_score NUMERIC(5,4), -- precisión del modelo
    features_used JSONB, -- características usadas en la predicción
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. AUDIT BLOCKCHAIN (Registro Inmutable)
CREATE TABLE IF NOT EXISTS audit_blockchain (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    block_number BIGSERIAL,
    previous_hash VARCHAR(64), -- SHA-256 del bloque anterior
    current_hash VARCHAR(64) NOT NULL, -- SHA-256 de este bloque
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    user_id UUID REFERENCES auth.users(id),
    action VARCHAR(50) NOT NULL, -- 'create', 'update', 'delete', 'view', 'export'
    entity_type VARCHAR(50) NOT NULL, -- 'product', 'stock', 'location', etc.
    entity_id UUID,
    changes JSONB, -- cambios realizados
    ip_address INET,
    user_agent TEXT,
    session_id VARCHAR(255),
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. IOT SENSORS
CREATE TABLE IF NOT EXISTS iot_sensors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sensor_id VARCHAR(100) UNIQUE NOT NULL,
    sensor_name VARCHAR(255) NOT NULL,
    sensor_type VARCHAR(50) NOT NULL, -- 'temperature', 'humidity', 'pressure', 'proximity', 'level'
    protocol VARCHAR(20) NOT NULL, -- 'mqtt', 'opcua', 'modbus', 'ble'
    location_id UUID REFERENCES stock_locations(id),
    product_id UUID REFERENCES valve_products(id),
    status VARCHAR(20) DEFAULT 'active', -- 'active', 'inactive', 'error', 'maintenance'
    last_reading NUMERIC(10,2),
    last_reading_at TIMESTAMPTZ,
    reading_unit VARCHAR(20), -- 'celsius', 'fahrenheit', 'bar', 'psi', 'percent'
    min_threshold NUMERIC(10,2),
    max_threshold NUMERIC(10,2),
    alert_enabled BOOLEAN DEFAULT true,
    battery_level INTEGER, -- 0-100%
    firmware_version VARCHAR(20),
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. IOT SENSOR READINGS (Datos de sensores)
CREATE TABLE IF NOT EXISTS iot_sensor_readings (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sensor_id UUID REFERENCES iot_sensors(id) ON DELETE CASCADE,
    reading_value NUMERIC(10,2) NOT NULL,
    reading_unit VARCHAR(20) NOT NULL,
    quality_score NUMERIC(3,2), -- 0.00 to 1.00
    is_anomaly BOOLEAN DEFAULT false,
    anomaly_score NUMERIC(5,4),
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    metadata JSONB
);

-- 6. WORKFLOW AUTOMATIONS
CREATE TABLE IF NOT EXISTS workflow_automations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_name VARCHAR(255) NOT NULL,
    workflow_type VARCHAR(50) NOT NULL, -- 'approval', 'notification', 'sync', 'calculation'
    trigger_event VARCHAR(100) NOT NULL, -- 'stock_low', 'new_order', 'price_change'
    trigger_conditions JSONB, -- condiciones para activar
    actions JSONB NOT NULL, -- acciones a ejecutar
    approval_levels INTEGER DEFAULT 1,
    current_level INTEGER DEFAULT 0,
    approvers JSONB, -- lista de aprobadores por nivel
    status VARCHAR(20) DEFAULT 'active', -- 'active', 'paused', 'completed', 'cancelled'
    is_active BOOLEAN DEFAULT true,
    execution_count INTEGER DEFAULT 0,
    last_execution_at TIMESTAMPTZ,
    last_execution_status VARCHAR(20),
    created_by UUID REFERENCES auth.users(id),
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 7. WORKFLOW EXECUTIONS (Historial de ejecuciones)
CREATE TABLE IF NOT EXISTS workflow_executions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    workflow_id UUID REFERENCES workflow_automations(id) ON DELETE CASCADE,
    trigger_data JSONB,
    execution_status VARCHAR(20) DEFAULT 'running', -- 'running', 'success', 'failed', 'pending_approval'
    current_step INTEGER DEFAULT 1,
    total_steps INTEGER,
    approvals JSONB, -- historial de aprobaciones
    actions_executed JSONB, -- acciones ejecutadas
    error_message TEXT,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    completed_at TIMESTAMPTZ,
    duration_ms INTEGER,
    metadata JSONB
);

-- 8. API KEYS ENTERPRISE
CREATE TABLE IF NOT EXISTS api_keys_enterprise (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key_name VARCHAR(255) NOT NULL,
    api_key VARCHAR(255) UNIQUE NOT NULL,
    api_secret VARCHAR(255) NOT NULL, -- cifrado
    key_type VARCHAR(20) NOT NULL DEFAULT 'rest', -- 'rest', 'graphql', 'websocket'
    user_id UUID REFERENCES auth.users(id),
    organization_id UUID, -- para multi-tenant
    permissions JSONB NOT NULL, -- permisos granulares
    rate_limit_per_minute INTEGER DEFAULT 100,
    rate_limit_per_day INTEGER DEFAULT 10000,
    allowed_ips JSONB, -- IPs permitidas
    allowed_origins JSONB, -- CORS origins permitidos
    is_active BOOLEAN DEFAULT true,
    expires_at TIMESTAMPTZ,
    last_used_at TIMESTAMPTZ,
    usage_count INTEGER DEFAULT 0,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 9. SDK USAGE STATS
CREATE TABLE IF NOT EXISTS sdk_usage_stats (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    api_key_id UUID REFERENCES api_keys_enterprise(id) ON DELETE CASCADE,
    sdk_language VARCHAR(20) NOT NULL, -- 'javascript', 'python', 'java', 'dotnet', 'php', 'go'
    sdk_version VARCHAR(20),
    endpoint VARCHAR(255) NOT NULL,
    method VARCHAR(10) NOT NULL, -- 'GET', 'POST', 'PUT', 'DELETE', 'PATCH'
    status_code INTEGER,
    response_time_ms INTEGER,
    request_size_bytes INTEGER,
    response_size_bytes INTEGER,
    ip_address INET,
    user_agent TEXT,
    error_message TEXT,
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    metadata JSONB
);

-- 10. ML TRAINING DATA
CREATE TABLE IF NOT EXISTS ml_training_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    model_name VARCHAR(100) NOT NULL,
    training_date DATE NOT NULL,
    dataset_size INTEGER,
    features JSONB NOT NULL, -- características usadas
    hyperparameters JSONB, -- hiperparámetros del modelo
    training_metrics JSONB, -- métricas de entrenamiento (loss, accuracy, etc.)
    validation_metrics JSONB, -- métricas de validación
    test_metrics JSONB, -- métricas de prueba
    model_path VARCHAR(500), -- ruta al modelo guardado
    is_production BOOLEAN DEFAULT false,
    deployed_at TIMESTAMPTZ,
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 11. FORECASTING RESULTS
CREATE TABLE IF NOT EXISTS forecasting_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES valve_products(id) ON DELETE CASCADE,
    forecast_type VARCHAR(50) NOT NULL, -- 'demand', 'sales', 'stock'
    forecast_period VARCHAR(20) NOT NULL, -- 'daily', 'weekly', 'monthly', 'quarterly'
    forecast_date DATE NOT NULL,
    forecasted_value NUMERIC(15,2) NOT NULL,
    lower_bound NUMERIC(15,2), -- intervalo de confianza inferior
    upper_bound NUMERIC(15,2), -- intervalo de confianza superior
    confidence_interval NUMERIC(5,2) DEFAULT 95.00, -- %
    seasonality_factor NUMERIC(5,4),
    trend_factor NUMERIC(5,4),
    actual_value NUMERIC(15,2), -- valor real cuando esté disponible
    accuracy_percentage NUMERIC(5,2), -- precisión del forecast
    model_used VARCHAR(100),
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 12. SECURITY INCIDENTS
CREATE TABLE IF NOT EXISTS security_incidents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    incident_type VARCHAR(50) NOT NULL, -- 'unauthorized_access', 'brute_force', 'data_breach', 'anomaly'
    severity VARCHAR(20) NOT NULL, -- 'low', 'medium', 'high', 'critical'
    status VARCHAR(20) DEFAULT 'open', -- 'open', 'investigating', 'resolved', 'false_positive'
    user_id UUID REFERENCES auth.users(id),
    ip_address INET,
    user_agent TEXT,
    endpoint VARCHAR(255),
    description TEXT NOT NULL,
    details JSONB,
    detected_at TIMESTAMPTZ DEFAULT NOW(),
    resolved_at TIMESTAMPTZ,
    resolved_by UUID REFERENCES auth.users(id),
    resolution_notes TEXT,
    automated_response JSONB, -- acciones automáticas tomadas
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 13. COMPLIANCE REPORTS
CREATE TABLE IF NOT EXISTS compliance_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_type VARCHAR(50) NOT NULL, -- 'sox', 'iso27001', 'gdpr', 'pci_dss', 'nist'
    report_period_start DATE NOT NULL,
    report_period_end DATE NOT NULL,
    compliance_score NUMERIC(5,2), -- 0.00 to 100.00
    status VARCHAR(20) NOT NULL, -- 'compliant', 'non_compliant', 'partial', 'in_progress'
    findings JSONB, -- hallazgos del audit
    recommendations JSONB, -- recomendaciones
    action_items JSONB, -- items de acción
    auditor_name VARCHAR(255),
    auditor_organization VARCHAR(255),
    generated_by UUID REFERENCES auth.users(id),
    approved_by UUID REFERENCES auth.users(id),
    approved_at TIMESTAMPTZ,
    report_file_url TEXT, -- URL del reporte PDF
    metadata JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 14. PERFORMANCE METRICS
CREATE TABLE IF NOT EXISTS performance_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    metric_type VARCHAR(50) NOT NULL, -- 'page_load', 'api_response', 'database_query', 'cache_hit'
    metric_name VARCHAR(255) NOT NULL,
    metric_value NUMERIC(10,2) NOT NULL,
    metric_unit VARCHAR(20) NOT NULL, -- 'ms', 'seconds', 'percentage', 'count'
    page_url VARCHAR(500),
    user_id UUID REFERENCES auth.users(id),
    device_type VARCHAR(20), -- 'desktop', 'mobile', 'tablet'
    browser VARCHAR(50),
    location VARCHAR(100), -- geolocalización
    timestamp TIMESTAMPTZ DEFAULT NOW(),
    metadata JSONB
);

-- 15. ANALYTICS EVENTS
CREATE TABLE IF NOT EXISTS analytics_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_name VARCHAR(100) NOT NULL,
    event_category VARCHAR(50) NOT NULL, -- 'user_action', 'system_event', 'error', 'performance'
    event_action VARCHAR(100) NOT NULL, -- 'click', 'view', 'submit', 'export'
    event_label VARCHAR(255),
    event_value NUMERIC(10,2),
    user_id UUID REFERENCES auth.users(id),
    session_id VARCHAR(255),
    page_url VARCHAR(500),
    referrer VARCHAR(500),
    device_type VARCHAR(20),
    browser VARCHAR(50),
    os VARCHAR(50),
    ip_address INET,
    location JSONB, -- geolocalización detallada
    custom_properties JSONB,
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- =====================================================
-- ÍNDICES PARA PERFORMANCE
-- =====================================================

-- ERP Sync Logs
CREATE INDEX IF NOT EXISTS idx_erp_sync_logs_sync_type ON erp_sync_logs(sync_type);
CREATE INDEX IF NOT EXISTS idx_erp_sync_logs_status ON erp_sync_logs(status);
CREATE INDEX IF NOT EXISTS idx_erp_sync_logs_created_at ON erp_sync_logs(created_at DESC);

-- ML Predictions
CREATE INDEX IF NOT EXISTS idx_ml_predictions_product_id ON ml_predictions(product_id);
CREATE INDEX IF NOT EXISTS idx_ml_predictions_type ON ml_predictions(prediction_type);
CREATE INDEX IF NOT EXISTS idx_ml_predictions_date ON ml_predictions(prediction_date DESC);
CREATE INDEX IF NOT EXISTS idx_ml_predictions_model ON ml_predictions(model_name);

-- Audit Blockchain
CREATE INDEX IF NOT EXISTS idx_audit_blockchain_block_number ON audit_blockchain(block_number DESC);
CREATE INDEX IF NOT EXISTS idx_audit_blockchain_user_id ON audit_blockchain(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_blockchain_entity ON audit_blockchain(entity_type, entity_id);
CREATE INDEX IF NOT EXISTS idx_audit_blockchain_timestamp ON audit_blockchain(timestamp DESC);

-- IoT Sensors
CREATE INDEX IF NOT EXISTS idx_iot_sensors_sensor_id ON iot_sensors(sensor_id);
CREATE INDEX IF NOT EXISTS idx_iot_sensors_location ON iot_sensors(location_id);
CREATE INDEX IF NOT EXISTS idx_iot_sensors_status ON iot_sensors(status);

-- IoT Sensor Readings
CREATE INDEX IF NOT EXISTS idx_iot_readings_sensor_id ON iot_sensor_readings(sensor_id);
CREATE INDEX IF NOT EXISTS idx_iot_readings_timestamp ON iot_sensor_readings(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_iot_readings_anomaly ON iot_sensor_readings(is_anomaly);

-- Workflow Automations
CREATE INDEX IF NOT EXISTS idx_workflows_status ON workflow_automations(status);
CREATE INDEX IF NOT EXISTS idx_workflows_active ON workflow_automations(is_active);
CREATE INDEX IF NOT EXISTS idx_workflows_type ON workflow_automations(workflow_type);

-- API Keys Enterprise
CREATE INDEX IF NOT EXISTS idx_api_keys_api_key ON api_keys_enterprise(api_key);
CREATE INDEX IF NOT EXISTS idx_api_keys_user ON api_keys_enterprise(user_id);
CREATE INDEX IF NOT EXISTS idx_api_keys_active ON api_keys_enterprise(is_active);

-- SDK Usage Stats
CREATE INDEX IF NOT EXISTS idx_sdk_stats_api_key ON sdk_usage_stats(api_key_id);
CREATE INDEX IF NOT EXISTS idx_sdk_stats_language ON sdk_usage_stats(sdk_language);
CREATE INDEX IF NOT EXISTS idx_sdk_stats_timestamp ON sdk_usage_stats(timestamp DESC);

-- Forecasting Results
CREATE INDEX IF NOT EXISTS idx_forecasting_product_id ON forecasting_results(product_id);
CREATE INDEX IF NOT EXISTS idx_forecasting_date ON forecasting_results(forecast_date DESC);
CREATE INDEX IF NOT EXISTS idx_forecasting_type ON forecasting_results(forecast_type);

-- Security Incidents
CREATE INDEX IF NOT EXISTS idx_security_incidents_severity ON security_incidents(severity);
CREATE INDEX IF NOT EXISTS idx_security_incidents_status ON security_incidents(status);
CREATE INDEX IF NOT EXISTS idx_security_incidents_detected ON security_incidents(detected_at DESC);

-- Performance Metrics
CREATE INDEX IF NOT EXISTS idx_performance_metrics_type ON performance_metrics(metric_type);
CREATE INDEX IF NOT EXISTS idx_performance_metrics_timestamp ON performance_metrics(timestamp DESC);

-- Analytics Events
CREATE INDEX IF NOT EXISTS idx_analytics_events_name ON analytics_events(event_name);
CREATE INDEX IF NOT EXISTS idx_analytics_events_category ON analytics_events(event_category);
CREATE INDEX IF NOT EXISTS idx_analytics_events_timestamp ON analytics_events(timestamp DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_events_user ON analytics_events(user_id);

-- =====================================================
-- TRIGGERS PARA TIMESTAMPS AUTOMÁTICOS
-- =====================================================

CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_erp_sync_logs_updated_at') THEN
        CREATE TRIGGER update_erp_sync_logs_updated_at BEFORE UPDATE ON erp_sync_logs
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_ml_predictions_updated_at') THEN
        CREATE TRIGGER update_ml_predictions_updated_at BEFORE UPDATE ON ml_predictions
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_iot_sensors_updated_at') THEN
        CREATE TRIGGER update_iot_sensors_updated_at BEFORE UPDATE ON iot_sensors
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_workflow_automations_updated_at') THEN
        CREATE TRIGGER update_workflow_automations_updated_at BEFORE UPDATE ON workflow_automations
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_api_keys_enterprise_updated_at') THEN
        CREATE TRIGGER update_api_keys_enterprise_updated_at BEFORE UPDATE ON api_keys_enterprise
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_security_incidents_updated_at') THEN
        CREATE TRIGGER update_security_incidents_updated_at BEFORE UPDATE ON security_incidents
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;

    IF NOT EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'update_compliance_reports_updated_at') THEN
        CREATE TRIGGER update_compliance_reports_updated_at BEFORE UPDATE ON compliance_reports
            FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
    END IF;
END $$;

-- =====================================================
-- RLS (ROW LEVEL SECURITY)
-- =====================================================

ALTER TABLE erp_sync_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE audit_blockchain ENABLE ROW LEVEL SECURITY;
ALTER TABLE iot_sensors ENABLE ROW LEVEL SECURITY;
ALTER TABLE iot_sensor_readings ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_automations ENABLE ROW LEVEL SECURITY;
ALTER TABLE workflow_executions ENABLE ROW LEVEL SECURITY;
ALTER TABLE api_keys_enterprise ENABLE ROW LEVEL SECURITY;
ALTER TABLE sdk_usage_stats ENABLE ROW LEVEL SECURITY;
ALTER TABLE ml_training_data ENABLE ROW LEVEL SECURITY;
ALTER TABLE forecasting_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE security_incidents ENABLE ROW LEVEL SECURITY;
ALTER TABLE compliance_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_events ENABLE ROW LEVEL SECURITY;

-- Políticas RLS (permitir acceso autenticado)
DO $$ 
BEGIN
    -- Políticas de lectura
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to read erp_sync_logs') THEN
        CREATE POLICY "Allow authenticated users to read erp_sync_logs" ON erp_sync_logs FOR SELECT USING (auth.role() = 'authenticated');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to read ml_predictions') THEN
        CREATE POLICY "Allow authenticated users to read ml_predictions" ON ml_predictions FOR SELECT USING (auth.role() = 'authenticated');
    END IF;
    
    -- Políticas de inserción
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to insert erp_sync_logs') THEN
        CREATE POLICY "Allow authenticated users to insert erp_sync_logs" ON erp_sync_logs FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to insert ml_predictions') THEN
        CREATE POLICY "Allow authenticated users to insert ml_predictions" ON ml_predictions FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    END IF;
END $$;

COMMENT ON TABLE erp_sync_logs IS 'Logs de sincronización con sistemas ERP (SAP, Oracle, Dynamics)';
COMMENT ON TABLE ml_predictions IS 'Predicciones de Machine Learning para demanda, obsolescencia, precios';
COMMENT ON TABLE audit_blockchain IS 'Registro de auditoría inmutable basado en blockchain';
COMMENT ON TABLE iot_sensors IS 'Sensores IoT para monitoreo en tiempo real';
COMMENT ON TABLE iot_sensor_readings IS 'Lecturas de sensores IoT';
COMMENT ON TABLE workflow_automations IS 'Workflows automatizados con aprobación multi-nivel';
COMMENT ON TABLE workflow_executions IS 'Historial de ejecuciones de workflows';
COMMENT ON TABLE api_keys_enterprise IS 'API keys enterprise con rate limiting y permisos granulares';
COMMENT ON TABLE sdk_usage_stats IS 'Estadísticas de uso de SDKs por lenguaje';
COMMENT ON TABLE ml_training_data IS 'Datos de entrenamiento de modelos ML';
COMMENT ON TABLE forecasting_results IS 'Resultados de forecasting con intervalos de confianza';
COMMENT ON TABLE security_incidents IS 'Incidentes de seguridad detectados';
COMMENT ON TABLE compliance_reports IS 'Reportes de compliance (SOX, ISO27001, GDPR, etc.)';
COMMENT ON TABLE performance_metrics IS 'Métricas de rendimiento del sistema';
COMMENT ON TABLE analytics_events IS 'Eventos de analytics para análisis de comportamiento';

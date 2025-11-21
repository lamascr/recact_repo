-- Migration: enterprise_indices_triggers_rls
-- Created at: 1762121086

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

-- Políticas RLS básicas (permitir acceso autenticado)
DO $$ 
BEGIN
    -- ERP Sync Logs
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to read erp_sync_logs') THEN
        CREATE POLICY "Allow authenticated users to read erp_sync_logs" ON erp_sync_logs FOR SELECT USING (auth.role() = 'authenticated');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to insert erp_sync_logs') THEN
        CREATE POLICY "Allow authenticated users to insert erp_sync_logs" ON erp_sync_logs FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    END IF;

    -- ML Predictions
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to read ml_predictions') THEN
        CREATE POLICY "Allow authenticated users to read ml_predictions" ON ml_predictions FOR SELECT USING (auth.role() = 'authenticated');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to insert ml_predictions') THEN
        CREATE POLICY "Allow authenticated users to insert ml_predictions" ON ml_predictions FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    END IF;

    -- Audit Blockchain
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to read audit_blockchain') THEN
        CREATE POLICY "Allow authenticated users to read audit_blockchain" ON audit_blockchain FOR SELECT USING (auth.role() = 'authenticated');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to insert audit_blockchain') THEN
        CREATE POLICY "Allow authenticated users to insert audit_blockchain" ON audit_blockchain FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    END IF;

    -- IoT Sensors
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to read iot_sensors') THEN
        CREATE POLICY "Allow authenticated users to read iot_sensors" ON iot_sensors FOR SELECT USING (auth.role() = 'authenticated');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to insert iot_sensors') THEN
        CREATE POLICY "Allow authenticated users to insert iot_sensors" ON iot_sensors FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    END IF;

    -- Workflow Automations
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to read workflow_automations') THEN
        CREATE POLICY "Allow authenticated users to read workflow_automations" ON workflow_automations FOR SELECT USING (auth.role() = 'authenticated');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to insert workflow_automations') THEN
        CREATE POLICY "Allow authenticated users to insert workflow_automations" ON workflow_automations FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    END IF;

    -- API Keys Enterprise
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to read api_keys_enterprise') THEN
        CREATE POLICY "Allow authenticated users to read api_keys_enterprise" ON api_keys_enterprise FOR SELECT USING (auth.role() = 'authenticated');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to insert api_keys_enterprise') THEN
        CREATE POLICY "Allow authenticated users to insert api_keys_enterprise" ON api_keys_enterprise FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    END IF;

    -- Analytics Events
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to read analytics_events') THEN
        CREATE POLICY "Allow authenticated users to read analytics_events" ON analytics_events FOR SELECT USING (auth.role() = 'authenticated');
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_policies WHERE policyname = 'Allow authenticated users to insert analytics_events') THEN
        CREATE POLICY "Allow authenticated users to insert analytics_events" ON analytics_events FOR INSERT WITH CHECK (auth.role() = 'authenticated');
    END IF;
END $$;

-- =====================================================
-- COMENTARIOS PARA DOCUMENTACIÓN
-- =====================================================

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
COMMENT ON TABLE analytics_events IS 'Eventos de analytics para análisis de comportamiento';;
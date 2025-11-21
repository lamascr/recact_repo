-- Migration: enterprise_tables_v5
-- Created at: 1762121047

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
);;
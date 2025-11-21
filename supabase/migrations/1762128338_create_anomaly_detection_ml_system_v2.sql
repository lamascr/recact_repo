-- Migration: create_anomaly_detection_ml_system_v2
-- Created at: 1762128338

-- Tablas faltantes para Sistema de Detección de Anomalías ML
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
CREATE INDEX IF NOT EXISTS idx_ml_predictions_confidence ON ml_predictions(confidence_score DESC);;
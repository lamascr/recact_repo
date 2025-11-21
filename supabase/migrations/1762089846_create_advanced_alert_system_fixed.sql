-- Migration: create_advanced_alert_system_fixed
-- Created at: 1762089846

-- Migración para el Sistema de Alertas Avanzado (Corregida)
-- Fecha: 2025-11-02

-- Crear tabla de tipos de alertas
CREATE TABLE IF NOT EXISTS alert_types (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL UNIQUE,
    category VARCHAR(20) NOT NULL CHECK (category IN ('critical', 'important', 'informative', 'preventive', 'opportunity')),
    description TEXT,
    color VARCHAR(7) DEFAULT '#3B82F6', -- Color hex para UI
    icon VARCHAR(20) DEFAULT 'bell',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear tabla de preferencias de alertas de usuario
CREATE TABLE IF NOT EXISTS user_alert_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    alert_type_id UUID REFERENCES alert_types(id) ON DELETE CASCADE,
    channels TEXT[] DEFAULT '{}', -- ['push', 'email', 'sms', 'webhook']
    enabled BOOLEAN DEFAULT true,
    thresholds JSONB DEFAULT '{}', -- Configuración de umbrales por alerta
    quiet_hours_start TIME,
    quiet_hours_end TIME,
    timezone VARCHAR(50) DEFAULT 'UTC',
    priority_override VARCHAR(20) CHECK (priority_override IN ('low', 'medium', 'high', 'critical')),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, alert_type_id)
);

-- Crear tabla de historial de alertas
CREATE TABLE IF NOT EXISTS alert_history (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_id UUID REFERENCES alerts(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id),
    action VARCHAR(50) NOT NULL, -- 'created', 'read', 'resolved', 'assigned', 'snoozed'
    old_value JSONB,
    new_value JSONB,
    metadata JSONB DEFAULT '{}',
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Crear tabla de canales de notificación
CREATE TABLE IF NOT EXISTS notification_channels (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    channel_type VARCHAR(20) NOT NULL CHECK (channel_type IN ('push', 'email', 'sms', 'webhook', 'discord', 'slack')),
    channel_config JSONB NOT NULL, -- Configuración específica del canal
    is_enabled BOOLEAN DEFAULT true,
    priority INTEGER DEFAULT 1, -- Prioridad del canal (1=alta, 2=media, 3=baja)
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear tabla de templates de alertas
CREATE TABLE IF NOT EXISTS alert_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_type_id UUID REFERENCES alert_types(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    template_type VARCHAR(20) NOT NULL CHECK (template_type IN ('email', 'push', 'sms', 'webhook')),
    subject_template TEXT,
    body_template TEXT NOT NULL,
    variables JSONB DEFAULT '{}', -- Variables disponibles en el template
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear tabla de reglas de automatización
CREATE TABLE IF NOT EXISTS alert_automation_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    trigger_conditions JSONB NOT NULL, -- Condiciones que activan la regla
    actions JSONB NOT NULL, -- Acciones a ejecutar
    is_active BOOLEAN DEFAULT true,
    execution_count INTEGER DEFAULT 0,
    last_executed TIMESTAMPTZ,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear tabla de configuración del sistema de alertas
CREATE TABLE IF NOT EXISTS alert_system_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_key VARCHAR(50) NOT NULL UNIQUE,
    config_value JSONB NOT NULL,
    description TEXT,
    is_system BOOLEAN DEFAULT false, -- Configuración del sistema vs usuario
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear tabla de métricas de alertas
CREATE TABLE IF NOT EXISTS alert_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    date DATE NOT NULL,
    alert_type_id UUID REFERENCES alert_types(id),
    total_alerts INTEGER DEFAULT 0,
    resolved_alerts INTEGER DEFAULT 0,
    avg_resolution_time INTERVAL,
    user_satisfaction_score DECIMAL(3,2),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(date, alert_type_id)
);

-- Crear tabla de análisis predictivo
CREATE TABLE IF NOT EXISTS predictive_analysis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    analysis_type VARCHAR(50) NOT NULL, -- 'demand_forecast', 'stockout_risk', 'seasonal_trends'
    product_id UUID REFERENCES valve_products(id),
    predicted_value DECIMAL(10,2),
    confidence_level DECIMAL(3,2), -- 0.00 to 1.00
    analysis_period_start DATE,
    analysis_period_end DATE,
    model_version VARCHAR(20),
    input_data JSONB,
    result_data JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear tabla de configuración de escalación
CREATE TABLE IF NOT EXISTS alert_escalation_rules (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    alert_type_id UUID REFERENCES alert_types(id),
    priority_level VARCHAR(20) NOT NULL CHECK (priority_level IN ('low', 'medium', 'high', 'critical')),
    escalation_timeout INTERVAL NOT NULL, -- Tiempo antes de escalar
    escalation_users UUID[] DEFAULT '{}', -- Usuarios a quienes escalar
    escalation_channels TEXT[] DEFAULT '{}', -- Canales de escalación
    max_escalation_level INTEGER DEFAULT 3,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Añadir campos adicionales a la tabla de alertas existente
ALTER TABLE alerts 
ADD COLUMN IF NOT EXISTS snoozed_until TIMESTAMPTZ,
ADD COLUMN IF NOT EXISTS escalation_level INTEGER DEFAULT 0,
ADD COLUMN IF NOT EXISTS related_alert_id UUID REFERENCES alerts(id),
ADD COLUMN IF NOT EXISTS auto_generated BOOLEAN DEFAULT false,
ADD COLUMN IF NOT EXISTS metadata JSONB DEFAULT '{}';

-- Insertar tipos de alertas predefinidos
INSERT INTO alert_types (name, category, description, color, icon) VALUES
('low_stock', 'important', 'Alertas de stock bajo en productos', '#F59E0B', 'package'),
('expiration', 'critical', 'Alertas de productos próximos a vencer', '#EF4444', 'calendar'),
('no_movement', 'preventive', 'Productos sin movimiento por período', '#8B5CF6', 'activity'),
('high_value', 'important', 'Alertas de productos de alto valor', '#10B981', 'dollar-sign'),
('system', 'critical', 'Alertas del sistema y errores', '#DC2626', 'monitor'),
('maintenance', 'preventive', 'Alertas de mantenimiento programado', '#6B7280', 'settings'),
('quality', 'critical', 'Alertas de control de calidad', '#DC2626', 'shield'),
('delivery', 'important', 'Alertas de entregas y recepciones', '#3B82F6', 'truck'),
('overstock', 'opportunity', 'Alertas de sobre-stock para optimización', '#059669', 'trending-up'),
('reorder_point', 'important', 'Alertas de punto de reorden', '#F59E0B', 'shopping-cart')
ON CONFLICT (name) DO NOTHING;

-- Insertar configuración del sistema (JSONB corregido)
INSERT INTO alert_system_config (config_key, config_value, description, is_system) VALUES
('default_snooze_minutes', '15', 'Minutos por defecto para aplazar alertas', true),
('max_escalation_attempts', '3', 'Máximo número de escalaciones por alerta', true),
('cleanup_resolved_days', '30', 'Días antes de limpiar alertas resueltas', true),
('predictive_analysis_enabled', 'true', 'Habilitar análisis predictivo automático', true),
('email_digest_frequency', '"daily"', 'Frecuencia del resumen por email', true),
('push_notification_enabled', 'true', 'Habilitar notificaciones push', true),
('escalation_timeout_critical', '15', 'Timeout de escalación para alertas críticas (minutos)', true),
('escalation_timeout_high', '60', 'Timeout de escalación para alertas altas (minutos)', true),
('auto_resolve_duplicates', 'true', 'Resolver automáticamente alertas duplicadas', true)
ON CONFLICT (config_key) DO NOTHING;

-- Crear índices para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_alerts_priority ON alerts(priority);
CREATE INDEX IF NOT EXISTS idx_alerts_type ON alerts(alert_type);
CREATE INDEX IF NOT EXISTS idx_alerts_read ON alerts(is_read);
CREATE INDEX IF NOT EXISTS idx_alerts_resolved ON alerts(is_resolved);
CREATE INDEX IF NOT EXISTS idx_alerts_created_at ON alerts(created_at);
CREATE INDEX IF NOT EXISTS idx_alerts_product_id ON alerts(product_id);
CREATE INDEX IF NOT EXISTS idx_alerts_snoozed ON alerts(snoozed_until) WHERE snoozed_until IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_user_alert_preferences_user ON user_alert_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_channels_user ON notification_channels(user_id);
CREATE INDEX IF NOT EXISTS idx_alert_history_alert ON alert_history(alert_id);
CREATE INDEX IF NOT EXISTS idx_alert_history_user ON alert_history(user_id);
CREATE INDEX IF NOT EXISTS idx_alert_metrics_date ON alert_metrics(date);
CREATE INDEX IF NOT EXISTS idx_predictive_analysis_product ON predictive_analysis(product_id);
CREATE INDEX IF NOT EXISTS idx_predictive_analysis_type ON predictive_analysis(analysis_type);;
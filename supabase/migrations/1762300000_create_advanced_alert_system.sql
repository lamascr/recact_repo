-- Migración para el Sistema de Alertas Avanzado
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

-- Insertar configuración del sistema
INSERT INTO alert_system_config (config_key, config_value, description, is_system) VALUES
('default_snooze_minutes', '15', 'Minutos por defecto para aplazar alertas', true),
('max_escalation_attempts', '3', 'Máximo número de escalaciones por alerta', true),
('cleanup_resolved_days', '30', 'Días antes de limpiar alertas resueltas', true),
('predictive_analysis_enabled', 'true', 'Habilitar análisis predictivo automático', true),
('email_digest_frequency', 'daily', 'Frecuencia del resumen por email', true),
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
CREATE INDEX IF NOT EXISTS idx_predictive_analysis_type ON predictive_analysis(analysis_type);

-- Crear vistas útiles para reportes
CREATE OR REPLACE VIEW alert_summary AS
SELECT 
    DATE_TRUNC('day', a.created_at) as date,
    at.name as alert_type,
    at.category,
    a.priority,
    COUNT(*) as total_alerts,
    COUNT(*) FILTER (WHERE a.is_resolved = true) as resolved_alerts,
    COUNT(*) FILTER (WHERE a.is_read = false) as unread_alerts,
    AVG(EXTRACT(EPOCH FROM (COALESCE(a.resolved_at, NOW()) - a.created_at))/3600) as avg_resolution_hours
FROM alerts a
JOIN alert_types at ON a.alert_type = at.name
GROUP BY DATE_TRUNC('day', a.created_at), at.name, at.category, a.priority
ORDER BY date DESC, total_alerts DESC;

-- Crear función para calcular días de stock restantes
CREATE OR REPLACE FUNCTION calculate_stock_days_remaining(product_uuid UUID)
RETURNS INTEGER AS $$
DECLARE
    current_stock INTEGER;
    avg_daily_usage DECIMAL(10,2);
    days_remaining INTEGER;
BEGIN
    -- Obtener stock actual
    SELECT stock INTO current_stock 
    FROM valve_products 
    WHERE id = product_uuid;
    
    -- Calcular uso promedio diario basado en movimientos de los últimos 30 días
    SELECT COALESCE(AVG(daily_usage), 0) INTO avg_daily_usage
    FROM (
        SELECT 
            DATE(movement_date) as movement_day,
            SUM(CASE WHEN movement_type = 'exit' THEN quantity ELSE -quantity END) as daily_usage
        FROM inventory_movements
        WHERE product_id = product_uuid
        AND movement_date >= CURRENT_DATE - INTERVAL '30 days'
        GROUP BY DATE(movement_date)
    ) daily_usage_data;
    
    -- Calcular días restantes
    IF avg_daily_usage > 0 THEN
        days_remaining := ROUND(current_stock / avg_daily_usage);
    ELSE
        days_remaining := 999; -- Stock sin movimiento
    END IF;
    
    RETURN GREATEST(days_remaining, 0);
END;
$$ LANGUAGE plpgsql;

-- Crear función para generar alerta predictiva de stock
CREATE OR REPLACE FUNCTION generate_predictive_stock_alert(product_uuid UUID)
RETURNS UUID AS $$
DECLARE
    alert_uuid UUID;
    stock_days INTEGER;
    current_stock INTEGER;
    min_stock INTEGER;
BEGIN
    -- Obtener información del producto
    SELECT stock, minimum_stock INTO current_stock, min_stock
    FROM valve_products
    WHERE id = product_uuid;
    
    -- Calcular días restantes
    stock_days := calculate_stock_days_remaining(product_uuid);
    
    -- Generar alerta si es necesario
    IF stock_days <= 7 AND current_stock <= min_stock THEN
        INSERT INTO alerts (
            alert_type,
            priority,
            title,
            message,
            product_id,
            auto_generated,
            metadata
        ) VALUES (
            'low_stock',
            CASE 
                WHEN stock_days <= 2 THEN 'critical'
                WHEN stock_days <= 5 THEN 'high'
                ELSE 'medium'
            END,
            'Predicción de Stock Bajo',
            format('Se predice que el producto "%s" agotará su stock en %s días. Stock actual: %s, Mínimo: %s',
                (SELECT name FROM valve_products WHERE id = product_uuid),
                stock_days,
                current_stock,
                min_stock
            ),
            product_uuid,
            true,
            jsonb_build_object(
                'predicted_days_remaining', stock_days,
                'analysis_type', 'demand_forecast',
                'confidence_level', 0.85
            )
        ) RETURNING id INTO alert_uuid;
        
        -- Guardar análisis predictivo
        INSERT INTO predictive_analysis (
            analysis_type,
            product_id,
            predicted_value,
            confidence_level,
            analysis_period_start,
            analysis_period_end,
            result_data
        ) VALUES (
            'stockout_risk',
            product_uuid,
            stock_days,
            0.85,
            CURRENT_DATE,
            CURRENT_DATE + INTERVAL '30 days',
            jsonb_build_object(
                'current_stock', current_stock,
                'predicted_days_remaining', stock_days,
                'risk_level', CASE 
                    WHEN stock_days <= 2 THEN 'critical'
                    WHEN stock_days <= 5 THEN 'high'
                    ELSE 'medium'
                END
            )
        );
    END IF;
    
    RETURN alert_uuid;
END;
$$ LANGUAGE plpgsql;

-- Crear trigger para generar alertas automáticas de stock
CREATE OR REPLACE FUNCTION trigger_stock_alerts()
RETURNS TRIGGER AS $$
BEGIN
    -- Generar alerta si el stock está por debajo del mínimo
    IF NEW.stock <= COALESCE(NEW.minimum_stock, 0) THEN
        INSERT INTO alerts (
            alert_type,
            priority,
            title,
            message,
            product_id,
            auto_generated
        ) VALUES (
            'low_stock',
            CASE 
                WHEN NEW.stock = 0 THEN 'critical'
                WHEN NEW.stock <= COALESCE(NEW.minimum_stock, 0) * 0.25 THEN 'high'
                ELSE 'medium'
            END,
            'Stock Bajo',
            format('El producto "%s" tiene stock bajo. Stock actual: %s, Mínimo: %s',
                NEW.name,
                NEW.stock,
                COALESCE(NEW.minimum_stock, 0)
            ),
            NEW.id,
            true
        );
    END IF;
    
    -- Generar análisis predictivo
    PERFORM generate_predictive_stock_alert(NEW.id);
    
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER stock_alerts_trigger
    AFTER INSERT OR UPDATE ON valve_products
    FOR EACH ROW
    EXECUTE FUNCTION trigger_stock_alerts();

-- Crear función para limpieza automática de alertas
CREATE OR REPLACE FUNCTION cleanup_old_alerts()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    -- Obtener configuración de días de limpieza
    DELETE FROM alerts 
    WHERE is_resolved = true 
    AND resolved_at < CURRENT_DATE - (
        SELECT (config_value->>'cleanup_resolved_days')::INTEGER 
        FROM alert_system_config 
        WHERE config_key = 'cleanup_resolved_days'
    );
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Crear función para envío de resumen diario
CREATE OR REPLACE FUNCTION send_daily_alert_summary()
RETURNS TABLE (
    user_id UUID,
    email TEXT,
    total_alerts INTEGER,
    critical_alerts INTEGER,
    summary_html TEXT
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        u.id as user_id,
        u.email,
        COUNT(a.id) as total_alerts,
        COUNT(a.id) FILTER (WHERE a.priority = 'critical') as critical_alerts,
        format(
            '<h3>Resumen Diario de Alertas - %s</h3>
            <p><strong>Total de alertas:</strong> %s</p>
            <p><strong>Alertas críticas:</strong> %s</p>
            <h4>Alertas de hoy:</h4>
            %s',
            CURRENT_DATE::TEXT,
            COUNT(a.id)::TEXT,
            COUNT(a.id) FILTER (WHERE a.priority = 'critical')::TEXT,
            string_agg(
                format('<li><strong>%s:</strong> %s</li>', a.title, a.message),
                ''
            )
        ) as summary_html
    FROM auth.users u
    LEFT JOIN alerts a ON (
        a.created_at::date = CURRENT_DATE 
        AND (a.assigned_to = u.id OR a.assigned_to IS NULL)
    )
    WHERE u.email_confirmed_at IS NOT NULL
    GROUP BY u.id, u.email;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
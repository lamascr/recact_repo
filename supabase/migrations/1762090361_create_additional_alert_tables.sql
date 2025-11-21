-- Migration: create_additional_alert_tables
-- Created at: 1762090361

-- Crear tablas adicionales para el sistema de alertas avanzado

-- Tabla de silenciado de notificaciones
CREATE TABLE IF NOT EXISTS notification_silence (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    enabled BOOLEAN DEFAULT false,
    silence_until TIMESTAMPTZ,
    excluded_channels TEXT[] DEFAULT '{}',
    reason TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de log de entregas
CREATE TABLE IF NOT EXISTS notification_delivery_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    message_id VARCHAR(255) NOT NULL,
    channel_type VARCHAR(20) NOT NULL,
    delivery_status VARCHAR(20) NOT NULL CHECK (delivery_status IN ('pending', 'delivered', 'failed', 'bounced')),
    delivered_at TIMESTAMPTZ,
    error_message TEXT,
    retry_count INTEGER DEFAULT 0,
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de trabajos programados
CREATE TABLE IF NOT EXISTS scheduled_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id),
    notification_data JSONB NOT NULL,
    scheduled_time TIMESTAMPTZ NOT NULL,
    status VARCHAR(20) DEFAULT 'scheduled' CHECK (status IN ('scheduled', 'processing', 'sent', 'failed', 'cancelled')),
    recurring_pattern JSONB,
    attempts INTEGER DEFAULT 0,
    last_attempt TIMESTAMPTZ,
    error_message TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de plantillas de notificación
CREATE TABLE IF NOT EXISTS notification_templates (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    category VARCHAR(50) NOT NULL,
    channels TEXT[] NOT NULL,
    subject_template TEXT,
    body_template TEXT NOT NULL,
    variables JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de órdenes de compra
CREATE TABLE IF NOT EXISTS purchase_orders (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    order_number VARCHAR(50) UNIQUE NOT NULL,
    product_id UUID REFERENCES valve_products(id),
    product_name TEXT NOT NULL,
    quantity INTEGER NOT NULL,
    supplier_id VARCHAR(100),
    unit_price DECIMAL(10,2),
    total_value DECIMAL(10,2),
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'ordered', 'received', 'cancelled')),
    priority VARCHAR(20) DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
    estimated_delivery DATE,
    actual_delivery DATE,
    auto_generated BOOLEAN DEFAULT false,
    created_from_alert_id UUID REFERENCES alerts(id),
    created_by UUID REFERENCES auth.users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Insertar plantillas de notificación predefinidas
INSERT INTO notification_templates (name, description, category, channels, subject_template, body_template, variables) VALUES
('Alerta de Stock Bajo', 'Plantilla para alertas de stock bajo', 'stock_alert', ARRAY['push', 'email'], 
'🚨 Stock Bajo: {{product_name}}', 
'Se ha detectado stock bajo en el producto {{product_name}}.\n\nDetalles:\n• Stock actual: {{current_stock}}\n• Stock mínimo: {{minimum_stock}}\n• SKU: {{product_sku}}\n• Ubicación: {{location}}\n\nSe recomienda reordenar pronto para evitar rupturas de stock.',
'{"product_name": "string", "current_stock": "number", "minimum_stock": "number", "product_sku": "string", "location": "string"}'
),
('Predicción de Agotamiento', 'Alerta predictiva de agotamiento de stock', 'predictive_alert', ARRAY['push', 'email', 'sms'],
'⚠️ Predicción: {{product_name}} se agotará pronto',
'La predicción indica que el producto {{product_name}} se agotará en {{days_remaining}} días.\n\nAnálisis predictivo:\n• Confianza: {{confidence_level}}%\n• Demanda proyectada: {{predicted_demand}}\n• Recomendación: {{recommendation}}\n\nEs recomendado tomar acción preventiva.',
'{"product_name": "string", "days_remaining": "number", "confidence_level": "number", "predicted_demand": "number", "recommendation": "string"}'
),
('Resumen Diario', 'Resumen diario de alertas', 'digest', ARRAY['email'],
'📊 Resumen Diario de Alertas - {{date}}',
'<!DOCTYPE html><html><head><meta charset="utf-8"><style>body { font-family: Arial, sans-serif; } .header { background: #3B82F6; color: white; padding: 20px; text-align: center; } .content { padding: 20px; } .alert { margin: 10px 0; padding: 10px; border-radius: 5px; } .critical { background: #FEE2E2; border-left: 4px solid #EF4444; } .high { background: #FED7AA; border-left: 4px solid #F97316; } .medium { background: #FEF3C7; border-left: 4px solid #F59E0B; }</style></head><body><div class="header"><h1>🔔 Resumen Diario de Alertas</h1><p>{{date}}</p></div><div class="content"><h2>Estadísticas del Día</h2><p><strong>Total de alertas:</strong> {{total_alerts}}</p><p><strong>Críticas:</strong> {{critical_alerts}}</p><p><strong>Altas:</strong> {{high_alerts}}</p><p><strong>Resueltas:</strong> {{resolved_alerts}}</p><h3>Alertas de Hoy</h3>{{alerts_list}}</div></body></html>',
'{"date": "date", "total_alerts": "number", "critical_alerts": "number", "high_alerts": "number", "resolved_alerts": "number", "alerts_list": "html"}'
),
('Escalación de Alerta', 'Notificación de escalación de alerta', 'escalation', ARRAY['push', 'email', 'sms'],
'🚨 Alerta Escalada - Nivel {{escalation_level}}',
'La alerta "{{alert_title}}" ha sido escalada al nivel {{escalation_level}}.\n\nMotivo: {{escalation_reason}}\nTiempo transcurrido: {{time_elapsed}}\nAsignado a: {{assigned_to}}\n\nSe requiere atención inmediata.',
'{"alert_title": "string", "escalation_level": "number", "escalation_reason": "string", "time_elapsed": "string", "assigned_to": "string"}'
),
('Resolución de Alerta', 'Notificación de resolución de alerta', 'resolution', ARRAY['push', 'email'],
'✅ Alerta Resuelta: {{alert_title}}',
'La alerta "{{alert_title}}" ha sido marcada como resuelta.\n\nDetalles de resolución:\n• Resuelta por: {{resolved_by}}\n• Tiempo de resolución: {{resolution_time}}\n• Notas: {{resolution_notes}}\n\nGracias por la rápida atención.',
'{"alert_title": "string", "resolved_by": "string", "resolution_time": "string", "resolution_notes": "string"}'
)
ON CONFLICT (name) DO NOTHING;

-- Crear índices para las nuevas tablas
CREATE INDEX IF NOT EXISTS idx_notification_silence_user ON notification_silence(user_id);
CREATE INDEX IF NOT EXISTS idx_notification_silence_until ON notification_silence(silence_until) WHERE silence_until IS NOT NULL;
CREATE INDEX IF NOT EXISTS idx_delivery_log_user ON notification_delivery_log(user_id);
CREATE INDEX IF NOT EXISTS idx_delivery_log_message ON notification_delivery_log(message_id);
CREATE INDEX IF NOT EXISTS idx_delivery_log_status ON notification_delivery_log(delivery_status);
CREATE INDEX IF NOT EXISTS idx_scheduled_notifications_time ON scheduled_notifications(scheduled_time);
CREATE INDEX IF NOT EXISTS idx_scheduled_notifications_status ON scheduled_notifications(status);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_product ON purchase_orders(product_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_created ON purchase_orders(created_at);

-- Habilitar RLS en las nuevas tablas
ALTER TABLE notification_silence ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_delivery_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE scheduled_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;

-- Políticas RLS para notification_silence
CREATE POLICY "Allow users to manage their silence settings" ON notification_silence
    FOR ALL USING (auth.uid() = user_id);

-- Políticas RLS para notification_delivery_log
CREATE POLICY "Allow users to view their delivery logs" ON notification_delivery_log
    FOR SELECT USING (auth.uid() = user_id);

-- Políticas RLS para scheduled_notifications
CREATE POLICY "Allow users to manage their scheduled notifications" ON scheduled_notifications
    FOR ALL USING (auth.uid() = user_id);

-- Políticas RLS para notification_templates (solo lectura para usuarios)
CREATE POLICY "Allow authenticated users to read notification templates" ON notification_templates
    FOR SELECT USING (auth.role() = 'authenticated');

-- Políticas RLS para purchase_orders
CREATE POLICY "Allow authenticated users to read purchase orders" ON purchase_orders
    FOR SELECT USING (auth.role() = 'authenticated');

-- Crear vista de resumen de notificaciones
CREATE OR REPLACE VIEW notification_summary AS
SELECT 
    ndl.user_id,
    ndl.channel_type,
    ndl.delivery_status,
    COUNT(*) as message_count,
    COUNT(*) FILTER (WHERE ndl.created_at >= CURRENT_DATE) as today_count,
    COUNT(*) FILTER (WHERE ndl.created_at >= CURRENT_DATE - INTERVAL '7 days') as week_count
FROM notification_delivery_log ndl
GROUP BY ndl.user_id, ndl.channel_type, ndl.delivery_status;

-- Crear función para limpiar logs antiguos
CREATE OR REPLACE FUNCTION cleanup_old_notification_logs()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    -- Eliminar logs de notificaciones antiguas (más de 90 días)
    DELETE FROM notification_delivery_log 
    WHERE created_at < CURRENT_DATE - INTERVAL '90 days';
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    -- Eliminar notificaciones programadas antiguas (más de 30 días)
    DELETE FROM scheduled_notifications 
    WHERE status IN ('sent', 'failed', 'cancelled') 
    AND updated_at < CURRENT_DATE - INTERVAL '30 days';
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;;
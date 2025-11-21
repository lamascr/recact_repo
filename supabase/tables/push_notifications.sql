-- Tabla extendida para notificaciones push geolocalizadas
CREATE TABLE push_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    body TEXT NOT NULL,
    category_id UUID REFERENCES notification_categories(id),
    notification_type VARCHAR(50) NOT NULL, -- 'stock_low', 'iot_alert', 'workflow', 'location', etc.
    
    -- Datos de la notificación
    data JSONB, -- datos adicionales de la notificación
    
    -- Configuración de envío
    channels TEXT[] DEFAULT ARRAY['push'], -- canales utilizados
    priority VARCHAR(10) DEFAULT 'normal', -- 'low', 'normal', 'high', 'urgent'
    
    -- Geolocalización
    location_lat DECIMAL(10, 8),
    location_lng DECIMAL(11, 8),
    location_accuracy DECIMAL(8, 2),
    trigger_location_id UUID REFERENCES location_tracking(id),
    
    -- Estado de la notificación
    is_read BOOLEAN DEFAULT false,
    is_dismissed BOOLEAN DEFAULT false,
    is_sent BOOLEAN DEFAULT false,
    sent_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    dismissed_at TIMESTAMPTZ,
    
    -- Configuración de expiración
    expires_at TIMESTAMPTZ,
    
    -- Tracking
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Log detallado de entrega de notificaciones push
CREATE TABLE push_notification_delivery_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id UUID REFERENCES push_notifications(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    push_token_id UUID REFERENCES push_tokens(id),
    
    -- Detalles del envío
    provider VARCHAR(20) NOT NULL, -- 'firebase', 'expo', 'web_push'
    provider_message_id TEXT, -- ID del mensaje en el proveedor
    delivery_status VARCHAR(20) NOT NULL, -- 'pending', 'sent', 'delivered', 'failed', 'expired'
    
    -- Errores y respuesta
    error_code TEXT,
    error_message TEXT,
    provider_response JSONB,
    
    -- Timestamps
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    delivered_at TIMESTAMPTZ,
    acknowledged_at TIMESTAMPTZ,
    
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Configuración de permisos de notificaciones
CREATE TABLE notification_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    
    -- Permisos del navegador
    browser_push_enabled BOOLEAN DEFAULT false,
    browser_push_granted_at TIMESTAMPTZ,
    browser_push_denied_reason TEXT,
    
    -- Permisos de geolocalización
    location_enabled BOOLEAN DEFAULT false,
    location_granted_at TIMESTAMPTZ,
    location_denied_reason TEXT,
    
    -- Configuración de geofencing
    geofencing_enabled BOOLEAN DEFAULT false,
    geofencing_radius INTEGER DEFAULT 100, -- metros
    
    -- Última sincronización
    last_sync_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para optimización
CREATE INDEX idx_push_notifications_user_id ON push_notifications(user_id);
CREATE INDEX idx_push_notifications_category ON push_notifications(category_id);
CREATE INDEX idx_push_notifications_type ON push_notifications(notification_type);
CREATE INDEX idx_push_notifications_status ON push_notifications(is_read, is_dismissed);
CREATE INDEX idx_push_notifications_created ON push_notifications(created_at DESC);
CREATE INDEX idx_push_notifications_location ON push_notifications(location_lat, location_lng);
CREATE INDEX idx_push_notifications_unread ON push_notifications(user_id, is_read) WHERE is_read = false;

CREATE INDEX idx_push_delivery_log_notification ON push_notification_delivery_log(notification_id);
CREATE INDEX idx_push_delivery_log_user ON push_notification_delivery_log(user_id);
CREATE INDEX idx_push_delivery_log_status ON push_notification_delivery_log(delivery_status);
CREATE INDEX idx_push_delivery_log_sent ON push_notification_delivery_log(sent_at DESC);

-- Políticas RLS
ALTER TABLE push_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_notification_delivery_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_permissions ENABLE ROW LEVEL SECURITY;

-- Políticas para push_notifications
CREATE POLICY "Users can view their own push notifications" 
ON push_notifications FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "System can insert push notifications" 
ON push_notifications FOR INSERT 
TO service_role 
WITH CHECK (true);

CREATE POLICY "Users can update their own push notifications" 
ON push_notifications FOR UPDATE 
USING (auth.uid() = user_id);

-- Políticas para push_notification_delivery_log
CREATE POLICY "Users can view their own delivery logs" 
ON push_notification_delivery_log FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "System can insert delivery logs" 
ON push_notification_delivery_log FOR INSERT 
TO service_role 
WITH CHECK (true);

CREATE POLICY "System can update delivery logs" 
ON push_notification_delivery_log FOR UPDATE 
TO service_role 
USING (true);

-- Políticas para notification_permissions
CREATE POLICY "Users can view their own permissions" 
ON notification_permissions FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own permissions" 
ON notification_permissions FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own permissions" 
ON notification_permissions FOR UPDATE 
USING (auth.uid() = user_id);

-- Función para limpiar notificaciones expiradas
CREATE OR REPLACE FUNCTION cleanup_expired_notifications()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM push_notifications 
    WHERE expires_at < NOW();
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;
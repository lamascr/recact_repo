-- Migración: crear sistema completo de notificaciones push geolocalizadas
-- Incluye: tokens push, geolocalización, categorías, notificaciones y preferencias

-- 1. Crear tabla de tokens push
CREATE TABLE IF NOT EXISTS push_tokens (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    token TEXT NOT NULL UNIQUE,
    platform VARCHAR(20) NOT NULL DEFAULT 'web',
    device_id TEXT,
    device_name TEXT,
    app_version TEXT,
    is_active BOOLEAN DEFAULT true,
    last_used_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 2. Crear tablas de geolocalización
CREATE TABLE IF NOT EXISTS user_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    accuracy DECIMAL(8, 2),
    location_name TEXT,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS warehouse_geofences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse_id UUID REFERENCES stock_locations(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    radius_meters INTEGER NOT NULL DEFAULT 100,
    is_active BOOLEAN DEFAULT true,
    alert_on_enter BOOLEAN DEFAULT false,
    alert_on_exit BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS location_tracking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    accuracy DECIMAL(8, 2),
    location_source VARCHAR(20) DEFAULT 'gps',
    session_id UUID,
    is_within_geofence BOOLEAN DEFAULT false,
    warehouse_id UUID REFERENCES stock_locations(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- 3. Crear categorías de notificaciones
CREATE TABLE IF NOT EXISTS notification_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50),
    color VARCHAR(7),
    priority_level INTEGER DEFAULT 1,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS user_notification_category_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    category_id UUID REFERENCES notification_categories(id) ON DELETE CASCADE,
    enabled BOOLEAN DEFAULT true,
    channels TEXT[] DEFAULT ARRAY['push'],
    quiet_hours_start TIME,
    quiet_hours_end TIME,
    min_distance_meters INTEGER DEFAULT 0,
    priority_override VARCHAR(10),
    geofence_only BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, category_id)
);

CREATE TABLE IF NOT EXISTS location_based_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    notification_type VARCHAR(50) NOT NULL,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    trigger_conditions JSONB,
    notification_data JSONB,
    radius_meters INTEGER,
    is_active BOOLEAN DEFAULT true,
    last_triggered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 4. Crear tablas de notificaciones push
CREATE TABLE IF NOT EXISTS push_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    title VARCHAR(200) NOT NULL,
    body TEXT NOT NULL,
    category_id UUID REFERENCES notification_categories(id),
    notification_type VARCHAR(50) NOT NULL,
    data JSONB,
    channels TEXT[] DEFAULT ARRAY['push'],
    priority VARCHAR(10) DEFAULT 'normal',
    location_lat DECIMAL(10, 8),
    location_lng DECIMAL(11, 8),
    location_accuracy DECIMAL(8, 2),
    trigger_location_id UUID REFERENCES location_tracking(id),
    is_read BOOLEAN DEFAULT false,
    is_dismissed BOOLEAN DEFAULT false,
    is_sent BOOLEAN DEFAULT false,
    sent_at TIMESTAMPTZ,
    read_at TIMESTAMPTZ,
    dismissed_at TIMESTAMPTZ,
    expires_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS push_notification_delivery_log (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id UUID REFERENCES push_notifications(id) ON DELETE CASCADE,
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    push_token_id UUID REFERENCES push_tokens(id),
    provider VARCHAR(20) NOT NULL,
    provider_message_id TEXT,
    delivery_status VARCHAR(20) NOT NULL,
    error_code TEXT,
    error_message TEXT,
    provider_response JSONB,
    sent_at TIMESTAMPTZ DEFAULT NOW(),
    delivered_at TIMESTAMPTZ,
    acknowledged_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notification_permissions (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE,
    browser_push_enabled BOOLEAN DEFAULT false,
    browser_push_granted_at TIMESTAMPTZ,
    browser_push_denied_reason TEXT,
    location_enabled BOOLEAN DEFAULT false,
    location_granted_at TIMESTAMPTZ,
    location_denied_reason TEXT,
    geofencing_enabled BOOLEAN DEFAULT false,
    geofencing_radius INTEGER DEFAULT 100,
    last_sync_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- 5. Insertar categorías de notificaciones predeterminadas
INSERT INTO notification_categories (name, display_name, description, icon, color, priority_level) VALUES
('stock_alert', 'Alertas de Stock', 'Notificaciones sobre niveles de inventario bajos', 'inventory', '#FF6B6B', 3),
('iot_alert', 'Alertas IoT', 'Notificaciones de sensores y dispositivos IoT', 'sensors', '#4ECDC4', 4),
('workflow_pending', 'Workflows Pendientes', 'Notificaciones sobre procesos pendientes', 'assignment', '#45B7D1', 2),
('location_based', 'Ubicación', 'Notificaciones basadas en ubicación geográfica', 'location_on', '#96CEB4', 2),
('system_maintenance', 'Mantenimiento', 'Notificaciones sobre mantenimiento del sistema', 'build', '#FFEAA7', 2),
('security_alert', 'Seguridad', 'Alertas de seguridad y accesos', 'security', '#DDA0DD', 4),
('delivery_notification', 'Entregas', 'Notificaciones sobre entregas y recepciones', 'local_shipping', '#FFB6C1', 2),
('quality_control', 'Control de Calidad', 'Alertas de control de calidad', 'verified', '#98D8C8', 3),
('maintenance_schedule', 'Mantenimiento Programado', 'Notificaciones de mantenimiento programado', 'schedule', '#F7DC6F', 2),
('compliance', 'Cumplimiento', 'Notificaciones sobre cumplimiento normativo', 'gavel', '#BB8FCE', 3)
ON CONFLICT (name) DO NOTHING;

-- 6. Crear índices para optimización
CREATE INDEX IF NOT EXISTS idx_push_tokens_user_id ON push_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_token ON push_tokens(token);
CREATE INDEX IF NOT EXISTS idx_push_tokens_active ON push_tokens(is_active) WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_user_locations_user_id ON user_locations(user_id);
CREATE INDEX IF NOT EXISTS idx_user_locations_active ON user_locations(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_warehouse_geofences_warehouse ON warehouse_geofences(warehouse_id);
CREATE INDEX IF NOT EXISTS idx_warehouse_geofences_active ON warehouse_geofences(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_location_tracking_user_id ON location_tracking(user_id);
CREATE INDEX IF NOT EXISTS idx_location_tracking_session ON location_tracking(session_id);
CREATE INDEX IF NOT EXISTS idx_location_tracking_time ON location_tracking(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_user_category_preferences_user ON user_notification_category_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_user_category_preferences_category ON user_notification_category_preferences(category_id);
CREATE INDEX IF NOT EXISTS idx_location_based_notifications_user ON location_based_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_location_based_notifications_active ON location_based_notifications(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_location_based_notifications_type ON location_based_notifications(notification_type);

CREATE INDEX IF NOT EXISTS idx_push_notifications_user_id ON push_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_push_notifications_category ON push_notifications(category_id);
CREATE INDEX IF NOT EXISTS idx_push_notifications_type ON push_notifications(notification_type);
CREATE INDEX IF NOT EXISTS idx_push_notifications_status ON push_notifications(is_read, is_dismissed);
CREATE INDEX IF NOT EXISTS idx_push_notifications_created ON push_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_push_notifications_location ON push_notifications(location_lat, location_lng);
CREATE INDEX IF NOT EXISTS idx_push_notifications_unread ON push_notifications(user_id, is_read) WHERE is_read = false;

CREATE INDEX IF NOT EXISTS idx_push_delivery_log_notification ON push_notification_delivery_log(notification_id);
CREATE INDEX IF NOT EXISTS idx_push_delivery_log_user ON push_notification_delivery_log(user_id);
CREATE INDEX IF NOT EXISTS idx_push_delivery_log_status ON push_notification_delivery_log(delivery_status);
CREATE INDEX IF NOT EXISTS idx_push_delivery_log_sent ON push_notification_delivery_log(sent_at DESC);

-- 7. Crear función para calcular distancia
CREATE OR REPLACE FUNCTION calculate_distance(
    lat1 DECIMAL, lon1 DECIMAL,
    lat2 DECIMAL, lon2 DECIMAL
) RETURNS DECIMAL AS $$
BEGIN
    RETURN (
        6371000 * acos(
            cos(radians(lat1)) * 
            cos(radians(lat2)) * 
            cos(radians(lon2) - radians(lon1)) + 
            sin(radians(lat1)) * 
            sin(radians(lat2))
        )
    );
END;
$$ LANGUAGE plpgsql IMMUTABLE;

-- 8. Crear función para limpiar notificaciones expiradas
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
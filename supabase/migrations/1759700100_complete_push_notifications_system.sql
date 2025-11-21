-- MIGRACIÓN COMPLETA: Sistema de Notificaciones Push Geolocalizadas
-- Fecha: 2025-11-03
-- Descripción: Implementación completa del sistema de notificaciones con Firebase/Expo, geolocalización, alertas IoT, workflows y geofencing

-- ================================
-- 1. CREAR TABLAS DE TOKENS PUSH
-- ================================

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

-- ================================
-- 2. CREAR TABLAS DE GEOLOCALIZACIÓN
-- ================================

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

-- ================================
-- 3. CREAR TABLAS DE NOTIFICACIONES PUSH
-- ================================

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

-- ================================
-- 4. CREAR TABLAS DE PERMISOS Y CONFIGURACIÓN
-- ================================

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

-- ================================
-- 5. CREAR TABLA DE ALERTAS IoT
-- ================================

CREATE TABLE IF NOT EXISTS iot_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(50) NOT NULL UNIQUE,
    device_name VARCHAR(100) NOT NULL,
    sensor_type VARCHAR(50) NOT NULL,
    location_id UUID REFERENCES stock_locations(id),
    thresholds JSONB, -- Configuración de umbrales específicos del sensor
    status VARCHAR(20) DEFAULT 'active',
    last_maintenance_date TIMESTAMPTZ,
    maintenance_interval_days INTEGER DEFAULT 30,
    battery_level INTEGER CHECK (battery_level >= 0 AND battery_level <= 100),
    signal_strength INTEGER,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS iot_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES iot_devices(id),
    device_name VARCHAR(100) NOT NULL,
    sensor_type VARCHAR(50) NOT NULL,
    alert_type VARCHAR(50) NOT NULL,
    severity VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    sensor_value DECIMAL(10, 4),
    threshold_value DECIMAL(10, 4),
    location_id UUID REFERENCES stock_locations(id),
    is_active BOOLEAN DEFAULT true,
    acknowledged BOOLEAN DEFAULT false,
    acknowledged_by UUID REFERENCES auth.users(id),
    acknowledged_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS iot_sensor_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES iot_devices(id),
    sensor_data JSONB NOT NULL,
    location_data JSONB,
    battery_level INTEGER,
    signal_strength INTEGER,
    recorded_at TIMESTAMPTZ DEFAULT NOW(),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- ================================
-- 6. INSERTAR DATOS INICIALES
-- ================================

-- Insertar categorías de notificaciones si no existen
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

-- Insertar dispositivos IoT de ejemplo
INSERT INTO iot_devices (device_id, device_name, sensor_type, location_id, thresholds, status, battery_level) VALUES
('TEMP_SENSOR_001', 'Sensor Temperatura Tanque Principal', 'temperature', (SELECT id FROM stock_locations LIMIT 1), 
 '{"min_threshold": 15, "max_threshold": 75, "critical_min": 10, "critical_max": 80}', 'active', 85),
('PRESS_SENSOR_001', 'Sensor Presión Línea 1', 'pressure', (SELECT id FROM stock_locations LIMIT 1),
 '{"min_threshold": 2.0, "max_threshold": 8.0, "critical_min": 1.5, "critical_max": 9.0}', 'active', 92),
('VIB_SENSOR_001', 'Sensor Vibración Bomba A', 'vibration', (SELECT id FROM stock_locations LIMIT 1),
 '{"max_threshold": 3.0, "critical_threshold": 5.0}', 'active', 78)
ON CONFLICT (device_id) DO NOTHING;

-- ================================
-- 7. CREAR ÍNDICES
-- ================================

-- Índices para optimización de consultas
CREATE INDEX IF NOT EXISTS idx_push_tokens_user_id ON push_tokens(user_id);
CREATE INDEX IF NOT EXISTS idx_push_tokens_token ON push_tokens(token);
CREATE INDEX IF NOT EXISTS idx_push_tokens_active ON push_tokens(is_active) WHERE is_active = true;

CREATE INDEX IF NOT EXISTS idx_user_locations_user_id ON user_locations(user_id);
CREATE INDEX IF NOT EXISTS idx_user_locations_active ON user_locations(is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_location_tracking_user_id ON location_tracking(user_id);
CREATE INDEX IF NOT EXISTS idx_location_tracking_time ON location_tracking(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_push_notifications_user_id ON push_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_push_notifications_status ON push_notifications(is_read, is_dismissed);
CREATE INDEX IF NOT EXISTS idx_push_notifications_created ON push_notifications(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_push_notifications_unread ON push_notifications(user_id, is_read) WHERE is_read = false;

CREATE INDEX IF NOT EXISTS idx_push_delivery_log_notification ON push_notification_delivery_log(notification_id);
CREATE INDEX IF NOT EXISTS idx_push_delivery_log_user ON push_notification_delivery_log(user_id);
CREATE INDEX IF NOT EXISTS idx_push_delivery_log_status ON push_notification_delivery_log(delivery_status);

CREATE INDEX IF NOT EXISTS idx_iot_devices_location ON iot_devices(location_id);
CREATE INDEX IF NOT EXISTS idx_iot_devices_status ON iot_devices(status, is_active) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_iot_alerts_device ON iot_alerts(device_id);
CREATE INDEX IF NOT EXISTS idx_iot_alerts_active ON iot_alerts(is_active, severity) WHERE is_active = true;
CREATE INDEX IF NOT EXISTS idx_iot_sensor_data_device ON iot_sensor_data(device_id);
CREATE INDEX IF NOT EXISTS idx_iot_sensor_data_time ON iot_sensor_data(recorded_at DESC);

-- ================================
-- 8. CREAR FUNCIONES DE UTILIDAD
-- ================================

-- Función para calcular distancia entre dos puntos GPS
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

-- Función para limpiar tokens push inactivos
CREATE OR REPLACE FUNCTION cleanup_inactive_push_tokens()
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM push_tokens 
    WHERE last_used_at < NOW() - INTERVAL '30 days'
    AND is_active = false;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Función para verificar proximidad a geofences
CREATE OR REPLACE FUNCTION check_geofence_proximity(
    user_lat DECIMAL, user_lng DECIMAL, radius_meters INTEGER
) RETURNS TABLE (
    geofence_id UUID,
    name VARCHAR,
    distance_meters DECIMAL,
    is_within_radius BOOLEAN
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        wg.id,
        wg.name,
        calculate_distance(user_lat, user_lng, wg.latitude, wg.longitude) as distance,
        calculate_distance(user_lat, user_lng, wg.latitude, wg.longitude) <= radius_meters as is_within_radius
    FROM warehouse_geofences wg
    WHERE wg.is_active = true
    ORDER BY distance;
END;
$$ LANGUAGE plpgsql;

-- ================================
-- 9. CONFIGURAR RLS (ROW LEVEL SECURITY)
-- ================================

-- Habilitar RLS en todas las tablas
ALTER TABLE push_tokens ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouse_geofences ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_tracking ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_notification_category_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_based_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE push_notification_delivery_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE notification_permissions ENABLE ROW LEVEL SECURITY;
ALTER TABLE iot_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE iot_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE iot_sensor_data ENABLE ROW LEVEL SECURITY;

-- Políticas para push_tokens
DROP POLICY IF EXISTS "Users can view their own push tokens" ON push_tokens;
CREATE POLICY "Users can view their own push tokens" 
ON push_tokens FOR SELECT 
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own push tokens" ON push_tokens;
CREATE POLICY "Users can insert their own push tokens" 
ON push_tokens FOR INSERT 
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own push tokens" ON push_tokens;
CREATE POLICY "Users can update their own push tokens" 
ON push_tokens FOR UPDATE 
USING (auth.uid() = user_id);

-- Políticas para user_locations
DROP POLICY IF EXISTS "Users can manage their own locations" ON user_locations;
CREATE POLICY "Users can manage their own locations" 
ON user_locations FOR ALL 
USING (auth.uid() = user_id)
WITH CHECK (auth.uid() = user_id);

-- Políticas para push_notifications
DROP POLICY IF EXISTS "Users can view their own notifications" ON push_notifications;
CREATE POLICY "Users can view their own notifications" 
ON push_notifications FOR SELECT 
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can manage notifications" ON push_notifications;
CREATE POLICY "System can manage notifications" 
ON push_notifications FOR ALL 
TO service_role 
USING (true);

-- Políticas para iot_devices
DROP POLICY IF EXISTS "Authenticated users can view IoT devices" ON iot_devices;
CREATE POLICY "Authenticated users can view IoT devices" 
ON iot_devices FOR SELECT 
TO authenticated 
USING (is_active = true);

-- Políticas para iot_alerts
DROP POLICY IF EXISTS "Authenticated users can view IoT alerts" ON iot_alerts;
CREATE POLICY "Authenticated users can view IoT alerts" 
ON iot_alerts FOR SELECT 
TO authenticated 
USING (is_active = true);

-- ================================
-- 10. CREAR TRIGGERS PARA AUTOMATIZACIÓN
-- ================================

-- Trigger para actualizar timestamp en push_tokens
CREATE OR REPLACE FUNCTION update_push_token_timestamp()
RETURNS TRIGGER AS $$
BEGIN
    NEW.last_used_at = NOW();
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP TRIGGER IF EXISTS trigger_update_push_token_timestamp ON push_tokens;
CREATE TRIGGER trigger_update_push_token_timestamp
    BEFORE UPDATE ON push_tokens
    FOR EACH ROW
    EXECUTE FUNCTION update_push_token_timestamp();

-- Trigger para limpiar geofences inactivos
CREATE OR REPLACE FUNCTION cleanup_old_location_tracking()
RETURNS TRIGGER AS $$
BEGIN
    -- Mantener solo los últimos 100 registros por usuario
    DELETE FROM location_tracking 
    WHERE user_id = NEW.user_id 
    AND id NOT IN (
        SELECT id FROM location_tracking 
        WHERE user_id = NEW.user_id 
        ORDER BY created_at DESC 
        LIMIT 100
    );
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ================================
-- 11. CREAR VISTAS ÚTILES
-- ================================

-- Vista de resumen de notificaciones por usuario
CREATE OR REPLACE VIEW user_notification_summary AS
SELECT 
    pn.user_id,
    COUNT(*) as total_notifications,
    COUNT(*) FILTER (WHERE pn.is_read = false) as unread_count,
    COUNT(*) FILTER (WHERE pn.created_at >= CURRENT_DATE) as today_count,
    COUNT(*) FILTER (WHERE pn.created_at >= CURRENT_DATE - INTERVAL '7 days') as week_count,
    MAX(pn.created_at) as last_notification
FROM push_notifications pn
GROUP BY pn.user_id;

-- Vista de estado de dispositivos IoT
CREATE OR REPLACE VIEW iot_device_status AS
SELECT 
    id.device_id,
    id.device_name,
    id.sensor_type,
    id.status,
    id.battery_level,
    id.signal_strength,
    COUNT(ia.id) as active_alerts,
    MAX(isd.recorded_at) as last_data_received
FROM iot_devices id
LEFT JOIN iot_alerts ia ON id.id = ia.device_id AND ia.is_active = true
LEFT JOIN iot_sensor_data isd ON id.id = isd.device_id
WHERE id.is_active = true
GROUP BY id.id, id.device_id, id.device_name, id.sensor_type, id.status, id.battery_level, id.signal_strength;

-- ================================
-- 12. COMENTARIOS Y DOCUMENTACIÓN
-- ================================

COMMENT ON TABLE push_tokens IS 'Tokens de dispositivos para notificaciones push';
COMMENT ON TABLE user_locations IS 'Ubicaciones GPS de usuarios para geofencing';
COMMENT ON TABLE warehouse_geofences IS 'Definición de áreas geográficas para alertas de ubicación';
COMMENT ON TABLE location_tracking IS 'Historial de tracking de ubicación de usuarios';
COMMENT ON TABLE push_notifications IS 'Notificaciones push geolocalizadas enviadas a usuarios';
COMMENT ON TABLE push_notification_delivery_log IS 'Log detallado de entrega de notificaciones push';
COMMENT ON TABLE notification_permissions IS 'Configuración de permisos de notificaciones por usuario';
COMMENT ON TABLE iot_devices IS 'Dispositivos IoT para monitoreo de sensores';
COMMENT ON TABLE iot_alerts IS 'Alertas generadas por dispositivos IoT';
COMMENT ON TABLE iot_sensor_data IS 'Datos históricos de sensores IoT';

COMMENT ON FUNCTION calculate_distance IS 'Calcula la distancia en metros entre dos coordenadas GPS';
COMMENT ON FUNCTION cleanup_expired_notifications IS 'Elimina notificaciones que han expirado';
COMMENT ON FUNCTION check_geofence_proximity IS 'Verifica proximidad del usuario a geofences activos';

-- ================================
-- 13. VERIFICACIÓN DE MIGRACIÓN
-- ================================

-- Verificar que las tablas se crearon correctamente
DO $$
BEGIN
    -- Verificar tablas principales
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'push_tokens') THEN
        RAISE EXCEPTION 'Tabla push_tokens no creada';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'user_locations') THEN
        RAISE EXCEPTION 'Tabla user_locations no creada';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'push_notifications') THEN
        RAISE EXCEPTION 'Tabla push_notifications no creada';
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'iot_devices') THEN
        RAISE EXCEPTION 'Tabla iot_devices no creada';
    END IF;
    
    -- Verificar funciones
    IF NOT EXISTS (SELECT 1 FROM information_schema.routines WHERE routine_name = 'calculate_distance') THEN
        RAISE EXCEPTION 'Función calculate_distance no creada';
    END IF;
    
    RAISE NOTICE 'Migración completada exitosamente - Sistema de Notificaciones Push Geolocalizadas v1.0';
END $$;
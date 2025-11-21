-- Migración: configurar políticas RLS para sistema de notificaciones push
-- Establecer permisos y seguridad para todas las tablas del sistema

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

DROP POLICY IF EXISTS "Users can delete their own push tokens" ON push_tokens;
CREATE POLICY "Users can delete their own push tokens" 
ON push_tokens FOR DELETE 
USING (auth.uid() = user_id);

-- Políticas para user_locations
DROP POLICY IF EXISTS "Users can view their own locations" ON user_locations;
CREATE POLICY "Users can view their own locations" 
ON user_locations FOR SELECT 
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own locations" ON user_locations;
CREATE POLICY "Users can insert their own locations" 
ON user_locations FOR INSERT 
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own locations" ON user_locations;
CREATE POLICY "Users can update their own locations" 
ON user_locations FOR UPDATE 
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own locations" ON user_locations;
CREATE POLICY "Users can delete their own locations" 
ON user_locations FOR DELETE 
USING (auth.uid() = user_id);

-- Políticas para warehouse_geofences
DROP POLICY IF EXISTS "Authenticated users can view warehouse geofences" ON warehouse_geofences;
CREATE POLICY "Authenticated users can view warehouse geofences" 
ON warehouse_geofences FOR SELECT 
TO authenticated 
USING (is_active = true);

DROP POLICY IF EXISTS "System can insert warehouse geofences" ON warehouse_geofences;
CREATE POLICY "System can insert warehouse geofences" 
ON warehouse_geofences FOR INSERT 
TO service_role 
WITH CHECK (true);

DROP POLICY IF EXISTS "System can update warehouse geofences" ON warehouse_geofences;
CREATE POLICY "System can update warehouse geofences" 
ON warehouse_geofences FOR UPDATE 
TO service_role 
USING (true);

-- Políticas para location_tracking
DROP POLICY IF EXISTS "Users can view their own tracking data" ON location_tracking;
CREATE POLICY "Users can view their own tracking data" 
ON location_tracking FOR SELECT 
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own tracking data" ON location_tracking;
CREATE POLICY "Users can insert their own tracking data" 
ON location_tracking FOR INSERT 
WITH CHECK (auth.uid() = user_id);

-- Políticas para notification_categories
DROP POLICY IF EXISTS "Authenticated users can view notification categories" ON notification_categories;
CREATE POLICY "Authenticated users can view notification categories" 
ON notification_categories FOR SELECT 
TO authenticated 
USING (is_active = true);

-- Políticas para user_notification_category_preferences
DROP POLICY IF EXISTS "Users can view their own category preferences" ON user_notification_category_preferences;
CREATE POLICY "Users can view their own category preferences" 
ON user_notification_category_preferences FOR SELECT 
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own category preferences" ON user_notification_category_preferences;
CREATE POLICY "Users can insert their own category preferences" 
ON user_notification_category_preferences FOR INSERT 
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own category preferences" ON user_notification_category_preferences;
CREATE POLICY "Users can update their own category preferences" 
ON user_notification_category_preferences FOR UPDATE 
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own category preferences" ON user_notification_category_preferences;
CREATE POLICY "Users can delete their own category preferences" 
ON user_notification_category_preferences FOR DELETE 
USING (auth.uid() = user_id);

-- Políticas para location_based_notifications
DROP POLICY IF EXISTS "Users can view their own location notifications" ON location_based_notifications;
CREATE POLICY "Users can view their own location notifications" 
ON location_based_notifications FOR SELECT 
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own location notifications" ON location_based_notifications;
CREATE POLICY "Users can insert their own location notifications" 
ON location_based_notifications FOR INSERT 
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own location notifications" ON location_based_notifications;
CREATE POLICY "Users can update their own location notifications" 
ON location_based_notifications FOR UPDATE 
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can delete their own location notifications" ON location_based_notifications;
CREATE POLICY "Users can delete their own location notifications" 
ON location_based_notifications FOR DELETE 
USING (auth.uid() = user_id);

-- Políticas para push_notifications
DROP POLICY IF EXISTS "Users can view their own push notifications" ON push_notifications;
CREATE POLICY "Users can view their own push notifications" 
ON push_notifications FOR SELECT 
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can insert push notifications" ON push_notifications;
CREATE POLICY "System can insert push notifications" 
ON push_notifications FOR INSERT 
TO service_role 
WITH CHECK (true);

DROP POLICY IF EXISTS "Users can update their own push notifications" ON push_notifications;
CREATE POLICY "Users can update their own push notifications" 
ON push_notifications FOR UPDATE 
USING (auth.uid() = user_id);

-- Políticas para push_notification_delivery_log
DROP POLICY IF EXISTS "Users can view their own delivery logs" ON push_notification_delivery_log;
CREATE POLICY "Users can view their own delivery logs" 
ON push_notification_delivery_log FOR SELECT 
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "System can insert delivery logs" ON push_notification_delivery_log;
CREATE POLICY "System can insert delivery logs" 
ON push_notification_delivery_log FOR INSERT 
TO service_role 
WITH CHECK (true);

DROP POLICY IF EXISTS "System can update delivery logs" ON push_notification_delivery_log;
CREATE POLICY "System can update delivery logs" 
ON push_notification_delivery_log FOR UPDATE 
TO service_role 
USING (true);

-- Políticas para notification_permissions
DROP POLICY IF EXISTS "Users can view their own permissions" ON notification_permissions;
CREATE POLICY "Users can view their own permissions" 
ON notification_permissions FOR SELECT 
USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can insert their own permissions" ON notification_permissions;
CREATE POLICY "Users can insert their own permissions" 
ON notification_permissions FOR INSERT 
WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "Users can update their own permissions" ON notification_permissions;
CREATE POLICY "Users can update their own permissions" 
ON notification_permissions FOR UPDATE 
USING (auth.uid() = user_id);

-- Crear función para limpiar automáticamente tokens push inactivos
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
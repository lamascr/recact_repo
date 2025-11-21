-- Categorías de notificaciones
CREATE TABLE notification_categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(50) NOT NULL UNIQUE,
    display_name VARCHAR(100) NOT NULL,
    description TEXT,
    icon VARCHAR(50), -- nombre del icono
    color VARCHAR(7), -- color hex
    priority_level INTEGER DEFAULT 1, -- 1=low, 2=medium, 3=high, 4=critical
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Preferencias detalladas por categoría
CREATE TABLE user_notification_category_preferences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    category_id UUID REFERENCES notification_categories(id) ON DELETE CASCADE,
    enabled BOOLEAN DEFAULT true,
    channels TEXT[] DEFAULT ARRAY['push'], -- ['push', 'email', 'sms', 'webhook']
    quiet_hours_start TIME,
    quiet_hours_end TIME,
    min_distance_meters INTEGER DEFAULT 0, -- Solo notificar si está a esta distancia mínima
    priority_override VARCHAR(10), -- 'low', 'medium', 'high', 'critical'
    geofence_only BOOLEAN DEFAULT false, -- Solo notificar cuando esté dentro de geofence
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    UNIQUE(user_id, category_id)
);

-- Configuración de notificaciones basadas en ubicación
CREATE TABLE location_based_notifications (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    notification_type VARCHAR(50) NOT NULL, -- 'warehouse_entering', 'warehouse_exiting', 'proximity_alert'
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    trigger_conditions JSONB, -- condiciones que deben cumplirse
    notification_data JSONB, -- datos adicionales
    radius_meters INTEGER, -- radio para alertas de proximidad
    is_active BOOLEAN DEFAULT true,
    last_triggered_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tipos específicos de notificaciones del sistema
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
('compliance', 'Cumplimiento', 'Notificaciones sobre cumplimiento normativo', 'gavel', '#BB8FCE', 3);

-- Índices para optimización
CREATE INDEX idx_user_category_preferences_user ON user_notification_category_preferences(user_id);
CREATE INDEX idx_user_category_preferences_category ON user_notification_category_preferences(category_id);
CREATE INDEX idx_location_based_notifications_user ON location_based_notifications(user_id);
CREATE INDEX idx_location_based_notifications_active ON location_based_notifications(is_active) WHERE is_active = true;
CREATE INDEX idx_location_based_notifications_type ON location_based_notifications(notification_type);

-- Políticas RLS
ALTER TABLE notification_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_notification_category_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_based_notifications ENABLE ROW LEVEL SECURITY;

-- Políticas para notification_categories (solo lectura para usuarios)
CREATE POLICY "Authenticated users can view notification categories" 
ON notification_categories FOR SELECT 
TO authenticated 
USING (is_active = true);

-- Políticas para user_notification_category_preferences
CREATE POLICY "Users can view their own category preferences" 
ON user_notification_category_preferences FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own category preferences" 
ON user_notification_category_preferences FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own category preferences" 
ON user_notification_category_preferences FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own category preferences" 
ON user_notification_category_preferences FOR DELETE 
USING (auth.uid() = user_id);

-- Políticas para location_based_notifications
CREATE POLICY "Users can view their own location notifications" 
ON location_based_notifications FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own location notifications" 
ON location_based_notifications FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own location notifications" 
ON location_based_notifications FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own location notifications" 
ON location_based_notifications FOR DELETE 
USING (auth.uid() = user_id);
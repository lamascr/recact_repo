CREATE TABLE user_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    accuracy DECIMAL(8, 2), -- metros
    location_name TEXT, -- descripción opcional de la ubicación
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla para geofencing de almacenes
CREATE TABLE warehouse_geofences (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    warehouse_id UUID REFERENCES stock_locations(id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    radius_meters INTEGER NOT NULL DEFAULT 100, -- Radio en metros
    is_active BOOLEAN DEFAULT true,
    alert_on_enter BOOLEAN DEFAULT false,
    alert_on_exit BOOLEAN DEFAULT false,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla para tracking de ubicación de usuarios
CREATE TABLE location_tracking (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
    latitude DECIMAL(10, 8) NOT NULL,
    longitude DECIMAL(11, 8) NOT NULL,
    accuracy DECIMAL(8, 2),
    location_source VARCHAR(20) DEFAULT 'gps', -- 'gps', 'network', 'manual'
    session_id UUID, -- Para agrupar sesiones de tracking
    is_within_geofence BOOLEAN DEFAULT false,
    warehouse_id UUID REFERENCES stock_locations(id),
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para optimización
CREATE INDEX idx_user_locations_user_id ON user_locations(user_id);
CREATE INDEX idx_user_locations_active ON user_locations(is_active) WHERE is_active = true;
CREATE INDEX idx_warehouse_geofences_warehouse ON warehouse_geofences(warehouse_id);
CREATE INDEX idx_warehouse_geofences_active ON warehouse_geofences(is_active) WHERE is_active = true;
CREATE INDEX idx_location_tracking_user_id ON location_tracking(user_id);
CREATE INDEX idx_location_tracking_session ON location_tracking(session_id);
CREATE INDEX idx_location_tracking_time ON location_tracking(created_at DESC);

-- Políticas RLS
ALTER TABLE user_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE warehouse_geofences ENABLE ROW LEVEL SECURITY;
ALTER TABLE location_tracking ENABLE ROW LEVEL SECURITY;

-- Políticas para user_locations
CREATE POLICY "Users can view their own locations" 
ON user_locations FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own locations" 
ON user_locations FOR INSERT 
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own locations" 
ON user_locations FOR UPDATE 
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own locations" 
ON user_locations FOR DELETE 
USING (auth.uid() = user_id);

-- Políticas para warehouse_geofences (acceso para usuarios autenticados)
CREATE POLICY "Authenticated users can view warehouse geofences" 
ON warehouse_geofences FOR SELECT 
TO authenticated 
USING (is_active = true);

CREATE POLICY "System can insert warehouse geofences" 
ON warehouse_geofences FOR INSERT 
TO service_role 
WITH CHECK (true);

CREATE POLICY "System can update warehouse geofences" 
ON warehouse_geofences FOR UPDATE 
TO service_role 
USING (true);

-- Políticas para location_tracking
CREATE POLICY "Users can view their own tracking data" 
ON location_tracking FOR SELECT 
USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own tracking data" 
ON location_tracking FOR INSERT 
WITH CHECK (auth.uid() = user_id);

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
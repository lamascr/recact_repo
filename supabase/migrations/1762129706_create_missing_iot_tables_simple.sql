-- Migration: create_missing_iot_tables_simple
-- Created at: 1762129706

-- Crear tablas faltantes para el sistema ML de forma simple

-- Crear tabla de datos de sensores IoT (referenciando sensores existentes)
CREATE TABLE IF NOT EXISTS iot_sensors_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sensor_id UUID REFERENCES iot_sensors(id) ON DELETE CASCADE,
    value NUMERIC NOT NULL,
    reading_unit VARCHAR(50) NOT NULL,
    sensor_type VARCHAR(100) NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    quality_score NUMERIC DEFAULT 1.0,
    anomaly_flag BOOLEAN DEFAULT FALSE,
    raw_data JSONB DEFAULT '{}',
    processed_data JSONB DEFAULT '{}',
    device_status VARCHAR(50) DEFAULT 'active',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear tabla de logs de actividad de usuarios
CREATE TABLE IF NOT EXISTS user_activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID,
    session_id VARCHAR(255),
    action_type VARCHAR(100) NOT NULL,
    action_description TEXT,
    resource_type VARCHAR(100),
    resource_id VARCHAR(255),
    ip_address INET,
    user_agent TEXT,
    session_duration INTEGER, -- en segundos
    actions_per_session INTEGER DEFAULT 1,
    user_type VARCHAR(50) DEFAULT 'user',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear tabla de dispositivos IoT (simplificada)
CREATE TABLE IF NOT EXISTS iot_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    device_type VARCHAR(100) NOT NULL,
    location VARCHAR(255),
    status VARCHAR(50) DEFAULT 'active',
    firmware_version VARCHAR(50),
    last_seen TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Crear índices para optimización
CREATE INDEX IF NOT EXISTS idx_iot_sensors_data_sensor_id ON iot_sensors_data(sensor_id);
CREATE INDEX IF NOT EXISTS idx_iot_sensors_data_timestamp ON iot_sensors_data(timestamp);
CREATE INDEX IF NOT EXISTS idx_iot_sensors_data_sensor_type ON iot_sensors_data(sensor_type);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_user_id ON user_activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_created_at ON user_activity_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_action_type ON user_activity_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_iot_devices_device_id ON iot_devices(device_id);

-- Insertar datos de ejemplo usando sensores existentes
WITH sensor_data AS (
  SELECT id, sensor_type, reading_unit FROM iot_sensors LIMIT 5
)
INSERT INTO iot_sensors_data (sensor_id, value, reading_unit, sensor_type, timestamp, quality_score, anomaly_flag)
SELECT 
    s.id,
    CASE 
        WHEN s.sensor_type = 'temperature' THEN 20.5 + (random() * 10 - 5) + (CASE WHEN random() > 0.95 THEN (random() * 50 + 20) ELSE 0 END)
        WHEN s.sensor_type = 'pressure' THEN 5.0 + (random() * 2 - 1) + (CASE WHEN random() > 0.98 THEN (random() * 10 + 5) ELSE 0 END)
        WHEN s.sensor_type = 'flow_rate' THEN 100.0 + (random() * 20 - 10) + (CASE WHEN random() > 0.97 THEN (random() * 200 + 100) ELSE 0 END)
        WHEN s.sensor_type = 'vibration' THEN 2.5 + (random() * 1 - 0.5) + (CASE WHEN random() > 0.96 THEN (random() * 10 + 5) ELSE 0 END)
        ELSE random() * 100
    END,
    s.reading_unit,
    s.sensor_type,
    NOW() - (random() * INTERVAL '24 hours'),
    0.9 + (random() * 0.1),
    CASE WHEN random() > 0.9 THEN true ELSE false END
FROM sensor_data s
CROSS JOIN generate_series(1, 30) -- 30 lecturas por sensor
ON CONFLICT DO NOTHING;

-- Insertar logs de usuarios de ejemplo
INSERT INTO user_activity_logs (user_id, session_id, action_type, action_description, resource_type, session_duration, actions_per_session, user_type, created_at)
SELECT 
    gen_random_uuid(),
    'session_' || substring(gen_random_uuid()::text, 1, 8),
    CASE (random() * 10)::int % 5
        WHEN 0 THEN 'login'
        WHEN 1 THEN 'view_inventory'
        WHEN 2 THEN 'update_product'
        WHEN 3 THEN 'generate_report'
        ELSE 'bulk_delete'
    END,
    CASE (random() * 10)::int % 5
        WHEN 0 THEN 'Usuario inició sesión en el sistema'
        WHEN 1 THEN 'Visualizó inventario de productos'
        WHEN 2 THEN 'Actualizó información de producto'
        WHEN 3 THEN 'Generó reporte de stock'
        ELSE 'Realizó operación masiva'
    END,
    CASE (random() * 10)::int % 4
        WHEN 0 THEN 'user'
        WHEN 1 THEN 'product'
        WHEN 2 THEN 'report'
        ELSE 'system'
    END,
    300 + (random() * 3600)::int, -- 5 min a 1 hora
    1 + (random() * 50)::int, -- 1 a 50 acciones
    CASE WHEN random() > 0.8 THEN 'admin' ELSE 'user' END,
    NOW() - (random() * INTERVAL '7 days')
FROM generate_series(1, 150) -- 150 logs de actividad
ON CONFLICT DO NOTHING;

-- Insertar algunos dispositivos IoT de ejemplo
INSERT INTO iot_devices (device_id, name, device_type, location, status, firmware_version) VALUES
('device_temp_001', 'Sensor de Temperatura Principal', 'temperature_sensor', 'Almacén A', 'active', 'v2.1.0'),
('device_press_002', 'Sensor de Presión Hidráulica', 'pressure_sensor', 'Línea de Producción 1', 'active', 'v1.8.3'),
('device_flow_003', 'Sensor de Flujo de Agua', 'flow_sensor', 'Sistema de Enfriamiento', 'maintenance', 'v2.0.1'),
('device_vib_004', 'Sensor de Vibración Motor', 'vibration_sensor', 'Motor Principal', 'active', 'v1.9.2'),
('device_air_005', 'Sensor de Calidad del Aire', 'air_quality_sensor', 'Oficina Principal', 'active', 'v2.2.0')
ON CONFLICT (device_id) DO NOTHING;

-- Verificar inserción de datos
SELECT 'iot_sensors_data' as table_name, COUNT(*) as record_count FROM iot_sensors_data
UNION ALL
SELECT 'user_activity_logs' as table_name, COUNT(*) as record_count FROM user_activity_logs
UNION ALL
SELECT 'iot_devices' as table_name, COUNT(*) as record_count FROM iot_devices;;
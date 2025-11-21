-- Migration: create_iot_tables_complete
-- Created at: 1762129664

-- Crear tablas IoT faltantes para el sistema de detección de anomalías

-- Tabla de dispositivos IoT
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

-- Tabla de sensores
CREATE TABLE IF NOT EXISTS iot_sensors (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES iot_devices(id) ON DELETE CASCADE,
    sensor_name VARCHAR(255) NOT NULL,
    sensor_type VARCHAR(100) NOT NULL,
    unit VARCHAR(50) NOT NULL,
    calibration_date TIMESTAMP WITH TIME ZONE,
    last_calibration TIMESTAMP WITH TIME ZONE,
    status VARCHAR(50) DEFAULT 'active',
    metadata JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de datos de sensores
CREATE TABLE IF NOT EXISTS iot_sensors_data (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID REFERENCES iot_devices(id) ON DELETE CASCADE,
    sensor_id UUID REFERENCES iot_sensors(id) ON DELETE CASCADE,
    value NUMERIC NOT NULL,
    unit VARCHAR(50) NOT NULL,
    sensor_type VARCHAR(100) NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    quality_score NUMERIC DEFAULT 1.0,
    anomaly_flag BOOLEAN DEFAULT FALSE,
    raw_data JSONB DEFAULT '{}',
    processed_data JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de logs de actividad de usuarios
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

-- Índices para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_iot_devices_device_id ON iot_devices(device_id);
CREATE INDEX IF NOT EXISTS idx_iot_sensors_device_id ON iot_sensors(device_id);
CREATE INDEX IF NOT EXISTS idx_iot_sensors_data_timestamp ON iot_sensors_data(timestamp);
CREATE INDEX IF NOT EXISTS idx_iot_sensors_data_device_id ON iot_sensors_data(device_id);
CREATE INDEX IF NOT EXISTS idx_iot_sensors_data_sensor_type ON iot_sensors_data(sensor_type);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_user_id ON user_activity_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_created_at ON user_activity_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_user_activity_logs_action_type ON user_activity_logs(action_type);

-- Insertar datos de ejemplo para dispositivos IoT
INSERT INTO iot_devices (device_id, name, device_type, location, status, firmware_version) VALUES
('sensor_001', 'Sensor de Temperatura Principal', 'temperature_sensor', 'Almacén A', 'active', 'v2.1.0'),
('sensor_002', 'Sensor de Presión Hidráulica', 'pressure_sensor', 'Línea de Producción 1', 'active', 'v1.8.3'),
('sensor_003', 'Sensor de Flujo de Agua', 'flow_sensor', 'Sistema de Enfriamiento', 'maintenance', 'v2.0.1'),
('sensor_004', 'Sensor de Vibración Motor', 'vibration_sensor', 'Motor Principal', 'active', 'v1.9.2'),
('sensor_005', 'Sensor de Calidad del Aire', 'air_quality_sensor', 'Oficina Principal', 'active', 'v2.2.0')
ON CONFLICT (device_id) DO NOTHING;

-- Insertar datos de ejemplo para sensores
INSERT INTO iot_sensors (device_id, sensor_name, sensor_type, unit, calibration_date) 
SELECT 
    d.id,
    d.name,
    CASE 
        WHEN d.device_type LIKE '%temperature%' THEN 'temperature'
        WHEN d.device_type LIKE '%pressure%' THEN 'pressure'
        WHEN d.device_type LIKE '%flow%' THEN 'flow_rate'
        WHEN d.device_type LIKE '%vibration%' THEN 'vibration'
        WHEN d.device_type LIKE '%air%' THEN 'air_quality'
        ELSE 'generic'
    END,
    CASE 
        WHEN d.device_type LIKE '%temperature%' THEN '°C'
        WHEN d.device_type LIKE '%pressure%' THEN 'bar'
        WHEN d.device_type LIKE '%flow%' THEN 'L/min'
        WHEN d.device_type LIKE '%vibration%' THEN 'mm/s'
        WHEN d.device_type LIKE '%air%' THEN 'ppm'
        ELSE 'units'
    END,
    NOW() - INTERVAL '30 days'
FROM iot_devices d
WHERE NOT EXISTS (
    SELECT 1 FROM iot_sensors s WHERE s.device_id = d.id
);

-- Insertar datos de ejemplo para lecturas de sensores
INSERT INTO iot_sensors_data (device_id, sensor_id, value, unit, sensor_type, timestamp, quality_score, anomaly_flag)
SELECT 
    s.device_id,
    s.id,
    CASE 
        WHEN s.sensor_type = 'temperature' THEN 20.5 + (random() * 10 - 5) + (CASE WHEN random() > 0.95 THEN (random() * 50 + 20) ELSE 0 END)
        WHEN s.sensor_type = 'pressure' THEN 5.0 + (random() * 2 - 1) + (CASE WHEN random() > 0.98 THEN (random() * 10 + 5) ELSE 0 END)
        WHEN s.sensor_type = 'flow_rate' THEN 100.0 + (random() * 20 - 10) + (CASE WHEN random() > 0.97 THEN (random() * 200 + 100) ELSE 0 END)
        WHEN s.sensor_type = 'vibration' THEN 2.5 + (random() * 1 - 0.5) + (CASE WHEN random() > 0.96 THEN (random() * 10 + 5) ELSE 0 END)
        WHEN s.sensor_type = 'air_quality' THEN 35.0 + (random() * 10 - 5) + (CASE WHEN random() > 0.94 THEN (random() * 100 + 50) ELSE 0 END)
        ELSE random() * 100
    END,
    s.unit,
    s.sensor_type,
    NOW() - (random() * INTERVAL '24 hours'),
    0.9 + (random() * 0.1),
    CASE WHEN random() > 0.9 THEN true ELSE false END
FROM iot_sensors s
CROSS JOIN generate_series(1, 50) -- 50 lecturas por sensor
ON CONFLICT DO NOTHING;

-- Insertar datos de ejemplo para logs de usuarios
INSERT INTO user_activity_logs (user_id, session_id, action_type, action_description, resource_type, session_duration, actions_per_session, user_type, created_at)
SELECT 
    gen_random_uuid(),
    'session_' || generate_random_uuid(),
    CASE (random() * 10)::int % 5
        WHEN 0 THEN 'login'
        WHEN 1 THEN 'view_inventory'
        WHEN 2 THEN 'update_product'
        WHEN 3 THEN 'generate_report'
        ELSE 'bulk_delete'
    END,
    CASE (random() * 10)::int % 5
        WHEN 0 THEN 'Usuario inició sesión'
        WHEN 1 THEN 'Visualizó inventario de productos'
        WHEN 2 THEN 'Actualizó información de producto'
        WHEN 3 THEN 'Generó reporte de stock'
        ELSE 'Eliminó múltiples productos'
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
FROM generate_series(1, 200) -- 200 logs de actividad
ON CONFLICT DO NOTHING;

-- Actualizar estadísticas
SELECT 'iot_devices' as table_name, COUNT(*) as record_count FROM iot_devices
UNION ALL
SELECT 'iot_sensors' as table_name, COUNT(*) as record_count FROM iot_sensors
UNION ALL
SELECT 'iot_sensors_data' as table_name, COUNT(*) as record_count FROM iot_sensors_data
UNION ALL
SELECT 'user_activity_logs' as table_name, COUNT(*) as record_count FROM user_activity_logs;;
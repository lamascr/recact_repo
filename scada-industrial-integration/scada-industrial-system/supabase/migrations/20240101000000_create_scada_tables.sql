-- Migración para tablas del sistema SCADA Industrial
-- Creado: 2024-01-01

-- Tabla de usuarios del sistema SCADA
CREATE TABLE IF NOT EXISTS scada_users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(100) UNIQUE NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(50) NOT NULL DEFAULT 'operator',
    permissions JSONB DEFAULT '{}',
    is_active BOOLEAN DEFAULT true,
    last_login TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de dispositivos industriales
CREATE TABLE IF NOT EXISTS scada_devices (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(200) NOT NULL,
    protocol VARCHAR(50) NOT NULL, -- OPC-UA, Modbus, DNP3, IEC-61850
    ip_address INET NOT NULL,
    port INTEGER NOT NULL,
    status VARCHAR(20) DEFAULT 'disconnected', -- connected, disconnected, error, connecting
    last_connected TIMESTAMP WITH TIME ZONE,
    device_info JSONB DEFAULT '{}',
    configuration JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de tags (variables del sistema)
CREATE TABLE IF NOT EXISTS scada_tags (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    device_id UUID NOT NULL REFERENCES scada_devices(id) ON DELETE CASCADE,
    tag_name VARCHAR(200) NOT NULL,
    tag_type VARCHAR(50) NOT NULL, -- analog, digital, string
    data_type VARCHAR(20) NOT NULL, -- int, float, double, boolean, string
    description TEXT,
    address VARCHAR(100) NOT NULL,
    quality VARCHAR(20) DEFAULT 'Good', -- Good, Bad, Uncertain
    scan_rate INTEGER DEFAULT 1000, -- milliseconds
    enabled BOOLEAN DEFAULT true,
    scaling_factor DECIMAL(10,4) DEFAULT 1.0,
    offset DECIMAL(10,4) DEFAULT 0.0,
    alarm_limits JSONB DEFAULT '{}',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para optimizar consultas
CREATE INDEX IF NOT EXISTS idx_scada_tags_device_id ON scada_tags(device_id);
CREATE INDEX IF NOT EXISTS idx_scada_tags_enabled ON scada_tags(enabled);

-- Tabla de valores históricos de tags
CREATE TABLE IF NOT EXISTS scada_values (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tag_id UUID NOT NULL REFERENCES scada_tags(id) ON DELETE CASCADE,
    value DECIMAL(15,6) NOT NULL,
    quality VARCHAR(20) DEFAULT 'Good',
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW(),
    source VARCHAR(50) DEFAULT 'scan' -- scan, write, calculation
);

-- Índices para optimizar consultas de valores
CREATE INDEX IF NOT EXISTS idx_scada_values_tag_id ON scada_values(tag_id);
CREATE INDEX IF NOT EXISTS idx_scada_values_timestamp ON scada_values(timestamp);
CREATE INDEX IF NOT EXISTS idx_scada_values_tag_timestamp ON scada_values(tag_id, timestamp);

-- Tabla de alarmas
CREATE TABLE IF NOT EXISTS scada_alarms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tag_id UUID NOT NULL REFERENCES scada_tags(id) ON DELETE CASCADE,
    alarm_type VARCHAR(50) NOT NULL, -- HIGH_LIMIT, LOW_LIMIT, QUALITY, COMMUNICATION
    condition_type VARCHAR(20) NOT NULL, -- ABOVE, BELOW, EQUALS, NOT_EQUALS
    threshold_value DECIMAL(15,6) NOT NULL,
    message TEXT NOT NULL,
    severity VARCHAR(20) DEFAULT 'warning', -- critical, warning, info
    active BOOLEAN DEFAULT true,
    acknowledged BOOLEAN DEFAULT false,
    acknowledged_by UUID REFERENCES scada_users(id),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    suppressed BOOLEAN DEFAULT false,
    suppression_reason TEXT,
    suppressed_until TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para alarmas
CREATE INDEX IF NOT EXISTS idx_scada_alarms_tag_id ON scada_alarms(tag_id);
CREATE INDEX IF NOT EXISTS idx_scada_alarms_active ON scada_alarms(active);
CREATE INDEX IF NOT EXISTS idx_scada_alarms_acknowledged ON scada_alarms(acknowledged);
CREATE INDEX IF NOT EXISTS idx_scada_alarms_severity ON scada_alarms(severity);

-- Tabla de eventos del sistema
CREATE TABLE IF NOT EXISTS scada_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(100) NOT NULL,
    event_data JSONB DEFAULT '{}',
    source VARCHAR(50) NOT NULL,
    severity VARCHAR(20) DEFAULT 'info',
    device_id UUID REFERENCES scada_devices(id),
    tag_id UUID REFERENCES scada_tags(id),
    user_id UUID REFERENCES scada_users(id),
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para eventos
CREATE INDEX IF NOT EXISTS idx_scada_events_timestamp ON scada_events(timestamp);
CREATE INDEX IF NOT EXISTS idx_scada_events_source ON scada_events(source);
CREATE INDEX IF NOT EXISTS idx_scada_events_severity ON scada_events(severity);

-- Tabla de tendencias calculadas
CREATE TABLE IF NOT EXISTS scada_trends (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tag_id UUID NOT NULL REFERENCES scada_tags(id) ON DELETE CASCADE,
    time_period VARCHAR(20) NOT NULL, -- hourly, daily, weekly, monthly
    min_value DECIMAL(15,6),
    max_value DECIMAL(15,6),
    avg_value DECIMAL(15,6),
    std_dev DECIMAL(15,6),
    count_values INTEGER DEFAULT 0,
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

-- Índices para tendencias
CREATE INDEX IF NOT EXISTS idx_scada_trends_tag_id ON scada_trends(tag_id);
CREATE INDEX IF NOT EXISTS idx_scada_trends_time_period ON scada_trends(time_period);
CREATE INDEX IF NOT EXISTS idx_scada_trends_timestamp ON scada_trends(timestamp);

-- Tabla de configuraciones del sistema
CREATE TABLE IF NOT EXISTS scada_system_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    config_key VARCHAR(100) UNIQUE NOT NULL,
    config_value JSONB NOT NULL,
    description TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Insertar configuraciones por defecto
INSERT INTO scada_system_config (config_key, config_value, description) VALUES
('scan_intervals', '{"fast": 1000, "normal": 5000, "slow": 30000}', 'Intervalos de escaneo en milisegundos'),
('alarm_settings', '{"escalation_enabled": true, "escalation_time": 300}', 'Configuraciones de alarmas'),
('data_retention', '{"raw_data_days": 30, "trend_data_days": 365}', 'Retención de datos en días'),
('system_limits', '{"max_devices": 1000, "max_tags": 10000, "max_alarms": 5000}', 'Límites del sistema')
ON CONFLICT (config_key) DO NOTHING;

-- Función para actualizar timestamp automático
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para actualizar timestamps
CREATE TRIGGER update_scada_users_updated_at BEFORE UPDATE ON scada_users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_scada_devices_updated_at BEFORE UPDATE ON scada_devices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_scada_tags_updated_at BEFORE UPDATE ON scada_tags
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_scada_alarms_updated_at BEFORE UPDATE ON scada_alarms
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_scada_system_config_updated_at BEFORE UPDATE ON scada_system_config
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Función para purgar datos históricos
CREATE OR REPLACE FUNCTION purge_old_scada_data(retention_days INTEGER DEFAULT 30)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER := 0;
BEGIN
    -- Eliminar valores antiguos
    DELETE FROM scada_values 
    WHERE timestamp < NOW() - INTERVAL '1 day' * retention_days;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    
    -- Eliminar tendencias antiguas (más tiempo de retención)
    DELETE FROM scada_trends 
    WHERE timestamp < NOW() - INTERVAL '1 day' * (retention_days * 12);
    
    -- Eliminar eventos antiguos
    DELETE FROM scada_events 
    WHERE timestamp < NOW() - INTERVAL '1 day' * retention_days;
    
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Políticas RLS (Row Level Security)
ALTER TABLE scada_users ENABLE ROW LEVEL SECURITY;
ALTER TABLE scada_devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE scada_tags ENABLE ROW LEVEL SECURITY;
ALTER TABLE scada_values ENABLE ROW LEVEL SECURITY;
ALTER TABLE scada_alarms ENABLE ROW LEVEL SECURITY;
ALTER TABLE scada_events ENABLE ROW LEVEL SECURITY;
ALTER TABLE scada_trends ENABLE ROW LEVEL SECURITY;
ALTER TABLE scada_system_config ENABLE ROW LEVEL SECURITY;

-- Política para permitir acceso completo a usuarios autenticados (en desarrollo)
-- En producción, se implementarían políticas más restrictivas
CREATE POLICY "Allow all operations for authenticated users" ON scada_users
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON scada_devices
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON scada_tags
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON scada_values
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON scada_alarms
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON scada_events
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON scada_trends
    FOR ALL USING (auth.role() = 'authenticated');

CREATE POLICY "Allow all operations for authenticated users" ON scada_system_config
    FOR ALL USING (auth.role() = 'authenticated');
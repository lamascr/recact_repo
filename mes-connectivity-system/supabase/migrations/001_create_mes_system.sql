-- Esquema de Base de Datos para Sistema MES
-- Creado: 2025-01-15

-- 1. Usuarios del sistema MES
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    email VARCHAR(255) UNIQUE NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL CHECK (role IN ('admin', 'operator', 'supervisor', 'viewer')),
    department VARCHAR(100),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 2. Líneas de producción
CREATE TABLE production_lines (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    location VARCHAR(255) NOT NULL,
    status VARCHAR(50) NOT NULL CHECK (status IN ('running', 'stopped', 'maintenance', 'offline')),
    current_order_id UUID REFERENCES work_orders(id),
    oee_percentage DECIMAL(5,2) DEFAULT 0.0,
    throughput_rate DECIMAL(5,2) DEFAULT 0.0,
    quality_rate DECIMAL(5,2) DEFAULT 0.0,
    availability DECIMAL(5,2) DEFAULT 0.0,
    capacity_units_per_hour INTEGER DEFAULT 0,
    last_maintenance_date TIMESTAMP WITH TIME ZONE,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 3. Órdenes de trabajo
CREATE TABLE work_orders (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    order_number VARCHAR(100) UNIQUE NOT NULL,
    product_id VARCHAR(100) NOT NULL,
    product_name VARCHAR(255) NOT NULL,
    quantity_planned INTEGER NOT NULL,
    quantity_completed INTEGER DEFAULT 0,
    quantity_good INTEGER DEFAULT 0,
    quantity_rejected INTEGER DEFAULT 0,
    status VARCHAR(50) NOT NULL CHECK (status IN ('pending', 'in_progress', 'completed', 'cancelled', 'on_hold')),
    priority VARCHAR(20) NOT NULL CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
    planned_start TIMESTAMP WITH TIME ZONE NOT NULL,
    planned_end TIMESTAMP WITH TIME ZONE NOT NULL,
    actual_start TIMESTAMP WITH TIME ZONE,
    actual_end TIMESTAMP WITH TIME ZONE,
    production_line_id UUID REFERENCES production_lines(id),
    operator_id UUID REFERENCES users(id),
    notes TEXT,
    sap_order_number VARCHAR(100),
    siemens_order_number VARCHAR(100),
    rockwell_order_number VARCHAR(100),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 4. Items de inventario
CREATE TABLE inventory_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    material_code VARCHAR(100) UNIQUE NOT NULL,
    material_name VARCHAR(255) NOT NULL,
    description TEXT,
    category VARCHAR(100) NOT NULL,
    unit_of_measure VARCHAR(50) NOT NULL,
    current_stock INTEGER NOT NULL DEFAULT 0,
    reserved_stock INTEGER DEFAULT 0,
    available_stock INTEGER GENERATED ALWAYS AS (current_stock - reserved_stock) STORED,
    min_stock_level INTEGER NOT NULL DEFAULT 0,
    max_stock_level INTEGER NOT NULL DEFAULT 0,
    reorder_point INTEGER NOT NULL DEFAULT 0,
    location_id UUID REFERENCES inventory_locations(id),
    last_movement TIMESTAMP WITH TIME ZONE,
    cost_per_unit DECIMAL(10,4) NOT NULL DEFAULT 0.0,
    supplier VARCHAR(255),
    lead_time_days INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 5. Ubicaciones de inventario
CREATE TABLE inventory_locations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    description TEXT,
    warehouse VARCHAR(100) NOT NULL,
    zone VARCHAR(100),
    aisle VARCHAR(50),
    shelf VARCHAR(50),
    bin VARCHAR(50),
    capacity INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 6. Movimientos de inventario
CREATE TABLE inventory_movements (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    item_id UUID REFERENCES inventory_items(id) NOT NULL,
    movement_type VARCHAR(50) NOT NULL CHECK (movement_type IN ('in', 'out', 'transfer', 'adjustment')),
    quantity INTEGER NOT NULL,
    unit_cost DECIMAL(10,4),
    total_cost DECIMAL(15,2),
    reference_document VARCHAR(100),
    work_order_id UUID REFERENCES work_orders(id),
    location_from UUID REFERENCES inventory_locations(id),
    location_to UUID REFERENCES inventory_locations(id),
    operator_id UUID REFERENCES users(id) NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 7. Controles de calidad
CREATE TABLE quality_checks (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    work_order_id UUID REFERENCES work_orders(id) NOT NULL,
    check_type VARCHAR(50) NOT NULL CHECK (check_type IN ('incoming', 'in_process', 'final', 'first_article')),
    inspector_id UUID REFERENCES users(id) NOT NULL,
    result VARCHAR(20) NOT NULL CHECK (result IN ('pass', 'fail', 'conditional')),
    measured_values JSONB NOT NULL,
    specification_limits JSONB NOT NULL,
    defects_found INTEGER DEFAULT 0,
    sample_size INTEGER NOT NULL,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 8. Integraciones MES
CREATE TABLE mes_integrations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('SAP', 'Siemens', 'Rockwell', 'Generic')),
    status VARCHAR(50) NOT NULL CHECK (status IN ('connected', 'disconnected', 'error', 'syncing')),
    endpoint VARCHAR(500) NOT NULL,
    auth_type VARCHAR(50) NOT NULL CHECK (auth_type IN ('oauth', 'api_key', 'basic', 'certificate')),
    last_sync TIMESTAMP WITH TIME ZONE,
    sync_frequency INTEGER NOT NULL DEFAULT 5, -- minutos
    is_active BOOLEAN DEFAULT true,
    configuration JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 9. Métricas de producción
CREATE TABLE production_metrics (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    timestamp TIMESTAMP WITH TIME ZONE NOT NULL,
    production_line_id UUID REFERENCES production_lines(id) NOT NULL,
    oee DECIMAL(5,2) NOT NULL,
    availability DECIMAL(5,2) NOT NULL,
    performance DECIMAL(5,2) NOT NULL,
    quality DECIMAL(5,2) NOT NULL,
    throughput INTEGER NOT NULL DEFAULT 0,
    reject_rate DECIMAL(5,2) NOT NULL DEFAULT 0.0,
    downtime_minutes INTEGER NOT NULL DEFAULT 0,
    planned_production_time INTEGER NOT NULL DEFAULT 0,
    actual_production_time INTEGER NOT NULL DEFAULT 0,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 10. Alertas del sistema
CREATE TABLE alerts (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    type VARCHAR(50) NOT NULL CHECK (type IN ('quality', 'production', 'maintenance', 'inventory', 'system')),
    severity VARCHAR(20) NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
    title VARCHAR(255) NOT NULL,
    message TEXT NOT NULL,
    source_id VARCHAR(255) NOT NULL,
    source_type VARCHAR(50) NOT NULL CHECK (source_type IN ('production_line', 'device', 'work_order', 'inventory', 'system')),
    is_acknowledged BOOLEAN DEFAULT false,
    acknowledged_by UUID REFERENCES users(id),
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    is_resolved BOOLEAN DEFAULT false,
    resolved_by UUID REFERENCES users(id),
    resolved_at TIMESTAMP WITH TIME ZONE,
    metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 11. Dispositivos IoT
CREATE TABLE devices (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL CHECK (type IN ('sensor', 'actuator', 'controller', 'plc')),
    protocol VARCHAR(50) NOT NULL CHECK (protocol IN ('opcua', 'modbus', 'mqtt', 'ethernet_ip')),
    endpoint VARCHAR(500) NOT NULL,
    node_id VARCHAR(255),
    status VARCHAR(50) NOT NULL CHECK (status IN ('online', 'offline', 'error', 'maintenance')),
    last_seen TIMESTAMP WITH TIME ZONE,
    production_line_id UUID REFERENCES production_lines(id),
    configuration JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 12. Reportes generados
CREATE TABLE production_reports (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    report_type VARCHAR(50) NOT NULL CHECK (report_type IN ('oee', 'throughput', 'quality', 'downtime', 'summary')),
    period_start TIMESTAMP WITH TIME ZONE NOT NULL,
    period_end TIMESTAMP WITH TIME ZONE NOT NULL,
    production_line_ids UUID[] DEFAULT '{}',
    data JSONB NOT NULL,
    generated_by UUID REFERENCES users(id) NOT NULL,
    generated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    file_path VARCHAR(500),
    format VARCHAR(20) NOT NULL CHECK (format IN ('pdf', 'excel', 'csv', 'json')),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- 13. Logs de sincronización
CREATE TABLE sync_logs (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    integration_id UUID REFERENCES mes_integrations(id) NOT NULL,
    operation VARCHAR(50) NOT NULL CHECK (operation IN ('sync', 'pull', 'push', 'reconciliation')),
    status VARCHAR(20) NOT NULL CHECK (status IN ('success', 'failure', 'partial')),
    records_processed INTEGER DEFAULT 0,
    records_success INTEGER DEFAULT 0,
    records_failed INTEGER DEFAULT 0,
    error_message TEXT,
    details JSONB,
    started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    completed_at TIMESTAMP WITH TIME ZONE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para optimización
CREATE INDEX idx_production_lines_status ON production_lines(status);
CREATE INDEX idx_production_lines_active ON production_lines(is_active);
CREATE INDEX idx_work_orders_status ON work_orders(status);
CREATE INDEX idx_work_orders_line ON work_orders(production_line_id);
CREATE INDEX idx_work_orders_date ON work_orders(planned_start);
CREATE INDEX idx_inventory_items_code ON inventory_items(material_code);
CREATE INDEX idx_inventory_items_location ON inventory_items(location_id);
CREATE INDEX idx_inventory_movements_item ON inventory_movements(item_id);
CREATE INDEX idx_quality_checks_work_order ON quality_checks(work_order_id);
CREATE INDEX idx_mes_integrations_type ON mes_integrations(type);
CREATE INDEX idx_mes_integrations_status ON mes_integrations(status);
CREATE INDEX idx_production_metrics_timestamp ON production_metrics(timestamp);
CREATE INDEX idx_production_metrics_line ON production_metrics(production_line_id);
CREATE INDEX idx_alerts_source ON alerts(source_id, source_type);
CREATE INDEX idx_alerts_severity ON alerts(severity);
CREATE INDEX idx_devices_status ON devices(status);
CREATE INDEX idx_sync_logs_integration ON sync_logs(integration_id);

-- Triggers para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_production_lines_updated_at BEFORE UPDATE ON production_lines
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_work_orders_updated_at BEFORE UPDATE ON work_orders
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_items_updated_at BEFORE UPDATE ON inventory_items
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_alerts_updated_at BEFORE UPDATE ON alerts
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_devices_updated_at BEFORE UPDATE ON devices
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_mes_integrations_updated_at BEFORE UPDATE ON mes_integrations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Datos de ejemplo
INSERT INTO users (id, email, name, role, department) VALUES
('11111111-1111-1111-1111-111111111111', 'admin@company.com', 'Usuario Administrador', 'admin', 'IT'),
('22222222-2222-2222-2222-222222222222', 'supervisor@company.com', 'Supervisor Producción', 'supervisor', 'Producción'),
('33333333-3333-3333-3333-333333333333', 'operator@company.com', 'Operador Línea A', 'operator', 'Producción');

INSERT INTO inventory_locations (name, description, warehouse, zone) VALUES
('Almacén Principal', 'Almacén central de la planta', 'Principal', 'A'),
('Almacén Secundario', 'Almacén de apoyo', 'Secundario', 'B'),
('Zona de Químicos', 'Almacén de productos químicos', 'Químicos', 'C'),
('Zona de Metales', 'Almacén de metales y materiales', 'Metales', 'D');

-- Habilitar Row Level Security
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_lines ENABLE ROW LEVEL SECURITY;
ALTER TABLE work_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE quality_checks ENABLE ROW LEVEL SECURITY;
ALTER TABLE mes_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE devices ENABLE ROW LEVEL SECURITY;
ALTER TABLE production_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE sync_logs ENABLE ROW LEVEL SECURITY;
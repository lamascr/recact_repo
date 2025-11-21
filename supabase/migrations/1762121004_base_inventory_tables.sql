-- Migration: base_inventory_tables
-- Created at: 1762121004

-- Crear tabla de categorías
CREATE TABLE IF NOT EXISTS categories (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    description TEXT,
    parent_id UUID REFERENCES categories(id) ON DELETE SET NULL,
    icon VARCHAR(50),
    color VARCHAR(20),
    display_order INTEGER DEFAULT 0,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear tabla de ubicaciones de stock
CREATE TABLE IF NOT EXISTS stock_locations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE,
    type VARCHAR(50),
    address TEXT,
    capacity INTEGER,
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear tabla principal de productos (valve_products para compatibilidad)
CREATE TABLE IF NOT EXISTS valve_products (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sku TEXT UNIQUE NOT NULL,
    name TEXT NOT NULL,
    description TEXT,
    category_id UUID REFERENCES categories(id),
    location_id UUID REFERENCES stock_locations(id),
    barcode TEXT UNIQUE,
    qr_code TEXT,
    image_url TEXT,
    unit_price DECIMAL(10,2) DEFAULT 0,
    stock_current INTEGER DEFAULT 0,
    stock_minimum INTEGER DEFAULT 0,
    stock_maximum INTEGER DEFAULT 0,
    unit_measure TEXT DEFAULT 'unit',
    is_active BOOLEAN DEFAULT true,
    last_movement_date TIMESTAMPTZ,
    navision_id TEXT,
    created_by UUID,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear alias products para valve_products
CREATE OR REPLACE VIEW products AS 
SELECT * FROM valve_products;

-- Crear tabla de stock de inventario
CREATE TABLE IF NOT EXISTS inventory_stock (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    product_id UUID REFERENCES valve_products(id) ON DELETE CASCADE,
    location_id UUID REFERENCES stock_locations(id) ON DELETE CASCADE,
    quantity DECIMAL(10,2) NOT NULL DEFAULT 0,
    min_stock DECIMAL(10,2) DEFAULT 0,
    max_stock DECIMAL(10,2),
    reorder_point DECIMAL(10,2),
    unit_cost DECIMAL(10,2),
    total_value DECIMAL(10,2),
    last_count_date TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Crear función para updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar triggers
CREATE TRIGGER update_categories_updated_at 
    BEFORE UPDATE ON categories 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_stock_locations_updated_at 
    BEFORE UPDATE ON stock_locations 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_valve_products_updated_at 
    BEFORE UPDATE ON valve_products 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_inventory_stock_updated_at 
    BEFORE UPDATE ON inventory_stock 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Habilitar RLS
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE valve_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_stock ENABLE ROW LEVEL SECURITY;

-- Políticas RLS básicas
CREATE POLICY "Allow authenticated users to read categories" 
    ON categories FOR SELECT 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read stock_locations" 
    ON stock_locations FOR SELECT 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read valve_products" 
    ON valve_products FOR SELECT 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read inventory_stock" 
    ON inventory_stock FOR SELECT 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to insert valve_products" 
    ON valve_products FOR INSERT 
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to insert inventory_stock" 
    ON inventory_stock FOR INSERT 
    WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to update valve_products" 
    ON valve_products FOR UPDATE 
    USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to update inventory_stock" 
    ON inventory_stock FOR UPDATE 
    USING (auth.role() = 'authenticated');

-- Insertar datos de ejemplo
INSERT INTO categories (name, description, color, display_order) VALUES 
('Válvulas de Globo', 'Válvulas de control tipo globo', '#3B82F6', 1),
('Válvulas de Compuerta', 'Válvulas de aislamiento tipo compuerta', '#10B981', 2),
('Válvulas de Bola', 'Válvulas de corte tipo bola', '#F59E0B', 3),
('Válvulas de Mariposa', 'Válvulas de control tipo mariposa', '#8B5CF6', 4),
('Válvulas de Retención', 'Válvulas antiretorno', '#EF4444', 5)
ON CONFLICT DO NOTHING;

INSERT INTO stock_locations (name, code, type, address) VALUES 
('Almacén Principal', 'ALM-01', 'warehouse', 'Av. Industrial 123, Ciudad Industrial'),
('Depósito Norte', 'DEP-N01', 'depot', 'Zona Norte 456, Polígono Industrial'),
('Almacén Sur', 'ALM-S01', 'warehouse', 'Zona Sur 789, Parque Industrial')
ON CONFLICT DO NOTHING;;
CREATE TABLE warehouse_zones (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    zone_code VARCHAR(20) NOT NULL UNIQUE,
    zone_name VARCHAR(100) NOT NULL,
    description TEXT,
    warehouse_type VARCHAR(50) DEFAULT 'principal',
    capacity INTEGER,
    x_position INTEGER,
    y_position INTEGER,
    width INTEGER,
    height INTEGER,
    color VARCHAR(20),
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);
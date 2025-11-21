-- Migration: create_advanced_category_tables_part2
-- Created at: 1762090726

-- Verificar si existe la tabla products antes de crear product_category_mapping
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT FROM information_schema.tables WHERE table_name = 'products') THEN
        RAISE EXCEPTION 'Tabla products no existe';
    END IF;
END $$;

-- Tabla de mapeo producto-categoría
CREATE TABLE IF NOT EXISTS product_category_mapping (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES products(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  is_primary BOOLEAN DEFAULT true,
  confidence_score DECIMAL(3,2) DEFAULT 1.0,
  ai_suggested BOOLEAN DEFAULT false,
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  assigned_by UUID,
  UNIQUE(product_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_mapping_product ON product_category_mapping(product_id);
CREATE INDEX IF NOT EXISTS idx_mapping_category ON product_category_mapping(category_id);
CREATE INDEX IF NOT EXISTS idx_mapping_primary ON product_category_mapping(is_primary);

-- Tabla de esquemas de taxonomía
CREATE TABLE IF NOT EXISTS taxonomy_schemes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  scheme_config JSONB NOT NULL,
  is_active BOOLEAN DEFAULT true,
  version INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de historial de operaciones
CREATE TABLE IF NOT EXISTS category_operations_log (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  operation_type VARCHAR(50) NOT NULL, -- 'create', 'update', 'delete', 'move', 'merge', 'split'
  category_id UUID REFERENCES categories(id) ON DELETE CASCADE,
  previous_data JSONB,
  new_data JSONB,
  user_id UUID,
  operation_data JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_operations_type ON category_operations_log(operation_type);
CREATE INDEX IF NOT EXISTS idx_operations_category ON category_operations_log(category_id);
CREATE INDEX IF NOT EXISTS idx_operations_date ON category_operations_log(created_at);;
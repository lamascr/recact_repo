-- Migration: create_advanced_category_tables_part1
-- Created at: 1762090718

-- Tabla de metadatos personalizados
CREATE TABLE IF NOT EXISTS category_metadata (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  field_name VARCHAR(100) NOT NULL,
  field_type VARCHAR(50) DEFAULT 'text', -- 'text', 'number', 'date', 'boolean', 'select', 'multiselect'
  field_value TEXT,
  field_options JSONB,
  is_required BOOLEAN DEFAULT false,
  validation_rules JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_metadata_category ON category_metadata(category_id);
CREATE INDEX IF NOT EXISTS idx_metadata_field ON category_metadata(field_name);
CREATE UNIQUE INDEX IF NOT EXISTS idx_metadata_unique ON category_metadata(category_id, field_name);

-- Tabla de plantillas de categorías
CREATE TABLE IF NOT EXISTS category_templates (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  template_data JSONB NOT NULL,
  is_default BOOLEAN DEFAULT false,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de analytics de categorías
CREATE TABLE IF NOT EXISTS category_analytics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  date DATE NOT NULL,
  product_count INTEGER DEFAULT 0,
  revenue DECIMAL(15,2) DEFAULT 0,
  profit_margin DECIMAL(5,2) DEFAULT 0,
  usage_frequency INTEGER DEFAULT 0,
  categorization_accuracy DECIMAL(3,2) DEFAULT 0,
  metrics JSONB,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_analytics_category_date ON category_analytics(category_id, date);
CREATE INDEX IF NOT EXISTS idx_analytics_date ON category_analytics(date);;
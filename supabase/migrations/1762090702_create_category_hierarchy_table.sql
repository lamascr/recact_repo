-- Migration: create_category_hierarchy_table
-- Created at: 1762090702

-- Tabla de jerarquía de categorías (estructura de árbol)
CREATE TABLE IF NOT EXISTS category_hierarchy (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  parent_id UUID REFERENCES categories(id) ON DELETE CASCADE,
  level INTEGER NOT NULL,
  order_index INTEGER DEFAULT 0,
  path TEXT NOT NULL,
  left_key INTEGER,
  right_key INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_hierarchy_category ON category_hierarchy(category_id);
CREATE INDEX IF NOT EXISTS idx_hierarchy_parent ON category_hierarchy(parent_id);
CREATE INDEX IF NOT EXISTS idx_hierarchy_level ON category_hierarchy(level);
CREATE INDEX IF NOT EXISTS idx_hierarchy_path ON category_hierarchy(path);;
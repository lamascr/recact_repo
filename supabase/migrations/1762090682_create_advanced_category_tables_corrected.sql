-- Migration: create_advanced_category_tables_corrected
-- Created at: 1762090682

-- Tabla principal de categorías (actualizada)
CREATE TABLE IF NOT EXISTS categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  color VARCHAR(7) DEFAULT '#3B82F6',
  icon VARCHAR(50),
  parent_id UUID REFERENCES categories(id) ON DELETE CASCADE,
  display_order INTEGER DEFAULT 0,
  depth INTEGER DEFAULT 0,
  path TEXT,
  is_active BOOLEAN DEFAULT true,
  version INTEGER DEFAULT 1,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para jerarquía
CREATE INDEX IF NOT EXISTS idx_categories_parent ON categories(parent_id);
CREATE INDEX IF NOT EXISTS idx_categories_depth ON categories(depth);
CREATE INDEX IF NOT EXISTS idx_categories_path ON categories(path);
CREATE INDEX IF NOT EXISTS idx_categories_display_order ON categories(display_order);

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
CREATE INDEX IF NOT EXISTS idx_hierarchy_path ON category_hierarchy(path);

-- Tabla de tags y etiquetas dinámicas
CREATE TABLE IF NOT EXISTS category_tags (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  tag_name VARCHAR(100) NOT NULL,
  tag_type VARCHAR(50) DEFAULT 'custom',
  tag_color VARCHAR(7) DEFAULT '#6B7280',
  priority INTEGER DEFAULT 0,
  is_system_tag BOOLEAN DEFAULT false,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_tags_category ON category_tags(category_id);
CREATE INDEX IF NOT EXISTS idx_tags_name ON category_tags(tag_name);
CREATE INDEX IF NOT EXISTS idx_tags_type ON category_tags(tag_type);
CREATE UNIQUE INDEX IF NOT EXISTS idx_tags_unique ON category_tags(category_id, tag_name);

-- Tabla de relaciones automáticas
CREATE TABLE IF NOT EXISTS category_relations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  source_category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  target_category_id UUID NOT NULL REFERENCES categories(id) ON DELETE CASCADE,
  relation_type VARCHAR(50) NOT NULL, -- 'similar', 'parent-child', 'cross-reference', 'dependency'
  strength DECIMAL(3,2) DEFAULT 0.5, -- 0.0 a 1.0
  auto_generated BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_relations_source ON category_relations(source_category_id);
CREATE INDEX IF NOT EXISTS idx_relations_target ON category_relations(target_category_id);
CREATE INDEX IF NOT EXISTS idx_relations_type ON category_relations(relation_type);
CREATE UNIQUE INDEX IF NOT EXISTS idx_relations_unique ON category_relations(source_category_id, target_category_id, relation_type);;
-- Migration: create_category_tags_and_relations
-- Created at: 1762090710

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
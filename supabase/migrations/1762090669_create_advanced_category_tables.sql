-- Migration: create_advanced_category_tables
-- Created at: 1762090669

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
CREATE INDEX idx_categories_parent ON categories(parent_id);
CREATE INDEX idx_categories_depth ON categories(depth);
CREATE INDEX idx_categories_path ON categories(path);
CREATE INDEX idx_categories_display_order ON categories(display_order);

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

CREATE INDEX idx_hierarchy_category ON category_hierarchy(category_id);
CREATE INDEX idx_hierarchy_parent ON category_hierarchy(parent_id);
CREATE INDEX idx_hierarchy_level ON category_hierarchy(level);
CREATE INDEX idx_hierarchy_path ON category_hierarchy(path);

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

CREATE INDEX idx_tags_category ON category_tags(category_id);
CREATE INDEX idx_tags_name ON category_tags(tag_name);
CREATE INDEX idx_tags_type ON category_tags(tag_type);
CREATE UNIQUE INDEX idx_tags_unique ON category_tags(category_id, tag_name);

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

CREATE INDEX idx_relations_source ON category_relations(source_category_id);
CREATE INDEX idx_relations_target ON category_relations(target_category_id);
CREATE INDEX idx_relations_type ON category_relations(relation_type);
CREATE UNIQUE INDEX idx_relations_unique ON category_relations(source_category_id, target_category_id, relation_type);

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

CREATE INDEX idx_metadata_category ON category_metadata(category_id);
CREATE INDEX idx_metadata_field ON category_metadata(field_name);
CREATE UNIQUE INDEX idx_metadata_unique ON category_metadata(category_id, field_name);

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

CREATE INDEX idx_analytics_category_date ON category_analytics(category_id, date);
CREATE INDEX idx_analytics_date ON category_analytics(date);

-- Tabla de mapeo producto-categoría (actualizada)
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

CREATE INDEX idx_mapping_product ON product_category_mapping(product_id);
CREATE INDEX idx_mapping_category ON product_category_mapping(category_id);
CREATE INDEX idx_mapping_primary ON product_category_mapping(is_primary);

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

CREATE INDEX idx_operations_type ON category_operations_log(operation_type);
CREATE INDEX idx_operations_category ON category_operations_log(category_id);
CREATE INDEX idx_operations_date ON category_operations_log(created_at);

-- Función para actualizar el path y depth de categorías
CREATE OR REPLACE FUNCTION update_category_hierarchy()
RETURNS TRIGGER AS $$
DECLARE
  new_path TEXT;
  new_depth INTEGER;
  parent_depth INTEGER;
BEGIN
  IF TG_OP = 'DELETE' THEN
    RETURN OLD;
  END IF;
  
  -- Calcular profundidad
  IF NEW.parent_id IS NULL THEN
    NEW.depth := 0;
    NEW.path := NEW.id::TEXT;
  ELSE
    SELECT depth, path INTO parent_depth, new_path
    FROM categories
    WHERE id = NEW.parent_id;
    
    IF parent_depth >= 4 THEN
      RAISE EXCEPTION 'Máximo 5 niveles de jerarquía alcanzados';
    END IF;
    
    NEW.depth := parent_depth + 1;
    NEW.path := new_path || '/' || NEW.id::TEXT;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar jerarquía automáticamente
DROP TRIGGER IF EXISTS trigger_update_category_hierarchy ON categories;
CREATE TRIGGER trigger_update_category_hierarchy
  BEFORE INSERT OR UPDATE ON categories
  FOR EACH ROW
  EXECUTE FUNCTION update_category_hierarchy();

-- Función para obtener árbol de categorías
CREATE OR REPLACE FUNCTION get_category_tree(parent_id UUID DEFAULT NULL)
RETURNS TABLE(
  id UUID,
  name VARCHAR(255),
  description TEXT,
  color VARCHAR(7),
  icon VARCHAR(50),
  parent_id UUID,
  depth INTEGER,
  path TEXT,
  display_order INTEGER,
  is_active BOOLEAN,
  product_count INTEGER
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    c.id,
    c.name,
    c.description,
    c.color,
    c.icon,
    c.parent_id,
    c.depth,
    c.path,
    c.display_order,
    c.is_active,
    COALESCE(pcm.product_count, 0) as product_count
  FROM categories c
  LEFT JOIN (
    SELECT 
      category_id,
      COUNT(*) as product_count
    FROM product_category_mapping
    WHERE is_primary = true
    GROUP BY category_id
  ) pcm ON c.id = pcm.category_id
  WHERE (parent_id IS NULL AND c.parent_id IS NULL) OR (parent_id IS NOT NULL AND c.parent_id = parent_id)
  ORDER BY c.display_order, c.name;
END;
$$ LANGUAGE plpgsql;;
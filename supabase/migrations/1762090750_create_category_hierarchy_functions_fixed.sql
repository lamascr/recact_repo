-- Migration: create_category_hierarchy_functions_fixed
-- Created at: 1762090750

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

-- Función para obtener árbol de categorías (parámetro corregido)
CREATE OR REPLACE FUNCTION get_category_tree(root_parent_id UUID DEFAULT NULL)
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
  WHERE (root_parent_id IS NULL AND c.parent_id IS NULL) OR (root_parent_id IS NOT NULL AND c.parent_id = root_parent_id)
  ORDER BY c.display_order, c.name;
END;
$$ LANGUAGE plpgsql;

-- Función para obtener todos los descendientes de una categoría
CREATE OR REPLACE FUNCTION get_category_descendants(target_category_id UUID)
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
  is_active BOOLEAN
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
    c.is_active
  FROM categories c
  WHERE c.path LIKE (SELECT path || '%' FROM categories WHERE id = target_category_id)
    AND c.id != target_category_id
  ORDER BY c.depth, c.display_order, c.name;
END;
$$ LANGUAGE plpgsql;;
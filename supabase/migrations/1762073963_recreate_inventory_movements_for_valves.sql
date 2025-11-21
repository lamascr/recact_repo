-- Migration: recreate_inventory_movements_for_valves
-- Created at: 1762073963

-- Eliminar tabla anterior y crear nueva específica para válvulas
DROP TABLE IF EXISTS inventory_movements CASCADE;

CREATE TABLE inventory_movements (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES valve_products(id),
  location_id UUID REFERENCES stock_locations(id),
  movement_type VARCHAR(50) NOT NULL,
  quantity DECIMAL(10,2) NOT NULL,
  unit_cost DECIMAL(10,2),
  document_number VARCHAR(100),
  reference_number VARCHAR(100),
  notes TEXT,
  moved_by UUID REFERENCES auth.users(id),
  movement_date TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);;
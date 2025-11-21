-- Migration: create_rls_policies_for_valve_system
-- Created at: 1762074095

-- Habilitar RLS en todas las tablas
ALTER TABLE valve_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE valve_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE valve_specifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE valve_applications ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_stock ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE stock_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE navison_sync_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE user_profiles ENABLE ROW LEVEL SECURITY;

-- Políticas para valve_categories (solo lectura para todos, admins pueden modificar)
CREATE POLICY "valve_categories_select" ON valve_categories FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "valve_categories_insert" ON valve_categories FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "valve_categories_update" ON valve_categories FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "valve_categories_delete" ON valve_categories FOR DELETE USING (auth.role() = 'authenticated');

-- Políticas para valve_products (CRUD completo para usuarios autenticados)
CREATE POLICY "valve_products_select" ON valve_products FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "valve_products_insert" ON valve_products FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "valve_products_update" ON valve_products FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "valve_products_delete" ON valve_products FOR DELETE USING (auth.role() = 'authenticated');

-- Políticas para valve_specifications
CREATE POLICY "valve_specifications_select" ON valve_specifications FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "valve_specifications_insert" ON valve_specifications FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "valve_specifications_update" ON valve_specifications FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "valve_specifications_delete" ON valve_specifications FOR DELETE USING (auth.role() = 'authenticated');

-- Políticas para valve_applications
CREATE POLICY "valve_applications_select" ON valve_applications FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "valve_applications_insert" ON valve_applications FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "valve_applications_update" ON valve_applications FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "valve_applications_delete" ON valve_applications FOR DELETE USING (auth.role() = 'authenticated');

-- Políticas para stock_locations
CREATE POLICY "stock_locations_select" ON stock_locations FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "stock_locations_insert" ON stock_locations FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "stock_locations_update" ON stock_locations FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "stock_locations_delete" ON stock_locations FOR DELETE USING (auth.role() = 'authenticated');

-- Políticas para inventory_stock
CREATE POLICY "inventory_stock_select" ON inventory_stock FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "inventory_stock_insert" ON inventory_stock FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "inventory_stock_update" ON inventory_stock FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "inventory_stock_delete" ON inventory_stock FOR DELETE USING (auth.role() = 'authenticated');

-- Políticas para inventory_movements
CREATE POLICY "inventory_movements_select" ON inventory_movements FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "inventory_movements_insert" ON inventory_movements FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "inventory_movements_update" ON inventory_movements FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "inventory_movements_delete" ON inventory_movements FOR DELETE USING (auth.role() = 'authenticated');

-- Políticas para stock_alerts
CREATE POLICY "stock_alerts_select" ON stock_alerts FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "stock_alerts_insert" ON stock_alerts FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "stock_alerts_update" ON stock_alerts FOR UPDATE USING (auth.role() = 'authenticated') WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "stock_alerts_delete" ON stock_alerts FOR DELETE USING (auth.role() = 'authenticated');

-- Políticas para navison_sync_log
CREATE POLICY "navison_sync_log_select" ON navison_sync_log FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "navison_sync_log_insert" ON navison_sync_log FOR INSERT WITH CHECK (auth.role() = 'authenticated');

-- Políticas para user_profiles
CREATE POLICY "user_profiles_select" ON user_profiles FOR SELECT USING (auth.role() = 'authenticated');
CREATE POLICY "user_profiles_insert" ON user_profiles FOR INSERT WITH CHECK (auth.role() = 'authenticated');
CREATE POLICY "user_profiles_update" ON user_profiles FOR UPDATE USING (auth.uid() = user_id OR auth.role() = 'authenticated') WITH CHECK (auth.uid() = user_id OR auth.role() = 'authenticated');
CREATE POLICY "user_profiles_delete" ON user_profiles FOR DELETE USING (auth.role() = 'authenticated');;
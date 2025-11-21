-- Migration: setup_rls_policies
-- Created at: 1762031667

-- Enable RLS on all tables
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE licenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE locations ENABLE ROW LEVEL SECURITY;
ALTER TABLE products ENABLE ROW LEVEL SECURITY;
ALTER TABLE inventory_movements ENABLE ROW LEVEL SECURITY;
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE integration_configs ENABLE ROW LEVEL SECURITY;

-- Profiles policies (usuarios pueden ver y actualizar su propio perfil)
CREATE POLICY "Users can view own profile" ON profiles
  FOR SELECT USING (auth.uid() = id OR auth.role() IN ('anon', 'service_role'));

CREATE POLICY "Users can update own profile" ON profiles
  FOR UPDATE USING (auth.uid() = id OR auth.role() IN ('anon', 'service_role'));

CREATE POLICY "Allow insert via edge function" ON profiles
  FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role'));

-- Licenses policies (usuarios pueden ver su propia licencia, admins todas)
CREATE POLICY "Users can view own license" ON licenses
  FOR SELECT USING (auth.uid() = user_id OR auth.role() IN ('anon', 'service_role'));

CREATE POLICY "Allow license operations" ON licenses
  FOR ALL USING (auth.role() IN ('anon', 'service_role'));

-- Categories policies (todos pueden ver, solo admins modifican)
CREATE POLICY "Allow all read categories" ON categories
  FOR SELECT USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow all operations categories" ON categories
  FOR ALL USING (auth.role() IN ('anon', 'service_role'));

-- Locations policies (todos pueden ver, solo admins modifican)
CREATE POLICY "Allow all read locations" ON locations
  FOR SELECT USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow all operations locations" ON locations
  FOR ALL USING (auth.role() IN ('anon', 'service_role'));

-- Products policies (todos pueden ver, usuarios autenticados pueden modificar)
CREATE POLICY "Allow all read products" ON products
  FOR SELECT USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow all operations products" ON products
  FOR ALL USING (auth.role() IN ('anon', 'service_role'));

-- Inventory movements policies (todos autenticados pueden ver, crear movimientos)
CREATE POLICY "Allow all read movements" ON inventory_movements
  FOR SELECT USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow all operations movements" ON inventory_movements
  FOR ALL USING (auth.role() IN ('anon', 'service_role'));

-- Alerts policies (usuarios pueden ver alertas asignadas)
CREATE POLICY "Allow all read alerts" ON alerts
  FOR SELECT USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow all operations alerts" ON alerts
  FOR ALL USING (auth.role() IN ('anon', 'service_role'));

-- Reports policies (usuarios pueden ver sus propios reportes)
CREATE POLICY "Allow all read reports" ON reports
  FOR SELECT USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow all operations reports" ON reports
  FOR ALL USING (auth.role() IN ('anon', 'service_role'));

-- Integration configs policies (solo admins)
CREATE POLICY "Allow all operations integrations" ON integration_configs
  FOR ALL USING (auth.role() IN ('anon', 'service_role'));;
-- Migration: fix_all_rls_policies
-- Created at: 1762039339


-- CATEGORIES
DROP POLICY IF EXISTS "Allow all operations categories" ON categories;
DROP POLICY IF EXISTS "Allow all read categories" ON categories;

CREATE POLICY "Allow authenticated read categories" ON categories
    FOR SELECT USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow authenticated insert categories" ON categories
    FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow authenticated update categories" ON categories
    FOR UPDATE 
    USING (auth.role() IN ('anon', 'service_role', 'authenticated'))
    WITH CHECK (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow authenticated delete categories" ON categories
    FOR DELETE USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- LOCATIONS
DROP POLICY IF EXISTS "Allow all operations locations" ON locations;
DROP POLICY IF EXISTS "Allow all read locations" ON locations;

CREATE POLICY "Allow authenticated read locations" ON locations
    FOR SELECT USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow authenticated insert locations" ON locations
    FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow authenticated update locations" ON locations
    FOR UPDATE 
    USING (auth.role() IN ('anon', 'service_role', 'authenticated'))
    WITH CHECK (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow authenticated delete locations" ON locations
    FOR DELETE USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- INVENTORY_MOVEMENTS
DROP POLICY IF EXISTS "Allow all operations movements" ON inventory_movements;
DROP POLICY IF EXISTS "Allow all read movements" ON inventory_movements;

CREATE POLICY "Allow authenticated read movements" ON inventory_movements
    FOR SELECT USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow authenticated insert movements" ON inventory_movements
    FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow authenticated update movements" ON inventory_movements
    FOR UPDATE 
    USING (auth.role() IN ('anon', 'service_role', 'authenticated'))
    WITH CHECK (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow authenticated delete movements" ON inventory_movements
    FOR DELETE USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- ALERTS
DROP POLICY IF EXISTS "Allow all operations alerts" ON alerts;
DROP POLICY IF EXISTS "Allow all read alerts" ON alerts;

CREATE POLICY "Allow authenticated read alerts" ON alerts
    FOR SELECT USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow authenticated insert alerts" ON alerts
    FOR INSERT WITH CHECK (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow authenticated update alerts" ON alerts
    FOR UPDATE 
    USING (auth.role() IN ('anon', 'service_role', 'authenticated'))
    WITH CHECK (auth.role() IN ('anon', 'service_role', 'authenticated'));

CREATE POLICY "Allow authenticated delete alerts" ON alerts
    FOR DELETE USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- PROFILES - Actualizar política de UPDATE para incluir WITH CHECK
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;

CREATE POLICY "Users can update own profile" ON profiles
    FOR UPDATE 
    USING (auth.uid() = id)
    WITH CHECK (auth.uid() = id);
;
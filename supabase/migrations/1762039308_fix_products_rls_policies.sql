-- Migration: fix_products_rls_policies
-- Created at: 1762039308


-- Eliminar políticas existentes de products
DROP POLICY IF EXISTS "Allow all operations products" ON products;
DROP POLICY IF EXISTS "Allow all read products" ON products;

-- Crear política para SELECT (lectura)
CREATE POLICY "Allow authenticated read products" ON products
    FOR SELECT
    USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- Crear política para INSERT (crear productos)
CREATE POLICY "Allow authenticated insert products" ON products
    FOR INSERT
    WITH CHECK (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- Crear política para UPDATE (actualizar productos)
CREATE POLICY "Allow authenticated update products" ON products
    FOR UPDATE
    USING (auth.role() IN ('anon', 'service_role', 'authenticated'))
    WITH CHECK (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- Crear política para DELETE (eliminar productos)
CREATE POLICY "Allow authenticated delete products" ON products
    FOR DELETE
    USING (auth.role() IN ('anon', 'service_role', 'authenticated'));
;
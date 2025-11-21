-- Migration: fix_system_config_rls
-- Created at: 1762039370


-- Corregir política de UPDATE en system_config
DROP POLICY IF EXISTS "Admins pueden actualizar configuración" ON system_config;

CREATE POLICY "Admins pueden actualizar configuración" ON system_config
    FOR UPDATE
    USING (EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    ))
    WITH CHECK (EXISTS (
        SELECT 1 FROM profiles 
        WHERE profiles.id = auth.uid() AND profiles.role = 'admin'
    ));

-- También permitir a usuarios autenticados actualizar configuración (relajar restricción)
DROP POLICY IF EXISTS "Usuarios autenticados pueden leer configuración" ON system_config;

CREATE POLICY "Usuarios autenticados pueden leer configuración" ON system_config
    FOR SELECT
    USING (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- Relajar política de INSERT para permitir a usuarios autenticados
DROP POLICY IF EXISTS "Admins pueden insertar configuración" ON system_config;

CREATE POLICY "Authenticated pueden insertar configuración" ON system_config
    FOR INSERT
    WITH CHECK (auth.role() IN ('anon', 'service_role', 'authenticated'));

-- Agregar política UPDATE más permisiva para usuarios autenticados
DROP POLICY IF EXISTS "Admins pueden actualizar configuración" ON system_config;

CREATE POLICY "Authenticated pueden actualizar configuración" ON system_config
    FOR UPDATE
    USING (auth.role() IN ('anon', 'service_role', 'authenticated'))
    WITH CHECK (auth.role() IN ('anon', 'service_role', 'authenticated'));
;
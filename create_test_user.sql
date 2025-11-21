-- Este script crea un usuario de prueba con email: admin@inventario.com / password: Admin123!
-- Nota: Ejecutar manualmente en Supabase Dashboard o vía API

-- El usuario debe ser creado primero vía Supabase Auth UI o API
-- Luego insertar el perfil y licencia con el user_id correspondiente

-- Ejemplo de estructura para documentación:
-- 1. Crear usuario en Supabase Auth Dashboard con:
--    Email: admin@inventario.com
--    Password: Admin123!
--
-- 2. Obtener el user_id del usuario creado
--
-- 3. Insertar perfil:
-- INSERT INTO profiles (id, email, full_name, role, company_name)
-- VALUES ('[user_id]', 'admin@inventario.com', 'Administrador Sistema', 'admin', 'Empresa Demo');
--
-- 4. Insertar licencia activa (30 días):
-- INSERT INTO licenses (user_id, expiration_date, status)
-- VALUES ('[user_id]', NOW() + INTERVAL '30 days', 'active');

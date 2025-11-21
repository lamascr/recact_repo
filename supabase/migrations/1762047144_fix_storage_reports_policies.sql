-- Migration: fix_storage_reports_policies
-- Created at: 1762047144

-- Crear políticas RLS para el bucket reports

-- 1. Permitir SELECT público (leer archivos)
CREATE POLICY "Public Access to reports bucket"
ON storage.objects FOR SELECT
TO public
USING (bucket_id = 'reports');

-- 2. Permitir INSERT para usuarios autenticados (subir archivos)
CREATE POLICY "Authenticated users can upload to reports"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id = 'reports');

-- 3. Permitir INSERT para service_role (Edge Functions)
CREATE POLICY "Service role can upload to reports"
ON storage.objects FOR INSERT
TO service_role
WITH CHECK (bucket_id = 'reports');

-- 4. Permitir UPDATE para service_role
CREATE POLICY "Service role can update reports"
ON storage.objects FOR UPDATE
TO service_role
USING (bucket_id = 'reports');

-- 5. Permitir DELETE para usuarios autenticados
CREATE POLICY "Authenticated users can delete from reports"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id = 'reports');;
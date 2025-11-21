-- =====================================
-- MIGRACIÓN: Fix Reports Table & Bucket
-- Fecha: 2025-11-02
-- Propósito: Corregir constraint de tabla reports y bucket Storage
-- =====================================

-- 1. CORREGIR CONSTRAINT DE TABLA reports (eliminar constraint existente y crear uno nuevo)
ALTER TABLE reports DROP CONSTRAINT IF EXISTS reports_report_type_check;
ALTER TABLE reports ADD CONSTRAINT reports_report_type_check 
    CHECK (report_type IN ('stock', 'movements', 'expirations', 'valuation', 'no_movement', 'custom', 'inventory'));

-- 2. ASEGURAR POLÍTICAS RLS PARA TABLA reports
-- Eliminar políticas existentes si existen
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON reports;
DROP POLICY IF EXISTS "Enable insert for authenticated users only" ON reports;
DROP POLICY IF EXISTS "Enable update for authenticated users only" ON reports;

-- Crear políticas RLS para tabla reports
CREATE POLICY "reports_select_policy" ON reports
    FOR SELECT TO authenticated
    USING (true);

CREATE POLICY "reports_insert_policy" ON reports
    FOR INSERT TO authenticated
    WITH CHECK (true);

CREATE POLICY "reports_update_policy" ON reports
    FOR UPDATE TO authenticated
    USING (true);

-- 3. HABILITAR RLS EN TABLA reports SI NO ESTÁ HABILITADO
ALTER TABLE reports ENABLE ROW LEVEL SECURITY;

-- 4. VERIFICAR/CRAR BUCKET reports EN STORAGE (ejecutar vía Edge Function)
-- NOTA: Esta parte debe ejecutarse llamando al Edge Function create-bucket-reports-temp
-- El bucket debe tener estas configuraciones:
-- - name: 'reports'
-- - public: true
-- - allowed_mime_types: ["application/pdf", "text/html", "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"]
-- - file_size_limit: 10485760 (10MB)

-- 5. POLÍTICAS RLS PARA BUCKET reports
-- Estas políticas permiten acceso público al bucket de reportes
DROP POLICY IF EXISTS "Public Access for reports" ON storage.objects;
DROP POLICY IF EXISTS "Public Upload for reports" ON storage.objects;
DROP POLICY IF EXISTS "Public Update for reports" ON storage.objects;
DROP POLICY IF EXISTS "Public Delete for reports" ON storage.objects;

-- Crear políticas públicas para storage.objects bucket 'reports'
CREATE POLICY "reports_public_select" ON storage.objects
    FOR SELECT TO public
    USING (bucket_id = 'reports');

CREATE POLICY "reports_public_insert" ON storage.objects
    FOR INSERT TO public
    WITH CHECK (bucket_id = 'reports');

CREATE POLICY "reports_public_update" ON storage.objects
    FOR UPDATE TO public
    USING (bucket_id = 'reports');

CREATE POLICY "reports_public_delete" ON storage.objects
    FOR DELETE TO public
    USING (bucket_id = 'reports');
-- Migración inicial del sistema EDI
-- Crear tablas principales para el sistema de intercambio electrónico de datos

-- Tabla de documentos EDI
CREATE TABLE IF NOT EXISTS edi_documents (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    type VARCHAR(50) NOT NULL,
    protocol VARCHAR(20) NOT NULL,
    status VARCHAR(20) DEFAULT 'draft',
    content TEXT NOT NULL,
    processed_content JSONB,
    partner_id UUID REFERENCES edi_partners(id),
    partner_name VARCHAR(255),
    validation_result JSONB,
    metadata JSONB DEFAULT '{}',
    sent_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW(),
    error TEXT
);

-- Tabla de partners EDI
CREATE TABLE IF NOT EXISTS edi_partners (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    type VARCHAR(50) NOT NULL,
    status VARCHAR(20) DEFAULT 'active',
    identifier VARCHAR(255),
    connection_config JSONB DEFAULT '{}',
    edi_config JSONB DEFAULT '{}',
    contact_info JSONB DEFAULT '{}',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de configuraciones EDI
CREATE TABLE IF NOT EXISTS edi_configurations (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    key VARCHAR(255) UNIQUE NOT NULL,
    value JSONB NOT NULL,
    description TEXT,
    type VARCHAR(50) DEFAULT 'general',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de logs del sistema EDI
CREATE TABLE IF NOT EXISTS edi_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    level VARCHAR(10) NOT NULL,
    message TEXT NOT NULL,
    document_id UUID REFERENCES edi_documents(id),
    partner_id UUID REFERENCES edi_partners(id),
    metadata JSONB DEFAULT '{}',
    timestamp TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla de cola de procesamiento
CREATE TABLE IF NOT EXISTS edi_processing_queue (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    job_type VARCHAR(100) NOT NULL,
    job_data JSONB NOT NULL,
    priority INTEGER DEFAULT 0,
    status VARCHAR(20) DEFAULT 'pending',
    scheduled_at TIMESTAMPTZ DEFAULT NOW(),
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    failed_at TIMESTAMPTZ,
    error TEXT,
    result JSONB,
    retries INTEGER DEFAULT 0,
    max_retries INTEGER DEFAULT 3,
    timeout INTEGER DEFAULT 30000,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para optimización
CREATE INDEX IF NOT EXISTS idx_edi_documents_status ON edi_documents(status);
CREATE INDEX IF NOT EXISTS idx_edi_documents_protocol ON edi_documents(protocol);
CREATE INDEX IF NOT EXISTS idx_edi_documents_type ON edi_documents(type);
CREATE INDEX IF NOT EXISTS idx_edi_documents_partner_id ON edi_documents(partner_id);
CREATE INDEX IF NOT EXISTS idx_edi_documents_created_at ON edi_documents(created_at);

CREATE INDEX IF NOT EXISTS idx_edi_partners_type ON edi_partners(type);
CREATE INDEX IF NOT EXISTS idx_edi_partners_status ON edi_partners(status);
CREATE INDEX IF NOT EXISTS idx_edi_partners_name ON edi_partners(name);

CREATE INDEX IF NOT EXISTS idx_edi_logs_level ON edi_logs(level);
CREATE INDEX IF NOT EXISTS idx_edi_logs_document_id ON edi_logs(document_id);
CREATE INDEX IF NOT EXISTS idx_edi_logs_partner_id ON edi_logs(partner_id);
CREATE INDEX IF NOT EXISTS idx_edi_logs_timestamp ON edi_logs(timestamp);

CREATE INDEX IF NOT EXISTS idx_edi_queue_status ON edi_processing_queue(status);
CREATE INDEX IF NOT EXISTS idx_edi_queue_job_type ON edi_processing_queue(job_type);
CREATE INDEX IF NOT EXISTS idx_edi_queue_scheduled_at ON edi_processing_queue(scheduled_at);
CREATE INDEX IF NOT EXISTS idx_edi_queue_priority ON edi_processing_queue(priority);

-- Trigger para actualizar updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE TRIGGER update_edi_documents_updated_at BEFORE UPDATE ON edi_documents
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_edi_partners_updated_at BEFORE UPDATE ON edi_partners
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_edi_configurations_updated_at BEFORE UPDATE ON edi_configurations
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_edi_processing_queue_updated_at BEFORE UPDATE ON edi_processing_queue
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Función para清理 registros antiguos
CREATE OR REPLACE FUNCTION cleanup_old_logs(days_to_keep INTEGER DEFAULT 90)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM edi_logs 
    WHERE timestamp < NOW() - INTERVAL '1 day' * days_to_keep;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Función para obtener estadísticas de documentos
CREATE OR REPLACE FUNCTION get_edi_document_stats(date_from TIMESTAMPTZ DEFAULT NULL, date_to TIMESTAMPTZ DEFAULT NULL)
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'total', COUNT(*),
        'by_type', json_object_agg(doc_type, count),
        'by_protocol', json_object_agg(protocol, count),
        'by_status', json_object_agg(status, count),
        'by_day', json_object_agg(day, count)
    ) INTO result
    FROM (
        SELECT 
            type as doc_type,
            protocol,
            status,
            DATE(created_at) as day,
            COUNT(*) as count
        FROM edi_documents
        WHERE (date_from IS NULL OR created_at >= date_from)
          AND (date_to IS NULL OR created_at <= date_to)
        GROUP BY type, protocol, status, DATE(created_at)
    ) stats;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Función para obtener estadísticas de partners
CREATE OR REPLACE FUNCTION get_edi_partner_stats()
RETURNS JSON AS $$
DECLARE
    result JSON;
BEGIN
    SELECT json_build_object(
        'total', COUNT(*),
        'by_type', json_object_agg(partner_type, count),
        'by_status', json_object_agg(status, count),
        'active_partners', COUNT(*) FILTER (WHERE status = 'active')
    ) INTO result
    FROM (
        SELECT 
            type as partner_type,
            status,
            COUNT(*) as count
        FROM edi_partners
        GROUP BY type, status
    ) stats;
    
    RETURN result;
END;
$$ LANGUAGE plpgsql;

-- Función para limpiar trabajos de cola antiguos
CREATE OR REPLACE FUNCTION cleanup_old_queue_jobs(days_to_keep INTEGER DEFAULT 30)
RETURNS INTEGER AS $$
DECLARE
    deleted_count INTEGER;
BEGIN
    DELETE FROM edi_processing_queue 
    WHERE status IN ('completed', 'failed')
      AND updated_at < NOW() - INTERVAL '1 day' * days_to_keep;
    
    GET DIAGNOSTICS deleted_count = ROW_COUNT;
    RETURN deleted_count;
END;
$$ LANGUAGE plpgsql;

-- Insertar configuraciones por defecto
INSERT INTO edi_configurations (key, value, description, type) VALUES
('edi_processing_timeout', '30000', 'Timeout por defecto para procesamiento EDI en ms', 'processing'),
('edi_validation_strict', 'true', 'Validación estricta habilitada', 'validation'),
('edi_batch_size', '100', 'Tamaño de lote para procesamiento por lotes', 'processing'),
('edi_max_file_size', '10485760', 'Tamaño máximo de archivo EDI en bytes', 'processing'),
('notification_email_enabled', 'true', 'Notificaciones por email habilitadas', 'notification'),
('queue_cleanup_interval', '86400', 'Intervalo de limpieza de cola en segundos', 'maintenance')
ON CONFLICT (key) DO NOTHING;

-- Insertar tipos de partners por defecto
CREATE TYPE IF NOT EXISTS partner_type_enum AS ENUM ('supplier', 'customer', 'carrier', 'warehouse', 'bank');
CREATE TYPE IF NOT EXISTS partner_status_enum AS ENUM ('active', 'inactive', 'testing', 'error');

-- Función para validar configuración de partner
CREATE OR REPLACE FUNCTION validate_partner_config(config JSONB)
RETURNS BOOLEAN AS $$
BEGIN
    -- Validar que la configuración tiene los campos mínimos requeridos
    RETURN (
        config ? 'delivery_method' AND
        config ? 'protocols' AND
        jsonb_typeof(config->'protocols') = 'array' AND
        jsonb_array_length(config->'protocols') > 0
    );
END;
$$ LANGUAGE plpgsql;

-- Función para obtener próximos trabajos pendientes
CREATE OR REPLACE FUNCTION get_next_pending_jobs(job_type_param VARCHAR DEFAULT NULL, limit_param INTEGER DEFAULT 10)
RETURNS TABLE(
    id UUID,
    job_type VARCHAR,
    job_data JSONB,
    priority INTEGER,
    created_at TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        pq.id,
        pq.job_type,
        pq.job_data,
        pq.priority,
        pq.created_at
    FROM edi_processing_queue pq
    WHERE pq.status = 'pending'
      AND pq.scheduled_at <= NOW()
      AND (job_type_param IS NULL OR pq.job_type = job_type_param)
    ORDER BY pq.priority DESC, pq.created_at ASC
    LIMIT limit_param;
END;
$$ LANGUAGE plpgsql;

-- Función para obtener logs recientes
CREATE OR REPLACE FUNCTION get_recent_logs(
    level_param VARCHAR DEFAULT NULL,
    document_id_param UUID DEFAULT NULL,
    partner_id_param UUID DEFAULT NULL,
    hours_back INTEGER DEFAULT 24,
    limit_param INTEGER DEFAULT 100
)
RETURNS TABLE(
    id UUID,
    level VARCHAR,
    message TEXT,
    document_id UUID,
    partner_id UUID,
    metadata JSONB,
    timestamp TIMESTAMPTZ
) AS $$
BEGIN
    RETURN QUERY
    SELECT 
        l.id,
        l.level,
        l.message,
        l.document_id,
        l.partner_id,
        l.metadata,
        l.timestamp
    FROM edi_logs l
    WHERE (level_param IS NULL OR l.level = level_param)
      AND (document_id_param IS NULL OR l.document_id = document_id_param)
      AND (partner_id_param IS NULL OR l.partner_id = partner_id_param)
      AND l.timestamp >= NOW() - INTERVAL '1 hour' * hours_back
    ORDER BY l.timestamp DESC
    LIMIT limit_param;
END;
$$ LANGUAGE plpgsql;

-- Política de seguridad RLS (Row Level Security)
ALTER TABLE edi_documents ENABLE ROW LEVEL SECURITY;
ALTER TABLE edi_partners ENABLE ROW LEVEL SECURITY;
ALTER TABLE edi_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE edi_processing_queue ENABLE ROW LEVEL SECURITY;

-- Políticas RLS básicas (ajustar según necesidades de seguridad)
CREATE POLICY "Allow authenticated users to read documents" ON edi_documents
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to insert documents" ON edi_documents
    FOR INSERT WITH CHECK (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to update documents" ON edi_documents
    FOR UPDATE USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to delete documents" ON edi_documents
    FOR DELETE USING (auth.role() = 'authenticated');

-- Políticas similares para otras tablas...
CREATE POLICY "Allow authenticated users to read partners" ON edi_partners
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read logs" ON edi_logs
    FOR SELECT USING (auth.role() = 'authenticated');

CREATE POLICY "Allow authenticated users to read queue" ON edi_processing_queue
    FOR SELECT USING (auth.role() = 'authenticated');

-- Comentarios para documentación
COMMENT ON TABLE edi_documents IS 'Tabla principal para almacenar documentos EDI procesados';
COMMENT ON TABLE edi_partners IS 'Tabla de partners comerciales (proveedores, clientes, transportistas)';
COMMENT ON TABLE edi_configurations IS 'Configuraciones del sistema EDI';
COMMENT ON TABLE edi_logs IS 'Logs del sistema para auditoría y debugging';
COMMENT ON TABLE edi_processing_queue IS 'Cola de trabajos para procesamiento asíncrono EDI';

COMMENT ON COLUMN edi_documents.type IS 'Tipo de documento EDI (ORDERS, INVOIC, DESADV, etc.)';
COMMENT ON COLUMN edi_documents.protocol IS 'Protocolo EDI utilizado (edifact, x12, xml, json)';
COMMENT ON COLUMN edi_documents.status IS 'Estado del documento (draft, pending, validated, processed, error)';
COMMENT ON COLUMN edi_documents.content IS 'Contenido original del documento EDI';
COMMENT ON COLUMN edi_documents.processed_content IS 'Contenido procesado y enriquecido';
COMMENT ON COLUMN edi_documents.validation_result IS 'Resultado de validación del documento';
COMMENT ON COLUMN edi_documents.partner_id IS 'Referencia al partner comercial';

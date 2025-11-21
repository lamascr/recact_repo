-- Migration: create_documentation_translations_system
-- Created at: 1762126773

-- Sistema de documentación multiidioma automática
-- Tabla principal para documentos traducidos
CREATE TABLE documentation_translations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  title VARCHAR(500) NOT NULL,
  language VARCHAR(5) NOT NULL,
  type VARCHAR(50) NOT NULL DEFAULT 'documentation',
  format VARCHAR(20) NOT NULL DEFAULT 'markdown',
  content JSONB NOT NULL,
  original_doc_id UUID REFERENCES documentation_translations(id),
  source_language VARCHAR(5),
  metadata JSONB DEFAULT '{}',
  quality_score DECIMAL(3,2) DEFAULT 0.0,
  validation_status VARCHAR(20) DEFAULT 'pending',
  validation_issues JSONB DEFAULT '[]',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  source_updated_at TIMESTAMPTZ,
  translation_method VARCHAR(20) DEFAULT 'automatic'
);

-- Índices para optimizar consultas
CREATE INDEX idx_doc_translations_language ON documentation_translations(language);
CREATE INDEX idx_doc_translations_original ON documentation_translations(original_doc_id);
CREATE INDEX idx_doc_translations_type ON documentation_translations(type);
CREATE INDEX idx_doc_translations_quality ON documentation_translations(quality_score);
CREATE INDEX idx_doc_translations_status ON documentation_translations(validation_status);

-- Tabla para métricas de calidad detalladas
CREATE TABLE documentation_quality_metrics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  document_id UUID REFERENCES documentation_translations(id) ON DELETE CASCADE,
  accuracy_score DECIMAL(3,2),
  fluency_score DECIMAL(3,2),
  adequacy_score DECIMAL(3,2),
  completeness_score DECIMAL(3,2),
  terminology_score DECIMAL(3,2),
  overall_score DECIMAL(3,2),
  validation_issues JSONB DEFAULT '[]',
  recommendations JSONB DEFAULT '[]',
  validated_at TIMESTAMPTZ DEFAULT NOW(),
  validator_version VARCHAR(20) DEFAULT '1.0'
);

CREATE INDEX idx_quality_metrics_doc ON documentation_quality_metrics(document_id);
CREATE INDEX idx_quality_metrics_score ON documentation_quality_metrics(overall_score);

-- Tabla para historial de traducciones
CREATE TABLE documentation_translation_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  document_id UUID REFERENCES documentation_translations(id) ON DELETE CASCADE,
  action_type VARCHAR(30) NOT NULL,
  previous_content JSONB,
  new_content JSONB,
  changes_summary JSONB,
  triggered_by VARCHAR(50),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_translation_history_doc ON documentation_translation_history(document_id);
CREATE INDEX idx_translation_history_action ON documentation_translation_history(action_type);
CREATE INDEX idx_translation_history_date ON documentation_translation_history(created_at);

-- Tabla para configuraciones de exportación
CREATE TABLE documentation_export_configs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  description TEXT,
  languages JSONB NOT NULL,
  formats JSONB NOT NULL,
  include_metadata BOOLEAN DEFAULT true,
  custom_structure JSONB,
  filters JSONB DEFAULT '{}',
  schedule_config JSONB,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_export_configs_active ON documentation_export_configs(is_active);

-- Tabla para logs de exportación
CREATE TABLE documentation_export_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  config_id UUID REFERENCES documentation_export_configs(id),
  export_type VARCHAR(30) NOT NULL,
  documents_count INTEGER,
  languages_count INTEGER,
  formats_count INTEGER,
  export_status VARCHAR(20) DEFAULT 'pending',
  error_message TEXT,
  export_data JSONB,
  file_path VARCHAR(500),
  file_size INTEGER,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);

CREATE INDEX idx_export_logs_config ON documentation_export_logs(config_id);
CREATE INDEX idx_export_logs_status ON documentation_export_logs(export_status);
CREATE INDEX idx_export_logs_date ON documentation_export_logs(created_at);

-- Tabla para integraciones externas
CREATE TABLE documentation_external_integrations (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  name VARCHAR(100) NOT NULL,
  type VARCHAR(50) NOT NULL,
  provider VARCHAR(50) NOT NULL,
  config JSONB NOT NULL,
  credentials JSONB,
  is_active BOOLEAN DEFAULT true,
  last_sync TIMESTAMPTZ,
  sync_status VARCHAR(20) DEFAULT 'idle',
  error_count INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_external_integrations_active ON documentation_external_integrations(is_active);
CREATE INDEX idx_external_integrations_sync ON documentation_external_integrations(sync_status);

-- Tabla para jobs de procesamiento automático
CREATE TABLE documentation_processing_jobs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  job_type VARCHAR(30) NOT NULL,
  status VARCHAR(20) DEFAULT 'pending',
  config JSONB NOT NULL,
  progress INTEGER DEFAULT 0,
  total_items INTEGER DEFAULT 0,
  current_item VARCHAR(200),
  error_message TEXT,
  result_data JSONB,
  started_at TIMESTAMPTZ,
  completed_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_processing_jobs_status ON documentation_processing_jobs(status);
CREATE INDEX idx_processing_jobs_type ON documentation_processing_jobs(job_type);
CREATE INDEX idx_processing_jobs_date ON documentation_processing_jobs(created_at);

-- Función para actualizar el timestamp updated_at automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at
CREATE TRIGGER update_documentation_translations_updated_at 
  BEFORE UPDATE ON documentation_translations 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_export_configs_updated_at 
  BEFORE UPDATE ON documentation_export_configs 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_external_integrations_updated_at 
  BEFORE UPDATE ON documentation_external_integrations 
  FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Función para calcular puntuación de calidad general
CREATE OR REPLACE FUNCTION calculate_quality_score(
  accuracy DECIMAL, 
  fluency DECIMAL, 
  adequacy DECIMAL, 
  completeness DECIMAL,
  terminology DECIMAL
) RETURNS DECIMAL AS $$
BEGIN
  RETURN ROUND(
    (accuracy * 0.3 + fluency * 0.2 + adequacy * 0.25 + completeness * 0.15 + terminology * 0.1),
    2
  );
END;
$$ LANGUAGE plpgsql;

-- Función para obtener estadísticas de traducción por idioma
CREATE OR REPLACE FUNCTION get_translation_stats(lang_code VARCHAR(5))
RETURNS TABLE (
  language VARCHAR(5),
  total_documents BIGINT,
  avg_quality_score DECIMAL,
  validated_count BIGINT,
  pending_count BIGINT,
  needs_review_count BIGINT
) AS $$
BEGIN
  RETURN QUERY
  SELECT 
    d.language,
    COUNT(*) as total_documents,
    ROUND(AVG(d.quality_score), 2) as avg_quality_score,
    COUNT(*) FILTER (WHERE d.validation_status = 'validated') as validated_count,
    COUNT(*) FILTER (WHERE d.validation_status = 'pending') as pending_count,
    COUNT(*) FILTER (WHERE d.validation_status = 'needs_review') as needs_review_count
  FROM documentation_translations d
  WHERE d.language = lang_code
  GROUP BY d.language;
END;
$$ LANGUAGE plpgsql;

-- Función para sincronizar traducciones automáticamente
CREATE OR REPLACE FUNCTION sync_translations_for_document(source_doc_id UUID)
RETURNS INTEGER AS $$
DECLARE
  updated_count INTEGER := 0;
  translated_doc RECORD;
BEGIN
  -- Buscar traducciones existentes del documento
  FOR translated_doc IN
    SELECT * FROM documentation_translations 
    WHERE original_doc_id = source_doc_id AND language != (SELECT language FROM documentation_translations WHERE id = source_doc_id)
  LOOP
    -- Aquí iría la lógica de sincronización
    -- Por ahora incrementar el contador
    updated_count := updated_count + 1;
  END LOOP;
  
  RETURN updated_count;
END;
$$ LANGUAGE plpgsql;

-- Vista para resumen de calidad por idioma
CREATE VIEW documentation_quality_summary AS
SELECT 
  language,
  COUNT(*) as total_documents,
  ROUND(AVG(quality_score), 2) as avg_quality_score,
  COUNT(*) FILTER (WHERE validation_status = 'validated') as validated,
  COUNT(*) FILTER (WHERE validation_status = 'pending') as pending,
  COUNT(*) FILTER (WHERE validation_status = 'needs_review') as needs_review,
  COUNT(*) FILTER (WHERE quality_score < 0.6) as low_quality,
  COUNT(*) FILTER (WHERE quality_score >= 0.8) as high_quality
FROM documentation_translations
GROUP BY language;

-- Permisos RLS (Row Level Security)
ALTER TABLE documentation_translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentation_quality_metrics ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentation_translation_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentation_export_configs ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentation_export_logs ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentation_external_integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE documentation_processing_jobs ENABLE ROW LEVEL SECURITY;

-- Políticas RLS básicas (permitir acceso completo para desarrollo)
-- En producción, estas políticas deberían ser más restrictivas
CREATE POLICY "Allow all operations on documentation_translations" ON documentation_translations
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on documentation_quality_metrics" ON documentation_quality_metrics
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on documentation_translation_history" ON documentation_translation_history
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on documentation_export_configs" ON documentation_export_configs
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on documentation_export_logs" ON documentation_export_logs
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on documentation_external_integrations" ON documentation_external_integrations
  FOR ALL USING (true) WITH CHECK (true);

CREATE POLICY "Allow all operations on documentation_processing_jobs" ON documentation_processing_jobs
  FOR ALL USING (true) WITH CHECK (true);

-- Insertar configuraciones iniciales
INSERT INTO documentation_export_configs (name, description, languages, formats, include_metadata) VALUES
('Documentación Completa', 'Exportación completa de toda la documentación', 
 '["es", "en", "fr", "de", "it", "zh", "ja"]', 
 '["pdf", "html", "markdown"]', 
 true),
('Solo Inglés', 'Documentación en inglés únicamente', 
 '["en"]', 
 '["pdf", "html"]', 
 false),
('Desarrolladores', 'Documentación técnica para desarrolladores', 
 '["es", "en"]', 
 '["markdown", "html"]', 
 true);

-- Insertar integraciones externas de ejemplo
INSERT INTO documentation_external_integrations (name, type, provider, config, is_active) VALUES
('Sistema de Traducción Corporativo', 'translation_service', 'corporate_api', 
 '{"endpoint": "https://api.corporate-translate.com", "timeout": 30}', 
 true),
('Glossario Técnico', 'terminology_service', 'technical_glossary', 
 '{"source": "internal_db", "categories": ["technical", "legal", "medical"]}', 
 true),
('Sistema de Revisión', 'review_service', 'human_review', 
 '{"reviewers": ["team_lead", "subject_expert"], "approval_required": true}', 
 true);;
-- Migration: create_search_system_policies_and_data
-- Created at: 1762089874

-- Políticas RLS (Row Level Security)
ALTER TABLE search_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_suggestions ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_preferences ENABLE ROW LEVEL SECURITY;
ALTER TABLE saved_searches ENABLE ROW LEVEL SECURITY;
ALTER TABLE search_synonyms ENABLE ROW LEVEL SECURITY;
ALTER TABLE advanced_search_logs ENABLE ROW LEVEL SECURITY;

-- Políticas para historial de búsquedas
CREATE POLICY "Users can view own search history" ON search_history FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own search history" ON search_history FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Políticas para preferencias de búsqueda
CREATE POLICY "Users can view own search preferences" ON search_preferences FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own search preferences" ON search_preferences FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own search preferences" ON search_preferences FOR UPDATE USING (auth.uid() = user_id);

-- Políticas para búsquedas guardadas
CREATE POLICY "Users can view own saved searches" ON saved_searches FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can view public saved searches" ON saved_searches FOR SELECT USING (is_public = true);
CREATE POLICY "Users can insert own saved searches" ON saved_searches FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update own saved searches" ON saved_searches FOR UPDATE USING (auth.uid() = user_id);
CREATE POLICY "Users can delete own saved searches" ON saved_searches FOR DELETE USING (auth.uid() = user_id);

-- Políticas para análisis (solo lectura para usuarios)
CREATE POLICY "Users can view search analytics" ON search_analytics FOR SELECT TO authenticated USING (true);

-- Políticas para sugerencias (lectura pública, escritura solo admin)
CREATE POLICY "Anyone can view search suggestions" ON search_suggestions FOR SELECT TO authenticated USING (true);

-- Políticas para sinónimos (lectura pública, escritura solo admin)
CREATE POLICY "Anyone can view search synonyms" ON search_synonyms FOR SELECT TO authenticated USING (true);

-- Políticas para logs avanzados
CREATE POLICY "Users can view own advanced search logs" ON advanced_search_logs FOR SELECT USING (auth.uid() = user_id);
CREATE POLICY "Users can insert own advanced search logs" ON advanced_search_logs FOR INSERT WITH CHECK (auth.uid() = user_id);

-- Datos iniciales para sinónimos comunes
INSERT INTO search_synonyms (term_spanish, term_english, category, confidence_score) VALUES
('alta presión', 'high pressure', 'Válvulas de Presión', 1.0),
('acero inoxidable', 'stainless steel', 'Válvulas de Globo', 1.0),
('automática', 'automatic', 'Válvulas Automáticas', 1.0),
('manual', 'hand operated', 'Válvulas Manuales', 1.0),
('brida', 'flange', 'Válvulas de Brida', 1.0),
('roscada', 'threaded', 'Válvulas Roscadas', 1.0),
('mariposa', 'butterfly', 'Válvulas de Mariposa', 1.0),
('compuerta', 'gate', 'Válvulas de Compuerta', 1.0),
('globo', 'globe', 'Válvulas de Globo', 1.0),
('bolilla', 'ball', 'Válvulas de Bolilla', 1.0),
('retención', 'check', 'Válvulas de Retención', 1.0),
('diafragma', 'diaphragm', 'Válvulas de Diafragma', 1.0),
('presión', 'pressure', null, 1.0),
('temperatura', 'temperature', null, 1.0),
('flujo', 'flow', null, 1.0),
('DN', 'DN', null, 1.0),
('NPS', 'NPS', null, 1.0),
('PSI', 'PSI', null, 1.0),
('BAR', 'BAR', null, 1.0),
('ANSI', 'ANSI', null, 1.0),
('ISO', 'ISO', null, 1.0),
('API', 'API', null, 1.0),
('DIN', 'DIN', null, 1.0);;
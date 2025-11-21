-- Migration: create_search_system_tables_base
-- Created at: 1762089861

-- Tabla para historial de búsquedas
CREATE TABLE IF NOT EXISTS search_history (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  search_query TEXT NOT NULL,
  search_type VARCHAR(50) DEFAULT 'text', -- text, voice, image
  semantic_analysis JSONB,
  results_count INTEGER DEFAULT 0,
  search_duration_ms INTEGER,
  clicked_results JSONB, -- Array de IDs de resultados clickeados
  ip_address INET,
  user_agent TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para análisis de búsquedas
CREATE TABLE IF NOT EXISTS search_analytics (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  search_query TEXT NOT NULL,
  category VARCHAR(100),
  manufacturer VARCHAR(100),
  intent_detected VARCHAR(100),
  entities_found JSONB,
  processing_time_ms INTEGER,
  results_count INTEGER,
  avg_relevance_score DECIMAL(5,2),
  user_satisfaction_score INTEGER,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para sugerencias de búsqueda
CREATE TABLE IF NOT EXISTS search_suggestions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  suggestion_text TEXT NOT NULL,
  suggestion_type VARCHAR(50) NOT NULL, -- query, category, manufacturer, recent
  category VARCHAR(100),
  manufacturer VARCHAR(100),
  usage_count INTEGER DEFAULT 0,
  success_rate DECIMAL(5,2) DEFAULT 0.0,
  last_used_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para preferencias de búsqueda del usuario
CREATE TABLE IF NOT EXISTS search_preferences (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  preferred_categories TEXT[] DEFAULT '{}',
  preferred_manufacturers TEXT[] DEFAULT '{}',
  preferred_price_range_min DECIMAL(10,2) DEFAULT 0,
  preferred_price_range_max DECIMAL(10,2) DEFAULT 10000,
  preferred_locations TEXT[] DEFAULT '{}',
  search_language VARCHAR(10) DEFAULT 'es',
  voice_search_enabled BOOLEAN DEFAULT true,
  image_search_enabled BOOLEAN DEFAULT true,
  auto_apply_filters BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para búsquedas favoritas/compartidas
CREATE TABLE IF NOT EXISTS saved_searches (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  search_name VARCHAR(255),
  search_query TEXT NOT NULL,
  search_filters JSONB,
  is_favorite BOOLEAN DEFAULT false,
  is_public BOOLEAN DEFAULT false,
  share_token VARCHAR(100) UNIQUE,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para sinónimos y mapping semántico
CREATE TABLE IF NOT EXISTS search_synonyms (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  term_spanish VARCHAR(255) NOT NULL,
  term_english VARCHAR(255) NOT NULL,
  category VARCHAR(100),
  manufacturer VARCHAR(100),
  confidence_score DECIMAL(5,2) DEFAULT 1.0,
  usage_count INTEGER DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(term_spanish, term_english)
);

-- Tabla para logs de voz y búsqueda de imágenes
CREATE TABLE IF NOT EXISTS advanced_search_logs (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id),
  search_id UUID REFERENCES search_history(id),
  search_type VARCHAR(50), -- voice, image
  input_data JSONB, -- Transcripts, image metadata, etc.
  processing_results JSONB,
  confidence_score DECIMAL(5,2),
  language_detected VARCHAR(10),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para mejorar rendimiento
CREATE INDEX IF NOT EXISTS idx_search_history_user_id ON search_history(user_id);
CREATE INDEX IF NOT EXISTS idx_search_history_created_at ON search_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_search_history_query ON search_history USING gin(to_tsvector('spanish', search_query));
CREATE INDEX IF NOT EXISTS idx_search_analytics_query ON search_analytics(search_query);
CREATE INDEX IF NOT EXISTS idx_search_analytics_category ON search_analytics(category);
CREATE INDEX IF NOT EXISTS idx_search_analytics_manufacturer ON search_analytics(manufacturer);
CREATE INDEX IF NOT EXISTS idx_search_suggestions_type ON search_suggestions(suggestion_type);
CREATE INDEX IF NOT EXISTS idx_search_suggestions_text ON search_suggestions(suggestion_text);
CREATE INDEX IF NOT EXISTS idx_search_preferences_user_id ON search_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_searches_user_id ON saved_searches(user_id);
CREATE INDEX IF NOT EXISTS idx_saved_searches_public ON saved_searches(is_public) WHERE is_public = true;
CREATE INDEX IF NOT EXISTS idx_search_synonyms_spanish ON search_synonyms(term_spanish);
CREATE INDEX IF NOT EXISTS idx_search_synonyms_english ON search_synonyms(term_english);
CREATE INDEX IF NOT EXISTS idx_advanced_search_logs_search_id ON advanced_search_logs(search_id);

-- Función para actualizar timestamp en updated_at
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para updated_at
CREATE TRIGGER update_search_suggestions_updated_at BEFORE UPDATE ON search_suggestions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_search_preferences_updated_at BEFORE UPDATE ON search_preferences FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_saved_searches_updated_at BEFORE UPDATE ON saved_searches FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_search_synonyms_updated_at BEFORE UPDATE ON search_synonyms FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();;
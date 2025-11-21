-- Migration: create_purchase_recommendations_system_fixed
-- Created at: 1762131125

-- Sistema de Recomendaciones Inteligentes de Compra
-- Adaptado al esquema de válvulas hidráulicas existente

-- Tabla de perfiles de usuario para recomendaciones
CREATE TABLE user_profiles_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  preferences JSONB DEFAULT '{}',
  behavior JSONB DEFAULT '{}',
  risk_tolerance DECIMAL(3,2) DEFAULT 0.5,
  price_sensitivity DECIMAL(3,2) DEFAULT 0.6,
  quality_preference DECIMAL(3,2) DEFAULT 0.7,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(user_id)
);

-- Tabla de análisis colaborativo
CREATE TABLE collaborative_analysis (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  industry TEXT,
  company_size TEXT,
  similar_users JSONB DEFAULT '[]',
  consumption_patterns JSONB DEFAULT '{}',
  similarity_scores JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de análisis de contenido
CREATE TABLE content_analysis (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES valve_products(id) ON DELETE CASCADE,
  product_attributes JSONB DEFAULT '{}',
  semantic_categories JSONB DEFAULT '{}',
  relationship_mapping JSONB DEFAULT '{}',
  context_analysis JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(product_id)
);

-- Tabla de predicciones de demanda mejorada
CREATE TABLE demand_predictions (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES valve_products(id) ON DELETE CASCADE,
  prediction_date DATE NOT NULL,
  predicted_quantity INTEGER NOT NULL,
  confidence DECIMAL(3,2) NOT NULL,
  min_quantity INTEGER,
  max_quantity INTEGER,
  model_version TEXT DEFAULT '1.0',
  factors JSONB DEFAULT '[]',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de recomendaciones de compra
CREATE TABLE purchase_recommendations (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  product_id UUID REFERENCES valve_products(id) ON DELETE CASCADE,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE,
  recommendation_type TEXT NOT NULL, -- 'quantity', 'timing', 'supplier', 'bundling'
  priority TEXT NOT NULL, -- 'critical', 'high', 'medium', 'low'
  confidence DECIMAL(3,2) NOT NULL,
  reasoning TEXT NOT NULL,
  suggested_quantity INTEGER NOT NULL,
  suggested_timing DATE NOT NULL,
  suggested_supplier TEXT,
  estimated_cost DECIMAL(10,2) NOT NULL,
  potential_savings DECIMAL(10,2) DEFAULT 0,
  risk_level TEXT, -- 'low', 'medium', 'high'
  action_required BOOLEAN DEFAULT false,
  deadline DATE,
  impact_analysis JSONB DEFAULT '{}',
  algorithms_used TEXT[] DEFAULT '{}',
  algorithm_weights JSONB DEFAULT '{}',
  combined_score DECIMAL(3,2),
  status TEXT DEFAULT 'pending', -- 'pending', 'approved', 'rejected', 'implemented'
  feedback_score INTEGER CHECK (feedback_score >= 1 AND feedback_score <= 5),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de alertas y oportunidades
CREATE TABLE opportunity_alerts (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  alert_type TEXT NOT NULL, -- 'price_drops', 'bulk_discounts', 'seasonal', 'supplier_promotions'
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  severity TEXT NOT NULL, -- 'critical', 'high', 'medium', 'low'
  actionable BOOLEAN DEFAULT false,
  expires_at TIMESTAMP WITH TIME ZONE NOT NULL,
  potential_savings DECIMAL(10,2) DEFAULT 0,
  affected_products UUID[] DEFAULT '{}',
  recommended_actions TEXT[] DEFAULT '{}',
  conditions JSONB DEFAULT '{}',
  status TEXT DEFAULT 'active', -- 'active', 'expired', 'dismissed', 'action_taken'
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de análisis de proveedores
CREATE TABLE supplier_analysis (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  supplier_name TEXT NOT NULL,
  performance_metrics JSONB DEFAULT '{}',
  price_analysis JSONB DEFAULT '{}',
  reliability_score DECIMAL(3,2),
  quality_score DECIMAL(3,2),
  delivery_performance JSONB DEFAULT '{}',
  optimization_opportunities JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla de analytics del sistema
CREATE TABLE recommendation_analytics (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  date DATE NOT NULL,
  total_recommendations INTEGER DEFAULT 0,
  accuracy_score DECIMAL(3,2),
  savings_generated DECIMAL(10,2) DEFAULT 0,
  risk_reduction DECIMAL(3,2) DEFAULT 0,
  efficiency_score DECIMAL(3,2),
  trending_patterns JSONB DEFAULT '[]',
  performance_metrics JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(date)
);

-- Tabla de configuración de algoritmos
CREATE TABLE algorithm_config (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  algorithm_name TEXT NOT NULL, -- 'collaborative', 'content_based', 'predictive', 'optimization'
  is_enabled BOOLEAN DEFAULT true,
  weight DECIMAL(3,2) DEFAULT 0.25,
  parameters JSONB DEFAULT '{}',
  performance_metrics JSONB DEFAULT '{}',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  UNIQUE(algorithm_name)
);

-- Crear índices para optimizar consultas
CREATE INDEX idx_user_profiles_recommendations_user_id ON user_profiles_recommendations(user_id);
CREATE INDEX idx_collaborative_analysis_user_id ON collaborative_analysis(user_id);
CREATE INDEX idx_content_analysis_product_id ON content_analysis(product_id);
CREATE INDEX idx_demand_predictions_product_id ON demand_predictions(product_id);
CREATE INDEX idx_purchase_recommendations_product_id ON purchase_recommendations(product_id);
CREATE INDEX idx_purchase_recommendations_user_id ON purchase_recommendations(user_id);
CREATE INDEX idx_purchase_recommendations_status ON purchase_recommendations(status);
CREATE INDEX idx_opportunity_alerts_status ON opportunity_alerts(status);
CREATE INDEX idx_opportunity_alerts_severity ON opportunity_alerts(severity);
CREATE INDEX idx_recommendation_analytics_date ON recommendation_analytics(date);

-- Habilitar RLS (Row Level Security)
ALTER TABLE user_profiles_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE collaborative_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE content_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE demand_predictions ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE opportunity_alerts ENABLE ROW LEVEL SECURITY;
ALTER TABLE supplier_analysis ENABLE ROW LEVEL SECURITY;
ALTER TABLE recommendation_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE algorithm_config ENABLE ROW LEVEL SECURITY;;
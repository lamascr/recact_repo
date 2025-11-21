-- Migration: create_analytics_tables
-- Created at: 1762089731

-- Tabla para datos analíticos generales
CREATE TABLE IF NOT EXISTS analytics_data (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    metric_name VARCHAR(255) NOT NULL,
    metric_value NUMERIC NOT NULL,
    metric_type VARCHAR(50) NOT NULL, -- 'revenue', 'orders', 'inventory', 'user_behavior'
    category VARCHAR(100),
    subcategory VARCHAR(100),
    date_recorded DATE NOT NULL,
    time_recorded TIMESTAMPTZ DEFAULT NOW(),
    additional_data JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla para predicciones de Machine Learning
CREATE TABLE IF NOT EXISTS ml_predictions (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id VARCHAR(255),
    prediction_type VARCHAR(100) NOT NULL, -- 'demand', 'price', 'inventory', 'seasonality'
    predicted_value NUMERIC NOT NULL,
    confidence_score NUMERIC NOT NULL CHECK (confidence_score >= 0 AND confidence_score <= 1),
    prediction_horizon INTEGER NOT NULL, -- días hacia adelante
    model_used VARCHAR(100) NOT NULL, -- 'linear_regression', 'arima', 'neural_network', 'decision_tree'
    model_version VARCHAR(50),
    features_used JSONB,
    prediction_date DATE NOT NULL,
    actual_value NUMERIC, -- para comparar con lo predicho
    accuracy_score NUMERIC, -- precisión real del modelo
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla para modelos de forecasting
CREATE TABLE IF NOT EXISTS forecasting_models (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    model_name VARCHAR(255) NOT NULL,
    model_type VARCHAR(100) NOT NULL, -- 'regression', 'time_series', 'clustering'
    algorithm VARCHAR(100) NOT NULL, -- 'linear_regression', 'arima', 'k_means', 'random_forest'
    version VARCHAR(50) NOT NULL,
    status VARCHAR(50) DEFAULT 'active', -- 'active', 'training', 'deprecated'
    accuracy_score NUMERIC,
    last_trained_at TIMESTAMPTZ,
    training_data_range DATERANGE,
    hyperparameters JSONB,
    performance_metrics JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla para métricas de negocio
CREATE TABLE IF NOT EXISTS business_metrics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    metric_category VARCHAR(100) NOT NULL, -- 'financial', 'operational', 'customer', 'inventory'
    metric_name VARCHAR(255) NOT NULL,
    metric_value NUMERIC NOT NULL,
    metric_unit VARCHAR(50), -- 'currency', 'percentage', 'count', 'days', 'units'
    target_value NUMERIC, -- valor objetivo
    variance_from_target NUMERIC, -- diferencia del objetivo
    calculation_date DATE NOT NULL,
    period_type VARCHAR(50) NOT NULL, -- 'daily', 'weekly', 'monthly', 'quarterly', 'yearly'
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    additional_breakdowns JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla para recomendaciones automáticas
CREATE TABLE IF NOT EXISTS recommendations (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    recommendation_type VARCHAR(100) NOT NULL, -- 'purchase', 'pricing', 'inventory', 'supplier', 'marketing'
    category VARCHAR(100), -- product category if applicable
    product_id VARCHAR(255),
    supplier_id VARCHAR(255),
    title VARCHAR(500) NOT NULL,
    description TEXT NOT NULL,
    recommendation_data JSONB NOT NULL, -- datos estructurados de la recomendación
    priority_score NUMERIC DEFAULT 0, -- 0-100, mayor es más prioritario
    confidence_score NUMERIC CHECK (confidence_score >= 0 AND confidence_score <= 1),
    estimated_impact NUMERIC, -- impacto financiero estimado
    implementation_effort VARCHAR(50), -- 'low', 'medium', 'high'
    expected_timeline VARCHAR(100),
    status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'approved', 'implemented', 'rejected'
    generated_by VARCHAR(100) NOT NULL, -- 'ml_model', 'manual', 'system'
    model_version VARCHAR(50),
    expires_at TIMESTAMPTZ,
    approved_by VARCHAR(255),
    implemented_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla para datos de comportamiento de usuario
CREATE TABLE IF NOT EXISTS user_behavior_analytics (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    user_id UUID,
    session_id VARCHAR(255),
    page_url VARCHAR(500) NOT NULL,
    page_title VARCHAR(255),
    time_spent INTEGER, -- segundos en la página
    bounce BOOLEAN DEFAULT FALSE,
    conversion_event VARCHAR(255),
    referrer VARCHAR(500),
    user_agent TEXT,
    ip_address INET,
    device_type VARCHAR(50), -- 'desktop', 'mobile', 'tablet'
    browser VARCHAR(100),
    operating_system VARCHAR(100),
    event_timestamp TIMESTAMPTZ NOT NULL,
    additional_data JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla para alertas inteligentes
CREATE TABLE IF NOT EXISTS intelligent_alerts (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    alert_type VARCHAR(100) NOT NULL, -- 'anomaly', 'threshold', 'trend', 'ml_insight'
    severity VARCHAR(50) NOT NULL, -- 'low', 'medium', 'high', 'critical'
    title VARCHAR(255) NOT NULL,
    description TEXT NOT NULL,
    triggered_by VARCHAR(100), -- 'system', 'ml_model', 'user'
    affected_entity VARCHAR(255), -- product_id, category, etc.
    current_value NUMERIC,
    threshold_value NUMERIC,
    status VARCHAR(50) DEFAULT 'active', -- 'active', 'acknowledged', 'resolved'
    acknowledged_by VARCHAR(255),
    acknowledged_at TIMESTAMPTZ,
    resolved_at TIMESTAMPTZ,
    action_required BOOLEAN DEFAULT FALSE,
    suggested_actions JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Tabla para análisis de rentabilidad
CREATE TABLE IF NOT EXISTS profitability_analysis (
    id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
    product_id VARCHAR(255),
    category_id VARCHAR(255),
    period_start DATE NOT NULL,
    period_end DATE NOT NULL,
    revenue NUMERIC DEFAULT 0,
    cost_of_goods_sold NUMERIC DEFAULT 0,
    gross_profit NUMERIC DEFAULT 0,
    gross_margin NUMERIC, -- porcentaje
    operating_expenses NUMERIC DEFAULT 0,
    net_profit NUMERIC DEFAULT 0,
    net_margin NUMERIC, -- porcentaje
    roi NUMERIC, -- return on investment
    inventory_cost NUMERIC DEFAULT 0,
    holding_cost NUMERIC DEFAULT 0,
    shortage_cost NUMERIC DEFAULT 0,
    additional_metrics JSONB,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Índices para optimización
CREATE INDEX IF NOT EXISTS idx_analytics_data_date ON analytics_data(date_recorded);
CREATE INDEX IF NOT EXISTS idx_analytics_data_type ON analytics_data(metric_type);
CREATE INDEX IF NOT EXISTS idx_ml_predictions_date ON ml_predictions(prediction_date);
CREATE INDEX IF NOT EXISTS idx_ml_predictions_product ON ml_predictions(product_id);
CREATE INDEX IF NOT EXISTS idx_ml_predictions_type ON ml_predictions(prediction_type);
CREATE INDEX IF NOT EXISTS idx_business_metrics_category ON business_metrics(metric_category);
CREATE INDEX IF NOT EXISTS idx_business_metrics_date ON business_metrics(calculation_date);
CREATE INDEX IF NOT EXISTS idx_recommendations_type ON recommendations(recommendation_type);
CREATE INDEX IF NOT EXISTS idx_recommendations_status ON recommendations(status);
CREATE INDEX IF NOT EXISTS idx_recommendations_priority ON recommendations(priority_score DESC);
CREATE INDEX IF NOT EXISTS idx_user_behavior_timestamp ON user_behavior_analytics(event_timestamp);
CREATE INDEX IF NOT EXISTS idx_user_behavior_page ON user_behavior_analytics(page_url);
CREATE INDEX IF NOT EXISTS idx_intelligent_alerts_status ON intelligent_alerts(status);
CREATE INDEX IF NOT EXISTS idx_intelligent_alerts_severity ON intelligent_alerts(severity);
CREATE INDEX IF NOT EXISTS idx_profitability_period ON profitability_analysis(period_start, period_end);

-- Función para actualizar timestamp automáticamente
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- Triggers para actualizar updated_at
CREATE TRIGGER update_analytics_data_updated_at BEFORE UPDATE ON analytics_data FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_ml_predictions_updated_at BEFORE UPDATE ON ml_predictions FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_forecasting_models_updated_at BEFORE UPDATE ON forecasting_models FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_business_metrics_updated_at BEFORE UPDATE ON business_metrics FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_recommendations_updated_at BEFORE UPDATE ON recommendations FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_intelligent_alerts_updated_at BEFORE UPDATE ON intelligent_alerts FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
CREATE TRIGGER update_profitability_analysis_updated_at BEFORE UPDATE ON profitability_analysis FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();;
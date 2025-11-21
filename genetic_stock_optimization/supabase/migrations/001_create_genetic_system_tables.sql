# Configuración de tablas de base de datos para el sistema genético

-- Tabla para almacenar resultados de optimización
CREATE TABLE IF NOT EXISTS optimization_results (
    id BIGINT PRIMARY KEY DEFAULT gen_random_uuid(),
    products_count INTEGER NOT NULL,
    best_fitness DECIMAL(10,4) NOT NULL,
    execution_time INTEGER NOT NULL,
    convergence_achieved BOOLEAN NOT NULL DEFAULT FALSE,
    generation INTEGER NOT NULL DEFAULT 0,
    metrics JSONB NOT NULL,
    recommendations JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para almacenar resultados de simulación
CREATE TABLE IF NOT EXISTS simulation_results (
    id BIGINT PRIMARY KEY DEFAULT gen_random_uuid(),
    scenario_name VARCHAR(255) NOT NULL,
    products_count INTEGER NOT NULL,
    robustness_score DECIMAL(4,3) NOT NULL,
    risk_level VARCHAR(50) NOT NULL,
    aggregated_metrics JSONB NOT NULL,
    risk_assessment JSONB,
    recommendations JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para recomendaciones de compra
CREATE TABLE IF NOT EXISTS purchase_recommendations (
    id BIGINT PRIMARY KEY DEFAULT gen_random_uuid(),
    summary JSONB NOT NULL,
    recommendations JSONB NOT NULL,
    preferences JSONB,
    constraints JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para reportes de analytics
CREATE TABLE IF NOT EXISTS analytics_reports (
    id BIGINT PRIMARY KEY DEFAULT gen_random_uuid(),
    analysis_type VARCHAR(100) NOT NULL,
    parameters JSONB,
    results JSONB NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para configuraciones del sistema
CREATE TABLE IF NOT EXISTS genetic_system_config (
    id BIGINT PRIMARY KEY DEFAULT gen_random_uuid(),
    config_key VARCHAR(255) UNIQUE NOT NULL,
    config_value JSONB NOT NULL,
    description TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para historial de performance
CREATE TABLE IF NOT EXISTS performance_history (
    id BIGINT PRIMARY KEY DEFAULT gen_random_uuid(),
    date DATE NOT NULL,
    algorithm_version VARCHAR(100),
    fitness_score DECIMAL(10,4),
    execution_time INTEGER,
    convergence_rate DECIMAL(4,3),
    cost_optimization DECIMAL(5,2),
    service_improvement DECIMAL(5,2),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Tabla para logs del sistema
CREATE TABLE IF NOT EXISTS genetic_system_logs (
    id BIGINT PRIMARY KEY DEFAULT gen_random_uuid(),
    level VARCHAR(20) NOT NULL,
    message TEXT NOT NULL,
    context JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Índices para mejorar performance
CREATE INDEX IF NOT EXISTS idx_optimization_results_created_at ON optimization_results(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_optimization_results_convergence ON optimization_results(convergence_achieved) WHERE convergence_achieved = TRUE;
CREATE INDEX IF NOT EXISTS idx_simulation_results_scenario ON simulation_results(scenario_name);
CREATE INDEX IF NOT EXISTS idx_simulation_results_created_at ON simulation_results(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_purchase_recommendations_created_at ON purchase_recommendations(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_analytics_reports_type ON analytics_reports(analysis_type);
CREATE INDEX IF NOT EXISTS idx_analytics_reports_created_at ON analytics_reports(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_performance_history_date ON performance_history(date DESC);
CREATE INDEX IF NOT EXISTS idx_performance_history_algorithm ON performance_history(algorithm_version);
CREATE INDEX IF NOT EXISTS idx_logs_level ON genetic_system_logs(level);
CREATE INDEX IF NOT EXISTS idx_logs_created_at ON genetic_system_logs(created_at DESC);

-- Insertar configuraciones por defecto
INSERT INTO genetic_system_config (config_key, config_value, description) VALUES
('default_population_size', '50', 'Tamaño de población por defecto'),
('default_generations', '100', 'Número de generaciones por defecto'),
('default_mutation_rate', '0.1', 'Tasa de mutación por defecto'),
('default_crossover_rate', '0.8', 'Tasa de cruce por defecto'),
('default_elite_size', '5', 'Tamaño de élite por defecto'),
('max_execution_time', '10000', 'Tiempo máximo de ejecución en ms'),
('convergence_threshold', '0.001', 'Umbral de convergencia'),
('stagnation_threshold', '10', 'Umbral de estancamiento'),
('min_service_level', '0.95', 'Nivel mínimo de servicio'),
('max_budget_multiplier', '1.0', 'Multiplicador máximo de presupuesto'),
('system_version', '"1.0.0"', 'Versión del sistema genético'),
('enable_parallel_processing', 'true', 'Habilitar procesamiento paralelo'),
('enable_advanced_analytics', 'true', 'Habilitar analytics avanzados')
ON CONFLICT (config_key) DO NOTHING;

-- Políticas RLS (Row Level Security)
ALTER TABLE optimization_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE simulation_results ENABLE ROW LEVEL SECURITY;
ALTER TABLE purchase_recommendations ENABLE ROW LEVEL SECURITY;
ALTER TABLE analytics_reports ENABLE ROW LEVEL SECURITY;
ALTER TABLE genetic_system_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE performance_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE genetic_system_logs ENABLE ROW LEVEL SECURITY;

-- Políticas de acceso público (ajustar según necesidades de seguridad)
CREATE POLICY "Allow public read access" ON optimization_results FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON optimization_results FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read access" ON simulation_results FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON simulation_results FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read access" ON purchase_recommendations FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON purchase_recommendations FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read access" ON analytics_reports FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON analytics_reports FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read access" ON genetic_system_config FOR SELECT USING (true);
CREATE POLICY "Allow public update" ON genetic_system_config FOR UPDATE USING (true);
CREATE POLICY "Allow public read access" ON performance_history FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON performance_history FOR INSERT WITH CHECK (true);
CREATE POLICY "Allow public read access" ON genetic_system_logs FOR SELECT USING (true);
CREATE POLICY "Allow public insert" ON genetic_system_logs FOR INSERT WITH CHECK (true);

-- Función para limpiar datos antiguos
CREATE OR REPLACE FUNCTION cleanup_old_genetic_data()
RETURNS void AS $$
BEGIN
    -- Mantener solo los últimos 30 días de logs
    DELETE FROM genetic_system_logs 
    WHERE created_at < NOW() - INTERVAL '30 days';
    
    -- Mantener solo los últimos 1000 resultados de optimización
    DELETE FROM optimization_results 
    WHERE id NOT IN (
        SELECT id FROM optimization_results 
        ORDER BY created_at DESC 
        LIMIT 1000
    );
    
    -- Mantener solo los últimos 500 resultados de simulación
    DELETE FROM simulation_results 
    WHERE id NOT IN (
        SELECT id FROM simulation_results 
        ORDER BY created_at DESC 
        LIMIT 500
    );
END;
$$ LANGUAGE plpgsql;

-- Trigger para actualizar timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Aplicar trigger a tablas que lo necesiten
CREATE TRIGGER update_optimization_results_updated_at 
    BEFORE UPDATE ON optimization_results 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_simulation_results_updated_at 
    BEFORE UPDATE ON simulation_results 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_purchase_recommendations_updated_at 
    BEFORE UPDATE ON purchase_recommendations 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_genetic_system_config_updated_at 
    BEFORE UPDATE ON genetic_system_config 
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();
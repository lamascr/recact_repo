CREATE TABLE kpi_configurations (
    id SERIAL PRIMARY KEY,
    user_id UUID,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    formula JSONB NOT NULL,
    threshold_warning DECIMAL(10,2),
    threshold_critical DECIMAL(10,2),
    calculation_type VARCHAR(50) DEFAULT 'real-time',
    is_active BOOLEAN DEFAULT true,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
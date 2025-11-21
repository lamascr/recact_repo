CREATE TABLE valve_characteristics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    material_type VARCHAR(100),
    predicted_color VARCHAR(50),
    actual_dimension_measurements JSONB,
    predicted_measurements JSONB,
    accuracy_score DECIMAL(5,4),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
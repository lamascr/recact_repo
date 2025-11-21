CREATE TABLE predictions (
    id SERIAL PRIMARY KEY,
    product_id UUID,
    prediction_type VARCHAR(100) NOT NULL,
    predicted_value DECIMAL(15,2),
    confidence_level DECIMAL(3,2),
    prediction_date DATE NOT NULL,
    model_version VARCHAR(50),
    actual_value DECIMAL(15,2),
    accuracy_score DECIMAL(5,4),
    created_at TIMESTAMP DEFAULT NOW()
);
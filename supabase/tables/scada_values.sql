CREATE TABLE scada_values (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tag_id UUID NOT NULL,
    value DECIMAL(15,6),
    value_text VARCHAR(500),
    quality VARCHAR(20) DEFAULT 'good',
    timestamp TIMESTAMP DEFAULT NOW(),
    source VARCHAR(100)
);
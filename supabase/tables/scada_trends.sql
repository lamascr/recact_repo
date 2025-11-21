CREATE TABLE scada_trends (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tag_id UUID NOT NULL,
    time_period VARCHAR(20) NOT NULL,
    min_value DECIMAL(15,6),
    max_value DECIMAL(15,6),
    avg_value DECIMAL(15,6),
    count_values INTEGER,
    timestamp TIMESTAMP DEFAULT NOW()
);
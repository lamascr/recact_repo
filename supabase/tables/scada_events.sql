CREATE TABLE scada_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type VARCHAR(100) NOT NULL,
    event_data JSONB,
    source VARCHAR(100),
    severity VARCHAR(20) DEFAULT 'info',
    timestamp TIMESTAMP DEFAULT NOW(),
    user_id UUID
);
CREATE TABLE scada_alarms (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    tag_id UUID NOT NULL,
    alarm_type VARCHAR(50) NOT NULL,
    condition_type VARCHAR(20) NOT NULL,
    threshold_value DECIMAL(15,6),
    message TEXT NOT NULL,
    severity VARCHAR(20) DEFAULT 'warning',
    active BOOLEAN DEFAULT true,
    acknowledged BOOLEAN DEFAULT false,
    acknowledged_by VARCHAR(255),
    acknowledged_at TIMESTAMP,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);
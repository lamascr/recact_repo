CREATE TABLE defect_analysis (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    image_id UUID,
    defect_type VARCHAR(100),
    severity VARCHAR(20),
    description TEXT,
    bbox_coordinates JSONB,
    confidence DECIMAL(5,4),
    status VARCHAR(20) DEFAULT 'detected',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
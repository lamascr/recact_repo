CREATE TABLE image_analysis_results (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    image_id UUID,
    valve_type_id UUID,
    confidence_score DECIMAL(5,4),
    detected_features JSONB,
    analysis_metadata JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
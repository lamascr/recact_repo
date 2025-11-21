CREATE TABLE translation_quality_metrics (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_text_id UUID,
    source_language VARCHAR(10) NOT NULL,
    target_language VARCHAR(10) NOT NULL,
    provider VARCHAR(50) NOT NULL,
    accuracy_score DECIMAL(3,2),
    fluency_score DECIMAL(3,2),
    adequacy_score DECIMAL(3,2),
    overall_score DECIMAL(3,2),
    manual_review_score DECIMAL(3,2),
    reviewer_comments TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
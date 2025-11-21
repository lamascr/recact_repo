CREATE TABLE manual_corrections (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    original_translation_id UUID,
    source_text TEXT NOT NULL,
    source_language VARCHAR(10) NOT NULL,
    target_language VARCHAR(10) NOT NULL,
    auto_translation TEXT,
    corrected_translation TEXT NOT NULL,
    correction_reason TEXT,
    reviewer_id UUID,
    review_status VARCHAR(20) DEFAULT 'pending',
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
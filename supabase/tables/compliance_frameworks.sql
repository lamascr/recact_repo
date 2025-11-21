CREATE TABLE compliance_frameworks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    framework_name TEXT NOT NULL,
    version TEXT,
    description TEXT,
    total_controls INTEGER DEFAULT 0,
    compliance_percentage DECIMAL(5,2) DEFAULT 0,
    last_assessment DATE,
    next_assessment DATE,
    assessment_status TEXT DEFAULT 'pending',
    overall_risk_score DECIMAL(3,2),
    key_findings JSONB,
    improvement_recommendations JSONB,
    certification_status TEXT,
    valid_until DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
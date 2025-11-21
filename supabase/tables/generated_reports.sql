CREATE TABLE generated_reports (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    report_type VARCHAR(50) NOT NULL,
    report_name VARCHAR(200) NOT NULL,
    file_format VARCHAR(20) NOT NULL,
    file_path TEXT,
    file_size INTEGER,
    filters JSONB,
    parameters JSONB,
    generated_by UUID,
    status VARCHAR(20) DEFAULT 'completed',
    error_message TEXT,
    started_at TIMESTAMPTZ,
    completed_at TIMESTAMPTZ,
    created_at TIMESTAMPTZ DEFAULT NOW()
);
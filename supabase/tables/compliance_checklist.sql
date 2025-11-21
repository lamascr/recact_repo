CREATE TABLE compliance_checklist (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    framework_name TEXT NOT NULL,
    control_id TEXT NOT NULL,
    control_description TEXT NOT NULL,
    category TEXT NOT NULL,
    status TEXT DEFAULT 'pending',
    compliance_percentage DECIMAL(5,2),
    last_assessment DATE,
    next_assessment DATE,
    evidence_files JSONB,
    responsible_user_id UUID,
    notes TEXT,
    findings JSONB,
    remediation_plan TEXT,
    target_date DATE,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
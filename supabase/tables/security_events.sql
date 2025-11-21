CREATE TABLE security_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    event_type TEXT NOT NULL,
    severity TEXT NOT NULL,
    source_ip INET,
    target_user_id UUID,
    description TEXT NOT NULL,
    event_data JSONB,
    status TEXT DEFAULT 'active',
    mitigation_action TEXT,
    resolved_at TIMESTAMP WITH TIME ZONE,
    resolved_by UUID,
    investigation_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    metadata JSONB
);
CREATE TABLE security_alerts (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    alert_type TEXT NOT NULL,
    severity TEXT NOT NULL,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    source_ip INET,
    target_resource TEXT,
    triggering_user_id UUID,
    alert_data JSONB,
    status TEXT DEFAULT 'active',
    acknowledged_by UUID,
    acknowledged_at TIMESTAMP WITH TIME ZONE,
    escalated_to UUID,
    escalated_at TIMESTAMP WITH TIME ZONE,
    resolution_notes TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
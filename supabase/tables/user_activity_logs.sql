CREATE TABLE user_activity_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL,
    activity_type TEXT NOT NULL,
    description TEXT,
    resource_type TEXT,
    resource_id TEXT,
    timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    ip_address INET,
    user_agent TEXT,
    location JSONB,
    session_duration INTEGER,
    navigation_path TEXT[],
    page_views JSONB,
    events JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
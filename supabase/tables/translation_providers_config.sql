CREATE TABLE translation_providers_config (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider_name VARCHAR(50) UNIQUE NOT NULL,
    api_key_encrypted TEXT,
    endpoint_url TEXT,
    rate_limit_per_minute INTEGER DEFAULT 60,
    rate_limit_per_day INTEGER DEFAULT 10000,
    is_active BOOLEAN DEFAULT true,
    priority_order INTEGER DEFAULT 1,
    fallback_provider VARCHAR(50),
    quality_threshold DECIMAL(3,2) DEFAULT 0.70,
    cost_per_character DECIMAL(8,6),
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
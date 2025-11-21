CREATE TABLE valve_applications (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    name VARCHAR(100) NOT NULL,
    code VARCHAR(20) NOT NULL UNIQUE,
    description TEXT,
    industries TEXT[],
    typical_valves TEXT[],
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
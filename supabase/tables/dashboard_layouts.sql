CREATE TABLE dashboard_layouts (
    id SERIAL PRIMARY KEY,
    user_id UUID,
    layout_name VARCHAR(255) NOT NULL,
    layout_config JSONB NOT NULL,
    is_default BOOLEAN DEFAULT false,
    is_public BOOLEAN DEFAULT false,
    created_at TIMESTAMP DEFAULT NOW(),
    updated_at TIMESTAMP DEFAULT NOW()
);